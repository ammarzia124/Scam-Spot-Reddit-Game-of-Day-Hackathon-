import type { MessageRecord, PublicMessage } from '../../shared/types.js';
import { mulberry32, strToSeed, shuffle } from './seed.js';
import messagesData from '../../../content/messages.json' with { type: 'json' };

const all = messagesData as MessageRecord[];

export const SHUFFLED_SCAMS: readonly MessageRecord[] = shuffle(
  all.filter((m) => m.isScam),
  mulberry32(strToSeed('scamspot-v1-scams')),
);

export const SHUFFLED_SAFES: readonly MessageRecord[] = shuffle(
  all.filter((m) => !m.isScam),
  mulberry32(strToSeed('scamspot-v1-safes')),
);

export function daysBetween(a: string, b: string): number {
  return Math.round((Date.parse(b) - Date.parse(a)) / 86_400_000);
}

function pm(n: number, m: number): number {
  return ((n % m) + m) % m;
}

const DIFF_ORDER: Readonly<Record<string, number>> = { easy: 0, medium: 1, hard: 2 };

function sortAndDeconflict(msgs: MessageRecord[]): MessageRecord[] {
  const sorted = [...msgs].sort(
    (a, b) => (DIFF_ORDER[a.difficulty] ?? 0) - (DIFF_ORDER[b.difficulty] ?? 0),
  );
  for (let i = 0; i < sorted.length - 2; i++) {
    if (sorted[i]!.channel === sorted[i + 1]!.channel) {
      const tmp = sorted[i + 1]!;
      sorted[i + 1] = sorted[i + 2]!;
      sorted[i + 2] = tmp;
    }
  }
  return sorted;
}

export function toPublic(m: MessageRecord): PublicMessage {
  const pub: PublicMessage = {
    id: m.id,
    channel: m.channel,
    sender: m.sender,
    segments: m.segments,
  };
  if (m.subject !== undefined) pub.subject = m.subject;
  return pub;
}

export interface PuzzleResult {
  puzzleNumber: number;
  messages: PublicMessage[];
  full: MessageRecord[]; // SERVER ONLY
}

export function getPuzzleForDate(date: string, launchDate: string): PuzzleResult {
  const N = daysBetween(launchDate, date);
  const ls = SHUFFLED_SCAMS.length;
  const lf = SHUFFLED_SAFES.length;

  const picked: MessageRecord[] = [
    SHUFFLED_SCAMS[pm(3 * N, ls)]!,
    SHUFFLED_SCAMS[pm(3 * N + 1, ls)]!,
    SHUFFLED_SCAMS[pm(3 * N + 2, ls)]!,
    SHUFFLED_SAFES[pm(2 * N, lf)]!,
    SHUFFLED_SAFES[pm(2 * N + 1, lf)]!,
  ];

  const ordered = sortAndDeconflict(picked);
  return {
    puzzleNumber: N + 1,
    messages: ordered.map(toPublic),
    full: ordered,
  };
}
