// Ship builder (Taylor section 4): Build + Select only; drag from the list or tap-then-tap; part pop-up with
// rotate/delete/tier/sliders; mirror; undo/redo; tabs + search + recent; problems in red + list; gun arcs;
// stats hidden until asked; every change auto-saves to the hangar.
import { PARTS, CATEGORIES, SLIDERS, TUNING } from '../engine/data.js';
import { analyze, partSize, partCells, encodeDesign } from '../engine/ship.js';
import { weaponStats } from '../engine/weapons.js';
import { store } from './store.js';
import { shipImage, drawPartIcon, COLORS } from './render.js';
import { copyText } from './hangar.js';

const BAY = 40, HALF = 20;                 // bay is 40 x 40 squares, centred on 0,0
const B = TUNING.block;
let el, app, cv, g, wrap, pal;
const S = {
  d: null, L: null, mode: 'build', sel: 'hull', rot: 0, mirror: false, undo: [], redo: [],
  cam: { x: 0, y: 0, z: 24 }, popup: null, ghost: null, tab: 'All', q: '', recent: [], img: null, imgKey: '', dirty: true,
};

export function mount(e, a) {
  el = e; app = a;
  el.innerHTML = `<div class="bwrap">
    <div class="gridwrap"><canvas class="full" id="b-cv"></canvas>
      <div class="tools">
        <input class="name" id="b-name" maxlength="40" aria-label="Ship name">
        <button id="b-build">Build</button><button id="b-select">Select</button>
        <button id="b-mirror" title="Mirror top/bottom">Mirror</button>
        <button id="b-undo" title="Undo">↶</button><button id="b-redo" title="Redo">↷</button>
        <span class="sp"></span>
        <button id="b-probs">Problems<span class="badge" id="b-pc">0</span></button>
        <button id="b-stats">Stats</button>
        <button id="b-code">Code</button>
        <button id="b-test" class="primary">Fly ▸</button>
      </div>
    </div>
    <div class="palette">
      <div class="tabs" id="b-tabs"></div>
      <div class="search row"><input id="b-q" placeholder="Search parts" aria-label="Search parts" style="flex:1"><button id="b-rot" title="Rotate next part">⟳</button></div>
      <div class="recent" id="b-recent"></div>
      <div class="plist" id="b-list"></div>
    </div>
  </div>`;
  cv = el.querySelector('#b-cv'); g = cv.getContext('2d'); wrap = el.querySelector('.gridwrap');
  pal = el.querySelector('.palette');
  el.querySelector('#b-build').onclick = () => setMode('build');
  el.querySelector('#b-select').onclick = () => setMode('select');
  el.querySelector('#b-mirror').onclick = () => { S.mirror = !S.mirror; syncTools(); draw(); };
  el.querySelector('#b-undo').onclick = undo;
  el.querySelector('#b-redo').onclick = redo;
  el.querySelector('#b-probs').onclick = () => sheet('probs');
  el.querySelector('#b-stats').onclick = () => sheet('stats');
  el.querySelector('#b-code').onclick = () => { const code = encodeDesign(S.d); copyText(code).then(ok => { if (ok) app.toast('Ship code copied'); else app.ask('Copy this ship code:', { input: 'area', value: code, readonly: true, ok: 'Done' }); }); };
  el.querySelector('#b-test').onclick = () => { save(); app.go('test', S.d.id); };
  el.querySelector('#b-name').oninput = e => { S.d.name = e.target.value || 'Ship'; save(); };
  el.querySelector('#b-q').oninput = e => { S.q = e.target.value.toLowerCase(); listParts(); };
  el.querySelector('#b-rot').onclick = () => { S.rot = (S.rot + 1) & 3; syncTools(); listParts(); };
  setupPointer();
  new ResizeObserver(() => { resize(); }).observe(wrap);
  window.addEventListener('keydown', e => {
    if (app.screen !== 'builder' || e.target.tagName === 'INPUT') return;
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z') { e.preventDefault(); e.shiftKey ? redo() : undo(); }
    else if (e.key.toLowerCase() === 'r') { S.rot = (S.rot + 1) & 3; syncTools(); draw(); }
    else if (e.key === 'Escape') closePopup();
  });
}

