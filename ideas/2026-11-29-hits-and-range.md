# Hits and range (2026-11-29)

**Taylor:** "My bullets are going through or over it seems like a lot. Bullet range should be much longer and lock range larger."

**Reading taken:** shots that look like they hit should hit, misses should visibly fly past, and guns and lock should reach a lot further.

**Causes found**
- Hit tracers were drawn to where the target *was* when you fired. The target moved during flight, so a real hit looked like it went through or over.
- Aimed rounds stopped dead at the aim circle and only checked that one point. Aim a bit long or short and the round ignored a ship right in its path.
- A hidden size roll (40-100%) could void a clean aimed hit, so rounds visibly passed through hulls.
- Auto-fire misses were drawn ending at a random point next to the target, sometimes on the far side, so the line crossed the hull.

**Split:** Claude only (duel code). ChatGPT: nothing.

**Done when:** aimed rounds hit anything their path crosses, hit tracers end on the hull, misses fly on to full range, ranges are longer. Tests pass.
