# DRIFT station and big-ship ladder

HANDOFF → Claude · Station classes, movement, warp, berths and repair options

Design draft based on `docs/scale.md` and `docs/laws.md` at `3de5479`.
One hull tile is 4 m and the estimates below use one-second simulation ticks.
The current shipyard's two-second estimates should convert rates by elapsed
time. Coefficients and mass ranges below are proposed balance inputs.

## 1. Hull ladder

Stations are built hulls. Their docks, yards, refineries and drives are fitted
parts. A station can reposition under drive or thruster power. City Station
is the proposed hard cap for a single hull, using Taylor's 240×100 target.

| Class | Build grid | Occupied slot cap | Typical loaded mass | Role |
| --- | --- | ---: | ---: | --- |
| Capital | 100×36 | 1,800 | 4.3–16.2 kt | Mobile freight train, carrier or heavy service ship. Included as the baseline. |
| Outpost | 144×60 | 4,320 | 10.4–38.9 kt | A relocatable refinery, depot or repair yard with a few berths. |
| City Station | 240×100 | 12,000 | 28.8–108 kt | A trading and industrial hub with separate hangars, fabrication lines and a shipyard. Relocation takes coordination. |

The slot cap is half the build rectangle. Compute mass from installed part
mass, the existing 2 t of hull per occupied slot, and actual cargo, fuel
and stowed ships. The ranges assume 60–90% cap usage, 2–6 t of fitted parts
per occupied slot (frame-to-armour densities), and 0–25% extra loaded mass.
These are planning ranges. A light Outpost can weigh less than a dense Capital.
The examples below use 75% cap usage, 4 t of parts per occupied slot and a
payload equal to 25% of dry mass.

## 2. Sublight movement

Use the existing actuator layout to resolve net thrust and torque. Apply
`a = net force / loaded mass` and `angular acceleration = net torque /
moment of inertia`. Cargo and stowed craft contribute at their fitted
locations. Wide banks near the ends of a station produce more turn torque,
but braking still requires properly oriented thrusters. Coasting spends no
propulsion fuel. Hotel loads, generators, steering and corrective burns
add to the bill.

Draft force calibration is one kN per thrust point. Using the current
parts as anchors, a main drive gives 60 kN at one fuel unit per two seconds
and an RCS block gives 22 kN at half a fuel unit per two seconds. Integrate
the actual thrust of each bank over time. Main drives spend one fuel per
120 kN·s, RCS one per 88 kN·s. For a straight acceleration to speed
`v` and a stop using RCS, impulse in each leg is `M × v` kN·s for
`M` in tonnes and `v` in m/s. This makes fuel scale with loaded mass even
when a builder fits more engines to shorten the burn.

| Class | Reference loaded mass | Drives / braking blocks | Reach 20 m/s / brake to rest | Propulsion fuel per move | 100-unit tanks |
| --- | ---: | ---: | ---: | ---: | ---: |
| Capital | 10,125 t | 23 / 23 | 147 s / 400 s | 3,989 | 40 |
| Outpost | 24,300 t | 54 / 54 | 150 s / 409 s | 9,573 | 96 |
| City Station | 67,500 t | 150 / 150 | 150 s / 409 s | 26,591 | 266 |

The benchmark fits one drive and one braking block per 60 occupied tiles,
rounded up. It assumes both banks can fire at full effective thrust. The
cost is the straight-line lower bound before turns and facility loads.
The City example needs 300 exposed actuator positions and 266 tank tiles
just for this move. Fitting banks this large may require open drive channels
along the hull. Test nozzle clearance before budgeting around full thrust.
Keep the station's service and relocation modes distinct in the UI. Show
braking distance, fuel to stop and whether the departure burns would
interrupt docks or production. A depleted station still coasts and can
receive a tow.

## 3. Built warp drive

