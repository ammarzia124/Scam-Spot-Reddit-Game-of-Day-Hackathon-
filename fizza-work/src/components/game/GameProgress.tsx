// src/client/components/game/GameProgress.tsx
// Segmented story-style progress HUD for the 5-message daily challenge.
import type { AnswerResult } from '../../types/game.js';

export interface GameProgressProps {
  currentIndex: number;
  total: number;
  answers: AnswerResult[];
  isCompleted: boolean;
}

function getSegmentModifier(
  index: number,
  currentIndex: number,
  answers: AnswerResult[],
  isCompleted: boolean,
): string {
  const ans = answers[index];
  if (ans) {
    if (!ans.verdictCorrect) return 'ss-progress-seg--wrong';
    if (ans.isScam && ans.flagCorrect === false) return 'ss-progress-seg--partial';
    return 'ss-progress-seg--correct';
  }
  if (!isCompleted && index === currentIndex) {
    return 'ss-progress-seg--active';
  }
  return '';
}

export function GameProgress({
  currentIndex,
  total,
  answers,
  isCompleted,
}: GameProgressProps) {
  const safeTotal = Math.max(total, 1);
  const displayNumber = isCompleted ? safeTotal : Math.min(currentIndex + 1, safeTotal);
  const completedCount = isCompleted ? safeTotal : answers.length;
  const currentScore = answers.filter((a) => a.verdictCorrect).length;

  return (
    <div
      className="ss-progress"
      aria-label={`Message ${displayNumber} of ${safeTotal}`}
    >
      <div className="ss-progress-header">
        <span className="ss-progress-label">
          {isCompleted
            ? `Completed ${safeTotal} of ${safeTotal}`
            : `Message ${displayNumber} of ${safeTotal}`}
        </span>
        <span className="ss-progress-score-pill" aria-label={`Current score ${currentScore} points`}>
          {currentScore} {currentScore === 1 ? 'pt' : 'pts'}
        </span>
      </div>

      <div
        className="ss-progress-segments"
        role="progressbar"
        aria-valuemin={0}
        aria-valuemax={safeTotal}
        aria-valuenow={completedCount}
      >
        {Array.from({ length: safeTotal }, (_, idx) => (
          <span
            key={idx}
            className={`ss-progress-seg ${getSegmentModifier(idx, currentIndex, answers, isCompleted)}`}
          />
        ))}
      </div>
    </div>
  );
}
