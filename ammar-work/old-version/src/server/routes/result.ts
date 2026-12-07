// src/server/routes/result.ts
// OWNER: Ammar. GET /api/result — returns finished player result. 403 if not finished.
import type { IncomingMessage, ServerResponse } from 'node:http';
import { context } from '@devvit/server';
import { redis } from '@devvit/redis';
import { REDIS_KEYS } from '../data/keys.js';
import { GAME_CONFIG } from '../../shared/constants.js';
import { json, APIError } from '../lib/http.js';
import type { StoredAnswer, Result } from '../../shared/types.js';
import { buildGrid, calcScore } from '../game/scoring.js';
import { getPuzzleForDate } from '../puzzle/select.js';

export async function handleResult(_req: IncomingMessage, res: ServerResponse): Promise<void> {
  const { postId, userId } = context;

  if (!userId) throw new APIError(401, 'Not authenticated');
  if (!postId) throw new APIError(400, 'No postId in context');

  const postDate = await redis.get(REDIS_KEYS.postDate(postId));
  if (!postDate) throw new APIError(404, 'Post not configured');

  const play = await redis.hGetAll(REDIS_KEYS.play(postDate, userId));
  if (!play?.finishedAt) throw new APIError(403, 'Puzzle not finished yet');

  const launchDate = (await redis.get(REDIS_KEYS.launchDate)) ?? postDate;
  const todayUTC = new Date().toISOString().slice(0, 10);
  const isToday = postDate === todayUTC;

  const { full: records } = getPuzzleForDate(postDate, launchDate);
  const answers: StoredAnswer[] = JSON.parse(play.answers ?? '[]') as StoredAnswer[];
  const { score, flagsFound } = calcScore(answers, records);
  const grid = buildGrid(answers, records);

  let rank = 0;
  let totalPlayers = 0;
  if (isToday) {
    try {
      totalPlayers = await (redis as unknown as Record<string, Function>)['zCard'](REDIS_KEYS.leaderboard(postDate)) as number;
      const rawRank: number = await (redis as unknown as Record<string, Function>)['zRank'](REDIS_KEYS.leaderboard(postDate), userId);
      rank = totalPlayers - rawRank;
    } catch {
      console.warn('RISK-ZCARD: falling back to O(n) scan for rank');
      const all = await redis.zRange(REDIS_KEYS.leaderboard(postDate), 0, 999, { by: 'rank', reverse: true });
      totalPlayers = all.length;
      rank = (all as Array<{ member: string }>).findIndex((e) => e.member === userId) + 1;
    }
  }

  const userData = await redis.hGetAll(REDIS_KEYS.user(userId));

  const perMessagePct: number[] = await Promise.all(
    records.map(async (r) => {
      const t = Number((await redis.get(REDIS_KEYS.statsTotal(postDate, r.id))) ?? 0);
      const c = Number((await redis.get(REDIS_KEYS.statsCorrect(postDate, r.id))) ?? 0);
      return t >= GAME_CONFIG.COMMUNITY_MIN_RESPONSES ? Math.round((c / t) * 100) : -1;
    }),
  );

  const result: Result = {
    score,
    flagsFound,
    grid,
    streak: Number(userData?.streak ?? 1),
    bestStreak: Number(userData?.bestStreak ?? 1),
    rank,
    totalPlayers,
    perMessagePct,
  };

  json(res, result);
}
