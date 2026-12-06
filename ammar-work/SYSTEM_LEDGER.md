# SYSTEM_LEDGER.md — Live State Tracker

**Last Updated:** 2026-12-06  
**Current Phase:** Phase 1 — Scaffold + Shared Contract ✅ COMPLETE (gate passed)

---

## Project Directory State
- **Scaffolded:** IN PROGRESS (scaffold command running)
- **Node version:** 24.19.0
- **npm version:** 11.17.0
- **Devvit version:** 0.15.6 (confirmed in npx cache)
- **Git initialized:** NO (do after scaffold)

## Scaffold Command
```powershell
# Run from project directory (try in-place init):
npx devvit@latest new . --template=web-view

# If that fails, run from parent:
# cd "e:\Web Development\Hackaton Projects"
# npx devvit@latest new scamspot --template=web-view
# Then copy all files into the project directory
```

---

## File Ledger

| File | Status | Owner | Notes |
|---|---|---|---|
| `AI_CONTEXT.md` | ✅ Created | — | Master context, session rules |
| `PROJECT_ROADMAP.md` | ✅ Created | — | Phase plan with gate conditions |
| `SYSTEM_LEDGER.md` | ✅ Created | — | This file |
| `CLAUDE.md` | ✅ Created | — | Agent governance rules |
| `devvit.yaml` | ⏳ Phase 1 | Ammar | App metadata |
| `package.json` | ⏳ Phase 1 | Ammar | Scaffold + script additions |
| `tsconfig.json` | ⏳ Phase 1 | Ammar | Scaffold output |
| `vite.config.ts` | ⏳ Phase 1 | Ammar | Scaffold output |
| `src/shared/types.ts` | ⏳ Phase 1 | Ammar | Shared contract (Fizza + Amna depend on this) |
| `src/shared/constants.ts` | ⏳ Phase 1 | Ammar | REDIS_KEYS, game config |
| `src/server/lib/http.ts` | ✅ Done | Ammar | HTTP utils (renamed from schemas.ts) |
| `src/server/index.ts` | ✅ Done | Ammar | HTTP route registrations (renamed from router.ts) |
| `src/server/routes/init.ts` | ✅ Done | Ammar | moved from handlers/ |
| `src/server/routes/answer.ts` | ✅ Done | Ammar | moved from handlers/ |
| `src/server/routes/result.ts` | ✅ Done | Ammar | moved from handlers/ |
| `src/server/routes/share.ts` | ✅ Done | Ammar | moved from handlers/ |
| `src/server/routes/leaderboard.ts` | ✅ Done | Ammar | moved from handlers/ |
| `src/server/routes/internal/dailyPost.ts` | ✅ Done | Ammar | moved from handlers/ |
| `src/server/puzzle/seed.ts` | ✅ Done | Ammar | mulberry32 PRNG |
| `src/server/puzzle/select.ts` | ✅ Done | Ammar | getPuzzleForDate() + toPublic() |
| `src/server/game/scoring.ts` | ✅ Done | Ammar | buildGrid() + calcScore() + lbScore() |
| `src/server/game/streak.ts` | ✅ Done | Ammar | computeStreak() |
| `src/server/data/keys.ts` | ✅ Done | Ammar | REDIS_KEYS (moved from shared/constants) |
| `src/client/api/client.ts` | ✅ Done | Ammar | Typed fetch wrapper + VITE_MOCK mode |
| `src/client/api/mock.ts` | ✅ Done | Ammar | 5 mock PublicMessages (moved from mocks/) |
| `src/client/styles/theme.css` | ✅ Done | Amna | CSS design tokens |
| `README.md` | ✅ Done | — | OWNERS table + dev setup |
| `.gitignore` | ✅ Done | — | Standard ignores |
| `src/client/ErrorBoundary.tsx` | ⏳ Phase 8 | Ammar | React error boundary |
| `src/client/App.tsx` | ⏳ Phase 1 (scaffold) | Scaffold | Base app shell |
| `src/client/components/game/` | ⏳ Phase 5 (Fizza) | Fizza | MessageCard, SegmentTile, etc. |
| `src/client/components/screens/` | ⏳ Phase 6 (Amna) | Amna | StartScreen, LessonPopup, ResultCard |
| `src/main.tsx` | ⏳ Phase 1 | Ammar | Devvit entry point |
| `content/messages.json` | ⏳ Phase 2 | Ammar + Ali | 30 (Ammar) + 40 (Ali) messages |
| `scripts/validate-content.ts` | ⏳ Phase 2 | Ammar | Content validation script |
| `tests/puzzle.test.ts` | ⏳ Phase 3 | Ammar | vitest: seed + select tests |
| `tests/scoring.test.ts` | ⏳ Phase 4 | Ammar | vitest: scoring + streak tests |

---

## Decisions Log

| Decision | Rationale |
|---|---|
| mulberry32 PRNG for puzzle selection | Deterministic, tiny (no dependency), same seed = same puzzle worldwide |
| Score = 0–5 (not 0–750) | Simpler for display; flagsFound is a separate "bonus" counter |
| Stats keys as strings (`stats:{date}:{id}:total`) | Devvit Redis may lack `hIncrBy`; `incrBy` on string keys is atomic |
| Comments post as app account | Reddit API does not allow posting as the user without OAuth flow |
| `VITE_MOCK=1` flag for local dev | Fizza/Amna can build UI without needing Devvit runtime |
| Puzzle date = post's stored date | Old posts show their own puzzle (practice mode), not today's |
| Practice mode = no streak/leaderboard | Only today's post counts for competition; old posts are for learning |

---

## Known Blockers
*(none yet — Phase 1 starting)*

---

## Open API Risks
See `AI_CONTEXT.md` → Known API Risks table.
Highest priority: **RISK-02** (client fetch URL resolution) — verify in first `devvit playtest` session.

---

## Next Actions
1. ✅ Phase 1 gate passed: `npm run typecheck` exits 0, 47/47 tests pass, content valid
2. Folder reorganisation complete: routes/ game/ data/ lib/ layers in place
3. **Phase 2** already complete (30 messages validated)
4. **Next phase: Phase 3** — verify `/api/init` returns 5 messages in `devvit playtest`
5. Run `VITE_MOCK=1 npm run dev:web` to confirm client renders (Fizza/Amna can start UI work)
6. Fizza: implement `src/client/hooks/useGame.ts` + `src/client/components/game/`
7. Amna: implement `src/client/components/screens/` using `src/client/styles/theme.css`
