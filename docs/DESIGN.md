# Salvage Space: rules in this build

The source of truth is the Claude Doc "DRIFT v2 questionnaire". This file is the short list of what the code does today.

## Ships
- Ships are grid blocks, 1 block = 10 m. A ship is one rigid body. Its hitbox is its squares.
- Enclosed gaps fill with hull automatically.
- Parts not connected to the pod break off as wrecks. With no pod, the biggest piece stays the ship.
- Ships never die. A ship with no working guns and no working thrust is **disabled**.

## Flight
- Near-Newtonian.
- Each thruster needs a clear exhaust lane to open space.
- Off-centre thrust spins the ship, and gyros fight that spin up to their strength.
- Flight assist brakes when there's no input and caps speed at 600 m/s. Warp ignores the cap.

## Power
- Sources:
  - reactors;
  - solar, which needs an open side;
  - generators, which burn fuel only when short;
  - batteries.
- When short, power feeds systems in priority order: shields, weapons, radiators, utility.
- Modes switch systems off:

| Mode | Off |
| --- | --- |
| Combat | nothing |
| Cruise | weapons |
| Charge | shields and weapons |
| Silent | everything |

## Heat
- Radiator efficiency depends on how many sides are open:

| Open sides | 1 | 2 | 3 | 4 |
| --- | --- | --- | --- | --- |
| Efficiency | ×1 | ×4/3 | ×5/3 | ×2 |

- A buried radiator gives nothing and is flagged as a problem. Powered radiators need power.
- Over 100% heat, guns and thrust run at half speed.

## Weapons
- The guns are gunL, gunH, gunF, rail, laser, missile and pd.
- Turrets can't fire through their own hull: the arc is shown in the builder.
- Tiers scale power by 1, 2, 3, 9, 10.
- Sliders keep damage per second roughly the same within a tier:
  - Damage↔Range (range costs up to 15% dps);
  - Cool↔Fast fire (costs heat);
  - Accurate↔Big burst (costs spread);
  - lasers have Close↔Far focus, with damage falling off away from the focus distance.
- Damage matrix:

| Damage type | vs shields | vs armour |
| --- | --- | --- |
| Laser | ×2 | ×0.5 |
| Kinetic | ×0.5 | ×1.25 |
| Blast | ×0 (ignores them) | ×0.75 |

- Missiles: the warhead stops on the shield, but the blast still hits blocks inside the radius.
- Weapon groups 1-3 each switch between Auto (fire at the nearest enemy) and Hold (fire when you press).

## Shields
- One pool, shaped like the ship's outline pushed out about 2 blocks. The slider trades wide for thin.
- At 0 HP the shield breaks. It stays down until 4 s pass with no hits, then regenerates.

## Warp
- Charge rate = drive rate minus enemy warp blockers in range.
- Hull hits drain the charge; shield hits don't.
- When full, the ship warps (900 m/s²) until you turn it off or reach the system edge.

## Stress scenario (shared with the Godot build)
- 50 station bricks, 25 per side, about 3000 m apart, seed 42.
- The AI closes to about 800 m and circles.
- Shot cap is 3000 projectiles.