export function show(id) {
  const want = id || store.currentId();
  let d = want ? store.byId(want) : null;
  if (!d) d = store.hangar()[0];
  if (!S.d || S.d.id !== d.id) {
    S.d = JSON.parse(JSON.stringify(d)); S.undo = []; S.redo = []; S.popup = null;
    store.setCurrent(S.d.id);
    relayout(); centre();
  }
  el.querySelector('#b-name').value = S.d.name;
  renderTabs(); listParts(); syncTools(); resize();
}
export function hide() { closePopup(); closeSheet(); }

// ---------- state changes ----------
function relayout() { S.L = analyze(S.d); S.imgKey = ''; const n = S.L.problems.length; const b = el.querySelector('#b-pc'); b.textContent = n; b.classList.toggle('ok', !n); }
function snapshot() { S.undo.push(JSON.stringify(S.d.parts)); if (S.undo.length > 200) S.undo.shift(); S.redo = []; }
function changed() { relayout(); save(); draw(); if (S.popup != null) openPopup(S.popup); }
function save() { store.upsert(S.d); }
function undo() { if (!S.undo.length) return; S.redo.push(JSON.stringify(S.d.parts)); S.d.parts = JSON.parse(S.undo.pop()); closePopup(); changed(); }
function redo() { if (!S.redo.length) return; S.undo.push(JSON.stringify(S.d.parts)); S.d.parts = JSON.parse(S.redo.pop()); closePopup(); changed(); }
function setMode(m) { S.mode = m; syncTools(); draw(); }
function syncTools() {
  el.querySelector('#b-build').classList.toggle('on', S.mode === 'build');
  el.querySelector('#b-select').classList.toggle('on', S.mode === 'select');
  el.querySelector('#b-mirror').classList.toggle('on', S.mirror);
  el.querySelector('#b-rot').textContent = ['⟳ →', '⟳ ↓', '⟳ ←', '⟳ ↑'][S.rot];
}

function podRowCentre() {
  const p = S.d.parts.find(p => PARTS[p.t] && PARTS[p.t].pod);
  if (!p) return 0.5;
  const [, h] = partSize(p);
  return p.y + h / 2;
}
function mirrorOf(t, x, y, r) {
  const c = podRowCentre();
  const [, h] = partSize({ t, r });
  const my = Math.round(2 * c - (y + h));
  const mr = r === 1 ? 3 : r === 3 ? 1 : r;
  return { x, y: my, r: mr };
}
const inBay = (t, x, y, r) => partCells({ t, x, y, r }).every(([cx, cy]) => cx >= -HALF && cx < HALF && cy >= -HALF && cy < HALF);
const partAt = (x, y) => { for (let i = S.d.parts.length - 1; i >= 0; i--) if (partCells(S.d.parts[i]).some(([cx, cy]) => cx === x && cy === y)) return i; return -1; };

function place(t, x, y, r = S.rot, record = true) {
  if (!inBay(t, x, y, r)) { app.toast('Outside the build bay'); return false; }
  if (record) snapshot();
  const add = (x2, y2, r2) => {
    // same part already exactly here: skip (painting over your own trail)
    if (S.d.parts.some(p => p.t === t && p.x === x2 && p.y === y2 && p.r === r2)) return;
    S.d.parts.push({ t, x: x2, y: y2, r: r2, tier: 1, s: {}, g: 1 });
  };
  add(x, y, r);
  if (S.mirror) { const m = mirrorOf(t, x, y, r); if ((m.y !== y || m.r !== r) && inBay(t, m.x, m.y, m.r)) add(m.x, m.y, m.r); }
  S.recent = [t, ...S.recent.filter(k => k !== t)].slice(0, 8);
  renderRecent();
  return true;
}
function removePart(i) {
  const p = S.d.parts[i];
  snapshot();
  const kill = new Set([i]);
  if (S.mirror) {
    const m = mirrorOf(p.t, p.x, p.y, p.r);
    const j = S.d.parts.findIndex((q, k) => k !== i && q.t === p.t && q.x === m.x && q.y === m.y && q.r === m.r);
    if (j >= 0) kill.add(j);
  }
  S.d.parts = S.d.parts.filter((_, k) => !kill.has(k));
  closePopup(); changed();
}

