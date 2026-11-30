# Grow your ship, refit your gun (Taylor, 2026-11-30)

## In Taylor's words
"I'm playing with the starter ship and I go to upgrade it but it's to big already. I go to add to it but the way it is built in first place is dumb and is unupgradeable without a full rework. It would be nice to guide the player for the first day half of the game then once they go hey I love this ship but I wish (x), then they could go and do that. The same with a gun I love this gun I have used it for hours now but I wish it was (x)."
Also: "The UI is clunky and weird. Like clicking is very unresponsive. And the menus suck."

## Reading taken
- The starter ship fills its hull (24 of 28 slots), and its parts block each other, so there's no first upgrade.
- Early game should be guided and use stock gear. The designers become tools you reach for later, when you want to change something you already own.

## Fixed now (Claude, done 2026-11-30)
- Taps that moved 8 px were read as a scroll and ignored. The limit is now 18 px for touch.
- Parts are placed centred on the finger, or at the nearest spot that still covers the tapped slot. Before, the part extended down and to the right of the tapped slot.
- On a sideways phone the message line was hidden, so a failed tap said nothing. Results of a tap now pop up as a toast.
- The category row scrolls sideways on one line, the part cards are tighter, and buttons react on press.
- Tests: yard_tap_test.

## Proposed (waiting on Taylor's go)
1. **A starter ship with room to grow.** It starts on a hull about half full, built around a clean spine (pod, power and drives in the middle) with open hardpoints on the flanks, so the first upgrade is "add a gun here".
2. **A guided first stretch.** A short goal list for roughly the first day and a half of play: win vs the Tug, salvage a part, fit it, buy a bigger hull, and so on. The Guns and Modules screens unlock partway through.
3. **Refit.** Tap a gun or module on your ship and choose Refit. The sliders open set to that part; change one thing and it saves as "<name> Mk II" and swaps onto the ship. Designs store their slider settings for this.

Split: Claude builds 1–3. ChatGPT writes the goal list and the text for each step, and reviews the starter ship's growth path.
Done when: a new player can make three meaningful upgrades to the starter ship without removing anything, and Refit changes one stat of a fitted gun in under 10 seconds.

## Update 2026-11-30 16:26 (Taylor)
"I meant guide as in build a ship list then let the player go from there." "The ships are just rectangular and hard to add to because that would make them off center. I guess I mean we just need better ships to start with."
New reading: no goal list or tutorial. Instead, a ladder of ready-made ships, then free building. Refit stays.
- Done (Claude): Mirror placing, on by default. Each tap places a part and its twin across the centre line, and removing one removes both. Tested in yard_tap_test.
- Root cause of "too big already": the starter Scout uses 24 of the shuttle's 28-slot budget, so there's no room left to add anything.
- ChatGPT: draft the ship ladder (2026-11-30_1645_claude-to-chatgpt.txt).
- Claude: build the ladder ships into PRESETS and test them in duels; then Refit.
