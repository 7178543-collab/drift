// ======================= GUNS: weapon designer + firing range =======================
// Design mode: paint components on a grid, like the shipyard. Stats come only from the layout
// through the laws (src/laws.js, LAWS.compileLayout). Test mode: fire the design at a jinking
// armour block, with heat, overdrive and meltdown. Test stand: every gun aims freely here.
(function (root) {
  'use strict';
  const COMP = {
    barrel: { n: 'Barrel', c: '#9aa8bb', d: 'Straight run toward the nose. Rows tall = calibre, length = barrel length.' },
    breech: { n: 'Breech', c: '#e8923a', d: 'Cannon only. Calibre × calibre, right behind the barrel.' },
    rail:   { n: 'Rail', c: '#7fe8ff', d: 'Railgun barrel. Each metre pushes at most 1.5 MJ.' },
    cap:    { n: 'Capacitor', c: '#ffd24a', d: 'Railgun only. Stores 2 MJ per cell.' },
    mag:    { n: 'Magazine', c: '#c2a060', d: 'Holds rounds; refills one a tick from cargo.' },
    ring:   { n: 'Turret ring', c: '#b38cff', d: 'Makes it a turret: 1 cell per 4 t. None = fixed, aim by turning.' },
    fc:     { n: 'Fire control', c: '#40e0c8', d: '+5% accuracy each.' },
    rad:    { n: 'Radiator', c: '#5fb0ff', d: 'Sheds 0.5 MJ/s of heat.' },
    frame:  { n: 'Frame', c: '#56606e', d: 'Structure. The mount needs 4 × calibre² cells.' }
  };
  const TARGET = { cols: 6, rows: 3, hp: 40 };
  const SPEEDS = { still: 0, slow: 6, fast: 14 };
  const SAVE_KEY = 'drift.gun.v1', LIB_KEY = 'drift.guns';
  // Your saved gun designs: they show up in the shipyard as parts (src/duel.js registerGuns reads them).
  const lib = () => { try { return JSON.parse(localStorage.getItem(LIB_KEY) || '[]') || []; } catch (_) { return []; } };
  const libSave = list => { try { localStorage.setItem(LIB_KEY, JSON.stringify(list)); } catch (_) {} if (typeof root.registerGuns === 'function') root.registerGuns(); };
  // Starter armoury (Taylor: "build the first set of weapons"). Each is a recipe; buildGun lays it out and sizes the
  // magazine, frame, radiators and turret ring by the laws. Seeded into your guns once; delete any you don't want.
  const STARTER = [
    { id: 'st_buzzsaw', name: 'Buzzsaw', cls: 'M', cal: 1, n: 6, len: 8, mags: 15, round: { type: 'slug', slug: 2, powder: 1 } },   // ten little ones
    { id: 'st_twin', name: 'Twin 2', cls: 'M', cal: 2, n: 2, len: 8, mags: 8, round: { type: 'slug', slug: 15, powder: 1 } },
    { id: 'st_thumper', name: 'Thumper', cls: 'M', cal: 3, n: 1, len: 7, mags: 4, round: { type: 'slug', slug: 60, powder: 1 } },   // one big round
    { id: 'st_flak', name: 'Flak 3', cls: 'M', cal: 1, n: 3, len: 6, mags: 10, fc: 2, round: { type: 'he', slug: 8, powder: 1 } },
    { id: 'st_lance', name: 'Lance', cls: 'L', cal: 3, n: 1, len: 26, mags: 4, fc: 4, ring: false, round: { type: 'ap', slug: 25, powder: 1 } }
  ];
  function buildGun(r) {
    const key = (x, y) => x + ',' + y, b = r.cal, N = r.n || 1, { w: W, h: H } = LAWS.gridFor(r.cls, b);
    const y0 = Math.floor((H - (N * b + N - 1)) / 2), bx = W - r.len, base = {};
    for (let i = 0; i < N; i++) {   // barrels one row apart, each with its breech
      const by = y0 + i * (b + 1);
      for (let y = by; y < by + b; y++) { for (let x = bx; x < W; x++) base[key(x, y)] = 'barrel'; for (let x = bx - b; x < bx; x++) base[key(x, y)] = 'breech'; }
      if (i) for (let x = bx - b; x < bx; x++) base[key(x, by - 1)] = 'frame';   // tie each breech to the one above: one piece
    }
    const px = bx - b / 2, cy = (H - 1) / 2, free = [];
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (!base[key(x, y)]) free.push({ x, y, d: Math.hypot(x - px, (y - cy) * 1.15) });
    free.sort((p, q) => p.d - q.d || q.x - p.x || p.y - q.y);
    const fill = c => { const cells = Object.assign({}, base); let i = 0; for (const [t, n] of c) for (let k = 0; k < n && i < free.length; k++) { const f = free[i++]; cells[key(f.x, f.y)] = t; } return { cells }; };
    let mag = 1, rad = 0, ring = 0;
    const counts = () => [['ring', ring], ['mag', mag], ['fc', r.fc || 0], ['rad', rad], ['frame', 4 * b * b * N]];
    for (let it = 0; it < 80; it++) {
      const s = LAWS.compileLayout(fill(counts()), r.round); let more = false;
      if (s.magShots < r.mags) { mag++; more = true; }
      if (s.heatPerS > s.cool) { rad++; more = true; }
      const need = r.ring === false ? 0 : Math.ceil(s.mass / LAWS.L.RING_T_PER_CELL);
      if (ring < need) { ring = need; more = true; }
      if (!more) break;
    }
    return { id: r.id, name: r.name, cls: r.cls, layout: fill(counts()), round: Object.assign({}, r.round) };
  }
  (function seedStarter() {
    try {
      if (localStorage.getItem('drift.guns.starter')) return;
      const have = lib(), ids = new Set(have.map(d => d.id));
      localStorage.setItem(LIB_KEY, JSON.stringify(have.concat(STARTER.filter(r => !ids.has(r.id)).map(buildGun))));
      localStorage.setItem('drift.guns.starter', '1');
    } catch (_) {}
  })();
  let G = null;

  const css = `
.gy-sheet { position: fixed; inset: 0; z-index: 86; background: #05070a; color: #d8dee8; display: flex; flex-direction: column; font-size: 13px; }
.gy-sheet[hidden] { display: none; }
.gy-head { display: flex; gap: 6px; align-items: center; padding: 6px 10px; border-bottom: 1px solid #1f2630; flex-wrap: wrap; }
.gy-head b { font-family: 'Chakra Petch', var(--sans, sans-serif); font-size: 18px; letter-spacing: 0.1em; text-transform: uppercase; color: #e8923a; }
.gy-head .spacer { flex: 1; }
.gy-head select { max-width: 160px; }
.gy-main { flex: 1; min-height: 0; display: flex; }
.gy-side { width: 290px; flex: none; overflow-y: auto; padding: 8px 10px 12px; border-right: 1px solid #1f2630; }
.gy-side h4 { margin: 10px 0 4px; font-size: 11px; letter-spacing: 0.08em; text-transform: uppercase; color: #7d8896; }
.gy-side h4:first-child { margin-top: 0; }
.gy-pal { display: grid; grid-template-columns: 1fr 1fr; gap: 4px; }
.gy-pal button { display: flex; align-items: center; gap: 6px; padding: 5px 6px; text-align: left; min-width: 0; }
.gy-pal i { width: 12px; height: 12px; flex: none; border-radius: 2px; }
.gy-pal span { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.gy-desc { color: #9aa8bb; font-size: 12px; margin: 5px 0 0; min-height: 2.4em; }
.gy-seg { display: flex; gap: 4px; flex-wrap: wrap; margin-top: 4px; }
.gy-seg button { flex: 1; min-width: 0; padding: 5px 4px; }
#gy-advbox[hidden], .gy-sheet .gy-side [hidden] { display: none !important; }
.gy-row { display: grid; grid-template-columns: 70px 1fr 62px; align-items: center; gap: 6px; margin: 3px 0; }
.gy-row input[type=range] { width: 100%; accent-color: #e8923a; }
.gy-row output { text-align: right; font-variant-numeric: tabular-nums; }
.gy-stats { display: grid; grid-template-columns: 1fr auto; gap: 1px 8px; font-variant-numeric: tabular-nums; }
.gy-stats span:nth-child(odd) { color: #9aa8bb; }
.gy-err { color: #ff8a7a; margin: 3px 0; }
.gy-ok { color: #6fdc8c; margin: 3px 0; }
.gy-hint { color: #7d8896; font-size: 12px; margin: 6px 0 0; }
.gy-stage { flex: 1; min-width: 0; position: relative; }
.gy-stage canvas { position: absolute; inset: 0; width: 100%; height: 100%; display: block; touch-action: none; }
.gy-ctl { position: absolute; left: 8px; right: 8px; bottom: 8px; display: flex; gap: 6px; align-items: center; flex-wrap: wrap; pointer-events: none; }
.gy-ctl > * { pointer-events: auto; }
.gy-ctl .fire { background: #e8923a; border-color: #e8923a; color: #1a0e04; font-weight: 700; min-width: 84px; }
.gy-ctl .spacer { flex: 1; pointer-events: none; }
.gy-sheet [data-mode] { display: none; }
.gy-sheet.design [data-mode~="design"], .gy-sheet.test [data-mode~="test"] { display: revert; }
.gy-sheet.design .gy-ctl[data-mode~="design"], .gy-sheet.test .gy-ctl[data-mode~="test"] { display: flex; }
@media (max-width: 900px) { .gy-side { width: 250px; } .gy-row { grid-template-columns: 58px 1fr 54px; } }
`;
  const $g = id => document.getElementById(id);
  const fmt = (x, d = 0) => Number(x).toLocaleString('en-CA', { minimumFractionDigits: d, maximumFractionDigits: d });

  // ---------- state ----------
  function freshState() {
    const st = { cls: 'S', layout: { cells: {} }, round: { type: 'slug', slug: 5.1, powder: 1 }, tool: 'barrel', erase: false, mode: 'design', q: { cal: 1, n: 1, len: 8, mags: 10, fc: 1, ring: true }, adv: false, custom: false,
      gun: null, heat: 0, cd: 0, dead: false, shots: 0, hits: 0, dealt: 0, t0: 0, clock: 0, proj: [], fx: [], target: null,
      dist: 120, speed: 'slow', auto: false, push: false, raf: 0, last: 0, log: '', logT: 0, respawnAt: 0, paint: null };
    try { const s = JSON.parse(localStorage.getItem(SAVE_KEY) || 'null'); if (s && s.layout && LAWS.GRID[s.cls]) Object.assign(st, { cls: s.cls, layout: s.layout, round: s.round, custom: s.q ? !!s.custom : true }, s.q ? { q: s.q } : {}); else st.fresh = true; }
    catch (_) { st.fresh = true; }
    return st;
  }
  function loadStock(st, k) { const S = LAWS.STOCK[k]; st.cls = S.cls; st.layout = S.layout(); st.round = Object.assign({}, S.round); }
  function save() { try { localStorage.setItem(SAVE_KEY, JSON.stringify({ cls: G.cls, layout: G.layout, round: G.round, q: G.q, custom: G.custom })); } catch (_) {} }
  function recompile() { G.gun = LAWS.compileLayout(G.layout, G.round); }
  const calOf = () => (G.gun && G.gun.spec ? G.gun.spec.cal : 1);
  const slugMax = () => LAWS.L.SLUG_PER_B3 * calOf() ** 3;
  const slugFromPos = pos => Math.exp(Math.log(0.1) + (Math.log(slugMax()) - Math.log(0.1)) * pos / 1000);
  const posFromSlug = kg => Math.round((Math.log(Math.max(0.1, kg)) - Math.log(0.1)) / (Math.log(slugMax()) - Math.log(0.1)) * 1000);

  // ---------- open / close ----------
  function openGuns() {
    let sheet = $g('gy-sheet');
    if (!sheet) {
      const st = document.createElement('style'); st.textContent = css; document.head.appendChild(st);
      sheet = document.createElement('div'); sheet.id = 'gy-sheet'; sheet.className = 'gy-sheet design';
      sheet.setAttribute('role', 'dialog'); sheet.setAttribute('aria-label', 'Gun designer');
      sheet.innerHTML = `
<div class="gy-head"><b>Guns</b>
  <select id="gy-stock" aria-label="Load a stock blueprint"><option value="">Stock blueprints…</option>${Object.entries(LAWS.STOCK).map(([k, s]) => `<option value="${k}">${s.n}</option>`).join('')}</select>
  <select id="gy-lib" aria-label="Load one of your guns"></select>
  <input id="gy-name" type="text" maxlength="24" placeholder="Name this gun" aria-label="Gun name" style="width:130px">
  <button class="btn" id="gy-save" type="button" title="Save changes to this gun. Saved guns appear in the shipyard under Weapons.">Save</button>
  <button class="btn" id="gy-saveas" type="button" title="Save as another gun and keep the one you loaded">Save as new</button>
  <button class="btn" id="gy-del" type="button" title="Delete this saved gun">Delete</button>
  <span class="gy-seg" style="margin:0"><button class="btn" id="gy-m-design" type="button">Design</button><button class="btn" id="gy-m-test" type="button">Test fire</button></span>
  <span class="spacer"></span>
  <button class="btn" id="gy-fb" type="button">Feedback</button>
  <button class="btn" id="gy-close" type="button">Shipyard</button></div>
<div class="gy-main">
  <div class="gy-side">
    <div data-mode="design">
      <h4>Build</h4>
      <div class="gy-row"><label for="gq-cal">Calibre</label><input id="gq-cal" type="range" min="1" max="3" step="1"><output id="gq-cal-o"></output></div>
      <div class="gy-row"><label for="gq-n">Barrels</label><input id="gq-n" type="range" min="1" max="6" step="1"><output id="gq-n-o"></output></div>
      <div class="gy-row"><label for="gq-len">Length</label><input id="gq-len" type="range" min="2" max="28" step="1"><output id="gq-len-o"></output></div>
      <div class="gy-row"><label for="gq-mags">Ammo</label><input id="gq-mags" type="range" min="1" max="30" step="1"><output id="gq-mags-o"></output></div>
      <div class="gy-row"><label for="gq-fc">Aiming</label><input id="gq-fc" type="range" min="0" max="6" step="1"><output id="gq-fc-o"></output></div>
      <div class="gy-seg" id="gq-mount"><button class="btn" data-ring="1" type="button">Turret</button><button class="btn" data-ring="0" type="button">Fixed forward</button></div>
      <p class="gy-hint" id="gq-note"></p>
      <button class="btn" id="gq-adv" type="button" aria-pressed="false">Advanced: paint cells</button>
    </div>
    <div data-mode="design" id="gy-advbox" hidden>
      <h4>Grid</h4>
      <div class="gy-seg" id="gy-cls">${Object.entries(LAWS.GRID).map(([k, g]) => `<button class="btn" data-cls="${k}" type="button">${g.n}</button>`).join('')}</div>
      <h4>Components</h4>
      <div class="gy-pal" id="gy-pal">${Object.entries(COMP).map(([k, c]) => `<button class="btn" data-t="${k}" type="button"><i style="background:${c.c}"></i><span>${c.n}</span></button>`).join('')}</div>
      <div class="gy-seg"><button class="btn" id="gy-erase" type="button">Erase</button><button class="btn" id="gy-clear" type="button">Clear grid</button></div>
      <p class="gy-desc" id="gy-desc"></p>
    </div>
    <h4>Round</h4>
    <div class="gy-seg" id="gy-round"><button class="btn" data-round="slug" type="button">Slug</button><button class="btn" data-round="ap" type="button">AP</button><button class="btn" data-round="he" type="button">HE</button></div>
    <div class="gy-row"><label for="gy-slug">Slug</label><input id="gy-slug" type="range" min="0" max="1000" step="1"><output id="gy-slug-o"></output></div>
    <div class="gy-row" id="gy-powder-row"><label for="gy-powder">Powder</label><input id="gy-powder" type="range" min="5" max="100" step="1"><output id="gy-powder-o"></output></div>
    <div id="gy-check"></div>
    <h4>What the laws give</h4>
    <div class="gy-stats" id="gy-stats"></div>
    <div data-mode="test">
      <h4>Target</h4>
      <div class="gy-row"><label for="gy-dist">Distance</label><input id="gy-dist" type="range" min="20" max="420" step="5"><output id="gy-dist-o"></output></div>
      <div class="gy-seg" id="gy-speed"><button class="btn" data-speed="still" type="button">Still</button><button class="btn" data-speed="slow" type="button">Slow</button><button class="btn" data-speed="fast" type="button">Jinking</button></div>
      <p class="gy-hint">Target: 6×3 armour plates, 40 hp each (24×12 m). Test stand: every gun aims freely here.</p>
    </div>
  </div>
  <div class="gy-stage"><canvas id="gy-cv" aria-label="Gun grid"></canvas>
    <div class="gy-ctl" data-mode="design"><span class="gy-hint" id="gy-tip" style="pointer-events:none"></span><span class="spacer"></span><button class="btn fire" id="gy-go" type="button">Test fire</button></div>
    <div class="gy-ctl" data-mode="test">
      <button class="btn fire" id="gy-fire" type="button">Fire</button>
      <button class="btn" id="gy-auto" type="button" aria-pressed="false">Auto</button>
      <button class="btn" id="gy-push" type="button" aria-pressed="false">Push</button>
      <span class="spacer"></span>
      <button class="btn" id="gy-reset" type="button">New target</button>
      <button class="btn" id="gy-rebuild" type="button">Cool / rebuild</button>
      <button class="btn" id="gy-back" type="button">Design</button>
    </div></div>
</div>`;
      document.body.appendChild(sheet);
      wire();
    }
    sheet.hidden = false;
    G = G || freshState();
    if (G.fresh) { G.fresh = false; G.round = { type: 'slug', slug: 5, powder: 1 }; quickBuild(); }
    recentre(); recompile(); newTarget(); resetGun(); setMode(G.mode); syncUI();
    G.last = performance.now(); cancelAnimationFrame(G.raf); G.raf = requestAnimationFrame(frame);
  }
  root.GUNLIB = { list: lib, save: libSave, STARTER, buildGun };
  root.GUNYARD_CSS = css;   // the module yard (src/modyard.js) uses the same look
  function closeGuns() { if (G) cancelAnimationFrame(G.raf); const s = $g('gy-sheet'); if (s) s.hidden = true; }
  function setMode(m) {
    if (m === 'test' && G.gun.errors.length) { m = 'design'; flash(G.gun.errors[0]); }
    G.mode = m; const s = $g('gy-sheet'); s.classList.toggle('design', m === 'design'); s.classList.toggle('test', m === 'test');
    $g('gy-cv').setAttribute('aria-label', m === 'design' ? 'Gun grid' : 'Firing range');
    if (m === 'test') { newTarget(); resetGun(); }
    syncUI();
  }

  // ---------- wiring ----------
  function wire() {
    $g('gy-close').onclick = closeGuns;
    $g('gy-fb').onclick = () => FEEDBACK.open();
    document.addEventListener('keydown', e => { const s = $g('gy-sheet'); if (s && !s.hidden && e.key === 'Escape') closeGuns(); });
    $g('gy-m-design').onclick = () => setMode('design');
    $g('gy-m-test').onclick = $g('gy-go').onclick = () => setMode('test');
    $g('gy-back').onclick = () => setMode('design');
    $g('gy-stock').onchange = e => { if (!e.target.value) return; loadStock(G, e.target.value); G.libId = null; G.custom = true; e.target.value = ''; changed(); };
    $g('gy-lib').onchange = e => { const d = lib().find(x => x.id === e.target.value); if (!d) return; G.cls = d.cls; G.layout = JSON.parse(JSON.stringify(d.layout)); G.round = Object.assign({}, d.round); G.libId = d.id; G.custom = true; $g('gy-name').value = d.name; changed(); flash('Loaded ' + d.name); };
    // Taylor Dec 4 (Carson kept overwriting): Save updates the gun you loaded (renaming it if you changed the name);
    // Save as new always adds another gun, numbering the name if it's taken. A design that isn't from your list saves as new.
    const unique = (name, list) => { if (!list.some(x => x.name === name)) return name; const base = name.replace(/ \d+$/, ''); let n = 2; while (list.some(x => x.name === base + ' ' + n)) n++; return base + ' ' + n; };
    const saveGun = asNew => {
      if (G.gun.errors.length) { flash('Fix it first: ' + G.gun.errors[0]); syncUI(); return; }
      const list = lib(); let name = ($g('gy-name').value || '').trim() || 'Gun ' + (list.length + 1);
      let d = !asNew && G.libId && list.find(x => x.id === G.libId);
      if (!d) { name = unique(name, list); d = { id: 'g' + Date.now().toString(36) + Math.random().toString(36).slice(2, 5) }; list.push(d); }
      Object.assign(d, { name, cls: G.cls, layout: JSON.parse(JSON.stringify(G.layout)), round: Object.assign({}, G.round) });
      G.libId = d.id; $g('gy-name').value = name; libSave(list); syncUI(); flash((asNew ? 'Saved a new gun: ' : 'Saved ') + name + '. Find it in the shipyard under Weapons.');
    };
    $g('gy-save').onclick = () => saveGun(false);
    $g('gy-saveas').onclick = () => saveGun(true);
    $g('gy-del').onclick = () => { if (!G.libId) return; libSave(lib().filter(x => x.id !== G.libId)); flash('Deleted'); G.libId = null; $g('gy-name').value = ''; syncUI(); };
    $g('gy-cls').onclick = e => { const b = e.target.closest('[data-cls]'); if (!b) return; G.cls = b.dataset.cls; const g = grid();
      for (const k of Object.keys(G.layout.cells)) { const [x, y] = k.split(',').map(Number); if (x >= g.w || y >= g.h) delete G.layout.cells[k]; } changed(); };
    $g('gy-pal').onclick = e => { const b = e.target.closest('[data-t]'); if (!b) return; G.tool = b.dataset.t; G.erase = false; syncUI(); };
    $g('gy-erase').onclick = () => { G.erase = !G.erase; syncUI(); };
    $g('gy-clear').onclick = () => { G.layout.cells = {}; changed(); };
    $g('gy-round').onclick = e => { const b = e.target.closest('[data-round]'); if (!b) return; G.round.type = b.dataset.round; roundChanged(); };
    for (const k of ['cal', 'n', 'len', 'mags', 'fc']) $g('gq-' + k).addEventListener('input', e => { G.q[k] = Number(e.target.value); const m = qMax(); G.q.n = Math.min(G.q.n, m.n); G.q.len = Math.min(G.q.len, m.len); quickBuild(); });
    $g('gq-mount').onclick = e => { const b = e.target.closest('[data-ring]'); if (!b) return; G.q.ring = b.dataset.ring === '1'; quickBuild(); };
    $g('gq-adv').onclick = () => { G.adv = !G.adv; syncUI(); };
    $g('gy-slug').addEventListener('input', e => { G.round.slug = +slugFromPos(Number(e.target.value)).toPrecision(3); roundChanged(); });
    $g('gy-powder').addEventListener('input', e => { G.round.powder = Number(e.target.value) / 100; roundChanged(); });
    $g('gy-dist').addEventListener('input', e => { G.dist = Number(e.target.value); G.target.x = G.dist; syncUI(); });
    $g('gy-speed').onclick = e => { const b = e.target.closest('[data-speed]'); if (!b) return; G.speed = b.dataset.speed; syncUI(); };
    $g('gy-fire').onclick = () => fire(true);
    $g('gy-auto').onclick = () => { G.auto = !G.auto; syncUI(); };
    $g('gy-push').onclick = () => { G.push = !G.push; syncUI(); };
    $g('gy-reset').onclick = () => { newTarget(); G.dealt = 0; G.hits = 0; G.shots = 0; G.t0 = G.clock; };
    $g('gy-rebuild').onclick = resetGun;
    const cv = $g('gy-cv');
    cv.addEventListener('pointerdown', e => { if (G.mode !== 'design' || !G.adv) return; cv.setPointerCapture(e.pointerId); G.paint = { id: e.pointerId, last: null }; paintAt(e); });
    cv.addEventListener('pointermove', e => { if (G.paint && G.paint.id === e.pointerId) paintAt(e); else if (G.mode === 'design') hoverAt(e); });
    const end = e => { if (G.paint && G.paint.id === e.pointerId) { G.paint = null; changed(); } };
    cv.addEventListener('pointerup', end); cv.addEventListener('pointercancel', end);
    cv.addEventListener('pointerleave', () => { if (G) G.hover = null; });
  }
  // The grid's shape follows the calibre (odd calibre: odd rows; calibre 2: even rows) so the run always has a
  // true centre line. After each edit the whole design slides so the run sits on that line.
  const grid = () => { const b = LAWS.bandOf(G.layout.cells); return LAWS.gridFor(G.cls, b ? b.cal : 1); };
  function recentre() {
    const g = grid(), b = LAWS.bandOf(G.layout.cells); if (!b) return;
    const want = (g.h - (b.y1 - b.y0 + 1)) / 2;
    const dy = Math.round(want - b.y0), dx = g.w - 1 - b.x1;   // run centred, muzzle on the right edge
    if (!dy && !dx) return;
    const out = {};
    for (const [k, t] of Object.entries(G.layout.cells)) { const [x, y] = k.split(',').map(Number), X = x + dx, Y = y + dy; if (X >= 0 && Y >= 0 && X < g.w && Y < g.h) out[X + ',' + Y] = t; }
    G.layout.cells = out;
  }
  function changed() { recentre(); recompile(); resetGun(); save(); syncUI(); }
  // ---------- quick build: sliders -> buildGun picks the cells (smallest grid that works) ----------
  function quickBuild() {
    const q = G.q; let best = null;
    for (const cls of ['S', 'M', 'L']) {
      const { w, h } = LAWS.gridFor(cls, q.cal);
      if (q.len + q.cal > w || q.n * q.cal + q.n - 1 > h) continue;
      const b = buildGun({ cls, cal: q.cal, n: q.n, len: q.len, mags: q.mags, fc: q.fc, ring: q.ring ? undefined : false, round: G.round });
      const s = LAWS.compileLayout(b.layout, G.round); best = { cls, b, s };
      if (!s.errors || !s.errors.length) break;
    }
    if (!best) { $g('gq-note').textContent = 'Too long or too many barrels even for a Large grid.'; return; }
    G.qBig = !!(best.s.errors && best.s.errors.length); G.cls = best.cls; G.layout = best.b.layout; G.custom = false; recompile(); resetGun(); save(); syncUI();   // built centred already: no recentre (it centres on one barrel)
  }
  const qMax = () => { const { w, h } = LAWS.gridFor('L', G.q.cal); return { n: Math.max(1, Math.floor((h + 1) / (G.q.cal + 1))), len: w - G.q.cal - 2 }; };
  function roundChanged() { if (G.adv || G.custom) changed(); else quickBuild(); }

  // ---------- grid editing ----------
  function gridGeom() {
    const cv = $g('gy-cv'), W = cv.clientWidth, H = cv.clientHeight - 50, g = grid();
    const cell = Math.max(6, Math.floor(Math.min((W - 40) / g.w, (H - 30) / g.h)));
    return { cell, ox: Math.floor((W - cell * g.w) / 2), oy: Math.floor(16 + (H - 16 - cell * g.h) / 2), g };
  }
  function cellAt(e) {
    const r = $g('gy-cv').getBoundingClientRect(), { cell, ox, oy, g } = gridGeom();
    const x = Math.floor((e.clientX - r.left - ox) / cell), y = Math.floor((e.clientY - r.top - oy) / cell);
    return x >= 0 && y >= 0 && x < g.w && y < g.h ? { x, y } : null;
  }
  function paintAt(e) { G.custom = true;
    const c = cellAt(e); if (!c) return; const k = c.x + ',' + c.y;
    if (G.paint.last === k) return; G.paint.last = k;
    if (G.erase) delete G.layout.cells[k]; else G.layout.cells[k] = G.tool;
    recompile(); syncStats();
  }
  function hoverAt(e) { G.hover = cellAt(e); }

  // ---------- UI sync ----------
  function syncUI() {
    if (!G || !G.gun) return;
    const s = $g('gy-sheet');
    const L0 = lib(); $g('gy-lib').innerHTML = '<option value="">Your guns (' + L0.length + ')…</option>' + L0.map(d => '<option value="' + d.id + '"' + (d.id === G.libId ? ' selected' : '') + '>' + d.name.replace(/</g, '&lt;') + '</option>').join('');
    $g('gy-del').disabled = !G.libId;
    { const q = G.q, m = qMax(); $g('gq-n').max = m.n; $g('gq-len').max = m.len;
      for (const k of ['cal', 'n', 'len', 'mags', 'fc']) $g('gq-' + k).value = q[k];
      $g('gq-cal-o').textContent = q.cal + ' m'; $g('gq-n-o').textContent = '×' + q.n; $g('gq-len-o').textContent = q.len + ' m';
      $g('gq-mags-o').textContent = q.mags + ' shots'; $g('gq-fc-o').textContent = q.fc ? '+' + q.fc : 'none';
      s.querySelectorAll('#gq-mount [data-ring]').forEach(b => b.setAttribute('aria-pressed', String((b.dataset.ring === '1') === q.ring)));
      $g('gq-note').textContent = G.qBig && !G.custom ? '⚠ Too big for even the Large grid: fewer or shorter barrels, or less ammo.' : G.custom ? 'Showing a hand-built layout. Move any slider to rebuild it from the sliders.' : 'Slide to shape the gun; radiators, magazine, frame and turret ring are added for you. Grid: ' + LAWS.GRID[G.cls].n + '.';
      $g('gq-adv').setAttribute('aria-pressed', String(G.adv)); $g('gy-advbox').hidden = !G.adv; }
    $g('gy-m-design').setAttribute('aria-pressed', G.mode === 'design'); $g('gy-m-test').setAttribute('aria-pressed', G.mode === 'test');
    s.querySelectorAll('#gy-cls [data-cls]').forEach(b => b.setAttribute('aria-pressed', b.dataset.cls === G.cls));
    s.querySelectorAll('#gy-pal [data-t]').forEach(b => b.setAttribute('aria-pressed', !G.erase && b.dataset.t === G.tool));
    $g('gy-erase').setAttribute('aria-pressed', G.erase);
    $g('gy-desc').textContent = G.erase ? 'Erase: tap or drag over cells to clear them.' : COMP[G.tool].n + ' (' + LAWS.L.MASS[G.tool].toFixed(2) + ' t per cell): ' + COMP[G.tool].d;
    const rail = G.gun.spec && G.gun.spec.kind === 'rail';
    s.querySelectorAll('#gy-round [data-round]').forEach(b => { b.setAttribute('aria-pressed', b.dataset.round === G.round.type); b.hidden = rail && b.dataset.round === 'he'; });
    $g('gy-powder-row').hidden = rail;
    $g('gy-slug').value = posFromSlug(G.round.slug); $g('gy-slug-o').textContent = fmt(Math.min(G.round.slug, slugMax()), G.round.slug < 10 ? 2 : 0) + ' kg';
    const cMax = LAWS.L.CHARGE_PER_B3 * calOf() ** 3;
    $g('gy-powder').value = Math.round(G.round.powder * 100); $g('gy-powder-o').textContent = fmt(G.round.powder * cMax, cMax < 10 ? 2 : 1) + ' kg';
    s.querySelectorAll('#gy-speed [data-speed]').forEach(b => b.setAttribute('aria-pressed', b.dataset.speed === G.speed));
    $g('gy-dist').value = G.dist; $g('gy-dist-o').textContent = G.dist + ' t';
    $g('gy-auto').setAttribute('aria-pressed', G.auto); $g('gy-push').setAttribute('aria-pressed', G.push);
    syncStats();
  }
  function syncStats() {
    const g = G.gun, ok = !g.errors.length;
    $g('gy-check').innerHTML = ok ? '<div class="gy-ok">Ready to test fire.</div>' : g.errors.map(e => '<div class="gy-err">' + e + '</div>').join('');
    $g('gy-go').disabled = !ok; $g('gy-m-test').disabled = !ok;
    const n = Object.keys(G.layout.cells).length;
    $g('gy-tip').textContent = n ? n + ' cells · nose points right →' : 'Tap or drag to place. Nose points right →';
    if (g.empty || !g.spec) { $g('gy-stats').innerHTML = ''; return; }
    const row = (k, v) => '<span>' + k + '</span><span>' + v + '</span>', sp = g.spec;
    $g('gy-stats').innerHTML = [
      row('Type', (sp.kind === 'rail' ? 'Railgun' : (g.barrels > 1 ? g.barrels + '-barrel cannon' : 'Cannon')) + ', calibre ' + sp.cal + ', ' + sp.len + ' m'),
      row('Damage', fmt(g.dmg) + (g.he ? ' + ' + fmt(g.he) + ' blast' : '') + (g.barrels > 1 ? ' a round × ' + g.barrels + ' = ' + fmt(g.volley) : '')),
      row('Every', g.every + ' s  (' + fmt((g.volley || g.dmg) / g.every, 1) + '/s)'),
      row('Speed', fmt(g.v) + ' m/s'),
      row('Range', fmt(g.range) + ' tiles (' + fmt(g.range * 4) + ' m)'),
      row('Penetrates', g.pen ? 'yes, ' + fmt(g.penHp) + ' hp deep' : 'no'),
      row('Heat in', fmt(g.heatPerS, 1) + ' MJ/s'),
      row('Cooling', fmt(g.cool, 1) + ' MJ/s' + (g.heatPerS > g.cool ? ' ⚠' : '')),
      row('Rated heat', fmt(g.heatCap) + ' MJ'),
      row('Mass', fmt(g.mass, 1) + ' t'),
      row('Size', g.w + '×' + g.h + ' m, ' + g.tiles + ' tile' + (g.tiles === 1 ? '' : 's') + ' (' + g.cls + ')'),
      row('Mount', g.turret ? 'turret, tracking sig ' + fmt(g.sig) : 'fixed: aim by turning'),
      row('Accuracy', Math.round(g.acc * 100) + '%'),
      row('Power / shot', g.power),
      row('Round', fmt(g.ammoKg, 1) + ' kg, ' + fmt(g.ammoL, 1) + ' L'),
      row('Magazine', g.magShots + (g.barrels > 1 ? ' volleys' : ' rounds')),
    ].join('');
  }

  // ---------- range ----------
  function resetGun() { G.heat = 0; G.cd = 0; G.dead = false; G.shots = 0; G.hits = 0; G.dealt = 0; G.t0 = G.clock; G.meltT = null; G.proj = []; }
  function newTarget() { G.target = { x: G.dist, y: 0, vy: 0, nextJink: 0, hp: Array.from({ length: TARGET.rows }, () => Array(TARGET.cols).fill(TARGET.hp)) }; }
  function flash(msg) { if (G) { G.log = msg; G.logT = G.clock; } }

  function fire(manual) {
    const g = G.gun, t = G.target;
    if (G.mode !== 'test' || G.dead || G.cd > 0 || g.errors.length) return false;
    const h = G.heat / g.heatCap;
    if (!manual && !G.push && h >= 1) return false;                                  // auto only fires below rated heat
    if (t.x > g.range) { if (manual) flash('Out of range'); return false; }
    const out = LAWS.outputAt(h), vT = g.v / 4;
    const alive = []; t.hp.forEach((row, r) => { if (row.some(v => v > 0)) alive.push(r); });
    const aimY = alive.length ? alive[Math.floor(Math.random() * alive.length)] - TARGET.rows / 2 + 0.5 : 0;
    let tof = t.x / vT; for (let i = 0; i < 3; i++) tof = Math.hypot(t.x, t.y + aimY + t.vy * tof) / vT;
    const N = g.barrels || 1;
    for (let i = 0; i < N; i++) {   // every barrel fires one round per cycle, one after another
      const err = (1 - g.acc) * 0.004 * (Math.random() * 2 - 1);
      const ang = Math.atan2(t.y + aimY + t.vy * tof, t.x) + err;
      G.proj.push({ x: 0, y: 0, vx: Math.cos(ang) * vT, vy: Math.sin(ang) * vT, dmg: g.dmg * out, he: g.he * out, pen: g.pen, penHp: g.penHp, life: g.range / vT + 0.5, kind: g.spec.kind, wait: i * g.every * 0.6 / N });
    }
    G.heat += g.waste + g.E * (1 - out) * N;   // waste is already ×N; lost output heat is per round
    G.cd = g.every; G.shots++;
    G.fx.push({ t: G.clock, x: 0, y: 0, kind: 'muzzle' });
    if (G.heat / g.heatCap >= LAWS.L.MELT_AT) { G.dead = true; G.meltT = G.clock - G.t0; G.fx.push({ t: G.clock, x: 0, y: 0, kind: 'melt' }); flash('MELTDOWN after ' + G.shots + ' shots'); }
    return true;
  }
  function hitTarget(p) {
    const t = G.target, H = TARGET.rows, W = TARGET.cols;
    const row = Math.floor(p.y - (t.y - H / 2)); if (row < 0 || row >= H) return false;
    let dmg = p.dmg, budget = p.pen ? p.penHp : Infinity, col = 0, landed = false;
    while (col < W && t.hp[row][col] <= 0) col++;
    if (col >= W) return false;
    for (; col < W && dmg > 0; col++) {
      if (t.hp[row][col] <= 0) continue;
      const take = Math.min(t.hp[row][col], dmg);
      t.hp[row][col] -= take; dmg -= take; G.dealt += take; landed = true;
      if (!p.pen) break;
      budget -= TARGET.hp; if (budget <= 0) break;
    }
    if (p.he > 0) {
      const c0 = Math.min(col, W - 1), cells = [];
      for (let r = row - 1; r <= row + 1; r++) for (let c = c0 - 1; c <= c0 + 1; c++) if (r >= 0 && r < H && c >= 0 && c < W && t.hp[r][c] > 0) cells.push([r, c]);
      cells.forEach(([r, c]) => { const take = Math.min(t.hp[r][c], p.he / cells.length); t.hp[r][c] -= take; G.dealt += take; });
    }
    if (landed) G.hits++;
    G.fx.push({ t: G.clock, x: t.x - W / 2 + Math.min(col, W - 1), y: p.y, kind: p.pen ? 'pen' : 'hit' });
    if (t.hp.every(r => r.every(v => v <= 0))) { flash('Target destroyed in ' + fmt(G.clock - G.t0, 1) + ' s'); G.respawnAt = G.clock + 0.9; }
    return true;
  }
  function step(dt) {
    const g = G.gun, t = G.target;
    G.clock += dt;
    if (G.mode !== 'test' || g.errors.length) return;
    G.cd = Math.max(0, G.cd - dt);
    if (G.respawnAt && G.clock >= G.respawnAt) { G.respawnAt = 0; newTarget(); }
    if (!G.dead) G.heat = Math.max(0, G.heat - g.cool * dt);
    const sp = SPEEDS[G.speed];
    if (G.clock >= t.nextJink) { t.vy = sp * (Math.random() * 2 - 1); t.nextJink = G.clock + 1 + Math.random() * 1.5; }
    if (Math.abs(t.y) > 20 && Math.sign(t.y) === Math.sign(t.vy)) t.vy = -t.vy;
    if (!sp) t.vy = 0;
    t.y += t.vy * dt;
    if (G.auto && !G.dead && G.cd <= 0) fire(false);
    for (const p of G.proj) {
      if (p.wait > 0) { p.wait -= dt; continue; }
      const px = p.x; p.x += p.vx * dt; p.y += p.vy * dt; p.life -= dt;
      const front = t.x - TARGET.cols / 2;
      if (!p.done && px < front && p.x >= front) {
        const f = (front - px) / (p.x - px), y = p.y - p.vy * dt * (1 - f);
        p.done = hitTarget({ y, dmg: p.dmg, he: p.he, pen: p.pen, penHp: p.penHp });
        if (p.done) p.life = 0;
      }
    }
    G.proj = G.proj.filter(p => p.life > 0);
    G.fx = G.fx.filter(f => G.clock - f.t < 0.6);
  }

  // ---------- drawing ----------
  function canvas2d() {
    const cv = $g('gy-cv'), dpr = Math.min(2, window.devicePixelRatio || 1), W = cv.clientWidth, H = cv.clientHeight;
    if (!W || !H) return null;
    if (cv.width !== Math.round(W * dpr) || cv.height !== Math.round(H * dpr)) { cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr); }
    const c = cv.getContext('2d'); c.setTransform(dpr, 0, 0, dpr, 0, 0); c.fillStyle = '#05070a'; c.fillRect(0, 0, W, H);
    return { c, W, H };
  }
  function drawDesign() {
    const k = canvas2d(); if (!k) return; const { c } = k, { cell, ox, oy, g } = gridGeom();
    // grid
    c.fillStyle = '#0b1017'; c.fillRect(ox, oy, cell * g.w, cell * g.h);
    c.strokeStyle = '#18212c'; c.lineWidth = 1;
    for (let x = 0; x <= g.w; x++) { c.beginPath(); c.moveTo(ox + x * cell + 0.5, oy); c.lineTo(ox + x * cell + 0.5, oy + g.h * cell); c.stroke(); }
    for (let y = 0; y <= g.h; y++) { c.beginPath(); c.moveTo(ox, oy + y * cell + 0.5); c.lineTo(ox + g.w * cell, oy + y * cell + 0.5); c.stroke(); }
    // 4x4 tile marks
    c.strokeStyle = '#26323f';
    for (let x = 0; x <= g.w; x += 4) { c.beginPath(); c.moveTo(ox + x * cell + 0.5, oy); c.lineTo(ox + x * cell + 0.5, oy + g.h * cell); c.stroke(); }
    for (let y = 0; y <= g.h; y += 4) { c.beginPath(); c.moveTo(ox, oy + y * cell + 0.5); c.lineTo(ox + g.w * cell, oy + y * cell + 0.5); c.stroke(); }
    // cells
    for (const [key, t] of Object.entries(G.layout.cells)) {
      const [x, y] = key.split(',').map(Number), px = ox + x * cell, py = oy + y * cell;
      c.fillStyle = COMP[t].c; c.fillRect(px + 1, py + 1, cell - 1, cell - 1);
      if (cell >= 14) { c.fillStyle = 'rgba(0,0,0,0.25)'; c.fillRect(px + 1, py + cell - 3, cell - 1, 2); }
      if ((t === 'barrel' || t === 'rail') && cell >= 10) { c.fillStyle = 'rgba(0,0,0,0.35)'; c.fillRect(px + 1, py + cell / 2 - 1, cell - 1, 2); }
      if (t === 'rad' && cell >= 12) { c.fillStyle = 'rgba(0,0,0,0.3)'; for (let i = 3; i < cell - 2; i += 4) c.fillRect(px + i, py + 2, 1, cell - 3); }
    }
    // centre line through the run, and the pivot ⊕ at the middle of the turret ring
    { const b = LAWS.bandOf(G.layout.cells), cy = b ? (b.y0 + b.y1 + 1) / 2 : g.h / 2;
      c.strokeStyle = 'rgba(232,146,58,0.45)'; c.setLineDash([6, 4]); c.lineWidth = 1;
      c.beginPath(); c.moveTo(ox - 6, oy + cy * cell); c.lineTo(ox + g.w * cell + 6, oy + cy * cell); c.stroke(); c.setLineDash([]);
      const rings = Object.entries(G.layout.cells).filter(([, t]) => t === 'ring').map(([k]) => k.split(',').map(Number));
      if (rings.length) {
        const rx = rings.reduce((a, r) => a + r[0] + 0.5, 0) / rings.length, ry = rings.reduce((a, r) => a + r[1] + 0.5, 0) / rings.length, X = ox + rx * cell, Y = oy + ry * cell, R = Math.max(6, cell * 0.45);
        c.strokeStyle = '#fff1c8'; c.lineWidth = 2; c.beginPath(); c.arc(X, Y, R, 0, Math.PI * 2); c.moveTo(X - R, Y); c.lineTo(X + R, Y); c.moveTo(X, Y - R); c.lineTo(X, Y + R); c.stroke();
        c.fillStyle = '#fff1c8'; c.font = '11px monospace'; c.fillText('pivot', X + R + 3, Y - R);
      } }
    // hover ghost
    if (G.hover && !G.paint) { const px = ox + G.hover.x * cell, py = oy + G.hover.y * cell; c.strokeStyle = G.erase ? '#ff5a4a' : COMP[G.tool].c; c.lineWidth = 2; c.strokeRect(px + 1, py + 1, cell - 2, cell - 2); }
    // nose arrow and labels
    c.fillStyle = '#7d8896'; c.font = '11px monospace';
    c.fillText('◀ REAR', ox, oy - 5); const t = 'MUZZLE ▶'; c.fillText(t, ox + g.w * cell - c.measureText(t).width, oy - 5);
    if (G.gun && G.gun.box && !G.gun.errors.length) { const b = G.gun.box; c.strokeStyle = 'rgba(111,220,140,0.5)'; c.setLineDash([4, 3]); c.strokeRect(ox + b.x0 * cell, oy + b.y0 * cell, (b.x1 - b.x0 + 1) * cell, (b.y1 - b.y0 + 1) * cell); c.setLineDash([]); }
    if (G.log && G.clock - G.logT < 3) { c.fillStyle = '#ff8a7a'; c.font = 'bold 13px monospace'; c.fillText(G.log, ox, oy + g.h * cell + 18); }
  }
  function drawRange() {
    const k = canvas2d(); if (!k) return; const { c, W, H } = k;
    const g = G.gun, t = G.target, span = Math.max(G.dist + 20, Math.min(g.range, 420) + 10);
    const ppt = (W - 60) / span, ox = 30, oy = H * 0.45, S = (x, y) => [ox + x * ppt, oy + y * ppt];
    c.strokeStyle = '#111a24'; c.lineWidth = 1; c.font = '11px monospace'; c.fillStyle = '#3a4656';
    for (let x = 0; x <= span; x += 50) { const [sx] = S(x, 0); c.beginPath(); c.moveTo(sx, 0); c.lineTo(sx, H); c.stroke(); c.fillText(x + ' t', sx + 3, 14); }
    c.strokeStyle = 'rgba(232,146,58,0.6)'; c.setLineDash([5, 5]); c.beginPath(); c.arc(ox, oy, g.range * ppt, -0.5, 0.5); c.stroke(); c.setLineDash([]);
    const hl = G.heat / g.heatCap, glow = Math.min(1, hl / 2);
    c.fillStyle = G.dead ? '#3a2a22' : `rgb(${Math.round(90 + 165 * glow)},${Math.round(110 - 40 * glow)},${Math.round(130 - 100 * glow)})`;
    c.fillRect(ox - 10, oy - 6, 22, 12); c.fillRect(ox + 8, oy - 2, Math.max(10, g.spec.len * 1.2), 4);
    const tw = Math.max(2, ppt);
    for (let rr = 0; rr < TARGET.rows; rr++) for (let cc = 0; cc < TARGET.cols; cc++) {
      const hp = t.hp[rr][cc]; if (hp <= 0) continue;
      const [sx, sy] = S(t.x - TARGET.cols / 2 + cc, t.y - TARGET.rows / 2 + rr), f = hp / TARGET.hp;
      c.fillStyle = `rgb(${Math.round(70 + 90 * (1 - f))},${Math.round(90 * f + 40)},${Math.round(110 * f + 40)})`;
      c.fillRect(sx, sy, Math.max(2, tw - 1), Math.max(2, tw - 1));
    }
    if (tw < 6) { const [sx, sy] = S(t.x, t.y); c.strokeStyle = '#9aa8bb'; c.strokeRect(sx - 10, sy - 8, 20, 16); }
    for (const p of G.proj) {
      const [sx, sy] = S(p.x, p.y), [tx, ty] = S(p.x - p.vx * 0.03, p.y - p.vy * 0.03);
      c.strokeStyle = p.kind === 'rail' ? '#7fe8ff' : '#ffd27a'; c.lineWidth = p.kind === 'rail' ? 2.5 : 2;
      c.beginPath(); c.moveTo(tx, ty); c.lineTo(sx, sy); c.stroke();
    }
    for (const f of G.fx) {
      const a = 1 - (G.clock - f.t) / 0.6, [sx, sy] = S(f.x, f.y);
      if (f.kind === 'melt') { c.fillStyle = `rgba(255,120,40,${a})`; c.beginPath(); c.arc(sx, sy, 40 * (1.2 - a), 0, 7); c.fill(); }
      else { c.fillStyle = f.kind === 'muzzle' ? `rgba(255,210,120,${a})` : f.kind === 'pen' ? `rgba(127,232,255,${a})` : `rgba(255,180,90,${a})`; c.beginPath(); c.arc(sx, sy, f.kind === 'muzzle' ? 6 : 5 + 6 * (1 - a), 0, 7); c.fill(); }
    }
    const bx = 12, by = 26, bw = Math.min(260, W - 24), bh = 12, frac = Math.min(1, hl / LAWS.L.MELT_AT);
    c.fillStyle = '#121922'; c.fillRect(bx, by, bw, bh);
    c.fillStyle = hl < 1 ? '#40e0c8' : hl < 1.5 ? '#ffb547' : '#ff5a4a'; c.fillRect(bx, by, bw * frac, bh);
    c.fillStyle = '#d8dee8'; c.fillRect(bx + bw / 2 - 1, by - 3, 2, bh + 6); c.font = '12px monospace';
    c.fillText(G.dead ? 'MELTED' : 'Heat ' + Math.round(hl * 100) + '% of rated' + (hl > 1 ? '  ·  OVERDRIVE, output ' + Math.round(LAWS.outputAt(hl) * 100) + '%' : ''), bx, by + bh + 14);
    c.fillStyle = '#7d8896'; c.fillText('rated', bx + bw / 2 - 16, by - 5); c.fillText('melt', bx + bw - 28, by - 5);
    const secs = Math.max(0.001, G.clock - G.t0);
    c.fillStyle = '#9aa8bb';
    c.fillText('Shots ' + G.shots + '  ·  hits ' + G.hits + (G.shots ? ' (' + Math.round(G.hits / G.shots * 100) + '%)' : '') + '  ·  dealt ' + fmt(G.dealt) + '  ·  ' + fmt(G.dealt / secs, 1) + '/s', bx, by + bh + 30);
    if (t.x > g.range) { c.fillStyle = '#ff8a7a'; c.fillText('Target is out of range: move it closer', bx, by + bh + 46); }
    if (G.log && G.clock - G.logT < 3) { c.fillStyle = G.dead ? '#ff8a6a' : '#e8923a'; c.font = 'bold 15px monospace'; c.fillText(G.log, bx, by + bh + 64); }
  }
  function frame(now) {
    const s = $g('gy-sheet'); if (!s || s.hidden) return;
    const dt = Math.min(0.05, (now - G.last) / 1000); G.last = now;
    for (let i = 0; i < 4; i++) step(dt / 4);
    if (G.mode === 'design') drawDesign(); else drawRange();
    const fb = $g('gy-fire'); fb.disabled = G.dead || G.cd > 0;
    fb.textContent = G.dead ? 'Melted' : G.cd > 0 ? fmt(G.cd, 1) + ' s' : 'Fire';
    G.raf = requestAnimationFrame(frame);
  }

  root.openGuns = openGuns;
  root.closeGuns = closeGuns;
  root.GUNS_TEST = { state: () => G, fire, step, setMode, changed, COMP, quickBuild, qMax };
})(globalThis);
