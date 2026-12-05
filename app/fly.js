// Test area (Taylor 4.4): fly a hangar ship in a walled arena, spawn enemies or a target dummy.
// Phone: invisible left stick, FIRE, group chips, Lock, Warp, Mode. PC: keys + mouse aim.
import { store } from './store.js';
import { World } from '../engine/sim.js';
import { STOCK } from '../engine/stock.js';
import { WorldView } from './render.js';

const ARENA = 4000;                     // half size in metres
const MODES = {
  Combat: { shields: true, weapons: true, radiators: true, utility: true },
  Cruise: { shields: true, weapons: false, radiators: true, utility: true },
  Charge: { shields: false, weapons: false, radiators: true, utility: true },
  Silent: { shields: false, weapons: false, radiators: false, utility: false },
};
const MODE_NAMES = Object.keys(MODES);

let el, app, cv, view, world, me, designId, raf = 0, acc = 0, last = 0, running = false;
let mode = 'Combat', menuOpen = false, keys = new Set(), mouse = null, fireBtn = false;
let stick = null;                       // { id, x0, y0, x, y }
const touches = new Map();              // other touches on the canvas (pinch / tap)
let pinch = null, lastHurt = 0, disabledShown = false;

export function mount(e, a) { el = e; app = a; }

export function show(id) {
  designId = id || store.currentId() || store.hangar()[0].id;
  el.innerHTML = `<canvas class="full"></canvas>
  <div class="hud">
    <div class="status">
      ${['hull', 'power', 'heat', 'shield', 'warp'].map(k => `<div class="bar" data-b="${k}">${k[0].toUpperCase() + k.slice(1)}<b><i></i></b></div>`).join('')}
      <div class="bar" data-b="info" style="width:auto;white-space:nowrap"></div>
    </div>
    <div class="tgtinfo" style="display:none"></div>
    <div class="topr"><button data-a="mode">Combat</button><button data-a="menu">☰</button></div>
    <div class="rbtns">
      <div class="grp">${[1, 2, 3].map(g => `<button data-g="${g}">${g} Auto</button>`).join('')}</div>
      <div class="grp"><button data-a="lock">Lock</button><button data-a="warp">Warp</button></div>
      <button class="fire" data-a="fire">FIRE</button>
    </div>
    <div class="stick"><i></i></div>
    <div class="menu" style="display:none"></div>
  </div>`;
  cv = el.querySelector('canvas');
  view = new WorldView(cv);
  reset();
  wire();
  running = true; last = performance.now(); acc = 0;
  cancelAnimationFrame(raf); raf = requestAnimationFrame(frame);
}

export function hide() {
  running = false; cancelAnimationFrame(raf);
  window.removeEventListener('keydown', onKey); window.removeEventListener('keyup', onKey);
  keys.clear();
}

function reset() {
  world = new World({ seed: 7, bounds: { x0: -ARENA, y0: -ARENA, x1: ARENA, y1: ARENA }, projectileCap: app.settings.cap });
  const d = store.byId(designId) || store.hangar()[0];
  designId = d.id;
  me = world.add(d, { side: 0, x: -800, y: 0 });
  view.playerId = me.id;
  view.cam = { x: me.x, y: me.y, z: 0.6 };
  mode = 'Combat'; applyMode();
  disabledShown = false;
  spawn(STOCK.dummy(), true);
  updateGroups();
}

function spawn(design, inert) {
  const ang = me.a, d = 550;
  const s = world.add(design, { side: 1, x: me.x + Math.cos(ang) * d, y: me.y + Math.sin(ang) * d, a: ang + Math.PI, ai: inert ? 'inert' : 'brawler' });
  s.x = Math.max(-ARENA + 200, Math.min(ARENA - 200, s.x)); s.y = Math.max(-ARENA + 200, Math.min(ARENA - 200, s.y));
  return s;
}

function applyMode() {
  Object.assign(me.powerOn, MODES[mode]);
  const b = el.querySelector('[data-a="mode"]'); if (b) b.textContent = mode;
}

function updateGroups() {
  const has = new Set(me.L.weapons.filter(w => w.st.kind !== 'pd').map(w => w.g));
  el.querySelectorAll('[data-g]').forEach(b => {
    const g = +b.dataset.g;
    b.style.display = has.has(g) ? '' : 'none';
    b.textContent = g + (me.groupAuto[g] ? ' Auto' : ' Hold');
    b.classList.toggle('on', !me.groupAuto[g]);
  });
  const fire = el.querySelector('.fire');
  fire.style.visibility = [1, 2, 3].some(g => has.has(g) && !me.groupAuto[g]) ? 'visible' : 'hidden';
}

