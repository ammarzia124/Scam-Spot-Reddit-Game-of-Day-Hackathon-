// src/client/App.tsx
// Root React component. Fizza owns game/**, Amna owns screens/**.
// This file handles loading state and top-level routing between screens.
import { useEffect, useState } from 'react';
import { api, setApiBase } from './api/client.js';
import type { InitResponse, AnswerResult } from '../shared/types.js';

// Listen for CONFIG message from main.tsx (Devvit side) to set API base URL.
// This handles RISK-02: webview may run on a different origin than HTTP handlers.
window.addEventListener('message', (event: MessageEvent) => {
  // RISK-02: verify exact origin in devvit playtest — may be www.reddit.com or a subdomain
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

  useEffect(() => {
    api.init()
      .then((data) => {
        setInitData(data);
        setScreen(data.status === 'completed' ? 'result' : 'start');
      })
      .catch((err: unknown) => {
        setError(err instanceof Error ? err.message : 'Failed to load');
        setScreen('error');
      });
  }, []);

  if (screen === 'loading') {
    return (
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: '100%' }}>
        <p style={{ color: 'var(--color-text-muted)' }}>Loading ScamSpot…</p>
      </div>
    );
  }

  if (screen === 'error') {
    return (
      <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', height: '100%', gap: 16, padding: 24 }}>
        <p style={{ color: 'var(--color-text)', textAlign: 'center' }}>Something went wrong. Check your connection.</p>
        <button
          onClick={() => { setScreen('loading'); setError(null); api.init().then(d => { setInitData(d); setScreen('start'); }).catch(() => setScreen('error')); }}
          style={{ padding: '10px 20px', borderRadius: 'var(--radius-md)', background: 'var(--color-accent)', color: '#fff', border: 'none', cursor: 'pointer', fontSize: 16 }}
        >
          Try again
        </button>
        {error && <p style={{ color: 'var(--color-text-muted)', fontSize: 12 }}>{error}</p>}
      </div>
    );
  }

  // TODO: Amna implements StartScreen and ResultCard in src/client/components/screens/
  // TODO: Fizza implements the game flow in src/client/components/game/

  if (screen === 'start') {
    return (
      <div style={{ padding: 24 }}>
        <h1 style={{ color: 'var(--color-accent)', marginBottom: 8 }}>ScamSpot</h1>
        <p style={{ color: 'var(--color-text-muted)', marginBottom: 16 }}>
          Puzzle #{initData?.puzzleNumber} · {initData?.date}
        </p>
        <p style={{ color: 'var(--color-text)', marginBottom: 24 }}>
          Welcome back, {initData?.username ?? 'player'}! Streak: {initData?.streak} 🔥
        </p>
        <button
          onClick={() => setScreen('game')}
          style={{ padding: '12px 24px', borderRadius: 'var(--radius-md)', background: 'var(--color-accent)', color: '#fff', border: 'none', cursor: 'pointer', fontSize: 16, fontWeight: 600 }}
        >
          Start Game
        </button>
        {/* Amna: replace this with <StartScreen /> */}
      </div>
    );
  }

  if (screen === 'game') {
    return (
      <div style={{ padding: 24 }}>
        <p style={{ color: 'var(--color-text-muted)' }}>
          Game in progress — {initData?.messages.length ?? 0} messages to judge
        </p>
        <p style={{ color: 'var(--color-text)', marginTop: 8 }}>
          {initData?.messages.map((m) => `[${m.channel}] ${m.sender}`).join(' → ')}
        </p>
        {/* Fizza: replace this with <GameScreen messages={initData?.messages} onAnswer={...} /> */}
      </div>
    );
  }

  if (screen === 'result') {
    return (
      <div style={{ padding: 24 }}>
        <h2 style={{ color: 'var(--color-safe)', marginBottom: 8 }}>Results</h2>
        <p style={{ color: 'var(--color-text)' }}>
          {answers.length > 0 ? `You answered ${answers.length} messages.` : 'Loading results…'}
        </p>
        {/* Amna: replace this with <ResultCard /> */}
      </div>
    );
  }

  return null;
}
