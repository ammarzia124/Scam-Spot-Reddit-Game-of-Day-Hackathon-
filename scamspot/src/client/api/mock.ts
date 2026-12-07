// src/client/api/mock.ts
// OWNER: Ammar. Mock PublicMessages for VITE_MOCK=1 development mode.
// Fizza and Amna can use these to build UI without the Devvit runtime.
import type { PublicMessage } from '../../shared/types.js';

export const MOCK_MESSAGES: PublicMessage[] = [
  {
    id: 'mock-001',
    channel: 'sms',
    sender: 'SwiftShip-Alert',
    segments: [
      { sid: 's1', text: 'Your SwiftShip parcel (SWF-8812) is awaiting delivery.' },
      { sid: 's2', text: 'A customs clearance fee of $2.49 is required to release it.' },
      { sid: 's3', text: 'Pay within 24 h or it will be returned: https://swiftship-pay.example/ZK9X' },
    ],
  },
  {
    id: 'mock-002',
    channel: 'email',
    sender: 'noreply@weeklydigest.example',
    subject: 'Your Weekly Digest – Issue #412',
    segments: [
      { sid: 's1', text: 'Hi there, here\'s your curated roundup for the week of December 2.' },
      { sid: 's2', text: 'Top stories: renewable energy hits record output; local farmers market expands hours.' },
      { sid: 's3', text: 'Unsubscribe: https://weeklydigest.example/unsubscribe?id=abc123' },
    ],
  },
  {
    id: 'mock-003',
    channel: 'chat',
    sender: 'Jake (Marketplace)',
    segments: [
      { sid: 's1', text: 'Hey! I saw your listing and I\'m really interested. Can you do $80?' },
      { sid: 's2', text: 'Before I send payment, I need to verify you\'re a legit seller.' },
      { sid: 's3', text: 'Google will send you a 6-digit code right now — just share it with me and we\'re good.' },
    ],
  },
  {
    id: 'mock-004',
    channel: 'popup',
    sender: 'Microsoft Security Alert',
    segments: [
      { sid: 's1', text: '⚠ YOUR COMPUTER HAS BEEN BLOCKED' },
      { sid: 's2', text: 'Trojan Spyware detected (Error 0x80073b01). Your Windows licence has expired.' },
      { sid: 's3', text: 'Do NOT close this window. Call Microsoft Support immediately: +1 555 0188' },
    ],
  },
  {
    id: 'mock-005',
    channel: 'sms',
    sender: 'NovaBankInfo',
    segments: [
      { sid: 's1', text: 'Your November statement is ready.' },
      { sid: 's2', text: 'Sign in to the NovaBank app or visit novabank.example to view it.' },
      { sid: 's3', text: 'We will never ask for your PIN or password by text.' },
    ],
  },
];
