# Rules for anyone (human or AI) working in this repo

- **Strict tests (Taylor 4.6).** Run `npm test` before every commit, and keep it green. A rule change needs a test that pins it. Never delete or loosen a test to get green: fix the code, or ask Taylor if the rule itself should change.
- **Rules are separate from drawing.** `engine/` must not touch the DOM, canvas, time-of-day or `Math.random`. Use `World.rand` (seeded). Same seed means same battle.
- **One tuning table.** Every balance number lives in `engine/data.js` (`TUNING`, `PARTS`, `WEAPONS`, `SLIDERS`). Don't hard-code balance anywhere else.
- **Units:** 1 block = 10 m, time in seconds, sim at `TUNING.tickRate` (30 Hz). Ship nose is +x; grid y goes down.
- **Phone first.** Landscape and touch must work. Test at 844×390 as well as desktop.
- **No build step, no dependencies** for the game itself. Plain ES modules.
- **Browser storage can fail** (private mode). Use `app/store.js`, which falls back to memory.
- Keep `HANDOFF.md` current: newest entry on top. Note what changed, what's rough, and what's next.
