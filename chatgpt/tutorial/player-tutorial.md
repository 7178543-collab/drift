# DRIFT | First flight qualification
Version 0.1 · 2026-12-01 · proposed tutorial, not installed in the game

Target: current JavaScript prototype, not Godot clone. The player learns to fly, build and fight using existing stock equipment. No module or weapon design lessons yet. No changes to balance, quests, controls, code, saves or rewards are implied. Narrative lines, qualification gates and instructional sequence below are proposed; current mechanics are distinguished from the teaching plan.

## Delivery and relationship to the existing quest

Use an optional guidance overlay or standalone tutorial track alongside **A Way Out**, not a replacement for its server-tracked steps. Robert Taylor provides short prompts; an expandable help panel gives detailed instructions. Offer replay/skip, with no invented reward or required combat gate for progression. For the live first quest: Sparrow S → approach tender → recover battery and tank → bank at workshop for 7 scrap → build warpS → fit it → reach Nearfield Iron. Use the quiet tender approach for early flight drills. Use a disposable offline sandbox ship/duel or a designated safe test encounter for weapons and building practice; do not overwrite a career ship. The original quest remains authoritative.

## Lesson 1 — Learn your ship
**Robert (proposed):** “The nose tells you where you're pointing. The speed tells you where you're actually going. Learn the difference before you leave my yard.”

**Player prompt:** Start in open space. On PC, W/Up moves forward; A/D or Left/Right turns; S/Down brakes, then reverses; Q/E slides sideways. Shift boosts. On phone, use a thumb anywhere on the left 40% of the flight view. Default Screen stick points toward the direction you want to travel; Car stick uses up for thrust, down for brake/reverse and left/right for turning. Flight opens stick mode, Grip, Auto-brake and Speed limit settings. Right-drag to pan on PC; right-side pan on phone; camera follows again after about four seconds. Scroll to zoom on PC. Read speed and heading before giving another command.

**Exercise:** Set Speed limit to 25 m/s, Auto-brake Off in clear space. Thrust briefly, release, and observe continued travel. Turn without adding forward thrust; observe that heading and travel direction need not match. Apply brake, release as speed approaches zero. Try a short sideways slide on PC (or try a separate travel direction with Screen stick on phone). Restore your preferred settings.

**Proposed completion:** Detect actual forward motion, a heading change, and a reduction in speed; on PC/car stick optionally detect sideways motion. No requirement for a specific key or fixed ship acceleration. If not moving, check pilot mode, fuel, power, live drives, thrust lanes and whether the flight is paused. If phone input pans instead, use the left side and check browser/landscape.

## Lesson 2 — Speed limits, boost and automatic braking
**Robert (proposed):** “Max is a setting, not an instruction. Getting there fast doesn't help if you sail straight past it.”

**Current controls:** Flight → Speed limit: 10, 25, 50, 100, 150 m/s or Max (no selected limiter). The limiter stops additional forward thrust around the selected speed and calls on available thrusters to bleed excess speed. It is not an instant clamp. Boost ignores the selected limiter and drains battery; release Shift or Boost to stop boosting. The prototype still has flight-model speed behavior; Max does not promise infinite speed. Auto-brake: Off to 100% in 5% steps; it opposes drift when no thrust/strafe/stick direction is commanded. Grip reduces sideways slide; it is not a full stop button. All are limited by the ship's actual thrust and power/fuel situation.

**Exercise:** In open space, set 25 m/s and 100% Auto-brake. Accelerate, release all movement input, watch speed decrease. Repeat with Auto-brake Off, manually brake. Raise the limit to 50 m/s, repeat the stopping run from the same starting position, and compare distances. Briefly boost only if battery and space are available; release and brake early. Set 10 m/s or 25 m/s for approach. Never do this beside an active enemy.

**What speed costs:** More distance before you can stop, more time to regain a useful firing heading, less time in range, harder salvage/banking, and less battery after boost. Hulls pass through one another in the current build: don't teach impact damage or pretend the limiter guarantees safety.

**Proposed completion:** Observe a lower limiter reducing/containing speed, a release-induced speed reduction with auto-brake, and one manual stop. No mandatory boost if resources low. Record measured speed rather than assuming the selected cap was reached.

## Lesson 3 — Maximum braking / flip and burn
**Robert (proposed):** “If your brakes are weak, use the biggest engines you've got. Point them against your drift. Then burn. And stop burning when you've stopped.”

