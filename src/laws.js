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
    const b = spec.cal, rnd = L.ROUND[spec.round || 'slug'], errors = [];
    const { parts, w, h } = build(spec);
    let m = spec.slug, slugMax = L.SLUG_PER_B3 * b ** 3;
    if (m > slugMax + 1e-9) errors.push('Slug too heavy for calibre ' + b + ' (max ' + slugMax + ' kg)');
    let E, waste, every, power, ammo, vol;
    if (spec.kind === 'chem') {
      const c = spec.charge, cMax = L.CHARGE_PER_B3 * b ** 3;
      if (c > cMax + 1e-9) errors.push('Charge too big for calibre ' + b + ' (max ' + cMax.toFixed(1) + ' kg)');
      E = c * L.PROP_MJ_PER_KG * chemEff(spec.len) * m / (m + c * L.GAS_SHARE);
      waste = c * L.PROP_MJ_PER_KG - E;
      every = 1 + b;
      power = Math.round(2 + 1.2 * m);
      ammo = m + c * (1 + L.CASE_PER_CHARGE);
      vol = m / L.SLUG_T_PER_M3 / 1000 + c / L.POWDER_T_PER_M3 / 1000;
    } else {
      const eCap = spec.caps * L.CAP_MJ;
      E = Math.min(eCap * L.RAIL_EFF, L.RAIL_MJ_PER_M * spec.len);
      waste = eCap - E;
      every = Math.ceil(eCap / (spec.caps * L.CAP_RATE) - 1e-9);
      power = Math.round(eCap);
      ammo = m;
      vol = m / L.SLUG_T_PER_M3 / 1000;
    }
    const v = Math.sqrt(2 * E * 1e6 / m), M = massOf(parts), area = w * h;
    const cls = L.CLASSES.find(c => area <= c[0]);
    if (!cls) errors.push('Too big: ' + area + ' cells is over the Large limit (512)');
    let he = 0;
    if (spec.round === 'he') he = L.HE_FILL * m * L.HE_MJ_PER_KG * L.HE_COUPLING / L.DMG_MJ;
    return {
      spec, parts, w, h, area, cls: cls ? cls[1] : 'Too big', tiles: Math.ceil(w / 4) * Math.ceil(h / 4), errors,
      E, v, dmg: E / L.DMG_MJ * rnd.dmg, he,
      pen: rnd.pen > 0 && v >= L.PEN_SPEED, penHp: m * v / L.PEN_NS_PER_HP * rnd.pen,
      range: Math.min(L.RANGE_CAP, v * L.FC_HORIZON / L.TILE_M), every, power, mass: M,
      sig: 1.45 * M + 2, acc: Math.max(0.3, 0.86 - M / 360),
      waste, heatPerS: waste / every, cool: L.EDGE_COOL * 2 * (w + h) + L.RAD_COOL * (parts.rad || 0), heatCap: M,
      ammoKg: ammo, ammoL: vol * 1000, magShots: Math.floor(parts.mag * L.MAG_M3_PER_CELL / vol)
    };
  }

  // Fewest radiators that keep nonstop fire under rated heat.
  function radsToStayCool(spec) {
    for (let r = 0; r <= 200; r++) { const s = compile(Object.assign({}, spec, { rad: r })); if (s.heatPerS <= s.cool) return r; }
    return 200;
  }
  // Output share at heat level h: 100% up to rated heat, falling to 50% at meltdown.
  const outputAt = h => 1 - Math.max(0, Math.min(0.5, 0.5 * (h - 1)));

  root.LAWS = { L, build, compile, radsToStayCool, outputAt, chemEff, massOf };
})(globalThis);
