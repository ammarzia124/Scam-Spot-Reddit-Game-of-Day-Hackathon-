# PROJECT_ROADMAP.md — ScamSpot Phase Plan

**Hackathon deadline:** December 8, 2026 (8:00 PM PKT)  
**Last updated:** 2026-12-06

## Phase Overview

| Phase | Name | Owner | Status | Gate condition |
|---|---|---|---|---|
| 0 | Recon | Ammar | ✅ Complete | Capability table documented |
| 1 | Scaffold + Shared Contract | Ammar | 🔴 ACTIVE | typecheck passes, mock mode renders |
| 2 | Content (messages.json) | Ammar + Ali | ⏳ Pending | validate:content passes (30 msgs) |
| 3 | Daily Puzzle Engine | Ammar | ⏳ Pending | npm test passes, /api/init returns 5 messages |
| 4 | Answers, Scoring, Streaks | Ammar | ⏳ Pending | Full playthrough in playtest, replay blocked |
| 5 | Community Stats + Leaderboard | Ammar | ⏳ Pending | Two test accounts show correct ordering |
| 6 | Scheduler + Trigger + Menu | Ammar | ⏳ Pending | Install creates post #1, menu idempotent |
| 7 | Share Comment + Streak Flair | Ammar | ⏳ Pending | Share creates comment, flair appears |
| 8 | Integration + Error Boundary + Build | All | ⏳ Pending | Clean build, all 9 integration checklist items pass |
| 9 | Submission Prep (docs only) | Ali + Ammar | ⏳ Pending | Devpost submitted |

---

## 🔴 CURRENT ACTIVE PHASE: Phase 1 — Scaffold + Shared Contract

### Immediate deliverables:
- [ ] Scaffold with `npx devvit@latest new . --template=web-view` (or equivalent)
- [ ] `src/shared/types.ts` — full shared contract
- [ ] `src/shared/constants.ts` — REDIS_KEYS, game config
- [ ] `src/server/schemas.ts` — zod schemas + APIError + json() helper
- [ ] `src/server/handlers/` — 6 stub handler files
- [ ] `src/server/router.ts` — registers all HTTP routes
- [ ] `src/client/mocks/messages.ts` — 5 mock PublicMessages
- [ ] `src/client/api/client.ts` — typed fetch wrapper + VITE_MOCK mode
- [ ] `content/messages.json` — empty skeleton for Ali
- [ ] `scripts/validate-content.ts` — zod-based content validator
- [ ] `src/main.tsx` — Devvit entry skeleton
- [ ] `devvit.yaml` — app metadata
- [ ] Update `package.json` scripts
- [ ] `npm install zod && npm install -D tsx vitest @types/node`

### Gate: `npm run typecheck` exits 0 AND `VITE_MOCK=1 npm run dev:web` starts without crash

---

## Phase 2 — Content

### Deliverables:
- [ ] `content/messages.json` — 30 `MessageRecord` objects (18 scam, 12 safe) by Ammar
- [ ] Ali adds 40 more in same format
- [ ] `scripts/validate-content.ts` — full validator passes on all messages

### Scam types to cover (Ammar's 18):
Fake parcel fee, bank account blocked, OTP forward, prize/lottery, job upfront fee,
tech-support popup, romance/wrong number, fake charity, fake invoice CFO, crypto doubling DM,
QR parking fine, SIM swap warning, rental deposit, fake refund overpay, boss gift card,
fake package QR email, bank verify email, lottery SMS.

### Safe types (12):
Newsletter, bank statement ready, shipping confirmation, appointment reminder,
password change confirm, purchase receipt, friend chat, social notification,
job update, subscription renewal, event RSVP, library due reminder.

### Gate: `npm run validate:content` passes, summary shows 18 scam + 12 safe

---

## Phase 3 — Daily Puzzle Engine

### Deliverables:
- [ ] `src/server/puzzle/seed.ts` — mulberry32 PRNG + djb2 hash + Fisher-Yates shuffle
- [ ] `src/server/puzzle/select.ts` — `getPuzzleForDate()` + `toPublic()`
- [ ] Wire GET `/api/init` with real puzzle selection
- [ ] `tests/puzzle.test.ts` — vitest coverage

### Key invariants:
- Same date always returns same 5 messages (3 scams + 2 safes)
- No repeats in first 6 days
- `toPublic()` NEVER includes isScam/flagSids/lesson

### Gate: `npm test` passes, `/api/init` returns 5 public messages in `devvit playtest`

---

## Phase 4 — Answers, Scoring, One-Play-Per-Day, Streaks

### Deliverables:
- [ ] `src/server/handlers/answer.ts` — full implementation
- [ ] `src/server/scoring.ts` — buildGrid() + calcScore() + lbScore()
- [ ] `src/server/streak.ts` — computeStreak()
- [ ] `src/server/handlers/result.ts` — full implementation (403 if not finished)
- [ ] `tests/scoring.test.ts` — vitest coverage

### Key rules:
- Server validates everything — client sends only verdict + sid
- Atomic `incrBy` for community stats
- Replay blocked with 409
- Practice mode (old posts) = no streak/leaderboard updates

### Gate: Full playthrough in playtest, replay blocked, streak increments correctly

---

## Phase 5 — Community Stats & Leaderboard

### Deliverables:
- [ ] `src/server/handlers/leaderboard.ts` — full implementation
- [ ] `communityPctCorrect` — show -1 for < 3 responses (client renders as "—")
- [ ] totalPlayers via `zCard` or `zRange` length
- [ ] Caller rank via `zRank` or linear scan

### Gate: Two test accounts show correct ordering and ranks

---

## Phase 6 — Daily Auto-Post, Scheduler, Install Trigger, Mod Menu

### Deliverables:
- [ ] `src/server/handlers/dailyPost.ts` — idempotent `createDailyPost()`
- [ ] Wire scheduler job in `src/main.tsx` (cron: `0 0 * * *`)
- [ ] Wire AppInstall trigger in `src/main.tsx`
- [ ] Wire moderator menu item in `src/main.tsx`

### Gate: Install creates post #1, menu item idempotent (second press same post)

---

## Phase 7 — Share Comment + Streak Flair

### Deliverables:
- [ ] `src/server/handlers/share.ts` — 1 share per day, comment as app account
- [ ] Flair setter in `answer.ts` (streak ≥ 2, fail silently)
- [ ] `username` + `snoovatarUrl` in `/api/init` response

### Gate: Share creates exactly one comment, flair visible on test account

---

## Phase 8 — Integration, Error Boundary, Build

### Deliverables:
- [ ] RISK-02 resolution (client fetch URL verification)
- [ ] `src/client/ErrorBoundary.tsx`
- [ ] All 9 integration checklist items pass
- [ ] `npm run build` clean

### Gate: Clean build, full flow playable, known issues listed with severity

---

## Phase 9 — Submission Prep

### Deliverables:
- [ ] README.md technical section (Ammar)
- [ ] Devpost "How we built it" + "Challenges" paragraphs
- [ ] 8 Devvit developer experience feedback points
- [ ] Final submission checklist complete

### Gate: Devpost submitted before December 8, 8:00 PM PKT

---

## Key Competitive Advantages
1. **Server-side scoring** — no client-side cheating possible
2. **Deterministic puzzle selection** — everyone worldwide gets identical puzzle (same 5 messages)
3. **Practice mode** — old posts still playable, contributing to learning
4. **Streak system with flair** — creates return engagement
5. **Community stats** — shows "X% of players got this one" making it social
