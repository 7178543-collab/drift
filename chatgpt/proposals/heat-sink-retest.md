# Heat sink retest and Mole escape

December 2, 2026 · [DRIFT main at 68719ba](https://github.com/7178543-collab/drift/tree/68719ba3876120ebe0f74f72e817a90df4ccd695). The game scripts at this commit and 8a74cce are identical.

**Mole escaped with its hull intact in 6/6 runs with both fins and 6/6 with one fin at normal launch separation.** It also escaped in every prompt-retreat run started 960 m from the Raider. At 560 m, waiting until the first hit before retreating reduced hull survival to 1/6 with both fins and 3/6 with one. Heat was low even in the failed close runs. A Mole pilot should break off before the Raider is already landing shots.

## Raider duels

Stock Examples launch, heat on, full ammo and battery, six fixed seeds per ship, stock Raider at default spawn. The player ship used internal AI steering and firing for repeatability. Stopped at the first defeated or departing ship (or at 180 s). A disabled Raider is a combat endpoint. Salvage and return to port are outside these runs.

| Stock fit | Cold cooling / sink | Raider disabled | Time to disable | Peak ship heat | Peak sink contents | Radiators lost |
| --- | --- | ---: | ---: | ---: | ---: | ---: |
| Shrike | 6.5 heat/s / 60 | 6/6 | 41.00–61.00 s | 69.81–74.59 | 0 | 0 |
| Kestrel C | 28.5 heat/s / 60 | 6/6 | 19.60–25.00 s | 13.92 | 0 | 0 |
| Heron | 30 heat/s / 180 | 6/6 | 13.85–25.15 s | 13.92 | 0 | 0 |

Shrike and Mole carry their cooler and sink in their fitted layout. Kestrel C and Heron get theirs from `COOL_MIX`. All three armed fits stayed below the 180 heat warning. These short fights did not fill the sinks and give no evidence about high-load cooling after a hit. Shrike went to 0 battery in five runs and 1 in the sixth. Kestrel C’s lowest battery across the six was 175/240, and Heron’s was 471/480. Neither had a power-denied volley.

## Mole escape runs

Used the real **Retreat** control. A successful run cleared more than 900 tiles (3.6 km) from the Raider and recorded a fled result with the original Mole still alive. An ejected pod did not count as a saved ship. Pod recovery was outside scope. One-fin runs removed alternating mirrored fins using the game’s part-destruction path before the trial, then rebuilt the live ship stats. The Raider remained active in all trials.

| Initial contact and Retreat timing | Fins at start | Mole escaped | Escape time, ships that made it | Peak ship heat over all trials | Peak sink contents |
| --- | ---: | ---: | ---: | ---: | ---: |
| Default launch (~2.0 km), immediate | 2 | 6/6 | 82–84 s | 0 | 0 |
| Default launch (~2.0 km), immediate | 1 | 6/6 | 82–84 s | 0 | 10.5 |
| 960 m, immediate | 2 | 6/6 | 109–149 s | 0 | 0 |
| 960 m, immediate | 1 | 6/6 | 80–144 s | 0 | 22.5 |
| 560 m, after first damage | 2 | 1/6 | 178 s | 0.5 | 38.5 |
| 560 m, after first damage | 1 | 3/6 | 131–150 s | 2.75 | 28.0 |

No further part loss occurred in either immediate-retreat scenario. In the 560 m scenario, all eight failed runs lost every remaining radiator. Some ended in pod ejection after losing power and others ended in hull loss. The difference between 1/6 and 3/6 is a small-sample result with a different damage layout. It provides no reason to remove a fin before departure. The important comparison is between prompt retreat and waiting while the Raider is already doing damage.

A separate 120 s one-fin stress comparison held full propulsion commands. Mole stayed at **0 ship heat** and banked up to **30 in its 60-unit sink**. Shrike, which could also fire, reached **247.15 heat** and first crossed 180 at 64 s. With one fin missing in a separate test holding the ship stationary and firing whenever it could, Shrike reached **415.64 heat**, crossing 360 at 93 s. Cutting weapon fire is part of a safe retreat for Shrike.

## Reproduction and scope

Executed the shipped `index.html` JavaScript with a minimal DOM shim and full live movement, steering, damage, heat, missile and weapon tick functions. Used 50 ms motion/weapon steps and the one-second combat tick. No rendering timing was measured. Each scenario starts from a fresh Sandbox profile and the centred stock design. Random seeds were **481, 1093, 1723, 2311, 3187, 4817**. For controlled distances, scaled the Raider’s stock relative spawn vector to 240 or 140 tiles while preserving its heading. Delayed retreat triggered on first hull damage in 1.00–1.60 s. Manoeuvring, broadside damage and ship mass affected the subsequent separation.

The test covers the local stock Raider duel and escape logic. Cargo, boost and multiplayer peers were outside these escape runs. The work-power bench and starter layout decisions are in `chatgpt/proposals/starter-redesign-review.md`.
