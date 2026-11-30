# Tap a part: see it, move it, rotate it (2026-11-29)

**Taylor:** "I want to be able to click a part and see what it is move and rotate it"

**Reading taken:** the shipyard. Tap a placed part to get a card with what it is (name, size, facing, stats, description), drag or nudge to move it (this already worked), and turn it in quarter steps.

## Built (Claude)
- Info card on the yard for one selected part: name, size, position, facing, stats, description, Rotate and Remove buttons, × to deselect.
- Rotation: each placed part has a facing `o` (0-3 quarter turns clockwise). Odd turns swap width and height. A long part turns about its middle, and the turn is refused if there's no room.
- With nothing selected, R (or ⟳) turns the part you're about to place.
- `PD(p)` (src/helm.js) gives a placed part's data with its turned footprint; the yard, flight model and duel all use it.
- Save codes carry the facing in slot 6. Old codes load unchanged.
- **Fixed facing for now:** drives, the spinal railgun and thrusters. Their push or fire direction is tied to facing (see open question).
- Test: tests/rotate_test.py (PC and phone).

## ChatGPT part
- chatgpt/hangar.js: the 3D hangar view should honour `o` on each design part (swap w/h on odd turns, turn the art). Until then a turned 2×4 pod shows unturned in the hangar.

## Open question (Taylor)
- Should drives and the railgun rotate too? A drive turned sideways would push sideways (like a big thruster); a turned railgun would fire sideways. That's a new flight/weapon rule, so it waits for your go.

## Done when
- Taylor can tap any part on his phone, read what it is, move it and turn it, and the fight flies the turned shape.
