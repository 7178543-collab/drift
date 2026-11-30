# DRIFT component laws · draft 3.3

**Draft 3.3 · 2026-11-30.** Reference implementation and probes in
`tests/laws_check.py`. Numbers here tune the fictional DRIFT simulation.
Weapons assemble from components and their stats compile from the laws.
Ammo comes from cargo. Rounds carry calibre size. Grids cap by area and
weapons impart zero recoil. Draft 3.2 and 3.3 changes are marked below. Single-barrel laws are unchanged.

## 0. Units and footprint

| Quantity | Unit |
| --- | --- |
| Hull tile | 4 m |
| Weapon design cell | 1 m on a side, 4×4 cells to a hull tile |
| Duel tick | 1 s |
| Mass | Tonnes for components, kg for rounds |
| Energy | MJ, with one game power unit supplying one MJ per tick |
| Damage | 1 point per 0.1 MJ delivered |

Small, Medium and Large cover up to 16, 144 and 512 cells of bounding
rectangle area at any aspect ratio. A placed design is connected by shared
cell faces. Its hull footprint rounds each bounding dimension up to whole
hull tiles.

## 1. Core components (3.2)

| Component | t/cell | Use |
| --- | ---: | --- |
| Barrel | 0.30 | Straight band. Length is the number of columns and bore the number of rows (calibre 1–3). |
| Breech | 0.50 | Chemical chamber of calibre × calibre cells immediately behind the barrel. |
| Rail | 1.00 | Straight band replaces the barrel and breech on EM guns. Each metre can transfer up to 1.5 MJ. |
| Capacitor | 0.40 | Stores 2 MJ, accepts up to 0.5 MJ per tick from ship power. |
| Magazine | 0.35 | Each cell adds 20 L of feed buffer. It must fit at least one selected round per barrel (§3.14); the existing cargo refill rule is one round per tick. |
| Turret ring | 0.30 | Needs one ring cell per 4 t of fitted weapon mass, rounded up. With no ring, the mount is fixed. |
| Fire control | 0.25 | Improves turret accuracy with diminishing returns. Each cell draws 0.25 MJ per active tick. |
| Radiator | 0.15 | Sheds 0.5 MJ/s. |
| Frame | 0.25 | Needs at least 4 × calibre² × barrel count cells. Empty cells weigh nothing. |
| Launch tube / motor / warhead / seeker | 0.35 / 0.40 / 0.50 / 0.50 | Missile and bomb components. Each seeker reserves 0.25 MJ per in-flight guidance tick. |

Ship-level core parts are hull, armour, frame, drive, thruster, reactor,
battery and radiator. Ship mass includes fitted modules and ammo in cargo,
feed buffer or chamber. Transferring a round between those locations does
not change its mass contribution.

## 2. Rounds (3.2)

Each gun has one calibre, set by the width of each identical straight
barrel or rail band. Slug mass is positive and at most `10 kg × calibre³`. Chemical
propellant is at most `1.1 kg × calibre³` (1.1, 8.8 and 29.7 kg). Rail
slugs also have a lower bound of `0.25 kg × calibre³`.

A cannon round has a slug, powder and casing. Casing mass is half the
powder mass. The dense slug occupies `slug kg / 8` litres. Packed
powder and its case together occupy `powder kg` litres. The complete
cannon round weighs `slug kg + 1.5 × powder kg` and occupies
`slug kg / 8 + powder kg` litres. A rail round is only its slug. Use these
same quantities in cargo, feeds and loaded chambers. Cargo has mass and
volume limits.

Heavy slugs carry more momentum. Light slugs can extend range or reach the
penetration threshold, with the muzzle energy capped by the mount and round.
The gun's efficiency and round type determine the delivered damage.

| Type | Effect |
| --- | --- |
| Slug | Kinetic damage. Penetrates if fast enough. |
| AP | 0.75× damage and 2× penetration budget. |
| HE | Existing paper example uses up to 30% explosive filler, no penetration, and a blast over about one tile. The stock heavy gun example remains 90 kinetic + 29 blast. |

## 3. The laws

1. **Mass.** Sum component-cell masses for the weapon's dry mass. Dry mass
   sets the ring requirement and contributes to ship mass.
2. **Muzzle energy (3.2).** Chemical
   `E = charge × 4 × 0.40 × L/(L+3) × m/(m + charge/3)` MJ,
   for charge and slug mass in kg and barrel length `L` in metres.
   For rail, `v_max = sqrt(2 × A × L)`, where the draft game acceleration
   parameter `A = 32,000 m/s²`. Delivered energy is the least of
   `0.30 × charged bank MJ`, `1.5 × L` MJ, and
   `m × A × L / 1,000,000` MJ. All charged bank energy left after delivery
   becomes heat. Longer rails can reach higher speed at the cost of cells and mass.
