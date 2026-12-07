# ScamSpot: Deploy to Reddit (Devvit Web)

This folder is the deployable app. It's built on Reddit's official Devvit Web React template.
It contains Ammar's server logic (puzzle engine, scoring, streaks, leaderboard, share, scheduler)
and Fizza's gameplay UI. `ammar-work/` and `fizza-work/` are the original sources and are not deployed.

## Requirements
- Node.js 22 or newer (`node -v`)
- A Reddit account

## Commands (run inside this `scamspot/` folder)
```bash
npm install
npm run login        # opens the browser: log in to Reddit and press "Allow"
npm run dev          # playtest: builds and installs on a private test subreddit, prints its link
```
1. Open the subreddit link printed in the terminal.
2. If no post appears, open the subreddit's "..." mod menu and choose **"ScamSpot: create today's post"**.
3. Play the whole game: splash, "Play today's puzzle", 5 messages, result.
4. Stop the playtest with `Ctrl + C`.

```bash
npm run deploy       # type-check + lint + devvit upload
```
- The app page is then `https://developers.reddit.com/apps/scamspot-daily`
- If the name is taken, change `"name"` in `devvit.json` and `package.json` (lowercase, dashes only).

## Put it on the public test subreddit (for judges)
1. Open `https://developers.reddit.com/apps/scamspot-daily`, press **Install**, and choose our public test subreddit (fewer than 200 members).
2. Installing creates today's post automatically. If it doesn't, use the mod menu item above.
3. Copy that post's link: this is the **demo post** link for Devpost.

## How it works
| Piece | Where |
|---|---|
| Inline feed view (splash) | `src/client/splash.tsx` |
| Game (expanded view) | `src/client/game.tsx` → `App.tsx` + `components/game/*` |
| API: `/api/init`, `/api/answer`, `/api/result`, `/api/share`, `/api/leaderboard` | `src/server/routes/api.ts` |
| Daily post at 00:00 UTC (cron) | `devvit.json` → `/internal/scheduler/daily-post` |
| First post on install | `/internal/triggers/on-app-install` |
| Message bank (answers stay on the server) | `src/server/content/messages.json` |
| Redis keys | `src/server/data/keys.ts` |
