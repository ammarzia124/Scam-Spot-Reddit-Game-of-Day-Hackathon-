// src/server/data/keys.ts
// OWNER: Ammar. ALL Redis key builders live here — no raw string keys anywhere else.

/** All Redis key builders — import this, never construct keys by hand. */
export const REDIS_KEYS = {
  // Post → puzzle date mapping (reverse lookup)
  postDate:          (postId: string)                   => `post:${postId}`,
  // Date → post ID (idempotency guard for daily post creation)
  dailyPostId:       (date: string)                     => `daily:${date}:postId`,
  // Per-player game session for a given date
  play:              (date: string, userId: string)     => `play:${date}:${userId}`,
  // Community stats per message per date (string keys for atomic incrBy)
  statsTotal:        (date: string, msgId: string)      => `stats:${date}:${msgId}:total`,
  statsCorrect:      (date: string, msgId: string)      => `stats:${date}:${msgId}:correct`,
  // Leaderboard sorted set for a given date
  leaderboard:       (date: string)                     => `lb:${date}`,
  // Per-user persistent data (streak, bestStreak, etc.)
  user:              (userId: string)                   => `user:${userId}`,
  // Share limit flag (1 share per user per day)
  shareUsed:         (date: string, userId: string)     => `share:${date}:${userId}`,
  // App-level config
  launchDate:        'config:launchDate',
} as const;
