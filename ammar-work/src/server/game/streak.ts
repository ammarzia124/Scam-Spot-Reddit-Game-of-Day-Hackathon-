// src/server/game/streak.ts
// OWNER: Ammar. Pure streak calculation — no I/O.

/**
 * Compute new streak counters.
 *
 * Rules:
 *   lastPlayedDate == today      → unchanged (re-visiting finished post)
 *   lastPlayedDate == yesterday  → streak + 1
 *   anything else (gap or null)  → reset to 1
 *
 * bestStreak is updated whenever streak exceeds it.
 */
export function computeStreak(
  lastPlayedDate: string | null | undefined,
  today: string,
  currentStreak: number,
  bestStreak: number,
): { streak: number; bestStreak: number } {
  if (!lastPlayedDate) {
    return { streak: 1, bestStreak: Math.max(1, bestStreak) };
  }

  if (lastPlayedDate === today) {
    return { streak: currentStreak, bestStreak };
  }

  const yesterday = new Date(Date.parse(today) - 86_400_000)
    .toISOString()
    .slice(0, 10);

  if (lastPlayedDate === yesterday) {
    const s = currentStreak + 1;
    return { streak: s, bestStreak: Math.max(s, bestStreak) };
  }

  return { streak: 1, bestStreak };
}
