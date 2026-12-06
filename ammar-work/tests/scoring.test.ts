// tests/scoring.test.ts
import { describe, it, expect } from 'vitest';
import { buildGrid, calcScore, lbScore } from '../src/server/game/scoring.js';
import { computeStreak } from '../src/server/game/streak.js';
import type { StoredAnswer, MessageRecord } from '../src/shared/types.js';

// ── Helpers ───────────────────────────────────────────────────────────────────

function rec(id: string, isScam: boolean, flagSids: string[] = []): MessageRecord {
  return {
    id, channel: 'sms', sender: 'test',
    segments: [{ sid: 's1', text: 'hello' }],
    isScam, flagSids, lesson: 'test lesson text here', difficulty: 'easy', author: 'ammar',
  };
}

function ans(
  messageId: string,
  verdict: 'scam' | 'safe',
  sid: string | undefined,
  verdictCorrect: boolean,
): StoredAnswer {
  return { messageId, verdict, sid, verdictCorrect, flagCorrect: null };
}

// ── buildGrid ─────────────────────────────────────────────────────────────────

describe('buildGrid', () => {
  it('correct scam + correct flag → 🟩', () => {
    expect(buildGrid([ans('m1', 'scam', 's1', true)], [rec('m1', true, ['s1'])])).toBe('🟩');
  });
  it('correct scam + wrong flag → 🟨', () => {
    expect(buildGrid([ans('m1', 'scam', 'other', true)], [rec('m1', true, ['s1'])])).toBe('🟨');
  });
  it('correct scam + no flag → 🟨', () => {
    expect(buildGrid([ans('m1', 'scam', undefined, true)], [rec('m1', true, ['s1'])])).toBe('🟨');
  });
  it('wrong verdict on scam → 🟥', () => {
    expect(buildGrid([ans('m1', 'safe', undefined, false)], [rec('m1', true, ['s1'])])).toBe('🟥');
  });
  it('correct safe → 🟩', () => {
    expect(buildGrid([ans('m1', 'safe', undefined, true)], [rec('m1', false)])).toBe('🟩');
  });
  it('wrong verdict on safe → 🟥', () => {
    expect(buildGrid([ans('m1', 'scam', 's1', false)], [rec('m1', false)])).toBe('🟥');
  });
  it('builds 5-emoji grid in correct order', () => {
    const records = [rec('a', true, ['s1']), rec('b', true, ['s1']), rec('c', false), rec('d', true, ['s1']), rec('e', false)];
    const answers = [
      ans('a', 'scam', 's1', true),
      ans('b', 'scam', undefined, true),
      ans('c', 'safe', undefined, true),
      ans('d', 'safe', undefined, false),
      ans('e', 'scam', undefined, false),
    ];
    expect(buildGrid(answers, records)).toBe('🟩🟨🟩🟥🟥');
  });
});

// ── calcScore ─────────────────────────────────────────────────────────────────

describe('calcScore', () => {
  it('5/5 correct with all flags → score=5, flagsFound=3', () => {
    const records = [rec('a', true, ['s1']), rec('b', true, ['s1']), rec('c', true, ['s1']), rec('d', false), rec('e', false)];
    const answers = records.map((r) => ans(r.id, r.isScam ? 'scam' : 'safe', r.isScam ? 's1' : undefined, true));
    expect(calcScore(answers, records)).toEqual({ score: 5, flagsFound: 3 });
  });
  it('wrong verdict = no score, no flagsFound', () => {
    expect(calcScore([ans('m1', 'safe', undefined, false)], [rec('m1', true, ['s1'])])).toEqual({ score: 0, flagsFound: 0 });
  });
  it('correct safe = score+1, no flagsFound', () => {
    expect(calcScore([ans('m1', 'safe', undefined, true)], [rec('m1', false)])).toEqual({ score: 1, flagsFound: 0 });
  });
  it('all wrong → 0, 0', () => {
    expect(calcScore([ans('a', 'safe', undefined, false), ans('b', 'scam', 's1', false)], [rec('a', true, ['s1']), rec('b', false)])).toEqual({ score: 0, flagsFound: 0 });
  });
});

// ── lbScore ───────────────────────────────────────────────────────────────────

describe('lbScore', () => {
  it('higher score always beats lower score', () => {
    expect(lbScore(5, 0, 99_999)).toBeGreaterThan(lbScore(4, 0, 0));
  });
  it('same score, faster time wins', () => {
    expect(lbScore(3, 0, 60)).toBeGreaterThan(lbScore(3, 0, 120));
  });
  it('timeSec capped at 99,999', () => {
    expect(lbScore(5, 0, 100_000)).toBe(lbScore(5, 0, 99_999));
  });
  it('same score: more flags wins', () => {
    expect(lbScore(4, 3, 60)).toBeGreaterThan(lbScore(4, 2, 60));
  });
  it('same score + same flags: faster time wins', () => {
    expect(lbScore(4, 2, 30)).toBeGreaterThan(lbScore(4, 2, 60));
  });
});

// ── computeStreak ─────────────────────────────────────────────────────────────

describe('computeStreak', () => {
  it('first play (null) → streak=1, bestStreak=1', () => {
    expect(computeStreak(null, '2024-01-05', 0, 0)).toEqual({ streak: 1, bestStreak: 1 });
  });
  it('played yesterday → streak++', () => {
    expect(computeStreak('2024-01-04', '2024-01-05', 3, 3)).toEqual({ streak: 4, bestStreak: 4 });
  });
  it('played today → unchanged (re-visit)', () => {
    expect(computeStreak('2024-01-05', '2024-01-05', 7, 10)).toEqual({ streak: 7, bestStreak: 10 });
  });
  it('two-day gap → reset to 1, preserve bestStreak', () => {
    expect(computeStreak('2024-01-01', '2024-01-05', 10, 10)).toEqual({ streak: 1, bestStreak: 10 });
  });
  it('new best streak recorded', () => {
    expect(computeStreak('2024-01-04', '2024-01-05', 7, 7)).toEqual({ streak: 8, bestStreak: 8 });
  });
  it('existing best preserved on reset', () => {
    expect(computeStreak('2023-01-01', '2024-01-05', 3, 15)).toEqual({ streak: 1, bestStreak: 15 });
  });
  it('month boundary: Jan 31 → Feb 1', () => {
    expect(computeStreak('2024-01-31', '2024-02-01', 5, 5)).toEqual({ streak: 6, bestStreak: 6 });
  });
});
