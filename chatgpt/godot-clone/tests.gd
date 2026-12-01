# HANDOFF → Claude: out-chatgpt/clone/tests.gd · fixed ships and exact expected rule outputs
extends SceneTree

const Tuning = preload("tuning.gd")
const Heat = preload("heat_power.gd")
const Lanes = preload("lanes.gd")
const Damage = preload("damage.gd")
const Sensors = preload("sensors.gd")
const EPSILON := 0.00001

var failures := 0
var checks := 0

func _initialize() -> void:
	_power()
	_lanes()
	_damage()
	_sensors()
	print("DRIFT rules: %d/%d checks passed" % [checks - failures, checks])
	quit(1 if failures else 0)

func _check(label: String, got: Variant, expected: Variant) -> void:
	checks += 1
	var matches: bool = got == expected
	if expected is float and (got is float or got is int):
		matches = absf(float(got) - expected) < EPSILON
	if not matches:
		failures += 1
		push_error("%s: got %s, expected %s" % [label, got, expected])

func _part(x: int, y: int, hp: float = Tuning.STOCK_ARMOUR_HP, kind: String = "hull") -> Dictionary:
	return {"rect": Rect2i(x, y, 1, 1), "hp": hp, "kind": kind}

func _power() -> void:
	# The numeric thermal and ramp inputs here are synthetic fixture values.
	var thermal := {"warning": 200.0, "meltdown": 300.0, "meltdown_hp_per_second": 5.0,
		"efficiency": func(_heat: float) -> float: return 0.5}
	var ship := [_part(0, 0, 40.0, "nuclear")]
	var first := Heat.step({}, ship, 0.0, 10.0, thermal)
	_check("linear spool produces 125 energy across 10 s", first.state.heat, 125.0)
	_check("online nuclear spool clock", first.state.generators[0], 10.0)
	var second := Heat.step(first.state, ship, 10.0, 2.0, thermal)
	_check("nuclear constant output supplies the load", second.delivered, 20.0)
	_check("unused nuclear output becomes heat", second.state.heat, 155.0)
	ship[0].enabled = false
	var dark := Heat.step(second.state, ship, 0.0, 1.0, thermal)
	_check("switch-off clears the spool clock", dark.state.generators.has(0), false)

	var gen := _part(0, 0, 40.0, "fuel")
	gen.merge({"ramp_up": 3.0, "ramp_down": 3.0})
	var ramp := Heat.step({"fuel": 1.0}, [gen], 6.0, 1.0, thermal)
	_check("fuel ramp average output", ramp.delivered, 1.5)
	_check("linear fuel burn at partial output", ramp.state.fuel, 0.975)
	_check("fuel ramp unserved", ramp.unserved, 4.5)
	var empty := Heat.step({"fuel": 0.01}, [gen], 6.0, 1.0, thermal)
	_check("fuel starvation caps output", empty.delivered, 0.6)
	_check("empty tank clears generator rate", empty.state.generators[0], 0.0)

	var battery := _part(1, 0, 40.0, "battery")
	battery.heat_per_energy = 0.2
	ship = [_part(0, 0, 40.0, "nuclear"), battery]
	var charged := Heat.step({"generators": {0: 10.0}}, ship, 5.0, 1.0, thermal)
	_check("surplus into capacitor", charged.state.batteries[1], 20.0)
	_check("battery charge heat", charged.state.heat, 4.0)
	ship[0].enabled = false
	var spent := Heat.step(charged.state, ship, 15.0, 1.0, thermal)
	_check("capacitor discharge energy", spent.delivered, 15.0)
	_check("remaining charge", spent.state.batteries[1], 5.0)
	_check("battery discharge heat", spent.state.heat, 7.0)

	var rad := _part(1, 0, 40.0, "radiator")
	rad.cooling = 12.0
	var solar := _part(0, 1, 40.0, "solar")
	ship = [_part(0, 0), rad, solar]
	var cold := Heat.step({"heat": 15.0}, ship, 2.0, 2.0, thermal)
	_check("three exposed sides, heat available limits radiation", cold.radiated_per_second, 7.5)
	_check("three exposed sides, full solar power", cold.delivered, 2.0)
	ship.append(_part(1, 1))
	var cool := Heat.step({"heat": 100.0}, ship, 2.0, 1.0, thermal)
	_check("two sides cool at 66 percent", cool.radiated_per_second, 7.92)
	_check("two sides generate at 66 percent", cool.delivered, 0.66)
	ship.append(_part(2, 0))
	var one_side := Heat.step({"heat": 100.0}, ship, 2.0, 1.0, thermal)
	_check("one side cools at 33 percent", one_side.radiated_per_second, 3.96)
	rad.hp = 0.0
	_check("destroyed radiator has no cooling",
		Heat.step({"heat": 100.0}, ship, 2.0, 1.0, thermal).radiated_per_second, 0.0)

	var cooler := _part(0, 0)
	cooler.heat_per_second = 2.0
	var hotter := _part(1, 0, 3.0)
	hotter.heat_per_second = 10.0
	var hot := Heat.step({"heat": 300.0}, [cooler, hotter], 0.0, 1.0, thermal)
	_check("thermal derating", hot.efficiency, 0.5)
	_check("meltdown pool", hot.state.heat, 312.0)
	_check("hottest module loses its remaining HP first", hot.meltdown_hits[0].index, 1)
	_check("meltdown carries remaining budget", hot.hp_after, [38.0, 0.0])

