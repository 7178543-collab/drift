# HANDOFF → Claude: out-chatgpt/clone/damage.gd · deterministic armour and blast damage
extends RefCounted

const Lanes = preload("lanes.gd")
const Tuning = preload("tuning.gd")

# The caller supplies a two-sided tuning profile. Width at reference_width
# has no penalty. Do not silently invent ideal ranges for the stock weapons.
static func shot_damage(base: float, distance: float, ideal: float, near_span: float,
		far_span: float, width: float, reference_width: float, width_exponent: float) -> float:
	var span := near_span if distance < ideal else far_span
	assert(span > 0.0 and width > 0.0 and reference_width > 0.0 and width_exponent >= 0.0)
	var range_factor := clampf(1.0 - absf(distance - ideal) / span, 0.0, 1.0)
	return maxf(0.0, base) * range_factor * pow(reference_width / width, width_exponent)

# Each part is {rect: Rect2i, hp: float}; zero HP means empty. Return ordered
# array indices. Each rectangular part is the closed union of its grid cells.
# Ties keep input order, so corner hits never depend on dictionary hashing.
static func trace(parts: Array, from: Vector2, to: Vector2) -> Array:
	var hits: Array = []
	var delta := to - from
	var direction := delta.normalized()
	for i in range(parts.size()):
		var part: Dictionary = parts[i]
		if float(part.hp) <= 0.0:
			continue
		var entry := Lanes.ray_entry(from, direction, Rect2(part.rect), delta.length())
		if entry != INF:
			hits.append({"index": i, "distance": entry})
	hits.sort_custom(func(a: Dictionary, b: Dictionary) -> bool:
		if a.distance == b.distance:
			return a.index < b.index
		return a.distance < b.distance
	)
	return hits

# All rules are pure. hp_after follows the original part order. The caller
# owns game effects such as wrecks, crew loss, reactor breaches or detachment.
static func bullet(parts: Array, from: Vector2, to: Vector2, energy: float, shield: float = 0.0) -> Dictionary:
	var hits := trace(parts, from, to)
	return _apply_line(parts, hits.slice(0, 1), energy, shield)

static func rail(parts: Array, from: Vector2, to: Vector2, energy: float = Tuning.STOCK_RAIL_ROUND,
		shield: float = 0.0) -> Dictionary:
	return _apply_line(parts, trace(parts, from, to), energy, shield)

# A plate takes beam DPS until it breaks. Remaining tick time applies to the
# next plate. This assumes the ray and effective DPS stay fixed during the tick.
static func laser_tick(parts: Array, from: Vector2, to: Vector2, dps: float, seconds: float,
		shield: float = 0.0) -> Dictionary:
	return _apply_line(parts, trace(parts, from, to), maxf(dps, 0.0) * maxf(seconds, 0.0), shield)

static func _apply_line(parts: Array, hits: Array, energy: float, shield: float) -> Dictionary:
	var hp := _hit_points(parts)
	var left := maxf(energy, 0.0)
	var shield_hit := minf(maxf(shield, 0.0), left) if not hits.is_empty() else 0.0
	left -= shield_hit
	var applied := []
	for hit in hits:
		if left <= 0.0:
			break
		var index: int = hit.index
		var damage := minf(hp[index], left)
		hp[index] -= damage
		left -= damage
		applied.append({"index": index, "damage": damage})
	return {"hp_after": hp, "hits": applied, "shield_damage": shield_hit, "unused": left}

static func blast(parts: Array, center: Vector2, radius: float = Tuning.STOCK_BOMB_RADIUS,
		peak: float = Tuning.STOCK_BOMB_DAMAGE, shield: float = 0.0) -> Dictionary:
	assert(radius > 0.0)
	var live_rects := []
	for part in parts:
		if float(part.hp) > 0.0:
			live_rects.append(part.rect)
	var exterior := Lanes.Exterior.new(live_rects)
	var potential := []
	var total := 0.0
	for index in range(parts.size()):
		var part: Dictionary = parts[index]
		if float(part.hp) <= 0.0:
			continue
		var rect: Rect2i = part.rect
		var closest := radius
		for y in range(rect.position.y, rect.end.y):
			for x in range(rect.position.x, rect.end.x):
				if exterior.surface_cell(Vector2i(x, y)):
					closest = minf(closest, center.distance_to(Vector2(x + 0.5, y + 0.5)))
		if closest < radius:
			var amount := maxf(peak, 0.0) * (1.0 - closest / radius)
			potential.append({"index": index, "damage": amount})
			total += amount
	var shield_hit := clampf(shield, 0.0, total)
	var fraction := (total - shield_hit) / total if total > 0.0 else 0.0
	var hp := _hit_points(parts)
	var applied := []
	for hit in potential:
		var index: int = hit.index
		var damage := minf(hit.damage * fraction, hp[index])
		if damage > 0.0:
			hp[index] -= damage
			applied.append({"index": index, "damage": damage})
	return {"hp_after": hp, "hits": applied, "shield_damage": shield_hit}

static func _hit_points(parts: Array) -> Array[float]:
	var hp: Array[float] = []
	for part in parts:
		hp.append(maxf(float(part.hp), 0.0))
	return hp