1. Release boost and forward input. Identify the actual direction of motion from the grid/relative movement, not simply the nose. Keep room to turn.
2. If moving forward, S/Down or Car stick down requests braking; release near zero to avoid reversing. On Screen stick push against actual motion; it turns toward the command and can apply braking during the turn. Auto-brake at 100% can help when inputs are neutral, but it cannot create missing thrust.
3. If deceleration is poor and main drives are stronger: rotate the nose opposite actual travel, then apply forward thrust (W or stick toward that heading). Do not hold forward while still pointed the wrong way. Watch speed; taper/release at near-zero so you don't accelerate away in reverse. Allow Grip and available side thrust to reduce sideways drift. Turning takes time, so flip-and-burn is not always faster than strong dedicated brakes at low speed.
4. In the yard, inspect Brake/reverse, slide and turn capability. A drive rotated to push backward, with open exhaust, can provide braking; forward-facing exhaust means force points back. Clear the lane, provide power/fuel, and avoid unnecessary mass. Test before relying on it. A damaged thruster or blocked nozzle can make a previously safe approach unsafe.

**Teaching aid:** At constant deceleration a, ideal stopping distance = v²/(2a); doubling speed quadruples stopping distance. Example only (not DRIFT stats): at 5 m/s², 25 m/s needs 62.5 m and 5 s; 50 m/s needs 250 m and 10 s. Actual game depends on directional thrust, mass, rotation, assist and damage.

**Exercise:** Compare ordinary braking against a main-drive counterburn from similar initial speeds in a clear test area; record peak speed, time and distance to a near stop (e.g. < 1 m/s if achievable). Return to 10 m/s limiter for slow approach. For A Way Out, the tender approach quest uses approximately 100 m and under 4 m/s; use the quest prompt as the authority.

**Proposed completion:** One successful low-speed stop and one observed counterburn that decreases speed without reversing unintentionally. Allow skip of flip exercise if the current ship cannot turn; offer a stock practice ship. No new game physics.

## Lesson 4 — Basic shipyard fitting
**Robert (proposed):** “Before you bolt another gun on, make sure the thing can turn, stop and keep its lights on.”

**Player prompt:** Use Examples to inspect a stock ship such as Sparrow S. Export/copy its design code before editing. Practice in Sandbox or on a separate test design. Career uses inventory/scrap and bay limits; the starter Taylor's Rest bay is 10×6. Do not buy, delete or overwrite the career design for the exercise.

- Place: choose an existing stock part (Hull is the first parts chip) and tap an eligible grid location. Hull shape and all occupied parts matter. Select: tap parts or box-drag; Shift-click adds on PC. Move: drag a part or selection to a valid spot. Rotate: select then Rotate (R on PC). Remove: deletes from the design; Undo/Ctrl+Z reverses the last edit. Mirror places/removes paired parts, so switch it off when practicing a single change. Fit zoom if you lose the grid.
- Current pod: one 3×2 crew pod (pilot, gunner, engineer), four editable module cells. Select a cell in the pod and choose an existing module in Ship details if needed; no custom design. Legacy cockpit compatibility isn't the beginner path. Keep the stock pod intact for the first lesson.
- Keep parts connected to the ship; avoid overlap. Check main-drive acceleration, Brake/reverse, port/starboard slide and turning. Inspect exhaust direction and leave it clear; current code's clearance implementation may differ from the full-lane design target. Keep weapons exposed with firing lanes. Check mass, power generation, batteries, fuel, and any validation warnings/errors before launch. More guns and armour add mass; propulsion and braking must keep up. A weapon fit does not mean adequate power for the volley.

**Exercise:** In a disposable example, select one existing manoeuvring thruster, rotate it, compare yard thrust stats/warnings; move it to an unblocked location and compare again. Undo or restore stock before trying a simple additional hull block or battery. Do not create new modules, gun blueprints or redesign the pod. Launch a stock valid ship and repeat a low-speed stop. If career stock forbids placement, continue in the sandbox instead of spending inventory.

**Proposed completion:** Player places/selects/moves/rotates a stock part, identifies a validation warning and restores/launches a valid design. No forced change to owned inventory. If the yard has an error, show the actual error and focus the corresponding part or stat; don't silently fix the ship.

## Lesson 5 — Combat: groups, locks, range and manual fire
**Robert (proposed):** “Three firing groups. Use them to keep your guns organized, not to empty your battery in one impressive mistake.”

