// src/client/components/game/MessageCard.tsx
// Reusable message card shell supporting all 4 channels,
// red-flag highlighting, and non-intrusive horizontal swipe gestures.
import { useRef, type ReactNode, type TouchEvent } from 'react';
import type { Channel, PublicMessage } from '../../../shared/types.js';
import { ChatIcon, FlagIcon, MailIcon, PopupIcon, SmsIcon } from './Icons.js';
import { SMSMessage } from './SMSMessage.js';
import { EmailMessage } from './EmailMessage.js';
import { ChatMessage } from './ChatMessage.js';
import { PopupMessage } from './PopupMessage.js';

export interface MessageCardProps {
  message: PublicMessage;
  selectable: boolean;
  selectedSid: string | null;
  revealedFlagSids?: string[];
  onSelectSegment?: (sid: string) => void;
  swipeEnabled?: boolean;
  onSwipeScam?: () => void;
  onSwipeSafe?: () => void;
}

const CHANNEL_META: Readonly<Record<Channel, { icon: ReactNode; label: string }>> = {
  sms: { icon: <SmsIcon />, label: 'SMS' },
  email: { icon: <MailIcon />, label: 'Email' },
  chat: { icon: <ChatIcon />, label: 'Chat' },
  popup: { icon: <PopupIcon />, label: 'Pop-up' },
};

const SWIPE_THRESHOLD_PX = 56;

export function MessageCard({
  message,
  selectable,
  selectedSid,
  revealedFlagSids,
  onSelectSegment,
  swipeEnabled = false,
  onSwipeScam,
  onSwipeSafe,
}: MessageCardProps) {
  const touchStartRef = useRef<{ x: number; y: number } | null>(null);
  const meta = CHANNEL_META[message.channel];

  function handleTouchStart(e: TouchEvent<HTMLElement>) {
    if (!swipeEnabled || e.touches.length !== 1) return;
    const t = e.touches[0]!;
    touchStartRef.current = { x: t.clientX, y: t.clientY };
  }

  function handleTouchEnd(e: TouchEvent<HTMLElement>) {
    if (!swipeEnabled || !touchStartRef.current || e.changedTouches.length !== 1) return;
    const start = touchStartRef.current;
    touchStartRef.current = null;

    const end = e.changedTouches[0]!;
    const dx = end.clientX - start.x;
    const dy = end.clientY - start.y;

    // Only trigger when horizontal intent clearly exceeds vertical scroll.
    if (Math.abs(dx) < SWIPE_THRESHOLD_PX || Math.abs(dx) < Math.abs(dy) * 1.6) {
      return;
    }

    if (dx < 0) {
      onSwipeScam?.();
    } else {
      onSwipeSafe?.();
    }
  }

  function renderChannelBody() {
    const props = {
      message,
      selectable,
      selectedSid,
      revealedFlagSids,
      onSelectSegment,
    };

    switch (message.channel) {
      case 'sms':
        return <SMSMessage {...props} />;
      case 'email':
        return <EmailMessage {...props} />;
      case 'chat':
        return <ChatMessage {...props} />;
      case 'popup':
        return <PopupMessage {...props} />;
    }
  }

  return (
    <article
      className={`ss-card ss-card--${message.channel} ss-anim-card-enter ${selectable ? 'ss-card--flag-mode' : ''}`}
      onTouchStart={handleTouchStart}
      onTouchEnd={handleTouchEnd}
      aria-label={`${meta.label} message from ${message.sender}`}
    >
      <div className="ss-card-channel-bar">
        <span className={`ss-channel-pill ss-channel-pill--${message.channel}`}>
          {meta.icon}
          <span>{meta.label}</span>
        </span>

        {selectable && (
          <span className="ss-flag-hint-pill">
            <FlagIcon width={12} height={12} />
            <span>Tap the red flag</span>
          </span>
        )}
      </div>

      {renderChannelBody()}
    </article>
  );
}
