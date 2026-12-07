// src/server/routes/init.ts
// OWNER: Ammar. GET /api/init — returns puzzle metadata and player status.
import type { IncomingMessage, ServerResponse } from 'node:http';
import { context } from '@devvit/server';
import { redis } from '@devvit/redis';
import { REDIS_KEYS } from '../data/keys.js';
import { json, APIError } from '../lib/http.js';
import type { StoredAnswer } from '../../shared/types.js';
import { getPuzzleForDate } from '../puzzle/select.js';

export async function handleInit(_req: IncomingMessage, res: ServerResponse): Promise<void> {
  const { postId, userId, username, snoovatar } = context;

  if (!postId) throw new APIError(400, 'No postId in context');

  const postDate = await redis.get(REDIS_KEYS.postDate(postId));
  if (!postDate) throw new APIError(404, 'Post not configured');

  const launchDate = (await redis.get(REDIS_KEYS.launchDate)) ?? postDate;
  const todayUTC = new Date().toISOString().slice(0, 10);

  const { puzzleNumber, messages } = getPuzzleForDate(postDate, launchDate);

  let status: 'new' | 'in_progress' | 'completed' = 'new';
  let progress = 0;
  let streak = 0;
  let bestStreak = 0;

  if (userId) {
    const playKey = REDIS_KEYS.play(postDate, userId);
    const play = await redis.hGetAll(playKey);
    if (play?.finishedAt) {
      status = 'completed';
    } else if (play?.answers) {
      const answers: StoredAnswer[] = JSON.parse(play.answers) as StoredAnswer[];
      progress = answers.length;
      status = progress > 0 ? 'in_progress' : 'new';
    }

    const userData = await redis.hGetAll(REDIS_KEYS.user(userId));
    streak = Number(userData?.streak ?? 0);
    bestStreak = Number(userData?.bestStreak ?? 0);
  }

  json(res, {
    puzzleNumber,
    date: postDate,
    isToday: postDate === todayUTC,
    username: username ?? null,
    snoovatarUrl: snoovatar ?? null,
    streak,
    bestStreak,
    status,
    progress,
    messages,
  });
}
