// ======================= HEAT: generation, radiators, efficiency, meltdown (tuning proposal + radiator-part.txt)
// Pure rules, no DOM. Numbers from TUNING.heat. A ship carries one number, its heat. Sources add to it, radiators take it away.
// Radiators shed heat only through open sides: a side is open when a perimeter cell touches empty space that connects to the outside.
const HEAT = (() => {
  const T = () => TUNING.heat;
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  // cells = out(x, y) true when that grid cell is open space connected to outside the hull (out of bounds counts as outside)
  function outsideSpace(W, H, filled) {
    const seen = new Set(), key = (x, y) => x + ',' + y, stack = [];
    const push = (x, y) => { if (x < -1 || y < -1 || x > W || y > H) return; const k = key(x, y); if (seen.has(k)) return; if (x >= 0 && y >= 0 && x < W && y < H && filled(x, y)) return; seen.add(k); stack.push([x, y]); };
    push(-1, -1);
    while (stack.length) { const [x, y] = stack.pop(); push(x + 1, y); push(x - 1, y); push(x, y + 1); push(x, y - 1); }
    return (x, y) => (x < 0 || y < 0 || x >= W || y >= H) ? true : seen.has(key(x, y));
  }
  // how many of a part's four sides touch outside space (0..4); w x h at x, y
  function openSides(x, y, w, h, out) {
    let n = 0, a = false, b = false, c = false, d = false;
    for (let i = 0; i < w; i++) { a = a || out(x + i, y - 1); b = b || out(x + i, y + h); }
    for (let j = 0; j < h; j++) { c = c || out(x - 1, y + j); d = d || out(x + w, y + j); }
    return (a ? 1 : 0) + (b ? 1 : 0) + (c ? 1 : 0) + (d ? 1 : 0);
  }
  const exposureOf = sides => T().radiatorExposure[clamp(sides, 0, T().radiatorExposure.length - 1)];
  const radiatorRate = (cells, sides) => (T().radiatorRateByCells[cells] || 0) * exposureOf(sides);
  const internalRate = cells => T().internalRateByCells[cells] || 0;   // needs no open side
  const coolingOf = rads => rads.reduce((a, r) => a + (r.internal ? internalRate(r.cells) : radiatorRate(r.cells, r.sides)), 0);   // heat shed per second at full efficiency
  // 1.0 up to the warning level, falling straight to efficiencyAtMeltdown at the meltdown level, flat after
  function efficiency(h) {
    const t = T(); if (h <= t.warning) return 1;
    return 1 - (1 - t.efficiencyAtMeltdown) * clamp((h - t.warning) / (t.meltdown - t.warning), 0, 1);
  }
  const status = h => h >= T().meltdown ? 'melt' : h >= T().warning ? 'warn' : 'ok';
  // heat made per second by generators and engines (energy rates, not heat)
  // fuelEnergy: output of fuel generators (not the reactor). nuclearUnused: reactor output nobody used or stored this second; it all becomes heat, once.
  const sourceRate = (fuelEnergy, propEnergy, nuclearUnused = 0) => fuelEnergy * T().heatPerFuelEnergy + propEnergy * T().heatPerPropulsionEnergy + nuclearUnused * T().nuclearUnusedEnergyToHeat;
  // reactor output left over after the real loads and what the batteries accepted (overflow = power that had nowhere to go)
  const nuclearUnused = (nukeOut, overflow) => Math.max(0, Math.min(nukeOut, overflow));
  const shotHeat = type => ({ lgun: T().lightVolleyHeat, hgun: T().heavyShotHeat, spinal: T().railShotHeat })[type] || 0;
  function step(h, made, cooling, dt) { return Math.max(0, h + (made - cooling) * dt); }
  // Heat sinks: a finite second reservoir. sinks = [{ cells, stored }] in a fixed order; stored is changed in place.
  // Surplus (made > cooling): each sink soaks up to its fill rate until full, the rest heats the ship.
  // Spare cooling: the ship cools first; only once the ship is at 0 does what is left drain the sinks, each at its release rate.
  const sinkSpec = cells => T().sinkByCells[cells] || null;
  function stepSinks(h, made, cooling, sinks, dt) {
    let net = (made - cooling) * dt;
    if (net > 0) {
      for (const s of sinks) { const k = sinkSpec(s.cells); if (!k || net <= 0) continue; const take = Math.min(k.fill * dt, k.cap - s.stored, net); if (take > 0) { s.stored += take; net -= take; } }
      return h + net;
    }
    let spare = -net; const use = Math.min(h, spare); h -= use; spare -= use;
    if (h <= 0) for (const s of sinks) { const k = sinkSpec(s.cells); if (!k || spare <= 0) continue; const give = Math.min(k.release * dt, s.stored, spare); if (give > 0) { s.stored -= give; spare -= give; } }
    return Math.max(0, h);
  }
  const meltdownDamage = (h, dt) => h >= T().meltdown ? T().meltdownHpPerSecond * dt : 0;
  return { sinkSpec, stepSinks, internalRate, nuclearUnused, outsideSpace, openSides, exposureOf, radiatorRate, coolingOf, efficiency, status, sourceRate, shotHeat, step, meltdownDamage };
})();
