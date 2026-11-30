# DRIFT component laws · draft 3.4

**Draft 3.4 · 2026-11-30.** Reference implementation and probes in
`tests/laws_check.py`. Numbers here tune the fictional DRIFT simulation.
Weapons assemble from components and their stats compile from the laws.
Ammo comes from cargo. Rounds carry calibre size. Grids cap by area and
weapons impart recoil by projectile momentum. Draft 3.2–3.4 changes are marked below. Single-barrel ballistic and electrical laws remain unchanged pending the separate shell balance decision. Section 5 is a stock-calibrated proposal for propulsion and power components.

## 0. Units and footprint

| Quantity | Unit |
| --- | --- |
| Hull tile | 4 m |
| Component design cell | 1 m on a side, 4×4 cells to a hull tile |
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
12. **Recoil (3.4).** A projectile gives the firing ship an impulse opposite
    its shot direction: `J = slug kg × muzzle m/s` N·s. For ship mass
    `M` in tonnes, `Δv = -J/(1000 M) × unit_shot_direction` m/s, or
    divide again by 4 for the duel's tiles/s. Apply once per actually fired
    round (not per hit); a volley of N identical rounds has scalar total
    impulse `N J`, with actual vector sum if shot directions differ.
    The current duel uses nominal compiled muzzle speed and slug mass,
    not damage, casing, propellant, or target armour; no separate gas impulse
    or rotational recoil is modelled. Stock light-gun bursts divide one
    compiled round's impulse over the ten simulated rounds. Rail uses the
    same momentum law. Missiles/bombs without a compiled slug do not get
    a new recoil model here. Do not double-count recoil on volley and round.
    Checker fields: `impulse_round`, `impulse_volley` (N·s), `dv_100t`
    (m/s per volley, same shot direction).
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

### Recoil probes (3.4)

| Design | Impulse per round (N·s) | Impulse per volley (N·s) | Δv on 100 t (m/s/volley) |
| --- | ---: | ---: | ---: |
| Stock light cannon (law) | 2857.033 | 2857.033 | 0.028570 |
| Stock heavy cannon (law) | 20434.165 | 20434.165 | 0.204342 |
| Stock rail | 13234.047 | 13234.047 | 0.132340 |
| Six-barrel Medium comparison | 4757.799 | 28546.797 | 0.285468 |
| Single-calibre-3 Medium comparison | 128460.586 | 128460.586 | 1.284606 |

### Shell balance candidate (3.4, not active)

Task A review recommends the minimal powder-linked electrical cost floor
`max(round(2+1.2×slug kg), round(2+3.4×actual charge kg))` per chemical
round, using floor(x+0.5) for round. Multiply by N for volley. It retains
stock heavy law draw of 30 and preserves ballistics. See the separate
shell balance review for unchanged starter recipe comparisons. The checker
includes a candidate-only helper and tests; the active compiler still uses
law 9 above. The coefficient 3.4 and the earlier multi-barrel cadence
change are not approved or applied. No new heat term for the electrical
budget floor is assumed.

## 5. Propulsion and power components (3.4 draft for approval)

These are proposed **game** calibration laws, not engineering specifications.
Like weapons, each module is built from placed 1 m cells; there is no typed
mass, thrust, generation or capacity override. `compile_component` in the
Python checker is the reference for the JS port. The seven stock `PARTS`
entries in `index.html` are the calibration targets, not new balance targets.

### 5.1. Units, layout and placement

- Section 0 applies. All modules use a connected orthogonal layout, Small
  ≤16, Medium ≤144, Large ≤512 bounding-box cells, with no separate aspect
  ratio cap (ship fit is a separate check). Empty cells contribute no mass.
  The class is the smallest cap containing the bounding box; a selected
  larger editor class is allowed. No mixing functional cells of different
  module families. Every listed functional cell type for a family is required;
  shared `frame` and `rad` are optional in any family.
- For shipyard integration use the existing custom-part convention in
  `registerGuns`: first ceil each bounding dimension /4; then round each
  dimension greater than one up to an even integer. The bounding rectangle
  occupies that entire hull footprint, including its padding; padding adds
  no dry mass. This does not retroactively change the raw tile-area results
  reported by the weapon checker in §4. Stock 4×4 and 8×8 cell designs fit
  1×1 and 2×2 hull tiles respectively.
- Propulsion `thrust` and `rcs` are the existing **game force ratings**, not
  newtons; the existing flight solver, scales, crew and boost remain the
  authority for flight. `burn` is **electrical MJ per active tick** (the duel
  subtracts it from the power pool); it is not tank fuel. No new propellant
  consumption is assumed for drives or thrusters. `gen` is MJ/tick, `store`
  is MJ, `fuel` is the existing abstract fuel units/tick, `fuelcap` is abstract
  fuel units. No fuel-to-kg or fuel-to-MJ conversion is defined in the sources.
  Mass here is fitted module dry mass; do not silently add a fuel mass law.
