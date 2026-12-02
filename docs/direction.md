# DRIFT: design direction (agreed 2026-11-29)

These decisions came out of design talks between Taylor and Claude. They change the core of the game and take priority over older notes.

## 1. Everything is built from components
- The devs make only the **core components**. Every weapon, module and ship is built by players from those components, and variety comes from how they're combined.
- There's no "small gun" or "big gun". There are **three sizes of weapon-design grid** (working guess: 4×4, 8×8, 16×16; still to be decided).
  - **Railgun:** one long barrel, one heavy slug in the magazine, lots of capacitors.
  - **Gatling:** 50 short barrels with small rounds.
  - **Missile:** tube, motor, warhead and guidance, each sized however the player likes.
- Damage, range, rate of fire and heat are **never typed in**. They're calculated from the components through physics laws. For example, shell damage comes from shell mass and speed, and speed comes from barrel length plus propellant or coils.
- A finished design is **compiled once into a stat block**, and combat only reads that block. Nothing is simulated per barrel.
- Players get **stock blueprints** (today's light gun, heavy gun and railgun) so nobody has to design anything before their first fight.
- Designs are **secret**. Enemies learn your stats by scanning or by taking hits. Blueprints can be sold, but selling one reveals the design.

## 2. Size is the balance currency, bottom up
- Volume sets mass, slots and power. **Surface area sets cooling.**
- Big parts are more efficient for their volume but run hot, turn slowly and are easy to hit. Small parts cool well and dodge well but hit weakly.
- Balancing happens once, on about 15 core components. Everything built from them inherits it.
- Laws to write down before anything is built: damage, heat, cooling, power, mass, and **recoil**. Recoil pushes your own ship, which ties weapons into the thrusters.
  - **Decided (Taylor, 2026-11-30):** no recoil in play ("I don't think most space games have recoil"). The law still gives each round's momentum for reference; the duel has it switched off (RECOIL_ON).

## 3. AI modules: followers and drones
- To control anything remotely you need a **transmitter on the controlling ship and a receiver on the drone**. Jammers can cut the link, and the relay can be targeted.
- Control is limited by **bandwidth, not drone count**. Bigger drones cost more bandwidth. This keeps people from running huge AFK fleets.
- Drones follow **set orders**: follow, guard, mine, attack my target, return. Each also has a lost-signal setting: hold, come home, or self-destruct. Players don't program them.
- Drones are built in the same shipyard on very small hulls. A comms or drone-operator crew station is possible.

## 4. Random events and AFK play
- **Threats scale with zone risk.**
  - Low-risk zones: **scavengers** who steal cargo one item at a time.
  - High-risk zones: **pirates** who will kill a ship left unattended.
- **Active play is worth more than AFK.** Rewards need someone at the controls, for example a drifting hull full of refined ore that floats away in about 60 s and needs a tractor or hitch to recover.
- Fairness rules:
  - A warning comes before any danger (contact on scanner, then 30–60 s).
  - **Decided (Taylor, 2026-11-29):** an eligibility check every 15 minutes of deployed play, with a 75% chance of an event, so about one event every 20 minutes. Only one event can be active at a time, and missed events don't queue up.
  - Nothing deadly happens in safe space.
  - Escape pods protect crew.
- Every event is **one row in a table**: trigger, zone risk, chance, response window, what counts as a response, reward or loss. Adding an event means adding a row, not code.
- **Still to decide:** how much AFK play earns compared with active play (for example half, or close to nothing).

## Build order
1. Write the laws and the component list on paper, and get Taylor to agree them.
2. Change the part data so the current light gun, heavy gun and railgun become compiled stock designs. They should play exactly the same as before; this proves the pipeline.
3. Build the weapon designer at three sizes and test railgun against Gatling in the duel.
4. Apply the same approach to drives, reactors and other modules.
5. Then drones and the event table.
6. A full architecture rebuild (server plus client) happens when multiplayer starts, not before.

The current prototype is **refactored, not restarted**. The shipyard grid, flight, crew, rendering and tests all carry over.
- 2026-11-30 (Taylor): painting cells is tedious on a phone. Gun and module design is done with sliders by default; cell painting is an Advanced option.
- 2026-11-30 (Taylor): block hulls. A ship is hull blocks in any shape; parts sit on blocks; empty blocks are hull. No slot budget; the yard size only bounds the build area. Mirror placing is on by default. One-way thrusters at 24.75 vs 22 all ways: approved.

# Design decisions, 2026-12-01 (Taylor, by voice and chat)

These come from Taylor's Dec 1 dictation and the review that followed. Where they clash with anything above or in older notes, **these win**. Numbers marked *tune* live in one tuning table and get set in testing.

## 5. Power and heat
- **One heat pool per ship.** Engines, reactors, weapons and batteries all add heat to it. Radiators are the only way out.
- Heat curve: cool and efficient → warning zone where **every** efficiency drops → meltdown line where modules take damage, **hottest modules first**.
- **Nuclear:** constant output; whatever isn't used becomes heat. **Spool-up 10 s** to full output on power-up or undock, then it stays hot until shut down (so going dark costs a slow restart).
- **Fuel generators:** ramp with demand. Fuel burn is **linear** with power.
- **Batteries are capacitors:** no rate limit of their own (generators put in what they make, weapons pull what they pull). Capacity scales linearly with size. Every watt moved through a battery makes heat; bigger batteries make less heat per watt.
- **Radiators:** flat cooling (fixed heat/s, scaled by exposure and size; no extra cooling when hotter). A destroyed radiator just loses its cooling.
- **Solar panels and radiators need exposed sides:** 1 open side = 33%, 2 = 66%, 3 = 100% (one side is always attached). Buried = 0. Generators can sit anywhere inside.

## 6. Building rules
- **Size rule, nearly everywhere:** bigger parts are more efficient per cell, smaller parts are more flexible. Scaling is non-linear and tuned per module type (a 4×4 must beat sixteen 1×1s at something).
- **Same hit points at any size** for every module type. A big reactor or radiator is just a bigger target. This is what stops "biggest ship wins".
- **Armour is a placed module** with its own hit points, protecting by position. Shots chew through plating before reaching what's behind.
- **No stacking. No moving parts** (no folding arms, swinging radiators): rigid builds only.
- **Top size:** no hard cap; upkeep is what limits size.

## 7. Thrusters
- Any thruster can face **any direction**. Its role comes from its facing (back = drive, front = brake, side = strafe).
- **Direction groups:** thrusters facing opposite ways never fire together.
- **Every thruster needs a fully clear straight path to the ship's edge** in the direction it faces. Hard rule, no partial thrust, no exception for brakes (a "brake" exception would be abused by flying backwards). Only the ship's own parts block a lane.
- Three set sizes (small, medium, large), any size on any ship. Bigger = more thrust per cell.
- **Turning:** a rotate control fires the right thrusters, and off-centre thrust also creates spin, so the real layout decides how well a ship turns.
- *Supersedes the 2026-11-29 rule "steering thrusters work in all directions, blocked sides disabled".*

## 8. Collision
- **Hulls never collide.** Ships, wrecks and stations pass through each other. Docking is an action, not a bump.
- **Bullets still hit everything** (including stations and wrecks).
- **Bullets don't push.** No recoil either (already decided).
- *Supersedes the Dec 1 collision draft (anchor module, solid-when-anchored, impact self-damage, wreck drag).*

## 9. Weapons
- **Progression:** a huge list of weapon systems exists as buildable possibilities (76-item brainstorm, to be culled). Players start with the simplest (light and heavy cannon, maybe a laser); progression unlocks parts like rails and plasma chambers.
- **Clear path:** every weapon needs a clear straight lane from muzzle to the ship's edge. Fixed guns have one lane (spinal railgun, broadsides: point the ship). **Turret arc = the open angle around it.** A gun can't fire through its own hull: left guns shoot left. This ends "every gun fires every way".
- **Damage through armour:**
  - **Bullet/cannon:** stopped by the first plate; leftover damage is lost (100 dmg on a 50 hp plate → the other 50 vanishes).
  - **Railgun:** an instant laser. Spends damage plate by plate down its line; each plate absorbs its hit points; any cell the line touches (even a corner) counts.
  - **Laser:** damage per second on the first thing hit; once it breaks, the beam reaches what's behind.
  - Nothing else penetrates.
- **Range:** every weapon has an **ideal range** with steep falloff either side (Farside-style; for lasers it's the focal point). **Width trade-off:** a wider focus or bigger blast = less damage; tight = more. Applies to lasers, missiles, torpedoes, anything AoE.
- **Bullets fly until they hit something** (long lifetime as a safety net only). Spread is **fixed and visible, never random**. Misses come from aim and target movement.
- **Lock range ≈ ⅓ of weapon range.** Past that you aim by hand, including blind volleys at a direction (musket lines).
- **Missiles:** own guidance, separate from ship lock. Home on **heat inside a forward cone**; fly straight for a short arming delay first. They can hit allies. Turn rate and delay: *tune*.
- **Torpedoes and bombs are one family:** slow, straight, area blast at a chosen spot. Builder sets speed, blast size, fuse.
- **Ballistic size:** bigger calibre = more damage per shot, slower fire. **Energy weapon size:** more power and range, more heat.

## 10. Drones
- A drone is **a tiny ship** (receiver + tool or gun + thruster), built at any construction module.
- The **drone bay** stores, launches and recovers drones; it doesn't make them. The **transmitter** controls them. Lost drones are rebuilt at a construction module.

## 11. Law
- Stray damage to neutrals/stations: **fine first** (small damage, about $1–100: repair cost + penalty, no reputation loss) → **reputation loss** by damage dollars above that → **hostile** past a set total damage, regardless of standing (so high reputation can't buy a free station kill). Thresholds: *tune*.

## 12. World, zoom and sensors
- **Zones:** open areas you fly across with no loading (RuneScape-style); warp between zones/places. **Zone size: the starter ship crosses one in about 2–3 minutes.** Spread places (ore, wrecks, ruins, camps, stations) through a zone so moving matters. No speed cap: faster ships pay in brakes, fuel, heat.
- **Zoom is unlimited.** What you see is limited by **sensors**, not zoom.
- **Signature (one number per ship):** size + heat radiated per second + active emissions (sensors, jammers, shields, drive flare). Radiators make you *more* visible. Size is a floor: a big hull is never invisible.
- Detection distance = their sensor strength × your signature.
- **Bands:** too far → nothing. Contact band (about 2× sensor range, *tune*) → an **unknown fuzzy circle**, rough area only, every blip looks the same, circle shrinks as it nears. Inside sensor range → identified.

## 13. Still open
- Repair drones' tool (beam on the drone vs rebuild), station upkeep numbers, all *tune* values above.

# Multiplayer target, 2026-12-01 (Taylor)

## 14. World copies, shared economy
- **Target: about 100 players per world copy.** More players = more copies of the same universe, each its own server process (RuneScape-style worlds). 1000+ players is "run ten copies", not a rewrite.
- **Small, hub-heavy map.** A few stations, rich ore fields and pirate sites that pull players together, so a copy never feels barren. Spread places through each zone so crossing it means something (section 12).
- **Shared across all copies (central):** accounts, banks, ships in storage, station stock, prices, and the NPC economy loop (miners, haulers, pirates, manufacturers), simulated once centrally. Bank and market are shared together; otherwise players could earn by hopping copies.
- **Local to each copy:** player positions, fights, wrecks, ore left in a field, pirate camps. Stations are the same places in every copy; a hauler delivering in one copy changes that station's stock for everyone.
- **Players pick a copy** (world picker) and can join a friend's.
- **Server is authoritative.** The server runs movement, damage, loot and the economy; clients draw and send input. Zones are separate rooms. Clients only receive what their sensors can see (the sensor rules double as the network filter).
- **Hosting:** a rented server (about $10–40 a month covers 100). The home-PC server is a temporary test for 4 friends only.
- **Needed before real players:** accounts, backups with rollback for the central economy, a ban/moderation path.
- **Supersedes:** "single-player for now, MMO shelved" and the client-hosted co-op pirates (host client runs the AI) once the server rebuild lands. The 4-friend stage on one copy stays the first rung.
- **Rules must run headless** (same rule code on the server, no screen reads), which is why rules stay separate from drawing.
- **Open problem:** the combat code is 1v1; fleet battles need a redesign (measured: drawing is fine to about 25 ships on a phone, about 30 fps at 50).

## 15. Engine tripwires and open problems (2026-12-01)
Keep building in the browser until one of these trips, then re-evaluate the engine (the server rebuild in section 14 is the cheapest moment to switch):
- A normal fight on Taylor's phone drops below about 30 fps. (Measured on a throttled desktop browser: fine to about 25 ships, about 30 fps at 50, about 20 fps at 100; a WebGL renderer is the first fix.)
- The server rebuild starts.
- Taylor decides he wants a store/native app.
- Friends have trouble playing from the link.
- The combat code is **1v1** (D.me against D.them). Fleet battles need it redesigned; this is a decision point whichever engine is used.

**First fleet milestone (Taylor): 4 ships against 4 ships.**
- One **team AI** is used for the enemy team, for friendly teammates and for **drones**. They share the same AI.
- **Friendly AI takes the same commands** as in section 3 (follow, guard, attack my target, return, circle, strafe), with a lost-signal setting.
- Note: this is the teammate/drone AI, not a scripted auto-battle for the player; the player still flies directly. Auto-movement for the player's own ship stays on hold.

## 16. Pods and crew (2026-12-01, Taylor)
- Crew is **exactly 3** (pilot, gunner, engineer) and moves together between ships. Control follows the crew: you fly whichever ship your pilot sits in. Switching ships is done when docked or in a hangar, takes a few seconds, and the host needs its own cockpit.
- A **pod is a container module**, 2 wide x 3 long, with its own small grid. The **crew compartment is always 2 cells** (the front row), on every ship size; the other 4 cells hold modules (thruster, battery, cargo, sensors, fire control...). The helm dropdown slots are replaced by placed modules. Pod fire control and sensors affect only the pod.
- Pod thrusters follow the clear-path rule, so they only work once the pod is ejected.


## 17. RPG layer (2026-12-01, Taylor)
- **The player is all three crew.** Pilot, gunner and engineer each have their own skill tree, levelled by doing that job (gunner by fighting, engineer by power/heat/repair work, pilot by flying and commanding).
- **Pilot also earns a share of XP from everything**, so pilot level acts as the overall character level.
- **Two layers per level:** every level gives small automatic base-value bonuses (gunner: aim/reload, engineer: cooling, pilot: turn/braking); every few levels a **skill point** goes into a tree with real choices.
- **Branches are pick-one trade-offs**, not free upgrades. Gunner: ballistics, missiles and torpedoes, energy and lasers, railguns (damage vs rate). Engineer: power and heat, repair, shields. Pilot: flying, command.
- **Bonuses stay modest** (about 10-25% at the top of a branch) so the shipyard build still matters more than skill. Branches should match buildable ships (a missile gunner wants missile racks).
- **Respec is allowed** at a cost of **33% of that tree's XP** (per tree, refunds that tree's points, may drop a level). The pilot's shared XP pool is not reduced by a gunner or engineer respec.
- **Pilot level unlocks command, not ship size:** drone count, fleet size, hangar ship count. Ship size stays limited by cost and upkeep.
- Open: exact XP curve, point cadence, exact bonus numbers (go in the one tuning file when built).

## 18. Built so far from the Dec 1 decisions (2026-12-01)
- **Pod (section 16) is in.** One part, `pod`, 3 long by 2 wide: front column is the crew compartment (always pilot, gunner, engineer), four module cells behind. Cells are filled by tapping a cell and picking a module in Ship details. The old `helmS/M/L` are retired and **upgrade automatically** on load (design, save code, class ships, fixtures): the pod takes the old pod's place, can sit lying or across the ship, keeps the first four mods, and anything it displaces is refitted to the nearest free hull cell (twins move together; the hull grows a block if it has to). The cockpit (`bridge`) still works as a legacy one-seat helm; it is not in the parts list.
- **Not done yet:** a cargo module for the pod; docking and ship-to-ship crew transfer; hangar draw of the new pod (`chatgpt/hangar.js` needs `pod` added to its pod list, requested in HANDOFF).
- **Side effect to watch:** every ship now has a gunner and an engineer seated, so AI enemies get their crew bonuses and fight harder than before. Tune when the RPG numbers arrive.
- **Thrusters drive (test list item 4):** a thruster that can push forward now adds to the drives instead of switching off while they burn. Two rear thrusters nearly doubled one test ship's speed, so thruster force may need a cut.
- **Shipyard (test list 1 to 3):** Hull block is the first chip in the parts list; Move and Select are toolbar buttons.
- **Salvage (test list 5 to 7):** beam range 800 m, stronger pull, visible tractor beam, cutting beam with progress ring, pop-up when a part comes loose.

## 19. Tuning table and RPG core (built 2026-12-01, Taylor approved ChatGPT's proposals)
- `src/tuning.js` is the one table of tunable numbers. It holds heat, radiator and battery values, weapon range profiles, sensor values and the RPG numbers. Rule code reads from it.
- **Heat is OFF** (`TUNING.heat.enabled = false`) until the Sparrow and other starters have a legal radiator fit. The numbers are stored but nothing reads them yet. Range-profile damage falloff, lasers and torpedoes are also stored, not yet wired. Live ranges and lock ranges already match the table.
- `src/rpg.js` is the crew rules, pure data, no screen: XP curve (250(L-1) + 90(L-1)^2, level 30 = 82,940 XP), pilot share 40% of gunner and engineer award XP (integer carry, so award size doesn't matter), skill points at levels 5/10/15/20/25/30, Rank I (1 point, level 5) then Rank II (2 points, level 15) in the same branch, one pick per rank per branch, 36 nodes, positive bonuses capped at +25% per stat with trade-offs always kept, respec = 33% of that tree's XP and clears that tree's picks, command caps by pilot level.
- `tests/rpg_test.mjs` runs it in node: 32 checks.
- **Not wired into the duel yet:** no XP is earned in play, no skill screen, no bonuses applied. Which nodes can work today is waiting on ChatGPT's answer (mailbox 1725).
- Reading of "keep old progress out of the pilot share": pilot share is paid only from award events, never recomputed from tree totals, so respec, refund and regain cannot change it.

- **XP in play (built 2026-12-01):** the gunner earns 300 XP for every 30 s of fighting that removes 40+ HP (max 2 a fight) and 200 XP when their bridge dies after you dealt 20+. The pilot gets 40% of that. Targets with no guns (the tug) pay nothing. Saved in `drift.rpg` in the browser, shown on the result screen and in the fight log. Engineer XP is not paid: the engineer's patching is automatic, and the spec pays only manual systems work. Local only for now, not server-authoritative. No skill screen yet, so picks and bonuses are not applied.

- **ChatGPT's review answers (chatgpt/proposals/tuning-rpg-review-answers.txt), settled:** all ranges and lock numbers are hull tiles (1 tile = 4 m). Custom radiator cooling Q(A) = A(13A+32)/(3A+12) per occupied tile area A, times open-side factor, times heat efficiency. Starter radiator pairs: Sparrow two 1x1 (6 heat/s), the other four starters two 2x2 (28 heat/s), each needing support blocks; there is no radiator part in the game yet, so **heat stays off until the part exists**. A lit nuclear reactor idling makes 24 heat/s (intended: shut it down when quiet or fit more cooling). Pilot tree has 2 branches on purpose; command caps are automatic. In the first 4v4, every deployed ship or drone on a side (player included) uses one of 4 slots; hangar storage uses none. Respec worked example (level-20 engineer, 37,240 XP: costs 12,289, leaves 24,951 = level 16, 3 free points) matches `src/rpg.js`.
- **Skills that can work today: 7 of 36** (Quick Cycle, Fast Launch, Long Burn, Ordnance Crew, Fine Gimbal, Full Charge, Rapid Charge). Only two ranks offer a real choice with both options live: **Missile Rank I** (Fast Launch vs Long Burn) and **Rail Rank II** (Full Charge vs Rapid Charge). Rule: a rank opens only when every option in it works, so nobody is forced into a single pick.

- **Skills screen and first live skill (built 2026-12-01):** Crew screen (shipyard) now has "Levels and skills": per tree level, XP bar, free points, all branches, pick buttons, and Respec (tap twice; costs 33% of that tree's XP). `RPG.LIVE` lists skills that really work; a rank opens only when every option in it is live. Live now: **Missile Rank I, Fast Launch (+10% speed, -10% life) or Long Burn (+10% life, -8% speed)**, applied to the player's missiles. Everything else shows "coming soon". Add an id to `RPG.LIVE` when its effect is wired.

- **World draft 2 and the Restward board are in (2026-12-01):** the server now builds from `world-layout-draft2.txt` (15 systems, 94 places) and `contracts-rest.txt` via `tools/world.py`. Seven jobs on the Online panel, one active at a time, server-checked (fresh warp only, tank cut after accepting, battery taken from your bank), pay scrap once, cooldown saved per pilot. The Abandoned Tender always holds a fuel tank and the Quiet Copper miner always holds a battery. Rewards, cooldowns and travel times are ChatGPT's proposed defaults.

- **Raider crew (2026-12-01):** ChatGPT's review (`chatgpt/proposals/autopilot-review.txt`) found that giving every ship a full pilot/gunner/engineer crew made the skill-6 Raider too strong for a fresh Sparrow. The first-fight Raider now has a skill-4 crew (`AI_SKILL` in `src/duel.js`); other enemies stay at 6. Radiator part definitions (`chatgpt/proposals/radiator-part.txt`: 1x1 `rad` 2 t, 2x2 `radL` 7 t, 20 HP, 4 and 14 scrap) are saved; the parts go in together with the heat system, since a radiator does nothing while heat is off.

- Help / Testbench (Dec 1): ChatGPT's Testbench v0.3 (wiki, flight school, flowcharts, ship inspector, regression list, bug desk) ships as help.html, opened by a Help button in the game's top bar. Same-origin static page, read-only, no game connection, no service worker. Rebuilt by tools/help.py from chatgpt/tutorial/.

- Heat (Dec 1): built and OFF by default (TUNING.heat.enabled). ?heat=1 turns it on per browser for testing. Radiators rad/radL, starter fit on any design with a fuel generator, efficiency derates power and thrust, meltdown at 360. Open: radiator placement and durability, nuclear idle heat.
