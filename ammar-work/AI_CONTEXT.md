# AI_CONTEXT.md — ScamSpot Master Context

## PROJECT IDENTITY
- **Name**: ScamSpot
- **Platform**: Reddit (Devvit Web App — Interactive Posts)
- **Purpose**: Daily scam-awareness game — 5 messages per day, identify scam/safe, tap red-flag segment
- **Hackathon**: Reddit "Game of the Day" on Devpost
- **Deadline**: December 8, 2026 (8:00 PM PKT internal deadline)
- **Devvit version**: 0.15.6

## ARCHITECTURE: DEVVIT DUAL-LAYER

```
Reddit Post
└── Devvit Custom Post (Devvit JSX, runs in Devvit runtime)
    └── <webview url="index.html" grow /> (sandboxed iframe)
        └── React 18 / Vite app
            └── fetch('/api/*') → Devvit HTTP handlers (server-side)
                └── context.redis / context.reddit / context.scheduler
```

**CRITICAL:** The `<webview>` JSX is Devvit's own JSX (NOT React). The React app runs INSIDE the
webview iframe. They are separate runtimes. All communication is via `/api/*` HTTP endpoints only.

## TECH STACK
| Layer | Tech | Rationale |
|---|---|---|
| Devvit server | TypeScript, `@devvit/public-api` 0.15.6 | Required for Reddit platform |
| Client | React 18, TypeScript strict, Vite 5 | Standard web stack inside webview |
| Storage | Devvit Redis only | No external DB allowed; Redis is free in Devvit |
| Validation | zod (server + client) | Runtime type safety at API boundaries |
| Tests | vitest | Fast, ESM-native, works with TypeScript |
| Randomness | mulberry32 PRNG (seeded) | Deterministic: same seed → same puzzle every time |
| Package manager | npm | Template default |

## TEAM FILE OWNERSHIP (binding — never violate)
| Owner | Files |
|---|---|
| **Ammar (engine/data lead)** | `src/main.tsx`, `src/server/**`, `src/shared/**`, `content/**`, `scripts/**`, `tests/**` |
| **Fizza** | `src/client/components/game/**` (message cards, swipe, red-flag taps) |
| **Amna** | `src/client/components/screens/**` (start screen, lesson popup, result card) |
| **Ali** | `content/messages.json` (40 messages), `README.md`, Devpost copy |

Integration glue allowed in `src/client/api/**` and `src/client/App.tsx` — document any changes.

## DESIGN TOKENS
```css
/* Reddit dark theme — use CSS vars only, no inline hex values */
--color-scam:        #FF4500;  /* Reddit orange = danger / scam */
--color-safe:        #46D160;  /* Green = verified safe */
--color-warning:     #FFB000;  /* Yellow = caution */
--color-bg:          #1A1A1B;  /* Reddit dark background */
--color-surface:     #272729;  /* Card/panel surface */
--color-surface-alt: #343536;  /* Hover state, slight elevation */
--color-text:        #D7DADC;  /* Primary text */
--color-text-muted:  #818384;  /* Secondary/metadata text */
--color-accent:      #FF4500;  /* Reddit brand accent */
--color-correct:     #46D160;  /* Correct answer feedback */
--color-incorrect:   #EA0027;  /* Wrong answer feedback */
--color-flag:        #FF4500;  /* Red-flag segment highlight */
--radius-sm:         6px;
--radius-md:         12px;
--radius-lg:         20px;
--font-body:         'IBM Plex Sans', system-ui, sans-serif;
--font-mono:         'IBM Plex Mono', monospace;
```

## STRICT RULES

### ALWAYS:
- Use `.js` extension on all imports (ESM strict mode): `import { foo } from './foo.js'`
- Use `unknown` + zod parse at every trust boundary — never `any`
- Use `REDIS_KEYS` builder functions from `src/shared/constants.ts` — never raw string Redis keys
- Prefix share comments with `u/{username} scored…` (comments post as app account, not user)
- Use `VITE_MOCK=1` flag for local dev without Devvit runtime
- Run `npm run typecheck` before marking any task complete
- Mark uncertain Devvit APIs with `// RISK: verify` comment before using them

### NEVER:
- Edit another team member's owned files without explicit permission
- Add npm dependencies without checking if existing packages cover it
- Expose `isScam`, `flagSids`, or `lesson` to the client before the player answers
- Use inline hex values in component files (use CSS vars)
- Write fabricated lesson text — lessons must be real, accurate, educational
- Invent Devvit API method names — grep type definitions first

## KNOWN API RISKS (verify after scaffolding)
| ID | Risk | Verify by |
|---|---|---|
| RISK-01 | `setUserFlair` exact method name | `grep -r "setUserFlair\|setFlair\|updateUserFlair" node_modules/@devvit/public-api/dist/` |
| RISK-02 | Client fetch URL (highest blocker) | Browser network tab during `devvit playtest` |
| RISK-03 | Comment `.permalink` field name | `console.log(comment)` in devvit logs |
| RISK-04 | User `.snoovatarUrl` field name | `console.log(user)` in devvit logs |
| RISK-ZCARD | `zCard`/`zRank` in Devvit Redis | Check type definitions after scaffold |
| RISK-SCHEDULER | Duplicate job on reinstall | Test app reinstall twice |

## SESSION BOOT SEQUENCE
Every AI session on this project MUST:
1. Read `SYSTEM_LEDGER.md` → identify current phase and open tasks
2. Read `PROJECT_ROADMAP.md` → confirm active phase
3. Read the specific files you will modify (not the whole codebase)
4. Run `npm run typecheck` before marking any task done
5. Update `SYSTEM_LEDGER.md` after completing work

## SESSION CLOSE-OUT PROCEDURE
Before ending any session:
1. Run `npm run typecheck` — confirm zero errors
2. If any server code changed: run `devvit playtest` on test subreddit
3. Commit with phase-tagged message: `git commit -m "Phase N: description"`
4. Update "Active phase" line in `CLAUDE.md`
5. Update file statuses in `SYSTEM_LEDGER.md`

## AUTHENTICITY RULES
- Design tokens above are canonical — no ad-hoc hex values anywhere
- All 40+ messages must accurately reflect real-world scam tactics
- Lessons must be factually accurate and actionable (not AI filler)
- Do not claim the app supports a feature it doesn't implement
- Do not stub out Reddit API calls in production code