function wire() {
  el.querySelectorAll('[data-g]').forEach(b => b.onclick = () => { const g = +b.dataset.g; me.groupAuto[g] = !me.groupAuto[g]; updateGroups(); });
  el.querySelector('[data-a="mode"]').onclick = () => { mode = MODE_NAMES[(MODE_NAMES.indexOf(mode) + 1) % MODE_NAMES.length]; applyMode(); app.toast(mode + ' mode'); };
  el.querySelector('[data-a="lock"]').onclick = () => toggleLock();
  el.querySelector('[data-a="warp"]').onclick = () => toggleWarp();
  el.querySelector('[data-a="menu"]').onclick = () => { menuOpen = !menuOpen; drawMenu(); };
  const fire = el.querySelector('.fire');
  fire.onpointerdown = e => { e.preventDefault(); fireBtn = true; fire.classList.add('down'); fire.setPointerCapture(e.pointerId); };
  fire.onpointerup = fire.onpointercancel = () => { fireBtn = false; fire.classList.remove('down'); };

  cv.onpointerdown = onDown; cv.onpointermove = onMove;
  cv.onpointerup = cv.onpointercancel = onUp;
  cv.onwheel = e => { e.preventDefault(); zoom(Math.exp(-e.deltaY * 0.0015)); };
  window.addEventListener('keydown', onKey); window.addEventListener('keyup', onKey);
}

function drawMenu() {
  const m = el.querySelector('.menu');
  m.style.display = menuOpen ? 'flex' : 'none';
  if (!menuOpen) return;
  const h = store.hangar();
  m.innerHTML = `<b>Test area</b>
    <button data-m="dummy">Spawn target dummy</button>
    <div class="dim" style="font-size:.85em;margin-top:4px">Spawn enemy</div>
    ${h.map(d => `<button data-m="enemy" data-id="${d.id}">${esc(d.name)}</button>`).join('')}
    <button data-m="clear">Clear enemies</button>
    <button data-m="reset">Reset</button>
    <div class="dim" style="font-size:.85em;margin-top:4px">Fly a different ship</div>
    ${h.map(d => `<button data-m="ship" data-id="${d.id}" class="${d.id === designId ? 'on' : ''}">${esc(d.name)}</button>`).join('')}
    <button data-m="build" class="primary">Back to builder</button>`;
  m.querySelectorAll('button').forEach(b => b.onclick = () => {
    const k = b.dataset.m, d = b.dataset.id && store.byId(b.dataset.id);
    if (k === 'dummy') spawn(STOCK.dummy(), true);
    else if (k === 'enemy' && d) spawn(d, false);
    else if (k === 'clear') { world.ships = world.ships.filter(s => s === me || s.side === 0 && !s.wreck); world.proj.length = 0; me.lock = null; }
    else if (k === 'reset') reset();
    else if (k === 'ship' && d) { designId = d.id; store.setCurrent(d.id); reset(); }
    else if (k === 'build') { app.go('builder', designId); return; }
    menuOpen = false; drawMenu();
  });
}

function toggleLock(target) {
  if (target === undefined) {
    if (me.lock != null) { me.lock = null; return; }
    target = me.autoTarget || nearestEnemy(me.x, me.y, Infinity);
  }
  me.lock = target ? target.id : null;
  if (target) app.toast('Locked ' + target.name, 1000);
}
function toggleWarp() {
  if (!me.L.warpRate) { app.toast('No warp drive on this ship'); return; }
  me.warp.on = !me.warp.on;
  app.toast(me.warp.on ? 'Warp charging' : 'Warp off', 1000);
}
function nearestEnemy(x, y, maxD) {
  let best = null, bd = maxD * maxD;
  for (const s of world.ships) {
    if (s.side === me.side || s.wreck) continue;
    const d = (s.x - x) ** 2 + (s.y - y) ** 2;
    if (d < bd) { bd = d; best = s; }
  }
  return best;
}
function zoom(f) { view.cam.z = Math.max(0.05, Math.min(3, view.cam.z * f)); }

