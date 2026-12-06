// src/App.tsx
// ScamSpot gameplay frontend root shell with unified responsive stage and persistent theme.
import { useEffect, useState, type ReactNode } from 'react';
import { gameApi, setApiBase } from './api/gameApi.js';
import type { AnswerResult, InitResponse, Result } from './types/game.js';
import {
  GameScreen,
  getPerformanceMessage,
  readSavedTheme,
  saveThemePreference,
  type ScamSpotTheme,
} from './components/game/GameScreen.js';
import { MoonIcon, ShieldIcon, SunIcon } from './components/game/Icons.js';
import './styles/game.css';
import './styles/animations.css';

window.addEventListener('message', (event: MessageEvent) => {
  if (event.origin !== 'https://www.reddit.com' && event.origin !== location.origin) return;
  if (event.data?.type === 'CONFIG' && typeof event.data.apiBase === 'string') {
    setApiBase(event.data.apiBase as string);
  }
});

type Screen = 'loading' | 'error' | 'start' | 'game' | 'result';

export default function App() {
  const [screen, setScreen] = useState<Screen>('loading');
  const [initData, setInitData] = useState<InitResponse | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [answers, setAnswers] = useState<AnswerResult[]>([]);
  const [finalResult, setFinalResult] = useState<Result | null>(null);
  const [theme, setTheme] = useState<ScamSpotTheme>(() => readSavedTheme('light'));

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
    saveThemePreference(theme);
  }, [theme]);

  function loadPuzzle() {
    setScreen('loading');
    setError(null);
    gameApi
      .init()
      .then((data) => {
        setInitData(data);
        if (data.status === 'completed') {
          setScreen('result');
          gameApi.result().then(setFinalResult).catch(() => undefined);
        } else {
          setScreen('start');
        }
      })
      .catch((err: unknown) => {
        setError(err instanceof Error ? err.message : 'Failed to load');
        setScreen('error');
      });
  }

  useEffect(() => {
    loadPuzzle();
  }, []);

  function wrapFrame(content: ReactNode) {
    return (
      <div className="ss-game-shell" data-theme={theme}>
        <div className="ss-game-container">{content}</div>
      </div>
    );
  }

  if (screen === 'loading') {
    return wrapFrame(
      <div className="ss-stage-card" style={{ textAlign: 'center' }}>
        <p style={{ color: 'var(--text-muted)', fontWeight: 600 }}>Loading ScamSpot…</p>
      </div>,
    );
  }

  if (screen === 'error') {
    return wrapFrame(
      <div className="ss-stage-card" style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 14 }}>
        <p style={{ color: 'var(--text)', textAlign: 'center', fontWeight: 700 }}>
          Something went wrong. Check your connection.
        </p>
        <button type="button" className="ss-next-btn ss-btn-interactive" onClick={loadPuzzle}>
          Try again
        </button>
        {error && <p style={{ color: 'var(--text-muted)', fontSize: 12 }}>{error}</p>}
      </div>,
    );
  }

  if (screen === 'start') {
    return wrapFrame(
      <div className="ss-stage-card ss-welcome-card ss-anim-card-enter">
        <div className="ss-topbar">
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <span className="ss-brand-badge" aria-hidden="true">
              <ShieldIcon />
            </span>
            <div>
              <h1 style={{ fontSize: 22, fontWeight: 800, color: 'var(--text)', lineHeight: 1.1 }}>
                ScamSpot
              </h1>
              <p style={{ fontSize: 12, fontWeight: 700, color: 'var(--text-muted)' }}>
                Puzzle #{initData?.puzzleNumber} · {initData?.date}
              </p>
            </div>
          </div>
          <button
            type="button"
            className="ss-theme-toggle ss-btn-interactive"
            onClick={() => setTheme((t) => (t === 'dark' ? 'light' : 'dark'))}
            aria-label={`Switch to ${theme === 'dark' ? 'light' : 'dark'} theme`}
          >
            {theme === 'dark' ? <SunIcon /> : <MoonIcon />}
            <span>{theme === 'dark' ? 'Light' : 'Dark'}</span>
          </button>
        </div>

        <div className="ss-welcome-hero">
          <div className="ss-welcome-orb" aria-hidden="true">
            <ShieldIcon width={38} height={38} />
          </div>
          <div>
            <span className="ss-welcome-kicker">Today&apos;s mission</span>
            <h2>Catch the clue. Beat the scam.</h2>
          </div>
          <div className="ss-welcome-pips" aria-label="5 messages">
            {[0, 1, 2, 3, 4].map((item) => (
              <span key={item} className={item === 0 ? 'is-ready' : ''} />
            ))}
          </div>
        </div>

        <p className="ss-welcome-copy">
          Inspect <strong>5 daily messages</strong>. Pick <strong>Scam</strong> or <strong>Safe</strong>,
          then find the suspicious clue.
        </p>

        <div className="ss-channel-grid" aria-label="Message types">
          <span>SMS</span>
          <span>Email</span>
          <span>Chat</span>
          <span>Pop-up</span>
        </div>

        <button
          type="button"
          className="ss-next-btn ss-start-btn ss-btn-interactive"
          onClick={() => setScreen('game')}
        >
          Start Challenge <span aria-hidden="true">→</span>
        </button>
      </div>,
    );
  }

  if (screen === 'game') {
    return wrapFrame(
      <GameScreen
        embedded
        theme={theme}
        onThemeChange={setTheme}
        messages={initData?.messages ?? []}
        initialProgress={initData?.progress ?? 0}
        initialStatus={initData?.status ?? 'new'}
        onComplete={(completedAnswers, res) => {
          setAnswers(completedAnswers);
          if (res) {
            setFinalResult(res);
          } else {
            gameApi.result().then(setFinalResult).catch(() => undefined);
          }
          setScreen('result');
        }}
      />,
    );
  }

  if (screen === 'result') {
    const total = initData?.messages.length || 5;
    const score = finalResult?.score ?? answers.filter((a) => a.verdictCorrect).length;
    const flags = finalResult?.flagsFound ?? answers.filter((a) => a.flagCorrect === true).length;
    const accuracy = Math.round((score / total) * 100);

    return wrapFrame(
      <div className="ss-complete-banner ss-anim-celebrate">
        <span className="ss-complete-badge">
          <ShieldIcon width={26} height={26} />
        </span>
        <h2 className="ss-complete-title">Daily Results</h2>
        <p className="ss-complete-sub">{getPerformanceMessage(score, total)}</p>

        {finalResult?.grid && (
          <p className="ss-complete-grid" aria-label="Result grid">
            {finalResult.grid}
          </p>
        )}

        <div className="ss-complete-stats">
          <div className="ss-stat-tile">
            <span className="ss-stat-value">
              {score}/{total}
            </span>
            <span className="ss-stat-label">Score</span>
          </div>
          <div className="ss-stat-tile">
            <span className="ss-stat-value">{accuracy}%</span>
            <span className="ss-stat-label">Accuracy</span>
          </div>
          <div className="ss-stat-tile">
            <span className="ss-stat-value">{flags}</span>
            <span className="ss-stat-label">Flags Found</span>
          </div>
        </div>

        <button
          type="button"
          className="ss-next-btn ss-btn-interactive"
          style={{ width: '100%', marginTop: 6 }}
          onClick={() => {
            setAnswers([]);
            setFinalResult(null);
            loadPuzzle();
          }}
        >
          Play Again
        </button>
      </div>,
    );
  }

  return null;
}
