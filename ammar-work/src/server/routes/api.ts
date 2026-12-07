import { Hono, type Context as HonoContext } from 'hono';
import { context, redis, reddit } from '@devvit/web/server';
import { z } from 'zod';
import { REDIS_KEYS } from '../data/keys';
import { getPuzzleForDate } from '../puzzle/select';
import { buildGrid, calcScore, lbScore } from '../game/scoring';
import { computeStreak } from '../game/streak';
import { todayUTC } from '../core/dates';
import { GAME_CONFIG } from '../../shared/constants';
import type {
  AnswerResult,
  GameStatus,
  InitResponse,
  LeaderboardResponse,
  MessageRecord,
  Result,
  ShareResponse,
  StoredAnswer,
} from '../../shared/types';

export const api = new Hono();

class ApiError extends Error {
  constructor(
    public readonly status: 400 | 401 | 403 | 404 | 409 | 429,
    message: string
  ) {
    super(message);
  }
}

const fail = (c: HonoContext, err: unknown) => {
  if (err instanceof ApiError) return c.json({ error: err.message }, err.status);
  console.error('ScamSpot API error:', err);
  return c.json({ error: 'Something went wrong. Please try again.' }, 500);
};

type PostId = NonNullable<typeof context.postId>;

const requirePost = (): PostId => {
  if (!context.postId) throw new ApiError(400, 'Open ScamSpot from a Reddit post.');
  return context.postId;
};

const requireUser = (): string => {
  if (!context.userId) throw new ApiError(401, 'Log in to Reddit to play ScamSpot.');
  return context.userId;
};

/** The puzzle date belongs to the post, not to "now". Unknown posts adopt today's date. */
const getPostDate = async (postId: string): Promise<string> => {
  const stored = await redis.get(REDIS_KEYS.postDate(postId));
  if (stored) return stored;
  const today = todayUTC();
  await redis.set(REDIS_KEYS.postDate(postId), today);
  return today;
};

const getLaunchDate = async (fallback: string): Promise<string> => {
  const stored = await redis.get(REDIS_KEYS.launchDate);
  if (stored) return stored;
  await redis.set(REDIS_KEYS.launchDate, fallback);
  return fallback;
};

const readAnswers = (raw: string | undefined): StoredAnswer[] => {
  if (!raw) return [];
  try {
    return JSON.parse(raw) as StoredAnswer[];
  } catch {
    return [];
  }
};

const pct = async (date: string, msgId: string): Promise<number> => {
  const [t, c] = await Promise.all([
    redis.get(REDIS_KEYS.statsTotal(date, msgId)),
    redis.get(REDIS_KEYS.statsCorrect(date, msgId)),
  ]);
  const total = Number(t ?? 0);
  const correct = Number(c ?? 0);
  return total >= GAME_CONFIG.COMMUNITY_MIN_RESPONSES ? Math.round((correct / total) * 100) : -1;
};

const rankOf = async (date: string, userId: string) => {
  const key = REDIS_KEYS.leaderboard(date);
  const totalPlayers = await redis.zCard(key);
  const rawRank = await redis.zRank(key, userId);
  const rank = rawRank === undefined ? 0 : totalPlayers - rawRank;
  return { rank, totalPlayers };
};

/** Atomic "first caller wins" guard built on INCR (works without SET NX semantics). */
const claimOnce = async (key: string, ttlSec: number): Promise<boolean> => {
  const n = await redis.incrBy(key, 1);
  if (n === 1) await redis.expire(key, ttlSec);
  return n === 1;
};

const buildResult = async (
  date: string,
  userId: string,
  answers: StoredAnswer[],
  records: MessageRecord[],
  isToday: boolean
): Promise<Result> => {
  const { score, flagsFound } = calcScore(answers, records);
  const grid = buildGrid(answers, records);
  const userData = await redis.hGetAll(REDIS_KEYS.user(userId));
  const { rank, totalPlayers } = isToday ? await rankOf(date, userId) : { rank: 0, totalPlayers: 0 };
  const perMessagePct = await Promise.all(records.map((r) => pct(date, r.id)));
  return {
    score,
    flagsFound,
    grid,
    streak: Number(userData.streak ?? 0),
    bestStreak: Number(userData.bestStreak ?? 0),
    rank,
    totalPlayers,
    perMessagePct,
  };
};

const setStreakFlair = async (username: string, streak: number) => {
  if (streak < 2) return;
  try {
    await reddit.setUserFlair({
      subredditName: context.subredditName,
      username,
      text: `🛡️ Scam Hunter · ${streak}d`,
    });
  } catch (err) {
    console.warn('Streak flair skipped:', err);
  }
};

