// src/client/components/game/PopupMessage.tsx
// Pop-up / system-alert style message card content.
import type { ChannelMessageProps } from './SMSMessage.js';
import { AlertTriangleIcon } from './Icons.js';
import { MessageSegments } from './MessageSegments.js';

export function PopupMessage({
  message,
  selectable,
  selectedSid,
  revealedFlagSids,
  onSelectSegment,
}: ChannelMessageProps) {
  return (
    <div className="ss-popup-wrap" data-channel="popup">
      <div className="ss-popup" role="region" aria-label={message.sender}>
        <div className="ss-popup-titlebar">
          <div className="ss-popup-title">
            <span className="ss-popup-dots" aria-hidden="true">
              <span className="ss-popup-dot ss-popup-dot--red" />
              <span className="ss-popup-dot ss-popup-dot--orange" />
              <span className="ss-popup-dot ss-popup-dot--mint" />
            </span>
            <span className="ss-popup-alert-icon">
              <AlertTriangleIcon width={16} height={16} />
            </span>
            <span>{message.sender}</span>
          </div>
          <span className="ss-popup-close-deco" aria-hidden="true">
            ✕
          </span>
        </div>

        <div className="ss-popup-body">
          <MessageSegments
            segments={message.segments}
            selectable={selectable}
            selectedSid={selectedSid}
            revealedFlagSids={revealedFlagSids}
            onSelectSegment={onSelectSegment}
          />
        </div>
      </div>
    </div>
  );
}
