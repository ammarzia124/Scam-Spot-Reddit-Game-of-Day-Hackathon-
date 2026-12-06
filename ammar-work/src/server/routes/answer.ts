// src/server/routes/answer.ts
// OWNER: Ammar. POST /api/answer — scores a player's answer, updates Redis, returns lesson + community stats.
import type { IncomingMessage, ServerResponse } from 'node:http';
import { context } from '@devvit/server';
import { redis } from '@devvit/redis';
import { z } from 'zod';
import { getPuzzleForDate } from '../puzzle/select.js';
import { buildGrid, calcScore, lbScore } from '../game/scoring.js';
import { computeStreak } from '../game/streak.js';
import { REDIS_KEYS } from '../data/keys.js';
import { GAME_CONFIG } from '../../shared/constants.js';
import { json, APIError, readBody } from '../lib/http.js';
import type { StoredAnswer, AnswerResult, Result } from '../../shared/types.js';

const BodySchema = z.object({
  messageId: z.string().min(1).max(100),
  verdict: z.enum(['scam', 'safe']),
  sid: z.string().min(1).max(100).optional(),
}).refine(
  (d) => d.verdict === 'safe' || d.sid !== undefined,
  { message: 'sid is required when verdict is scam', path: ['sid'] },
);

export async function handleAnswer(req: IncomingMessage, res: ServerResponse): Promise<void> {
  const { postId, userId } = context;

  if (!userId) throw new APIError(401, 'Not authenticated');
  if (!postId) throw new APIError(400, 'No postId in context');

  const rawBody = await readBody(req);
  let body: z.infer<typeof BodySchema>;
  try {
    body = BodySchema.parse(rawBody);
  } catch (e) {
    throw new APIError(400, e instanceof z.ZodError ? (e.issues[0]?.message ?? 'Invalid request') : 'Invalid body');
  }

  const { messageId, verdict, sid } = body;

  const postDate = await redis.get(REDIS_KEYS.postDate(postId));
  if (!postDate) throw new APIError(404, 'Post not configured');

  const launchDate = (await redis.get(REDIS_KEYS.launchDate)) ?? postDate;
  const todayUTC = new Date().toISOString().slice(0, 10);
  const isToday = postDate === todayUTC;

  const playKey = REDIS_KEYS.play(postDate, userId);

  // Distributed lock: prevents parallel POST /api/answer requests from racing on the same play key.
  // ponytail: RISK-SETNX — verify redis.set NX option exists in playtest; 10 s TTL is a safe net
  const lockKey = `${playKey}:lock`;
  const lockAcquired = await (redis as unknown as Record<string, Function>)['set'](lockKey, '1', { NX: true, EX: 10 }) as string | null;
  if (!lockAcquired) throw new APIError(409, 'Request in progress — please wait a moment');

  try {
    const playData = await redis.hGetAll(playKey);

    if (playData?.finishedAt) throw new APIError(409, 'Already completed this puzzle');

    const existing: StoredAnswer[] = playData?.answers
      ? (JSON.parse(playData.answers) as StoredAnswer[])
      : [];

    if (existing.some((a) => a.messageId === messageId)) {
      throw new APIError(409, 'Already answered this message');
    }

    const { full: records } = getPuzzleForDate(postDate, launchDate);
    const record = records.find((r) => r.id === messageId);
    if (!record) throw new APIError(400, 'Invalid messageId');

    const verdictCorrect = verdict === (record.isScam ? 'scam' : 'safe');
    const flagCorrect: boolean | null = record.isScam
      ? (sid != null && record.flagSids.includes(sid))
      : null;

    await redis.incrBy(REDIS_KEYS.statsTotal(postDate, messageId), 1);
    if (verdictCorrect) await redis.incrBy(REDIS_KEYS.statsCorrect(postDate, messageId), 1);

    const totalStr = await redis.get(REDIS_KEYS.statsTotal(postDate, messageId));
    const correctStr = await redis.get(REDIS_KEYS.statsCorrect(postDate, messageId));
    const total = Number(totalStr ?? 0);
    const correct = Number(correctStr ?? 0);
    const communityPctCorrect = total >= GAME_CONFIG.COMMUNITY_MIN_RESPONSES
      ? Math.round((correct / total) * 100)
      : -1;

    const newAnswer: StoredAnswer = { messageId, verdict, sid, verdictCorrect, flagCorrect };
    const updatedAnswers: StoredAnswer[] = [...existing, newAnswer];
    const isLast = updatedAnswers.length === records.length;

    const fields: Record<string, string> = { answers: JSON.stringify(updatedAnswers) };
    if (existing.length === 0) fields.startedAt = new Date().toISOString();

    let result: Result | undefined;

    if (isLast) {
      const finishedAt = new Date().toISOString();
      const startedAt = playData?.startedAt ?? finishedAt;
      const timeSec = Math.round((Date.parse(finishedAt) - Date.parse(startedAt)) / 1000);

      const { score, flagsFound } = calcScore(updatedAnswers, records);
      const grid = buildGrid(updatedAnswers, records);

      fields.finishedAt = finishedAt;
      fields.score = String(score);
      fields.flags = String(flagsFound);

      let rank = 0;
      let totalPlayers = 0;
      let streak = 1;
      let bestStreak = 1;

      if (isToday) {
        await redis.zAdd(REDIS_KEYS.leaderboard(postDate), {
          score: lbScore(score, flagsFound, timeSec),
          member: userId,
        });

        try {
          totalPlayers = await (redis as unknown as Record<string, Function>)['zCard'](REDIS_KEYS.leaderboard(postDate)) as number;
          const rawRank: number = await (redis as unknown as Record<string, Function>)['zRank'](REDIS_KEYS.leaderboard(postDate), userId);
          rank = totalPlayers - rawRank;
        } catch {
          // ponytail: RISK-ZCARD fallback — O(n) scan, upgrade when zCard/zRank confirmed available
          console.warn('RISK-ZCARD: falling back to O(n) scan for rank');
          const all = await redis.zRange(REDIS_KEYS.leaderboard(postDate), 0, 999, { by: 'rank', reverse: true });
          totalPlayers = all.length;
          rank = (all as Array<{ member: string }>).findIndex((e) => e.member === userId) + 1;
        }

        const userKey = REDIS_KEYS.user(userId);
        const userData = await redis.hGetAll(userKey);
        const streakResult = computeStreak(
          userData?.lastPlayedDate ?? null,
          postDate,
          Number(userData?.streak ?? 0),
          Number(userData?.bestStreak ?? 0),
        );
        streak = streakResult.streak;
        bestStreak = streakResult.bestStreak;

        await redis.hSet(userKey, {
          streak: String(streak),
          bestStreak: String(bestStreak),
          lastPlayedDate: postDate,
          totalPlayed: String(Number(userData?.totalPlayed ?? 0) + 1),
        });
      }

      const perMessagePct: number[] = await Promise.all(
        records.map(async (r) => {
          const t = Number((await redis.get(REDIS_KEYS.statsTotal(postDate, r.id))) ?? 0);
          const c = Number((await redis.get(REDIS_KEYS.statsCorrect(postDate, r.id))) ?? 0);
          return t >= GAME_CONFIG.COMMUNITY_MIN_RESPONSES ? Math.round((c / t) * 100) : -1;
        }),
      );

      result = { score, flagsFound, grid, streak, bestStreak, rank, totalPlayers, perMessagePct };
    }

    await redis.hSet(playKey, fields);

    const response: AnswerResult = {
      messageId,
      verdictCorrect,
      flagCorrect,
      isScam: record.isScam,
      flagSids: record.flagSids,
      lesson: record.lesson,
      communityPctCorrect,
      done: isLast,
      result,
    };
    json(res, response);
  } finally {
    // Release lock regardless of success or error; 10 s TTL is a fallback if del fails
    await (redis as unknown as Record<string, Function>)['del'](lockKey).catch(() => undefined);
  }
}
