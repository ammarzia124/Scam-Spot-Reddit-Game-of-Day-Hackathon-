// tests/gameplay.test.tsx
// Unit & render tests for ScamSpot gameplay frontend:
// 4 message channels, Scam/Safe validation, red-flag selection, multi-flag checking,
// 5-message completion scoring, light/dark themes, and state machine resilience.
import { describe, it, expect } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import type { AnswerResult, PublicMessage } from '../src/shared/types.js';
import { DAILY_SAMPLE_MESSAGES, mockFetch } from './gameplay-fixtures.js';
import {
  advanceToNextMessageState,
  applyAnswerFailureState,
  applyAnswerSuccessState,
  cancelFlagSelectionState,
  createInitialGameState,
  enterFlagSelectionState,
  selectFlagSegmentState,
} from '../src/client/hooks/useGame.js';
import { MessageCard } from '../src/client/components/game/MessageCard.js';
import { GameProgress } from '../src/client/components/game/GameProgress.js';
import { ScamSafeButtons } from '../src/client/components/game/ScamSafeButtons.js';
import { RedFlagSelector } from '../src/client/components/game/RedFlagSelector.js';
import { FeedbackSheet } from '../src/client/components/game/FeedbackSheet.js';
import {
  GameScreen,
  getPerformanceMessage,
  readSavedTheme,
  saveThemePreference,
} from '../src/client/components/game/GameScreen.js';

const smsMsg: PublicMessage = DAILY_SAMPLE_MESSAGES[0]!;
const emailMsg: PublicMessage = DAILY_SAMPLE_MESSAGES[1]!;
const chatMsg: PublicMessage = DAILY_SAMPLE_MESSAGES[2]!;
const popupMsg: PublicMessage = DAILY_SAMPLE_MESSAGES[3]!;

async function postMockAnswer(body: {
  messageId: string;
  verdict: 'scam' | 'safe';
  sid?: string;
}): Promise<AnswerResult> {
  return mockFetch<AnswerResult>('/api/answer', {
    method: 'POST',
    body: JSON.stringify(body),
  });
}

describe('MessageCard — 4 distinct channel formats', () => {
  it('renders SMS message with sms accent, sender, and link chip', () => {
    const html = renderToStaticMarkup(
      <MessageCard message={smsMsg} selectable={false} selectedSid={null} />,
    );
    expect(html).toContain('ss-card--sms');
    expect(html).toContain('data-channel="sms"');
    expect(html).toContain('SwiftShip-Alert');
    expect(html).toContain('ss-inline-link');
  });

  it('renders Email message with email accent, subject, and From badge', () => {
    const html = renderToStaticMarkup(
      <MessageCard message={emailMsg} selectable={false} selectedSid={null} />,
    );
    expect(html).toContain('ss-card--email');
    expect(html).toContain('data-channel="email"');
    expect(html).toContain('Your Weekly Digest');
    expect(html).toContain('noreply@weeklydigest.example');
  });

  it('renders Chat message with chat accent and Direct message thread', () => {
    const html = renderToStaticMarkup(
      <MessageCard message={chatMsg} selectable={false} selectedSid={null} />,
    );
    expect(html).toContain('ss-card--chat');
    expect(html).toContain('data-channel="chat"');
    expect(html).toContain('Jake (Marketplace)');
    expect(html).toContain('ss-chat-bubble');
  });

  it('renders Pop-up message with popup accent, traffic-light dots, and content', () => {
    const html = renderToStaticMarkup(
      <MessageCard message={popupMsg} selectable={false} selectedSid={null} />,
    );
    expect(html).toContain('ss-card--popup');
    expect(html).toContain('data-channel="popup"');
    expect(html).toContain('ss-popup-dots');
    expect(html).toContain('Microsoft Security Alert');
  });
});