3. **Speed.** `v = sqrt(2 × E × 1,000,000 / m)` m/s for E in MJ and m in kg.
4. **Damage.** Divide delivered MJ by 0.1 and multiply by round type.
   No damage falloff from drag.
5. **Penetration.** A slug at 800 m/s or above keeps going while both damage
   and momentum remain. Each hp passed consumes 100 N·s of its momentum
   budget. AP doubles that budget. The threshold is the same.
6. **Range.** At most one second of projectile travel, capped at 400 hull tiles.
7. **Rate of fire and rail chamber (3.2).** Chemical reload is
   `1 + calibre` ticks. A railgun moves one buffered round into its
   empty chamber on a load tick. Charging starts on the next tick.
   Each charge tick takes the minimum of bank energy still needed, bank
   input rate, and the ship power allocated to it after active control draw.
   An interrupted supply pauses accumulation. When the bank is full and
   the weapon's control power is available, it fires that one round,
   empties the chamber and drains the bank. The next load can start on
   the next tick. Charging costs are accounted for as power is drawn.
   With constant available charge power `p > 0`, the cycle is
   `1 + ceil(bank MJ / p)` ticks. An empty buffer or zero power can stall it.
8. **Ammo and feed (3.2).** Cargo stock is the source. A magazine can take
   one whole round from cargo per tick if its packed volume fits. The feeder
   passes that round to the weapon. A design is illegal if the magazine or
   any defined feed volume holds less than one complete round per barrel at the selected
   calibre and load (see §3.14). The current component set uses the magazine as the
   feed volume. Round mass and volume include casing per §2. The rail magazine
   may buffer multiple rounds, while the chamber is strictly one round.
9. **Power (3.2).** Chemical retains the compatibility shot draw
   `round(2 + 1.2 × slug kg)` pending the cargo-era loader pass.
   Rail bank draw follows law 7 and is charged once. Fire-control cells
   reserve 0.25 MJ each per active tick from the ship allocation. Seeker
   cells reserve 0.25 MJ each per guidance tick from the missile's power
   budget, in addition to the existing launch cost.
10. **Turrets and accuracy (3.2).** Use the centroid of the ring cells as
    the axis. For each fitted cell of mass `m_i` tonnes at distance `r_i`
    metres, add `m_i × (r_i² + 1/6)` to angular inertia `I`. The
    `1/6` term is the cell's own square inertia per unit mass. Under the
    same torque per ring cell, turn time grows with
    `sqrt(I / ring cells)`. Draft tracking signature is
    `2 + 2 × sqrt(I / ring cells)` in game units.
    Turret accuracy with `n` fire-control cells is
    `0.98 − (0.98 − base)/(1 + 0.5 × n)` where
    `base = max(0.30, 0.86 − mass/360)`. A fixed mount still relies
    on ship steering for aim and has no turret signature penalty.
11. **Heat (3.2).** Count occupied faces with orthogonally adjacent air
    reachable from outside. Open channels cool, while sealed voids and
    fictitious bounding-box edges contribute nothing. Cooling is
    `0.1 MJ/s × exposed faces + 0.5 MJ/s × radiators`.
    Each shot's baseline heat is source energy minus delivered muzzle energy.
    Rated capacity is the larger of `1 MJ/t × weapon mass` and
    `baseline shot heat / 1.8` so a legal cold gun gets one shot.
    Cool between events and evaluate output using pre-shot heat
    `h = heat / capacity`. Output is full through `h = 1` and falls
    linearly to half at `h = 2`. Add baseline heat and the lost output
    immediately. At or above twice rated capacity the shot resolves and
    the gun melts on that tick, releasing 10% of its stored heat into
    adjacent cells. Auto groups stop at rated heat unless in Push mode.
12. **Recoil.** None.
13. **Missiles and bombs (3.2).** Missile damage is 6 per warhead cell,
    range 240 m per motor cell, tracking signature `14 / seekers`,
    launch power `round cells + 1` and reload
    `ceil(1 + round cells/4)`. Seeker accuracy is
    `0.98 − 0.18/(1 + 1.25 × seeker cells)`, with guidance power
    overhead per law 9 and every seeker taking a design cell.
    Bombs remain warhead + fuse, lobbed by a short chemical barrel, with approximate blast radius
    `1.3 × sqrt(warhead cells)` tiles. Stock bomb is still uncompiled.

### 3.14. Multiple barrels (3.3)

- Each orthogonally connected group of barrel cells is one run. Each run
  must be a solid straight rectangle pointing toward the muzzle (+x).
  Edge-touching runs merge into one run, so distinct runs need separation
  by non-barrel space or cells. All runs must have the same calibre (1–3)
  and length, and no component can sit in front of a muzzle.
- A chemical run needs its own calibre × calibre breech immediately behind
  it. No extra breech cells. A railgun has exactly one rail run; chemical
  and rail runs cannot share a mount. All components must be connected.