func _lanes() -> void:
	var hull := [Rect2i(0, 0, 1, 1), Rect2i(3, 0, 1, 1)]
	var pivot := Vector2(0.5, 0.5)
	_check("lane blocked across empty cells", Lanes.clear_lane(hull, 0, pivot, Vector2.RIGHT), false)
	_check("opposite lane clear", Lanes.clear_lane(hull, 0, pivot, Vector2.LEFT), true)
	_check("one blocked exhaust port blocks all thrust",
		Lanes.thruster_clear(hull, 0, [pivot, Vector2(1, 1.5)], Vector2.RIGHT), false)
	var arcs := Lanes.turret_arcs(hull, 0, pivot)
	_check("one open angular span", arcs.size(), 1)
	_check("open arc starts at near corner", float(arcs[0].x), atan2(0.5, 2.5))
	_check("open arc ends at other near corner", float(arcs[0].y), TAU - atan2(0.5, 2.5))
	var pocket := Lanes.Exterior.new([Rect2i(0, 0, 3, 1), Rect2i(0, 2, 3, 1),
		Rect2i(0, 1, 1, 1), Rect2i(2, 1, 1, 1)])
	_check("sealed void is not external", pocket.is_open(Vector2i(1, 1)), false)

func _damage() -> void:
	var hull := [_part(0, 0), _part(1, 0), _part(2, 0)]
	var from := Vector2(-1, 0.5)
	var to := Vector2(4, 0.5)
	var light := Damage.bullet(hull, from, to, Tuning.STOCK_LIGHT_ROUND)
	_check("light round matches JS first-plate damage", light.hp_after[0], 38.8)
	var bullet := Damage.bullet(hull, from, to, Tuning.STOCK_HEAVY_ROUND)
	_check("90-point cannon stops at first plate", bullet.hp_after, [0.0, 40.0, 40.0])
	_check("cannon discards excess", bullet.unused, 50.0)
	_check("rail drains sequential plates", Damage.rail(hull, from, to).hp_after, [0.0, 0.0, 30.0])
	_check("shield consumes part of the rail shot", Damage.rail(hull, from, to, 90.0, 15.0).hp_after,
		[0.0, 5.0, 40.0])
	_check("rail grazes both cells at a corner",
		Damage.rail([_part(0, 1), _part(1, 1), _part(1, 0)], Vector2.ZERO, Vector2(2, 2)).hp_after,
		[0.0, 0.0, 30.0])
	_check("laser remaining tick time reaches next plate", Damage.laser_tick(hull, from, to, 50.0, 1.0).hp_after,
		[0.0, 30.0, 40.0])
	var block := []
	for y in range(3):
		for x in range(3):
			block.append(_part(x, y, 100.0))
	var bomb := Damage.blast(block, Vector2(1.5, 0.5))
	_check("blast peak on surface cell", bomb.hp_after[1], 30.0)
	_check("blast leaves buried centre intact", bomb.hp_after[4], 100.0)
	_check("blast attenuates with radius", bomb.hp_after[7], 100.0 - 70.0 * (1.0 - 2.0 / 4.5))
	_check("ideal range multiplier", Damage.shot_damage(80, 100, 100, 50, 100, 1, 1, 1), 80.0)
	_check("near range falloff", Damage.shot_damage(80, 75, 100, 50, 100, 1, 1, 1), 40.0)
	_check("far range plus double width", Damage.shot_damage(80, 150, 100, 50, 100, 2, 1, 1), 20.0)

func _sensors() -> void:
	var sig := Sensors.signature(10, 5.0, [2.0, 3.0])
	_check("one signature", sig, 20.0)
	var observer := Vector2.ZERO
	var sample := Vector2(1, 0)
	_check("identified at threshold", Sensors.observe(observer, Vector2(80, 0), 4, sig, 30, sample),
		{"band": "identified", "position": Vector2(80, 0)})
	_check("outer threshold still contacts", Sensors.observe(observer, Vector2(160, 0), 4, sig, 30, sample),
		{"band": "contact", "center": Vector2(190, 0), "radius": 30.0})
	_check("blip shrinks and withholds position", Sensors.observe(observer, Vector2(120, 0), 4, sig, 30, sample),
		{"band": "contact", "center": Vector2(135, 0), "radius": 15.0})
	_check("beyond double sensor range", Sensors.observe(observer, Vector2(161, 0), 4, sig, 30, sample),
		{"band": "none"})