// ---------- palette ----------
function renderTabs() {
  const t = el.querySelector('#b-tabs');
  t.innerHTML = ['All', ...CATEGORIES].map(c => `<button data-c="${c}" class="${S.tab === c ? 'on' : ''}">${c}</button>`).join('');
  t.querySelectorAll('button').forEach(b => b.onclick = () => { S.tab = b.dataset.c; renderTabs(); listParts(); });
}
function iconCanvas(t, size = 28) {
  const c = document.createElement('canvas');
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  c.width = c.height = size * dpr;
  const x = c.getContext('2d');
  x.scale(dpr, dpr);
  x.fillStyle = COLORS.hull; x.fillRect(2, 2, size - 4, size - 4);
  x.strokeStyle = COLORS.hullEdge; x.lineWidth = 1; x.strokeRect(2.5, 2.5, size - 5, size - 5);
  const [w, h] = PARTS[t].size;
  drawPartIcon(x, t, size / 2, size / 2, (size - 6) / Math.max(w, h), S.rot, w, h);
  return c;
}
function meta(t) {
  const d = PARTS[t];
  if (d.weapon) { const st = weaponStats(d.weapon, 1, {}); return `${st.kind}, ${Math.round(st.dps || 0)} dps, ${Math.round(st.range)} m${st.turret ? ', turret' : ', fixed'}`; }
  if (d.thrust) return `${Math.round(d.thrust / 1000)} kN${d.mainDrive ? ', forward only' : ''}, needs clear exhaust`;
  if (d.power) return `+${d.power} power${d.fuelUse ? ', burns fuel' : ''}${d.needsOpen ? ', needs open side' : ''}`;
  if (d.store) return `stores ${d.store} power`;
  if (d.cool) return `cools ${d.cool}/s (x2 with all 4 sides open)${d.draw ? ', uses power' : ''}`;
  if (d.shieldHp) return `${d.shieldHp} shield HP, ${d.regen}/s`;
  if (d.torque) return 'turning strength';
  if (d.fuelCap) return `${d.fuelCap} fuel`;
  if (d.ammoCap) return `${d.ammoCap} rounds`;
  if (d.pod) return 'crew pod: the ship needs one';
  if (d.warpRate) return `warp charge ${d.warpRate}/tick`;
  if (d.antiWarp) return `slows enemy warp by ${d.antiWarp}`;
  return `${d.hp} HP, ${d.mass} t`;
}
function listParts() {
  const list = el.querySelector('#b-list');
  const keys = Object.keys(PARTS).filter(k => (S.tab === 'All' || PARTS[k].cat === S.tab) && (!S.q || (PARTS[k].name + ' ' + PARTS[k].cat).toLowerCase().includes(S.q)));
  list.innerHTML = '';
  for (const k of keys) {
    const it = document.createElement('div');
    it.className = 'pitem' + (S.sel === k ? ' on' : '');
    it.dataset.t = k;
    it.appendChild(iconCanvas(k));
    const tx = document.createElement('div');
    tx.innerHTML = `<div>${PARTS[k].name}</div><div class="meta">${meta(k)}</div>`;
    it.appendChild(tx);
    paletteDrag(it, k);
    list.appendChild(it);
  }
  if (!keys.length) list.innerHTML = '<div class="dim" style="padding:8px">No parts match.</div>';
  renderRecent();
}
function renderRecent() {
  const r = el.querySelector('#b-recent');
  r.innerHTML = S.recent.length ? '' : '<span class="dim" style="font-size:.8em;align-self:center">Recent parts show here</span>';
  for (const k of S.recent) {
    const b = document.createElement('button'); b.className = 'chip' + (S.sel === k ? ' on' : ''); b.title = PARTS[k].name;
    b.appendChild(iconCanvas(k, 26)); paletteDrag(b, k); r.appendChild(b);
  }
}
function selectType(k) { S.sel = k; if (S.mode !== 'build') S.mode = 'build'; syncTools(); el.querySelectorAll('.pitem').forEach(p => p.classList.toggle('on', p.dataset.t === k)); }

