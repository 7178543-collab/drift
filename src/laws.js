// ======================= LAWS: weapon component laws (docs/laws.md draft 3.2) =======================
// Port of tests/laws_check.py. tests/laws_parity.py checks the two agree.
// Units: design cell = 1 m, hull tile = 4 m, energy in MJ (1 power = 1 MJ), 1 damage = 0.1 MJ.
(function (root) {
  'use strict';
  const L = {
    TILE_M: 4, DMG_MJ: 0.1,
    MASS: { barrel: 0.30, rail: 1.00, breech: 0.50, mag: 0.35, cap: 0.40, ring: 0.30, fc: 0.25, rad: 0.15, frame: 0.25 },
    CAP_MJ: 2.0, CAP_RATE: 0.5, RAD_COOL: 0.5, EDGE_COOL: 0.10,
    PROP_MJ_PER_KG: 4.0, CHEM_EFF_MAX: 0.40, GAS_SHARE: 1 / 3,
    RAIL_EFF: 0.30, RAIL_MJ_PER_M: 1.5,
    PEN_SPEED: 800, PEN_NS_PER_HP: 100, FC_HORIZON: 1.0, RANGE_CAP: 400,
    CHARGE_PER_B3: 1.1, SLUG_PER_B3: 10.0, MOUNT_FRAME_PER_B2: 4, RING_T_PER_CELL: 4,
    MELT_AT: 2.0, MAG_M3_PER_CELL: 0.02, SLUG_T_PER_M3: 8.0, POWDER_T_PER_M3: 1.0, CASE_PER_CHARGE: 0.5,
    ROUND: { slug: { n: 'Slug', dmg: 1, pen: 1 }, ap: { n: 'AP', dmg: 0.75, pen: 2 }, he: { n: 'HE', dmg: 1, pen: 0 } },
    HE_FILL: 0.3, HE_MJ_PER_KG: 4.2, HE_COUPLING: 0.10,
    CLASSES: [[16, 'Small'], [144, 'Medium'], [512, 'Large']],
    RAIL_ACCEL: 32000, RAIL_MIN_SLUG: 0.25, ACC_CAP: 0.98, CONTROL_POWER: 0.25   // draft 3.2
  };
  const chemEff = len => L.CHEM_EFF_MAX * len / (len + 3);
  const massOf = parts => Object.keys(parts).reduce((s, k) => s + (L.MASS[k] || 0) * parts[k], 0);
  const key = (x, y) => x + ',' + y, N4 = [[1, 0], [-1, 0], [0, 1], [0, -1]];
  const cellList = cells => Object.entries(cells).map(([k, t]) => { const [x, y] = k.split(',').map(Number); return { x, y, t }; });
  const boundsOf = list => { let x0 = Infinity, x1 = -Infinity, y0 = Infinity, y1 = -Infinity; for (const c of list) { x0 = Math.min(x0, c.x); x1 = Math.max(x1, c.x); y0 = Math.min(y0, c.y); y1 = Math.max(y1, c.y); } return { x0, x1, y0, y1 }; };

  // (3.2) cooling: occupied faces touching air that reaches the outside. Sealed voids don't count.
  function exteriorEdges(cells) {
    const list = cellList(cells), b = boundsOf(list), start = key(b.x0 - 1, b.y0 - 1), seen = new Set([start]), q = [[b.x0 - 1, b.y0 - 1]];
    let n = 0;
    while (q.length) {
      const [x, y] = q.pop();
      for (const [dx, dy] of N4) {
        const X = x + dx, Y = y + dy, k = key(X, Y);
        if (cells[k]) n++;
        else if (X >= b.x0 - 1 && X <= b.x1 + 1 && Y >= b.y0 - 1 && Y <= b.y1 + 1 && !seen.has(k)) { seen.add(k); q.push([X, Y]); }
      }
    }
    return n;
  }
  // (3.2) turret tracking: angular inertia of the cell masses about the centre of the ring cells
  function turretInertia(cells) {
    const list = cellList(cells), rings = list.filter(c => c.t === 'ring');
    const cx = rings.reduce((a, c) => a + c.x, 0) / rings.length, cy = rings.reduce((a, c) => a + c.y, 0) / rings.length;
    return list.reduce((a, c) => a + (L.MASS[c.t] || 0) * ((c.x - cx) ** 2 + (c.y - cy) ** 2 + 1 / 6), 0);
  }
  const saturated = (base, n, gain) => L.ACC_CAP - (L.ACC_CAP - base) / (1 + gain * n);
  // (3.2) a round's mass and volume, casing included, the same in cargo, magazine and chamber
  function roundSize(kind, slug, charge) {
    if (kind === 'rail') return { kg: slug, m3: slug / L.SLUG_T_PER_M3 / 1000 };
    return { kg: slug + charge * (1 + L.CASE_PER_CHARGE), m3: slug / L.SLUG_T_PER_M3 / 1000 + charge / L.POWDER_T_PER_M3 / 1000 };
  }
  // (3.2) one railgun tick: load one round, then charge from what power is left after fire control, then fire
  function railTick(phase, stored, bank, bankRate, shipPower, controlPower, cargoReady) {
    if (phase === 'load') return { phase: cargoReady ? 'charge' : 'load', stored: 0, fired: false };
    stored += Math.min(bank - stored, bankRate, Math.max(0, shipPower - controlPower));
    if (stored >= bank - 1e-9 && shipPower >= controlPower) return { phase: 'load', stored: 0, fired: true };
    return { phase: 'charge', stored, fired: false };
  }

  // Leanest build for a spec: barrel/rail run, breech (cannon), magazine for one round, mount frame,
  // enough turret ring for its mass, plus the radiators asked for.
  // spec = { kind: 'chem'|'rail', cal: 1..3, len: barrel or rail metres, slug: kg,
  //          charge: kg (chem), caps: count (rail), rad: radiators, round: 'slug'|'ap'|'he' }
  function build(spec) {
    const b = spec.cal, rs = roundSize(spec.kind, spec.slug, spec.kind === 'chem' ? spec.charge : 0);
    const mag = Math.max(1, Math.ceil(rs.m3 / L.MAG_M3_PER_CELL - 1e-12));
    const parts = spec.kind === 'chem'
      ? { barrel: b * spec.len, breech: b * b, mag, frame: L.MOUNT_FRAME_PER_B2 * b * b, ring: 1, rad: spec.rad || 0 }
      : { rail: b * spec.len, cap: spec.caps, mag, frame: L.MOUNT_FRAME_PER_B2 * b * b, ring: 1, rad: spec.rad || 0 };
    for (let i = 0; i < 5; i++) parts.ring = Math.max(1, Math.ceil(massOf(parts) / L.RING_T_PER_CELL));
    const cells = Object.values(parts).reduce((a, c) => a + c, 0);
    const length = spec.len + b, width = Math.max(b, Math.ceil(cells / length));
    return { parts, cells, w: length, h: width };
  }
  // Lay counted parts out in a w×h box the same way tests/laws_check.py pack_layout does:
  // the run at the right edge, breech behind, then each part on the free cell touching the gun nearest the breech.
  function pack(kind, b, len, parts, W, H) {
    const right = W - len, top = Math.floor((H - b) / 2), cells = {}, run = kind === 'chem' ? 'barrel' : 'rail';
    if (top < 0 || right < (kind === 'chem' ? b : 0)) return null;
    for (let x = right; x < W; x++) for (let y = top; y < top + b; y++) cells[key(x, y)] = run;
    if (kind === 'chem') for (let x = right - b; x < right; x++) for (let y = top; y < top + b; y++) cells[key(x, y)] = 'breech';
    const free = p => p[0] >= 0 && p[0] < W && p[1] >= 0 && p[1] < H && !cells[key(p[0], p[1])];
    const front = new Map();
    for (const k of Object.keys(cells)) { const [x, y] = k.split(',').map(Number); for (const [dx, dy] of N4) if (free([x + dx, y + dy])) front.set(key(x + dx, y + dy), [x + dx, y + dy]); }
    const cy = top + (b - 1) / 2;
    for (const part of ['ring', 'mag', 'cap', 'fc', 'rad', 'frame']) for (let i = 0; i < (parts[part] || 0); i++) {
      if (!front.size) return null;
      let best = null, bk = null;
      for (const p of front.values()) { const k = [Math.abs(p[0] - right) + Math.abs(p[1] - cy), p[1], p[0]]; if (!bk || k[0] < bk[0] || (k[0] === bk[0] && (k[1] < bk[1] || (k[1] === bk[1] && k[2] < bk[2])))) { bk = k; best = p; } }
      cells[key(best[0], best[1])] = part; front.delete(key(best[0], best[1]));
      for (const [dx, dy] of N4) { const q = [best[0] + dx, best[1] + dy]; if (free(q)) front.set(key(q[0], q[1]), q); }
    }
    return { cells };
  }

  function compile(spec, shipPower) {
    const { parts, w, h } = build(spec);
    const lay = pack(spec.kind, spec.cal, spec.len, parts, w, h);
    if (!lay) return Object.assign(stats(spec, parts, w, h, { [key(0, 0)]: 'frame' }, true, ['Parts do not fit the box'], shipPower), {});
    return stats(spec, parts, w, h, lay.cells, true, [], shipPower);
  }

  // The laws themselves. spec: kind, cal, len, slug, charge (chem), caps (rail), round. parts: cell counts; cells: the placed layout.
  // shipPower: MJ per tick the ship can give this gun (rail charge); leave out to assume the bank's full rate.
  function stats(spec, parts, w, h, cells, turret, errors, shipPower) {
    const b = spec.cal, rnd = L.ROUND[spec.round || 'slug'];
    const m = spec.slug, slugMax = L.SLUG_PER_B3 * b ** 3, control = L.CONTROL_POWER * (parts.fc || 0);
    if (m > slugMax + 1e-9) errors.push('Slug too heavy for calibre ' + b + ' (max ' + slugMax + ' kg)');
    let E, waste, every, power, bank = 0, bankRate = 0;
    if (spec.kind === 'chem') {
      const c = spec.charge, cMax = L.CHARGE_PER_B3 * b ** 3;
      if (c > cMax + 1e-9) errors.push('Powder too much for calibre ' + b + ' (max ' + cMax.toFixed(1) + ' kg)');
      E = c * L.PROP_MJ_PER_KG * chemEff(spec.len) * m / (m + c * L.GAS_SHARE);
      waste = c * L.PROP_MJ_PER_KG - E;
      every = 1 + b;
      power = Math.floor(2 + 1.2 * m + 0.5);
    } else {
      const minSlug = L.RAIL_MIN_SLUG * b ** 3;
      if (m < minSlug - 1e-12) errors.push('Slug too light for a rail: at least ' + minSlug + ' kg at calibre ' + b);
      const caps = Math.max(1, spec.caps);
      bank = caps * L.CAP_MJ; bankRate = caps * L.CAP_RATE;
      E = Math.min(bank * L.RAIL_EFF, L.RAIL_MJ_PER_M * spec.len, m * L.RAIL_ACCEL * spec.len / 1e6);   // (3.2) speed ceiling from rail length
      waste = bank - E;
      const supply = shipPower == null ? bankRate + control : shipPower, recharge = Math.min(bankRate, Math.max(0, supply - control));
      every = recharge ? 1 + Math.ceil(bank / recharge - 1e-9) : Infinity;
      power = bank;
    }
    const rs = roundSize(spec.kind, m, spec.kind === 'chem' ? spec.charge : 0);
    const magShots = Math.floor(((parts.mag || 0) * L.MAG_M3_PER_CELL + 1e-12) / rs.m3);
    if (magShots < 1) errors.push('Magazine can’t hold one round: it needs ' + Math.ceil(rs.m3 / L.MAG_M3_PER_CELL - 1e-12) + ' magazine cells for a ' + (rs.m3 * 1000).toFixed(1) + ' L round');
    const v = Math.sqrt(2 * E * 1e6 / m), M = massOf(parts), area = w * h;
    const cls = L.CLASSES.find(c => area <= c[0]);
    if (!cls) errors.push('Too big: ' + area + ' cells is over the Large limit (512)');
    const he = spec.round === 'he' ? L.HE_FILL * m * L.HE_MJ_PER_KG * L.HE_COUPLING / L.DMG_MJ : 0;
    const inertia = turret && parts.ring ? turretInertia(cells) : null, edges = exteriorEdges(cells);
    return {
      spec, parts, cells, w, h, area, cls: cls ? cls[1] : 'Too big', tiles: Math.ceil(w / 4) * Math.ceil(h / 4), errors, turret,
      E, v, dmg: E / L.DMG_MJ * rnd.dmg, he,
      pen: rnd.pen > 0 && v >= L.PEN_SPEED, penHp: m * v / L.PEN_NS_PER_HP * rnd.pen,
      range: Math.min(L.RANGE_CAP, v * L.FC_HORIZON / L.TILE_M), every, power, bank, bankRate, controlPower: control, mass: M,
      inertia, sig: inertia != null ? 2 + 2 * Math.sqrt(inertia / parts.ring) : null,
      acc: turret ? saturated(Math.max(0.3, 0.86 - M / 360), parts.fc || 0, 0.5) : 1,
      waste, heatPerS: waste / every, edges, cool: L.EDGE_COOL * edges + L.RAD_COOL * (parts.rad || 0), heatCap: Math.max(M, waste / 1.8),
      ammoKg: rs.kg, ammoL: rs.m3 * 1000, magShots
    };
  }

  // ---------- compile a placed design (the gun designer) ----------
  // layout: { cells: { 'x,y': type } }, x grows toward the muzzle (right).
  // round: { type: 'slug'|'ap'|'he', slug: kg, powder: 0..1 share of the calibre's maximum }
  const TYPES = ['barrel', 'breech', 'rail', 'cap', 'mag', 'ring', 'fc', 'rad', 'frame'];
  function compileLayout(layout, round, shipPower) {
    const errors = [], cells = cellList(layout.cells || {});
    const parts = {}; TYPES.forEach(t => parts[t] = 0); cells.forEach(c => parts[c.t]++);
    if (!cells.length) return { empty: true, errors: ['Place some components'] };
    const xs = cells.map(c => c.x), ys = cells.map(c => c.y);
    const x0 = Math.min(...xs), y0 = Math.min(...ys), w = Math.max(...xs) - x0 + 1, h = Math.max(...ys) - y0 + 1;
    const at = (x, y) => layout.cells[x + ',' + y];
    // all one piece
    const seen = new Set([cells[0].x + ',' + cells[0].y]), stack = [cells[0]];
    while (stack.length) { const c = stack.pop(); for (const [dx, dy] of N4) { const k = (c.x + dx) + ',' + (c.y + dy); if (layout.cells[k] && !seen.has(k)) { seen.add(k); stack.push({ x: c.x + dx, y: c.y + dy }); } } }
    if (seen.size < cells.length) errors.push('Not all one piece: ' + (cells.length - seen.size) + ' cells are loose');
    // the barrels (or rail): each separate straight run is one barrel, a solid rectangle, calibre = rows, length = columns.
    // Several identical barrels on one mount (a Gatling) fire one round each per cycle and share the magazine,
    // ring, fire control, radiators and frame. Runs must be kept apart by at least one other cell, or they count as one.
    const kind = parts.rail && !parts.barrel ? 'rail' : 'chem', runT = kind === 'rail' ? 'rail' : 'barrel';
    if (parts.rail && parts.barrel) errors.push('Pick one: barrel (cannon) or rails (railgun), not both');
    const runCells = cells.filter(c => c.t === runT), runs = [], taken = new Set();
    for (const c0 of runCells) {
      const k0 = c0.x + ',' + c0.y; if (taken.has(k0)) continue;
      const comp = [], st = [c0]; taken.add(k0);
      while (st.length) { const c = st.pop(); comp.push(c); for (const [dx, dy] of N4) { const k = (c.x + dx) + ',' + (c.y + dy); if (at(c.x + dx, c.y + dy) === runT && !taken.has(k)) { taken.add(k); st.push({ x: c.x + dx, y: c.y + dy }); } } }
      runs.push(comp);
    }
    let cal = 1, len = 0;
    if (!runs.length) errors.push('No barrel or rails: place a straight run of barrel (cannon) or rail (railgun) cells');
    if (kind === 'rail' && runs.length > 1) errors.push('One rail per railgun: ' + runs.length + ' separate rail runs');
    runs.forEach((run, i) => {
      const bx0 = Math.min(...run.map(c => c.x)), bx1 = Math.max(...run.map(c => c.x)), by0 = Math.min(...run.map(c => c.y)), by1 = Math.max(...run.map(c => c.y));
      const rc = by1 - by0 + 1, rl = bx1 - bx0 + 1, name = runs.length > 1 ? 'Barrel ' + (i + 1) : 'The ' + (kind === 'rail' ? 'rails' : 'barrel');
      if (!i) { cal = rc; len = rl; }
      else if (rc !== cal || rl !== len) errors.push('All barrels must match: barrel ' + (i + 1) + ' is calibre ' + rc + ', ' + rl + ' m; barrel 1 is calibre ' + cal + ', ' + len + ' m');
      if (run.length !== rc * rl) errors.push(name + (kind === 'rail' ? ' must be' : ' must be') + ' one solid straight block (calibre = its height)');
      if (rc > 3) errors.push(name + ': calibre ' + rc + ' is too wide, 3 rows at most');
      for (const c of cells) if (c.x > bx1 && c.y >= by0 && c.y <= by1) { errors.push('Something sits in front of ' + (runs.length > 1 ? 'barrel ' + (i + 1) + '’s muzzle' : 'the muzzle')); break; }
      if (kind === 'chem') {
        let ok = true; const b = Math.min(rc, 3);
        for (let y = by0; y < by0 + b; y++) for (let x = bx0 - b; x < bx0; x++) if (at(x, y) !== 'breech') ok = false;
        if (!ok) errors.push((runs.length > 1 ? 'Barrel ' + (i + 1) + ' needs' : 'Needs') + ' a ' + b + '×' + b + ' breech right behind it');
      }
    });
    const N = Math.max(1, runs.length);
    cal = Math.min(cal, 3);
    if (kind === 'chem' && runs.length && parts.breech > N * cal * cal) errors.push('One breech per barrel: ' + (parts.breech - N * cal * cal) + ' extra breech cells');
    if (kind === 'rail') { if (parts.breech) errors.push('Railguns have no breech'); if (!parts.cap) errors.push('Railguns need capacitors'); }
    const needFrame = L.MOUNT_FRAME_PER_B2 * cal * cal * N;
    if (parts.frame < needFrame) errors.push('Mount too weak: needs ' + needFrame + ' frame cells for ' + (N > 1 ? N + ' barrels of ' : '') + 'calibre ' + cal + ' (has ' + parts.frame + ')');
    const turret = parts.ring > 0, M = massOf(parts), needRing = Math.ceil(M / L.RING_T_PER_CELL);
    if (turret && parts.ring < needRing) errors.push('Turret ring too small for ' + M.toFixed(1) + ' t: needs ' + needRing + ' ring cells (has ' + parts.ring + ')');
    const slug = Math.min(round.slug, L.SLUG_PER_B3 * cal ** 3);
    const spec = { kind, cal, len: Math.max(1, len), slug, charge: kind === 'rail' ? 0 : round.powder * L.CHARGE_PER_B3 * cal ** 3, caps: parts.cap, round: kind === 'rail' && round.type === 'he' ? 'slug' : round.type };
    const s = stats(spec, parts, w, h, layout.cells, turret, errors, shipPower);
    s.box = { x0, y0, x1: x0 + w - 1, y1: y0 + h - 1 };
    // N barrels: each fires one round per cycle, so power and waste heat scale by N; damage per round stays the law's.
    s.barrels = N; s.volley = s.dmg * N;
    if (N > 1) {
      s.power *= N; s.waste *= N; s.heatPerS *= N; s.heatCap = Math.max(s.mass, s.waste / 1.8);
      const rounds = Math.floor(((parts.mag || 0) * L.MAG_M3_PER_CELL + 1e-12) / (s.ammoL / 1000));
      s.magShots = Math.floor(rounds / N);
      if (rounds >= 1 && s.magShots < 1) s.errors.push('Magazine can’t hold a round for every barrel: it holds ' + rounds + ', needs ' + N);
    }
    return s;
  }

  // Design grids. Each class comes in an odd-height and an even-height shape, so any calibre has a true centre row:
  // odd calibres (1, 3) build on the odd grid, calibre 2 on the even one. Every shape stays inside the class area cap.
  const GRID = {
    S: { n: 'Small', w: 5, h: 3, even: { w: 4, h: 4 } },
    M: { n: 'Medium', w: 13, h: 11, even: { w: 12, h: 12 } },
    L: { n: 'Large', w: 33, h: 15, even: { w: 32, h: 16 } }
  };
  const gridFor = (cls, cal) => { const g = GRID[cls]; return cal % 2 ? { n: g.n, w: g.w, h: g.h } : { n: g.n, w: g.even.w, h: g.even.h }; };
  // the run (barrel or rail band) in a layout: rows it spans and its calibre, or null
  function bandOf(cells) {
    const run = cellList(cells).filter(c => c.t === 'barrel' || c.t === 'rail'); if (!run.length) return null;
    const b = boundsOf(run); return { y0: b.y0, y1: b.y1, x0: b.x0, x1: b.x1, cal: b.y1 - b.y0 + 1 };   // cal here is the band's height: it picks the odd or even grid so the band centres
  }
  // Stock blueprint, built symmetric: run on the centre line out to the muzzle edge, breech behind it, then each
  // part type in mirrored pairs (above/below the run), nearest the pivot first. Odd counts use a centre-line cell if free.
  function blueprint(kind, cal, len, fill, cls) {
    const { w: W, h: H } = gridFor(cls, cal), cells = {}, by = (H - cal) / 2, bx = W - len;
    for (let y = by; y < by + cal; y++) for (let x = bx; x < W; x++) cells[key(x, y)] = kind === 'rail' ? 'rail' : 'barrel';
    if (kind === 'chem') for (let y = by; y < by + cal; y++) for (let x = bx - cal; x < bx; x++) cells[key(x, y)] = 'breech';
    const px = kind === 'chem' ? bx - cal / 2 : W / 2, cy = (H - 1) / 2;   // pivot: the breech (cannon) or mid-rail
    const d = (x, y) => Math.hypot(x - px, (y - cy) * 1.15);
    const pairs = [], singles = [];
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      if (cells[key(x, y)]) continue;
      const my = H - 1 - y;
      if (my === y) singles.push({ x, y, d: d(x, y) }); else if (y < my) pairs.push({ x, y, my, d: d(x, y) });
    }
    pairs.sort((a, b) => a.d - b.d || b.x - a.x); singles.sort((a, b) => a.d - b.d || b.x - a.x);
    for (const [t, n0] of fill) {
      let n = n0;
      while (n > 0) {
        if (n % 2 && singles.length) { const c = singles.shift(); cells[key(c.x, c.y)] = t; n--; continue; }
        const p = pairs.shift(); if (!p) break;
        cells[key(p.x, p.y)] = t; cells[key(p.x, p.my)] = t; n -= 2;
      }
    }
    return { cells };
  }
  const STOCK = {
    lgun:  { n: 'Stock light gun', cls: 'S', layout: () => blueprint('chem', 1, 3, [['ring', 2], ['mag', 2], ['rad', 1], ['frame', 4]], 'S'), round: { type: 'slug', slug: 5.1, powder: 0.973 } },
    hgun:  { n: 'Stock heavy gun', cls: 'M', layout: () => blueprint('chem', 2, 10, [['ring', 12], ['mag', 40], ['frame', 56], ['rad', 8]], 'M'), round: { type: 'slug', slug: 23.2, powder: 8.17 / 8.8 } },
    rail:  { n: 'Stock railgun', cls: 'L', layout: () => blueprint('rail', 1, 32, [['cap', 15], ['mag', 8], ['frame', 196]], 'L'), round: { type: 'slug', slug: 9.73, powder: 1 } }
  };

  // Fewest radiators that keep nonstop fire under rated heat.
  function radsToStayCool(spec) {
    for (let r = 0; r <= 200; r++) { const s = compile(Object.assign({}, spec, { rad: r })); if (s.heatPerS <= s.cool) return r; }
    return 200;
  }
  // Output share at heat level h: 100% up to rated heat, falling to 50% at meltdown.
  const outputAt = h => 1 - Math.max(0, Math.min(0.5, 0.5 * (h - 1)));

  // ---------- 3.4 section 5: propulsion and power components (port of tests/laws_check.py compile_component) ----------
  // cells: { 'x,y': type } at 1 m. Returns stats plus errors[] (the Python raises; the designer lists them instead).
  const COMP_MASS = { drive_core: .75, drive_nozzle: .50, drive_frame: .50, rcs_core: .25, rcs_port: .125, rcs_frame: .125,
    gen_core: .25, gen_service: .25, gen_frame: .1875, nuke_core: 1, nuke_shell: .75, nuke_exchanger: .375,
    solar_cell: .125, battery_cell: .375, battery_bus: .125, tank_cell: .25, tank_shell: .25, rad: .15, frame: .25 };
  const COMP_TYPES = { drive: ['drive_core', 'drive_nozzle', 'drive_frame'], rcs: ['rcs_core', 'rcs_port', 'rcs_frame'],
    gen: ['gen_core', 'gen_service', 'gen_frame'], nuke: ['nuke_core', 'nuke_shell', 'nuke_exchanger'], solar: ['solar_cell'],
    batt: ['battery_cell', 'battery_bus'], tank: ['tank_cell', 'tank_shell'] };
  const COMP_CLASSES = { S: 16, M: 144, L: 512 };
  const CDIRS = { left: [-1, 0], right: [1, 0], up: [0, -1], down: [0, 1] };
  function openFaces(cells, type) {
    const list = cellList(cells), b = boundsOf(list), out = { left: 0, right: 0, up: 0, down: 0 };
    for (const c of list) {
      if (c.t !== type) continue;
      for (const [d, [dx, dy]] of Object.entries(CDIRS)) {
        let u = c.x + dx, v = c.y + dy;
        while (u >= b.x0 && u <= b.x1 && v >= b.y0 && v <= b.y1 && !cells[key(u, v)]) { u += dx; v += dy; }
        if (!(u >= b.x0 && u <= b.x1 && v >= b.y0 && v <= b.y1)) out[d]++;
      }
    }
    return out;
  }
  const shipFootprint = (w, h) => { const a = Math.ceil(w / 4), b = Math.ceil(h / 4); return [a + (a > 1 && a % 2 ? 1 : 0), b + (b > 1 && b % 2 ? 1 : 0)]; };
  function isConnected(cells) {
    const ks = Object.keys(cells); if (!ks.length) return false;
    const seen = new Set([ks[0]]), q = [ks[0]];
    while (q.length) { const [x, y] = q.pop().split(',').map(Number); for (const [dx, dy] of N4) { const k = key(x + dx, y + dy); if (cells[k] && !seen.has(k)) { seen.add(k); q.push(k); } } }
    return seen.size === ks.length;
  }
  function compileComponent(kind, cells, cls, openSides, sunlight) {
    const errors = [], list = cellList(cells || {});
    if (!COMP_TYPES[kind]) return { kind, errors: ['Unknown component kind'], empty: true };
    if (!list.length) return { kind, errors: ['Empty: place some cells'], empty: true };
    const allowed = new Set(COMP_TYPES[kind].concat(['rad', 'frame']));
    if (list.some(c => !allowed.has(c.t))) errors.push('Cells from another family: only ' + COMP_TYPES[kind].join(', ') + ', rad and frame');
    const b = boundsOf(list), w = b.x1 - b.x0 + 1, h = b.y1 - b.y0 + 1, area = w * h;
    if (area > COMP_CLASSES[cls || 'L']) errors.push('Too big: ' + area + ' cells is over the ' + (cls || 'L') + ' limit (' + COMP_CLASSES[cls || 'L'] + ')');
    if (!isConnected(cells)) errors.push('All cells must touch: the module is in pieces');
    const sides = openSides == null ? new Set(Object.keys(CDIRS)) : new Set(openSides), sun = sunlight == null ? 1 : sunlight;
    const n = {}; for (const t of Object.keys(COMP_MASS)) n[t] = 0; for (const c of list) if (n[c.t] != null) n[c.t]++;
    const missing = COMP_TYPES[kind].filter(t => !n[t]); if (missing.length) errors.push('Missing: ' + missing.join(', '));
    const mass = Object.keys(COMP_MASS).reduce((a, t) => a + n[t] * COMP_MASS[t], 0);
    const edges = exteriorEdges(cells), cool = L.EDGE_COOL * edges + L.RAD_COOL * n.rad + 0.6 * n.nuke_exchanger;
    let thrust = 0, rcs = 0, burn = 0, gen = 0, fuel = 0, store = 0, fuelcap = 0, heat = 0;
    let dir = { left: 0, right: 0, up: 0, down: 0 };
    if (kind === 'drive') {
      const f = openFaces(cells, 'drive_nozzle');
      thrust = Math.min(7.5 * n.drive_core, 15 * f.left, 15 * n.drive_frame);
      if (!(thrust > 0) && !missing.length) errors.push('Drive needs nozzles with a clear rear exhaust (left)');
      dir.left = thrust; burn = thrust / 60; heat = 0.25 * burn;
    } else if (kind === 'rcs') {
      const f = openFaces(cells, 'rcs_port');
      for (const d of Object.keys(CDIRS)) dir[d] = Math.min(2.75 * n.rcs_core, 22 * f[d], 5.5 * n.rcs_frame);
      rcs = Math.max(...Object.values(dir));
      if (!(rcs > 0) && !missing.length) errors.push('Thruster needs ports with a clear exhaust');
      burn = 0.5 * rcs / 22; heat = 0.25 * burn;
    } else if (kind === 'gen') { gen = 6 * Math.min(n.gen_core / 32, n.gen_service / 16, n.gen_frame / 16); fuel = 0.1 * (gen / 6); heat = 0.5 * gen; }
    else if (kind === 'nuke') { gen = 25 * Math.min(n.nuke_core / 32, n.nuke_shell / 16, n.nuke_exchanger / 16); fuel = 0.02 * (gen / 25); heat = 0.5 * gen; }
    else if (kind === 'solar') { gen = n.solar_cell / 16; heat = 0.25 * gen; }
    else if (kind === 'batt') store = 40 * Math.min(n.battery_cell / 12, n.battery_bus / 4);
    else if (kind === 'tank') fuelcap = 100 * Math.min(n.tank_cell / 12, n.tank_shell / 4);
    let fraction = heat ? Math.min(1, cool / heat) : 1;
    const avail = {}; for (const d of Object.keys(dir)) avail[d] = sides.has(d) ? dir[d] : 0;
    const availGen = kind === 'solar' ? gen * (sides.size ? sun : 0) : gen;
    const actualHeat = kind === 'solar' ? (gen ? heat * (availGen / gen) : 0) : heat;
    if (kind === 'solar') fraction = actualHeat ? Math.min(1, cool / actualHeat) : 1;
    const [fw, fh] = shipFootprint(w, h), sus = {}; for (const d of Object.keys(avail)) sus[d] = avail[d] * fraction;
    const clsName = Object.keys(COMP_CLASSES).find(k => area <= COMP_CLASSES[k]) || null;
    return { kind, cls: clsName, w, h, area, footprint: [fw, fh], tiles: fw * fh, mass, counts: n, thrust, rcs, burn, gen, fuel, store, fuelcap,
      explodes: kind === 'nuke', outerEdgeOnly: kind === 'solar', edges, cool, heatPerS: heat, sustainedFraction: fraction,
      exhaust: dir, availableExhaust: avail, sustainedExhaust: sus, availableGen: availGen, sustainedGen: availGen * fraction, sustainedFuel: fuel * fraction,
      placementOk: kind === 'solar' ? sides.size > 0 : (kind === 'drive' || kind === 'rcs') ? Object.values(avail).some(v => v > 0) : true,
      box: { x0: b.x0, y0: b.y0, x1: b.x1, y1: b.y1 }, cells, errors };
  }
  const STOCK_COMPONENT_ROWS = { drive: Array(4).fill('NCCF'), rcs: ['FPCF', 'CCCP', 'PCCC', 'FCPF'],
    gen: [...Array(2).fill('SSSSSSSS'), ...Array(4).fill('CCCCCCCC'), ...Array(2).fill('FFFFFFFF')],
    nuke: [...Array(2).fill('SSSSSSSS'), ...Array(4).fill('CCCCCCCC'), ...Array(2).fill('XXXXXXXX')],
    solar: Array(4).fill('PPPP'), batt: [...Array(3).fill('BBBB'), 'UUUU'], tank: [...Array(3).fill('TTTT'), 'SSSS'] };
  const STOCK_COMPONENT_KEY = { drive: { N: 'drive_nozzle', C: 'drive_core', F: 'drive_frame' }, rcs: { P: 'rcs_port', C: 'rcs_core', F: 'rcs_frame' },
    gen: { S: 'gen_service', C: 'gen_core', F: 'gen_frame' }, nuke: { S: 'nuke_shell', C: 'nuke_core', X: 'nuke_exchanger' },
    solar: { P: 'solar_cell' }, batt: { B: 'battery_cell', U: 'battery_bus' }, tank: { T: 'tank_cell', S: 'tank_shell' } };
  function stockComponent(kind) { const cells = {}; STOCK_COMPONENT_ROWS[kind].forEach((row, y) => [...row].forEach((ch, x) => { cells[key(x, y)] = STOCK_COMPONENT_KEY[kind][ch]; })); return cells; }

  root.LAWS = { COMP_MASS, COMP_TYPES, COMP_CLASSES, compileComponent, stockComponent, STOCK_COMPONENT_ROWS, openFaces, L, build, pack, compile, compileLayout, stats, blueprint, STOCK, GRID, gridFor, bandOf, TYPES, radsToStayCool, outputAt, chemEff, massOf, exteriorEdges, turretInertia, roundSize, railTick };
})(globalThis);
