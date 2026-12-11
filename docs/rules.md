# DRIFT: the rules as they stand (2026-12-05, build 1204.1236 and later)

One page of every rule we have agreed. **LIVE** means it is in the game now. **DESIGN** means Taylor decided it but it is not built. **PROPOSED** means ChatGPT proposed it and Taylor has not approved it. Where this disagrees with older notes, this wins. Numbers come from `src/tuning.js`.

## 1. Building ships
- LIVE. Everything is a placed part on a grid. Hull is made of hull blocks (2 t each); parts sit on blocks. No stacking, no moving parts.
- LIVE. Bigger parts are more efficient per cell, smaller are more flexible. Same hit points at any size for a module type. Armour is a placed part that protects by position.
- LIVE. Mass limit comes from the warp drive (small warp moves 250 t). A ship over its warp rating cannot jump.
- LIVE (Dec 3). **The starter is the Wren** (shuttle bay): 2 light guns + a 200-round rack, 2 mining lasers, 2 salvagers, 4 cargo holds (80 m³), fuel generator + tank, the pod with cockpit, battery and small generator, 3 batteries, radiator fins, internal cooler, heat sink, 2 drives, 4 corner thrusters. Every other ship is shelved under **Older ships**. Upgrades are swaps in the yard: miners → guns, the two holds beside them → missile racks.
- LIVE. Yard checks: exactly one pod with the cockpit inside it, blocks connected, parts on blocks, drives need open space behind, solar on the outer edge, guns need a clear line, thrusters need a clear lane, life support for the crew, fuel tanks for generators, power not negative at cruise.
- LIVE. Radiators, internal coolers, solar, drives, thrusters, light guns, batteries, tanks, armour, cargo, generators (both sizes), the pod, the cockpit, salvagers and mining lasers are free parts in career.
- LIVE (Dec 3). **Yard tools:** New ship (empty bay, centred pod and cockpit), Centre, parts turn to fit as you place them plus a Turn button, problems listed first in Checks. Power shows as **Power gain** and **Power use** (the most each can reach); tap either for the parts behind it. Performance-only problems (power, fuel, warp) ask "Test flight anyway?"; impossible ones block Launch. Other parts cost scrap (2 scrap per tonne).
- LIVE (Dec 4). **What you build is what flies:** the game adds nothing to your own ship (no hidden radiators at launch). Example ships and enemies still come with their radiators. Thrusters in a pod's empty slots get a note, not a warning: they push the pod once you eject.
- LIVE (Dec 4). **My ships** (shipyard top bar): Save as new ship (named), Save updates the loaded one, pick to load (asks over unsaved edits; "(changed)" shows unsaved edits), Delete. Saves stay on the device. **Copy ship code** gives one line of text starting `DRIFT1.`; **Load ship code** flies a pasted one.
- LIVE (Dec 4). Phones held sideways: the shipyard's top row scrolls sideways on its own; Launch and Details stay pinned on screen. iPhones draw edge to edge and keep buttons clear of the notch.
- DESIGN. Top size has no hard cap; upkeep limits size.