// Drag a part out of the list onto the grid (or just tap it to pick it).
function paletteDrag(node, k) {
  node.addEventListener('pointerdown', e => {
    const sx = e.clientX, sy = e.clientY;
    let dragging = false;
    const mv = ev => {
      if (!dragging && Math.hypot(ev.clientX - sx, ev.clientY - sy) > 10) {
        // horizontal-ish move out of the list starts a drag; vertical lets the list scroll
        const r = wrap.getBoundingClientRect();
        if (ev.clientX < r.right || Math.abs(ev.clientX - sx) > Math.abs(ev.clientY - sy)) dragging = true;
      }
      if (dragging) { ev.preventDefault(); const c = cellFromClient(ev.clientX, ev.clientY); S.ghost = c ? { t: k, x: c[0], y: c[1], r: S.rot } : null; draw(); }
    };
    const up = ev => {
      window.removeEventListener('pointermove', mv); window.removeEventListener('pointerup', up); window.removeEventListener('pointercancel', up);
      selectType(k);
      if (dragging) {
        const c = cellFromClient(ev.clientX, ev.clientY);
        S.ghost = null;
        if (c && place(k, c[0], c[1])) changed(); else draw();
      }
    };
    window.addEventListener('pointermove', mv, { passive: false }); window.addEventListener('pointerup', up); window.addEventListener('pointercancel', up);
  });
}

// ---------- grid pointer handling ----------
function cellFromClient(cx, cy) {
  const r = cv.getBoundingClientRect();
  if (cx < r.left || cx > r.right || cy < r.top || cy > r.bottom) return null;
  return cellAt(cx - r.left, cy - r.top);
}
function cellAt(sx, sy) { return [Math.floor((sx - S.W / 2) / S.cam.z + S.cam.x), Math.floor((sy - S.H / 2) / S.cam.z + S.cam.y)]; }
function scr(x, y) { return [(x - S.cam.x) * S.cam.z + S.W / 2, (y - S.cam.y) * S.cam.z + S.H / 2]; }