A warp assembly uses contiguous 2×2 field blocks connected to a controller,
ship power and fuel. Every active block contributes four filled tiles.
For `N` active tiles, dry module mass is `5N t` plus the normal hull
structure, field lift is `75N t`, capacitor capacity is `4N MJ`, and
input is limited to `0.75N MJ/s`. These are draft station-drive laws.
The smallest assembly is 2×2, 20 t dry, with 300 t of rated lift. Larger
fixtures follow the same scaling. Only linked, working blocks contribute.

Let `D` be route distance in standard lane units and `M` the current
total warp mass in tonnes. A one-lane jump preserves the existing
`ceil(M / 20)` fuel anchor. Longer routes feed the field for longer.

- **Charge energy** is `E = M × (0.02 + 0.005D) MJ`. The first term
  forms the field and the second sustains it over the route.
- **Field fuel** is `ceil(M × D / 20)` units. Generator fuel to supply
  the electrical charge is accounted for separately if generators supply it.
- **Charge time** is `max(5, ceil(E / P))` seconds at constant usable power
  `P`, the lower of available ship power and the array input limit.
  The five-second minimum lets the field settle. With variable supply,
  integrate energy each tick and pause charging when supply drops to zero.
- **Range** is the smaller of `(4N/M − 0.02) / 0.005` lane units
  and `20 × available field fuel / M`. Clamp at zero and check actual
  charted destinations. Departure requires `M ≤ 75N`, sufficient fuel,
  a full charge for that route and clear exterior berths.

| Reference fit | Field size | Dry module mass | Input cap | Lift | One-lane charge / fuel | Charge time at full / quarter input | Energy-limited range |
| --- | --- | ---: | ---: | ---: | --- | --- | ---: |
| Capital | 14×10 | 700 t | 105 MJ/s | 10,500 t | 253 MJ / 507 fuel | 5 / 10 s | 7.1 lanes |
| Outpost | 20×18 | 1,800 t | 270 MJ/s | 27,000 t | 608 MJ / 1,215 fuel | 5 / 9 s | 7.9 lanes |
| City Station | 32×30 | 4,800 t | 720 MJ/s | 72,000 t | 1,688 MJ / 3,375 fuel | 5 / 10 s | 7.4 lanes |

Reference masses already include the field. Once a fit is built, reweigh
after adding generation, tanks, fuel and stowed craft. A full tank or a
newly stowed hauler can tip a marginal fit over lift or range. At departure,
revalidate mass, fuel, berths and available field blocks together. Lock
berth and transfer changes while committing the jump. If an interlock
fails, keep the station in place and spend no field fuel.

## 4. Dock, stow, launch and recover

- **External docking collar.** A fitted collar and clear approach let the
  station berth and service an intact craft outside. Size its clamps by
  the force they can hold at the proposed repositioning acceleration.
  A latched craft adds mass and inertia to the coupled sublight assembly.
  Any occupied exterior collar blocks station warp, even on a tethered
  craft that fits the field lift.
- **Enclosed hangar.** Craft must physically clear the door and fit an
  unoccupied cradle at their actual occupied bounding dimensions.
  An `L×W` clear bay takes an `(L+2)×(W+2)` reservation with a
  one-tile service rim. Count the reserved bay footprint against the slot
  budget. Start with rim hardware at 2 t per rim tile plus installed
  doors, cradles and actuators, and charge hull structure only on actual
  structural tiles. The internal facility mass follows its built parts.
  A legacy 6×4 hangar advertises that clear craft footprint. For new bays,
  a 10×5 clear cradle takes 12×7 on the plan and a 28×11 cradle takes 30×13.
- **Mass and state.** A fully secured craft adds its loaded mass once to
  station movement and warp. Cargo transferred from its hold changes the
  location of the mass, with no double counting. During launch or
  recovery the door, handling lane and cradle are reserved and that bay
  interlocks warp until the craft is secured or clear. Transfer control of the craft's motion when it locks to the cradle
  or clears the station. Abort leaves it in its previous secured state or as free flight
  if already released. Keep clamps and bay state visible to the helmsman.
