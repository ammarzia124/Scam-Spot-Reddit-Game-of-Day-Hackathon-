// src/server/routes/leaderboard.ts
// OWNER: Ammar. GET /api/leaderboard?limit=10 — top players for today's puzzle.
import type { IncomingMessage, ServerResponse } from 'node:http';
import { context } from '@devvit/server';
import { redis } from '@devvit/redis';
import { REDIS_KEYS } from '../data/keys.js';
import { GAME_CONFIG } from '../../shared/constants.js';
import { json, APIError } from '../lib/http.js';

export async function handleLeaderboard(req: IncomingMessage, res: ServerResponse): Promise<void> {
  const { postId, userId } = context;

  if (!postId) throw new APIError(400, 'No postId in context');

  const postDate = await redis.get(REDIS_KEYS.postDate(postId));
  if (!postDate) throw new APIError(404, 'Post not configured');

  const rawLimit = new URL(req.url ?? '/', 'http://x').searchParams.get('limit');
  const parsed = parseInt(rawLimit ?? '', 10);
  const limit = isNaN(parsed)
    ? GAME_CONFIG.LEADERBOARD_DEFAULT_LIMIT
    : Math.min(parsed, GAME_CONFIG.LEADERBOARD_MAX_LIMIT);

  const lbKey = REDIS_KEYS.leaderboard(postDate);
  let totalPlayers = 0;
  let topMembers: string[] = [];

  try {
    // ponytail: RISK-ZCARD — cast until confirmed in types
    totalPlayers = await (redis as unknown as Record<string, Function>)['zCard'](lbKey) as number;
    const raw = await redis.zRange(lbKey, 0, limit - 1, { by: 'rank', reverse: true });
    topMembers = (raw as Array<{ member: string }>).map((e) => e.member);
  } catch {
    console.warn('RISK-ZCARD: falling back to O(n) scan for leaderboard');
    const all = await redis.zRange(lbKey, 0, 999, { by: 'rank', reverse: true });
    totalPlayers = all.length;
    topMembers = (all as Array<{ member: string }>).slice(0, limit).map((e) => e.member);
  }

  const entries = await Promise.all(
    topMembers.map(async (uid, i) => {
      const play = await redis.hGetAll(REDIS_KEYS.play(postDate, uid));
      return {
        rank: i + 1,
        userId: uid,
        score: Number(play?.score ?? 0),
      };
    }),
  );

  let myRank: number | null = null;
  if (userId) {
    try {
      const rawRank: number = await (redis as unknown as Record<string, Function>)['zRank'](lbKey, userId);
      myRank = totalPlayers - rawRank;
    } catch {
      const all = await redis.zRange(lbKey, 0, 999, { by: 'rank', reverse: true });
      const idx = (all as Array<{ member: string }>).findIndex((e) => e.member === userId);
      myRank = idx >= 0 ? idx + 1 : null;
    }
  }

  json(res, { entries, totalPlayers, myRank });
}
