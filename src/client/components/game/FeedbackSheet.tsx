// src/client/components/game/FeedbackSheet.tsx
// Post-answer feedback sheet.
// Displays post-answer verdict feedback, score reward, red-flag status, lesson, and Next CTA.
import type { AnswerResult } from '../../../shared/types.js';
import { AlertTriangleIcon, CheckCircleIcon, FlagIcon, LightbulbIcon } from './Icons.js';

export interface FeedbackSheetProps {
  answer: AnswerResult;
  isLast: boolean;
  onNext: () => void;
}

export function FeedbackSheet({ answer, isLast, onNext }: FeedbackSheetProps) {
  const { verdictCorrect, flagCorrect, isScam, lesson, communityPctCorrect } = answer;

  let verdictText: string;
  if (verdictCorrect) {
    verdictText = isScam
      ? flagCorrect === true
        ? 'Spot on! Scam & Flag Found'
        : 'Good catch — It’s a Scam'
      : 'Correct — It’s Safe!';
  } else {
    verdictText = isScam ? 'Missed Scam' : 'False Alarm — It’s Safe';
  }

  const truthLabel = isScam ? 'Actual: Scam' : 'Actual: Safe';

  let flagNote: string | null = null;
  if (isScam) {
    if (flagCorrect === true) {
      flagNote = 'You spotted the exact red-flag clue!';
    } else if (verdictCorrect) {
      flagNote = 'You spotted the scam, but missed the main red flag highlighted above.';
    } else {
      flagNote = 'Look at the highlighted red flag above to see the scam clue.';
    }
  } else if (!verdictCorrect) {
    flagNote = 'No red flags here — this message is legitimate and safe.';
  }

  const communityText =
    communityPctCorrect < 0
      ? 'Community: —'
      : `${communityPctCorrect}% of players got this right`;

  return (
    <section
      className={`ss-feedback-sheet ss-anim-sheet-enter ${
        verdictCorrect ? 'ss-feedback-sheet--correct' : 'ss-feedback-sheet--wrong'
      }`}
      aria-live="polite"
      aria-label="Answer explanation"
    >
      {verdictCorrect && (
        <div className="ss-celebrate-dots ss-anim-sparkle" aria-hidden="true">
          <span>✦</span>
          <span>★</span>
          <span>✦</span>
        </div>
      )}

      <div className="ss-feedback-header">
        <span
          className={`ss-feedback-verdict ${
            verdictCorrect ? 'ss-feedback-verdict--correct' : 'ss-feedback-verdict--wrong'
          }`}
        >
          {verdictCorrect ? <CheckCircleIcon width={19} height={19} /> : <AlertTriangleIcon width={19} height={19} />}
          <span>{verdictText}</span>
        </span>

        <div className="ss-feedback-badges">
          <span
            className={`ss-points-pill ss-anim-reward-pop ${
              verdictCorrect ? 'ss-points-pill--earned' : 'ss-points-pill--zero'
            }`}
          >
            {verdictCorrect ? '+1 pt' : '0 pts'}
          </span>
          {isScam && flagCorrect === true && (
            <span className="ss-points-pill ss-points-pill--bonus ss-anim-reward-pop">
              +1 Flag Bonus
            </span>
          )}
          <span className="ss-feedback-truth">{truthLabel}</span>
        </div>
      </div>

      {flagNote && (
        <p className="ss-feedback-flag-note">
          {isScam ? <FlagIcon width={14} height={14} /> : <CheckCircleIcon width={14} height={14} />}
          <span>{flagNote}</span>
        </p>
      )}

      <div className="ss-lesson-box">
        <span className="ss-lesson-icon">
          <LightbulbIcon />
        </span>
        <p className="ss-feedback-lesson">{lesson}</p>
      </div>

      <div className="ss-feedback-footer">
        <span className="ss-community-stat">{communityText}</span>
        <button
          type="button"
          className="ss-next-btn ss-btn-interactive"
          onClick={onNext}
        >
          {isLast ? 'See Results' : 'Next Message →'}
        </button>
      </div>
    </section>
  );
}
