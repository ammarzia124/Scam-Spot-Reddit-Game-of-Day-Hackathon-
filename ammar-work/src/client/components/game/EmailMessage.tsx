// src/client/components/game/EmailMessage.tsx
// Email-style message card content with sender, optional subject, and body.
import type { ChannelMessageProps } from './SMSMessage.js';
import { getSenderInitials, MessageSegments } from './MessageSegments.js';

export function EmailMessage({
  message,
  selectable,
  selectedSid,
  revealedFlagSids,
  onSelectSegment,
}: ChannelMessageProps) {
  return (
    <div className="ss-email" data-channel="email">
      <div className="ss-email-header">
        {message.subject && (
          <h2 className="ss-email-subject">{message.subject}</h2>
        )}
        <div className="ss-email-from-row">
          <div className="ss-email-avatar" aria-hidden="true">
            {getSenderInitials(message.sender)}
          </div>
          <div className="ss-email-from">
            <span className="ss-email-from-badge">From</span>
            <span>{message.sender}</span>
          </div>
        </div>
      </div>

      <div className="ss-email-body">
        <MessageSegments
          segments={message.segments}
          selectable={selectable}
          selectedSid={selectedSid}
          revealedFlagSids={revealedFlagSids}
          onSelectSegment={onSelectSegment}
        />
      </div>
    </div>
  );
}
