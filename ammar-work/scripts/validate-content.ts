// scripts/validate-content.ts
// Run: npx tsx scripts/validate-content.ts
// Validates all MessageRecord objects in content/messages.json.
// Error messages are plain English so Ali can fix issues without dev help.
import { z } from 'zod';
import { readFileSync } from 'fs';
import { resolve, dirname } from 'path';
import { fileURLToPath } from 'url';

const __dirname = dirname(fileURLToPath(import.meta.url));

// ─── Schemas ─────────────────────────────────────────────────────────────────

const SegmentSchema = z.object({
  sid: z.string()
    .regex(/^[a-z0-9-]+$/, 'sid must use only lowercase letters, numbers, and dashes (e.g. "link-cta")'),
  text: z.string().min(1, 'segment text cannot be empty'),
});

const MessageSchema = z.object({
  id: z.string()
    .regex(/^[a-z0-9-]+$/, 'id must use only lowercase letters, numbers, and dashes (e.g. "bank-scam-sms")'),
  channel: z.enum(['sms', 'email', 'chat', 'popup'], {
    errorMap: () => ({ message: 'channel must be one of: sms, email, chat, popup' }),
  }),
  sender: z.string().min(1, 'sender cannot be empty'),
  subject: z.string().optional(),
  segments: z.array(SegmentSchema).min(1, 'each message must have at least one segment'),
  isScam: z.boolean({ required_error: 'isScam must be true or false (not a string)' }),
  flagSids: z.array(z.string()),
  lesson: z.string()
    .min(20, 'lesson must be at least 20 characters — write a real explanation')
    .max(140, 'lesson must be 140 characters or fewer — keep it concise'),
  difficulty: z.enum(['easy', 'medium', 'hard'], {
    errorMap: () => ({ message: 'difficulty must be one of: easy, medium, hard' }),
  }),
  author: z.enum(['ammar', 'ali'], {
    errorMap: () => ({ message: 'author must be "ammar" or "ali"' }),
  }),
});

// ─── Allowed domains ─────────────────────────────────────────────────────────

const ALLOWED_DOMAIN_RE = /\.(example|test)(\/|$)|(^|\.)(example\.com|example\.net|example\.org)(\/|$)/i;
const URL_RE = /https?:\/\/([^\s/"'<>]+)/g;

// Only fictional phone ranges: +1 555-01xx
// Real non-fictional 555 numbers: 555-0100 through 555-0199 are reserved
// All other 555 numbers are potentially real — flag them
const REAL_PHONE_RE = /\b(?:\+?1[\s.-]?)?\(?(?:555)\)?[\s.-]?(?:0[2-9]\d{2}|[1-9]\d{3})\b/;

function checkForBadContent(text: string, id: string, errors: string[]): void {
  if (REAL_PHONE_RE.test(text)) {
    errors.push(
      `[${id}] Contains a potentially real phone number. ` +
      'Only use numbers in the +1-555-01xx range (555-0100 through 555-0199).',
    );
  }

  let m: RegExpExecArray | null;
  URL_RE.lastIndex = 0;
  while ((m = URL_RE.exec(text)) !== null) {
    const urlPart = m[0];
    const host = m[1].split('/')[0];
    if (!ALLOWED_DOMAIN_RE.test(host + '/')) {
      errors.push(
        `[${id}] URL "${urlPart}" uses a non-reserved domain. ` +
        'Use only: *.example, *.test, example.com, example.net, example.org',
      );
    }
  }
}

// ─── Main ─────────────────────────────────────────────────────────────────────

const rawPath = resolve(__dirname, '../content/messages.json');
let raw: unknown[];
try {
  raw = JSON.parse(readFileSync(rawPath, 'utf8')) as unknown[];
} catch (e) {
  console.error(`\n❌ Could not read content/messages.json: ${(e as Error).message}`);
  process.exit(1);
}

const errors: string[] = [];
const ids = new Set<string>();
let scamCount = 0;
let safeCount = 0;
const channelCounts: Record<string, number> = { sms: 0, email: 0, chat: 0, popup: 0 };
const difficultyCounts: Record<string, number> = { easy: 0, medium: 0, hard: 0 };

for (let i = 0; i < raw.length; i++) {
  const item = raw[i];
  const result = MessageSchema.safeParse(item);

  if (!result.success) {
    const id = typeof (item as Record<string, unknown>)?.id === 'string'
      ? (item as Record<string, unknown>).id as string
      : `item[${i}]`;
    for (const issue of result.error.issues) {
      const field = issue.path.length > 0 ? issue.path.join('.') : 'root';
      errors.push(`[${id}] ${field}: ${issue.message}`);
    }
    continue;
  }

  const msg = result.data;

  // Duplicate id check
  if (ids.has(msg.id)) {
    errors.push(`[${msg.id}] Duplicate id — every message must have a unique id.`);
  }
  ids.add(msg.id);

  // Email requires subject
  if (msg.channel === 'email' && !msg.subject) {
    errors.push(`[${msg.id}] Email messages must have a "subject" field.`);
  }

  // flagSids must reference real segment sids
  const segIds = new Set(msg.segments.map((s) => s.sid));
  for (const fsid of msg.flagSids) {
    if (!segIds.has(fsid)) {
      errors.push(
        `[${msg.id}] flagSid "${fsid}" does not exist in this message's segments. ` +
        `Valid sids: ${[...segIds].join(', ')}`,
      );
    }
  }

  // isScam ↔ flagSids consistency
  if (msg.isScam && msg.flagSids.length === 0) {
    errors.push(
      `[${msg.id}] Scam messages must have at least one flagSid. ` +
      'Which part of the message is the red flag?',
    );
  }
  if (!msg.isScam && msg.flagSids.length > 0) {
    errors.push(
      `[${msg.id}] Safe messages must have an empty flagSids array []. ` +
      `Got: [${msg.flagSids.map((s) => `"${s}"`).join(', ')}]`,
    );
  }

  // Minimum segment count (at least 2 for meaningful gameplay)
  if (msg.segments.length < 2) {
    errors.push(`[${msg.id}] Messages should have at least 2 segments for tappable gameplay.`);
  }

  // Check all text for bad URLs and phone numbers
  const allText = [
    msg.sender,
    msg.subject ?? '',
    ...msg.segments.map((s) => s.text),
  ].join('\n');
  checkForBadContent(allText, msg.id, errors);

  msg.isScam ? scamCount++ : safeCount++;
  channelCounts[msg.channel]++;
  difficultyCounts[msg.difficulty]++;
}

// ─── Summary ─────────────────────────────────────────────────────────────────

if (errors.length > 0) {
  console.error(`\n❌ Content validation FAILED — ${errors.length} error${errors.length !== 1 ? 's' : ''}:\n`);
  errors.forEach((e, i) => console.error(`  ${i + 1}. ${e}`));
  console.error('\nFix the errors above and run again: npx tsx scripts/validate-content.ts\n');
  process.exit(1);
}

console.log(`\n✅ Content valid — ${ids.size} messages\n`);
console.log(`  Scam / Safe:  ${scamCount} scam, ${safeCount} safe`);
console.log(`  By channel:   SMS ${channelCounts.sms}  Email ${channelCounts.email}  Chat ${channelCounts.chat}  Popup ${channelCounts.popup}`);
console.log(`  By difficulty: Easy ${difficultyCounts.easy}  Medium ${difficultyCounts.medium}  Hard ${difficultyCounts.hard}`);
console.log();
