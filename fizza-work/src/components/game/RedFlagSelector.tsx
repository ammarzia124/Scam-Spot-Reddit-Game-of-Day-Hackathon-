// src/client/components/game/RedFlagSelector.tsx
// Action controls during red-flag selection mode.
import { FlagIcon } from './Icons.js';

export interface RedFlagSelectorProps {
  selectedSid: string | null;
  isSubmitting: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}

export function RedFlagSelector({
  selectedSid,
  isSubmitting,
  onConfirm,
  onCancel,
}: RedFlagSelectorProps) {
  return (
    <div className="ss-flag-banner ss-anim-sheet-enter" role="region" aria-label="Red flag selection">
      <div className="ss-flag-banner-head">
        <span className="ss-flag-banner-icon">
          <FlagIcon />
        </span>
        <p className="ss-flag-banner-text">
          {selectedSid
            ? 'Red flag selected. Confirm your pick or tap a different part of the message.'
            : 'You marked this as a Scam — now tap the most suspicious part of the message above.'}
        </p>
      </div>
      <div className="ss-flag-banner-actions">
        <button
          type="button"
          className="ss-secondary-btn ss-btn-interactive"
          disabled={isSubmitting}
          onClick={onCancel}
        >
          Back
        </button>
        <button
          type="button"
          className="ss-confirm-btn ss-btn-interactive"
          disabled={!selectedSid || isSubmitting}
          onClick={onConfirm}
        >
          {isSubmitting ? 'Submitting…' : 'Confirm Red Flag'}
        </button>
      </div>
    </div>
  );
}
