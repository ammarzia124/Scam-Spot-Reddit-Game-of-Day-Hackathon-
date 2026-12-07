// src/server/game/scoring.ts
// OWNER: Ammar. Pure scoring functions. No I/O, no side effects. Easy to test.
import type { StoredAnswer, MessageRecord } from '../../shared/types.js';

/**
 * Grid rules per message:
 *   🟩  correct verdict AND (flag hit OR safe message)
 *   🟨  correct verdict, missed/no flag (scam messages only)
 *   🟥  wrong verdict
 */
export function buildGrid(
  answers: StoredAnswer[],
  records: MessageRecord[],
): string {
  return answers
    .map((a) => {
      if (!a.verdictCorrect) return '🟥';
      const rec = records.find((r) => r.id === a.messageId);
      if (!rec) return '🟥';
      if (!rec.isScam) return '🟩'; // safe — no flag required
      const flagHit = a.sid != null && rec.flagSids.includes(a.sid);
      return flagHit ? '🟩' : '🟨';
    })
    .join('');
}

/** Correct verdict = 1 point. Correct flag on a scam = 1 flagFound (bonus, not in score). */
export function calcScore(
  answers: StoredAnswer[],
  records: MessageRecord[],
): { score: number; flagsFound: number } {
  let score = 0;
  let flagsFound = 0;
  for (const a of answers) {
    if (!a.verdictCorrect) continue;
    score++;
    const rec = records.find((r) => r.id === a.messageId);
    if (rec?.isScam === true && a.sid != null && rec.flagSids.includes(a.sid)) {
      flagsFound++;
    }
  }
  return { score, flagsFound };
}

/**
 * Leaderboard sort key: higher = better rank.
 * score dominates; flags break same-score ties; speed breaks same-score + same-flag ties.
 */
export function lbScore(score: number, flagsFound: number, timeSec: number): number {
  return score * 10_000_000 + flagsFound * 100_000 - Math.min(timeSec, 99_999);
}
