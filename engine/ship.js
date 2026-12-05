// Ship layout analysis: a design (list of parts on a grid) -> everything the builder and the sim need.
// Pure: no DOM, no canvas. Ship nose points +x. Grid y grows "down" (starboard).
//
// design = { name, parts: [{ t, x, y, r, tier, s, g }] }
//   t: part type (PARTS key), x/y: top-left grid square, r: 0..3 quarter turns (0 = facing +x),
//   tier: 1..5, s: slider values, g: weapon group 1..3

import { TUNING, PARTS } from './data.js';
import { weaponStats, shieldShape, tierMul } from './weapons.js';

export const DIRS = [[1, 0], [0, 1], [-1, 0], [0, -1]];   // r=0 +x (nose), 1 +y, 2 -x, 3 -y
const key = (x, y) => x + ',' + y;
const RAD_EFF = [0, 1, 4 / 3, 5 / 3, 2];                     // radiator efficiency by open sides 0..4 (Taylor 6.4)
const ARC_N = 48;                                          // directions sampled for turret arcs

export function partSize(p) {
  const d = PARTS[p.t];
  const [w, h] = d ? d.size : [1, 1];
  return (p.r & 1) ? [h, w] : [w, h];
}

export function partCells(p) {
  const [w, h] = partSize(p);
  const out = [];
  for (let i = 0; i < w; i++) for (let j = 0; j < h; j++) out.push([p.x + i, p.y + j]);
  return out;
}

export function normalizePart(p) {
  return { t: p.t, x: p.x | 0, y: p.y | 0, r: (p.r | 0) & 3, tier: p.tier || 1, s: p.s ? { ...p.s } : {}, g: p.g || 1 };
}