function setupPointer() {
  const pts = new Map();
  let gest = null;
  cv.addEventListener('pointerdown', e => {
    cv.setPointerCapture(e.pointerId);
    pts.set(e.pointerId, [e.offsetX, e.offsetY]);
    if (pts.size === 2) { const [a, b] = [...pts.values()]; gest = { kind: 'pinch', d: Math.hypot(a[0] - b[0], a[1] - b[1]), z: S.cam.z, mid: [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], cam: { ...S.cam } }; S.ghost = null; return; }
    if (pts.size > 2) return;
    const [x, y] = cellAt(e.offsetX, e.offsetY);
    const hit = partAt(x, y);
    gest = { kind: 'tap', sx: e.offsetX, sy: e.offsetY, cx: x, cy: y, hit, cam: { ...S.cam }, button: e.button };
  });
  cv.addEventListener('pointermove', e => {
    if (!pts.has(e.pointerId)) {                 // hover ghost for mouse users in build mode
      if (e.pointerType === 'mouse' && S.mode === 'build' && S.sel) { const [x, y] = cellAt(e.offsetX, e.offsetY); S.ghost = { t: S.sel, x, y, r: S.rot, hover: true }; draw(); }
      return;
    }
    pts.set(e.pointerId, [e.offsetX, e.offsetY]);
    if (!gest) return;
    if (gest.kind === 'pinch' && pts.size >= 2) {
      const [a, b] = [...pts.values()];
      const d = Math.hypot(a[0] - b[0], a[1] - b[1]);
      const mid = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
      S.cam.z = Math.max(6, Math.min(64, gest.z * d / gest.d));
      S.cam.x = gest.cam.x - (mid[0] - gest.mid[0]) / S.cam.z;
      S.cam.y = gest.cam.y - (mid[1] - gest.mid[1]) / S.cam.z;
      draw(); return;
    }
    const moved = Math.hypot(e.offsetX - gest.sx, e.offsetY - gest.sy);
    if (gest.kind === 'tap' && moved > 6) {
      if (gest.button === 1 || gest.button === 2) gest.kind = 'pan';
      else if (gest.hit >= 0 && S.mode === 'select') { gest.kind = 'move'; snapshot(); gest.orig = { ...S.d.parts[gest.hit] }; closePopup(); }
      else if (gest.hit < 0 && S.mode === 'build' && S.sel) { gest.kind = 'paint'; snapshot(); closePopup(); gest.last = null; }
      else gest.kind = 'pan';
    }
    if (gest.kind === 'pan') { S.cam.x = gest.cam.x - (e.offsetX - gest.sx) / S.cam.z; S.cam.y = gest.cam.y - (e.offsetY - gest.sy) / S.cam.z; draw(); }
    else if (gest.kind === 'move') {
      const [x, y] = cellAt(e.offsetX, e.offsetY);
      const p = S.d.parts[gest.hit];
      p.x = gest.orig.x + (x - gest.cx); p.y = gest.orig.y + (y - gest.cy);
      S.L = analyze(S.d); S.imgKey = ''; draw();
    } else if (gest.kind === 'paint') {
      const [x, y] = cellAt(e.offsetX, e.offsetY);
      const k = x + ',' + y;
      if (k !== gest.last && partAt(x, y) < 0) { gest.last = k; if (place(S.sel, x, y, S.rot, false)) { S.L = analyze(S.d); S.imgKey = ''; draw(); } }
    }
  });
  const end = e => {
    pts.delete(e.pointerId);
    if (!gest) return;
    if (gest.kind === 'pinch') { if (pts.size === 0) gest = null; return; }
    if (gest.kind === 'tap') {
      if (gest.hit >= 0) openPopup(gest.hit);
      else if (S.popup != null) closePopup();
      else if (S.mode === 'build' && S.sel) { if (place(S.sel, gest.cx, gest.cy)) changed(); }
    } else if (gest.kind === 'move') {
      const p = S.d.parts[gest.hit];
      if (!inBay(p.t, p.x, p.y, p.r)) { Object.assign(p, gest.orig); app.toast('Outside the build bay'); }
      changed();
    } else if (gest.kind === 'paint') changed();
    gest = null;
  };
  cv.addEventListener('pointerup', end); cv.addEventListener('pointercancel', end);
  cv.addEventListener('pointerleave', e => { if (e.pointerType === 'mouse' && S.ghost && S.ghost.hover) { S.ghost = null; draw(); } });
  cv.addEventListener('wheel', e => {
    e.preventDefault();
    const [wx, wy] = [(e.offsetX - S.W / 2) / S.cam.z + S.cam.x, (e.offsetY - S.H / 2) / S.cam.z + S.cam.y];
    S.cam.z = Math.max(6, Math.min(64, S.cam.z * (e.deltaY < 0 ? 1.12 : 1 / 1.12)));
    S.cam.x = wx - (e.offsetX - S.W / 2) / S.cam.z; S.cam.y = wy - (e.offsetY - S.H / 2) / S.cam.z;
    draw();
  }, { passive: false });
}

function centre() {
  const L = S.L;
  if (!L || !L.cells.size) { S.cam.x = 0; S.cam.y = 0; return; }
  const { minX, minY, maxX, maxY } = L.bounds;
  S.cam.x = (minX + maxX + 1) / 2; S.cam.y = (minY + maxY + 1) / 2;
  if (S.W) S.cam.z = Math.max(10, Math.min(40, Math.min(S.W / (maxX - minX + 8), S.H / (maxY - minY + 8))));
}
function resize() {
  const r = cv.getBoundingClientRect();
  const dpr = Math.min(app.settings.dpr || 2, window.devicePixelRatio || 1);
  S.W = r.width; S.H = r.height; S.dpr = dpr;
  cv.width = Math.max(1, r.width * dpr); cv.height = Math.max(1, r.height * dpr);
  if (S.firstFit !== S.d?.id && S.W > 0) { S.firstFit = S.d?.id; centre(); }
  draw();
}

