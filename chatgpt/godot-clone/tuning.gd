# HANDOFF → Claude: out-chatgpt/clone/tuning.gd · sourced values and explicit tuning inputs
extends RefCounted

# Frozen at 82d5010. Rates from the prototype's one-second tick.
const METRES_PER_TILE := 4.0
const STOCK_NUCLEAR_POWER := 25.0
const NUCLEAR_SPOOL_SECONDS := 10.0 # direction.md §5
const STOCK_FUEL_POWER := 6.0
const STOCK_FUEL_PER_ENERGY := 0.1 / STOCK_FUEL_POWER
const BATTERY_CAPACITY_PER_CELL := 40.0
const STOCK_SOLAR_POWER := 1.0
const EXPOSURE := [0.0, 0.33, 0.66, 1.0] # direction.md §5
const STOCK_ARMOUR_HP := 40.0
const STOCK_LIGHT_ROUND := 6.0 * 2.0 / 10.0
const STOCK_HEAVY_ROUND := 30.0 * 3.0
const STOCK_RAIL_ROUND := 90.0
const STOCK_BOMB_RADIUS := 4.5
const STOCK_BOMB_DAMAGE := 70.0
const CONTACT_RANGE_MULTIPLIER := 2.0 # direction.md §12, approximate target
const LOCK_RANGE_FRACTION := 1.0 / 3.0 # direction.md §9, approximate target

# Numerical tolerance for comparing angles, distinct from gameplay tuning.
const ANGLE_EPSILON := 1.0e-9

# Missing from the frozen build. Supply these through the rule APIs after tuning.
# Heat: warning and meltdown lines, efficiency curve, meltdown HP/s, fuel ramp rates,
# radiator output by size, and battery heat per unit moved by size.
# Damage: ideal range, near/far falloff widths and beam/blast width penalty.
# Sensors: strength by module and maximum position error by observer.
