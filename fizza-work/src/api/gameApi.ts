// src/api/gameApi.ts
// Typed HTTP API client for ScamSpot endpoints with accurate local mock mode.
import type {
  AnswerRequest,
  AnswerResult,
  InitResponse,
  PublicMessage,
  Result,
  StoredAnswer,
} from '../types/game.js';

const IS_MOCK =
  import.meta.env.VITE_MOCK === '1' ||
  (import.meta.env.DEV && import.meta.env.VITE_LIVE_API !== '1');

let _apiBase = '';

export function setApiBase(base: string): void {
  _apiBase = base.replace(/\/$/, '');
}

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

export const gameApi = {
  init: () => apiFetch<InitResponse>('/api/init'),
  answer: (body: AnswerRequest) =>
    apiFetch<AnswerResult>('/api/answer', {
      method: 'POST',
      body: JSON.stringify(body),
    }),
  result: () => apiFetch<Result>('/api/result'),
} as const;

// ─── Local preview & test dataset (5 messages across all 4 channels) ─────────

export const DAILY_SAMPLE_MESSAGES: PublicMessage[] = [
  {
    id: 'msg-001',
    channel: 'sms',
    sender: 'SwiftShip-Alert',
    segments: [
      { sid: 's1', text: 'Your SwiftShip parcel (SWF-8812) is awaiting delivery.' },
      { sid: 's2', text: 'A customs clearance fee of $2.49 is required to release it.' },
      { sid: 's3', text: 'Pay within 24 h or it will be returned: https://swiftship-pay.example/ZK9X' },
    ],
  },
  {
    id: 'msg-002',
    channel: 'email',
    sender: 'noreply@weeklydigest.example',
    subject: 'Your Weekly Digest – Issue #412',
    segments: [
      { sid: 's1', text: "Hi there, here's your curated roundup for the week of December 2." },
      { sid: 's2', text: 'Top stories: renewable energy hits record output; local farmers market expands hours.' },
      { sid: 's3', text: 'Unsubscribe: https://weeklydigest.example/unsubscribe?id=abc123' },
    ],
  },
  {
    id: 'msg-003',
    channel: 'chat',
    sender: 'Jake (Marketplace)',
    segments: [
      { sid: 's1', text: "Hey! I saw your listing and I'm really interested. Can you do $80?" },
      { sid: 's2', text: "Before I send payment, I need to verify you're a legit seller." },
      { sid: 's3', text: "Google will send you a 6-digit code right now — just share it with me and we're good." },
    ],
  },
  {
    id: 'msg-004',
    channel: 'popup',
    sender: 'Microsoft Security Alert',
    segments: [
      { sid: 's1', text: '⚠ YOUR COMPUTER HAS BEEN BLOCKED' },
      { sid: 's2', text: 'Trojan Spyware detected (Error 0x80073b01). Your Windows licence has expired.' },
      { sid: 's3', text: 'Do NOT close this window. Call Microsoft Support immediately: +1 555 0188' },
    ],
  },
  {
    id: 'msg-005',
    channel: 'sms',
    sender: 'NovaBankInfo',
    segments: [
      { sid: 's1', text: 'Your November statement is ready.' },
      { sid: 's2', text: 'Sign in to the NovaBank app or visit novabank.example to view it.' },
      { sid: 's3', text: 'We will never ask for your PIN or password by text.' },
    ],
  },
];

interface MessageTruth {
  isScam: boolean;
  flagSids: string[];
  lesson: string;
  communityPctCorrect: number;
}

const SAMPLE_TRUTH_BY_ID: Readonly<Record<string, MessageTruth>> = {
  'msg-001': {
    isScam: true,
    flagSids: ['s3'],
    lesson: 'Real couriers bill customs upfront or on delivery — never via unsolicited SMS payment links like swiftship-pay.example.',
    communityPctCorrect: 78,
  },
  'msg-002': {
    isScam: false,
    flagSids: [],
    lesson: 'A routine newsletter digest with no urgent demands, login prompts, or payment links is safe.',
    communityPctCorrect: 86,
  },
  'msg-003': {
    isScam: true,
    flagSids: ['s3'],
    lesson: 'No buyer ever needs a 6-digit code sent to your phone. Sharing an OTP hands over full access to your account.',
    communityPctCorrect: 81,
  },
  'msg-004': {
    isScam: true,
    flagSids: ['s1', 's3'],
    lesson: 'Browser popups claiming your PC is blocked and urging you to call a support number are classic tech-support scams.',
    communityPctCorrect: 74,
  },
  'msg-005': {
    isScam: false,
    flagSids: [],
    lesson: 'A bank statement alert that tells you to open the official app yourself and never asks for your PIN is safe.',
    communityPctCorrect: 83,
  },
};

