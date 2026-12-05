// Stress test (bake-off scenario, shared with the Godot build): N station bricks, half per side, seed 42.
// Runs 3 minutes or until one side is out. Readout: FPS now/avg/1% low, sim ms, draw ms, counts.
import { stressWorld } from '../engine/sim.js';
import { STOCK } from '../engine/stock.js';
import { WorldView } from './render.js';
import { copyText } from './hangar.js';

const RUN_SECONDS = 180;
let el, app, cv, view, world, raf = 0, running = false, n = 50;
let last = 0, acc = 0, t0 = 0, frames = [], simMs = [], drawMs = [], fpsWin = [], worstSim = 0;
let done = false, manualCam = false, drag = null, pinch = null;
const pts = new Map();

export function mount(e, a) { el = e; app = a; }

export function show() {
  el.innerHTML = `<canvas class="full"></canvas>
    <div class="perf">Stress test. Pick a size and press Start.</div>
    <div class="presets">${[10, 25, 50].map(k => `<button data-n="${k}" class="${k === n ? 'on' : ''}">${k} ships</button>`).join('')}
      <button data-a="start" class="primary">Start</button><button data-a="stop">Stop</button><button data-a="fit">Fit</button></div>`;
  cv = el.querySelector('canvas');
  view = new WorldView(cv);
  view.cam = { x: 0, y: 0, z: 0.15 };
  el.querySelectorAll('[data-n]').forEach(b => b.onclick = () => { n = +b.dataset.n; el.querySelectorAll('[data-n]').forEach(x => x.classList.toggle('on', x === b)); });
  el.querySelector('[data-a="start"]').onclick = start;
  el.querySelector('[data-a="stop"]').onclick = () => { if (world && !done) finish('stopped'); };
  el.querySelector('[data-a="fit"]').onclick = () => { manualCam = false; };
  cv.onwheel = e => { e.preventDefault(); manualCam = true; view.cam.z = Math.max(0.02, Math.min(3, view.cam.z * Math.exp(-e.deltaY * 0.0015))); };
  cv.onpointerdown = e => {
    cv.setPointerCapture(e.pointerId);
    pts.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (pts.size === 1) drag = { x: e.clientX, y: e.clientY };
    if (pts.size === 2) { const [a, b] = [...pts.values()]; pinch = { d: Math.hypot(a.x - b.x, a.y - b.y), z: view.cam.z }; drag = null; }
  };
  cv.onpointermove = e => {
    const p = pts.get(e.pointerId); if (!p) return;
    p.x = e.clientX; p.y = e.clientY;
    if (pinch && pts.size === 2) { const [a, b] = [...pts.values()]; manualCam = true; view.cam.z = Math.max(0.02, Math.min(3, pinch.z * Math.hypot(a.x - b.x, a.y - b.y) / (pinch.d || 1))); }
    else if (drag) {
      const dx = e.clientX - drag.x, dy = e.clientY - drag.y;
      if (Math.abs(dx) + Math.abs(dy) > 2) manualCam = true;
      view.cam.x -= dx / view.cam.z; view.cam.y -= dy / view.cam.z; drag = { x: e.clientX, y: e.clientY };
    }
  };
  cv.onpointerup = cv.onpointercancel = e => { pts.delete(e.pointerId); if (pts.size < 2) pinch = null; if (!pts.size) drag = null; };
  running = true; last = performance.now();
  cancelAnimationFrame(raf); raf = requestAnimationFrame(frame);
}

export function hide() { running = false; cancelAnimationFrame(raf); world = null; }

function start() {
  const r = el.querySelector('.result'); if (r) r.remove();
  world = stressWorld(STOCK.stationBrick, n, 42);
  world.projectileCap = app.settings.cap || 3000; done = false;
  frames = []; simMs = []; drawMs = []; fpsWin = []; worstSim = 0; acc = 0;
  t0 = performance.now(); last = t0; manualCam = false;
}

function fit() {
  let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
  for (const s of world.ships) { if (s.wreck) continue; x0 = Math.min(x0, s.x); x1 = Math.max(x1, s.x); y0 = Math.min(y0, s.y); y1 = Math.max(y1, s.y); }
  if (x0 === Infinity) return;
  const c = view.cam, tz = Math.min(view.W / (x1 - x0 + 800), view.H / (y1 - y0 + 800), 1);
  c.x += ((x0 + x1) / 2 - c.x) * 0.1; c.y += ((y0 + y1) / 2 - c.y) * 0.1; c.z += (tz - c.z) * 0.1;
}

