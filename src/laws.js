// ======================= LAWS: weapon component laws (docs/laws.md draft 3.1) =======================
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
    CLASSES: [[16, 'Small'], [144, 'Medium'], [512, 'Large']]
  };
  const chemEff = len => L.CHEM_EFF_MAX * len / (len + 3);
  const massOf = parts => Object.keys(parts).reduce((s, k) => s + L.MASS[k] * parts[k], 0);

  // Leanest build for a spec: barrel/rail run, breech (cannon), one magazine cell, mount frame,
  // enough turret ring for its mass, plus the radiators asked for.
  // spec = { kind: 'chem'|'rail', cal: 1..3, len: barrel or rail metres, slug: kg,
  //          charge: kg (chem), caps: count (rail), rad: radiators, round: 'slug'|'ap'|'he' }
  function build(spec) {
    const b = spec.cal, parts = spec.kind === 'chem'
      ? { barrel: b * spec.len, breech: b * b, mag: 1, frame: L.MOUNT_FRAME_PER_B2 * b * b, ring: 1, rad: spec.rad || 0 }
      : { rail: b * spec.len, cap: spec.caps, mag: 1, frame: L.MOUNT_FRAME_PER_B2 * b * b, ring: 1, rad: spec.rad || 0 };
    for (let i = 0; i < 5; i++) parts.ring = Math.max(1, Math.ceil(massOf(parts) / L.RING_T_PER_CELL));
    const cells = Object.values(parts).reduce((a, c) => a + c, 0);
    const length = spec.len + b, width = Math.max(b, Math.ceil(cells / length));
    return { parts, cells, w: length, h: width };
  }

  function compile(spec) {
    const { parts, w, h } = build(spec);
    return stats(spec, parts, w, h, true, []);
  }

  // The laws themselves. spec: kind, cal, len, slug, charge (chem), caps (rail), round. parts: cell counts.
  function stats(spec, parts, w, h, turret, errors) {
    const b = spec.cal, rnd = L.ROUND[spec.round || 'slug'];
    const m = spec.slug, slugMax = L.SLUG_PER_B3 * b ** 3;
    if (m > slugMax + 1e-9) errors.push('Slug too heavy for calibre ' + b + ' (max ' + slugMax + ' kg)');
    let E, waste, every, power, ammo, vol;
    if (spec.kind === 'chem') {
      const c = spec.charge, cMax = L.CHARGE_PER_B3 * b ** 3;
      if (c > cMax + 1e-9) errors.push('Powder too much for calibre ' + b + ' (max ' + cMax.toFixed(1) + ' kg)');
      E = c * L.PROP_MJ_PER_KG * chemEff(spec.len) * m / (m + c * L.GAS_SHARE);
      waste = c * L.PROP_MJ_PER_KG - E;
      every = 1 + b;
      power = Math.round(2 + 1.2 * m);
      ammo = m + c * (1 + L.CASE_PER_CHARGE);
      vol = m / L.SLUG_T_PER_M3 / 1000 + c / L.POWDER_T_PER_M3 / 1000;
    } else {
      const caps = Math.max(1, spec.caps), eCap = caps * L.CAP_MJ;
      E = Math.min(eCap * L.RAIL_EFF, L.RAIL_MJ_PER_M * spec.len);
      waste = eCap - E;
      every = Math.ceil(eCap / (caps * L.CAP_RATE) - 1e-9);
      power = Math.round(eCap);
      ammo = m;
      vol = m / L.SLUG_T_PER_M3 / 1000;
    }
    const v = Math.sqrt(2 * E * 1e6 / m), M = massOf(parts), area = w * h;
    const cls = L.CLASSES.find(c => area <= c[0]);
    if (!cls) errors.push('Too big: ' + area + ' cells is over the Large limit (512)');
    const he = spec.round === 'he' ? L.HE_FILL * m * L.HE_MJ_PER_KG * L.HE_COUPLING / L.DMG_MJ : 0;
    return {
      spec, parts, w, h, area, cls: cls ? cls[1] : 'Too big', tiles: Math.ceil(w / 4) * Math.ceil(h / 4), errors, turret,
      E, v, dmg: E / L.DMG_MJ * rnd.dmg, he,
      pen: rnd.pen > 0 && v >= L.PEN_SPEED, penHp: m * v / L.PEN_NS_PER_HP * rnd.pen,
      range: Math.min(L.RANGE_CAP, v * L.FC_HORIZON / L.TILE_M), every, power, mass: M,
      sig: turret ? 1.45 * M + 2 : null,
      acc: turret ? Math.max(0.3, 0.86 - M / 360 + 0.05 * (parts.fc || 0)) : 1,
      waste, heatPerS: waste / every, cool: L.EDGE_COOL * 2 * (w + h) + L.RAD_COOL * (parts.rad || 0), heatCap: M,
      ammoKg: ammo, ammoL: vol * 1000, magShots: Math.floor((parts.mag || 0) * L.MAG_M3_PER_CELL / vol)
    };
  }

  // ---------- compile a placed design (the gun designer) ----------
  // layout: { cells: { 'x,y': type } }, x grows toward the muzzle (right).
  // round: { type: 'slug'|'ap'|'he', slug: kg, powder: 0..1 share of the calibre's maximum }
  const TYPES = ['barrel', 'breech', 'rail', 'cap', 'mag', 'ring', 'fc', 'rad', 'frame'];
  function compileLayout(layout, round) {
    const errors = [], cells = Object.entries(layout.cells || {}).map(([k, t]) => { const [x, y] = k.split(',').map(Number); return { x, y, t }; });
    const parts = {}; TYPES.forEach(t => parts[t] = 0); cells.forEach(c => parts[c.t]++);
    if (!cells.length) return { empty: true, errors: ['Place some components'] };
    const xs = cells.map(c => c.x), ys = cells.map(c => c.y);
    const x0 = Math.min(...xs), y0 = Math.min(...ys), w = Math.max(...xs) - x0 + 1, h = Math.max(...ys) - y0 + 1;
    const at = (x, y) => layout.cells[x + ',' + y];
    // all one piece
    const seen = new Set([cells[0].x + ',' + cells[0].y]), stack = [cells[0]];
    while (stack.length) { const c = stack.pop(); for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const k = (c.x + dx) + ',' + (c.y + dy); if (layout.cells[k] && !seen.has(k)) { seen.add(k); stack.push({ x: c.x + dx, y: c.y + dy }); } } }
    if (seen.size < cells.length) errors.push('Not all one piece: ' + (cells.length - seen.size) + ' cells are loose');
    // the barrel (or rail) band: a solid rectangle, calibre = rows, length = columns
    const kind = parts.rail && !parts.barrel ? 'rail' : 'chem', runT = kind === 'rail' ? 'rail' : 'barrel';
    if (parts.rail && parts.barrel) errors.push('Pick one: barrel (cannon) or rails (railgun), not both');
    const run = cells.filter(c => c.t === runT);
    let cal = 1, len = 0, bx0 = 0, bx1 = -1, by0 = 0;
    if (!run.length) errors.push('No barrel or rails: place a straight run of barrel (cannon) or rail (railgun) cells');
    else {
      bx0 = Math.min(...run.map(c => c.x)); bx1 = Math.max(...run.map(c => c.x));
      by0 = Math.min(...run.map(c => c.y)); const by1 = Math.max(...run.map(c => c.y));
      cal = by1 - by0 + 1; len = bx1 - bx0 + 1;
      if (run.length !== cal * len) errors.push('The ' + (kind === 'rail' ? 'rails' : 'barrel') + ' must be one solid straight block (calibre = its height)');
      if (cal > 3) errors.push('Calibre ' + cal + ' is too wide: 3 rows at most');
      for (const c of cells) if (c.x > bx1 && c.y >= by0 && c.y <= by1) { errors.push('Something sits in front of the muzzle'); break; }
    }
    cal = Math.min(cal, 3);
    if (kind === 'chem' && run.length) {
      let ok = true;
      for (let y = by0; y < by0 + cal; y++) for (let x = bx0 - cal; x < bx0; x++) if (at(x, y) !== 'breech') ok = false;
      if (!ok) errors.push('Needs a ' + cal + '×' + cal + ' breech right behind the barrel');
      else if (parts.breech > cal * cal) errors.push('Only one breech: ' + (parts.breech - cal * cal) + ' extra breech cells');
    }
    if (kind === 'rail') { if (parts.breech) errors.push('Railguns have no breech'); if (!parts.cap) errors.push('Railguns need capacitors'); }
    if (!parts.mag) errors.push('Needs a magazine');
    const needFrame = L.MOUNT_FRAME_PER_B2 * cal * cal;
    if (parts.frame < needFrame) errors.push('Mount too weak: needs ' + needFrame + ' frame cells for calibre ' + cal + ' (has ' + parts.frame + ')');
    const turret = parts.ring > 0, M = massOf(parts), needRing = Math.ceil(M / L.RING_T_PER_CELL);
    if (turret && parts.ring < needRing) errors.push('Turret ring too small for ' + M.toFixed(1) + ' t: needs ' + needRing + ' ring cells (has ' + parts.ring + ')');
    const slug = Math.min(round.slug, L.SLUG_PER_B3 * cal ** 3);
    const spec = { kind, cal, len: Math.max(1, len), slug, charge: round.powder * L.CHARGE_PER_B3 * cal ** 3, caps: parts.cap, round: kind === 'rail' && round.type === 'he' ? 'slug' : round.type };
    const s = stats(spec, parts, w, h, turret, errors);
    s.box = { x0, y0, x1: x0 + w - 1, y1: y0 + h - 1 };
    return s;
  }

  // Stock blueprints as layouts: barrel band centred, breech behind, the rest filled in from the back.
  function blueprint(kind, cal, len, fill, W, H) {
    const cells = {}, by = Math.floor((H - cal) / 2), bx = W - len;
    for (let y = by; y < by + cal; y++) for (let x = bx; x < W; x++) cells[x + ',' + y] = kind === 'rail' ? 'rail' : 'barrel';
    if (kind === 'chem') for (let y = by; y < by + cal; y++) for (let x = bx - cal; x < bx; x++) cells[x + ',' + y] = 'breech';
    const order = []; for (const [t, n] of fill) for (let i = 0; i < n; i++) order.push(t);
    // fill outward from the barrel's back, nearest cells first, never in front of the muzzle
    const free = [];
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (!cells[x + ',' + y]) free.push({ x, y, d: Math.abs(x - bx) + Math.abs(y - (by + (cal - 1) / 2)) });
    free.sort((a, b) => a.d - b.d || a.y - b.y || a.x - b.x);
    order.forEach((t, i) => { const f = free[i]; if (f) cells[f.x + ',' + f.y] = t; });
    return { cells };
  }
  const STOCK = {
    lgun:  { n: 'Stock light gun', cls: 'S', layout: () => blueprint('chem', 1, 3, [['mag', 2], ['ring', 1], ['rad', 1], ['frame', 5]], 4, 4), round: { type: 'slug', slug: 5.1, powder: 0.973 } },
    hgun:  { n: 'Stock heavy gun', cls: 'M', layout: () => blueprint('chem', 2, 10, [['mag', 40], ['ring', 10], ['rad', 7], ['frame', 55]], 12, 12), round: { type: 'slug', slug: 23.2, powder: 8.17 / 8.8 } },
    rail:  { n: 'Stock railgun', cls: 'L', layout: () => blueprint('rail', 1, 32, [['cap', 15], ['mag', 8], ['frame', 197]], 32, 16), round: { type: 'slug', slug: 9.73, powder: 1 } }
  };
  const GRID = { S: { n: 'Small', w: 4, h: 4 }, M: { n: 'Medium', w: 12, h: 12 }, L: { n: 'Large', w: 32, h: 16 } };

  // Fewest radiators that keep nonstop fire under rated heat.
  function radsToStayCool(spec) {
    for (let r = 0; r <= 200; r++) { const s = compile(Object.assign({}, spec, { rad: r })); if (s.heatPerS <= s.cool) return r; }
    return 200;
  }
  // Output share at heat level h: 100% up to rated heat, falling to 50% at meltdown.
  const outputAt = h => 1 - Math.max(0, Math.min(0.5, 0.5 * (h - 1)));

  root.LAWS = { L, build, compile, compileLayout, stats, blueprint, STOCK, GRID, TYPES, radsToStayCool, outputAt, chemEff, massOf };
})(globalThis);
