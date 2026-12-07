// src/client/components/game/MessageSegments.tsx
// Shared segment renderer for all 4 message channels.
// Handles inline URL highlighting, red-flag selection taps, and post-answer highlights.
import type { ReactNode } from 'react';
import type { MessageSegment } from '../../../shared/types.js';
import { LinkIcon } from './Icons.js';

export interface MessageSegmentsProps {
  segments: MessageSegment[];
  selectable: boolean;
  selectedSid: string | null;
  revealedFlagSids?: string[];
  onSelectSegment?: (sid: string) => void;
  wrapperClassName?: string;
}

const URL_PATTERN = /(https?:\/\/[^\s]+)/g;

function renderTextWithUrls(text: string): ReactNode {
  const parts = text.split(URL_PATTERN);
  return parts.map((part, idx) =>
    /^https?:\/\/[^\s]+$/.test(part) ? (
      <span key={idx} className="ss-inline-link">
        <LinkIcon />
        <span>{part}</span>
      </span>
    ) : (
      part
    ),
  );
}

export function getSenderInitials(sender: string): string {
  const cleaned = sender.replace(/[^a-zA-Z0-9\s]/g, ' ').trim();
  if (!cleaned) return '#';
  const words = cleaned.split(/\s+/);
  if (words.length === 1) return words[0]!.slice(0, 2).toUpperCase();
  return `${words[0]![0] ?? ''}${words[1]![0] ?? ''}`.toUpperCase();
}

export function MessageSegments({
  segments,
  selectable,
  selectedSid,
  revealedFlagSids,
  onSelectSegment,
  wrapperClassName,
}: MessageSegmentsProps) {
  const isRevealed = Array.isArray(revealedFlagSids);

  return (
    <>
      {segments.map((seg) => {
        const isSelected = selectedSid === seg.sid;
        const isActualFlag = isRevealed && revealedFlagSids.includes(seg.sid);

        let stateClass = '';
        let badge: string | null = null;

        if (isRevealed) {
          if (isActualFlag && isSelected) {
            stateClass = 'ss-segment-btn--correct-flag ss-anim-flag-pop';
            badge = 'Red flag ✓';
          } else if (isActualFlag) {
            stateClass = 'ss-segment-btn--actual-missed ss-anim-flag-pop';
            badge = 'Red flag';
          } else if (isSelected) {
            stateClass = 'ss-segment-btn--wrong-pick';
            badge = revealedFlagSids.length === 0 ? 'Not a red flag' : 'Your pick';
          }
        } else if (selectable) {
          stateClass = isSelected
            ? 'ss-segment-btn--selected ss-anim-flag-pop'
            : 'ss-segment-btn--selectable';
          if (isSelected) {
            badge = 'Flagged';
          }
        }

        const content = (
          <>
            <span>{renderTextWithUrls(seg.text)}</span>
            {badge && <span className="ss-segment-badge">{badge}</span>}
          </>
        );

        const element =
          selectable && !isRevealed ? (
            <button
              key={seg.sid}
              type="button"
              className={`ss-segment-btn ss-btn-interactive ${stateClass}`}
              aria-pressed={isSelected}
              onClick={() => onSelectSegment?.(seg.sid)}
              data-sid={seg.sid}
            >
              {content}
            </button>
          ) : (
            <div
              key={seg.sid}
              className={
                stateClass
                  ? `ss-segment-btn ${stateClass}`
                  : 'ss-segment-text'
              }
              data-sid={seg.sid}
            >
              {content}
            </div>
          );

        if (wrapperClassName) {
          return (
            <div key={seg.sid} className={wrapperClassName}>
              {element}
            </div>
          );
        }

        return element;
      })}
    </>
  );
}