- An exhaust face counts for a port in direction d only if a straight ray
  from the adjacent cell exits the design bounding rectangle without crossing
  occupied cells. Bent cooling channels are not exhaust channels. Count
  each eligible port face once in its direction. Nozzle exhaust is toward
  -x for a drive, force toward +x. RCS exhaust can point any of the four
  cardinal ways; the selected force is opposite the exhaust. On ship
  placement mask blocked sides against the full hull footprint and map
  directions through the part orientation if rotation is supported. A drive
  needs its rear clear, RCS at least one clear supported side. Solar requires
  an outer edge (at least one clear hull side). Other modules can be internal.
  The isolated compiler defaults to clear sides; `open_sides` supplies the
  ship placement mask. Never multiply an omni RCS rating by number of open
  sides: it supplies full thrust one way at a time.

### 5.2. Cell catalogue

Symbols below are local to their own component family. Counts are denoted
`C`, `F`, etc. Mass is the sum of all occupied cell masses in tonnes.

| Family | Cell types (symbol: t/cell) | Function |
| --- | --- | --- |
| Main drive | C drive_core: 0.75; N drive_nozzle: 0.50; F drive_frame: 0.50 | Actuator, rear exhaust, load-bearing frame |
| Manoeuvring thruster | C rcs_core: 0.25; P rcs_port: 0.125; F rcs_frame: 0.125 | Actuator, directional exhaust, frame |
| Fuel generator | C gen_core: 0.25; S gen_service: 0.25; F gen_frame: 0.1875 | Converter, fuel delivery/control, frame |
| Nuclear reactor | C nuke_core: 1.00; S nuke_shell: 0.75; X nuke_exchanger: 0.375 | Core, containment, heat exchanger |
| Solar panel | P solar_cell: 0.125 | Collecting surface |
| Battery | B battery_cell: 0.375; U battery_bus: 0.125 | Storage, bus |
| Fuel tank | T tank_cell: 0.25; S tank_shell: 0.25 | Storage, pressure shell |
| Shared | rad: 0.15; frame: 0.25 | Optional radiator, structural spacer; no direct output |

### 5.3. Nominal output laws

Every term below is a placed-cell count or open-face count. The `min`
terms are bottlenecks: unbalanced extra cores or support cells still add
mass and footprint but do not improve rated output past the limiting term.
Nominal values are before thermal or ship-placement limits.

| Family | Output and consumption at full load | Waste heat (MJ/s) |
| --- | --- | --- |
| Drive | `thrust=min(7.5 C, 15 N_left, 15 F)`; `burn=thrust/60` | `0.25 burn` |
| RCS | `R_d=min(2.75 C, 22 P_d, 5.5 F)` for each direction d; `rcs=max(R_d)`; `burn=0.5 rcs/22` | `0.25 burn` |
| Fuel generator | `gen=6 min(C/32,S/16,F/16)`; `fuel=0.1(gen/6)` | `0.5 gen` |
| Nuclear | `gen=25 min(C/32,S/16,X/16)`; `fuel=0.02(gen/25)` | `0.5 gen` |
| Solar | `gen=P/16`; no fuel | `0.25 gen` |
| Battery | `store=40 min(B/12,U/4)`; no generation/fuel | 0 |
| Fuel tank | `fuelcap=100 min(T/12,S/4)`; no generation/fuel | 0 |

Here N_left and P_d count clear straight exhaust faces, not all port cells.
Reject a propulsion layout with zero usable nominal exhaust. The RCS scalar
is the best direction; retain the full directional array for the solver.
For partial thrust/directional output, scale draw and heat in proportion
to actual output relative to the nominal best rating. No drive/RCS fuel
is charged in this draft. The generator and reactor use their existing
abstract fuel resource at the shown nominal rates, without double-charging
power. Fuel accounting is a separate integration task: the current duel
checks for tanks when adding generator output, but does not consume a
running fuel inventory at the documented per-tick rates yet. A future
resource loop must debit once per tick and suppress generation when starved.
Solar light factor `s` is supplied by the world in [0,1], default 1 for
calibration, so available output is `gen × s` on an outer edge and zero
otherwise. No new distance law; the world model owns s. Battery and tank
are capacity modules only: no new charge/discharge limits, storage leakage,
fuel mass conversion or passive heat are introduced. Enforce capacity and
available inventory when those systems are wired. A destroyed nuclear
module retains the stock explosion flag; blast magnitude and radius are not
newly specified here and need an explicit separate rule if missing in code.

