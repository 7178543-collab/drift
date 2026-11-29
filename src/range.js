// ======================= RANGE: firing range for feeling the weapon laws =======================
// Build a gun from the laws (src/laws.js), shoot it at a jinking armour block, watch heat climb
// into overdrive and meltdown. Test stand only: guns aim freely here whatever their mount.
(function (root) {
  'use strict';
  const PRESETS = {
    lgun:   { n: 'Stock light gun', kind: 'chem', cal: 1, len: 4,  slug: 5.1,  charge: 0.928, caps: 15, round: 'slug' },
    hgun:   { n: 'Stock heavy gun', kind: 'chem', cal: 2, len: 10, slug: 23.2, charge: 8.17,  caps: 15, round: 'slug' },
    rail:   { n: 'Stock railgun',   kind: 'rail', cal: 1, len: 32, slug: 9.73, charge: 1.1,   caps: 15, round: 'slug' },
    big:    { n: 'Calibre-3 cannon', kind: 'chem', cal: 3, len: 13, slug: 270,  charge: 29.7,  caps: 15, round: 'slug' },
    needle: { n: 'Needle sniper',   kind: 'chem', cal: 1, len: 12, slug: 0.4,  charge: 1.1,   caps: 15, round: 'slug' },
    hotrail:{ n: 'Overloaded railgun', kind: 'rail', cal: 1, len: 32, slug: 9.73, charge: 1.1, caps: 30, round: 'slug', rad: 0 }
  };
  const TARGET = { cols: 6, rows: 3, hp: 40 };           // armour block, 1 tile per plate (4 m)
  const SPEEDS = { still: 0, slow: 6, fast: 14 };        // tiles/s jink speed
  let R = null;                                          // range state while open

  const css = `
.range-sheet { position: fixed; inset: 0; z-index: 86; background: #05070a; color: #d8dee8; display: flex; flex-direction: column; font-size: 13px; }
.range-sheet[hidden] { display: none; }
.range-head { display: flex; gap: 6px; align-items: center; padding: 6px 10px; border-bottom: 1px solid #1f2630; flex-wrap: wrap; }
.range-head b { font-family: 'Chakra Petch', var(--sans, sans-serif); font-size: 18px; letter-spacing: 0.1em; text-transform: uppercase; color: #e8923a; }
.range-head .spacer { flex: 1; }
.range-head select { max-width: 170px; }
.range-main { flex: 1; min-height: 0; display: flex; }
.range-side { width: 290px; flex: none; overflow-y: auto; padding: 8px 10px 12px; border-right: 1px solid #1f2630; }
.range-side h4 { margin: 10px 0 4px; font-size: 11px; letter-spacing: 0.08em; text-transform: uppercase; color: #7d8896; }
.range-row { display: grid; grid-template-columns: 92px 1fr 62px; align-items: center; gap: 6px; margin: 3px 0; }
.range-row input[type=range] { width: 100%; accent-color: #e8923a; }
.range-row output { text-align: right; font-variant-numeric: tabular-nums; }
.range-seg { display: flex; gap: 4px; flex-wrap: wrap; }
.range-seg button { flex: 1; min-width: 0; padding: 5px 4px; }
.range-stats { display: grid; grid-template-columns: 1fr auto; gap: 1px 8px; font-variant-numeric: tabular-nums; }
.range-stats span:nth-child(odd) { color: #9aa8bb; }
.range-err { color: #ff8a7a; margin: 4px 0; }
.range-hint { color: #7d8896; font-size: 12px; margin: 6px 0 0; }
.range-stage { flex: 1; min-width: 0; position: relative; }
.range-stage canvas { position: absolute; inset: 0; width: 100%; height: 100%; display: block; touch-action: none; }
.range-ctl { position: absolute; left: 8px; right: 8px; bottom: 8px; display: flex; gap: 6px; align-items: center; flex-wrap: wrap; pointer-events: none; }
.range-ctl > * { pointer-events: auto; }
.range-ctl .fire { background: #e8923a; border-color: #e8923a; color: #1a0e04; font-weight: 700; min-width: 84px; }
.range-ctl .spacer { flex: 1; pointer-events: none; }
@media (max-width: 900px) { .range-side { width: 250px; } .range-row { grid-template-columns: 78px 1fr 54px; } }
`;

  function el(tag, attrs, html) { const e = document.createElement(tag); Object.assign(e, attrs || {}); if (html != null) e.innerHTML = html; return e; }
  const $r = id => document.getElementById(id);
  const fmt = (x, d = 0) => Number(x).toLocaleString('en-CA', { minimumFractionDigits: d, maximumFractionDigits: d });

  function openRange() {
    let sheet = $r('range-sheet');
    if (!sheet) {
      document.head.appendChild(el('style', { id: 'range-css' }, css));
      sheet = el('div', { id: 'range-sheet', className: 'range-sheet' });
      sheet.setAttribute('role', 'dialog'); sheet.setAttribute('aria-label', 'Firing range');
      sheet.innerHTML = `
<div class="range-head"><b>Range</b>
  <select id="rg-preset" aria-label="Load a test gun">${Object.entries(PRESETS).map(([k, p]) => `<option value="${k}">${p.n}</option>`).join('')}</select>
  <span class="spacer"></span>
  <button class="btn" id="rg-close" type="button">Shipyard</button></div>
<div class="range-main">
  <div class="range-side" id="rg-side">
    <div class="range-seg" id="rg-kind"><button class="btn" data-kind="chem" type="button">Cannon</button><button class="btn" data-kind="rail" type="button">Railgun</button></div>
    <h4>Gun</h4>
    <div class="range-row"><label for="rg-cal">Calibre</label><input id="rg-cal" type="range" min="1" max="3" step="1"><output id="rg-cal-o"></output></div>
    <div class="range-row"><label for="rg-len" id="rg-len-l">Barrel</label><input id="rg-len" type="range" min="2" max="40" step="1"><output id="rg-len-o"></output></div>
    <div class="range-row" id="rg-charge-row"><label for="rg-charge">Powder</label><input id="rg-charge" type="range" min="5" max="100" step="1"><output id="rg-charge-o"></output></div>
    <div class="range-row" id="rg-caps-row"><label for="rg-caps">Capacitors</label><input id="rg-caps" type="range" min="1" max="40" step="1"><output id="rg-caps-o"></output></div>
    <div class="range-row"><label for="rg-slug">Slug</label><input id="rg-slug" type="range" min="0" max="1000" step="1"><output id="rg-slug-o"></output></div>
    <div class="range-row"><label for="rg-rad">Radiators</label><input id="rg-rad" type="range" min="0" max="60" step="1"><output id="rg-rad-o"></output></div>
    <div class="range-seg"><button class="btn" id="rg-autorad" type="button">Just enough radiators</button></div>
    <h4>Round</h4>
    <div class="range-seg" id="rg-round"><button class="btn" data-round="slug" type="button">Slug</button><button class="btn" data-round="ap" type="button">AP</button><button class="btn" data-round="he" type="button">HE</button></div>
    <div id="rg-err"></div>
    <h4>What the laws give</h4>
    <div class="range-stats" id="rg-stats"></div>
    <h4>Target</h4>
    <div class="range-row"><label for="rg-dist">Distance</label><input id="rg-dist" type="range" min="20" max="420" step="5"><output id="rg-dist-o"></output></div>
    <div class="range-seg" id="rg-speed"><button class="btn" data-speed="still" type="button">Still</button><button class="btn" data-speed="slow" type="button">Slow</button><button class="btn" data-speed="fast" type="button">Jinking</button></div>
    <p class="range-hint">Target: 6×3 armour plates, 40 hp each (24×12 m). Test stand: every gun aims freely here.</p>
  </div>
  <div class="range-stage"><canvas id="rg-cv" aria-label="Firing range"></canvas>
    <div class="range-ctl">
      <button class="btn fire" id="rg-fire" type="button">Fire</button>
      <button class="btn" id="rg-auto" type="button" aria-pressed="false">Auto</button>
      <button class="btn" id="rg-push" type="button" aria-pressed="false">Push</button>
      <span class="spacer"></span>
      <button class="btn" id="rg-reset" type="button">New target</button>
      <button class="btn" id="rg-rebuild" type="button">Cool / rebuild</button>
    </div></div>
</div>`;
      document.body.appendChild(sheet);
      wire();
    }
    sheet.hidden = false;
    R = R || { spec: null, gun: null, heat: 0, cd: 0, dead: false, shots: 0, hits: 0, dealt: 0, t0: 0, clock: 0,
      proj: [], fx: [], target: null, dist: 160, speed: 'slow', auto: false, push: false, raf: 0, last: 0, log: '' };
    if (!R.spec) loadPreset('lgun');
    newTarget(); resetGun(); syncUI();
    R.last = performance.now(); cancelAnimationFrame(R.raf); R.raf = requestAnimationFrame(frame);
  }
  function closeRange() { if (R) cancelAnimationFrame(R.raf); const s = $r('range-sheet'); if (s) s.hidden = true; }

  function loadPreset(k) {
    const p = PRESETS[k];
    R.spec = { kind: p.kind, cal: p.cal, len: p.len, slug: p.slug, charge: p.charge, caps: p.caps, round: p.round, rad: 0 };
    R.spec.rad = p.rad != null ? p.rad : LAWS.radsToStayCool(R.spec);
    recompile();
  }
  function recompile() { R.gun = LAWS.compile(R.spec); }
  function resetGun() { R.heat = 0; R.cd = 0; R.dead = false; R.shots = 0; R.hits = 0; R.dealt = 0; R.t0 = R.clock; R.log = ''; R.meltT = null; R.proj = []; }
  function newTarget() {
    R.target = { x: R.dist, y: 0, vy: 0, nextJink: 0, hp: Array.from({ length: TARGET.rows }, () => Array(TARGET.cols).fill(TARGET.hp)) };
  }

  // slug slider is logarithmic between 0.1 kg and the calibre's maximum
  const slugMax = () => LAWS.L.SLUG_PER_B3 * R.spec.cal ** 3;
  const slugFromPos = pos => Math.exp(Math.log(0.1) + (Math.log(slugMax()) - Math.log(0.1)) * pos / 1000);
  const posFromSlug = kg => Math.round((Math.log(Math.max(0.1, kg)) - Math.log(0.1)) / (Math.log(slugMax()) - Math.log(0.1)) * 1000);
  const chargeMax = () => LAWS.L.CHARGE_PER_B3 * R.spec.cal ** 3;

  function wire() {
    $r('rg-close').onclick = closeRange;
    document.addEventListener('keydown', e => { const s = $r('range-sheet'); if (s && !s.hidden && e.key === 'Escape') closeRange(); });
    $r('rg-preset').onchange = e => { loadPreset(e.target.value); resetGun(); syncUI(); };
    $r('rg-kind').onclick = e => { const b = e.target.closest('[data-kind]'); if (!b) return; R.spec.kind = b.dataset.kind; if (R.spec.kind === 'rail' && R.spec.round === 'he') R.spec.round = 'slug'; changed(); };
    $r('rg-round').onclick = e => { const b = e.target.closest('[data-round]'); if (!b) return; R.spec.round = b.dataset.round; changed(); };
    $r('rg-speed').onclick = e => { const b = e.target.closest('[data-speed]'); if (!b) return; R.speed = b.dataset.speed; syncUI(); };
    const slide = (id, fn) => $r(id).addEventListener('input', e => { fn(Number(e.target.value)); changed(); });
    slide('rg-cal', v => { const sf = R.spec.slug / slugMax(), cf = R.spec.charge / chargeMax(); R.spec.cal = v; R.spec.slug = +(sf * slugMax()).toPrecision(3); R.spec.charge = cf * chargeMax(); });
    slide('rg-len', v => { R.spec.len = v; });
    slide('rg-charge', v => { R.spec.charge = chargeMax() * v / 100; });
    slide('rg-caps', v => { R.spec.caps = v; });
    slide('rg-slug', v => { R.spec.slug = +slugFromPos(v).toPrecision(3); });
    slide('rg-rad', v => { R.spec.rad = v; });
    $r('rg-autorad').onclick = () => { R.spec.rad = LAWS.radsToStayCool(R.spec); changed(); };
    $r('rg-dist').addEventListener('input', e => { R.dist = Number(e.target.value); R.target.x = R.dist; syncUI(); });
    $r('rg-fire').onclick = () => fire(true);
    $r('rg-auto').onclick = () => { R.auto = !R.auto; syncUI(); };
    $r('rg-push').onclick = () => { R.push = !R.push; syncUI(); };
    $r('rg-reset').onclick = () => { newTarget(); R.dealt = 0; R.hits = 0; R.shots = 0; R.t0 = R.clock; };
    $r('rg-rebuild').onclick = () => { resetGun(); };
  }
  function changed() { recompile(); resetGun(); syncUI(); }

  function syncUI() {
    const s = R.spec, g = R.gun, rail = s.kind === 'rail';
    document.querySelectorAll('#rg-kind [data-kind]').forEach(b => b.setAttribute('aria-pressed', b.dataset.kind === s.kind));
    document.querySelectorAll('#rg-round [data-round]').forEach(b => { b.setAttribute('aria-pressed', b.dataset.round === s.round); b.hidden = rail && b.dataset.round === 'he'; });
    document.querySelectorAll('#rg-speed [data-speed]').forEach(b => b.setAttribute('aria-pressed', b.dataset.speed === R.speed));
    $r('rg-charge-row').hidden = rail; $r('rg-caps-row').hidden = !rail;
    $r('rg-len-l').textContent = rail ? 'Rails' : 'Barrel';
    $r('rg-cal').value = s.cal; $r('rg-cal-o').textContent = s.cal;
    $r('rg-len').value = s.len; $r('rg-len-o').textContent = s.len + ' m';
    $r('rg-charge').value = Math.round(s.charge / chargeMax() * 100); $r('rg-charge-o').textContent = fmt(s.charge, s.charge < 10 ? 2 : 1) + ' kg';
    $r('rg-caps').value = s.caps; $r('rg-caps-o').textContent = s.caps;
    $r('rg-slug').value = posFromSlug(s.slug); $r('rg-slug-o').textContent = fmt(s.slug, s.slug < 10 ? 2 : 0) + ' kg';
    $r('rg-rad').value = s.rad; $r('rg-rad-o').textContent = s.rad;
    $r('rg-dist').value = R.dist; $r('rg-dist-o').textContent = R.dist + ' t';
    $r('rg-auto').setAttribute('aria-pressed', R.auto); $r('rg-push').setAttribute('aria-pressed', R.push);
    $r('rg-err').innerHTML = g.errors.map(e => '<div class="range-err">' + e + '</div>').join('');
    const row = (k, v) => '<span>' + k + '</span><span>' + v + '</span>';
    $r('rg-stats').innerHTML = [
      row('Damage', fmt(g.dmg) + (g.he ? ' + ' + fmt(g.he) + ' blast' : '')),
      row('Every', g.every + ' s  (' + fmt(g.dmg / g.every, 1) + '/s)'),
      row('Speed', fmt(g.v) + ' m/s'),
      row('Range', fmt(g.range) + ' tiles (' + fmt(g.range * 4) + ' m)'),
      row('Penetrates', g.pen ? 'yes, ' + fmt(g.penHp) + ' hp deep' : 'no'),
      row('Heat in', fmt(g.heatPerS, 1) + ' MJ/s'),
      row('Cooling', fmt(g.cool, 1) + ' MJ/s'),
      row('Rated heat', fmt(g.heatCap) + ' MJ'),
      row('Mass', fmt(g.mass, 1) + ' t'),
      row('Size', g.w + '×' + g.h + ' m, ' + g.tiles + ' tile' + (g.tiles === 1 ? '' : 's') + ' (' + g.cls + ')'),
      row('Tracking', 'sig ' + fmt(g.sig)),
      row('Power / shot', g.power),
      row('Round', fmt(g.ammoKg, 1) + ' kg, ' + fmt(g.ammoL, 1) + ' L'),
    ].join('');
  }

  // ---------- firing ----------
  function fire(manual) {
    const g = R.gun, t = R.target;
    if (R.dead || R.cd > 0 || g.errors.length) return false;
    const h = R.heat / g.heatCap;
    if (!manual && !R.push && (R.heat + g.waste) / g.heatCap > 1) return false;   // auto holds below rated heat
    if (R.target.x > g.range) { if (manual) flash('Out of range'); return false; }
    const out = LAWS.outputAt(h), vT = g.v / 4;                         // tiles/s
    // lead the target assuming it keeps its current velocity, plus a little aim error
    // aim at a surviving plate (the gunner picks what's left), leading the target
    const alive = []; t.hp.forEach((row, r) => { if (row.some(v => v > 0)) alive.push(r); });
    const aimY = alive.length ? alive[Math.floor(Math.random() * alive.length)] - TARGET.rows / 2 + 0.5 : 0;
    let tof = t.x / vT; for (let i = 0; i < 3; i++) tof = Math.hypot(t.x, t.y + aimY + t.vy * tof) / vT;
    const err = (1 - g.acc) * 0.004 * (Math.random() * 2 - 1);
    const ang = Math.atan2(t.y + aimY + t.vy * tof, t.x) + err;
    R.proj.push({ x: 0, y: 0, vx: Math.cos(ang) * vT, vy: Math.sin(ang) * vT, dmg: g.dmg * out, he: g.he * out, pen: g.pen, penHp: g.penHp, life: g.range / vT + 0.5, kind: R.spec.kind });
    R.heat += g.waste + g.E * (1 - out);
    R.cd = g.every; R.shots++;
    R.fx.push({ t: R.clock, x: 0, y: 0, kind: 'muzzle' });
    if (R.heat / g.heatCap >= LAWS.L.MELT_AT) meltdown();
    return true;
  }
  function meltdown() { R.dead = true; R.meltT = R.clock - R.t0; R.fx.push({ t: R.clock, x: 0, y: 0, kind: 'melt' }); flash('MELTDOWN after ' + R.shots + ' shots'); }
  function flash(msg) { R.log = msg; R.logT = R.clock; }

  function hitTarget(p) {
    const t = R.target, H = TARGET.rows, W = TARGET.cols;
    const row = Math.floor(p.y - (t.y - H / 2)); if (row < 0 || row >= H) return false;
    let dmg = p.dmg, budget = p.pen ? p.penHp : Infinity, col = 0, landed = false;
    while (col < W && t.hp[row][col] <= 0) col++;
    if (col >= W) return false;                                         // row already gone: flies through
    for (; col < W && dmg > 0; col++) {
      if (t.hp[row][col] <= 0) continue;
      const take = Math.min(t.hp[row][col], dmg);
      t.hp[row][col] -= take; dmg -= take; R.dealt += take; landed = true;
      if (!p.pen) break;
      budget -= TARGET.hp; if (budget <= 0) break;                      // out of momentum
    }
    if (p.he > 0) {                                                     // blast over the plates around the impact
      const c0 = Math.min(col, W - 1), cells = [];
      for (let r = row - 1; r <= row + 1; r++) for (let c = c0 - 1; c <= c0 + 1; c++) if (r >= 0 && r < H && c >= 0 && c < W && t.hp[r][c] > 0) cells.push([r, c]);
      cells.forEach(([r, c]) => { const take = Math.min(t.hp[r][c], p.he / cells.length); t.hp[r][c] -= take; R.dealt += take; });
    }
    if (landed) R.hits++;
    R.fx.push({ t: R.clock, x: t.x - W / 2 + Math.min(col, W - 1), y: p.y, kind: p.pen ? 'pen' : 'hit' });
    if (t.hp.every(r => r.every(v => v <= 0))) { flash('Target destroyed in ' + fmt(R.clock - R.t0, 1) + ' s'); R.respawnAt = R.clock + 0.9; }
    return true;
  }

  function step(dt) {
    const g = R.gun, t = R.target;
    R.clock += dt;
    R.cd = Math.max(0, R.cd - dt);
    if (R.respawnAt && R.clock >= R.respawnAt) { R.respawnAt = 0; newTarget(); }
    if (!R.dead) R.heat = Math.max(0, R.heat - g.cool * dt);
    // target jinks: new random sideways speed every 1-2.5 s, kept within +-20 tiles of the line
    const sp = SPEEDS[R.speed];
    if (R.clock >= t.nextJink) { t.vy = sp * (Math.random() * 2 - 1); t.nextJink = R.clock + 1 + Math.random() * 1.5; }
    if (Math.abs(t.y) > 20 && Math.sign(t.y) === Math.sign(t.vy)) t.vy = -t.vy;
    if (!sp) t.vy = 0;
    t.y += t.vy * dt;
    if (R.auto && !R.dead && R.cd <= 0) fire(false);
    for (const p of R.proj) {
      const px = p.x; p.x += p.vx * dt; p.y += p.vy * dt; p.life -= dt;
      const front = t.x - TARGET.cols / 2;
      if (!p.done && px < front && p.x >= front) {
        // y at the moment it crossed the front face
        const f = (front - px) / (p.x - px), y = p.y - p.vy * dt * (1 - f);
        p.done = hitTarget({ y, dmg: p.dmg, he: p.he, pen: p.pen, penHp: p.penHp });
        if (p.done) p.life = 0;
      }
    }
    R.proj = R.proj.filter(p => p.life > 0);
    R.fx = R.fx.filter(f => R.clock - f.t < 0.6);
  }

  // ---------- drawing ----------
  function draw() {
    const cv = $r('rg-cv'), dpr = Math.min(2, window.devicePixelRatio || 1);
    const W = cv.clientWidth, H = cv.clientHeight; if (!W || !H) return;
    if (cv.width !== Math.round(W * dpr)) { cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr); }
    const c = cv.getContext('2d'); c.setTransform(dpr, 0, 0, dpr, 0, 0);
    c.fillStyle = '#05070a'; c.fillRect(0, 0, W, H);
    const g = R.gun, t = R.target, span = Math.max(R.dist + 20, Math.min(g.range, 420) + 10);
    const ppt = (W - 60) / span, ox = 30, oy = H * 0.45, S = (x, y) => [ox + x * ppt, oy + y * ppt];
    // grid every 50 tiles
    c.strokeStyle = '#111a24'; c.lineWidth = 1; c.font = '11px monospace'; c.fillStyle = '#3a4656';
    for (let x = 0; x <= span; x += 50) { const [sx] = S(x, 0); c.beginPath(); c.moveTo(sx, 0); c.lineTo(sx, H); c.stroke(); c.fillText(x + ' t', sx + 3, 14); }
    // range ring
    const [rx] = S(g.range, 0);
    c.strokeStyle = 'rgba(232,146,58,0.6)'; c.setLineDash([5, 5]); c.beginPath(); c.arc(ox, oy, g.range * ppt, -0.5, 0.5); c.stroke(); c.setLineDash([]);
    c.fillStyle = '#e8923a'; c.fillText('range ' + fmt(g.range), Math.min(rx, W - 80) - 30, oy - g.range * ppt * Math.sin(0.5) - 6);
    // gun
    const melted = R.dead, hl = R.heat / g.heatCap;
    const glow = Math.min(1, hl / 2), r = Math.round(90 + 165 * glow), gg = Math.round(110 - 40 * glow), bb = Math.round(130 - 100 * glow);
    c.fillStyle = melted ? '#3a2a22' : `rgb(${r},${gg},${bb})`;
    c.fillRect(ox - 10, oy - 6, 22, 12);
    c.fillRect(ox + 8, oy - 2, Math.max(10, g.spec.len * 1.2), 4);
    // target plates
    const tw = Math.max(2, ppt);
    for (let rr = 0; rr < TARGET.rows; rr++) for (let cc = 0; cc < TARGET.cols; cc++) {
      const hp = t.hp[rr][cc]; if (hp <= 0) continue;
      const [sx, sy] = S(t.x - TARGET.cols / 2 + cc, t.y - TARGET.rows / 2 + rr);
      const f = hp / TARGET.hp; c.fillStyle = `rgb(${Math.round(70 + 90 * (1 - f))},${Math.round(90 * f + 40)},${Math.round(110 * f + 40)})`;
      c.fillRect(sx, sy, Math.max(2, tw - 1), Math.max(2, tw - 1));
    }
    if (tw < 6) { const [sx, sy] = S(t.x, t.y); c.strokeStyle = '#9aa8bb'; c.strokeRect(sx - 10, sy - 8, 20, 16); }
    // projectiles
    for (const p of R.proj) {
      const [sx, sy] = S(p.x, p.y), [tx, ty] = S(p.x - p.vx * 0.03, p.y - p.vy * 0.03);
      c.strokeStyle = p.kind === 'rail' ? '#7fe8ff' : '#ffd27a'; c.lineWidth = p.kind === 'rail' ? 2.5 : 2;
      c.beginPath(); c.moveTo(tx, ty); c.lineTo(sx, sy); c.stroke();
    }
    // effects
    for (const f of R.fx) {
      const a = 1 - (R.clock - f.t) / 0.6, [sx, sy] = S(f.x, f.y);
      if (f.kind === 'melt') { c.fillStyle = `rgba(255,120,40,${a})`; c.beginPath(); c.arc(sx, sy, 40 * (1.2 - a), 0, 7); c.fill(); }
      else { c.fillStyle = f.kind === 'muzzle' ? `rgba(255,210,120,${a})` : f.kind === 'pen' ? `rgba(127,232,255,${a})` : `rgba(255,180,90,${a})`; c.beginPath(); c.arc(sx, sy, f.kind === 'muzzle' ? 6 : 5 + 6 * (1 - a), 0, 7); c.fill(); }
    }
    // heat bar
    const bx = 12, by = 26, bw = Math.min(260, W - 24), bh = 12, frac = Math.min(1, hl / LAWS.L.MELT_AT);
    c.fillStyle = '#121922'; c.fillRect(bx, by, bw, bh);
    c.fillStyle = hl < 1 ? '#40e0c8' : hl < 1.5 ? '#ffb547' : '#ff5a4a'; c.fillRect(bx, by, bw * frac, bh);
    c.fillStyle = '#d8dee8'; c.fillRect(bx + bw / 2 - 1, by - 3, 2, bh + 6);
    c.fillStyle = '#d8dee8'; c.font = '12px monospace';
    const outPct = Math.round(LAWS.outputAt(hl) * 100);
    c.fillText(melted ? 'MELTED' : 'Heat ' + Math.round(hl * 100) + '% of rated' + (hl > 1 ? '  ·  OVERDRIVE, output ' + outPct + '%' : ''), bx, by + bh + 14);
    c.fillStyle = '#7d8896'; c.fillText('rated', bx + bw / 2 - 16, by - 5); c.fillText('melt', bx + bw - 28, by - 5);
    // score line
    const secs = Math.max(0.001, R.clock - R.t0);
    const line = 'Shots ' + R.shots + '  ·  hits ' + R.hits + (R.shots ? ' (' + Math.round(R.hits / R.shots * 100) + '%)' : '') +
      '  ·  dealt ' + fmt(R.dealt) + '  ·  ' + fmt(R.dealt / secs, 1) + '/s' + (R.cd > 0 && !melted ? '  ·  reload ' + fmt(R.cd, 1) + ' s' : '');
    c.fillStyle = '#9aa8bb'; c.fillText(line, bx, by + bh + 30);
    if (R.log && R.clock - R.logT < 3) { c.fillStyle = melted ? '#ff8a6a' : '#e8923a'; c.font = 'bold 15px monospace'; c.fillText(R.log, bx, by + bh + 50); }
  }

  function frame(now) {
    const s = $r('range-sheet'); if (!s || s.hidden) return;
    const dt = Math.min(0.05, (now - R.last) / 1000); R.last = now;
    const sub = 4; for (let i = 0; i < sub; i++) step(dt / sub);
    draw();
    const fb = $r('rg-fire'); fb.disabled = R.dead || R.cd > 0 || R.gun.errors.length > 0;
    fb.textContent = R.dead ? 'Melted' : R.cd > 0 ? fmt(R.cd, 1) + ' s' : 'Fire';
    R.raf = requestAnimationFrame(frame);
  }

  root.openRange = openRange;
  root.closeRange = closeRange;
  root.RANGE_TEST = { state: () => R, fire, step, PRESETS };
})(globalThis);
