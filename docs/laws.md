# DRIFT: component laws (DRAFT 3)

Status: **draft 3.1, 2026-11-29.** Draft 3 adds Taylor's idea that **size is handled by the rounds**. Draft 3.1: the railgun is just one weapon type, cannon rounds carry casing and powder, and the hard speed cap is replaced by gas physics. Nothing is built yet; this is step 1 of the build order in `direction.md`.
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
| Barrel | 0.30 | A straight run. Length L = cells long. **Bore = cells wide = the calibre (1–3).** |
| Breech | 0.50 | Chamber for chemical guns: calibre × calibre cells. |
| Rail | 1.00 | Replaces the barrel on EM guns. Each metre can push at most 1.5 MJ. |
| Capacitor | 0.40 | Stores 2 MJ and recharges at 0.5 MJ/s from ship power. |
| Magazine | 0.35 | Holds 0.02 m³ of rounds and refills **one round per tick** from cargo. |
| Turret ring | 0.30 | Lets the weapon traverse. A turret needs 1 cell per 4 t it carries. With no ring it's a fixed mount, aimed by turning the ship. |
| Fire control | 0.25 | +0.05 accuracy per cell. |
| Radiator fin | 0.15 | Sheds 0.5 MJ/s of heat. |
| Frame | 0.25 | Structure. The mount needs at least 4 × calibre² cells to hold the firing load. Empty cells weigh nothing. |
| Launch tube / Motor / Warhead / Seeker | 0.35 / 0.40 / 0.50 / 0.50 | Missiles and bombs |

Ship-level core parts stay as they are until step 4 (hull, armour, frame, drive, thruster, reactor, battery, radiator). That's about 16 core components in total.

## 2. Rounds (Taylor's idea, draft 3)
- **A gun fires one calibre only.** The barrel's bore sets it.
- **The round carries the size.** A round is a 3D object, so what it holds grows with **calibre cubed**:
  - Propellant: up to `1.1 kg × calibre³`, so calibre 1 = 1.1 kg, 2 = 8.8 kg, 3 = 30 kg.
  - Slug: up to `10 kg × calibre³`.