// ---------- input ----------
function local(e) { const r = cv.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; }
function onDown(e) {
  if (menuOpen) { menuOpen = false; drawMenu(); }
  const [x, y] = local(e);
  cv.setPointerCapture(e.pointerId);
  if (e.pointerType === 'mouse') { mouse = { x, y, down: e.button }; if (e.button === 0) tapAt(x, y); return; }
  if (!stick && x < view.W * 0.5 && touches.size === 0) {
    stick = { id: e.pointerId, x0: x, y0: y, x, y };
    const st = el.querySelector('.stick'); st.style.display = 'block'; st.style.left = x + 'px'; st.style.top = y + 'px';
    st.firstElementChild.style.transform = '';
    return;
  }
  touches.set(e.pointerId, { x, y, sx: x, sy: y, t: performance.now() });
  if (touches.size === 2) { const [a, b] = [...touches.values()]; pinch = { d: Math.hypot(a.x - b.x, a.y - b.y), z: view.cam.z }; }
}
function onMove(e) {
  const [x, y] = local(e);
  if (e.pointerType === 'mouse') { mouse = { ...(mouse || {}), x, y }; return; }
  if (stick && e.pointerId === stick.id) {
    let dx = x - stick.x0, dy = y - stick.y0; const m = Math.hypot(dx, dy), R = 50;
    if (m > R) { dx *= R / m; dy *= R / m; }
    stick.x = stick.x0 + dx; stick.y = stick.y0 + dy;
    el.querySelector('.stick i').style.transform = `translate(${dx}px,${dy}px)`;
    return;
  }
  const t = touches.get(e.pointerId); if (!t) return;
  t.x = x; t.y = y;
  if (touches.size === 2 && pinch) { const [a, b] = [...touches.values()]; view.cam.z = Math.max(0.05, Math.min(3, pinch.z * Math.hypot(a.x - b.x, a.y - b.y) / (pinch.d || 1))); }
}
function onUp(e) {
  if (e.pointerType === 'mouse') { if (mouse) mouse.down = undefined; return; }
  if (stick && e.pointerId === stick.id) { stick = null; el.querySelector('.stick').style.display = 'none'; return; }
  const t = touches.get(e.pointerId);
  touches.delete(e.pointerId);
  if (touches.size < 2) pinch = null;
  if (t && performance.now() - t.t < 300 && Math.hypot(t.x - t.sx, t.y - t.sy) < 12) tapAt(t.x, t.y);
}
function tapAt(x, y) {
  const [wx, wy] = view.toWorld(x, y);
  const hit = nearestEnemy(wx, wy, 60 / view.cam.z + 40);
  if (hit) toggleLock(hit);
}
function onKey(e) {
  if (e.target && /INPUT|TEXTAREA/.test(e.target.tagName)) return;
  const k = e.key.toLowerCase();
  if (e.type === 'keydown') {
    if (!keys.has(k)) {
      if (k === 't') { const t = mouse && nearestEnemy(...view.toWorld(mouse.x, mouse.y), 300 / view.cam.z); toggleLock(t || null); }
      if (k === 'r') toggleWarp();
      if (k === 'm') el.querySelector('[data-a="mode"]').click();
    }
    keys.add(k);
    if ([' ', 'arrowup', 'arrowdown'].includes(k)) e.preventDefault();
  } else keys.delete(k);
}

function readControls() {
  const c = me.ctrl;
  c.mx = 0; c.my = 0; c.turn = 0; c.face = null; c.boost = keys.has('shift'); c.assist = true;
  // keyboard
  if (keys.has('w') || keys.has('arrowup')) c.mx += 1;
  if (keys.has('s') || keys.has('arrowdown')) c.mx -= 1;
  if (keys.has('q')) c.my -= 1;
  if (keys.has('e')) c.my += 1;
  if (keys.has('a') || keys.has('arrowleft')) c.turn -= 1;
  if (keys.has('d') || keys.has('arrowright')) c.turn += 1;
  // phone stick
  if (stick) {
    const dx = (stick.x - stick.x0) / 50, dy = (stick.y - stick.y0) / 50, m = Math.hypot(dx, dy);
    if (app.settings.stick === 'tank') { c.mx = -dy; c.turn = dx; }
    else if (m > 0.15) {
      // point where to go: face that way, push toward it (local frame)
      const ang = Math.atan2(dy, dx);
      c.face = ang;
      const ca = Math.cos(me.a), sa = Math.sin(me.a);
      c.mx = (dx * ca + dy * sa); c.my = (-dx * sa + dy * ca);
    }
  }
  // fire + aim
  const held = fireBtn || keys.has(' ') || (mouse && mouse.down === 0);
  for (const g of [1, 2, 3]) c.fire[g] = held || keys.has(String(g));
  c.aim = mouse ? view.toWorld(mouse.x, mouse.y) : null;
  if (!mouse && me.autoTarget) c.aim = [me.autoTarget.x, me.autoTarget.y];
}

