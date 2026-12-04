// ======================= HELM: helm pods (crew seats + mod slots; the pod is also the escape pod)
// A ship has exactly one helm: the pod (one 3x2 container: 2-cell crew compartment, 4 module cells; the old helmS/M/L are upgraded to it) or the old one-seat cockpit ('bridge', no pod).
// Crew sit in the pod's seats (these replace the old gunnery and engineering posts). Mods are small
// fittings in the pod's own slots. In a fight the pod can eject and fly as its own little ship.
const HELM = (() => {
  // Taylor Dec 3 pod rework: the pod is an empty 3x2 frame (6 slots) that ejects with whatever sits in it; the crew ride in the
  // 1x2 cockpit ('cabin'), which must sit inside the pod. The cabin is the helm now. The old one-cell cockpit ('bridge') and pod mods are retired.
  const TYPES = new Set(['bridge', 'cabin', 'helmS', 'helmM', 'helmL']);
  const ROLES = ['pilot', 'gunner', 'engineer'];
  const MODS = {
    gyro:    { n: 'Gyro', d: 'Spins the ship with no thrusters: slow, but it always works. Also steers the pod after you eject.', tq: 90 },
    podrcs:  { n: 'Pod thrusters', d: 'Little thrusters on the pod itself. Only used after you eject: the pod can push any way. They run off the pod battery.', f: 18 },
    batt:    { n: 'Pod battery', d: '+30 battery store, docked or ejected. After you eject it runs the pod thrusters (the pod has 12 of its own).', store: 30 },
    armour:  { n: 'Pod armour', d: '+50 hit points on the pod. The pod is where the crew are.', hp: 50 },
    sensors: { n: 'Sensors', d: 'Works like a scanner: reads the enemy layout at close range.' },
    firectl: { n: 'Fire control', d: 'Target locks take 20% less time.' },
    booster: { n: 'Eject booster', d: 'Kicks the pod clear at 200 m/s instead of 80 m/s.' }
  };
  const isHelm = t => TYPES.has(t);
  const isPod = t => t === 'pod' || t === 'helmS' || t === 'helmM' || t === 'helmL';   // the pod frame (and the old pod sizes, before upgradeDesign)
  const isFrame = t => t === 'pod';
  const MOD_PART = { batt: 'batt', armour: 'armour' };   // old pod mods that have a part to become; the rest (gyro, pod thrusters, sensors, fire control, booster) are built in or gone
  // the cells of a frame (object part), and whether a part sits wholly inside it
  const frameCells = f => { const w = f.o & 1 ? 2 : 3, h = f.o & 1 ? 3 : 2, out = []; for (let dy = 0; dy < h; dy++) for (let dx = 0; dx < w; dx++) out.push([f.x + dx, f.y + dy]); return out; };
  const inside = (f, q) => { const e = PD(q), w = f.o & 1 ? 2 : 3, h = f.o & 1 ? 3 : 2; return q !== f && q.x >= f.x && q.y >= f.y && q.x + e.w <= f.x + w && q.y + e.h <= f.y + h; };
  // an old-style pod (crew and mods built into it) becomes a frame with a cockpit in its front column (centre row when turned) and its mods as parts
  function podToFrame(parts) {
    let changed = false;
    for (const f of parts.filter(q => q.t === 'pod')) {
      if (parts.some(q => q.t === 'cabin' && inside(f, q))) continue;
      const cab = f.o & 1 ? { t: 'cabin', x: f.x, y: f.y + 1, o: 1 } : { t: 'cabin', x: f.x + 2, y: f.y };
      cab.seats = ROLES.slice(); cab.mods = [];
      const taken = new Set(), k = (x, y) => x + ',' + y;
      const ce = cab.o & 1 ? [[cab.x, cab.y], [cab.x + 1, cab.y]] : [[cab.x, cab.y], [cab.x, cab.y + 1]]; ce.forEach(([x, y]) => taken.add(k(x, y)));
      parts.forEach(q => { if (q !== f && inside(f, q)) { const e = PD(q); for (let dy = 0; dy < e.h; dy++) for (let dx = 0; dx < e.w; dx++) taken.add(k(q.x + dx, q.y + dy)); } });
      const free = frameCells(f).filter(([x, y]) => !taken.has(k(x, y))).sort((a, b) => b[0] - a[0] || a[1] - b[1]);
      for (const m of (f.mods || []).filter(Boolean)) { const t = MOD_PART[m], c = free.shift(); if (t && typeof PARTS !== 'undefined' && PARTS[t] && c) parts.push({ t, x: c[0], y: c[1] }); else if (c) free.unshift(c); }
      delete f.seats; delete f.mods; parts.push(cab); changed = true;
    }
    return changed;
  }
  const LEGACY = new Set(['helmS', 'helmM', 'helmL']);   // the old pod sizes: upgradeDesign turns them into the one 3x2 pod
  // seats default to pilot, gunner, engineer, then a second gunner
  const defaultSeats = n => Array.from({ length: n }, (_, i) => ['pilot', 'gunner', 'engineer', 'gunner'][i] || 'gunner');
  function fit(p) {   // make seats and mods the right length for the part
    const d = PARTS[p.t]; if (!d || !isHelm(p.t)) return p;
    const n = d.seats || 1, m = d.mods || 0;
    const seats = (p.seats || defaultSeats(n)).slice(0, n); while (seats.length < n) seats.push(defaultSeats(n)[seats.length]);
    seats[0] = 'pilot';
    if (d.fixedSeats) { seats.length = 0; ROLES.forEach(r => seats.push(r)); }   // Taylor 2026-12-01: crew is exactly 3, pilot, gunner, engineer
    const mods = (p.mods || []).slice(0, m).map(x => MODS[x] ? x : null); while (mods.length < m) mods.push(null);
    p.seats = seats; p.mods = mods; return p;
  }
  const count = (p, mod) => (p && p.mods ? p.mods.filter(x => x === mod).length : 0);
  // compact save form: "pilot,gunner|gyro,batt,,"
  const pack = p => (p.seats || []).join(',') + '|' + (p.mods || []).map(x => x || '').join(',');
  const unpack = (p, s) => { if (typeof s !== 'string') return p; const [a, b] = s.split('|'); p.seats = a ? a.split(',') : undefined; p.mods = b != null ? b.split(',').map(x => x || null) : undefined; return p; };
  // Old designs carry helmS/M/L (2x2, 2x4, 4x4). The pod is now one 3x2 container (direction.md section 16): crew
  // compartment in the front column, 4 module cells behind. Swap each old helm for a pod, keep its first four mods, and
  // shove any part in the way to the nearest free hull cell (growing the hull a block if it must, dropping it if there is no room).
  function upgradeDesign(d) {
    const tOf = p => Array.isArray(p) ? p[0] : p.t;
    if (!d || !Array.isArray(d.parts) || !(d.parts.some(p => LEGACY.has(tOf(p))) || (d.parts.some(p => tOf(p) === 'pod') && !d.parts.some(p => tOf(p) === 'cabin')))) return d;
    const parts = d.parts.map(p => Array.isArray(p) ? unpack({ t: p[0], x: p[1], y: p[2], g: p[3] || undefined, r: p[4] == null ? undefined : p[4], o: (p[6] & 3) || undefined }, p[5]) : Object.assign({}, p));
    const wasArr = d.parts.every(p => Array.isArray(p)), resv = new Set((d.reserve || []).map(([x, y]) => x + ',' + y));   // reserve: cells a later upgrade will fill; refit parts avoid them
    const hull = new Set(), key = (x, y) => x + ',' + y, cellsOf = (q, x, y) => { const e = PD(q), out = []; for (let dy = 0; dy < e.h; dy++) for (let dx = 0; dx < e.w; dx++) out.push([x + dx, y + dy]); return out; };
    if (d.blocks && d.blocks.length) d.blocks.forEach(([x, y]) => hull.add(key(x, y))); else parts.forEach(q => cellsOf(q, q.x, q.y).forEach(([x, y]) => hull.add(key(x, y))));
    const H = typeof HULLS !== 'undefined' && HULLS[d.hull] ? (typeof hullDims === 'function' ? hullDims(d.hull, d.odd) : HULLS[d.hull]) : null;
    let lostMods = 0, lostParts = 0, moved = 0;
    const occ = new Map(); const mark = (q, on) => cellsOf(q, q.x, q.y).forEach(([x, y]) => { if (on) occ.set(key(x, y), q); else if (occ.get(key(x, y)) === q) occ.delete(key(x, y)); });
    parts.forEach(q => mark(q, true));
    for (const h of parts.filter(q => LEGACY.has(q.t))) {
      const old = PD(h), ocx = h.x + old.w / 2, ocy = h.y + old.h / 2; let best = null;
      for (const ori of [0, 1]) {   // the pod fits lying along the ship (3 long, 2 wide) or, if that squeezes less, across it
        const pw = ori ? 2 : 3, ph = ori ? 3 : 2;
        for (let y0 = Math.floor(ocy) - 3; y0 <= Math.ceil(ocy) + 1; y0++) for (let x0 = Math.floor(ocx) - 3; x0 <= Math.ceil(ocx) + 1; x0++) {
          const cells = []; for (let dy = 0; dy < ph; dy++) for (let dx = 0; dx < pw; dx++) cells.push([x0 + dx, y0 + dy]);
          const gro = cells.filter(([x, y]) => !hull.has(key(x, y)));
          if (gro.some(([x, y]) => !H || x < 0 || y < 0 || x >= H.w || y >= H.h)) continue;
          const hit = new Set(); cells.forEach(([x, y]) => { const o = occ.get(key(x, y)); if (o && o !== h) hit.add(o); });
          const cost = [...hit].reduce((a, o) => a + cellsOf(o, o.x, o.y).length * (PARTS[o.t] && PARTS[o.t].k === 'prop' ? 60 : PARTS[o.t] && PARTS[o.t].k === 'weap' ? 30 : 10), 0) + cells.filter(([x, y]) => resv.has(key(x, y))).length * 400 + gro.length * 15 + ori * 3 + Math.hypot(x0 + pw / 2 - ocx, y0 + ph / 2 - ocy);
          if (!best || cost < best.cost) best = { x0, y0, ori, gro, hit: [...hit], cost };
        }
      }
      if (!best) { const x0 = Math.round(ocx - 1.5), y0 = Math.round(ocy - 1); best = { x0, y0, ori: 0, gro: [], hit: [], cost: 0 }; for (let dy = 0; dy < 2; dy++) for (let dx = 0; dx < 3; dx++) { hull.add(key(x0 + dx, y0 + dy)); const o = occ.get(key(x0 + dx, y0 + dy)); if (o && o !== h && !best.hit.includes(o)) best.hit.push(o); } }
      mark(h, false); best.hit.forEach(o => mark(o, false)); best.gro.forEach(([x, y]) => hull.add(key(x, y)));
      const mods = (h.mods || []).filter(Boolean); lostMods += Math.max(0, mods.length - 4);
      h.t = 'pod'; h.x = best.x0; h.y = best.y0; h.o = best.ori || undefined; h.seats = ROLES.slice(); h.mods = mods.slice(0, 4); while (h.mods.length < 4) h.mods.push(null);
      mark(h, true);
      const ys = [...hull].map(k => +k.split(',')[1]), ymin = Math.min(...ys), ymax = Math.max(...ys), mirY = (y, hh) => ymin + ymax + 1 - y - hh;   // the hull's centre line, for twins
      const todo = best.hit.slice().sort((a, b) => cellsOf(b, 0, 0).length - cellsOf(a, 0, 0).length), done = new Set();
      const free = (cs, avoid) => cs.every(([cx, cy]) => hull.has(key(cx, cy)) && !occ.has(key(cx, cy)) && !(avoid && resv.has(key(cx, cy))));
      for (const o of todo) {   // refit what the pod displaced; mirrored twins move together so the ship stays balanced
        if (done.has(o)) continue;
        const e = PD(o), twin = todo.find(q => q !== o && !done.has(q) && q.t === o.t && q.x === o.x && q.y === mirY(o.y, e.h) && q.y !== o.y);
        let spot = null;
        for (const avoid of [true, false]) for (let r = 0; r <= 9 && !spot; r++) for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++) {
          if (Math.max(Math.abs(dx), Math.abs(dy)) !== r) continue;
          const x = o.x + dx, y = o.y + dy, cs = cellsOf(o, x, y), tcs = twin ? cellsOf(twin, x, mirY(y, e.h)) : [];
          const clash = twin && cs.some(([a, b]) => tcs.some(([c2, d2]) => a === c2 && b === d2));
          if (!clash && free(cs, avoid) && (!twin || free(tcs, avoid)) && (!spot || Math.hypot(dx, dy) < spot.d)) spot = { x, y, d: Math.hypot(dx, dy) };
        }
        if (!spot && H) for (let r = 1; r <= 8 && !spot; r++) for (let dy = -r; dy <= r && !spot; dy++) for (let dx = -r; dx <= r && !spot; dx++) {   // no room inside the hull: grow it one block out
          const x = o.x + dx, y = o.y + dy, cs = cellsOf(o, x, y);
          if (cs.every(([cx, cy]) => cx >= 0 && cy >= 0 && cx < H.w && cy < H.h && !occ.has(key(cx, cy))) && cs.some(([cx, cy]) => hull.has(key(cx, cy)) || hull.has(key(cx + 1, cy)) || hull.has(key(cx - 1, cy)) || hull.has(key(cx, cy + 1)) || hull.has(key(cx, cy - 1)))) { spot = { x, y, d: 0, grow: true }; cs.forEach(([cx, cy]) => hull.add(key(cx, cy))); }
        }
        if (spot) { o.x = spot.x; o.y = spot.y; mark(o, true); moved++; done.add(o);
          if (twin && !spot.grow) { twin.x = spot.x; twin.y = mirY(spot.y, e.h); mark(twin, true); moved++; done.add(twin); } }
        else { parts.splice(parts.indexOf(o), 1); lostParts++; done.add(o); }
      }
    }
    podToFrame(parts);   // Taylor Dec 3: the old crew-and-mods pod becomes a frame with a cockpit in it
    const out = wasArr ? parts.map(q => [q.t, q.x, q.y, q.g || 0, q.r == null ? null : q.r, isHelm(q.t) ? pack(q) : undefined, q.o || 0]) : parts;
    if (!(d.blocks && d.blocks.length)) { hull.clear(); parts.forEach(q => cellsOf(q, q.x, q.y).forEach(([x, y]) => hull.add(key(x, y)))); }   // an old design's hull was exactly the cells under its parts
    return Object.assign({}, d, { parts: out, blocks: [...hull].map(k => k.split(',').map(Number)), upgraded: { moved, lostParts, lostMods } });
  }
  return { TYPES, ROLES, MODS, LEGACY, isHelm, isPod, isFrame, frameCells, inside, defaultSeats, fit, count, pack, unpack, upgradeDesign };
})();
// ======================= FACING: a placed part can be turned in quarter steps (p.o: 0-3, clockwise)
// PD(p) is the part's data with its footprint as placed: an odd turn swaps w and h. Use it wherever a
// placed part's shape matters; PARTS[t] is still the unturned template. A turned spinal railgun fires out
// the side it faces (broadsides). Drives and thrusters keep their facing for now.
const PART_TURNED = {};
// a designed module (PARTS[t].role) acts as the stock part it replaces: drive, rcs, solar, tank, nuke, gen, batt
const roleOf = t => (typeof PARTS !== 'undefined' && PARTS[t] && PARTS[t].role) || t;
const FIXED_FACING = { has: t => t === 'rcs' || roleOf(t) === 'rcs' };   // drives turn now (Taylor): facing back they brake, sideways they shove
function PD(p) {
  const d = PARTS[p.t];
  if (!d || !(p.o & 1) || d.w === d.h) return d;
  return PART_TURNED[p.t] || (PART_TURNED[p.t] = Object.assign({}, d, { w: d.h, h: d.w }));
}
