# CLAUDE.md — Agent Rules for ScamSpot

This file governs all AI-assisted work on this project.
**Read it in full before writing a single line of code.**

---

## SESSION PROTOCOL (run every session, no exceptions)

1. `Read SYSTEM_LEDGER.md` → current phase, file states, blockers, next actions
2. `Read PROJECT_ROADMAP.md` → confirm active phase and its gate conditions
3. `Read AI_CONTEXT.md` → architecture, design tokens, strict rules
4. Read the specific files you will modify (not the whole codebase)
5. After work: update `SYSTEM_LEDGER.md` (phase, file statuses, decisions, next actions)

---

## MANDATORY PLANNING GOVERNANCE

Before writing any code:
1. State which phase you are working in
2. List the files you will touch
3. Confirm those files are in your ownership scope (see AI_CONTEXT.md)
4. If in doubt: stop and ask, do not assume

**Phases are sequential gates.** Do not start Phase N+1 before Phase N's gate condition passes.
When asked to do something outside the current phase, acknowledge it and ask for explicit confirmation.

---

## ACTIVE PHASE TRACKER

**Active phase:** Phase 1 — Scaffold + Shared Contract
*(Update this line when a phase completes. Format: `Phase N — Name`)*

---

## SCOPE CONTROL

- File ownership in `AI_CONTEXT.md` is **binding**. Never edit another owner's files.
- Exception for `src/shared/types.ts` / `src/shared/constants.ts`: Ammar owns, but Fizza/Amna
  may request additions — log the request in `SYSTEM_LEDGER.md` Known Blockers.
- `src/client/api/**` and `src/client/App.tsx`: shared integration glue, document any changes.
- No new npm dependencies without: (1) checking `package.json`, (2) confirming stdlib/existing dep
  doesn't cover it, (3) noting it in SYSTEM_LEDGER.md Decisions Log.

---

## CODE RULES

```
✓ All imports: .js extension  →  import { foo } from './foo.js'
✓ No any. Use unknown + zod parse at API boundaries
✓ Redis keys: only from REDIS_KEYS in src/shared/constants.ts
✓ Run npm run typecheck before marking any task complete
✓ Run npm test if the changed code has tests
✗ Never expose isScam/flagSids/lesson before player answers
✗ Never inline hex values — use CSS vars from AI_CONTEXT.md design tokens
```

---

## DEVVIT-SPECIFIC RULES

- `context.reddit.submitComment()` posts as the **app account**, not the user.
  Prefix share comments: `u/{username} scored: ScamSpot #{N} — {score}/5 🛡️ ...`
- Never call a Devvit API without first checking it exists in the installed version.
  If unsure: add `// RISK: verify` comment and grep node_modules before calling.
- `setUserFlair` exact method name must be verified (see RISK-01 in AI_CONTEXT.md).
- Client fetch URL must be verified in `devvit playtest` before shipping (see RISK-02).

---

## AUTHENTICITY

- Design tokens: use CSS vars from `AI_CONTEXT.md`. No inline hex in components.
- Lessons must be factually accurate. Flag AI-generated filler with `// REVIEW: lesson accuracy`
- Do not invent game content — only Ammar and Ali write messages.
- Do not claim the app supports a feature it does not implement.

---

## COMMUNICATION FORMAT

After completing work, report:
1. **Summary** (3–5 lines): what was done, what was skipped
2. **Files created/changed** (path + one-line purpose); mark client files touched
3. **Commands to run** to verify the work
4. **Acceptance checklist** ✅ / ❌
5. **Risks and assumptions** (anything that differed from the plan)
6. **Suggested git commit message**

---

## WHAT "DONE" MEANS PER PHASE

| Phase | Done when |
|---|---|
| 1 | `npm run typecheck` exits 0, `VITE_MOCK=1 npm run dev:web` starts |
| 2 | `npm run validate:content` exits 0, 30 messages shown |
| 3 | `npm test` passes, `/api/init` returns 5 messages in `devvit playtest` |
| 4 | Full playthrough in playtest, replay blocked, streak correct |
| 5 | Two test accounts show correct leaderboard ordering |
| 6 | Install creates post #1, menu item idempotent |
| 7 | Share creates one comment, flair visible on test account |
| 8 | `npm run build` clean, all 9 integration checklist items pass |
| 9 | Devpost submitted before Dec 8, 8:00 PM PKT |

---

## KNOWN API RISKS — verify before using

```
RISK-01  setUserFlair method name
         Verify: grep -r "setUserFlair|setFlair|updateUserFlair" node_modules/@devvit/public-api/dist/
         Location: src/server/handlers/answer.ts (maybeSetStreakFlair)

RISK-02  Client webview fetch URL resolution (HIGHEST PRIORITY)
         Verify: browser network tab during devvit playtest — check XHR origin
         Fix if needed: postMessage the apiBase from main.tsx → client
         Location: src/client/api/client.ts

RISK-03  Comment object permalink/url field
         Verify: console.log(comment) in devvit logs during share test
         Location: src/server/handlers/share.ts

RISK-04  User snoovatarUrl field name
         Candidates: user.snoovatarUrl | user.iconImg | user.snoovatar?.img
         Verify: console.log(user) in devvit logs during init test
         Location: src/server/handlers/init.ts

RISK-ZCARD  zCard / zRank availability
         Fallback: zRange(key, 0, -1).length for count; findIndex for rank
         Location: leaderboard.ts, answer.ts
```
