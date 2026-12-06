import { describe, it, expect } from 'vitest';
import { mulberry32, strToSeed, shuffle } from '../src/server/puzzle/seed.js';
import { daysBetween, getPuzzleForDate, SHUFFLED_SCAMS, SHUFFLED_SAFES } from '../src/server/puzzle/select.js';

const LAUNCH = '2024-01-01';

describe('mulberry32', () => {
  it('same seed → identical sequence', () => {
    const a = mulberry32(42);
    const b = mulberry32(42);
    for (let i = 0; i < 20; i++) expect(a()).toBe(b());
  });
  it('output is in [0, 1)', () => {
    const r = mulberry32(0);
    for (let i = 0; i < 1000; i++) {
      const v = r();
      expect(v).toBeGreaterThanOrEqual(0);
      expect(v).toBeLessThan(1);
    }
  });
  it('different seeds produce different values', () => {
    expect(mulberry32(1)()).not.toBe(mulberry32(2)());
  });
});

describe('strToSeed', () => {
  it('same string → same seed', () => {
    expect(strToSeed('scamspot-v1-scams')).toBe(strToSeed('scamspot-v1-scams'));
  });
  it('different strings → different seeds', () => {
    expect(strToSeed('scamspot-v1-scams')).not.toBe(strToSeed('scamspot-v1-safes'));
  });
  it('returns unsigned 32-bit number', () => {
    const s = strToSeed('test');
    expect(s).toBeGreaterThanOrEqual(0);
    expect(s).toBeLessThanOrEqual(0xffffffff);
  });
});

describe('shuffle', () => {
  it('same seed → same order', () => {
    const arr = [1, 2, 3, 4, 5, 6, 7];
    expect(shuffle(arr, mulberry32(99))).toEqual(shuffle(arr, mulberry32(99)));
  });
  it('preserves all elements', () => {
    const arr = [1, 2, 3, 4, 5];
    expect([...shuffle(arr, mulberry32(1))].sort((a, b) => a - b)).toEqual([1, 2, 3, 4, 5]);
  });
  it('does not mutate the original array', () => {
    const arr = [1, 2, 3];
    shuffle(arr, mulberry32(5));
    expect(arr).toEqual([1, 2, 3]);
  });
});

describe('daysBetween', () => {
  it('same date = 0', () => expect(daysBetween('2024-01-01', '2024-01-01')).toBe(0));
  it('one day = 1', () => expect(daysBetween('2024-01-01', '2024-01-02')).toBe(1));
  it('negative for earlier date', () => expect(daysBetween('2024-01-10', '2024-01-01')).toBe(-9));
  it('leap year handled', () => expect(daysBetween('2024-02-28', '2024-03-01')).toBe(2));
  it('month boundary', () => expect(daysBetween('2024-01-31', '2024-02-01')).toBe(1));
});

describe('getPuzzleForDate', () => {
  it('same date always returns same 5 messages', () => {
    const a = getPuzzleForDate('2024-06-15', LAUNCH);
    const b = getPuzzleForDate('2024-06-15', LAUNCH);
    expect(a.messages.map((m) => m.id)).toEqual(b.messages.map((m) => m.id));
  });
  it('different dates return different sets', () => {
    const a = getPuzzleForDate('2024-01-01', LAUNCH);
    const b = getPuzzleForDate('2024-01-02', LAUNCH);
    expect(a.messages.map((m) => m.id)).not.toEqual(b.messages.map((m) => m.id));
  });
  it('always returns exactly 5 messages', () => {
    for (let d = 0; d < 100; d++) {
      const date = new Date(Date.parse(LAUNCH) + d * 86_400_000).toISOString().slice(0, 10);
      expect(getPuzzleForDate(date, LAUNCH).messages).toHaveLength(5);
    }
  });
  it('always returns exactly 3 scams + 2 safes', () => {
    for (let d = 0; d < 50; d++) {
      const date = new Date(Date.parse(LAUNCH) + d * 86_400_000).toISOString().slice(0, 10);
      const { full } = getPuzzleForDate(date, LAUNCH);
      expect(full.filter((m) => m.isScam)).toHaveLength(3);
      expect(full.filter((m) => !m.isScam)).toHaveLength(2);
    }
  });
  it('toPublic never leaks isScam / flagSids / lesson', () => {
    const { messages } = getPuzzleForDate('2024-01-01', LAUNCH);
    for (const m of messages) {
      expect(m).not.toHaveProperty('isScam');
      expect(m).not.toHaveProperty('flagSids');
      expect(m).not.toHaveProperty('lesson');
    }
  });
  it('no duplicate messages in a single day', () => {
    for (let d = 0; d < 100; d++) {
      const date = new Date(Date.parse(LAUNCH) + d * 86_400_000).toISOString().slice(0, 10);
      const { full } = getPuzzleForDate(date, LAUNCH);
      expect(new Set(full.map((m) => m.id)).size).toBe(5);
    }
  });
  it('no repeats in first 6 days', () => {
    const seen = new Set<string>();
    for (let d = 0; d < 6; d++) {
      const date = new Date(Date.parse(LAUNCH) + d * 86_400_000).toISOString().slice(0, 10);
      const { full } = getPuzzleForDate(date, LAUNCH);
      for (const m of full) {
        expect(seen.has(m.id)).toBe(false);
        seen.add(m.id);
      }
    }
  });
  it('handles pre-launch (negative N) without throwing', () => {
    expect(() => getPuzzleForDate('2023-12-31', LAUNCH)).not.toThrow();
    expect(getPuzzleForDate('2023-12-31', LAUNCH).messages).toHaveLength(5);
  });
  it('puzzle number is N+1 (1-indexed)', () => {
    expect(getPuzzleForDate(LAUNCH, LAUNCH).puzzleNumber).toBe(1);
    expect(getPuzzleForDate('2024-01-02', LAUNCH).puzzleNumber).toBe(2);
  });
});

describe('shuffled lists', () => {
  it('SHUFFLED_SCAMS contains only scam messages', () => {
    for (const m of SHUFFLED_SCAMS) expect(m.isScam).toBe(true);
  });
  it('SHUFFLED_SAFES contains only safe messages', () => {
    for (const m of SHUFFLED_SAFES) expect(m.isScam).toBe(false);
  });
  it('total count matches content', () => {
    expect(SHUFFLED_SCAMS.length).toBeGreaterThanOrEqual(10);
    expect(SHUFFLED_SAFES.length).toBeGreaterThanOrEqual(5);
  });
});