// ---------- loop ----------
function frame(now) {
  if (!running) return;
  raf = requestAnimationFrame(frame);
  if (view.W !== cv.clientWidth || view.H !== cv.clientHeight || view.dpr !== app.settings.dpr) view.resize(Math.min(app.settings.dpr, 3));
  acc += Math.min(0.25, (now - last) / 1000); last = now;
  let n = 0;
  while (acc >= world.dt && n < 5) {
    if (world.ships.includes(me)) readControls();
    world.step(); acc -= world.dt; n++;
  }
  if (n === 5) acc = 0;
  if (!world.ships.includes(me)) { app.toast('Your ship is gone. Reset.'); reset(); return; }
  if (me.dirty === false && me.ver !== me._seenVer) { me._seenVer = me.ver; updateGroups(); }
  // camera follows the player, a little ahead of motion
  const c = view.cam, k = 0.12;
  c.x += (me.x + me.vx * 0.4 - c.x) * k; c.y += (me.y + me.vy * 0.4 - c.y) * k;
  view.lockId = me.lock;
  view.showShields = app.settings.effects !== false;
  view.draw(world);
  hud();
}

function setBar(k, f, warn) {
  const b = el.querySelector(`[data-b="${k}"]`); if (!b) return;
  b.querySelector('i').style.width = Math.round(Math.max(0, Math.min(1, f)) * 100) + '%';
  b.classList.toggle('warn', !!warn);
}
let hudT = 0;
function hud() {
  const now = performance.now(); if (now - hudT < 100) return; hudT = now;
  let hp = 0, hm = 0;
  for (let i = 0; i < me.hp.length; i++) if (me.alive[i]) { hp += me.hp[i]; } for (const v of me.hpMax) hm += v;
  setBar('hull', hp / (hm || 1), hp / hm < 0.35);
  setBar('power', me.L.power.store ? me.energy / me.L.power.store : me.powerFrac.weapons, me.powerFrac.weapons < 0.5);
  setBar('heat', me.heat / (me.L.heatCap || 1), me.heat > me.L.heatCap);
  setBar('shield', me.L.shieldHp ? me.shield / me.L.shieldHp : 0, me.shieldBroken);
  setBar('warp', me.warp.charge / 100, false);
  el.querySelector('[data-b="warp"]').style.display = me.L.warpRate ? '' : 'none';
  el.querySelector('[data-b="shield"]').style.display = me.L.shieldHp ? '' : 'none';
  const sp = Math.hypot(me.vx, me.vy);
  el.querySelector('[data-b="info"]').textContent = `${sp.toFixed(0)} m/s · fuel ${me.fuel.toFixed(0)} · ammo ${Math.floor(me.ammo)}`;
  const t = me.lock != null ? world.byId(me.lock) : null;
  const ti = el.querySelector('.tgtinfo');
  if (t) {
    let th = 0, tm = 0; for (let i = 0; i < t.hp.length; i++) { if (t.alive[i]) th += t.hp[i]; tm += t.hpMax[i]; }
    ti.style.display = ''; ti.textContent = `${t.name} · ${Math.hypot(t.x - me.x, t.y - me.y).toFixed(0)} m · hull ${Math.round(th / tm * 100)}%` + (t.L.shieldHp ? ` · shield ${Math.round(t.shield / t.L.shieldHp * 100)}%` : '') + (t.disabled ? ' · DISABLED' : '');
  } else ti.style.display = 'none';
  if (me.stats.dmgIn > lastHurt + 5) { app.buzz(25); }
  lastHurt = me.stats.dmgIn;
  if (me.disabled && !disabledShown) { disabledShown = true; app.toast('Disabled: no guns and no thrust. Menu ▸ Reset', 3000); }
}

const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
export const _state = () => ({ world, me });
