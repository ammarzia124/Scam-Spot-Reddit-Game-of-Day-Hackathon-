// src/client/components/game/ChatMessage.tsx
// Conversation-style chat message layout.
import type { ChannelMessageProps } from './SMSMessage.js';
import { getSenderInitials, MessageSegments } from './MessageSegments.js';

export function ChatMessage({
  message,
  selectable,
  selectedSid,
  revealedFlagSids,
  onSelectSegment,
}: ChannelMessageProps) {
  return (
    <div className="ss-chat" data-channel="chat">
      <div className="ss-chat-header">
        <div className="ss-avatar ss-avatar--chat" aria-hidden="true">
          {getSenderInitials(message.sender)}
        </div>
        <div className="ss-sender-meta">
          <span className="ss-sender-name">{message.sender}</span>
          <span className="ss-chat-status">
            <span className="ss-chat-dot" aria-hidden="true" />
            Direct message · Active now
          </span>
        </div>
      </div>

      <div className="ss-chat-thread">
        <MessageSegments
          segments={message.segments}
          selectable={selectable}
          selectedSid={selectedSid}
          revealedFlagSids={revealedFlagSids}
          onSelectSegment={onSelectSegment}
          wrapperClassName="ss-chat-bubble"
        />
      </div>
    </div>
  );
}