- Magazine, turret ring, fire control, radiators and frame are shared.
  For `N` barrels, minimum frame cells are `4 × calibre² × N`. Ring cells
  (when fitted) are at least `ceil(total dry mass / 4 t)`. Cooling and
  tracking use the actual entire layout. Shared fire control is charged once.
- Per-round muzzle energy `E`, velocity, damage `d`, reload `every`,
  penetration and range are unchanged. Each barrel fires one round per
  cycle; this is one volley of `N × d` damage (per-round hit and penetration
  stats stay separate). Chemical shot power and baseline waste heat are
  `N` times their single-barrel values. Baseline heat per second is
  `N × single-round waste / every`; rated capacity is the greater of dry
  mass and total volley waste divided by 1.8. On a hot volley, the checker
  accounts for lost output from all N rounds in law 11.
- Round size is unchanged. Let `R = floor(mag cells × 0.02 m³ / round m³)`.
  The magazine holds `R` individual rounds and `floor(R/N)` complete
  volleys; the design is invalid if `R < N`. Partial volleys do not count
  as a full feed buffer. `magShots` in JS / `mag_shots` in Python means
  complete volleys (identical to rounds when N=1).
- Barrel count, calibre and length come from placed components, not a typed
  weapon-class or damage multiplier. The checker may accept a count for
  constructing a test fixture, then validates the actual layout.

Integration note: the compile-time rate assumes ammunition and power are
available. Law 8 currently specifies one cargo refill round per tick; a
six-barrel mount cycling every two ticks needs three rounds/tick for
indefinite firing. The live feed/reload behaviour and volley application of
hot-output losses need verification in the duel integration. This draft
does not silently change the cargo feed law or any balance constants.

## 4. Checker results (3.3)

Best sustained-fire packed turret at each calibre found by the checker
over barrel lengths 2–39 m, with the heaviest legal slug and full charge.

| Calibre | Barrel / box | Hull tiles | Mass | Damage / reload | DPS per tile | Range | Magazine / radiators |
| --- | --- | ---: | ---: | --- | ---: | ---: | --- |
| 1 | 3 m / 4×3 | 1 | 3.20 t | 8.5 / 2 s | 4.24 | 103 tiles | 1 / 1 cells |
| 2 | 14 m / 16×4 | 4 | 17.60 t | 111.9 / 3 s | 9.32 | 132 tiles | 1 / 9 cells |
| 3 | 17 m / 20×7 | 10 | 37.70 t | 389.6 / 4 s | 9.74 | 134 tiles | 4 / 30 cells |

The calibre-3 round is 63.45 L with casing, so three magazine cells fail
and four fit. Sustained heat is 19.96 MJ/s against 20.40 MJ/s of cooling.
The stock 32 m rail rejects a 0.001 kg slug. Its lightest legal slug
reaches 358 tiles and turns 29.74 MJ into heat at full charge.

The stock cannon and rail examples retain their cold-shot damage. The stock
rail takes five ticks with 7.5 MJ/tick allocated to charge and nine ticks
with 3.75 MJ/tick. Rail cadence, tracking and cooling need playtesting
after the JS port.

### Medium grid comparison (3.3)

Both use a 13×11 Medium design envelope, 6 m barrels, maximum legal slug
and propellant, a shared 12-cell magazine (240 L), and just enough fitted
radiators in these deterministic layouts to sustain baseline cooling.
Bounding-box dimensions, not the full empty grid, determine the footprint.

| Metric | Six calibre-1 barrels | One calibre-3 barrel |
| --- | ---: | ---: |
| Occupied bounding box | 12×11 | 13×11 |
| Hull tiles / dry mass | 9 / 27.15 t | 12 / 30.75 t |
| Radiator cells | 7 | 35 |
| Damage per round | 11.318 | 305.595 |
| Damage per volley | 67.910 | 305.595 |
| Cycle | 2 s | 4 s |
| Power per volley | 84 | 326 |
| Baseline heat / cooling (MJ/s) | 9.805 / 9.900 | 22.060 / 22.300 |
| Magazine rounds / full volleys | 102 / 17 | 3 / 3 |
| Nominal DPS | 33.955 | 76.399 |
| DPS per dry tonne | 1.251 | 2.485 |
| DPS per hull tile | 3.773 | 6.367 |

Python regression checker passes, including the unchanged single-barrel
probes and new multiple-run, breech, magazine, mount, heat and rail checks.
Both placed comparison layouts were independently compiled with GitHub
`src/laws.js` (`LAWS.compileLayout`), with no errors and matching displayed
stats. These are nominal values, not a full duel playtest.

## FOR TAYLOR

- Flak role, fuse and targets.
- Gatling balance and live multi-barrel feed throughput (compile-time law is now defined).
- HE filler, packaging and blast rules beyond the existing paper example.
