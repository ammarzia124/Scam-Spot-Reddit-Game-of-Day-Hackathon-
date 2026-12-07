// src/client/components/game/SMSMessage.tsx
// SMS-style message card content.
import type { PublicMessage } from '../../../shared/types.js';
import { getSenderInitials, MessageSegments } from './MessageSegments.js';

export interface ChannelMessageProps {
  message: PublicMessage;
  selectable: boolean;
  selectedSid: string | null;
  revealedFlagSids?: string[];
  onSelectSegment?: (sid: string) => void;
}

export function SMSMessage({
  message,
  selectable,
  selectedSid,
  revealedFlagSids,
  onSelectSegment,
}: ChannelMessageProps) {
  return (
    <div className="ss-sms" data-channel="sms">
      <div className="ss-sms-header">
        <div className="ss-avatar" aria-hidden="true">
          {getSenderInitials(message.sender)}
        </div>
        <div className="ss-sender-meta">
          <span className="ss-sender-name">{message.sender}</span>
          <span className="ss-sender-sub">Text Message · Today</span>
        </div>
      </div>

      <div className="ss-sms-bubble">
        <MessageSegments
          segments={message.segments}
          selectable={selectable}
          selectedSid={selectedSid}
          revealedFlagSids={revealedFlagSids}
          onSelectSegment={onSelectSegment}
        />
      </div>
      <span className="ss-msg-time">Received just now</span>
    </div>
  );
}
