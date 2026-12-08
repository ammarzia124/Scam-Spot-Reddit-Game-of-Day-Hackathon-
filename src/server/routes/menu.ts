import { Hono } from 'hono';
import type { UiResponse } from '@devvit/web/shared';
import { context } from '@devvit/web/server';
import { ensureDailyPost } from '../core/post';

export const menu = new Hono();

/** Moderator menu: "ScamSpot: create today's post" (safe to press twice). */
menu.post('/post-create', async (c) => {
  try {
    const { postId, created } = await ensureDailyPost();
    return c.json<UiResponse>(
      created
        ? { navigateTo: `https://reddit.com/r/${context.subredditName}/comments/${postId}` }
        : { showToast: "Today's ScamSpot post already exists." },
      200
    );
  } catch (error) {
    console.error(`Error creating post: ${error}`);
    return c.json<UiResponse>({ showToast: 'Failed to create post' }, 400);
  }
});
