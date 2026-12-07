import type { AnswerRequest, AnswerResult, PublicMessage, Result } from '../src/shared/types.js';
import { MOCK_MESSAGES } from '../src/client/api/mock.js';

export const DAILY_SAMPLE_MESSAGES: PublicMessage[] = MOCK_MESSAGES.map((message, index) => ({
  ...message,
  id: `msg-${String(index + 1).padStart(3, '0')}`,
}));

const truthById: Readonly<Record<string, { isScam: boolean; flagSids: string[] }>> = {
  'msg-001': { isScam: true, flagSids: ['s3'] },
  'msg-002': { isScam: false, flagSids: [] },
  'msg-003': { isScam: true, flagSids: ['s3'] },
  'msg-004': { isScam: true, flagSids: ['s1', 's3'] },
  'msg-005': { isScam: false, flagSids: [] },
};

interface MockStoredAnswer {
  messageId: string;
  verdictCorrect: boolean;
  flagCorrect: boolean | null;
}

let mockAnswers: MockStoredAnswer[] = [];

function makeResult(): Result {
  let score = 0;
  let flagsFound = 0;
  const grid = mockAnswers
    .map((answer) => {
      if (!answer.verdictCorrect) return '🟥';
      score++;
      const truth = truthById[answer.messageId];
      if (!truth?.isScam) return '🟩';
      if (answer.flagCorrect) {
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
    streak: 1,
    bestStreak: 1,
    rank: 1,
    totalPlayers: 1,
    perMessagePct: DAILY_SAMPLE_MESSAGES.map(() => -1),
  };
}

export async function mockFetch<T>(path: string, init?: RequestInit): Promise<T> {
  const route = path.split('?')[0];

  if (route === '/api/init') {
    mockAnswers = [];
    return {
      puzzleNumber: 1,
      date: new Date().toISOString().slice(0, 10),
      isToday: true,
      username: 'test_player',
      snoovatarUrl: null,
      streak: 0,
      bestStreak: 0,
      status: 'new',
      progress: 0,
      messages: DAILY_SAMPLE_MESSAGES,
    } as T;
  }

  if (route === '/api/answer') {
    const body = JSON.parse(init?.body as string) as AnswerRequest;
    const truth = truthById[body.messageId];
    if (!truth) throw new Error(`Unknown test message: ${body.messageId}`);

    const verdictCorrect = body.verdict === (truth.isScam ? 'scam' : 'safe');
    const flagCorrect = truth.isScam
      ? body.sid != null && truth.flagSids.includes(body.sid)
      : null;
    mockAnswers = [...mockAnswers, { messageId: body.messageId, verdictCorrect, flagCorrect }];
    const done = mockAnswers.length === DAILY_SAMPLE_MESSAGES.length;
    const response: AnswerResult = {
      messageId: body.messageId,
      verdictCorrect,
      flagCorrect,
      isScam: truth.isScam,
      flagSids: truth.flagSids,
      lesson: `Test lesson for ${body.messageId}`,
      communityPctCorrect: 72,
      done,
      result: done ? makeResult() : undefined,
    };
    return response as T;
  }

  if (route === '/api/result') return makeResult() as T;
  throw new Error(`No test fixture for ${path}`);
}