// Main entry. alive (optional): array of booleans; dead parts are ignored (used by the sim after damage).
export function analyze(design, alive = null, opts = {}) {
  const doFill = opts.fill !== false;
  const parts = design.parts.map(normalizePart);
  const L = { parts, cells: new Map(), overlap: new Set(), problems: [], partProblems: new Map() };
  // 1. occupancy
  parts.forEach((p, i) => {
    if (alive && !alive[i]) return;
    if (!PARTS[p.t]) return;
    for (const [x, y] of partCells(p)) {
      const k = key(x, y);
      if (L.cells.has(k)) { L.overlap.add(i); L.overlap.add(L.cells.get(k)); }
      else L.cells.set(k, i);
    }
  });
  // bounds
  let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
  for (const k of L.cells.keys()) {
    const [x, y] = k.split(',').map(Number);
    if (x < minX) minX = x; if (y < minY) minY = y; if (x > maxX) maxX = x; if (y > maxY) maxY = y;
  }
  if (!isFinite(minX)) { minX = minY = 0; maxX = maxY = -1; }
  L.bounds = { minX, minY, maxX, maxY };
  // 2. hull fills enclosed gaps automatically (Taylor 4.4): empty squares not reachable from outside
  L.fill = [];
  if (L.cells.size && doFill) {
    const W = maxX - minX + 3, H = maxY - minY + 3;
    const seen = new Uint8Array(W * H);
    const q = [0];
    seen[0] = 1;
    while (q.length) {
      const c = q.pop(); const cx = c % W, cy = (c / W) | 0;
      for (const [dx, dy] of DIRS) {
        const nx = cx + dx, ny = cy + dy;
        if (nx < 0 || ny < 0 || nx >= W || ny >= H) continue;
        const n = ny * W + nx;
        if (seen[n]) continue;
        if (L.cells.has(key(nx + minX - 1, ny + minY - 1))) continue;
        seen[n] = 1; q.push(n);
      }
    }
    for (let y = minY; y <= maxY; y++) for (let x = minX; x <= maxX; x++) {
      if (L.cells.has(key(x, y))) continue;
      if (!seen[(y - minY + 1) * W + (x - minX + 1)]) L.fill.push([x, y]);
    }
  }
  L.isSolid = (x, y) => L.cells.has(key(x, y)) || L.fillSet.has(key(x, y));
  L.fillSet = new Set(L.fill.map(([x, y]) => key(x, y)));
  // 3. connectivity from the pod (floating parts are a problem)
  const live = parts.map((p, i) => (!alive || alive[i]) && !!PARTS[p.t]);
  L.live = live;
  const podIdx = parts.findIndex((p, i) => live[i] && PARTS[p.t].pod);
  L.pod = podIdx;
  const flood = (start) => {
    const out = new Set();
    const stack = [...partCells(parts[start])];
    const seenCells = new Set(stack.map(([x, y]) => key(x, y)));
    while (stack.length) {
      const [x, y] = stack.pop();
      const pi = L.cells.get(key(x, y));
      if (pi !== undefined) out.add(pi);
      for (const [dx, dy] of DIRS) {
        const k = key(x + dx, y + dy);
        if (seenCells.has(k)) continue;
        if (!L.cells.has(k) && !L.fillSet.has(k)) continue;
        seenCells.add(k); stack.push([x + dx, y + dy]);
      }
    }
    return out;
  };
  L.connected = new Set();
  if (podIdx >= 0) L.connected = flood(podIdx);
  else {
    // no pod left: the biggest piece stays "the ship", the rest breaks away
    const done = new Set();
    parts.forEach((p, i) => {
      if (!live[i] || done.has(i)) return;
      const comp = flood(i);
      comp.forEach(j => done.add(j));
      if (comp.size > L.connected.size) L.connected = comp;
    });
  }
  // 4. per-part derived data
  const B = TUNING.block;
  L.info = parts.map((p, i) => {
    if (!live[i]) return null;
    const cells = partCells(p);
    const cx = cells.reduce((a, c) => a + c[0] + 0.5, 0) / cells.length;
    const cy = cells.reduce((a, c) => a + c[1] + 0.5, 0) / cells.length;
    return { i, cells, gx: cx, gy: cy, dir: DIRS[p.r], def: PARTS[p.t] };
  });
  // 5. mass, centre of mass, inertia (each square of fill hull counts as hull)
  let m = 0, mx = 0, my = 0;
  const masses = [];
  L.info.forEach((inf, i) => {
    if (!inf) return;
    const pm = inf.def.mass * (1 + 0.15 * ((parts[i].tier || 1) - 1));
    masses.push([inf.gx * B, inf.gy * B, pm, inf.cells.length]);
  });
  for (const [x, y] of L.fill) masses.push([(x + 0.5) * B, (y + 0.5) * B, PARTS.hull.mass, 1]);
  for (const [x, y, pm] of masses) { m += pm; mx += x * pm; my += y * pm; }
  L.mass = Math.max(m, 0.1) * 1000;                 // kg
  L.com = m > 0 ? [mx / m, my / m] : [0, 0];        // metres in grid space
  let I = 0;
  for (const [x, y, pm, n] of masses) {
    const dx = x - L.com[0], dy = y - L.com[1];
    I += pm * 1000 * (dx * dx + dy * dy + n * B * B / 6);
  }
  L.inertia = Math.max(I, 1);
  // 6. thrusters & drives: clear exhaust lane to open space (Taylor 6.8)
  L.thrusters = [];
  const laneClear = (x, y, ex, ey) => {
    let cx = x + ex, cy = y + ey;
    while (cx >= minX - 1 && cx <= maxX + 1 && cy >= minY - 1 && cy <= maxY + 1) {
      if (L.isSolid(cx, cy)) return false;
      cx += ex; cy += ey;
    }
    return true;
  };
  // 7. weapon arcs: a gun can't shoot through its own hull (Taylor 7.2)
  const rayClear = (ox, oy, ang, own) => {
    const dx = Math.cos(ang), dy = Math.sin(ang);
    const lim = (maxX - minX) + (maxY - minY) + 4;
    for (let t = 0.6; t < lim; t += 0.34) {
      const x = Math.floor(ox + dx * t), y = Math.floor(oy + dy * t);
      if (x < minX - 1 || x > maxX + 1 || y < minY - 1 || y > maxY + 1) return true;
      const pi = L.cells.get(key(x, y));
      if (pi === own) continue;
      if (pi !== undefined || L.fillSet.has(key(x, y))) return false;
    }
    return true;
  };
  L.weapons = [];
  L.radiators = [];
  L.power = { supply: 0, gen: 0, solar: 0, store: 0, rate: 0, demandShield: 0, demandWeapons: 0, demandRad: 0, demandUtil: 0 };
  L.heatGen = 0; L.cooling = 0; L.fuelCap = 0; L.ammoCap = 0; L.gyroTorque = 0;
  L.shieldHp = 0; L.shieldRegen = 0; L.shieldDist = 0; L.warpRate = 0; L.antiWarp = 0; L.antiWarpRange = 0;
  let shieldDistW = 0;
  const openSides = (x, y) => DIRS.reduce((a, [dx, dy]) => a + (L.isSolid(x + dx, y + dy) ? 0 : 1), 0);
  L.info.forEach((inf, i) => {
    if (!inf) return;
    const p = parts[i], d = inf.def, tm = tierMul(p.tier);
    const probs = [];
    if (d.thrust) {
      const [ex, ey] = [-inf.dir[0], -inf.dir[1]];
      const [x, y] = inf.cells[0];
      const ok = laneClear(x, y, ex, ey);
      if (!ok) probs.push(d.mainDrive ? 'Drive is boxed in: needs open space behind it' : 'Thruster exhaust is blocked');
      L.thrusters.push({ i, x: inf.gx * B, y: inf.gy * B, fx: inf.dir[0], fy: inf.dir[1], f: d.thrust * Math.sqrt(tm), ok, main: !!d.mainDrive });
    }
    if (d.torque) L.gyroTorque += d.torque * Math.sqrt(tm);
    if (d.power && !d.needsOpen && !d.fuelUse) L.power.supply += d.power * tm;
    if (d.fuelUse) L.power.gen += d.power * tm;
    if (d.needsOpen) {
      const open = inf.cells.some(([x, y]) => openSides(x, y) > 0);
      if (!open) probs.push('Solar panel is buried: needs an open side');
      else L.power.solar += d.power * tm;
    }
    if (d.store) { L.power.store += d.store * tm; L.power.rate += d.rate * tm; }
    if (d.heat) L.heatGen += d.heat * Math.sqrt(tm);
    if (d.cool) {
      const [x, y] = inf.cells[0];
      const sides = openSides(x, y);
      const eff = RAD_EFF[sides];
      if (!sides) probs.push('Radiator is buried: needs an open side');
      L.radiators.push({ i, sides, eff, cool: d.cool * eff * Math.sqrt(tm), draw: (d.draw || 0) });
      if (d.draw) L.power.demandRad += d.draw;
    }
    if (d.fuelCap) L.fuelCap += d.fuelCap * tm;
    if (d.ammoCap) L.ammoCap += d.ammoCap * tm;
    if (d.shieldHp) {
      const sh = shieldShape(p.s);
      const hp = d.shieldHp * tm * sh.hpMul;
      L.shieldHp += hp; L.shieldRegen += d.regen * tm;
      shieldDistW += sh.dist * hp;
      L.power.demandShield += d.draw / Math.sqrt(tm);
    }
    if (d.warpRate) { L.warpRate += d.warpRate * Math.sqrt(tm); L.power.demandUtil += d.draw; }
    if (d.antiWarp) { L.antiWarp += d.antiWarp * Math.sqrt(tm); L.antiWarpRange = Math.max(L.antiWarpRange, d.range); L.power.demandUtil += d.draw; }
    if (d.weapon) {
      const st = weaponStats(d.weapon, p.tier, p.s);
      const arc = new Uint8Array(ARC_N);
      let open = 0;
      const own = i;
      // muzzle: front-most square for fixed guns, centre for turrets
      let ox = inf.gx, oy = inf.gy;
      if (!st.turret) { ox += inf.dir[0] * (inf.cells.length / 2 - 0.5); oy += inf.dir[1] * (inf.cells.length / 2 - 0.5); }
      if (st.turret) {
        for (let k = 0; k < ARC_N; k++) { arc[k] = rayClear(ox, oy, k / ARC_N * Math.PI * 2, own) ? 1 : 0; open += arc[k]; }
      } else {
        const a = Math.atan2(inf.dir[1], inf.dir[0]);
        const k = Math.round(((a + Math.PI * 2) % (Math.PI * 2)) / (Math.PI * 2) * ARC_N) % ARC_N;
        arc[k] = rayClear(ox, oy, a, own) ? 1 : 0; open = arc[k];
      }
      if (!open) probs.push('Weapon has no line of fire');
      L.weapons.push({ i, st, arc, open, x: ox * B, y: oy * B, fixedAng: Math.atan2(inf.dir[1], inf.dir[0]), g: p.g || 1 });
      if (st.kind === 'laser') L.power.demandWeapons += st.powerPerSec;
      if (st.powerPerShot) L.power.demandWeapons += st.powerPerShot * st.rate;
    }
    if (L.overlap.has(i)) probs.push('Overlaps another part');
    if (!L.connected.has(i) && L.cells.size) probs.push('Not attached to the ship');
    if (probs.length) L.partProblems.set(i, probs);
  });
  L.shieldDist = L.shieldHp > 0 ? shieldDistW / L.shieldHp : 0;
  // 8. ship-wide problems
  const P = L.problems;
  if (L.pod < 0) P.push('No pod: the ship has no one to fly it');
  const fwd = L.thrusters.filter(t => t.ok && t.fx > 0.5).reduce((a, t) => a + t.f, 0);
  if (!fwd) P.push('No working forward thrust');
  if (!L.gyroTorque) P.push('No gyros: turning will be weak');
  const demand = L.power.demandShield + L.power.demandWeapons + L.power.demandRad + L.power.demandUtil;
  const supply = L.power.supply + L.power.gen + L.power.solar;
  if (demand > supply + 1e-6) P.push(`Power short: needs ${demand.toFixed(0)}, makes ${supply.toFixed(0)} (batteries help in bursts)`);
  const weaponHeat = L.weapons.reduce((a, w) => a + (w.st.heatPerSec || (w.st.heatPerShot * w.st.rate * w.st.burst) || 0), 0);
  L.heatGenCombat = L.heatGen + weaponHeat;
  L.cooling = L.radiators.reduce((a, r) => a + r.cool, 0) + L.cells.size * TUNING.hullCooling;
  if (L.heatGenCombat > L.cooling * 1.5) P.push(`Runs hot in a fight: makes ${L.heatGenCombat.toFixed(0)} heat/s, sheds ${L.cooling.toFixed(0)}`);
  if (L.weapons.some(w => w.st.ammoPerShot) && !L.ammoCap) P.push('Guns but no ammo rack: guns hold very little');
  if (!L.fuelCap) P.push('No fuel tank');
  for (const [i, pr] of L.partProblems) for (const t of pr) P.push(`${PARTS[parts[i].t].name}: ${t}`);
  L.heatCap = (L.cells.size + L.fill.length) * TUNING.heatPerBlock;
  L.dps = L.weapons.filter(w => w.open).reduce((a, w) => a + w.st.dps, 0);
  L.thrustFwd = fwd;
  L.power.demand = demand; L.power.total = supply;
  L.arcN = ARC_N;
  return L;
}

