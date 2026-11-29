# DRIFT: component laws (DRAFT 2)

Status: **draft 2, 2026-11-29.** Taylor's decisions from draft 1 are applied (section 5). Nothing is built yet; this is step 1 of the build order in `direction.md`.
Every number below comes out of `tests/laws_check.py`. Run it to reproduce them.

## 0. Units
| Thing | Unit |
| --- | --- |
| Hull tile | 4 m (unchanged) |
| **Weapon design cell** | **1 m**, so one hull tile = 4×4 cells |
| Tick | 1 s in the duel |
| Mass | tonnes |
| Energy | MJ. **1 power unit = 1 MJ.** |
| Damage | **1 point = 0.1 MJ delivered.** Armour plate = 40 hp = 4 MJ. |

## 1. Core components (weapons)
Each one is placed per cell on a weapon design grid.
| Component | t/cell | What it does |
| --- | --- | --- |
| Barrel | 0.30 | A straight run. Length L = cells long, bore = cells wide (1–3). |
| Breech | 0.50 | Chamber for chemical guns. Holds up to 0.4 kg of charge per cell. |
| Rail | 1.00 | Replaces the barrel on EM guns. Each metre can push at most 1.5 MJ. |
| Capacitor | 0.40 | Stores 2 MJ and recharges at 0.5 MJ/s from ship power. |
| Magazine | 0.35 | Holds 100 kg of rounds and refills from cargo. |
| Turret ring | 0.30 | Lets the weapon traverse. With no ring it's a fixed mount, aimed by turning the ship. |
| Fire control | 0.25 | +0.05 accuracy per cell. |
| Radiator fin | 0.15 | Sheds 0.5 MJ/s of heat. |
| Frame | 0.25 | Structure and filler. Empty cells weigh nothing. |
| Launch tube / Motor / Warhead / Seeker | 0.35 / 0.40 / 0.50 / 0.50 | Missiles and bombs |

Player dials (continuous, not cells): **slug mass** and **charge mass** (chemical only).

Ship-level core parts stay as they are until step 4 (hull, armour, frame, drive, thruster, reactor, battery, radiator). That's about 16 core components in total.

## 2. The laws
1. **Mass:** a weapon's mass is the sum of its cells. Mass sets the turret's tracking and adds to ship mass.
2. **Muzzle energy E:**
   - Chemical: `E = charge × 4 MJ/kg × L/(L+3)`. A longer barrel keeps more of the propellant energy, with diminishing returns.
   - Rail: `E = capacitor energy × 0.30`, capped at 1.5 MJ per rail metre.
3. **Speed:** `v = √(2E/m_slug)`. **Chemical guns can't exceed 1,000 m/s** (gas-expansion limit). Only rails go faster.
4. **Damage:** `damage = E / 0.1 MJ`. There's no drag, so damage doesn't fall off with range.
5. **Penetration:** a slug at ≥ 800 m/s keeps going through parts. It stops when it runs out of either damage or momentum. Each hp of part it passes through costs 100 N·s of momentum (`m·v`). Heavy-slow against light-fast is a real trade: depth against speed.
6. **Range:** `range = v × 1 s` (fire-control prediction horizon), **capped at 400 tiles** by the sensors.
7. **Rate of fire:**
   - Chemical: reload = `⌈1 + slug kg/12⌉` ticks (breech handling).
   - Rail: reload = time to recharge the capacitor bank.
8. **Ammo (decided):** every gun fires rounds kept in **cargo**. The weapon's magazine feeds it, then refills from cargo at 20 kg/s while it isn't firing. Cargo packs 2 t of ammo per m³. Ammo in the hold is ship mass.
   - Chemical round = slug + charge.
   - Rail round = slug only; the energy comes from ship power.
   - Missiles and bombs: each round is its own cells' mass.
9. **Power per shot:**
   - Rail: the capacitor energy (MJ).
   - Chemical: `2 + 1.2 × slug kg`. This matches today's numbers so step 2 plays the same. Once ammo is in, chemical guns should drop to a small loader cost (about 1), because the energy is in the propellant. That is the trade: **chemical spends cargo mass, rail spends power.**
10. **Turrets:**
    - Tracking penalty: `sig = 1.45 × weapon mass + 2`.
    - Accuracy: `0.86 − mass/360 + 0.05 per fire-control cell`.
    - Fixed mounts have accuracy 1 but must be aimed by turning the ship.
    - *The tracking and accuracy formulas are fits to today's guns, not physics.*