// ─── GET /api/init ────────────────────────────────────────────────────────────
api.get('/init', async (c) => {
  try {
    const postId = requirePost();
    const date = await getPostDate(postId);
    const launchDate = await getLaunchDate(date);
    const { puzzleNumber, messages } = getPuzzleForDate(date, launchDate);

    let status: GameStatus = 'new';
    let progress = 0;
    let streak = 0;
    let bestStreak = 0;

    const { userId } = context;
    if (userId) {
      const play = await redis.hGetAll(REDIS_KEYS.play(date, userId));
      if (play.finishedAt) status = 'completed';
      else {
        progress = readAnswers(play.answers).length;
        status = progress > 0 ? 'in_progress' : 'new';
      }
      const userData = await redis.hGetAll(REDIS_KEYS.user(userId));
      streak = Number(userData.streak ?? 0);
      bestStreak = Number(userData.bestStreak ?? 0);
    }

    const body: InitResponse = {
      puzzleNumber,
      date,
      isToday: date === todayUTC(),
      username: context.username ?? null,
      snoovatarUrl: context.snoovatar ?? null,
      streak,
      bestStreak,
      status,
      progress,
      messages,
    };
    return c.json(body);
  } catch (err) {
    return fail(c, err);
  }
});

// ─── POST /api/answer ─────────────────────────────────────────────────────────
const AnswerSchema = z
  .object({
    messageId: z.string().min(1).max(100),
    verdict: z.enum(['scam', 'safe']),
    sid: z.string().min(1).max(100).optional(),
  })
  .strict();

api.post('/answer', async (c) => {
  try {
    const postId = requirePost();
    const userId = requireUser();

    const parsed = AnswerSchema.safeParse(await c.req.json().catch(() => null));
    if (!parsed.success) throw new ApiError(400, 'Invalid answer.');
    const { messageId, verdict, sid } = parsed.data;

    const date = await getPostDate(postId);
    const launchDate = await getLaunchDate(date);
    const isToday = date === todayUTC();
    const playKey = REDIS_KEYS.play(date, userId);

    const { full: records } = getPuzzleForDate(date, launchDate);
    const record = records.find((r) => r.id === messageId);
    if (!record) throw new ApiError(400, 'That message is not part of this puzzle.');

    // One answer per message, even with double taps / parallel requests.
    const claimKey = `${playKey}:answered:${messageId}`;
    if (!(await claimOnce(claimKey, 172_800))) {
      throw new ApiError(409, 'You already answered this message.');
    }

    try {
    const play = await redis.hGetAll(playKey);
    if (play.finishedAt) throw new ApiError(409, "You've already finished today's ScamSpot.");

    const existing = readAnswers(play.answers).filter((a) => a.messageId !== messageId);
    const verdictCorrect = verdict === (record.isScam ? 'scam' : 'safe');
    const flagCorrect = record.isScam ? sid !== undefined && record.flagSids.includes(sid) : null;

    await redis.incrBy(REDIS_KEYS.statsTotal(date, messageId), 1);
    if (verdictCorrect) await redis.incrBy(REDIS_KEYS.statsCorrect(date, messageId), 1);
    const communityPctCorrect = await pct(date, messageId);

    const stored: StoredAnswer = { messageId, verdict, verdictCorrect, flagCorrect };
    if (sid !== undefined) stored.sid = sid;
    const answers = [...existing, stored];
    const done = answers.length >= records.length;

    const nowIso = new Date().toISOString();
    const fields: Record<string, string> = { answers: JSON.stringify(answers) };
    if (!play.startedAt) fields.startedAt = nowIso;

    if (done) {
      const startedAt = play.startedAt ?? nowIso;
      const timeSec = Math.max(0, Math.round((Date.parse(nowIso) - Date.parse(startedAt)) / 1000));
      const { score, flagsFound } = calcScore(answers, records);
      fields.finishedAt = nowIso;
      fields.score = String(score);
      fields.flags = String(flagsFound);
      fields.timeSec = String(timeSec);

      if (isToday) {
        await redis.zAdd(REDIS_KEYS.leaderboard(date), {
          member: userId,
          score: lbScore(score, flagsFound, timeSec),
        });
        const userKey = REDIS_KEYS.user(userId);
        const userData = await redis.hGetAll(userKey);
        const s = computeStreak(
          userData.lastPlayedDate ?? null,
          date,
          Number(userData.streak ?? 0),
          Number(userData.bestStreak ?? 0)
        );
        await redis.hSet(userKey, {
          streak: String(s.streak),
          bestStreak: String(s.bestStreak),
          lastPlayedDate: date,
          totalPlayed: String(Number(userData.totalPlayed ?? 0) + 1),
          username: context.username ?? 'player',
        });
        if (context.username) await setStreakFlair(context.username, s.streak);
      }
    }

    await redis.hSet(playKey, fields);

    const body: AnswerResult = {
      messageId,
      verdictCorrect,
      flagCorrect,
      isScam: record.isScam,
      flagSids: record.flagSids,
      lesson: record.lesson,
      communityPctCorrect,
      done,
    };
    if (done) body.result = await buildResult(date, userId, answers, records, isToday);
    return c.json(body);
    } catch (err) {
      // Let the player retry this message if saving failed.
      if (!(err instanceof ApiError)) await redis.del(claimKey).catch(() => undefined);
      throw err;
    }
  } catch (err) {
    return fail(c, err);
  }
});

