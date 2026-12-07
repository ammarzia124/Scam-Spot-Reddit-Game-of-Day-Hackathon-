// src/shared/types.ts
// Shared contract between server and client. Fizza and Amna build against this — keep it stable.
// NEVER expose isScam, flagSids, or lesson in PublicMessage.

export type Channel = 'sms' | 'email' | 'chat' | 'popup';
export type Difficulty = 'easy' | 'medium' | 'hard';

export interface MessageSegment {
  sid: string;
  text: string;
}

/** Full message record — SERVER ONLY. Never send to client before player answers. */
export interface MessageRecord {
  id: string;
  channel: Channel;
  sender: string;
  subject?: string;          // email only
  segments: MessageSegment[];
  isScam: boolean;
  flagSids: string[];        // segment IDs that are red flags (empty when safe)
  lesson: string;            // ≤ 140 chars, plain English, actionable
  difficulty: Difficulty;
  author: 'ammar' | 'ali';
}

/** Safe subset sent to the client during active play — no answers leaked. */
export interface PublicMessage {
  id: string;
  channel: Channel;
  sender: string;
  subject?: string;
  segments: MessageSegment[];
}

export type GameStatus = 'new' | 'in_progress' | 'completed';

// ─── API shapes ──────────────────────────────────────────────────────────────

export interface InitResponse {
  puzzleNumber: number;
  date: string;              // 'YYYY-MM-DD' UTC
  isToday: boolean;
  username: string | null;
  snoovatarUrl: string | null;
  streak: number;
  bestStreak: number;
  status: GameStatus;
  progress: number;          // how many messages already answered (for resume)
  messages: PublicMessage[];
}

export interface AnswerRequest {
  messageId: string;
  verdict: 'scam' | 'safe';
  sid?: string;              // required when verdict === 'scam'
}

export interface AnswerResult {
  messageId: string;
  verdictCorrect: boolean;
  flagCorrect: boolean | null; // null for safe messages
  isScam: boolean;
  flagSids: string[];
  lesson: string;
  communityPctCorrect: number; // -1 means "—" (fewer than 3 responses)
  done: boolean;
  result?: Result;             // present when done === true
}

export interface Result {
  score: number;         // 0–5 (correct verdicts)
  flagsFound: number;    // 0–3 (correct flag taps on scam messages)
  grid: string;          // 5 emoji: 🟩🟨🟥
  streak: number;
  bestStreak: number;
  rank: number;
  totalPlayers: number;
  perMessagePct: number[]; // -1 = "—" (< 3 responses)
}

export interface ShareResponse {
  ok: boolean;
  shareText?: string;
  commentUrl?: string | null;
}

export interface LeaderboardEntry {
  rank: number;
  userId: string;
  username: string;
  score: number;
}

export interface LeaderboardResponse {
  entries: LeaderboardEntry[];
  totalPlayers: number;
  myRank: number | null;
}

// ─── Internal / server-only ───────────────────────────────────────────────────

export interface StoredAnswer {
  messageId: string;
  verdict: 'scam' | 'safe';
  sid?: string;
  verdictCorrect: boolean;
  flagCorrect: boolean | null;
}
