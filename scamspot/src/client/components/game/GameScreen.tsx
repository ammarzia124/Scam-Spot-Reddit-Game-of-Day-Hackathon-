// src/client/components/game/GameScreen.tsx
// Main gameplay screen coordinating progress, 4 channel cards,
// Scam/Safe controls, red-flag selection, persistent light/dark theme, and feedback.
import { useEffect, useState, type ReactNode } from 'react';
import type { AnswerResult, GameStatus, PublicMessage, Result } from '../../../shared/types.js';
import { useGame } from '../../hooks/useGame.js';
import { MoonIcon, ShieldIcon, SunIcon } from './Icons.js';
import { GameProgress } from './GameProgress.js';
import { MessageCard } from './MessageCard.js';
import { ScamSafeButtons } from './ScamSafeButtons.js';
import { RedFlagSelector } from './RedFlagSelector.js';
import { FeedbackSheet } from './FeedbackSheet.js';
import '../../styles/game.css';
import '../../styles/animations.css';

export type ScamSpotTheme = 'light' | 'dark' | 'reddit';

export const THEME_STORAGE_KEY = 'scamspot-theme';

export function readSavedTheme(fallback: ScamSpotTheme = 'light'): ScamSpotTheme {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return fallback;
    const saved = window.localStorage.getItem(THEME_STORAGE_KEY);
    if (saved === 'light' || saved === 'dark' || saved === 'reddit') return saved;
  } catch {
    // Ignore storage access errors in restricted webviews.
  }
  return fallback;
}

export function saveThemePreference(theme: ScamSpotTheme): void {
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      window.localStorage.setItem(THEME_STORAGE_KEY, theme);
    }
  } catch {
    // Ignore storage access errors in restricted webviews.
  }
}

export function getPerformanceMessage(score: number, total: number): string {
  const pct = total > 0 ? (score / total) * 100 : 0;
  if (pct === 100) return 'Perfect Scam Spotter! Nothing slipped past you.';
  if (pct >= 80) return 'Sharp Eyes! You spotted almost every trap.';
  if (pct >= 60) return 'Solid instincts — review the missed clues to level up.';
  return 'Good practice! Watch for urgent links and unexpected requests.';
}

export interface GameScreenProps {
  messages: PublicMessage[];
  initialProgress?: number;
  initialStatus?: GameStatus;
  initialTheme?: ScamSpotTheme;
  theme?: ScamSpotTheme;
  onThemeChange?: (theme: ScamSpotTheme) => void;
  embedded?: boolean;
  onComplete?: (answers: AnswerResult[], result?: Result) => void;
  /** Optional slot for a custom lesson popup component. */
  renderFeedback?: (props: {
    answer: AnswerResult;
    isLast: boolean;
    onNext: () => void;
  }) => ReactNode;
}

const NEXT_THEME: Readonly<Record<ScamSpotTheme, ScamSpotTheme>> = {
  light: 'dark',
  dark: 'light',
  reddit: 'light',
};