### 5.4. Cooling and sustained rating

Use law 11's exterior-air flood fill on the design layout. Let `e` be
exposed occupied cell faces. Rated cooling is
`0.10 e + 0.50 rad + 0.60 X` MJ/s (X is nuclear heat exchanger count,
zero for all other families). Exchangers include an integrated heat rejection
allowance like radiator cells, even when within the design rectangle. This
uses the same isolated-module cooling abstraction as the gun designer; hull
padding or adjacent modules do not introduce an additional cooling bonus.

For full available output heat H and cooling Q, steady duty fraction
`f=min(1,Q/H)` when H>0, otherwise f=1. Return rated output and steady
output separately (`sustained_gen`, `sustained_exhaust`); an undercooled
module is legal but cannot supply its full rating indefinitely. In the
isolated preview use the nominal full-load H; solar scales H with light
and exposure. Mask blocked propulsion directions, and scale fuel, power
consumption and heat proportionally to actual delivered fraction, not
rated output when idle. For an available propulsion direction with less
output than the best direction, its own heat is `H × R_d/rcs`; use that
heat when integrating actual duty. The reference checker reports a
conservative common sustained fraction based on the best nominal direction;
this is a lower bound for weaker available directions. No new transient
thermal storage, meltdown or overdrive law for these components yet; the
ship integration should use the conservative sustained rating initially.
Weapons retain their separate law 11 thermal state. Heat coefficients are
fictional calibration values pending approval, not derivations from real
thrust or fuel chemistry. All stock layouts can sustain full rated output
in the isolated model.

### 5.5. Stock layouts and calibration checks

Read rows left-to-right and top-to-bottom; each character is one cell.
Repeated rows are compact notation, not a different cell size. These
recipes are data in `STOCK_COMPONENT_ROWS`, not special cases in the compiler.

| Family | Exact layout rows | Footprint | Mass (t) | Rating | Heat / cooling (MJ/s) |
| --- | --- | --- | ---: | --- | ---: |
| Drive | `NCCF` ×4 | 1×1 | 10 | thrust 60, burn 1 | 0.25 / 1.6 |
| RCS | `FPCF`, `CCCP`, `PCCC`, `FCPF` | 1×1 | 3 | rcs 22 each available direction, burn 0.5 | 0.125 / 1.6 |
| Fuel generator | `SSSSSSSS` ×2, `CCCCCCCC` ×4, `FFFFFFFF` ×2 | 2×2 | 15 | gen 6, fuel 0.1/tick | 3 / 3.2 |
| Nuclear | `SSSSSSSS` ×2, `CCCCCCCC` ×4, `XXXXXXXX` ×2 | 2×2 | 50 | gen 25, fuel 0.02/tick, explosion flag | 12.5 / 12.8 |
| Solar | `PPPP` ×4 | 1×1 | 2 | gen 1 at full light and edge | 0.25 / 1.6 |
| Battery | `BBBB` ×3, `UUUU` | 1×1 | 5 | store 40 | 0 / 1.6 |
| Fuel tank | `TTTT` ×3, `SSSS` | 1×1 | 4 | fuelcap 100 | 0 / 1.6 |

All seven match stock `index.html PARTS` exactly for the listed fields.
The checker also tests blocked drive/RCS faces, no internal solar, partial
light, invalid class and cell types, disconnected and oversized layouts,
and increased mass/cooling with radiators. Doubling the stock generator
side by side produces 12 rated MJ/tick and 30 t, but only 4.8 MJ/s of
perimeter cooling against 6 MJ/s heat; 9.6 MJ/tick sustained. Radiators
can recover the lost duty at the cost of cells/mass. No free scale-up.
The port must preserve decimal values internally and not round small fuel
rates to zero. JS parity and live integration tests are still required.

### 5.6. Scope and pending approval

The section 5 laws are a complete draft proposal calibrated to stock values.
Taylor must approve the new cell mixes, bottleneck coefficients, abstract
heat coefficients and duty derating before they become live balance rules.
No existing drive ratings, flight scales, fuel/tank economy, battery rates,
blast geometry, or starter gun recipes are changed by this document alone.
Custom propulsion/power designer, shipyard registration, directional
solver integration, fuel bookkeeping and live heat/power tests belong to
Claude. Warp remains outside this batch.

## FOR TAYLOR

- Flak role, fuse and targets.
- Gatling balance and live multi-barrel feed throughput (compile-time law is now defined).
- HE filler, packaging and blast rules beyond the existing paper example.

- Approve or revise the proposed shell electrical floor (3.4 MJ/kg of actual charge).
- Approve section 5 component cell mixes, coefficients, cooling/derating and exposure rules. No new tank fuel mass, storage rate or explosion magnitude is assumed.
