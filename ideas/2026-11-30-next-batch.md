# Next batch (2026-11-30)

Taylor: "Go for all" (shell balance, recoil, designed drives and reactors, salvage zoom).

Reading taken: all four, in this order.

1. Shell balance. ChatGPT: review the finding that light slugs are nearly free, then propose the smallest law fix (Drive 07:15). Claude rebuilds the starter guns if the laws change.
2. Recoil. Claude builds it in the duel as plain momentum: each round pushes the firing ship back by slug kg × muzzle m/s ÷ ship mass, along the gun's line.
   - It's honest physics with no new constant to tune, so it's small for big ships. Thumper on a 146 t hull: about 0.4 m/s per shot.
   - ChatGPT: change law 12 from "Recoil: none" to round momentum in 3.4.
3. Designed drives and reactors (build order step 4).
   - ChatGPT first: component laws for propulsion and power, written like the gun laws. Cells, thrust, fuel, heat, mass and footprint.
   - The current drive, thruster, generator, nuclear reactor, solar panel and battery must compile to their current numbers, the way the stock guns did.
   - Then Claude builds the designer and the shipyard and duel wiring.
4. Salvage zoom. Claude zooms the camera onto the wreck when salvage starts, so you can tap parts.

Done when: each item is tested, pushed and live. Laws 3.4 is merged and checked by laws_check.py and laws_parity.
