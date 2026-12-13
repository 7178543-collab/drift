# DRIFT V1: first ten minutes review

Proposal only. Reviewed V1 main at 14b1e884: src/tutorial.js, src/launcher.js, docs/README-testers.txt and devlog.html. No game or release changes.
Evidence: [Reported] is a documented prior playtest; [Inferred] is a possible problem from reading the code, not one I reproduced. All copy and triggers below are proposals.

1. Pirate fight stalls while the player sits still. [Reported, open]
   LOCK is not a firing solution. The dev log reports no line, low charge after mining, and a Raider that can drift away without ending the step.
   Option A (copy only, show as soon as locked): “Turn your nose toward the Raider and close in. When the aim circle clears, fire. LOCK doesn’t turn your ship.” Add “Press 1” on PC or “Tap Fire G1” on touch.
   Option B (recommended; needs a game change): after 4 continuous seconds of locked, blocked fire, show “No line. Turn your nose toward the Raider, then fire.” If out of range, show “Raider too far away. Fly closer, then lock on.” If the game reports low charge, show “Low charge. Let go of Fire, give it a moment, then try again.” Only show the message for the actual blocker; bring the card back once per fight so touch players can see it. Keep Skip this step.

2. At the rock, the mining step can look idle. [Inferred]
   The fly step advances before the tighter mining limits are met. The next card gives numbers but doesn’t say that mining starts by itself.
   Card: “Fly a little closer to the marked rock, then let go of the controls. The green lasers mine automatically when you’re close and slow. Stay there until the ore counter fills.”

3. Salvage can look like it needs a fire button or a target selection. [Inferred]
   The task checks for a part in the hold, not merely proximity to the marked wreck.
   Card: “Fly up to the marked wreck and let go of the controls. Your salvager grabs it automatically. Stay close until one part shows up in your hold.”

4. Refit can look finished before it actually meets the condition. [Inferred]
   One replacement does not pass. On small screens, the card’s ring can point at Place while you still need to remove the second part.
   Needs a game change: highlight only eligible parts and the next action for the chosen refit. Show “Remove both green mining lasers (0/2). Then open Weapons and place two Light Guns in the empty spaces (0/2).” For the missile option use “Remove both marked cargo holds (0/2). Then open Weapons and place two Missile Racks in the empty spaces (0/2).” Count removal and placement separately; preserve both choices.

5. Return and banking aren’t a clear handoff. [Inferred]
   “Take it home” doesn’t tell the player whether unloading needs a button or what happens to the two kinds of loot.
   Card: “Follow the green arrow back to Taylor’s Rest. Docking sells the ore and stores your parts automatically. If you’d rather let the ship fly home, tap Autopilot.” On the result: “Ore sold. Parts stored. Continue to Shipyard to refit.”

6. First movement may be mistaken for pointing or holding an aim control. [Inferred]
   The stick is ringed on touch, but PC has no control highlight; neither card tells you what auto-brake does until the next step.
   Touch: “Drag the bottom-left stick toward FLY HERE. Let go before the rock and your ship will slow down.”
   PC: “Use W A S D or the arrow keys to fly toward FLY HERE. Release the keys before the rock to slow down.”

7. Start screen gives a first-timer two plausible solo entries. [Inferred]
   The highlighted tutorial tile opens a second panel; Solo bypasses it.
   Tile: “Start here: the tutorial” / “Learn to fly in the starter ship. No account needed. About 10 minutes.”
   Solo subtitle: “Skip the tutorial and open the shipyard. Progress stays in this browser.”

8. After refitting with missiles, the fight card still highlights Fire G1. [Inferred]
   The copy tells the player a different group; following the ring can fire only the old guns.
   Needs a game change: after lock, highlight the actual missile group on the missile fit; leave G1 on the gun fit. Card: “Locked on. Fire G{group} to try your new missiles.” On the gun fit: “Locked on. Fire G1 to try your new guns. Turn toward the Raider if you see No line.”

First check after implementing: on fresh desktop-keyboard and phone-landscape profiles, stay still in the first fight, then follow just the hint. Verify movement clears a real No line result and the tutorial advances through a salvaged part, banking, and each refit choice. Check that the hint doesn’t appear during normal successful fire.
