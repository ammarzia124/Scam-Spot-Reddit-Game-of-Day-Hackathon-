// src/server/routes/share.ts
// OWNER: Ammar. POST /api/share — posts one share comment per user per day.
import type { IncomingMessage, ServerResponse } from 'node:http';
import { context } from '@devvit/server';
import { redis } from '@devvit/redis';
import { reddit } from '@devvit/reddit';
import { REDIS_KEYS } from '../data/keys.js';
import { json, APIError } from '../lib/http.js';
import type { StoredAnswer } from '../../shared/types.js';
import { buildGrid, calcScore } from '../game/scoring.js';
import { getPuzzleForDate } from '../puzzle/select.js';

export async function handleShare(_req: IncomingMessage, res: ServerResponse): Promise<void> {
  const { postId, userId, username } = context;

  if (!userId || !username) throw new APIError(401, 'Not authenticated');
  if (!postId) throw new APIError(400, 'No postId in context');

  const postDate = await redis.get(REDIS_KEYS.postDate(postId));
  if (!postDate) throw new APIError(404, 'Post not configured');

  const play = await redis.hGetAll(REDIS_KEYS.play(postDate, userId));
  if (!play?.finishedAt) throw new APIError(403, 'Puzzle not finished yet');

  const shareKey = REDIS_KEYS.shareUsed(postDate, userId);
  // Atomic SET NX: only the first concurrent request claims the slot; second gets 409.
  // ponytail: RISK-SETNX — verify redis.set NX option in playtest; fallback: get-then-set (non-atomic)
  const acquired = await (redis as unknown as Record<string, Function>)['set'](shareKey, '1', { NX: true, EX: 86_400 }) as string | null;
  if (!acquired) throw new APIError(409, 'Already shared today');

  const launchDate = (await redis.get(REDIS_KEYS.launchDate)) ?? postDate;
  const { puzzleNumber, full: records } = getPuzzleForDate(postDate, launchDate);
  const answers: StoredAnswer[] = JSON.parse(play.answers ?? '[]') as StoredAnswer[];
  const { score } = calcScore(answers, records);
  const grid = buildGrid(answers, records);

  const userData = await redis.hGetAll(REDIS_KEYS.user(userId));
  const streak = Number(userData?.streak ?? 1);
  const shareText = `ScamSpot #${puzzleNumber} — ${score}/5 🛡️ ${grid} 🔥 ${streak}-day streak`;
  const commentText = `u/${username} scored: ${shareText}`;

  let commentUrl: string | undefined;
  try {
    // RISK-03: comment.permalink field name may differ — log and fall back
    const comment = await reddit.submitComment({ id: postId, text: commentText });
    const permalink = (comment as unknown as Record<string, string>)?.permalink;
    commentUrl = permalink ? `https://reddit.com${permalink}` : undefined;
  } catch (e) {
    console.error('Share comment failed:', e);
  }

  json(res, { ok: true, shareText, commentUrl: commentUrl ?? null });
}