describe('Required 7 validation, scoring & feedback scenarios', () => {
  it('1. Scam message + Scam answer + correct flag = Correct', async () => {
    await mockFetch('/api/init');
    const res = await postMockAnswer({ messageId: 'msg-001', verdict: 'scam', sid: 's3' });
    expect(res.verdictCorrect).toBe(true);
    expect(res.flagCorrect).toBe(true);
    expect(res.isScam).toBe(true);
    expect(res.flagSids).toEqual(['s3']);

    const sheetHtml = renderToStaticMarkup(
      <FeedbackSheet answer={res} isLast={false} onNext={() => {}} />,
    );
    expect(sheetHtml).toContain('Spot on! Scam &amp; Flag Found');
    expect(sheetHtml).toContain('+1 pt');
    expect(sheetHtml).toContain('+1 Flag Bonus');
    expect(sheetHtml).toContain(res.lesson);
  });

  it('2. Scam message + Safe answer = Incorrect and highlights real red flag', async () => {
    await mockFetch('/api/init');
    const res = await postMockAnswer({ messageId: 'msg-001', verdict: 'safe' });
    expect(res.verdictCorrect).toBe(false);
    expect(res.flagCorrect).toBe(false);
    expect(res.isScam).toBe(true);
    expect(res.flagSids).toEqual(['s3']);

    const sheetHtml = renderToStaticMarkup(
      <FeedbackSheet answer={res} isLast={false} onNext={() => {}} />,
    );
    expect(sheetHtml).toContain('Missed Scam');
    expect(sheetHtml).toContain('0 pts');
    expect(sheetHtml).toContain('Actual: Scam');

    const cardHtml = renderToStaticMarkup(
      <MessageCard
        message={smsMsg}
        selectable={false}
        selectedSid={null}
        revealedFlagSids={res.flagSids}
      />,
    );
    expect(cardHtml).toContain('Red flag');
    expect(cardHtml).toContain('ss-segment-btn--actual-missed');
  });

  it('3. Safe message + Safe answer = Correct with no fake scam indicators', async () => {
    await mockFetch('/api/init');
    const res = await postMockAnswer({ messageId: 'msg-002', verdict: 'safe' });
    expect(res.verdictCorrect).toBe(true);
    expect(res.flagCorrect).toBeNull();
    expect(res.isScam).toBe(false);
    expect(res.flagSids).toEqual([]);

    const sheetHtml = renderToStaticMarkup(
      <FeedbackSheet answer={res} isLast={false} onNext={() => {}} />,
    );
    expect(sheetHtml).toContain('Correct — It’s Safe!');
    expect(sheetHtml).toContain('+1 pt');
    expect(sheetHtml).not.toContain('+1 Flag Bonus');
  });

  it('4. Safe message + Scam answer = Incorrect and marks pick as Not a red flag', async () => {
    await mockFetch('/api/init');
    const res = await postMockAnswer({ messageId: 'msg-002', verdict: 'scam', sid: 's1' });
    expect(res.verdictCorrect).toBe(false);
    expect(res.flagCorrect).toBeNull();
    expect(res.isScam).toBe(false);
    expect(res.flagSids).toEqual([]);

    const sheetHtml = renderToStaticMarkup(
      <FeedbackSheet answer={res} isLast={false} onNext={() => {}} />,
    );
    expect(sheetHtml).toContain('False Alarm — It’s Safe');
    expect(sheetHtml).toContain('0 pts');
    expect(sheetHtml).toContain('No red flags here');

    const cardHtml = renderToStaticMarkup(
      <MessageCard
        message={emailMsg}
        selectable={false}
        selectedSid="s1"
        revealedFlagSids={res.flagSids}
      />,
    );
    expect(cardHtml).toContain('Not a red flag');
    expect(cardHtml).not.toContain('Red flag ✓');
  });

  it('5. Correct vs wrong red flag on Scam message validates accurately', async () => {
    await mockFetch('/api/init');
    const wrong = await postMockAnswer({ messageId: 'msg-003', verdict: 'scam', sid: 's1' });
    expect(wrong.verdictCorrect).toBe(true);
    expect(wrong.flagCorrect).toBe(false);
    expect(wrong.flagSids).toEqual(['s3']);

    await mockFetch('/api/init');
    const right = await postMockAnswer({ messageId: 'msg-003', verdict: 'scam', sid: 's3' });
    expect(right.verdictCorrect).toBe(true);
    expect(right.flagCorrect).toBe(true);
  });

  it('6. Multiple correct flags on popup message validate properly (s1 and s3 valid, s2 wrong)', async () => {
    await mockFetch('/api/init');
    const hit1 = await postMockAnswer({ messageId: 'msg-004', verdict: 'scam', sid: 's1' });
    expect(hit1.flagCorrect).toBe(true);
    expect(hit1.flagSids).toEqual(['s1', 's3']);

    await mockFetch('/api/init');
    const hit2 = await postMockAnswer({ messageId: 'msg-004', verdict: 'scam', sid: 's3' });
    expect(hit2.flagCorrect).toBe(true);

    await mockFetch('/api/init');
    const miss = await postMockAnswer({ messageId: 'msg-004', verdict: 'scam', sid: 's2' });
    expect(miss.verdictCorrect).toBe(true);
    expect(miss.flagCorrect).toBe(false);
  });

  it('7. Completing all five messages computes exact score, flagsFound, grid, and unique lessons', async () => {
    await mockFetch('/api/init');
    const a1 = await postMockAnswer({ messageId: 'msg-001', verdict: 'scam', sid: 's3' }); // 🟩
    const a2 = await postMockAnswer({ messageId: 'msg-002', verdict: 'scam', sid: 's1' }); // 🟥
    const a3 = await postMockAnswer({ messageId: 'msg-003', verdict: 'scam', sid: 's1' }); // 🟨
    const a4 = await postMockAnswer({ messageId: 'msg-004', verdict: 'safe' });            // 🟥
    const a5 = await postMockAnswer({ messageId: 'msg-005', verdict: 'safe' });            // 🟩

    expect(new Set([a1.lesson, a2.lesson, a3.lesson, a4.lesson, a5.lesson]).size).toBe(5);
    expect(a5.done).toBe(true);
    expect(a5.result?.score).toBe(3);
    expect(a5.result?.flagsFound).toBe(1);
    expect(a5.result?.grid).toBe('🟩🟥🟨🟥🟩');

    let state = createInitialGameState(5, 0, 'new');
    for (const ans of [a1, a2, a3, a4, a5]) {
      state = applyAnswerSuccessState(state, ans);
      state = advanceToNextMessageState(state, 5);
    }
    expect(state.phase).toBe('completed');
    expect(state.finalResult?.score).toBe(3);
    expect(getPerformanceMessage(5, 5)).toContain('Perfect');
  });
});

