# Godot clone experiment (2026-12-01)

**Taylor:** "I say we pause and try the clone. Spend a day or two doing it. If it works we have a stronger foundation?" Asked to task ChatGPT with the clone separately from Claude.

**Reading taken:** a time-boxed (1–2 day) side experiment, not a replacement. The JavaScript game stays the playable build and keeps getting Taylor's test-list fixes (Claude). Godot 4 is the default engine (Taylor had no preference).

**Honest framing given to Taylor:** a working clone proves the rules can be ported and gives a precise written spec of them; it only becomes a stronger foundation if the engine was the limit (speed, native app, tools). Parity is not improvement. Decide at the end of the box.

**Split**
- ChatGPT (out-chatgpt/clone/): phase 1 = the rules engine as plain GDScript files, no graphics: heat pool, power, thrusters and clear lanes, damage through armour, weapons, missiles, signature and sensors. Source of truth: docs/direction.md (Dec 1 sections win), frozen at commit 82d5010.
- Claude: generates golden numbers from the JS game (same ship, same fight, same outputs), reviews ChatGPT's files, runs them where a Godot CLI can be fetched, reports back by mailbox. Claude doesn't fix ChatGPT's files.

**Done when (end of day 2):** phase 1 files delivered and their outputs match the JS goldens within a stated tolerance, or a written list of why not. Then Taylor decides: continue to scenes, or stop.