**Setup:** Use a disposable stock armed ship in an offline duel, not the first quest tender. Choose a ship with working propulsion, power, at least one stock grouped weapon and sufficient battery. In Shipyard Select, choose light/heavy guns or missiles and assign G1, G2 or G3 using the selection group controls. A group is a volley of eligible ready guns, not a weapon type. Suggested setup: G1 light guns, G2 heavy guns, G3 missiles only if fitted. Rail and bomb use separate triggers in the current code. No custom weapon design.

**Locked fire:** Approach within your ship's lock range (read current HUD/ship details; do not teach the proposed ⅓ ratio as an implemented fixed rule). On PC press T or Tab; on phone tap Lock or enemy. Wait for 100%/locked. Tap G1/G2/G3 or press 1/2/3 to request a volley; the current manual-pilot path fires a locked group on press, rather than promising automatic continuous fire. Watch the group refill (reload), battery and actual damage. Lock can drop outside sensor/lock range, and having a lock does not make a gun in range or guarantee a hit. Keep target within weapon range and firing arc; turn the hull if needed. The combat log can show Reloading, Out of range, No arc or No power.

**Manual fire:** Release the lock (T/Tab or Lock). PC: move cursor to aim, hold 1/2/3 to see the aim direction and release to fire. Phone: hold G1/G2/G3, drag the aim indicator onto the desired location/direction, release. Unlocked phone tap by itself is not a shot. Lead moving targets: aim ahead of where they are going, not at their current centre. Mixed weapon groups may have different ranges/flight times. A queued manual shot can release after reload; watch the status. Missile-only PC group fires when pressed and follows the mouse while held, a special case in this build. Manual shots beyond effective range may fall short. Space/Rail fires a fitted spinal rail down the nose; bomb uses a spot-click (B at the cursor on PC); optional awareness only.

**Exercise:** Start with the limiter at 25 or 50 m/s. Lock and fire one group at a valid target in range. Wait for reload, unlock, manually aim a volley and observe its trajectory. Compare stationary/slow and moving aim; do not require a hit on the first manual attempt. Withdraw and slow safely if batteries, hull or control are failing. In online prototype, co-op pirates exist; PvP is not implemented. Use an offline duel for reproducibility and avoid unintended live losses.

**Proposed completion:** Assign a group; acquire a full lock; successfully discharge one locked volley and one unlocked aimed volley; identify a range/reload/power/arc reason for a withheld shot. Victory is not required. Detect actual weapon discharge rather than key press. If no usable weapon is fitted, offer a valid stock practice ship.

## Integration checklist (proposal for Claude, no implementation)
- Deliver one card at a time with action, reason, observation and recovery hint; use touch or keyboard text based on actual input mode. Keep tutorial openable again from help; never steal flight inputs.
- Source the control labels, speed options, lock/weapon ranges, directional acceleration and reload values from current game data. No duplicate hard-coded balance data in an eventual integration.
- Suggested event adapters (not existing APIs): flight samples (speed, heading, velocity, movement input), limiter/auto-brake change, successful placement/rotation/move, validation results, group assignment, lock state, actual discharge (group and aimed/locked), failure reason. Derive checkpoints from gameplay outcomes. Make completion idempotent and optional; separate it from A Way Out quest state.
- Validate both mouse/keyboard and landscape touch, weak brakes/no brakes, boost overriding limiter, reversed drift, damaged thrust, blocked exhaust, no stock in career, reload, out-of-range, power starvation, lock loss, manual queued shot and missile exception. Repeat on a disposable profile. No change to existing saves, progression, balance, prices or quest requirements until separately approved.

## Evidence / version notes
Read-only review on 2026-12-01: https://github.com/7178543-collab/drift/blob/main/README.md ; https://github.com/7178543-collab/drift/blob/main/HANDOFF.md ; https://github.com/7178543-collab/drift/blob/main/docs/direction.md ; https://github.com/7178543-collab/drift/blob/main/src/duel.js (blob 51b2527e442e931281fef2dd1b1772ab697e0638); https://github.com/7178543-collab/drift/blob/main/index.html (blob 338b811f0854469899493ac0bc29ce216c3b9607). The current playable implementation wins over older design notes for instructions. No live playtest was run for these docs; exact phone behavior, stock design fit and prompt ordering should be checked with testers. Future heat, sensor, RPG and weapon design rules are outside this tutorial.
