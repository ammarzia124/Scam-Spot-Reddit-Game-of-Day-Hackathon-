import { context, reddit, redis } from '@devvit/web/server';
import { REDIS_KEYS } from '../data/keys';
import { todayUTC, daysBetween } from './dates';

/**
 * Creates today's ScamSpot post exactly once per UTC day (idempotent).
 * Used by the install trigger, the daily scheduler task and the moderator menu.
 */
export const ensureDailyPost = async (): Promise<{ postId: string; created: boolean }> => {
  const today = todayUTC();

  // First run ever: remember puzzle #1's date.
  let launchDate = await redis.get(REDIS_KEYS.launchDate);
  if (!launchDate) {
    launchDate = today;
    await redis.set(REDIS_KEYS.launchDate, launchDate);
  }

  const existing = await redis.get(REDIS_KEYS.dailyPostId(today));
  if (existing) return { postId: existing, created: false };

  const puzzleNumber = daysBetween(launchDate, today) + 1;
  const pretty = new Date(`${today}T00:00:00Z`).toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    timeZone: 'UTC',
  });

  const post = await reddit.submitCustomPost({
    subredditName: context.subredditName,
    title: `ScamSpot #${puzzleNumber} · ${pretty} — Can you spot today's scams?`,
  });

  await redis.set(REDIS_KEYS.dailyPostId(today), post.id);
  await redis.set(REDIS_KEYS.postDate(post.id), today);
  return { postId: post.id, created: true };
};
