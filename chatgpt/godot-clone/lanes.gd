# HANDOFF → Claude: out-chatgpt/clone/lanes.gd · hard firing and exhaust lanes
extends RefCounted

const Tuning = preload("tuning.gd")
const CARDINAL := [Vector2i.RIGHT, Vector2i.DOWN, Vector2i.LEFT, Vector2i.UP]

# Include every live occupied rectangle, including empty hull blocks. Local
# coordinates are in tiles, with +X forward and +Y starboard.
static func ray_entry(origin: Vector2, direction: Vector2, rect: Rect2, limit: float = INF, forward_only: bool = false) -> float:
	var first := 0.0
	var last := limit
	for axis in range(2):
		var velocity := direction[axis]
		if velocity == 0.0:
			if origin[axis] < rect.position[axis] or origin[axis] > rect.end[axis]:
				return INF
			continue
		var a := (rect.position[axis] - origin[axis]) / velocity
		var b := (rect.end[axis] - origin[axis]) / velocity
		first = maxf(first, minf(a, b))
		last = minf(last, maxf(a, b))
		if first > last:
			return INF
	return INF if forward_only and last <= 0.0 else first

# A muzzle or nozzle point is supplied by the ship builder. Skip the emitter
# itself. A hull tile further down the ray still blocks across an empty gap.
static func clear_lane(hull: Array, emitter: int, origin: Vector2, direction: Vector2) -> bool:
	if direction.is_zero_approx():
		return false
	var unit := direction.normalized()
	for i in range(hull.size()):
		if i != emitter and ray_entry(origin, unit, Rect2(hull[i]), INF, true) != INF:
			return false
	return true

# All ports must clear. Pass the direction the exhaust travels, opposite thrust.
static func thruster_clear(hull: Array, emitter: int, ports: Array, exhaust: Vector2) -> bool:
	if ports.is_empty():
		return false
	for port in ports:
		if not clear_lane(hull, emitter, port, exhaust):
			return false
	return true

# Return open angular intervals in radians on [0, TAU]. Boundaries are tangent
# rays. Check those with clear_lane before firing so a zero-width graze blocks.
static func turret_arcs(hull: Array, emitter: int, origin: Vector2) -> Array:
	var cuts: Array[float] = [0.0, TAU]
	for i in range(hull.size()):
		if i == emitter:
			continue
		var rect := Rect2(hull[i])
		for corner in [rect.position, rect.end, Vector2(rect.position.x, rect.end.y),
				Vector2(rect.end.x, rect.position.y)]:
			var delta: Vector2 = corner - origin
			if not delta.is_zero_approx():
				cuts.append(fposmod(delta.angle(), TAU))
	cuts.sort()
	var arcs: Array = []
	for i in range(cuts.size() - 1):
		var start := cuts[i]
		var finish := cuts[i + 1]
		if finish - start <= Tuning.ANGLE_EPSILON:
			continue
		if clear_lane(hull, emitter, origin, Vector2.from_angle((start + finish) / 2.0)):
			if not arcs.is_empty() and arcs.back().y == start:
				arcs[arcs.size() - 1].y = finish
			else:
				arcs.append(Vector2(start, finish))
	return arcs

# Only air connected to space counts as exterior. Search lazily from cells
# adjacent to machinery or blast candidates and reuse visited components.
class Exterior:
	var occupied := {}
	var known_air := {}
	var bounds := Rect2i()

	func _init(rects: Array) -> void:
		if rects.is_empty():
			return
		bounds = Rect2i(rects[0])
		for item in rects:
			var rect := Rect2i(item)
			bounds = bounds.merge(rect)
			for y in range(rect.position.y, rect.end.y):
				for x in range(rect.position.x, rect.end.x):
					occupied[Vector2i(x, y)] = true
		bounds = bounds.grow(1)

	func is_open(cell: Vector2i) -> bool:
		if occupied.has(cell):
			return false
		if not bounds.has_point(cell):
			return true
		if known_air.has(cell):
			return known_air[cell]
		var seen := {cell: true}
		var queue: Array[Vector2i] = [cell]
		var head := 0
		var exterior := false
		while head < queue.size():
			var here := queue[head]
			head += 1
			if not bounds.grow(-1).has_point(here) or known_air.get(here, false):
				exterior = true
				break
			for side in CARDINAL:
				var next: Vector2i = here + side
				if not occupied.has(next) and not seen.has(next):
					seen[next] = true
					queue.append(next)
		for visited in seen:
			known_air[visited] = exterior
		return exterior

	func exposed_sides(rect: Rect2i) -> int:
		var sides := {}
		for y in range(rect.position.y, rect.end.y):
			for x in range(rect.position.x, rect.end.x):
				var cell := Vector2i(x, y)
				for side in CARDINAL:
					var neighbor: Vector2i = cell + side
					if not rect.has_point(neighbor) and is_open(neighbor):
						sides[side] = true
		return sides.size()

	func surface_cell(cell: Vector2i) -> bool:
		for side in CARDINAL:
			if is_open(cell + side):
				return true
		return false
