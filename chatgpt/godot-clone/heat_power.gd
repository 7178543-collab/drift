# HANDOFF → Claude: out-chatgpt/clone/heat_power.gd · ship heat, generation and battery accounting
extends RefCounted

const Tuning = preload("tuning.gd")
const Lanes = preload("lanes.gd")

# Units: power rates integrate over seconds to energy; fuel and heat are
# DRIFT units. Modules have {kind, rect, hp}, optional {enabled, heat_per_second}.
# Always supply each occupied hull block as a module, even if it has no role.
# Compiled stats are required for relevant modules: fuel {ramp_up, ramp_down},
# radiator {cooling}, battery {heat_per_energy}; output and capacity can
# override the stock defaults. Preserve module order between calls.
#
# state: {heat, fuel, batteries, generators}, where the latter dictionaries
# key by module index. Tick returns new state and hp_after; it does not mutate
# inputs. Empty state starts with cold reactors, empty capacitors and no fuel.
# thermal: {warning, meltdown, efficiency: Callable, meltdown_hp_per_second}.
# The curve takes current ship heat and returns a normalized efficiency.
static func step(state: Dictionary, modules: Array, load: float, seconds: float, thermal: Dictionary,
		charge_request: float = 0.0) -> Dictionary:
	assert(seconds > 0.0 and thermal.warning < thermal.meltdown)
	var heat := maxf(float(state.get("heat", 0.0)), 0.0)
	var fuel := maxf(float(state.get("fuel", 0.0)), 0.0)
	var efficiency := 1.0
	if heat > thermal.warning:
		efficiency = clampf(float(thermal.efficiency.call(heat)), 0.0, 1.0)

	var live_rects := []
	for part in modules:
		if float(part.hp) > 0.0:
			live_rects.append(part.rect)
	var exterior := Lanes.Exterior.new(live_rects)
	var hp: Array[float] = []
	var contributed: Array[float] = []
	var generators := {}
	var batteries := {}
	var capacity := {}
	var battery_order := []
	var fuel_order := []
	var nuclear := {}
	var solar_energy := 0.0
	var cooling := 0.0
	var spare_capacity := 0.0
	var previous_generators: Dictionary = state.get("generators", {})
	var previous_batteries: Dictionary = state.get("batteries", {})

	for index in range(modules.size()):
		var part: Dictionary = modules[index]
		hp.append(maxf(float(part.hp), 0.0))
		contributed.append(0.0)
		if hp[index] <= 0.0 or not part.get("enabled", true):
			if hp[index] > 0.0 and part.kind == "battery":
				batteries[index] = previous_batteries.get(index, 0.0)
			continue
		contributed[index] = maxf(float(part.get("heat_per_second", 0.0)), 0.0) * seconds
		match part.kind:
			"nuclear":
				var elapsed := clampf(previous_generators.get(index, 0.0), 0.0, Tuning.NUCLEAR_SPOOL_SECONDS)
				var output := float(part.get("output", Tuning.STOCK_NUCLEAR_POWER))
				var ramp_time := minf(seconds, Tuning.NUCLEAR_SPOOL_SECONDS - elapsed)
				var next := elapsed + ramp_time
				var spool_energy := output * (elapsed + next) * 0.5 * ramp_time / Tuning.NUCLEAR_SPOOL_SECONDS
				nuclear[index] = spool_energy + output * (seconds - ramp_time)
				generators[index] = next
			"solar":
				solar_energy += float(part.get("output", Tuning.STOCK_SOLAR_POWER)) * _exposure(exterior, part.rect) * efficiency * seconds
			"radiator":
				cooling += float(part.cooling) * _exposure(exterior, part.rect) * efficiency * seconds
			"fuel":
				fuel_order.append(index)
			"battery":
				var rect: Rect2i = part.rect
				var cap := float(part.get("capacity", Tuning.BATTERY_CAPACITY_PER_CELL * rect.get_area()))
				capacity[index] = cap
				batteries[index] = clampf(previous_batteries.get(index, 0.0), 0.0, cap)
				spare_capacity += cap - float(batteries[index])
				battery_order.append(index)

	battery_order.sort_custom(func(a: int, b: int) -> bool:
		return float(modules[a].heat_per_energy) < float(modules[b].heat_per_energy)
	)

	var demand := maxf(load, 0.0) * seconds
	var wanted := demand + minf(maxf(charge_request, 0.0) * seconds, spare_capacity)
	var available := solar_energy
	for index in nuclear:
		# Nuclear can charge idle capacitors without a fuel-charge request.
		var sent := clampf(demand + spare_capacity - available, 0.0, float(nuclear[index]) * efficiency)
		available += sent
		contributed[index] += float(nuclear[index]) - sent

	for index in fuel_order:
		var part: Dictionary = modules[index]
		var rated := maxf(float(part.get("output", Tuning.STOCK_FUEL_POWER)), 0.0)
		var rate := float(part.get("fuel_per_energy", Tuning.STOCK_FUEL_PER_ENERGY))
		assert(rate >= 0.0 and part.ramp_up > 0.0 and part.ramp_down > 0.0)
		var target := clampf((wanted - available) / (seconds * efficiency), 0.0, rated) if efficiency > 0.0 else 0.0
		var start := clampf(previous_generators.get(index, 0.0), 0.0, rated)
		var ramp := float(part.ramp_up) if target >= start else float(part.ramp_down)
		var ramp_time := minf(seconds, absf(target - start) / ramp)
		var finish := move_toward(start, target, ramp * ramp_time)
		var energy := (start + finish) * 0.5 * ramp_time + finish * (seconds - ramp_time)
		var exhausted := rate > 0.0 and energy * rate >= fuel
		if exhausted:
			energy = fuel / rate
		fuel = maxf(0.0, fuel - energy * rate)
		generators[index] = 0.0 if exhausted else finish
		available += energy * efficiency

	var balance := available - demand
	for index in battery_order:
		var stored := float(batteries[index])
		var moved := clampf(balance, -stored, float(capacity[index]) - stored)
		batteries[index] = stored + moved
		balance -= moved
		contributed[index] += absf(moved) * float(modules[index].heat_per_energy)

	var heat_made := 0.0
	for amount in contributed:
		heat_made += amount
	var radiated := minf(heat + heat_made, cooling)
	heat += heat_made - radiated

	var damaged := []
	if heat >= thermal.meltdown:
		var hottest: Array[int] = []
		for index in range(hp.size()):
			if hp[index] > 0.0:
				hottest.append(index)
		hottest.sort_custom(func(a: int, b: int) -> bool:
			if contributed[a] == contributed[b]:
				return a < b
			return contributed[a] > contributed[b]
		)
		var budget := maxf(float(thermal.meltdown_hp_per_second), 0.0) * seconds
		for index in hottest:
			if budget <= 0.0:
				break
			var damage := minf(hp[index], budget)
			hp[index] -= damage
			budget -= damage
			damaged.append({"index": index, "damage": damage})
			if hp[index] <= 0.0:
				generators.erase(index)
				batteries.erase(index)

	return {
		"state": {"heat": heat, "fuel": fuel, "batteries": batteries, "generators": generators},
		"hp_after": hp,
		"efficiency": efficiency,
		"radiated_per_second": radiated / seconds,
		"delivered": demand + minf(balance, 0.0),
		"unserved": maxf(-balance, 0.0),
		"excess": maxf(balance, 0.0),
		"meltdown_hits": damaged,
	}

static func _exposure(exterior: Lanes.Exterior, rect: Rect2i) -> float:
	return Tuning.EXPOSURE[mini(3, exterior.exposed_sides(rect))]
