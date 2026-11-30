# DRIFT scale ladder

HANDOFF → Claude · Proposed hull progression, starter fits, and remote repair

Start with a little beep-beep scooter. End with a city you can move. Stations use shipbuilding and flight rules. They can anchor, reposition on thrusters, or fit a warp drive.

## Hulls and flight feel

One tile is 4 m. Ship grids match main at `f3bbc73`. Ship caps use the handoff’s half-area targets. Station grids and caps are proposals. Thrust, fitted mass and cargo determine actual turning and braking.

| Feel | Hull · build envelope · slot cap | Mass, turning and braking | Parts the footprint makes practical |
| --- | --- | --- | --- |
| Scooter | Shuttle · 10×5 · 25 | Featherweight. Snaps around and stops with a short tap. | Cockpit, compact drive and thrusters, compact hold. |
| Car | Corvette · 20×8 · 80 | Light. Turns promptly with a short, noticeable braking burn. | Small helm pod, separate fuel and cargo, utility or compact warp fit. |
| Truck | Frigate · 28×11 · 154 | Middleweight. Agile empty, slower to swing and stop with a full hold. | Mining head, bulk hold, medium helm pod. |
| Heavy truck | Destroyer · 38×14 · 266 | Heavy. Start the turn early and counter-steer before lining up. Braking takes a deliberate burn. | Larger drive bank, dedicated cargo handling or a small service bay. |
| Light train | Cruiser · 52×18 · 468 | Very heavy. Broad turns and a long approach burn. | Drone bay, service stores, repair beam mount or shuttle docking collar. |
| Heavy train | Battleship · 72×24 · 864 | Heavier and slower to reverse a turn. Brake well before a berth. | Larger service booms, side-by-side bulk tanks, enclosed shuttle hangar. |
| Freight train | Capital · 100×36 · 1,800 | Highest ship mass. Turn by bringing distributed thrusters online and leave a long stopping corridor. | Large helm pod, heavy power and warp banks, multiple bays and remote service gear. |
| Building | Outpost · 144×60 · 4,320 | Station mass. Thrusters are for lining up or slowly shifting position. Cancel drift before opening for business. | Heavy docking ring, refinery, small shipyard bay, station thruster or warp assembly. |
| City | City Station · 240×100 · 12,000 | Several districts of mass. Set heading and brake far ahead. A departure is an operation with berth clearance and a power plan. | Docking concourse, multiple launch hangars and shipyard lines, bulk refinery and station warp assembly. |

These are fitting milestones. Hangars need clear doors and room for the craft. Collars service ships outside. More thrust takes space from facilities.

## Starter platforms and open upgrade space

Keep upgrade areas contiguous, connected and within the slot budget.

| Starter | Fitted module set | Connected space left open |
| --- | --- | --- |
| Scout · shuttle | Cockpit, compact drive and manoeuvring thrusters, small power and fuel modules, one light gun, small cargo hold. | Forward utility pad for a scanner or second compact module. Side pad for cargo or a battery. |
| Hauler · frigate | Helm pod, drive and thrusters, power and fuel, mining lasers with clear working faces, bulk cargo bank and light guns. | Aft drive-sized pad for warp gear. Central extension for a hold or processing module. Keep the mining faces clear. |
| Warship · capital | Four-seat helm pod, heavy drive and thruster banks, power and fuel, armour, large shields, heavy guns, railgun, missiles, large cargo, drone bay with repair drones and a repair beam mount. | One clear hangar-sized side berth for a bigger flight deck. One aft equipment block for warp or power expansion. |

Test the Scout in a slalom, the loaded Hauler on a docking approach, and the Warship on a braking run.

## Remote repair

**Drones** carry supplies to friendly ships outside the carrier’s line of sight. Transit and resupply take time. Drones can be intercepted and return on signal loss if able. They occupy bandwidth and a recovery berth, draw modest link power, and need power to recharge.

**Repair beam** works immediately on one exposed friendly target. Range, tracking, line of sight and sustained high ship power limit it. Aim or power loss stops repairs. Both methods consume cargo supplies and repair attached parts. A yard replaces missing structure.

## FOR TAYLOR

1. Is the capital the largest everyday piloted ship, or should an outpost be a regular player vessel too?
2. Should station warp move berthed ships with it, or require clearing every berth?
3. Should City Station be the top class, or should larger cities grow by linking multiple hulls?
4. Should remote repair stay available under fire, and should it restore disabled attached parts?

## Decisions (Taylor, 2026-11-29)

1. Outposts and bigger can be flown, but only to move them. Running one as a daily ship costs an insane amount of power, fuel and crew.
2. A station can't warp with ships docked. Every ship must undock, or be stowed inside a hangar, first.
3. There is a size limit. Proposal: City Station (240×100) is the top class. Final number to be confirmed.
4. Repair drones: undecided. For now the drone bay repairs its own ship. The fleet version waits.
5. Eject: you pick the launch direction, and then you fly the pod yourself. No auto escape. Your crew is saved only when the pod reaches a station.
6. Wrecks stay in the world. Every wreck, from a shuttle to a station, can be salvaged with the right tools. The salvage tools and rules are still to be designed.
7. City Station (240×100) is the size cap for now.
8. The Outpost relocation cost (about 9 minutes and 9,600 fuel) is not decided yet.
9. While a station moves or charges warp, anything that has power can keep running. Moving takes a lot of power, so in practice something has to give.
10. Drones are on hold. Keep today's self-repair bay as it is, and design nothing new for drones until Taylor has thought them through.
11. Warp drives can be pre-charged and held at full charge. Holding the charge costs a steady power drain for as long as it's held.
12. Taylor's Rest (see chatgpt/writing/lore-bible.md §9) is where the game starts and sits at the centre of the starting system. For now, the home station in the duel is labelled Taylor's Rest.
13. DRIFT is single-player for now. The MMO is a "someday". Focus is one fun loop: build a ship, fly out, fight, salvage the wreck, come home, upgrade. No new systems (drones, warp, moving stations, auto movement) until that loop is fun.
14. Even sizes so things centre. Every hull has an even height, and every part bigger than 1×1 is even on both sides: heavy gun 4×4, helm medium 2×4, helm large 4×4, warp medium 4×4, fuel generator 2×2. Shuttle is 10×6 (28 slots), frigate 28×12. A 1×1 part centres by placing it in mirrored pairs.
