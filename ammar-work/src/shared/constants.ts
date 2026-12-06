// src/shared/constants.ts
// OWNER: Ammar. Game config constants shared between client and server.
// Redis keys live in src/server/data/keys.ts (server-only).

export const GAME_CONFIG = {
  MESSAGES_PER_DAY: 5,
  SCAMS_PER_DAY: 3,
  SAFES_PER_DAY: 2,
  LESSON_MAX: 140,
  LEADERBOARD_DEFAULT_LIMIT: 10,
  LEADERBOARD_MAX_LIMIT: 25,
  // communityPctCorrect minimum responses before showing percentage (not "—")
  COMMUNITY_MIN_RESPONSES: 3,
} as const;

export const SCHEDULER_JOBS = {
  DAILY_POST: 'dailyPost',
} as const;

/** Cron expression: midnight UTC daily */
export const DAILY_POST_CRON = '0 0 * * *';
