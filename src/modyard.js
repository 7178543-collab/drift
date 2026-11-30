// ======================= MODULES: drive / thruster / power designer (laws 3.4 section 5) =======================
// Paint 1 m cells like the gun yard; stats come only from the layout through LAWS.compileComponent.
// Saved designs (MODLIB, localStorage 'drift.mods') become shipyard parts 'cm_<id>' (src/duel.js registerMods).
(function (root) {
  'use strict';
  const FAM = {
    drive: { n: 'Drive', hint: 'Main engine: pushes toward the nose (right). Nozzles need a clear straight line out the back (left). Thrust = the smallest of 7.5 × cores, 15 × clear nozzles, 15 × frame.' },
    rcs: { n: 'Thruster', hint: 'Manoeuvring block, one hull tile (Small grid). Ports push away from the side they vent; full thrust one way at a time. Each way = the smallest of 2.75 × cores, 22 × clear ports that way, 5.5 × frame.' },
    gen: { n: 'Generator', hint: 'Fuel generator: power = 6 × the smallest of cores/32, service/16, frame/16. Burns fuel; needs a fuel tank on the ship.' },
    nuke: { n: 'Reactor', hint: 'Nuclear: power = 25 × the smallest of cores/32, shell/16, exchangers/16. Each exchanger also sheds 0.6 MJ/s. Blows up when destroyed.' },
    solar: { n: 'Solar', hint: 'Solar panel, one hull tile: 1/16 power per cell. Outer edge of the hull only.' },
    batt: { n: 'Battery', hint: 'Stores power: 40 × the smallest of cells/12, bus/4.' },
    tank: { n: 'Fuel tank', hint: 'Holds fuel: 100 × the smallest of cells/12, shell/4.' }
  };
  const COMP = {
    drive_core: { n: 'Drive core', c: '#e8923a' }, drive_nozzle: { n: 'Nozzle', c: '#ff5a3a' }, drive_frame: { n: 'Drive frame', c: '#7a6a5a' },
    rcs_core: { n: 'Thruster core', c: '#7fe8ff' }, rcs_port: { n: 'Port', c: '#c8f4ff' }, rcs_frame: { n: 'Thruster frame', c: '#4c6a78' },
    gen_core: { n: 'Generator core', c: '#ffd24a' }, gen_service: { n: 'Service', c: '#c2a060' }, gen_frame: { n: 'Generator frame', c: '#6e6450' },
    nuke_core: { n: 'Reactor core', c: '#6fdc8c' }, nuke_shell: { n: 'Shell', c: '#3c7a54' }, nuke_exchanger: { n: 'Exchanger', c: '#9ff0c0' },
    solar_cell: { n: 'Solar cell', c: '#3a6aa8' }, battery_cell: { n: 'Cell', c: '#b38cff' }, battery_bus: { n: 'Bus', c: '#7a5cc0' },
    tank_cell: { n: 'Tank cell', c: '#c07a40' }, tank_shell: { n: 'Shell', c: '#7a5030' },
    rad: { n: 'Radiator', c: '#5fb0ff' }, frame: { n: 'Frame', c: '#56606e' }
  };
  const GRIDS = { S: { n: 'Small', w: 4, h: 4 }, M: { n: 'Medium', w: 12, h: 12 }, L: { n: 'Large', w: 22, h: 22 } };
  const LIB_KEY = 'drift.mods', SAVE_KEY = 'drift.mod.v1';
  const lib = () => { try { return JSON.parse(localStorage.getItem(LIB_KEY) || '[]') || []; } catch (_) { return []; } };
  const libSave = list => { try { localStorage.setItem(LIB_KEY, JSON.stringify(list)); } catch (_) {} if (typeof root.registerMods === 'function') root.registerMods(); };
  const $m = id => document.getElementById(id);
  const fmt = (x, d = 0) => Number(x).toLocaleString('en-CA', { minimumFractionDigits: d, maximumFractionDigits: d });
  const oneTile = k => k === 'rcs' || k === 'solar';
  let M = null;

  // ---------- quick build: one slider per family; the cells are laid out for you, radiators added until it runs cool ----------
  // Unit = the smallest balanced block of each family's law (laws 3.4 s5); the stock part is 4 units (solar: 16 cells).
  const QUICK = {
    drive: { n: 'Thrust', min: 1, max: 20, def: 4, out: k => 15 * k },
    gen: { n: 'Power', min: 1, max: 24, def: 4, out: k => 1.5 * k, unit: [['gen_core', 8], ['gen_service', 4], ['gen_frame', 4]] },
    nuke: { n: 'Power', min: 1, max: 24, def: 4, out: k => 6.25 * k, unit: [['nuke_core', 8], ['nuke_shell', 4], ['nuke_exchanger', 4]] },
    solar: { n: 'Cells', min: 1, max: 16, def: 16, out: k => k / 16, unit: [['solar_cell', 1]] },
    batt: { n: 'Stores', min: 1, max: 40, def: 4, out: k => 10 * k, unit: [['battery_cell', 3], ['battery_bus', 1]] },
    tank: { n: 'Holds', min: 1, max: 40, def: 4, out: k => 25 * k, unit: [['tank_cell', 3], ['tank_shell', 1]] },
    rcs: { n: 'Push', dirs: true }
  };
  const PUSH = { left: 'Forward', right: 'Back', up: 'Down', down: 'Up' };   // exhaust side -> which way it pushes (nose right, as drawn)
  function coolUp(kind, cells, place) {   // add radiators (via place(i)) until the module runs at 100%
    for (let r = 0; r < 200; r++) { const g = LAWS.compileComponent(kind, cells, 'L'); if (g.sustainedFraction >= 1 || g.errors.length) return; const k = place(r); if (!k) return; cells[k] = 'rad'; }
  }
  function quickCells(kind, k, dirs) {
    const cells = {};
    if (kind === 'drive') {   // k rows of nozzle | core | core | frame: every nozzle has a clear line out the back
      for (let y = 0; y < k; y++) ['drive_nozzle', 'drive_core', 'drive_core', 'drive_frame'].forEach((t, x) => { cells[x + ',' + y] = t; });
      coolUp(kind, cells, i => (4 + Math.floor(i / k)) + ',' + (i % k));
      return cells;
    }
    if (kind === 'rcs') return bestRcs(dirs);
    const list = []; for (const [t, n] of QUICK[kind].unit) for (let i = 0; i < n * k; i++) list.push(t);
    let best = null;   // try every width: fewest hull tiles, then lightest
    for (let W = 1; W <= (kind === 'solar' ? 4 : 22); W++) {
      const c = {}; list.forEach((t, i) => { c[(i % W) + ',' + Math.floor(i / W)] = t; });
      if (kind !== 'solar') { let i = list.length; coolUp(kind, c, () => { const p = i++; return (p % W) + ',' + Math.floor(p / W); }); }
      const g = LAWS.compileComponent(kind, c, 'L'); if (g.errors.length || g.w > 22 || g.h > 22) continue;
      const score = g.tiles * 1000 + g.mass + Math.abs(g.w - g.h) * 0.01;
      if (!best || score < best.score) best = { score, c };
    }
    return best ? best.c : cells;
  }
  // thruster: one 4×4 tile. Ports on the chosen sides (middle of the edge), the rest cores and frame: keep the best mix.
  const EDGE = { left: [[0, 1], [0, 2]], right: [[3, 1], [3, 2]], up: [[1, 0], [2, 0]], down: [[1, 3], [2, 3]] };
  function bestRcs(dirs) {
    const D = Object.keys(EDGE).filter(d => dirs[d]); if (!D.length) return {};
    let best = null;
    for (let per = 1; per <= 2; per++) {
      const ports = {}; for (const d of D) EDGE[d].slice(0, per).forEach(([x, y]) => { ports[x + ',' + y] = 1; });
      const rest = []; for (let y = 0; y < 4; y++) for (let x = 0; x < 4; x++) if (!ports[x + ',' + y]) rest.push(x + ',' + y);
      rest.sort((a, b) => { const c = s => { const [x, y] = s.split(',').map(Number); return Math.abs(x - 1.5) + Math.abs(y - 1.5); }; return c(b) - c(a); });   // frame on the rim
      for (let f = 1; f < rest.length; f++) {
        const cells = {}; for (const k of Object.keys(ports)) cells[k] = 'rcs_port'; rest.forEach((k, i) => { cells[k] = i < f ? 'rcs_frame' : 'rcs_core'; });
        const g = LAWS.compileComponent('rcs', cells, 'S'); if (g.errors.length) continue;
        const v = Math.min(...D.map(d => g.sustainedExhaust[d]));
        if (!best || v > best.v + 1e-9) best = { v, cells };
      }
    }
    return best ? best.cells : {};
  }

  function fresh() {
    const st = { kind: 'drive', cls: 'S', cells: {}, q: {}, dirs: { left: true, right: true, up: true, down: true }, adv: false, custom: false, tool: 'drive_core', erase: false, comp: null, libId: null, paint: null, hover: null, msg: '', msgT: 0 };
    try { const s = JSON.parse(localStorage.getItem(SAVE_KEY) || 'null'); if (s && FAM[s.kind] && GRIDS[s.cls]) Object.assign(st, { kind: s.kind, cls: s.cls, cells: s.cells || {}, q: s.q || {}, dirs: s.dirs || st.dirs, custom: s.q ? !!s.custom : true }); else st.fresh = true; }
    catch (_) { st.fresh = true; }
    st.tool = LAWS.COMP_TYPES[st.kind][0];
    return st;
  }
  function loadStock(st, kind) { st.kind = kind; st.cells = LAWS.stockComponent(kind); const b = bbox(st.cells); st.cls = b.w > 4 || b.h > 4 ? 'M' : 'S'; centre(st); st.tool = LAWS.COMP_TYPES[kind][0]; }
  function bbox(cells) { let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9; for (const k of Object.keys(cells)) { const [x, y] = k.split(',').map(Number); x0 = Math.min(x0, x); y0 = Math.min(y0, y); x1 = Math.max(x1, x); y1 = Math.max(y1, y); } return x1 < x0 ? { x0: 0, y0: 0, w: 0, h: 0 } : { x0, y0, w: x1 - x0 + 1, h: y1 - y0 + 1 }; }
  function centre(st) {   // keep the design in the middle of its grid
    const g = GRIDS[st.cls], b = bbox(st.cells); if (!b.w) return;
    const dx = Math.floor((g.w - b.w) / 2) - b.x0, dy = Math.floor((g.h - b.h) / 2) - b.y0; if (!dx && !dy) return;
    const out = {}; for (const [k, t] of Object.entries(st.cells)) { const [x, y] = k.split(',').map(Number), X = x + dx, Y = y + dy; if (X >= 0 && Y >= 0 && X < g.w && Y < g.h) out[X + ',' + Y] = t; }
    st.cells = out;
  }
  function recompile() { M.comp = LAWS.compileComponent(M.kind, M.cells, M.cls);
    M.comp.errors = M.comp.errors.map(e => e.replace(/\b[a-z]+_[a-z]+\b/g, t => COMP[t] ? COMP[t].n.toLowerCase() : t)); if (oneTile(M.kind) && !M.comp.empty && M.comp.tiles > 1) M.comp.errors.push(FAM[M.kind].n + ' must fit one hull tile (4 × 4 cells)'); }
  function save() { try { localStorage.setItem(SAVE_KEY, JSON.stringify({ kind: M.kind, cls: M.cls, cells: M.cells, q: M.q, dirs: M.dirs, custom: M.custom })); } catch (_) {} }
  function changed() { centre(M); recompile(); save(); sync(); }
  function quickBuild() {
    const Q = QUICK[M.kind], k = Q.dirs ? 0 : (M.q[M.kind] != null ? M.q[M.kind] : Q.def);
    M.cells = quickCells(M.kind, k, M.dirs); M.custom = false;
    const b = bbox(M.cells); M.cls = b.w <= 4 && b.h <= 4 ? 'S' : b.w <= 12 && b.h <= 12 ? 'M' : 'L';
    changed();
  }
  function flash(t) { M.msg = t; M.msgT = performance.now(); draw(); }

  function openMods() {
    let sheet = $m('my-sheet');
    if (!sheet) {
      if (!document.getElementById('gy-style') && root.GUNYARD_CSS) { const st = document.createElement('style'); st.id = 'gy-style'; st.textContent = root.GUNYARD_CSS; document.head.appendChild(st); }
      sheet = document.createElement('div'); sheet.id = 'my-sheet'; sheet.className = 'gy-sheet design';
      sheet.setAttribute('role', 'dialog'); sheet.setAttribute('aria-label', 'Module designer');
      sheet.innerHTML = `
<div class="gy-head"><b>Modules</b>
  <select id="my-kind" aria-label="Module family">${Object.entries(FAM).map(([k, f]) => `<option value="${k}">${f.n}</option>`).join('')}</select>
  <button class="btn" id="my-stock" type="button" title="Load the stock design for this family">Stock</button>
  <select id="my-lib" aria-label="Load one of your modules"></select>
  <input id="my-name" type="text" maxlength="24" placeholder="Name this module" aria-label="Module name" style="width:130px">
  <button class="btn" id="my-save" type="button" title="Save. Saved modules appear in the shipyard under Propulsion or Power.">Save</button>
  <button class="btn" id="my-del" type="button">Delete</button>
  <span class="spacer"></span>
  <button class="btn" id="my-close" type="button">Shipyard</button></div>
<div class="gy-main">
  <div class="gy-side">
    <h4>Build</h4>
    <div class="gy-row" id="mq-row"><label for="mq-k" id="mq-l">Size</label><input id="mq-k" type="range" min="1" max="20" step="1"><output id="mq-o"></output></div>
    <div class="gy-seg" id="mq-dirs">${Object.entries(PUSH).map(([d, n]) => `<button class="btn" data-d="${d}" type="button">${n}</button>`).join('')}</div>
    <p class="gy-hint" id="mq-note"></p>
    <button class="btn" id="mq-adv" type="button" aria-pressed="false">Advanced: paint cells</button>
    <div id="my-advbox" hidden>
    <h4>Grid</h4>
    <div class="gy-seg" id="my-cls">${Object.entries(GRIDS).map(([k, g]) => `<button class="btn" data-cls="${k}" type="button">${g.n}</button>`).join('')}</div>
    <h4>Cells</h4>
    <div class="gy-pal" id="my-pal"></div>
    <div class="gy-seg"><button class="btn" id="my-erase" type="button">Erase</button><button class="btn" id="my-clear" type="button">Clear grid</button></div>
    <p class="gy-desc" id="my-desc"></p>
    </div>
    <div id="my-check"></div>
    <h4>What the laws give</h4>
    <div class="gy-stats" id="my-stats"></div>
    <p class="gy-hint">Each square is 1 m; a 4 × 4 block is one hull tile. Draft 3.4 laws.</p>
  </div>
  <div class="gy-stage"><canvas id="my-cv" aria-label="Module grid"></canvas>
    <div class="gy-ctl"><span class="gy-hint" id="my-tip" style="pointer-events:none"></span></div></div>
</div>`;
      document.body.appendChild(sheet);
      wire();
    }
    sheet.hidden = false;
    M = M || fresh();
    if (M.fresh) { M.fresh = false; quickBuild(); }
    recompile(); sync();
    requestAnimationFrame(draw);
  }
  function closeMods() { const s = $m('my-sheet'); if (s) s.hidden = true; }

  function wire() {
    $m('my-close').onclick = closeMods;
    $m('mq-k').addEventListener('input', e => { M.q[M.kind] = Number(e.target.value); quickBuild(); });
    $m('mq-dirs').onclick = e => { const b = e.target.closest('[data-d]'); if (!b) return; M.dirs[b.dataset.d] = !M.dirs[b.dataset.d]; if (!Object.values(M.dirs).some(Boolean)) M.dirs[b.dataset.d] = true; quickBuild(); };
    $m('mq-adv').onclick = () => { M.adv = !M.adv; sync(); };
    document.addEventListener('keydown', e => { const s = $m('my-sheet'); if (s && !s.hidden && e.key === 'Escape') closeMods(); });
    $m('my-kind').onchange = e => { const k = e.target.value; if (!FAM[k] || k === M.kind) return; M.kind = k; M.tool = LAWS.COMP_TYPES[k][0]; M.libId = null; $m('my-name').value = ''; quickBuild(); };
    $m('my-stock').onclick = () => { loadStock(M, M.kind); M.libId = null; M.custom = true; changed(); flash('Stock ' + FAM[M.kind].n.toLowerCase() + ' loaded'); };
    $m('my-lib').onchange = e => { const d = lib().find(x => x.id === e.target.value); if (!d) return; Object.assign(M, { kind: d.kind, cls: d.cls, cells: JSON.parse(JSON.stringify(d.cells)), libId: d.id, custom: true, tool: LAWS.COMP_TYPES[d.kind][0] }); $m('my-name').value = d.name; changed(); flash('Loaded ' + d.name); };
    $m('my-save').onclick = () => {
      if (M.comp.errors.length) { flash('Fix it first: ' + M.comp.errors[0]); return; }
      const name = ($m('my-name').value || '').trim() || FAM[M.kind].n + ' ' + (lib().length + 1), list = lib();
      let d = M.libId && list.find(x => x.id === M.libId && x.name === name);
      if (!d) { d = { id: 'm' + Date.now().toString(36) }; list.push(d); }
      Object.assign(d, { name, kind: M.kind, cls: M.cls, cells: JSON.parse(JSON.stringify(M.cells)) });
      M.libId = d.id; $m('my-name').value = name; libSave(list); sync(); flash('Saved ' + name + '. Find it in the shipyard under ' + (M.kind === 'drive' || M.kind === 'rcs' ? 'Propulsion' : 'Power') + '.');
    };
    $m('my-del').onclick = () => { if (!M.libId) return; libSave(lib().filter(x => x.id !== M.libId)); M.libId = null; $m('my-name').value = ''; sync(); flash('Deleted'); };
    $m('my-cls').onclick = e => { const b = e.target.closest('[data-cls]'); if (!b) return; M.cls = b.dataset.cls; const g = GRIDS[M.cls], bb = bbox(M.cells);
      if (bb.w > g.w || bb.h > g.h) { const out = {}; for (const [k, t] of Object.entries(M.cells)) { const [x, y] = k.split(',').map(Number); if (x - bb.x0 < g.w && y - bb.y0 < g.h) out[(x - bb.x0) + ',' + (y - bb.y0)] = t; } M.cells = out; }
      changed(); };
    $m('my-pal').onclick = e => { const b = e.target.closest('[data-t]'); if (!b) return; M.tool = b.dataset.t; M.erase = false; sync(); };
    $m('my-erase').onclick = () => { M.erase = !M.erase; sync(); };
    $m('my-clear').onclick = () => { M.cells = {}; changed(); };
    const cv = $m('my-cv');
    cv.addEventListener('pointerdown', e => { if (!M.adv) return; M.custom = true; cv.setPointerCapture(e.pointerId); M.paint = { id: e.pointerId }; paintAt(e); });
    cv.addEventListener('pointermove', e => { if (M.paint && M.paint.id === e.pointerId) paintAt(e); else { M.hover = cellAt(e); draw(); } });
    const end = e => { if (M.paint && M.paint.id === e.pointerId) { M.paint = null; changed(); } };
    cv.addEventListener('pointerup', end); cv.addEventListener('pointercancel', end);
    cv.addEventListener('pointerleave', () => { if (M) { M.hover = null; draw(); } });
    window.addEventListener('resize', () => { const s = $m('my-sheet'); if (s && !s.hidden) draw(); });
  }
  function geom() {
    const cv = $m('my-cv'), W = cv.clientWidth, H = cv.clientHeight - 40, g = GRIDS[M.cls];
    const cell = Math.max(6, Math.floor(Math.min((W - 40) / g.w, (H - 30) / g.h)));
    return { cell, ox: Math.floor((W - cell * g.w) / 2), oy: Math.floor(18 + (H - 18 - cell * g.h) / 2), g };
  }
  function cellAt(e) {
    const r = $m('my-cv').getBoundingClientRect(), { cell, ox, oy, g } = geom();
    const x = Math.floor((e.clientX - r.left - ox) / cell), y = Math.floor((e.clientY - r.top - oy) / cell);
    return x >= 0 && y >= 0 && x < g.w && y < g.h ? { x, y } : null;
  }
  function paintAt(e) {   // paint without re-centring mid-stroke; changed() runs on pointer up
    const c = cellAt(e); if (!c) return; const k = c.x + ',' + c.y;
    if (M.erase) delete M.cells[k]; else M.cells[k] = M.tool;
    recompile(); draw();
  }

  function sync() {
    const s = $m('my-sheet'); if (!s || !M) return;
    $m('my-kind').value = M.kind;
    $m('my-lib').innerHTML = '<option value="">Your modules…</option>' + lib().map(d => `<option value="${d.id}">${d.name} (${FAM[d.kind] ? FAM[d.kind].n.toLowerCase() : d.kind})</option>`).join('');
    $m('my-del').disabled = !M.libId;
    { const Q = QUICK[M.kind], k = M.q[M.kind] != null ? M.q[M.kind] : Q.def;
      $m('mq-row').hidden = !!Q.dirs; $m('mq-dirs').hidden = !Q.dirs;
      if (!Q.dirs) { const r = $m('mq-k'); r.min = Q.min; r.max = Q.max; r.value = k; $m('mq-l').textContent = Q.n; const v = Q.out(k); $m('mq-o').textContent = (v < 10 ? fmt(v, 2) : fmt(v, 0)); }
      s.querySelectorAll('#mq-dirs [data-d]').forEach(b => b.setAttribute('aria-pressed', String(!!M.dirs[b.dataset.d])));
      $m('mq-note').textContent = M.custom ? 'Showing a hand-built layout. Move the slider to rebuild it.' : Q.dirs ? 'Pick which ways it pushes. Fewer ways = more push each way.' : 'Radiators are added until it runs at full power. Stock is ' + fmt(Q.out(Q.def), 0) + '.';
      $m('mq-adv').setAttribute('aria-pressed', String(M.adv)); $m('my-advbox').hidden = !M.adv; }
    s.querySelectorAll('#my-cls [data-cls]').forEach(b => { b.setAttribute('aria-pressed', String(b.dataset.cls === M.cls)); b.disabled = oneTile(M.kind) && b.dataset.cls !== 'S'; });
    const types = LAWS.COMP_TYPES[M.kind].concat(['rad', 'frame']);
    if (!types.includes(M.tool)) M.tool = types[0];
    $m('my-pal').innerHTML = types.map(t => `<button class="btn" data-t="${t}" type="button" aria-pressed="${!M.erase && M.tool === t}"><i style="background:${COMP[t].c}"></i><span>${COMP[t].n}</span></button>`).join('');
    $m('my-erase').setAttribute('aria-pressed', String(M.erase));
    $m('my-desc').textContent = FAM[M.kind].hint + (LAWS.COMP_MASS[M.tool] != null && !M.erase ? ' · ' + COMP[M.tool].n + ': ' + LAWS.COMP_MASS[M.tool] + ' t per cell.' : '');
    const g = M.comp, errs = g.errors || [];
    $m('my-check').innerHTML = errs.length ? errs.map(t => `<div class="gy-err">✗ ${t}</div>`).join('') : '<div class="gy-ok">✓ Works. Save it to fit it to a ship.</div>';
    const row = (a, b) => `<span>${a}</span><span>${b}</span>`, r2 = x => fmt(x, x < 10 ? 2 : 1), rows = [];
    if (!g.empty) {
      rows.push(row('Size', g.w + ' × ' + g.h + ' m → ' + g.footprint[0] + ' × ' + g.footprint[1] + ' tiles'), row('Mass', fmt(g.mass, 2) + ' t'));
      if (M.kind === 'drive') rows.push(row('Thrust', r2(g.thrust)), row('Power a tick', r2(g.burn)));
      if (M.kind === 'rcs') rows.push(row('Thrust (best way)', r2(g.rcs)), row('Each way', ['left', 'right', 'up', 'down'].map(d => d[0].toUpperCase() + ' ' + fmt(g.exhaust[d], 1)).join(' ')), row('Power a tick', r2(g.burn)));
      if (g.gen) rows.push(row('Power', '+' + r2(g.gen) + ' a tick'));
      if (g.fuel) rows.push(row('Fuel', r2(g.fuel) + ' a tick'));
      if (M.kind === 'batt') rows.push(row('Stores', r2(g.store) + ' power'));
      if (M.kind === 'tank') rows.push(row('Holds', r2(g.fuelcap) + ' fuel'));
      rows.push(row('Heat / cooling', fmt(g.heatPerS, 2) + ' / ' + fmt(g.cool, 2) + ' MJ/s' + (g.heatPerS > g.cool ? ' ⚠' : '')));
      if (g.sustainedFraction < 1) rows.push(row('Sustained', Math.round(g.sustainedFraction * 100) + '% (add radiators)'));
    }
    $m('my-stats').innerHTML = rows.join('');
    $m('my-tip').textContent = Object.keys(M.cells).length + ' cells · nose points right →';
    draw();
  }
  function draw() {
    const cv = $m('my-cv'); if (!cv || !M) return;
    const dpr = Math.min(2, window.devicePixelRatio || 1), W = cv.clientWidth, H = cv.clientHeight; if (!W || !H) return;
    if (cv.width !== Math.round(W * dpr) || cv.height !== Math.round(H * dpr)) { cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr); }
    const c = cv.getContext('2d'); c.setTransform(dpr, 0, 0, dpr, 0, 0); c.fillStyle = '#05070a'; c.fillRect(0, 0, W, H);
    const { cell, ox, oy, g } = geom();
    c.fillStyle = '#0b1017'; c.fillRect(ox, oy, cell * g.w, cell * g.h);
    for (const [step, col] of [[1, '#18212c'], [4, '#26323f']]) { c.strokeStyle = col; c.lineWidth = 1;
      for (let x = 0; x <= g.w; x += step) { c.beginPath(); c.moveTo(ox + x * cell + 0.5, oy); c.lineTo(ox + x * cell + 0.5, oy + g.h * cell); c.stroke(); }
      for (let y = 0; y <= g.h; y += step) { c.beginPath(); c.moveTo(ox, oy + y * cell + 0.5); c.lineTo(ox + g.w * cell, oy + y * cell + 0.5); c.stroke(); } }
    for (const [k, t] of Object.entries(M.cells)) {
      const [x, y] = k.split(',').map(Number), px = ox + x * cell, py = oy + y * cell;
      c.fillStyle = (COMP[t] || { c: '#888' }).c; c.fillRect(px + 1, py + 1, cell - 1, cell - 1);
      if (t === 'rad' && cell >= 12) { c.fillStyle = 'rgba(0,0,0,0.3)'; for (let i = 3; i < cell - 2; i += 4) c.fillRect(px + i, py + 2, 1, cell - 3); }
    }
    // exhaust: arrows out of every clear nozzle / port face
    const ex = M.kind === 'drive' ? { t: 'drive_nozzle', dirs: [[-1, 0]] } : M.kind === 'rcs' ? { t: 'rcs_port', dirs: [[-1, 0], [1, 0], [0, -1], [0, 1]] } : null;
    if (ex && Object.keys(M.cells).length) {
      const b = bbox(M.cells); c.fillStyle = 'rgba(255,138,60,0.85)';
      for (const [k, t] of Object.entries(M.cells)) {
        if (t !== ex.t) continue; const [x, y] = k.split(',').map(Number);
        for (const [dx, dy] of ex.dirs) {
          let u = x + dx, v = y + dy; while (u >= b.x0 && u < b.x0 + b.w && v >= b.y0 && v < b.y0 + b.h && !M.cells[u + ',' + v]) { u += dx; v += dy; }
          if (u >= b.x0 && u < b.x0 + b.w && v >= b.y0 && v < b.y0 + b.h) continue;
          const cx = ox + (u + 0.5) * cell, cy = oy + (v + 0.5) * cell, s = cell * 0.3;
          c.beginPath(); c.moveTo(cx + dx * s, cy + dy * s); c.lineTo(cx - dy * s - dx * s * 0.2, cy + dx * s - dy * s * 0.2); c.lineTo(cx + dy * s - dx * s * 0.2, cy - dx * s - dy * s * 0.2); c.closePath(); c.fill();
        }
      }
    }
    if (M.hover && !M.paint) { const px = ox + M.hover.x * cell, py = oy + M.hover.y * cell; c.strokeStyle = M.erase ? '#ff5a4a' : (COMP[M.tool] || {}).c || '#fff'; c.lineWidth = 2; c.strokeRect(px + 1, py + 1, cell - 2, cell - 2); }
    c.fillStyle = '#7d8896'; c.font = '11px monospace'; c.fillText('◀ REAR', ox, oy - 6); const t = 'NOSE ▶'; c.fillText(t, ox + g.w * cell - c.measureText(t).width, oy - 6);
    if (M.msg && performance.now() - M.msgT < 3000) { c.fillStyle = '#ffcf8a'; c.font = 'bold 13px monospace'; c.fillText(M.msg, ox, oy + g.h * cell + 18); setTimeout(draw, 3050); }
  }
  root.MODLIB = { list: lib, save: libSave, COMP, FAM, quickCells, QUICK };
  root.openMods = openMods;
})(globalThis);