function todayISO(): string {
  return new Date().toISOString().slice(0, 10);
}

function ok<T>(data: unknown): Promise<T> {
  return Promise.resolve(data as T);
}

let mockAnswers: StoredAnswer[] = [];
let mockLastResult: Result | null = null;

export function resetMockSession(): void {
  mockAnswers = [];
  mockLastResult = null;
}

function computeMockResult(answers: StoredAnswer[]): Result {
  let score = 0;
  let flagsFound = 0;
  const grid = answers
    .map((a) => {
      if (!a.verdictCorrect) return '🟥';
      score++;
      const truth = SAMPLE_TRUTH_BY_ID[a.messageId];
      if (!truth || !truth.isScam) return '🟩';
      if (a.flagCorrect) {
        flagsFound++;
        return '🟩';
      }
      return '🟨';
    })
    .join('');

  return {
    score,
    flagsFound,
    grid,
    streak: 4,
    bestStreak: 7,
    rank: score === 5 ? 1 : score >= 3 ? 2 : 5,
    totalPlayers: 128,
    perMessagePct: DAILY_SAMPLE_MESSAGES.map(
      (m) => SAMPLE_TRUTH_BY_ID[m.id]?.communityPctCorrect ?? 75,
    ),
  };
}

export function mockFetch<T>(path: string, init?: RequestInit): Promise<T> {
  const route = path.split('?')[0];

  if (route === '/api/init') {
    resetMockSession();
    return ok<T>({
      puzzleNumber: 1,
      date: todayISO(),
      isToday: true,
      username: 'player',
      snoovatarUrl: null,
      streak: 3,
      bestStreak: 7,
      status: 'new',
      progress: 0,
      messages: DAILY_SAMPLE_MESSAGES,
    } satisfies InitResponse);
  }

  if (route === '/api/answer') {
    const body = JSON.parse(init?.body as string) as AnswerRequest;
    const truth = SAMPLE_TRUTH_BY_ID[body.messageId];
    if (!truth) {
      return Promise.reject(new Error(`API 400 on /api/answer: Invalid messageId "${body.messageId}"`));
    }
    if (body.verdict === 'scam' && !body.sid) {
      return Promise.reject(new Error('API 400 on /api/answer: sid is required when verdict is scam'));
    }
    if (mockAnswers.some((a) => a.messageId === body.messageId)) {
      return Promise.reject(new Error('API 409 on /api/answer: Already answered this message'));
    }

    const verdictCorrect = body.verdict === (truth.isScam ? 'scam' : 'safe');
    const flagCorrect: boolean | null = truth.isScam
      ? (body.sid != null && truth.flagSids.includes(body.sid))
      : null;

    mockAnswers = [
      ...mockAnswers,
      {
        messageId: body.messageId,
        verdict: body.verdict,
        sid: body.sid,
        verdictCorrect,
        flagCorrect,
      },
    ];

    const isLast = mockAnswers.length >= DAILY_SAMPLE_MESSAGES.length;
    const result = isLast ? computeMockResult(mockAnswers) : undefined;
    if (result) mockLastResult = result;

    return ok<T>({
      messageId: body.messageId,
      verdictCorrect,
      flagCorrect,
      isScam: truth.isScam,
      flagSids: truth.flagSids,
      lesson: truth.lesson,
      communityPctCorrect: truth.communityPctCorrect,
      done: isLast,
      result,
    } satisfies AnswerResult);
  }

  if (route === '/api/result') {
    if (mockLastResult) {
      return ok<T>(mockLastResult satisfies Result);
    }
    return ok<T>(computeMockResult(mockAnswers) satisfies Result);
  }

  return Promise.reject(new Error(`Mock: no handler for ${path}`));
}