describe('Themes, UI Controls, Progress & State Resilience', () => {
  it('switches cleanly between light, dark, and reddit themes and persists preference', () => {
    const lightHtml = renderToStaticMarkup(
      <GameScreen messages={DAILY_SAMPLE_MESSAGES} initialTheme="light" />,
    );
    expect(lightHtml).toContain('data-theme="light"');
    expect(lightHtml).toContain('Switch to dark theme');

    const darkHtml = renderToStaticMarkup(
      <GameScreen messages={DAILY_SAMPLE_MESSAGES} initialTheme="dark" />,
    );
    expect(darkHtml).toContain('data-theme="dark"');
    expect(darkHtml).toContain('Switch to light theme');

    const redditHtml = renderToStaticMarkup(
      <GameScreen messages={DAILY_SAMPLE_MESSAGES} initialTheme="reddit" />,
    );
    expect(redditHtml).toContain('data-theme="reddit"');

    expect(readSavedTheme('light')).toBe('light');
    expect(() => saveThemePreference('dark')).not.toThrow();
  });

  it('ScamSafeButtons and RedFlagSelector render accessible disabled/submitting states', () => {
    const busyButtons = renderToStaticMarkup(
      <ScamSafeButtons disabled={true} isSubmitting={true} onScam={() => {}} onSafe={() => {}} />,
    );
    expect(busyButtons).toContain('SCAM');
    expect(busyButtons).toContain('Checking…');
    expect(busyButtons).toContain('disabled=""');

    const flagBar = renderToStaticMarkup(
      <RedFlagSelector selectedSid={null} isSubmitting={false} onConfirm={() => {}} onCancel={() => {}} />,
    );
    expect(flagBar).toContain('Confirm Red Flag');
    expect(flagBar).toContain('disabled=""');
  });

  it('GameProgress displays message count, live score pill, and 5 segments', async () => {
    await mockFetch('/api/init');
    const ans = await postMockAnswer({ messageId: 'msg-001', verdict: 'scam', sid: 's3' });
    const html = renderToStaticMarkup(
      <GameProgress currentIndex={1} total={5} answers={[ans]} isCompleted={false} />,
    );
    expect(html).toContain('Message 2 of 5');
    expect(html).toContain('1 pt');
    expect(html).toContain('ss-progress-seg--correct');
    expect(html).toContain('ss-progress-seg--active');
  });

  it('resumes progress without inventing a score or prior answer outcomes', () => {
    const html = renderToStaticMarkup(
      <GameProgress
        currentIndex={2}
        total={5}
        answers={[]}
        isCompleted={false}
        initialProgress={2}
      />,
    );
    expect(html).toContain('aria-valuenow="2"');
    expect(html).toContain('— pts');
    expect(html).toContain('Score unavailable while resuming');
    expect((html.match(/ss-progress-seg--previous/g) ?? []).length).toBe(2);
    expect(html).toContain('Message 3 of 5');
  });

  it('useGame state helpers handle flag selection cancel and API error recovery', () => {
    let state = enterFlagSelectionState(createInitialGameState(5, 0, 'new'));
    expect(state.phase).toBe('selecting_flag');
    state = selectFlagSegmentState(state, 's1');
    expect(state.selectedSid).toBe('s1');
    state = cancelFlagSelectionState(state);
    expect(state.phase).toBe('reading');

    const errored = applyAnswerFailureState(
      enterFlagSelectionState(createInitialGameState(5, 0, 'new')),
      'selecting_flag',
      'API 500 on /api/answer',
    );
    expect(errored.phase).toBe('selecting_flag');
    expect(errored.error).toBe('API 500 on /api/answer');
  });
});
