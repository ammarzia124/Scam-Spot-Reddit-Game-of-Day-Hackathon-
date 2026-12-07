// src/server/index.ts
// OWNER: Ammar. Starts the Node.js HTTP server and routes requests to handlers.
import { createServer, getServerPort } from '@devvit/server';
import { withErrorHandling } from './lib/http.js';
import { handleInit } from './routes/init.js';
import { handleAnswer } from './routes/answer.js';
import { handleResult } from './routes/result.js';
import { handleShare } from './routes/share.js';
import { handleLeaderboard } from './routes/leaderboard.js';
import { handleDailyPost } from './routes/internal/dailyPost.js';

export function startServer(): void {
  createServer(async (req, res) => {
    const url = req.url ?? '/';
    const method = req.method?.toUpperCase() ?? 'GET';
    const path = url.split('?')[0];
    const route = `${method} ${path}`;

    switch (route) {
      case 'GET /api/init':
        return withErrorHandling(handleInit)(req, res);
      case 'POST /api/answer':
        return withErrorHandling(handleAnswer)(req, res);
      case 'GET /api/result':
        return withErrorHandling(handleResult)(req, res);
      case 'POST /api/share':
        return withErrorHandling(handleShare)(req, res);
      case 'GET /api/leaderboard':
        return withErrorHandling(handleLeaderboard)(req, res);
      case 'POST /internal/daily-post':
        return withErrorHandling(handleDailyPost)(req, res);
      default:
        res.writeHead(404);
        res.end(JSON.stringify({ error: 'Not found' }));
    }
  }).listen(getServerPort());
}