export function GameScreen({
  messages,
  initialProgress = 0,
  initialStatus = 'new',
  initialTheme = 'light',
  theme: controlledTheme,
  onThemeChange,
  embedded = false,
  onComplete,
  renderFeedback,
}: GameScreenProps) {
  const [internalTheme, setInternalTheme] = useState<ScamSpotTheme>(() =>
    readSavedTheme(initialTheme),
  );
  const theme = controlledTheme ?? internalTheme;

  // Restore saved theme on mount if parent controls theme state.
  useEffect(() => {
    if (controlledTheme !== undefined && onThemeChange) {
      const saved = readSavedTheme(controlledTheme);
      if (saved !== controlledTheme) {
        onThemeChange(saved);
      }
    }
    // Run once on mount to restore user preference.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (typeof document !== 'undefined') {
      document.documentElement.setAttribute('data-theme', theme);
    }
  }, [theme]);

  function handleToggleTheme() {
    const next = NEXT_THEME[theme];
    saveThemePreference(next);
    if (onThemeChange) {
      onThemeChange(next);
    } else {
      setInternalTheme(next);
    }
  }

  const {
    currentIndex,
    phase,
    selectedSid,
    lastAnswer,
    answers,
    finalResult,
    error,
    currentMessage,
    totalMessages,
    isSubmitting,
    chooseSafe,
    chooseScam,
    selectSegment,
    cancelFlagSelection,
    submitScamFlag,
    nextMessage,
    clearError,
  } = useGame({
    messages,
    initialProgress,
    initialStatus,
    onComplete,
  });

  const isCompleted = phase === 'completed';
  const isFeedback = phase === 'feedback' && lastAnswer !== null;
  const isFlagMode = phase === 'selecting_flag';
  const isLastMessage =
    Boolean(lastAnswer?.done) || currentIndex >= totalMessages - 1;

  const displayScore = finalResult?.score ?? answers.filter((a) => a.verdictCorrect).length;
  const displayFlags = finalResult?.flagsFound ?? answers.filter((a) => a.flagCorrect === true).length;
  const displayAccuracy = totalMessages > 0 ? Math.round((displayScore / totalMessages) * 100) : 0;

  const content = (
    <>
      <div className="ss-topbar">
        <div className="ss-hud-left">
          <span className="ss-brand-badge" aria-hidden="true">
            <ShieldIcon />
          </span>
          <GameProgress
            currentIndex={currentIndex}
            total={totalMessages}
            answers={answers}
            isCompleted={isCompleted}
            initialProgress={initialProgress}
            finalScore={finalResult?.score}
          />
        </div>

        <button
          type="button"
          className="ss-theme-toggle ss-btn-interactive"
          onClick={handleToggleTheme}
          aria-label={`Switch to ${NEXT_THEME[theme]} theme`}
        >
          {theme === 'dark' ? <SunIcon /> : <MoonIcon />}
          <span>{theme === 'dark' ? 'Light' : 'Dark'}</span>
        </button>
      </div>

      {error && (
        <div className="ss-error-banner" role="alert">
          <span>{error}</span>
          <button
            type="button"
            className="ss-secondary-btn"
            style={{ minHeight: 36, minWidth: 64, padding: '0 10px' }}
            onClick={clearError}
          >
            Dismiss
          </button>
        </div>
      )}

      {isCompleted ? (
        <div className="ss-complete-banner ss-anim-celebrate" role="status">
          <span className="ss-complete-badge">
            <ShieldIcon width={26} height={26} />
          </span>
          <h2 className="ss-complete-title">Challenge Complete!</h2>
          <p className="ss-complete-sub">
            {getPerformanceMessage(displayScore, totalMessages)}
          </p>
          {(answers.length > 0 || finalResult) && (
            <>
              {finalResult?.grid && (
                <p className="ss-complete-grid" aria-label="Result grid">
                  {finalResult.grid}
                </p>
              )}
              <div className="ss-complete-stats">
                <div className="ss-stat-tile">
                  <span className="ss-stat-value">
                    {displayScore}/{totalMessages}
                  </span>
                  <span className="ss-stat-label">Score</span>
                </div>
                <div className="ss-stat-tile">
                  <span className="ss-stat-value">{displayAccuracy}%</span>
                  <span className="ss-stat-label">Accuracy</span>
                </div>
                <div className="ss-stat-tile">
                  <span className="ss-stat-value">{displayFlags}</span>
                  <span className="ss-stat-label">Flags Found</span>
                </div>
              </div>
            </>
          )}
        </div>
      ) : currentMessage ? (
        <>
          <MessageCard
            key={currentMessage.id}
            message={currentMessage}
            selectable={isFlagMode}
            selectedSid={selectedSid}
            revealedFlagSids={isFeedback ? lastAnswer.flagSids : undefined}
            onSelectSegment={selectSegment}
            swipeEnabled={phase === 'reading'}
            onSwipeScam={chooseScam}
            onSwipeSafe={() => {
              void chooseSafe();
            }}
          />

          {phase === 'reading' || isSubmitting ? (
            <ScamSafeButtons
              disabled={phase !== 'reading'}
              isSubmitting={isSubmitting}
              onScam={chooseScam}
              onSafe={() => {
                void chooseSafe();
              }}
            />
          ) : null}

          {isFlagMode && (
            <RedFlagSelector
              selectedSid={selectedSid}
              isSubmitting={isSubmitting}
              onConfirm={() => {
                void submitScamFlag();
              }}
              onCancel={cancelFlagSelection}
            />
          )}

          {isFeedback &&
            (renderFeedback ? (
              renderFeedback({
                answer: lastAnswer,
                isLast: isLastMessage,
                onNext: nextMessage,
              })
            ) : (
              <FeedbackSheet
                answer={lastAnswer}
                isLast={isLastMessage}
                onNext={nextMessage}
              />
            ))}
        </>
      ) : (
        <div className="ss-complete-banner" role="status">
          <p className="ss-complete-sub">No daily messages are available right now.</p>
        </div>
      )}
    </>
  );

  if (embedded) {
    return content;
  }

  return (
    <div className="ss-game-shell" data-theme={theme}>
      <div className="ss-game-container">{content}</div>
    </div>
  );
}