11. **Heat (proposal, following Taylor's "pushed until it breaks"):**
    - Every shot dumps its wasted energy into the weapon: propellant energy not converted, or the 70% a rail loses.
    - **Cooling = 0.1 MJ/s per cell of the design's outer edge + 0.5 MJ/s per radiator fin.** That is surface area.
    - Rated heat = 1 MJ per tonne of weapon. The heat level h is current heat divided by rated heat.
    - **h ≤ 1:** full output.
    - **1 < h < 2: overdrive.** Output falls linearly, to 50% at h = 2. The lost share turns into extra heat, so a pushed weapon runs away on itself. Nothing locks: the player chooses to keep firing.
    - **h = 2: meltdown.** The weapon is destroyed and its stored heat bursts into neighbouring parts (proposal: 10% of stored heat as damage, spread over adjacent cells).
    - Auto-firing groups stop at h = 1 unless the player sets them to **Push**.
    - Example: a railgun overloaded to 30 capacitors does **180 damage a shot**. Fired nonstop, it goes past rated heat at 40 s and melts down at 68 s, after 17 shots. Stock weapons never pass h = 1.
12. **Recoil (decided): none.** It's not a law.
13. **Missiles:**
    - Damage: 6 per warhead cell.
    - Range: 240 m per motor cell.
    - Seeker: accuracy 0.8 + 0.1 per seeker cell, and `sig = 14 / seekers`.
    - Power per launch: round cells + 1.
    - Reload: `⌈1 + round cells/4⌉`.
    - Bombs are warhead + fuse, lobbed by a short chemical barrel: blast radius ≈ 1.3 × √warhead cells tiles. *Stock bomb not compiled yet.*

## 3. Stock blueprints compile to today's guns
| Stock | Grid | Damage | Reload | Power | Range (tiles) | Mass (t) | Accuracy / tracking | Ammo per shot | Magazine | Heat in/out (MJ/s) |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Light gun | 4×4 | 8 | 2 | 8 | 140 | 3.95 | 0.85 / 7.7 | 5.5 kg | 73 shots | 0.30 / 1.6 |
| Heavy gun | 12×12 | 90 | 3 | 30 | 220 | 40 | 0.75 / 60 | 26 kg | 153 shots | 0.90 / 4.8 |
| Railgun | 32×8 fixed | 90 | 4 | 30 | 340 | 90 | 1 / fixed | 9.7 kg | 82 shots | 5.25 / 8.0 |
| Missile rack | 4×4 | 18 | 3 | 9 | 240 | 6 | 0.9 / 14 | — | — | — |

Everything matches today within 3%, and no stock weapon passes rated heat. **Step 2 can swap in compiled stats and the duel plays the same.**
Ammo scale: one 20 m³ cargo hold carries about 7,300 light-gun shots, 1,500 heavy-gun shots or 4,100 rail shots.

## 4. Holes still open (for ChatGPT's review)
- **Light guns are too easy to upgrade.** Adding a second breech cell to the light gun gives **18 damage instead of 8** for +0.5 t, slightly worse tracking and still under cooling. Ammo barely costs it anything (+0.4 kg a shot). The likely culprit is cooling, which is too generous for small weapons. Proposal: a weapon only sheds heat from edges that face open space on the hull, not from its whole design-grid edge. A gun buried in the hull would then run hot.
- **Small guns out-damage big ones per tile:** light gun 4 damage/s per tile, heavy 3.3, rail 1.4. Big guns win only on range, penetration and tracking. Tied to open question 3.
- **Gatling is weak:** about 48 damage per 2 s from a 4×4-tile grid, while 16 light guns in the same space give 128. It needs a job, probably point defence and a steady hit rate against small fast ships.
- Closed by the laws: light slugs no longer get free range or penetration (1,000 m/s chemical cap, momentum-limited penetration). A needle rail slug now stops after 42 hp of parts, against 132 for the stock slug.

## 5. Decisions
| # | Question | Status |
| --- | --- | --- |
| 1 | Ammo | **Decided:** stored in cargo, magazines reload from cargo, railguns fire slugs too and use power instead of propellant. |
| 2 | Recoil | **Decided:** no recoil. |
| 3 | Damage per tile rising with gun size | **Open.** Options: (a) leave it, since big guns already win on range and penetration; (b) a steeper barrel law, so long barrels keep much more energy. |
| 4 | Grid classes | **Decided:** capped by area, any shape: Small ≤ 16 cells (1 tile), Medium ≤ 144 (9 tiles), Large ≤ 512 (32 tiles). |
| 5 | Heat | **Leaning:** heat is real and important; weapons can be pushed at falling efficiency until meltdown. The law 11 numbers are a proposal for Taylor to accept or adjust. |

Next: ChatGPT reviews this draft (holes in section 4, plus an opinion on question 3). After that comes step 2: compiled stock designs in the shipyard.
