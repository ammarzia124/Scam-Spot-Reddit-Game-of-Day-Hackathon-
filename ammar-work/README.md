# ScamSpot 🛡️

A daily scam-awareness game on Reddit. Five messages land in your inbox every day — texts, emails, chats, pop-ups. You decide: **scam or safe?** Flag the suspicious part to earn bonus points, then see how the community did.

Built for the [Reddit "Game of the Day" Hackathon](https://devpost.com) using **Devvit Web (Interactive Posts)**.

## How to play

- Open today's ScamSpot post in a participating subreddit
- Read each of the 5 messages carefully
- Tap **🚨 Scam** or **✅ Safe** — if it's a scam, tap the suspicious segment
- After all 5, see your score, the lesson behind each message, and your community rank
- Share your result and keep your 🔥 streak alive

## Architecture

```
Reddit client (webview)          Devvit server (Node.js)
┌──────────────────────┐         ┌──────────────────────────┐
│ React 18 (Vite)      │  fetch  │ createServer()           │
│ src/client/          │ ──────► │ src/server/routes/       │
│   App.tsx            │         │   init · answer · result │
│   components/        │         │   share · leaderboard    │
│   hooks/useGame.ts   │         │                          │
└──────────────────────┘         │ Redis (Devvit KV)        │
                                 │ src/server/data/keys.ts  │
                                 └──────────────────────────┘
```

Scoring is 100% server-side. The client never sees `isScam`, `flagSids`, or `lesson` until after answering.

## Dev setup

```bash
npm install
npm run typecheck        # must exit 0
npm test                 # 47 unit tests
npm run validate:content # 30 messages valid
VITE_MOCK=1 npm run dev:web   # local UI without Devvit runtime
npx devvit login
devvit playtest <subreddit>   # live test on Reddit
```

## File ownership

| Path | Owner |
|---|---|
| `src/main.tsx` | Ammar |
| `src/server/**` | Ammar |
| `src/shared/**` | Ammar *(Fizza / Amna may request additions)* |
| `src/client/api/**` | Ammar |
| `src/client/App.tsx` | Ammar |
| `src/client/components/game/**` | Fizza |
| `src/client/components/screens/**` | Amna |
| `src/client/components/ui/**` | Shared — agree before editing |
| `src/client/hooks/useGame.ts` | Fizza |
| `src/client/styles/theme.css` | Amna |
| `content/**` | Ammar (30 messages) · Ali (40 additional messages) |
| `scripts/**` | Ammar |

> **Rule:** never edit another owner's files without asking first. Log cross-owner requests in `SYSTEM_LEDGER.md`.
