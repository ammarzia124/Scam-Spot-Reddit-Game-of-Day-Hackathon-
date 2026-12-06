// src/hooks/useGame.ts
// Coordinates frontend gameplay state against the ScamSpot API client.
import { useCallback, useRef, useState } from 'react';
import { gameApi } from '../api/gameApi.js';
import type {
  AnswerRequest,
  AnswerResult,
  GameStatus,
  PublicMessage,
  Result,
} from '../types/game.js';

export type GamePhase =
  | 'reading'
  | 'selecting_flag'
  | 'submitting'
  | 'feedback'
  | 'completed';

export interface GameState {
  currentIndex: number;
  phase: GamePhase;
  selectedSid: string | null;
  lastAnswer: AnswerResult | null;
  answers: AnswerResult[];
  finalResult: Result | undefined;
  error: string | null;
}

export interface UseGameOptions {
  messages: PublicMessage[];
  initialProgress?: number;
  initialStatus?: GameStatus;
  onComplete?: (answers: AnswerResult[], result?: Result) => void;
  submitAnswer?: (body: AnswerRequest) => Promise<AnswerResult>;
}

export interface UseGameReturn extends GameState {
  currentMessage: PublicMessage | null;
  totalMessages: number;
  isSubmitting: boolean;
  chooseSafe: () => Promise<void>;
  chooseScam: () => void;
  selectSegment: (sid: string) => void;
  cancelFlagSelection: () => void;
  submitScamFlag: () => Promise<void>;
  nextMessage: () => void;
  clearError: () => void;
}

export function createInitialGameState(
  totalMessages: number,
  initialProgress = 0,
  initialStatus: GameStatus = 'new',
): GameState {
  const safeProgress = Math.max(0, Math.min(initialProgress, totalMessages));
  const isAlreadyDone =
    totalMessages === 0 ||
    initialStatus === 'completed' ||
    safeProgress >= totalMessages;

  return {
    currentIndex: isAlreadyDone ? Math.max(totalMessages - 1, 0) : safeProgress,
    phase: isAlreadyDone ? 'completed' : 'reading',
    selectedSid: null,
    lastAnswer: null,
    answers: [],
    finalResult: undefined,
    error: null,
  };
}

export function enterFlagSelectionState(prev: GameState): GameState {
  if (prev.phase !== 'reading') return prev;
  return { ...prev, phase: 'selecting_flag', selectedSid: null, error: null };
}

export function selectFlagSegmentState(prev: GameState, sid: string): GameState {
  if (prev.phase !== 'selecting_flag') return prev;
  return { ...prev, selectedSid: sid, error: null };
}

export function cancelFlagSelectionState(prev: GameState): GameState {
  if (prev.phase !== 'selecting_flag') return prev;
  return { ...prev, phase: 'reading', selectedSid: null, error: null };
}

export function applyAnswerSuccessState(prev: GameState, res: AnswerResult): GameState {
  return {
    ...prev,
    phase: 'feedback',
    lastAnswer: res,
    answers: [...prev.answers, res],
    finalResult: res.result ?? prev.finalResult,
    error: null,
  };
}

export function applyAnswerFailureState(
  prev: GameState,
  fallbackPhase: GamePhase,
  message: string,
): GameState {
  return {
    ...prev,
    phase: fallbackPhase,
    error: message,
  };
}

export function advanceToNextMessageState(
  prev: GameState,
  totalMessages: number,
): GameState {
  if (prev.phase !== 'feedback') return prev;
  const isLast =
    Boolean(prev.lastAnswer?.done) || prev.currentIndex >= totalMessages - 1;

  if (isLast) {
    return { ...prev, phase: 'completed', error: null };
  }

  return {
    ...prev,
    currentIndex: prev.currentIndex + 1,
    phase: 'reading',
    selectedSid: null,
    lastAnswer: null,
    error: null,
  };
}

export function useGame({
  messages,
  initialProgress = 0,
  initialStatus = 'new',
  onComplete,
  submitAnswer = gameApi.answer,
}: UseGameOptions): UseGameReturn {
  const [state, setState] = useState<GameState>(() =>
    createInitialGameState(messages.length, initialProgress, initialStatus),
  );

  const inFlightRef = useRef(false);
  const currentMessage = messages[state.currentIndex] ?? null;

  const submit = useCallback(
    async (request: AnswerRequest, fallbackPhase: GamePhase) => {
      if (inFlightRef.current) return;
      inFlightRef.current = true;

      setState((prev) => ({ ...prev, phase: 'submitting', error: null }));

      try {
        const res = await submitAnswer(request);
        setState((prev) => applyAnswerSuccessState(prev, res));
      } catch (err: unknown) {
        const message =
          err instanceof Error ? err.message : 'Could not submit your answer. Please try again.';
        setState((prev) => applyAnswerFailureState(prev, fallbackPhase, message));
      } finally {
        inFlightRef.current = false;
      }
    },
    [submitAnswer],
  );

  const chooseSafe = useCallback(async () => {
    if (!currentMessage || state.phase !== 'reading') return;
    await submit({ messageId: currentMessage.id, verdict: 'safe' }, 'reading');
  }, [currentMessage, state.phase, submit]);

  const chooseScam = useCallback(() => {
    if (!currentMessage || inFlightRef.current) return;
    setState(enterFlagSelectionState);
  }, [currentMessage]);

  const selectSegment = useCallback((sid: string) => {
    setState((prev) => selectFlagSegmentState(prev, sid));
  }, []);

  const cancelFlagSelection = useCallback(() => {
    if (inFlightRef.current) return;
    setState(cancelFlagSelectionState);
  }, []);

  const submitScamFlag = useCallback(async () => {
    if (!currentMessage || state.phase !== 'selecting_flag') return;
    if (!state.selectedSid) {
      setState((prev) => ({
        ...prev,
        error: 'Tap the suspicious part of the message before confirming.',
      }));
      return;
    }
    await submit(
      {
        messageId: currentMessage.id,
        verdict: 'scam',
        sid: state.selectedSid,
      },
      'selecting_flag',
    );
  }, [currentMessage, state.phase, state.selectedSid, submit]);

  const nextMessage = useCallback(() => {
    if (state.phase !== 'feedback') return;
    const isLast =
      Boolean(state.lastAnswer?.done) ||
      state.currentIndex >= messages.length - 1;

    setState((prev) => advanceToNextMessageState(prev, messages.length));
    if (isLast) {
      onComplete?.(state.answers, state.finalResult);
    }
  }, [
    messages.length,
    onComplete,
    state.answers,
    state.currentIndex,
    state.finalResult,
    state.lastAnswer?.done,
    state.phase,
  ]);

  const clearError = useCallback(() => {
    setState((prev) => (prev.error ? { ...prev, error: null } : prev));
  }, []);

  return {
    ...state,
    currentMessage,
    totalMessages: messages.length,
    isSubmitting: state.phase === 'submitting',
    chooseSafe,
    chooseScam,
    selectSegment,
    cancelFlagSelection,
    submitScamFlag,
    nextMessage,
    clearError,
  };
}