// ---------- drawing ----------
let raf = 0;
function draw() { if (!raf) raf = requestAnimationFrame(() => { raf = 0; paint(); }); }
function paint() {
  if (!S.L || !S.W) return;
  const z = S.cam.z;
  g.setTransform(S.dpr, 0, 0, S.dpr, 0, 0);
  g.fillStyle = COLORS.bg; g.fillRect(0, 0, S.W, S.H);
  // bay + grid
  const [bx0, by0] = scr(-HALF, -HALF), [bx1, by1] = scr(HALF, HALF);
  g.fillStyle = 'rgba(90,169,230,0.025)'; g.fillRect(bx0, by0, bx1 - bx0, by1 - by0);
  g.strokeStyle = COLORS.grid; g.lineWidth = 1; g.beginPath();
  for (let i = -HALF; i <= HALF; i++) {
    const [x] = scr(i, 0), [, y] = scr(0, i);
    g.moveTo(Math.round(x) + .5, by0); g.lineTo(Math.round(x) + .5, by1);
    g.moveTo(bx0, Math.round(y) + .5); g.lineTo(bx1, Math.round(y) + .5);
  }
  g.stroke();
  g.strokeStyle = 'rgba(90,169,230,0.45)'; g.strokeRect(bx0, by0, bx1 - bx0, by1 - by0);
  // nose arrow
  g.fillStyle = 'rgba(90,169,230,0.5)'; g.font = '11px system-ui'; g.fillText('nose →', bx1 - 52, by0 - 6);
  // mirror axis
  if (S.mirror) {
    const c = podRowCentre(); const [, y] = scr(0, c);
    g.setLineDash([6, 6]); g.strokeStyle = 'rgba(255,255,255,0.35)'; g.beginPath(); g.moveTo(bx0, y); g.lineTo(bx1, y); g.stroke(); g.setLineDash([]);
  }
  // ship image (cached per zoom level + design)
  const px = Math.max(4, Math.min(64, Math.round(z)));
  const key = px + '|' + S.d.parts.length + '|' + S.L.cells.size + '|' + JSON.stringify(S.d.parts).length;
  if (S.imgKey !== key) { S.img = S.L.cells.size ? shipImage(S.L, S.L.parts, px, COLORS.hullEdge, { problems: true }) : null; S.imgKey = key; }
  if (S.img) {
    const [sx, sy] = scr(S.img.ox, S.img.oy);
    g.drawImage(S.img.canvas, sx - S.img.pad * z / px, sy - S.img.pad * z / px, S.img.canvas.width * z / px, S.img.canvas.height * z / px);
  }
  // gun arcs as faint fans (Taylor 7.2)
  for (const w of S.L.weapons) {
    const col = COLORS.part[S.L.parts[w.i].t] || '#fff';
    const [mx, my] = scr(w.x / B, w.y / B);
    const R = z * 3.2, n = S.L.arcN;
    g.fillStyle = col; g.globalAlpha = 0.13;
    for (let k = 0; k < n; k++) {
      if (!w.arc[k]) continue;
      const a0 = (k - 0.5) / n * Math.PI * 2, a1 = (k + 0.5) / n * Math.PI * 2;
      g.beginPath(); g.moveTo(mx, my); g.arc(mx, my, w.st.turret ? R : R * 2, a0, a1); g.closePath(); g.fill();
    }
    g.globalAlpha = 1;
  }
  // popup selection
  if (S.popup != null && S.d.parts[S.popup]) {
    g.strokeStyle = '#fff'; g.lineWidth = 2;
    for (const [x, y] of partCells(S.d.parts[S.popup])) { const [sx, sy] = scr(x, y); g.strokeRect(sx + 1, sy + 1, z - 2, z - 2); }
  }
  // ghost
  if (S.ghost) {
    const { t, x, y, r } = S.ghost;
    const ok = inBay(t, x, y, r) && partCells({ t, x, y, r }).every(([cx, cy]) => partAt(cx, cy) < 0);
    for (const [cx, cy] of partCells({ t, x, y, r })) { const [sx, sy] = scr(cx, cy); g.fillStyle = ok ? 'rgba(90,169,230,0.25)' : 'rgba(255,90,90,0.3)'; g.fillRect(sx, sy, z, z); }
    const [w, h] = PARTS[t].size;
    const cells = partCells({ t, x, y, r });
    const cx = cells.reduce((a, c) => a + c[0] + .5, 0) / cells.length, cy = cells.reduce((a, c) => a + c[1] + .5, 0) / cells.length;
    const [sx, sy] = scr(cx, cy);
    g.globalAlpha = 0.8; drawPartIcon(g, t, sx, sy, z, r, w, h); g.globalAlpha = 1;
    if (S.mirror) {
      const m = mirrorOf(t, x, y, r);
      for (const [mx2, my2] of partCells({ t, x: m.x, y: m.y, r: m.r })) { const [sx2, sy2] = scr(mx2, my2); g.strokeStyle = 'rgba(90,169,230,0.5)'; g.strokeRect(sx2 + .5, sy2 + .5, z - 1, z - 1); }
    }
  }
  if (!S.d.parts.length) { g.fillStyle = 'rgba(255,255,255,0.5)'; g.font = '14px system-ui'; g.fillText('Pick a part on the right, then tap the grid (or drag it in).', 16, S.H - 20); }
}

