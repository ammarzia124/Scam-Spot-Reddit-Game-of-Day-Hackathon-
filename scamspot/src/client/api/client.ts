// src/client/api/client.ts
// Typed HTTP client for all /api/* endpoints.
// VITE_MOCK=1 in .env.local activates mock mode (no Devvit runtime needed).
import type {
  InitResponse,
  AnswerRequest,
  AnswerResult,
  Result,
  ShareResponse,
  LeaderboardResponse,
} from '../../shared/types.js';
import { MOCK_MESSAGES } from './mock.js';

const IS_MOCK = import.meta.env.DEV && import.meta.env.VITE_MOCK === '1';

// RISK-02: If the webview runs on a different origin than the HTTP handlers,
// set this via postMessage from main.tsx before the first fetch call.
// See AI_CONTEXT.md RISK-02 for verification steps.
let _apiBase = '';

export function setApiBase(base: string): void {
  _apiBase = base.replace(/\/$/, '');
}

// ponytail: single fetch, no retry — add exponential backoff if Devvit network proves flaky
async function apiFetch<T>(path: string, init?: RequestInit): Promise<T> {
  if (IS_MOCK) return mockFetch<T>(path, init);

  const res = await fetch(`${_apiBase}${path}`, {
    ...init,
    headers: { 'Content-Type': 'application/json', ...init?.headers },
  });

  if (!res.ok) {
    const body = await res.text().catch(() => '');
    throw new Error(`API ${res.status} on ${path}: ${body}`);
  }
  return res.json() as Promise<T>;
}

export const api = {
  init: () =>
    apiFetch<InitResponse>('/api/init'),

  answer: (body: AnswerRequest) =>
    apiFetch<AnswerResult>('/api/answer', {
      method: 'POST',
      body: JSON.stringify(body),
    }),

  result: () =>
    apiFetch<Result>('/api/result'),

  share: () =>
    apiFetch<ShareResponse>('/api/share', { method: 'POST' }),

  leaderboard: (limit = 10) =>
    apiFetch<LeaderboardResponse>(`/api/leaderboard?limit=${limit}`),
} as const;

// ─── Mock implementations ────────────────────────────────────────────────────

function todayISO(): string {
  return new Date().toISOString().slice(0, 10);
}

function ok<T>(data: unknown): Promise<T> {
  return Promise.resolve(data as T);
}

let mockAnswerCount = 0;

function mockFetch<T>(path: string, init?: RequestInit): Promise<T> {
  const route = path.split('?')[0];

  if (route === '/api/init') {
    mockAnswerCount = 0;
    return ok<T>({
      puzzleNumber: 1,
      date: todayISO(),
      isToday: true,
      username: 'dev_user',
      snoovatarUrl: null,
      streak: 3,
      bestStreak: 7,
      status: 'new',
      progress: 0,
      messages: MOCK_MESSAGES,
    } satisfies InitResponse);
  }

  if (route === '/api/answer') {
    const body: AnswerRequest = JSON.parse(init?.body as string);
    mockAnswerCount++;
    const isLast = mockAnswerCount >= 5;
    const result = isLast ? {
      score: 4,
      flagsFound: 2,
      grid: '🟩🟩🟨🟥🟩',
      streak: 4,
      bestStreak: 7,
      rank: 2,
      totalPlayers: 128,
      perMessagePct: [82, 91, 68, 45, 77],
    } satisfies Result : undefined;

    return ok<T>({
      messageId: body.messageId,
      verdictCorrect: true,
      flagCorrect: body.verdict === 'scam' ? (body.sid != null) : null,
      isScam: body.verdict === 'scam',
      flagSids: body.sid ? [body.sid] : [],
      lesson: 'Mock lesson: Legitimate organizations never ask for your credentials via unsolicited messages.',
      communityPctCorrect: 72,
      done: isLast,
      ...(result ? { result } : {}),
    } satisfies AnswerResult);
  }

  if (route === '/api/result') {
    return ok<T>({
      score: 4,
      flagsFound: 2,
      grid: '🟩🟩🟨🟥🟩',
      streak: 4,
      bestStreak: 7,
      rank: 2,
      totalPlayers: 128,
      perMessagePct: [82, 91, 68, 45, 77],
    } satisfies Result);
  }

  if (route === '/api/leaderboard') {
    return ok<T>({
      entries: [
        { rank: 1, userId: 'mock_user_1', username: 'mock_user_1', score: 5 },
        { rank: 2, userId: 'dev_user', username: 'dev_user', score: 4 },
        { rank: 3, userId: 'mock_user_3', username: 'mock_user_3', score: 3 },
      ],
      totalPlayers: 128,
      myRank: 2,
    } satisfies LeaderboardResponse);
  }

  if (route === '/api/share') {
    return ok<T>({
      ok: true,
      shareText: 'ScamSpot #1 — 4/5 🛡️ 🟩🟩🟨🟥🟩 🔥 streak 4',
      commentUrl: 'https://reddit.com/r/mock/comments/abc123',
    } satisfies ShareResponse);
  }

  return Promise.reject(new Error(`Mock: no handler for ${path}`));
}