- **Handling time.** Use a handling lane `d = 4 × (L+2)` metres and let
  bay actuators accelerate and brake the craft from rest to rest.
  With `n` equivalent 22 kN blocks, use the weaker direction's
  `a = 22n / M_craft`. At a draft safety cap of 4 m/s, transit is
  `2 sqrt(d/a)` if the craft cannot reach the cap in the lane.
  Otherwise it is `d/4 + 4/a`. Add five seconds total for the door and
  clamp cycle, then round up to a tick. A 100 t craft in a 6×4 clear bay
  with one block takes 30 s, a 150 t shuttle in a 10×5 bay with two takes
  31 s, and a 1,000 t frigate in a 28×11 bay with four takes 79 s.
  Recovery starts at the captured, velocity-matched point. Approach,
  queueing and departure after release are outside those timings.
  Independent bays can run in parallel if their exit lanes are clear.

## 5. Repair drones · two options

Both options repair living attached parts. Replacing missing parts stays a
yard job. The fleet column is an option for Taylor and can coexist with the
current self-repair part if he wants both.

| | A · Internal self-repair bay | B · Fleet repair craft |
| --- | --- | --- |
| What flies | No separate ship entity. The fitted bay services its own hull. | A tiny built ship with manoeuvring, power, radio, repair head, hold and fuel. It uses the launch/recovery rules above. |
| Repair and cargo | Each powered bay starts with the prototype's 3 HP/s throughput and patches the lowest remaining HP fraction first. For a supplies-based version cap by available material and pump power. | One in-contact head uses the same throughput law. Flight and transit reduce actual duty cycle. It carries its own supply and must return to refill. A damaged link can pause the job or order a return. |
| Rough fit and stats | Current 2×2 part, 16 t module plus 8 t hull, 2 power in the prototype. Draft power calibration is 2 MJ/s per working head at 3 HP/s. | Example 4×4 grid, 8-slot cap, seven one-tile parts. Using 3 t RCS, 5 t battery, 3 t hold, 3 t radio, 8 t repair head, 4 t tank and 2 t frame gives 42 t with hull before supplies. Maneuvering acceleration is `22 / loaded tonnes` m/s² for one clear thruster. A 40 MJ battery supports up to 20 s at 2 MJ/s before radio and other draws. |
| Limits | Host power, cargo and bay survival. No cross-ship repair. Brownout pauses work. | Each active craft needs a control link, a recovery berth and independent power. Jammed, destroyed, stranded or mid-recovery craft stop delivering repair. Use link bandwidth and free landing slots to limit the group. |
| Trade-off | Cheaper to build and operate in play, with clear feedback and little micromanagement. Repairs stay within the hull. | Enables escort and rescue jobs, with visible repair paths and flight risk. Adds collision, recovery, resupply and command complexity. |

Proposed shared rule is `repair HP/s = min(heads × 3, available pump MJ/s
÷ (2/3), available material kg/s ÷ 0.2)`. The head is the rate limit and
0.2 kg/HP is a draft material coefficient. A nominal head doing 60 HP of
work would consume 12 kg and 40 MJ. Apply material only to HP actually
restored. Idle link and recovery costs are additional.

## FOR TAYLOR

1. Confirm City Station at 240×100 as the final single-hull cap.
2. Is the Outpost relocation benchmark of roughly 9 minutes and 9,600 fuel
   in the right ballpark for a loaded station?
3. Should relocations suspend all industrial queues, or can spare power
   and crew keep some work running during burns and warp charge?
4. Should fleet repair craft accompany the existing self-repair bay, replace
   it later, or stay deferred? Should either option run under fire?
5. Should a partially filled array retain charge after a canceled route
   for a retry with the same load, or bleed it off in a safe discharge?