// ---------- part pop-up ----------
function closePopup() { const p = el.querySelector('.popup'); if (p) p.remove(); S.popup = null; draw(); }
function openPopup(i) {
  const old = el.querySelector('.popup'); if (old) old.remove();
  closeSheet();
  S.popup = i;
  const p = S.d.parts[i]; const d = PARTS[p.t];
  if (!d) return;
  const box = document.createElement('div'); box.className = 'popup';
  const probs = S.L.partProblems.get(i) || [];
  const isW = !!d.weapon, isL = d.weapon === 'laser', isS = !!d.shieldHp;
  const sl = isL ? SLIDERS.laser : isW && d.weapon !== 'pd' ? SLIDERS.weapon : isS ? SLIDERS.shield : [];
  let stat = '';
  if (isW) { const st = weaponStats(d.weapon, p.tier, p.s); stat = st.kind === 'laser' ? `${st.dps.toFixed(0)} dps · ${st.range.toFixed(0)} m · focus ${st.focus.toFixed(0)} m · ${st.heatPerSec.toFixed(1)} heat/s` : st.kind === 'pd' ? `${st.rate} shots/s · ${st.range} m · shoots missiles` : `${st.dps.toFixed(0)} dps · ${st.range.toFixed(0)} m · ${(st.rate * st.burst).toFixed(1)} shots/s · burst ${st.burst} · ${(st.heatPerShot * st.rate * st.burst).toFixed(1)} heat/s`; }
  box.innerHTML = `<div class="hd"><span>${d.name}</span><button data-a="x" aria-label="Close">✕</button></div>
    <div class="row"><button data-a="rot">Rotate ⟳</button><button data-a="del" class="danger">Delete</button></div>
    <div class="row" style="margin-top:8px"><span class="dim" style="font-size:.82em">Tier</span>${[1, 2, 3, 4, 5].map(t => `<button data-tier="${t}" class="${p.tier === t ? 'on' : ''}" style="padding:3px 8px">${t}</button>`).join('')}</div>
    ${isW ? `<div class="row" style="margin-top:8px"><span class="dim" style="font-size:.82em">Group</span>${[1, 2, 3].map(k => `<button data-grp="${k}" class="${(p.g || 1) === k ? 'on' : ''}" style="padding:3px 10px">${k}</button>`).join('')}</div>` : ''}
    ${sl.map(s => `<div class="sl"><div class="lab"><span>${s.label[0]}</span><span>${s.label[1]}</span></div><input type="range" min="-1" max="1" step="0.1" value="${(p.s && p.s[s.key]) || 0}" data-s="${s.key}"></div>`).join('')}
    ${stat ? `<div class="dim" style="font-size:.8em;margin-top:6px">${stat}</div>` : ''}
    <div class="dim" style="font-size:.78em;margin-top:6px">${S.mode === 'select' ? 'Drag a part to move it.' : 'Tip: switch to Select to drag parts around.'}</div>
    ${probs.map(t => `<div class="prob">⚠ ${t}</div>`).join('')}`;
  wrap.appendChild(box);
  box.querySelector('[data-a=x]').onclick = closePopup;
  box.querySelector('[data-a=del]').onclick = () => removePart(i);
  box.querySelector('[data-a=rot]').onclick = () => {
    snapshot(); const q = S.d.parts[i]; const before = { ...q };
    q.r = (q.r + 1) & 3;
    if (!inBay(q.t, q.x, q.y, q.r)) { Object.assign(q, before); S.undo.pop(); app.toast('No room to turn it here'); return; }
    changed();
  };
  box.querySelectorAll('[data-tier]').forEach(b => b.onclick = () => { snapshot(); S.d.parts[i].tier = +b.dataset.tier; changed(); });
  box.querySelectorAll('[data-grp]').forEach(b => b.onclick = () => { snapshot(); S.d.parts[i].g = +b.dataset.grp; changed(); });
  box.querySelectorAll('input[data-s]').forEach(inp => {
    inp.onpointerdown = () => snapshot();
    inp.oninput = () => { const q = S.d.parts[i]; q.s = q.s || {}; q.s[inp.dataset.s] = +inp.value; relayout(); save(); draw(); };
    inp.onchange = () => openPopup(i);
  });
  // place next to the part, inside the view
  const cells = partCells(p);
  const [sx, sy] = scr(Math.max(...cells.map(c => c[0])) + 1, Math.min(...cells.map(c => c[1])));
  const bw = box.offsetWidth, bh = box.offsetHeight;
  let x = sx + 8, y = sy;
  if (x + bw > S.W - 8) x = scr(Math.min(...cells.map(c => c[0])), 0)[0] - bw - 8;
  x = Math.max(8, Math.min(S.W - bw - 8, x)); y = Math.max(48, Math.min(S.H - bh - 8, y));
  box.style.left = x + 'px'; box.style.top = y + 'px';
  draw();
}

