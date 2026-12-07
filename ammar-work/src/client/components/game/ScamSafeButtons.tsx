// src/client/components/game/ScamSafeButtons.tsx
// Tactile Scam (#C62839) and Safe (#2EC4B6) decision buttons.
import { AlertTriangleIcon, CheckCircleIcon } from './Icons.js';

export interface ScamSafeButtonsProps {
  disabled: boolean;
  isSubmitting: boolean;
  onScam: () => void;
  onSafe: () => void;
}

export function ScamSafeButtons({
  disabled,
  isSubmitting,
  onScam,
  onSafe,
}: ScamSafeButtonsProps) {
  return (
    <div>
      <div className="ss-actions">
        <button
          type="button"
          className="ss-action-btn ss-action-btn--scam ss-btn-interactive"
          disabled={disabled || isSubmitting}
          onClick={onScam}
        >
          <AlertTriangleIcon />
          <span>SCAM</span>
        </button>

        <button
          type="button"
          className="ss-action-btn ss-action-btn--safe ss-btn-interactive"
          disabled={disabled || isSubmitting}
          onClick={onSafe}
        >
          <CheckCircleIcon />
          <span>{isSubmitting ? 'Checking…' : 'SAFE'}</span>
        </button>
      </div>
      <p className="ss-swipe-hint">
        Tap a choice or swipe left for Scam, right for Safe
      </p>
    </div>
  );
}
