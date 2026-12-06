// src/main.tsx
// Devvit entry: scheduler job, AppInstall trigger, mod menu.
// No addCustomPostType — post entrypoint is declared in devvit.json.
import { Devvit } from '@devvit/public-api';
import { SCHEDULER_JOBS, DAILY_POST_CRON } from './shared/constants.js';

Devvit.configure({
  redis: true,
  redditAPI: true,
  http: true,
});

// ── Helper: idempotent daily post creation ───────────────────────────────────
// ponytail: `any` on ctx — Devvit 0.15.6 callback types use broad runtime types
async function ensureDailyPost(ctx: any): Promise<void> {
  const today = new Date().toISOString().slice(0, 10);
  const idKey = `daily:${today}:postId`;
  const existing = await ctx.redis.get(idKey) as string | null;
  if (existing) return;

  const launchDate = ((await ctx.redis.get('config:launchDate')) as string | null) ?? today;
  const N = Math.round((Date.parse(today) - Date.parse(launchDate)) / 86_400_000) + 1;

  const sub = await ctx.reddit.getSubredditById(ctx.subredditId);
  if (!sub) return;

  // submitCustomPost — entrypoint in devvit.json handles web-view rendering
  const post = await ctx.reddit.submitCustomPost({
    subredditName: sub.name,
    title: `ScamSpot #${N} · ${today} — Can you spot today’s scams?`,
  });

  await ctx.redis.set(idKey, post.id as string);
  await ctx.redis.set(`post:${post.id}`, today);
}

// ── Scheduler job: creates today's post at midnight UTC ─────────────────────
Devvit.addSchedulerJob({
  name: SCHEDULER_JOBS.DAILY_POST,
  onRun: async (_event: unknown, ctx: any) => {
    await ensureDailyPost(ctx);
  },
});

// ── AppInstall trigger: schedule daily job + first post ──────────────────────
Devvit.addTrigger({
  event: 'AppInstall',
  onEvent: async (_event: unknown, ctx: any) => {
    const existing = (await ctx.redis.get('config:launchDate')) as string | null;
    if (!existing) {
      await ctx.redis.set('config:launchDate', new Date().toISOString().slice(0, 10));
    }
    // Cancel existing jobs before creating to avoid duplicate cron runs on reinstall
    const existingJobs = await ctx.scheduler.listJobs() as Array<{ id: string; name: string }>;
    for (const j of existingJobs) {
      if (j.name === SCHEDULER_JOBS.DAILY_POST) await ctx.scheduler.cancelJob(j.id);
    }
    await ctx.scheduler.runJob({ name: SCHEDULER_JOBS.DAILY_POST, cron: DAILY_POST_CRON });
    await ensureDailyPost(ctx);
  },
});

// ── Moderator menu item: manual post creation ────────────────────────────────
Devvit.addMenuItem({
  label: "ScamSpot: create today's post",
  location: 'subreddit',
  forUserType: 'moderator',
  onPress: async (_event: unknown, ctx: any) => {
    await ensureDailyPost(ctx);
    ctx.ui.showToast({ text: "Today's ScamSpot post is ready!" });
  },
});

export default Devvit;