// ---------- sheets: problems + stats ----------
function closeSheet() { const s = el.querySelector('.sheet'); if (s) s.remove(); }
function sheet(kind) {
  const open = el.querySelector('.sheet');
  if (open && open.dataset.k === kind) return closeSheet();
  closeSheet(); closePopup();
  const L = S.L, box = document.createElement('div');
  box.className = 'sheet'; box.dataset.k = kind;
  if (kind === 'probs') {
    box.innerHTML = `<div class="hd row" style="justify-content:space-between"><h2 style="margin:0">Problems</h2><button data-a="x">✕</button></div>
      ${L.problems.length ? `<ul>${L.problems.map(t => `<li>${t}</li>`).join('')}</ul>` : '<p class="dim">No problems found.</p>'}
      <p class="dim" style="font-size:.85em">Problems never stop you flying: the ship just works worse. Parts with a problem are tinted red on the grid.</p>`;
  } else {
    const acc = L.thrustFwd / L.mass;
    const rows = [
      ['Blocks', L.cells.size + L.fill.length + (L.fill.length ? ` (${L.fill.length} auto hull)` : '')],
      ['Mass', (L.mass / 1000).toFixed(0) + ' t'],
      ['Forward thrust', (L.thrustFwd / 1000).toFixed(0) + ' kN'],
      ['Acceleration', acc.toFixed(1) + ' m/s²'],
      ['Turn (gyros)', Math.sqrt(L.gyroTorque / L.inertia).toFixed(2)],
      ['Power made', L.power.total.toFixed(0) + ' /s'],
      ['Power used (all on)', L.power.demand.toFixed(0) + ' /s'],
      ['Battery', L.power.store.toFixed(0)],
      ['Heat in a fight', L.heatGenCombat.toFixed(1) + ' /s'],
      ['Cooling', L.cooling.toFixed(1) + ' /s'],
      ['Shield', L.shieldHp ? `${L.shieldHp.toFixed(0)} HP, +${L.shieldRegen.toFixed(0)}/s, ${L.shieldDist.toFixed(1)} blocks out` : 'none'],
      ['Damage per second', L.dps.toFixed(0)],
      ['Fuel', L.fuelCap.toFixed(0)],
      ['Ammo', L.ammoCap.toFixed(0)],
      ['Weapons', L.weapons.length],
    ];
    box.innerHTML = `<div class="hd row" style="justify-content:space-between"><h2 style="margin:0">Stats</h2><button data-a="x">✕</button></div>
      <table>${rows.map(r => `<tr><td>${r[0]}</td><td>${r[1]}</td></tr>`).join('')}</table>`;
  }
  wrap.appendChild(box);
  box.querySelector('[data-a=x]').onclick = closeSheet;
}

// exposed for tests
export const _state = S;