// Shield mask: every square within shieldDist blocks of the hull. Returned in grid coords with an offset.
export function shieldMask(L) {
  const D = Math.ceil(L.shieldDist) + 1;
  const { minX, minY, maxX, maxY } = L.bounds;
  const W = maxX - minX + 1 + 2 * D, H = maxY - minY + 1 + 2 * D;
  const dist = new Float32Array(W * H).fill(1e9);
  const q = [];
  const solid = (x, y) => L.cells.has(x + ',' + y) || L.fillSet.has(x + ',' + y);
  for (let y = minY; y <= maxY; y++) for (let x = minX; x <= maxX; x++) if (solid(x, y)) {
    const idx = (y - minY + D) * W + (x - minX + D); dist[idx] = 0; q.push(idx);
  }
  // brushfire (approximate euclidean via 8-neighbour steps)
  for (let h = 0; h < q.length; h++) {
    const c = q[h], cx = c % W, cy = (c / W) | 0, cd = dist[c];
    for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
      if (!dx && !dy) continue;
      const nx = cx + dx, ny = cy + dy;
      if (nx < 0 || ny < 0 || nx >= W || ny >= H) continue;
      const n = ny * W + nx, nd = cd + (dx && dy ? 1.414 : 1);
      if (nd < dist[n] && nd <= D) { dist[n] = nd; q.push(n); }
    }
  }
  const mask = new Uint8Array(W * H);
  for (let i = 0; i < W * H; i++) mask[i] = dist[i] <= L.shieldDist ? 1 : 0;
  return { mask, W, H, ox: minX - D, oy: minY - D };
}

// Share codes: compact JSON, base64. Prefix SS1.
export function encodeDesign(d) {
  const parts = d.parts.map(p => [p.t, p.x, p.y, p.r | 0, p.tier || 1, p.g || 1, p.s && Object.keys(p.s).length ? p.s : 0]);
  const json = JSON.stringify({ n: d.name || 'Ship', p: parts, c: d.color || null });
  const b64 = typeof btoa === 'function' ? btoa(unescape(encodeURIComponent(json))) : Buffer.from(json, 'utf8').toString('base64');
  return 'SS1:' + b64;
}

export function decodeDesign(code) {
  const s = String(code || '').trim();
  if (!s.startsWith('SS1:')) throw new Error('Not a Salvage Space ship code');
  const b64 = s.slice(4);
  const json = typeof atob === 'function' ? decodeURIComponent(escape(atob(b64))) : Buffer.from(b64, 'base64').toString('utf8');
  const o = JSON.parse(json);
  return {
    name: o.n || 'Ship', color: o.c || null,
    parts: o.p.filter(a => PARTS[a[0]]).map(a => ({ t: a[0], x: a[1], y: a[2], r: a[3], tier: a[4], g: a[5], s: a[6] || {} })),
  };
}