- **Cannon round = slug + powder + casing** (the casing weighs half the powder; powder in its case takes 1 L per kg). **Railgun round = slug only**: a dense metal slug at 8 t/m³.
  - So railgun ammo is far smaller. The stock railgun's 90-damage round is **9.7 kg and 1.2 L**; the stock heavy gun's 90-damage round is **35.5 kg and 11 L**.
  - Cargo is limited by **volume and mass**. A 20 m³ hold fits about 1,800 heavy-gun rounds (64 t), or 16,000 railgun slugs (160 t, so you'd never fill a hold with them).
- **Slug weight is the player's trade-off.** Heavy = more damage but slow and short range; light = fast, long range and penetrating, but less damage. A calibre-2 gun with a 14 m barrel at full charge:
  | Slug | Damage | Speed | Range | Penetrates |
  | --- | --- | --- | --- | --- |
  | 80 kg | 112 | 529 m/s | 132 tiles | no |
  | 20 kg | 101 | 1,006 m/s | 251 tiles | yes |
  | 5 kg | 73 | 1,710 m/s | 400 tiles | yes |
- The **gun build sets how much of the round's energy gets out** (law 2). Final damage = round energy × gun efficiency × round type.
- **Round types:**
  | Type | Effect | Stock heavy gun with it |
  | --- | --- | --- |
  | Slug | Plain kinetic. Penetrates if fast enough. | 90 damage, penetration budget 204 hp |
  | AP | Hard core: ×0.75 damage, ×2 penetration budget | 67 damage, 409 hp |
  | HE | Up to 30% of the shell is explosive. No penetration; the blast spreads over about 1 tile (10% of 4.2 MJ/kg reaches parts). | 90 kinetic + 29 blast |
  | Flak | Proximity burst against drones and missiles. Likely the Gatling's job. | not costed yet |
- Rounds live in cargo, sorted by calibre and type. Later they can be bought, made or designed like everything else.

## 3. The laws
1. **Mass:** a weapon's mass is the sum of its cells. Mass sets the turret's tracking and adds to ship mass.
2. **Muzzle energy E:**
   - Chemical: `E = charge × 4 MJ/kg × 0.40 × L/(L+3) × m/(m + charge/3)`. At best 40% of the propellant's energy reaches the slug, which is about what real guns manage; a longer barrel gets closer to that. The last term is the gas: the powder has to push its own gas down the barrel, so very light slugs waste most of the charge. That sets a natural speed limit of about 2 km/s, with no hard cap needed.
   - Rail: `E = capacitor energy × 0.30`, capped at 1.5 MJ per rail metre.
3. **Speed:** `v = √(2E/m_slug)`.
4. **Damage:** `damage = E / 0.1 MJ × round type`. There's no drag, so damage doesn't fall off with range.
5. **Penetration:** a slug at ≥ 800 m/s keeps going through parts. It stops when it runs out of either damage or momentum. Each hp of part it passes through costs 100 N·s of momentum (`m·v`).
6. **Range:** `range = v × 1 s` (fire-control prediction horizon), **capped at 400 tiles** by the sensors.
7. **Rate of fire:**
   - Chemical: reload = `1 + calibre` ticks, because the loader moves one calibre size per tick.
   - Rail: reload = time to recharge the capacitor bank. **The railgun's identity: one round loaded at a time, a charge-up, then one fast and powerful shot.** Its energy comes from capacitors and rail length, not from the round, so it can put far more energy into a small slug than any cannon round can hold.
8. **Ammo (decided):** rounds are kept in **cargo**. The magazine feeds the gun and refills from cargo one round per tick. Cargo is limited by volume and by mass, and ammo is ship mass.
   - Chemical round = slug + propellant.
   - Rail round = slug only; the energy comes from ship power.
9. **Power per shot:**
   - Rail: the capacitor energy.
   - Chemical: `2 + 1.2 × slug kg`. This matches today's numbers so step 2 plays the same. Once ammo is in, chemical guns drop to a small loader cost (about 1). **Chemical spends cargo, rail spends power.**
10. **Turrets:**
    - Tracking penalty: `sig = 1.45 × weapon mass + 2`.
    - Accuracy: `0.86 − mass/360 + 0.05 per fire-control cell`.
    - Fixed mounts have accuracy 1 but must be aimed by turning the ship.
    - *The tracking and accuracy formulas are fits to today's guns, not physics.*
11. **Heat (proposal, following Taylor's "pushed until it breaks"):**
    - Every shot dumps its wasted energy into the weapon. **For chemical guns that's at least 60% of the propellant**, so guns are mostly heat engines.
    - **Cooling = 0.1 MJ/s per cell of the design's outer edge + 0.5 MJ/s per radiator.** That is surface area.
    - Rated heat = 1 MJ per tonne. h = current heat ÷ rated heat.
    - **h ≤ 1:** full output.
    - **1 < h < 2: overdrive.** Output falls linearly, to 50% at h = 2. The lost share turns into heat, so a pushed weapon runs away on itself.
    - **h = 2: meltdown.** The weapon is destroyed, and 10% of its stored heat bursts as damage into adjacent cells.
    - Auto groups stop at h = 1 unless the player sets them to **Push**.
    - Example: a railgun overloaded to 30 capacitors does 180 damage a shot. Fired nonstop, it goes past rated heat at 40 s and melts at 68 s, after 17 shots.
12. **Recoil (decided): none.**
13. **Missiles:**
    - Damage: 6 per warhead cell.
    - Range: 240 m per motor cell.
    - Seeker: accuracy 0.8 + 0.1 per seeker cell, and `sig = 14 / seekers`.
    - Power per launch: round cells + 1.
    - Reload: `⌈1 + round cells/4⌉`.
    - Bombs are warhead + fuse, lobbed by a short chemical barrel: blast radius ≈ 1.3 × √warhead cells tiles. *Stock bomb not compiled yet.*

## 4. Results
### Stock blueprints still compile to today's guns
| Stock | Grid | Calibre | Damage | Reload | Power | Range (tiles) | Mass (t) | Accuracy / tracking | Ammo per shot | Heat in/out (MJ/s) |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Light gun | 4×4 | 1 | 8 | 2 | 8 | 140 | 4 | 0.85 / 7.8 | 6.5 kg, 1.6 L | 1.46 / 1.6 |
| Heavy gun | 12×12 | 2 | 90 | 3 | 30 | 220 | 40 | 0.75 / 60 | 35.5 kg, 11 L | 7.9 / 8.3 (7 radiators) |
| Railgun | 32×8 fixed | 1 | 90 | 4 | 30 | 340 | 90 | 1 / fixed | 9.7 kg, 1.2 L | 5.25 / 8.0 |
| Missile rack | 4×4 | — | 18 | 3 | 9 | 240 | 6 | 0.9 / 14 | — | — |

All are within 3% of today, and none passes rated heat. **Step 2 can swap in compiled stats and the duel plays the same.**

### Size now pays (open question 3 answered by the rounds)
The leanest full-power turret per calibre, as the optimiser in `laws_check.py` finds it:
| Calibre | Footprint | Mass | Damage / reload | **Damage per second per tile** | Radiators needed | Tracking penalty |
| --- | --- | --- | --- | --- | --- | --- |
| 1 | 1 tile | 3.2 t | 8 / 2 s | **4.2** | 1 | 7 |
| 2 | 4 tiles | 18 t | 112 / 3 s | **9.3** | 9 | 28 |
| 3 | 8 tiles | 33 t | 372 / 4 s | **11.6** | 32 | 50 |

(These use the heaviest slug, so about 130 tiles of range. Lighter slugs trade damage for range, as in the table in section 2.)

**Big guns are more efficient per tile but run hot and track worse.** That's what `direction.md` asked for.

### Holes
- **Fixed:** a light gun can't be overcharged any more, because the round sets the propellant, not the breech. The checker refuses it. A maxed-out calibre-1 round gives 9.4 damage, and it now runs past rated heat: fired nonstop, it melts at 50 s.
- **Fixed:** long range is no longer rail-only. Any cannon can reach 400 tiles with a light slug, at lower damage. A 0.3 kg needle in a light gun does 4.5 damage at 400 tiles, but overheats in 12 s.
- **Stock heavy gun is a poor design:** a lean calibre-2 build does 112 damage in 4 tiles and 18 t, against the stock 90 in 9 tiles and 40 t. Players will beat it quickly. Either accept that (stock is the starter kit) or ship better stock designs after step 2.
- **Mass barely hurts:** the lean calibre-3 gun weighs 33 t and still tracks better than today's heavy gun. Tracking might need to depend on calibre, not just mass.
- **Gatling is weak** (about 48 damage per 2 s from 4×4 tiles). Give it flak and the anti-drone job.
- The Large class (32 tiles) is only used by rails so far.
- **Small guns have a tiny heat buffer** (found in the gun designer): a 3.2 t light gun is rated for 3.2 MJ, but one shot dumps 3.5 MJ. It spikes past rated heat on every shot and cools before the next one. Auto fire therefore fires whenever the gun is below rated heat (a spike over it is allowed). Rated heat might need a floor, or should count the heat a shot adds.

## 5. Decisions
| # | Question | Status |
| --- | --- | --- |
| 1 | Ammo | **Decided:** in cargo; magazines reload from it; rails fire slugs and use power instead of propellant. |
| 2 | Recoil | **Decided:** none. |
| 3 | Gun size | **Taylor's idea, drafted:** the rounds carry the size (calibre³), the gun sets the efficiency, the round type sets the effect. Cannon rounds include casing and powder; railgun rounds are slug only. Needs Taylor's OK on the numbers above. |
| 6 | Railgun | **Taylor:** just one weapon type. Its identity is one round at a time, a charge-up, and one fast, powerful shot. It has no monopoly on range. |
| 4 | Grid classes | **Decided:** capped by area, any shape: Small ≤ 16 cells (1 tile), Medium ≤ 144 (9 tiles), Large ≤ 512 (32 tiles). |
| 5 | Heat | **Leaning:** real and important; weapons can be pushed until meltdown. Law 11 is a proposal. |

Next: ChatGPT reviews this draft. After that comes step 2: compiled stock designs in the shipyard.