// ─── GET /api/result ──────────────────────────────────────────────────────────
api.get('/result', async (c) => {
  try {
    const postId = requirePost();
    const userId = requireUser();
    const date = await getPostDate(postId);
    const play = await redis.hGetAll(REDIS_KEYS.play(date, userId));
    if (!play.finishedAt) throw new ApiError(403, 'Finish the puzzle to see your result.');
    const launchDate = await getLaunchDate(date);
    const { full: records } = getPuzzleForDate(date, launchDate);
    const result = await buildResult(date, userId, readAnswers(play.answers), records, date === todayUTC());
    return c.json(result);
  } catch (err) {
    return fail(c, err);
  }
});

// ─── POST /api/share ──────────────────────────────────────────────────────────
api.post('/share', async (c) => {
  try {
    const postId = requirePost();
    const userId = requireUser();
    const date = await getPostDate(postId);
    const play = await redis.hGetAll(REDIS_KEYS.play(date, userId));
    if (!play.finishedAt) throw new ApiError(403, 'Finish the puzzle before sharing.');

    const launchDate = await getLaunchDate(date);
    const { puzzleNumber, full: records } = getPuzzleForDate(date, launchDate);
    const answers = readAnswers(play.answers);
    const { score } = calcScore(answers, records);
    const grid = buildGrid(answers, records);
    const userData = await redis.hGetAll(REDIS_KEYS.user(userId));
    const streak = Number(userData.streak ?? 0);
    const shareText =
      `ScamSpot #${puzzleNumber} — ${score}/5 🛡️ ${grid}` + (streak > 1 ? ` 🔥 ${streak}-day streak` : '');

    if (!(await claimOnce(REDIS_KEYS.shareUsed(date, userId), 172_800))) {
      const already: ShareResponse = { ok: false, shareText };
      return c.json(already);
    }

    let commentUrl: string | null = null;
    try {
      const name = context.username ?? 'A player';
      const comment = await reddit.submitComment({
        id: postId,
        text: `u/${name} scored: ${shareText}`,
      });
      commentUrl = comment.permalink ? `https://www.reddit.com${comment.permalink}` : null;
    } catch (err) {
      console.error('Share comment failed:', err);
    }
    const body: ShareResponse = { ok: true, shareText, commentUrl };
    return c.json(body);
  } catch (err) {
    return fail(c, err);
  }
});

// ─── GET /api/leaderboard ─────────────────────────────────────────────────────
api.get('/leaderboard', async (c) => {
  try {
    const postId = requirePost();
    const date = await getPostDate(postId);
    const requested = Number.parseInt(c.req.query('limit') ?? '', 10);
    const limit = Number.isNaN(requested)
      ? GAME_CONFIG.LEADERBOARD_DEFAULT_LIMIT
      : Math.max(1, Math.min(requested, GAME_CONFIG.LEADERBOARD_MAX_LIMIT));

    const key = REDIS_KEYS.leaderboard(date);
    const totalPlayers = await redis.zCard(key);
    const top = await redis.zRange(key, 0, limit - 1, { by: 'rank', reverse: true });

    const entries = await Promise.all(
      top.map(async (e, i) => {
        const [play, user] = await Promise.all([
          redis.hGetAll(REDIS_KEYS.play(date, e.member)),
          redis.hGetAll(REDIS_KEYS.user(e.member)),
        ]);
        return {
          rank: i + 1,
          userId: e.member,
          username: user.username ?? 'player',
          score: Number(play.score ?? 0),
        };
      })
    );

    let myRank: number | null = null;
    if (context.userId) {
      const r = await rankOf(date, context.userId);
      myRank = r.rank > 0 ? r.rank : null;
    }
    const body: LeaderboardResponse = { entries, totalPlayers, myRank };
    return c.json(body);
  } catch (err) {
    return fail(c, err);
  }
});