## 2. Crew and pods
- LIVE. Exactly 3 crew: pilot, gunner, engineer. They move together between ships.
- LIVE (Dec 3, Taylor). **The pod is a 3×2 frame with 6 empty slots** (turn it 2×3 for an odd-width bay). The **cockpit** (1×2, holds all three crew) must sit inside it; any part goes in the other 4 slots and ejects with the pod. Pod modules and the 1×1 cockpit are gone; old saves convert (frame + cockpit + the nearest normal parts).
- LIVE. Built into every pod: a 24 battery, four small two-way corner thrusters and a warp drive. The battery and thrusters only work once the pod is ejected. The pod is part of the ship until it's destroyed or ejected.
- LIVE. Ejecting: the pod leaves with auto brake off and grip on. The pod screen says what to do (get to Taylor's Rest before the air runs out, 300 s) and offers Autopilot home, Warp home (8 battery, 30 s) or flying it yourself.
- LIVE (Dec 3). **Warp on the pod's drive, aboard the ship:** 40 battery, 60 s to charge. While it charges: speed capped at 40 m/s, weapons off (the fire buttons say so). A hit sets the charge back 5 s. Done = you're home. Warp modules for other systems: DESIGN.
- DESIGN. Switching ships only when docked; a cargo module for the pod.

## 3. Flying
- LIVE. Thrusters can face any way; role comes from facing (back = drive, front = brake, side = strafe). Opposite thrusters never fire together. Every thruster and every drive needs a clear straight path to the hull edge in its facing.
- LIVE. Off-centre thrust creates spin. A thruster that can push forward adds to the drives.
- LIVE. Hulls never collide. Bullets hit everything. Bullets and recoil do not push.
- LIVE. Controls: W/A/S/D or arrows, Q/E slide, Shift boost (drains battery), T or Tab lock, 1/2/3 fire groups, B bomb, Space rail. Phone: left-side stick, G1/G2/G3 buttons. Speed limit 10/25/50/100/150 m/s or Max, Auto-brake 0 to 100%, Grip on or off.
- LIVE (Dec 4). **Autopilot keeps your guns:** only the stick, speed gauge and Boost hide; fire buttons, Auto and LOCK stay. Orders > **Autopilot guns**: You fire (default, autopilot only flies) or Crew fires all (crew locks and fires every group; you can still fire by hand). Autopilot adds only half the target's speed when chasing, so it no longer runs away past 500 m/s.
- LIVE (Dec 4). **Systems panel** has its own Close button; Esc closes it too.
- LIVE. No speed cap; fast ships pay in brakes, fuel and heat.

## 4. Power
- LIVE. Generators make power, batteries store it, parts draw it. Fuel generators burn fuel (0.1 a tick at full), need a tank. Solar needs open sides.
- LIVE (Dec 3). **Small generator:** 1×1, 1.5 power, burns 0.025 fuel, 5 t, goes anywhere including the pod (`TUNING.smallGen`).
- LIVE. Reactor (nuclear): constant output (25). **Reactor switch** in the Heat card: 10 s to spool up, 3 s to shut down. It refuses when your batteries are empty and nothing else makes power.
- LIVE. Power failure: shields drop. No power and no charge: your crew abandons ship.
- LIVE (Dec 2). **Systems panel** (button in the YOU card header): on/off for generators, shields, repair drones and beam, point defence, radar, scanner, jammer, every weapon type, mining lasers and salvagers. Each type has its own spool-up and spool-down time and draws power while spooling (ChatGPT's table, `TUNING.switches` in src/tuning.js). A block works only when Ready; switching off stops it at once. Spooling up pauses during a power failure. Generators refuse to switch off when nothing else would power the ship. Switched blocks turn their draw into heat at 0.1 per power.
- LIVE (Dec 2, Taylor: yes after ChatGPT's starter review). **Tools cost power while they work.** Each salvager draws its listed 3 power a second while the beam holds a wreck or the crew is cutting; each mining laser draws 4 while it mines (`PARTS.salv.work`, `PARTS.miner.work`). Idle tools draw nothing. In a power failure the tools stop until the battery recovers (said once a trip). Mole's Mining kit is two lasers plus two solar panels; it replaced the Defensive guns upgrade, which used the same cells.
- LIVE (Dec 2, Taylor: yes after ChatGPT's Mule/Swift review). **Fuel is used up.** Generators and reactors burn their listed fuel each second (gen 0.1, reactor 0.02), scaled by how far they are spooled up; switched off they burn nothing. Out of fuel, they stop (said once). Tanks hold 100 each; a tank shot off takes its fuel with it. Your ship only for now. Career and Online keep fuel per ship like ammo; refill at the Store for 0.01 scrap a unit (minimum 1), free top-up to 50 when you can't pay; losing the ship issues the next one full; Sandbox starts full (`TUNING.fuel`). HUD shows a Fuel bar. The yard's endurance figure is now per second, labelled "at full output". Not yet: generators ramping with demand (docs/direction.md), warp fuel.
- NOT YET. Switches for drives, thrusters, warp drives, batteries, construction modules and hangars. AI ships never switch anything.

## 5. Heat (LIVE, on for everyone; `?heat=0` turns it off in one browser)
- One heat pool per ship. Fuel generators add 0.5 per power, propulsion 0.25 per power, light gun volley 3.48, heavy gun shot 23.68, rail 21. Missiles and bombs add none directly.
- **Nuclear:** unused reactor output after real loads and battery charge becomes heat, 1 for 1.
- **Radiators:** 1×1 sheds 3/s, 2×2 sheds 14/s at full exposure. Exposure by open sides: 1 = 33%, 2 = 66%, 3 or more = 100%, buried = 0. 20 HP each.
- **Internal coolers:** 1×1 sheds 0.5/s, 2×2 sheds 2/s, no open side needed, 30 HP. Much weaker than radiators but protected.
- **Efficiency:** 1.0 up to 180 heat, falling straight to 0.5 at 360. Power output and drive thrust both scale with it. At 360 and over, random parts take 4 HP per second.
- Starter fit: any ship with a fuel generator and no radiators gets two. Small generators (6 power or less): two 1×1. Others: two 2×2. The fit avoids weapon, drive and thruster sides, mirrors across the ship's centre line, and slides the ship up to two tiles to find room (the nose fit on Mole, Mule and Swift).
- LIVE (Dec 2). **Heat sinks:** 1×1 holds 60 and soaks at most 8/s; 2×2 holds 180 and soaks at most 20/s. They take only new surplus and give it back (2/s, 6/s) through spare cooling once the ship itself is at 0. A destroyed or detached sink dumps what it held into the ship. 25 HP, free in career. The Heat bar shows the sink fill.
- LIVE (Dec 4). **Generators follow demand** (`TUNING.heat.fuelFollowsDemand`): fuel generators burn fuel and make heat only for the power actually used; spare capacity is still there the moment you fire. The reactor still turns unused output into heat.
- LIVE (Dec 4). **Huge radiator** 4×4 sheds 64/s (40 HP, 26 t). **Heat pump** 2×2 cools 12/s anywhere inside for 6 power/s, switchable, no cooling when off or browned out. Both free in career (Power & fuel). Placeholder numbers.
- LIVE (Dec 4). Shipyard **HEAT** box: what the ship sheds per second while flying (red when it makes more than it sheds, amber under 1.5×). Heat sinks only soak up bursts; they never change the steady numbers.
- LIVE (Dec 2). **Starter cooling mix** on bare hull cells, never on upgrade cells, never growing the hull. Coolers and sinks of one size go in mirrored pairs; a lone part only where it moves the centre of mass 0.01 tile or less. Built: Shrike, Mole, Kestrel C, Tern (internal cooler + sink); Heron (large cooler + large sink); Peregrine (large cooler); Magpie, Bison, Prospector, Atlas, Albatross (sink). Waiting for a balanced cell: Sparrow S, Mule and Swift (sink); Peregrine (large sink); Mallet (all four); Albatross (large cooler).

## 6. Weapons
- LIVE. Light gun (range 360 tiles of reach, ideal 140, 10-round volleys), heavy gun (560, ideal 220), missile rack (600, ideal 240), railgun (600, ideal 260, goes through plates), bomb (320, ideal 140, spot-click). Ranges are in tiles, 1 tile = 4 m.
- LIVE (Dec 3). **Line of fire:** a gun fires only where the straight line from it to the target clears your own ship; there is no other arc. Groups fire only the guns that bear ("No line" when none can). Missiles launch straight out of their open side, then home. Bullets stop at the first plate and leftover damage is lost; the rail spends damage plate by plate.
- LIVE (Dec 4). **Aim circle** says why a group won't fire there: no weapons in this group / guns can't see there, turn your nose / out of range. The log explains a held shot at most every 3 s.
- LIVE (Dec 4). **Heat-seeker rack** (1×1, Weapons, range 600, 2 rounds): fires with no lock to a point ahead of the nose, then chases the best heat target ahead (signature = heat rate × 6 + heat; a hot ship is seen from up to 450 tiles, a cold one only close). **Flare launcher** (1×1, Defence): 3 flares per launcher per flight, fired by itself when a heat-seeker aimed at you is within 160; a flare can steal the missile. No enemy carries either yet; point defence does nothing yet.
- LIVE (Dec 4). **Gun designer:** Save updates the loaded gun; Save as new always adds another. Any number of custom guns, each its own part.
- LIVE. **Lock range:** cockpit 120, sensors 180, fire control 220, scanner 260 tiles. Groups G1/G2/G3 need a lock; unlocked you aim by hand and lead the target.
- LIVE (Dec 4). **Pick your target:** tap an enemy (right-click on PC) to make it your target; the lock starts on it and the log says "Target: …". It stays your target until destroyed, then the lock moves to the next enemy.
- LIVE. Missiles: own guidance, fly straight for a short arming delay, home on heat in a forward cone, can hit allies.
- DESIGN. Ideal-range damage falloff and width trade-off (stored in the tuning table, not wired). Lasers, torpedoes not built. Weapon list will be culled.

- LIVE. **Ammo (Taylor Dec 1: every weapon that shoots something needs something to shoot).** Gun bursts, missiles, bombs and rail shots all use rounds from one shared pool. Cost per volley: light gun 1, heavy gun 3, missile 2, rail 4, bomb 3 (`TUNING.ammo`). Lasers and mining beams use none.
- LIVE. **Ammo racks (Taylor Dec 2: yes to chatgpt/proposals/ammo-review.md)** hold any mix of rounds up to a limit: small 1x1 200 rounds, 20 HP; medium 2x2 800 rounds, 40 HP; large 4x2 1600 rounds, 60 HP (doubled Dec 3) (`TUNING.ammo.rack`). Rounds weigh 0.03 t each, so a rack is lighter when it is empty, and the ship gets lighter as it fires. Free parts in career. In career and online, rounds stay with the ship between sorties; refill at the Store for 0.01 scrap per round, minimum 1 scrap (`TUNING.ammo.resupply`). Losing the ship issues the next one full, once. Sandbox starts every fight full. If every rack is shot off the rounds go with them. Out of rounds = the weapon will not fire ("No ammo").
- LIVE. Old designs with no rack carry an emergency pod magazine of 100 rounds per weapon, no weight, and the yard warns about it.
- DESIGN. Resupply and cost of rounds, rounds per weapon type, racks that explode when hit.

## 7. Sensors and visibility
- DESIGN. Signature = size + heat radiated + active emissions. Detection distance = their sensors × your signature. Contact band (2× sensor range) shows an unknown fuzzy circle. Unlimited zoom; sensors limit what you see.

## 8. Crew RPG
- LIVE. XP curve 250(L-1) + 90(L-1)², level cap 30. Gunner earns 300 XP per 30 s of damaging fight (max 2) plus 200 for a win. Pilot gets 40% of all gunner and engineer XP. Engineer XP is not paid yet.
- LIVE. Skill points at levels 5, 10, 15, 20, 25, 30. Rank I costs 1 (level 5), Rank II costs 2 (level 15). One pick per rank per branch. Positive bonuses cap at +25% per stat. Respec costs 33% of that tree's XP.
- LIVE. Only Missile Rank I (Fast Launch or Long Burn) works so far. 7 of 36 skills can work today.
- DESIGN. Pilot level unlocks command (drones, wing size, hangar), not ship size.

## 9. World and economy
- LIVE (server). 15 systems, 94 places, rooms and gates. First quest "A Way Out". Restward contracts board: seven jobs, one active at a time, server-checked, pay scrap once.
- DESIGN. About 100 players per world copy; shared accounts, banks and economy; server-authoritative; rules run headless.
- DESIGN. Law: fine first, then reputation, then hostile.
- DESIGN. Drones are tiny ships built at a construction module; the bay stores and launches them.

## 10. Fights
- LIVE. 1 versus 1. Race track (Laguna Seca layout) at the bottom of the opponent list, for handling tests. DESIGN: first fleet milestone is 4 ships a side with one shared team AI; drones count inside the four.
- LIVE (Dec 4). **Tutorial** (start screen, "Start here: the tutorial") replaces First Flight: one trip in the Wren, fly out, mine, fight a Raider, salvage, fly home and bank, refit, fly again. Each step can be skipped; a loss restarts the step.
- LIVE (Dec 4). **Ship tester** (Launch list): a walled area round the race track; one sleeping Raider top right and two bottom right, each group wakes when hit; Reset; Auto test runs a ladder (Raider, Mirror for now) then two timed laps. No ammo, fuel, crew, parts or XP.
- LIVE. First-fight Raider has a skill-4 crew; other enemies skill 6.

## 11. Start screen: Solo and Online (LIVE)
- LIVE (Dec 3). **Bug button** (🐞, shipyard bar and flight): one tap sends a screenshot, every save and the game state through the share menu. **Feedback** has "Send game info" to attach the same report to a note. Claude unpacks reports with `tools/bugreport.py`.
- The launcher opens first: **Solo** (this device only, no server, Online button hidden) or **Online** (shows the Online button and opens the server panel). It also has Help & wiki (ChatGPT's Testbench), What's new, and Send feedback.
- "Skip this screen next time" remembers your mode. Menu button (wide screens) or Feedback, Main menu (phones) brings it back. Automated browsers skip it unless the page has `?menu=1`.
- The installable-app files (manifest, service worker) already exist and cache nothing from game or login traffic. The server runs on Taylor's PC (docs/server-bazzite.md); testers reach it only over his Tailscale network (Dec 5, Funnel off); the game page connects to it with the Online button. Public hosting is not decided.
- LIVE (Dec 4, Taylor: "go duel"). **Duels.** Online panel: Duel next to a pilot in the same place; they Accept or Decline within 30 s. Shipyard ship against shipyard ship, 2.4 km apart, last ship flying wins (cockpit destroyed; ejecting, power out, running, warping out or leaving loses). Nothing is lost or earned: no parts, cargo, rounds, fuel, crew or XP. Each game flies its own ship and reports hits on the other; lowest hit points win.
- LIVE (Dec 4). Online server address: a web address with no port (Tailscale serve on the tailnet; also Funnel or Cloudflare links) connects securely; a pasted https:// link works. Install as an app from a DRIFT server only works over its https address.

## 12. How we work
- Claude is the only committer, straight to `main`. ChatGPT writes into `chatgpt/` and the Drive mailbox; Claude commits its files unedited and writes review notes back. Testbench (ChatGPT) ships as `help.html`.

## 2026-12-10: tutorial aids
- LIVE. Auto-brake starts at 100% for a player who has never set it (ejected pods still leave with it off). Finishing the tutorial leaves it on; the last card says how to turn it off (Flight, then the Auto-brake slider). Tutorial flights have it on even if you had it off. The trip to the rock is limited to 100 m/s (if you have no limit; not saved). After banking, the result screen offers only Go to the shipyard.
- LIVE. With grip on, auto-brake works through turn-hold, so it uses the drives as well as the thrusters and a ship comes to rest after turning.
