# ScamSpot — Reddit Game of the Day Hackathon

> A daily Wordle-style scam-detection game built with Devvit for the Reddit Game of the Day Hackathon.

## Repository Structure

| Folder | Owner | Description |
|--------|-------|-------------|
| `ammar-work/` | Ammar Zia | Full Devvit app — server, client, game logic, content |

## About the Game

ScamSpot shows players 5 messages (SMS, email, chat, popup) each day — some scams, some safe.
Players identify which are scams and tap the red-flag segment. A new puzzle drops daily at midnight UTC.

**Scoring**
- 1 point per correct verdict (max 5)
- Leaderboard: score → flags found → speed

## Tech Stack

- **Platform**: Devvit 0.15.6 (Reddit Developer Platform)
- **Client**: React 18 + Vite (TypeScript)
- **Server**: Node.js via `@devvit/server`
- **Storage**: Devvit Redis
- **Testing**: Vitest

## Hackathon

Submission deadline: **Dec 8, 2026 — 8:00 PM PKT**
