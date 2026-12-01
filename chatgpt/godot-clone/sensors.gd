# HANDOFF → Claude: out-chatgpt/clone/sensors.gd · one signature and three detection bands
extends RefCounted

const Tuning = preload("tuning.gd")

# Emissions are the active contributions after the caller applies efficiency.
static func signature(size_tiles: int, radiated_per_second: float, emissions: Array) -> float:
	var result := float(maxi(0, size_tiles)) + maxf(0.0, radiated_per_second)
	for contribution in emissions:
		result += maxf(0.0, float(contribution))
	return result

# The caller supplies a persistent sample inside the unit disk per contact,
# so refreshing the display does not reveal the target by averaging samples.
# Only the observed area is exposed in the contact band.
static func observe(observer: Vector2, target: Vector2, strength: float, target_signature: float,
		max_error: float, sample: Vector2, contact_multiple: float = Tuning.CONTACT_RANGE_MULTIPLIER) -> Dictionary:
	assert(contact_multiple > 1.0 and max_error > 0.0)
	var identified_range := maxf(strength, 0.0) * maxf(target_signature, 0.0)
	var contact_range := identified_range * contact_multiple
	var distance := observer.distance_to(target)
	if identified_range <= 0.0 or distance > contact_range:
		return {"band": "none"}
	if distance <= identified_range:
		return {"band": "identified", "position": target}
	var fraction := inverse_lerp(identified_range, contact_range, distance)
	var radius := max_error * fraction
	return {"band": "contact", "center": target + sample.limit_length() * radius, "radius": radius}
