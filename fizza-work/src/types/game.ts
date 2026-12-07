// src/types/game.ts
// Frontend TypeScript contracts for ScamSpot gameplay.

export type Channel = 'sms' | 'email' | 'chat' | 'popup';

export interface MessageSegment {
  sid: string;
  text: string;
}

export interface PublicMessage {
  id: string;
  channel: Channel;
  sender: string;
  subject?: string;
  segments: MessageSegment[];
}

export type GameStatus = 'new' | 'in_progress' | 'completed';

export interface InitResponse {
  puzzleNumber: number;
  date: string;
  isToday: boolean;
  username: string | null;
  snoovatarUrl: string | null;
  streak: number;
  bestStreak: number;
  status: GameStatus;
  progress: number;
  messages: PublicMessage[];
}

export interface AnswerRequest {
  messageId: string;
  verdict: 'scam' | 'safe';
  sid?: string;
}

export interface AnswerResult {
  messageId: string;
  verdictCorrect: boolean;
  flagCorrect: boolean | null;
  isScam: boolean;
  flagSids: string[];
  lesson: string;
  communityPctCorrect: number;
  done: boolean;
  result?: Result;
}

export interface Result {
  score: number;
  flagsFound: number;
  grid: string;
  streak: number;
  bestStreak: number;
  rank: number;
  totalPlayers: number;
  perMessagePct: number[];
}

export interface StoredAnswer {
  messageId: string;
  verdict: 'scam' | 'safe';
  sid?: string;
  verdictCorrect: boolean;
  flagCorrect: boolean | null;
}