function frame(now) {
  if (!running) return;
  raf = requestAnimationFrame(frame);
  const dpr = Math.min(app.settings.dpr || 2, 3);
  if (view.W !== cv.clientWidth || view.H !== cv.clientHeight || view.dpr !== dpr) view.resize(dpr);
  const dt = now - last; last = now;
  if (!world) { view.draw({ ships: [], proj: [], beams: [], events: [], bounds: null }); return; }
  if (done) { if (!manualCam) fit(); view.draw(world); return; }
  acc += Math.min(0.25, dt / 1000);
  let sim = 0, steps = 0;
  while (acc >= world.dt && steps < 4) { world.step(); sim += world.perf.simMs; worstSim = Math.max(worstSim, world.perf.simMs); acc -= world.dt; steps++; }
  if (steps === 4) acc = 0;              // falling behind: drop time rather than spiral
  if (!manualCam) fit();
  const d0 = performance.now();
  view.showShields = app.settings.effects !== false;
  view.draw(world);
  const dm = performance.now() - d0;
  if (now - t0 > 1000) {                 // skip the first second (warm-up)
    frames.push(dt); drawMs.push(dm); if (steps) simMs.push(sim / steps);
  }
  fpsWin.push(dt); if (fpsWin.length > 30) fpsWin.shift();
  readout(now, dm);
  const el2 = (now - t0) / 1000, sum = world.summary();
  const out = Object.values(sum).length < 2 || Object.values(sum).some(s => s.alive === 0);
  if (el2 >= RUN_SECONDS) finish('3 minutes done');
  else if (out && el2 > 5) finish('one side is out');
}

const avg = a => a.length ? a.reduce((x, y) => x + y, 0) / a.length : 0;
function lowFps(a) {                    // 1% low: fps of the slowest 1% of frames
  if (!a.length) return 0;
  const s = [...a].sort((x, y) => y - x), k = Math.max(1, Math.floor(a.length / 100));
  return 1000 / avg(s.slice(0, k));
}
function stats() {
  return {
    now: 1000 / (avg(fpsWin) || 16), avg: 1000 / (avg(frames) || 16), low: lowFps(frames),
    sim: avg(simMs), draw: avg(drawMs), worstSim,
  };
}
let rT = 0;
function readout(now, dm) {
  if (now - rT < 250) return; rT = now;
  const s = stats(), w = world;
  const sides = w.summary();
  const wrecks = w.ships.filter(x => x.wreck).length;
  el.querySelector('.perf').textContent =
`FPS ${s.now.toFixed(0)}  avg ${s.avg.toFixed(0)}  1% low ${s.low.toFixed(0)}
sim ${s.sim.toFixed(2)} ms  draw ${dm.toFixed(1)} ms
ships ${w.ships.length - wrecks} (+${wrecks} wrecks)  blocks ${w.blockCount()}
shots ${w.proj.length} / cap ${w.projectileCap}${w.dropped ? '  dropped ' + w.dropped : ''}
blue ${sides[0] ? sides[0].alive : 0}  red ${sides[1] ? sides[1].alive : 0}  time ${((now - t0) / 1000).toFixed(0)} s`;
}

function finish(why) {
  const w = world; if (!w || done) return;
  const s = stats(), sides = w.summary();
  const secs = ((performance.now() - t0) / 1000).toFixed(0);
  const text =
`Salvage Space stress test (${why})
Ships: ${n} station bricks (20x15, 300 blocks), seed 42
Ran: ${secs} s
FPS average: ${s.avg.toFixed(1)}
FPS 1% low: ${s.low.toFixed(1)}
Sim per tick: ${s.sim.toFixed(2)} ms (worst ${s.worstSim.toFixed(1)} ms)
Draw per frame: ${s.draw.toFixed(2)} ms
End: blue ${sides[0] ? sides[0].alive : 0} working, red ${sides[1] ? sides[1].alive : 0} working, ${w.ships.filter(x => x.wreck).length} wrecks, ${w.blockCount()} blocks
Shots cap: ${w.projectileCap}, dropped ${w.dropped}
Render sharpness: ${app.settings.dpr}x, effects ${app.settings.effects !== false ? 'on' : 'off'}
Screen: ${screen.width}x${screen.height} @${(window.devicePixelRatio || 1).toFixed(2)}, view ${Math.round(view.W)}x${Math.round(view.H)}
Device: ${navigator.userAgent}`;
  done = true;
  const box = document.createElement('div');
  box.className = 'result';
  box.innerHTML = `<h2>Result</h2><pre></pre><div class="row"><button class="primary" data-a="copy">Copy results</button><button data-a="again">Run again</button><button data-a="close">Close</button></div>`;
  box.querySelector('pre').textContent = text;
  box.querySelector('[data-a="copy"]').onclick = () => copyText(text).then(ok => app.toast(ok ? 'Results copied' : 'Copy failed: select the text instead'));
  box.querySelector('[data-a="again"]').onclick = () => { box.remove(); start(); };
  box.querySelector('[data-a="close"]').onclick = () => box.remove();
  el.appendChild(box);
}

export const _state = () => ({ world, stats: stats() });
export const _finish = finish;
