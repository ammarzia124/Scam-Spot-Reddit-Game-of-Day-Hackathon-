import { Hono } from 'hono';
import { ensureDailyPost } from '../core/post';

export const scheduler = new Hono();

/** Cron (devvit.json): every day at 00:00 UTC, post the new puzzle. Idempotent. */
scheduler.post('/daily-post', async (c) => {
  try {
    const result = await ensureDailyPost();
    console.log(`Daily post: ${result.postId} (created: ${result.created})`);
    return c.json({ status: 'ok', ...result }, 200);
  } catch (error) {
    console.error(`Daily post failed: ${error}`);
    return c.json({ status: 'error' }, 500);
  }
});
