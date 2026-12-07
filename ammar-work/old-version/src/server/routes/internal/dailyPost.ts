// src/server/routes/internal/dailyPost.ts
// OWNER: Ammar. POST /internal/daily-post — idempotent daily post creator (scheduler + menu item).
import type { IncomingMessage, ServerResponse } from 'node:http';
import { context } from '@devvit/server';
import { redis } from '@devvit/redis';
import { reddit } from '@devvit/reddit';
import { REDIS_KEYS } from '../../data/keys.js';
import { json } from '../../lib/http.js';

export async function handleDailyPost(_req: IncomingMessage, res: ServerResponse): Promise<void> {
  const { subredditId } = context;

  const today = new Date().toISOString().slice(0, 10);
  const idKey = REDIS_KEYS.dailyPostId(today);
  const existing = await redis.get(idKey);

  if (existing) {
    json(res, { ok: true, postId: existing, created: false });
    return;
  }

  const launchDate = (await redis.get(REDIS_KEYS.launchDate)) ?? today;
  const N = Math.round((Date.parse(today) - Date.parse(launchDate)) / 86_400_000) + 1;

  const sub = await reddit.getSubredditById(subredditId);
  if (!sub) throw new Error('Subreddit not found');
  const post = await reddit.submitCustomPost({
    title: `ScamSpot #${N} · ${today} — Can you spot today's scams?`,
    subredditName: sub.name,
  });

  await redis.set(idKey, post.id);
  await redis.set(REDIS_KEYS.postDate(post.id), today);

  json(res, { ok: true, postId: post.id, created: true });
}
