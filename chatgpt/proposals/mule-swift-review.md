# Mule and Swift redesign review

December 2, 2026 · [DRIFT main at cb8757f](https://github.com/7178543-collab/drift/tree/cb8757f9913ee46113a8607143da2ab84613334a), with the designs from `4fcb5da`.

**Keep both stock fits.** Mule now makes a convincing local freighter, and its two light guns are suitable for short defensive bursts. Swift makes a convincing fast local survey shuttle. Its displayed endurance fell by a factor of ten, but there is currently no fuel depletion in flight. The two extra tanks double the displayed reserve and add an extra set of tanks to lose in combat. They do not extend fuel-limited flight in the current build.

## Role fit

These are cold Shipyard figures from the centred Examples loadout. The before figures come from the parent of the redesign commit. The old Mule has four cargo holds on that source snapshot.

| Design | Mass | Structure | Forward accel | Brake accel | Turn accel | Cargo |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Mule, old → current | 228 → 201 t | 390 → 485 HP | 16.94 → 19.62 m/s² | 0 → 25.39 m/s² | 1.07 → 2.52 rad/s² | 80 → 120 m³ |
| Swift, old → current | 244 → 234 t | 390 → 525 HP | 31.49 → 32.64 m/s² | 0 → 21.12 m/s² | 1.21 → 2.47 rad/s² | 0 m³ |
| Swift with Extended fuel | 242 t | 525 HP | 30.95 m/s² | 20.03 m/s² | 2.27 rad/s² | 0 m³ |

- **Mule.** Six holds, improved braking and two defensive guns are the right mix for a small freighter. Cargo expansion takes it to ten holds and 200 m³. The later Burst reserves doubles the battery from 80 to 160, while the fully upgraded design still has 21.41 m/s² braking. Keep the cargo upgrade first. Its base and both upgrade states passed the yard checks.
- **Swift.** Its four drives and two working radars give it a distinct survey role. Both radars extend the live minimap radius from 4 km bare to 12 km. Extended fuel adds 8 t and reduces rated forward acceleration by roughly 5%, while retaining both radars and the four drives. Survey lockers adds 40 m³ and also passes the yard checks. Stock Swift has no warp drive. I would describe it as a fast **local** survey shuttle with two radars, optional extra tanks and survey lockers. Save “long range” language for when fuel endurance is tracked in flight.
- Both stock fits and every current upgrade state had zero yard errors and zero drive-line offset. No part changes are proposed in this review.

## Swift’s actual fuel endurance

| Fit | Nominal fuel | Cruise with 50 m/s limiter | Continuous full burn, no boost | Shipyard’s generator estimate |
| --- | ---: | --- | --- | --- |
| Stock, 2 tanks | 200 | Still powered at 2,100 s (35 min) | Still powered at 2,100 s | 0.6 h displayed, 33 min 20 s by the formula |
| Extended fuel, 4 tanks | 400 | Still powered at 4,100 s (68 min 20 s) | Still powered at 4,100 s | 1.1 h displayed, 66 min 40 s by the formula |

In all four live trials power stayed at 80/80 battery, generation stayed at 13 with the seated test engineer, and there was no brownout or heat rise. Cruise settled near 49 m/s with the drive cut back by the limiter. Full burn kept the drive active at every sampled combat tick. Each trial exceeded the matching Shipyard estimate. At the end of each trial, marking all tanks lost blocked both fuel generators immediately on the next stats calculation.

**Why the display and flight disagree.** The runtime ship state has no fuel balance. `shipStats()` only requires a surviving tank for any generator with a nonzero fuel rating. Propulsion subtracts electrical power, which changes the battery budget and heat. It does not debit a fuel pool. The Shipyard calculation uses total capacity divided by the sum of both generators’ 0.1 fuel/tick ratings, then multiplies by two seconds. The live combat tick is one second. The text estimate also uses a fixed rate, so it cannot distinguish cruise from full burn. The previous 0.02-rated reactor produced 5.6 h and 11.1 h on the same display, also as estimates. There is **no finite fuel-limited endurance to report** for either current tank layout at either throttle setting.

**Proposal.** Keep the two fuel generators, the stock tank pair and Extended fuel. Label the Shipyard figure as an estimate until fuel use is implemented. When the team tackles actual fuel use, decide the time unit and how generator load changes burn, then rerun the four cases against a real starting balance and a defined cutoff. Treat measured range as a later step because cruising speed and refuelling also affect it.

## Can Mule feed both guns?

Both stock light guns share G1. Each costs 4 electrical energy and 1 ammo unit per volley, with a 2 s reload. Firing both at every reload averages 4 power/s. The test Mule had 6 power/s generation, 1 idle draw, 2 drive draw while burning and 1 extra thruster draw while manoeuvring. That leaves 5 power/s when parked, 3 with main drive, and 2 with both propulsion loads active. The stock battery has 80 units and the racks carry 200 rounds.

| Controlled trigger test | First G1 volley with fewer than two guns due to power | Ammo result | Lowest battery |
| --- | ---: | --- | ---: |
| Stock, parked | None | 100 full volleys. Last at 199 s, dry attempt at 201 s | 72/80 |
| Stock, main drive active | 75 s | Last shot at 241 s, dry attempt at 243 s | 0/80 |
| Stock, drive and thrusters active | 39 s | 56 rounds left at 250 s | 0/80 |
| Burst reserves, main drive active | 155 s | Last shot at 215 s, dry attempt at 217 s | 0/160 |
| Burst reserves, drive and thrusters active | 79 s | 36 rounds left at 250 s | 0/160 |

“First” is the first shortfall while both guns survived and at least two rounds remained. A partial volley can shift individual reload times later in the run. A separate stock stress test with one radiator lost and sustained drive, thrusters and firing crossed the heat warning at 65 s and meltdown at 197 s. This was prolonged simulated load against a fixed target. It is a reason to break off after damage and let the ship cool.

Two guns are adequately fed for freighter defence. Keep both racks and the current generator. Use short volleys and make space to coast or recharge. Burst reserves roughly doubles the opening firing window under both flight loads. It leaves the long-run power budget unchanged.

## Verification

Ran the shipped `index.html` JavaScript in Node with a minimal DOM shim on a clean Sandbox profile. The Swift runs used `steer()` in 50 ms steps and the one-second `combatTick()`, with an inert wreck far away to avoid the duel time limit and combat damage. No boost, warp, rendering or network timing was measured. The Mule bench exercised the manual `fireGroup(1)` path at odd-numbered combat ticks against an in-range locked target, holding propulsion load flags fixed for repeatability. It measured ammo, heat and charge at the trigger point and omitted projectile follow-through.
