// Drawing only. Reads the sim; never changes rules. Clean vector style (Taylor 11.1: B).
import { TUNING, PARTS } from '../engine/data.js';
import { partCells } from '../engine/ship.js';

const B = TUNING.block;
export const COLORS = {
  bg: '#05070a', hull: '#16202b', hullEdge: '#5aa9e6', enemyEdge: '#e57373', wreckEdge: '#4a5563',
  grid: 'rgba(90,169,230,0.10)', shield: 'rgba(179,136,255,', accent: '#5aa9e6',
  part: {
    pod: '#4fc3f7', podL: '#4fc3f7', reactor: '#81c784', generator: '#a5d6a7', solar: '#fff176', battery: '#66bb6a',
    radP: '#e57373', radA: '#ff8a80', thruster: '#ffd54f', drive: '#ffca28', gyro: '#90caf9', fuel: '#ffb74d',
    ammo: '#bcaaa4', shield: '#b388ff', shieldL: '#b388ff', warp: '#4dd0e1', antiwarp: '#f06292',
    gunL: '#ff8a3d', gunH: '#ff7043', gunF: '#ff5722', rail: '#ffab40', laser: '#ea80fc', missile: '#ff5252', pd: '#ffcc80',
    armorL: '#78909c', armorH: '#90a4ae', hull: null,
  },
};

// Draw one part's icon centred at (cx, cy), size px per block, facing r (0..3).
export function drawPartIcon(g, t, cx, cy, px, r = 0, w = 1, h = 1) {
  const c = COLORS.part[t];
  if (!c) return;
  g.save();
  g.translate(cx, cy); g.rotate(r * Math.PI / 2);
  const s = px * 0.42, S = px * Math.min(w, h);
  g.fillStyle = c; g.strokeStyle = c; g.lineWidth = Math.max(1, px * 0.1);
  g.beginPath();
  switch (t) {
    case 'pod': case 'podL': g.arc(0, 0, S * 0.36, 0, 7); g.fill(); break;
    case 'reactor': g.arc(0, 0, s, 0, 7); g.stroke(); g.beginPath(); g.arc(0, 0, s * 0.45, 0, 7); g.fill(); break;
    case 'generator': g.arc(0, 0, s, 0, 7); g.stroke(); g.beginPath(); g.moveTo(-s * .5, 0); g.lineTo(s * .5, 0); g.moveTo(0, -s * .5); g.lineTo(0, s * .5); g.stroke(); break;
    case 'solar': g.strokeRect(-s, -s, 2 * s, 2 * s); g.beginPath(); g.moveTo(-s, 0); g.lineTo(s, 0); g.moveTo(0, -s); g.lineTo(0, s); g.stroke(); break;
    case 'battery': g.fillRect(-s * .8, -s * .55, s * 1.6, s * 1.1); g.fillStyle = COLORS.hull; g.fillRect(-s * .5, -s * .3, s * .5, s * .6); break;
    case 'radP': case 'radA': for (let i = -1; i <= 1; i++) { g.moveTo(i * s * .6, -s); g.lineTo(i * s * .6, s); } g.stroke(); if (t === 'radA') { g.beginPath(); g.arc(0, 0, s * .25, 0, 7); g.fill(); } break;
    case 'thruster': g.moveTo(s, -s * .7); g.lineTo(-s, -s * .35); g.lineTo(-s, s * .35); g.lineTo(s, s * .7); g.closePath(); g.fill(); break;
    case 'drive': g.moveTo(s, -s); g.lineTo(-s, -s * .5); g.lineTo(-s, s * .5); g.lineTo(s, s); g.closePath(); g.fill(); g.fillStyle = COLORS.hull; g.fillRect(-s * .2, -s * .2, s * .6, s * .4); break;
    case 'gyro': g.arc(0, 0, s, 0, 7); g.moveTo(-s, 0); g.lineTo(s, 0); g.stroke(); break;
    case 'fuel': g.arc(0, 0, s * .8, 0, 7); g.fill(); g.fillStyle = COLORS.hull; g.fillRect(-s * .15, -s * .6, s * .3, s * 1.2); break;
    case 'ammo': for (let i = -1; i <= 1; i++) g.fillRect(i * s * .6 - s * .18, -s * .7, s * .36, s * 1.4); break;
    case 'shield': case 'shieldL': g.moveTo(0, -S * .38); g.lineTo(S * .34, 0); g.lineTo(0, S * .38); g.lineTo(-S * .34, 0); g.closePath(); g.stroke(); break;
    case 'warp': g.moveTo(-s, -s); g.lineTo(0, 0); g.lineTo(-s, s); g.moveTo(0, -s); g.lineTo(s, 0); g.lineTo(0, s); g.stroke(); break;
    case 'antiwarp': g.arc(0, 0, s, 0, 7); g.moveTo(-s * .7, -s * .7); g.lineTo(s * .7, s * .7); g.stroke(); break;
    case 'gunL': g.arc(0, 0, s * .55, 0, 7); g.fill(); g.fillRect(0, -s * .15, s * 1.1, s * .3); break;
    case 'gunH': g.arc(0, 0, s * .7, 0, 7); g.fill(); g.fillRect(0, -s * .25, s * 1.15, s * .5); break;
    case 'gunF': g.fillRect(-s * .7, -s * .6, s * 1.1, s * 1.2); g.fillRect(0, -s * .22, s * 1.2, s * .44); break;
    case 'rail': { const L = px * 1.5; g.fillRect(-L, -s * .35, 2 * L, s * .7); g.fillStyle = COLORS.hull; g.fillRect(-L * .8, -s * .1, L * 1.8, s * .2); break; }
    case 'laser': g.arc(0, 0, s * .55, 0, 7); g.stroke(); g.beginPath(); g.arc(0, 0, s * .2, 0, 7); g.fill(); g.fillRect(s * .3, -s * .1, s * .8, s * .2); break;
    case 'missile': g.moveTo(s, 0); g.lineTo(-s * .6, -s * .6); g.lineTo(-s * .6, s * .6); g.closePath(); g.fill(); break;
    case 'pd': g.arc(0, 0, s * .4, 0, 7); g.fill(); for (let i = 0; i < 4; i++) { g.moveTo(0, 0); g.lineTo(Math.cos(i * 1.57) * s, Math.sin(i * 1.57) * s); } g.stroke(); break;
    case 'armorL': g.strokeRect(-s, -s, 2 * s, 2 * s); break;
    case 'armorH': g.fillRect(-s, -s, 2 * s, 2 * s); g.fillStyle = COLORS.hull; g.fillRect(-s * .45, -s * .45, s * .9, s * .9); break;
  }
  g.restore();
}

// Render a layout (from analyze) into an offscreen canvas. Returns { canvas, ox, oy, px } where
// (ox, oy) is the grid position of the canvas's top-left corner.
export function shipImage(L, parts, px, edge = COLORS.hullEdge, opts = {}) {
  const { minX, minY, maxX, maxY } = L.bounds;
  const pad = 2;
  const W = Math.max(1, (maxX - minX + 1) * px + pad * 2), H = Math.max(1, (maxY - minY + 1) * px + pad * 2);
  const cv = typeof OffscreenCanvas !== 'undefined' ? new OffscreenCanvas(W, H) : Object.assign(document.createElement('canvas'), { width: W, height: H });
  const g = cv.getContext('2d');
  const X = x => (x - minX) * px + pad, Y = y => (y - minY) * px + pad;
  const solid = (x, y) => L.cells.has(x + ',' + y) || (L.fillSet && L.fillSet.has(x + ',' + y));
  g.fillStyle = COLORS.hull;
  const all = [...L.cells.keys()].map(k => k.split(',').map(Number)).concat(L.fill || []);
  for (const [x, y] of all) g.fillRect(X(x), Y(y), px, px);
  // faint seams
  if (px >= 6) {
    g.strokeStyle = 'rgba(90,169,230,0.12)'; g.lineWidth = 1;
    for (const [x, y] of all) g.strokeRect(X(x) + .5, Y(y) + .5, px - 1, px - 1);
  }
  // outline: only outside edges, so the ship reads as one hull
  g.strokeStyle = edge; g.lineWidth = Math.max(1, px * 0.14); g.lineCap = 'round';
  g.beginPath();
  for (const [x, y] of all) {
    if (!solid(x, y - 1)) { g.moveTo(X(x), Y(y)); g.lineTo(X(x + 1), Y(y)); }
    if (!solid(x, y + 1)) { g.moveTo(X(x), Y(y + 1)); g.lineTo(X(x + 1), Y(y + 1)); }
    if (!solid(x - 1, y)) { g.moveTo(X(x), Y(y)); g.lineTo(X(x), Y(y + 1)); }
    if (!solid(x + 1, y)) { g.moveTo(X(x + 1), Y(y)); g.lineTo(X(x + 1), Y(y + 1)); }
  }
  g.stroke();
  // parts
  if (px >= 3) {
    L.info.forEach((inf, i) => {
      if (!inf) return;
      const p = parts[i];
      if (p.t === 'hull') return;
      const [w, h] = PARTS[p.t].size;
      drawPartIcon(g, p.t, X(inf.gx), Y(inf.gy), px, p.r, w, h);
      if (opts.problems && L.partProblems.has(i)) {
        g.fillStyle = 'rgba(255,60,60,0.35)';
        for (const [x, y] of inf.cells) g.fillRect(X(x), Y(y), px, px);
      }
    });
  }
  return { canvas: cv, ox: minX, oy: minY, px, pad };
}

// Shield outline from the sim's mask (dashed purple line), cached per ship version.
export function shieldImage(mask, px) {
  if (!mask) return null;
  const { W, H, ox, oy } = mask;
  const cv = typeof OffscreenCanvas !== 'undefined' ? new OffscreenCanvas(W * px + 4, H * px + 4) : Object.assign(document.createElement('canvas'), { width: W * px + 4, height: H * px + 4 });
  const g = cv.getContext('2d');
  const m = (x, y) => x >= 0 && y >= 0 && x < W && y < H && mask.mask[y * W + x];
  g.strokeStyle = '#b388ff'; g.lineWidth = Math.max(1, px * 0.12);
  g.beginPath();
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    if (!m(x, y)) continue;
    const X = x * px + 2, Y = y * px + 2;
    if (!m(x, y - 1)) { g.moveTo(X, Y); g.lineTo(X + px, Y); }
    if (!m(x, y + 1)) { g.moveTo(X, Y + px); g.lineTo(X + px, Y + px); }
    if (!m(x - 1, y)) { g.moveTo(X, Y); g.lineTo(X, Y + px); }
    if (!m(x + 1, y)) { g.moveTo(X + px, Y); g.lineTo(X + px, Y + px); }
  }
  g.stroke();
  return { canvas: cv, ox, oy, px, pad: 2 };
}

// World renderer with per-ship caches.
export class WorldView {
  constructor(canvas) {
    this.cv = canvas; this.g = canvas.getContext('2d');
    this.cam = { x: 0, y: 0, z: 0.5 };
    this.cache = new Map();             // ship id -> { ver, img, sh }
    this.flashes = [];
    this.playerId = null;
    this.showShields = true;
    this.lockId = null;
  }
  resize(dpr) {
    const r = this.cv.getBoundingClientRect();
    this.dpr = dpr;
    this.cv.width = Math.max(1, Math.round(r.width * dpr)); this.cv.height = Math.max(1, Math.round(r.height * dpr));
    this.W = r.width; this.H = r.height;
  }
  toScreen(x, y) { const c = this.cam; return [(x - c.x) * c.z + this.W / 2, (y - c.y) * c.z + this.H / 2]; }
  toWorld(sx, sy) { const c = this.cam; return [(sx - this.W / 2) / c.z + c.x, (sy - this.H / 2) / c.z + c.y]; }

  imgFor(s) {
    let e = this.cache.get(s.id);
    if (!e || e.ver !== s.ver) {
      const px = s.L.cells.size > 200 ? 6 : 10;
      const edge = s.wreck ? COLORS.wreckEdge : (s.side === 0 ? COLORS.hullEdge : COLORS.enemyEdge);
      e = { ver: s.ver, img: shipImage(s.L, s.design.parts, px, edge), sh: s.mask ? shieldImage(s.mask, px) : null };
      this.cache.set(s.id, e);
    }
    return e;
  }

  draw(world) {
    const g = this.g, c = this.cam, dpr = this.dpr || 1;
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    g.fillStyle = COLORS.bg; g.fillRect(0, 0, this.W, this.H);
    this.drawGrid(g);
    if (world.bounds) {
      const b = world.bounds; const [x0, y0] = this.toScreen(b.x0, b.y0), [x1, y1] = this.toScreen(b.x1, b.y1);
      g.strokeStyle = 'rgba(90,169,230,0.5)'; g.lineWidth = 2; g.strokeRect(x0, y0, x1 - x0, y1 - y0);
    }
    const margin = 300 / c.z;
    const vx0 = c.x - this.W / 2 / c.z - margin, vx1 = c.x + this.W / 2 / c.z + margin;
    const vy0 = c.y - this.H / 2 / c.z - margin, vy1 = c.y + this.H / 2 / c.z + margin;
    const seen = new Set();
    for (const s of world.ships) {
      seen.add(s.id);
      if (s.x < vx0 || s.x > vx1 || s.y < vy0 || s.y > vy1) continue;
      const e = this.imgFor(s);
      const [sx, sy] = this.toScreen(s.x, s.y);
      const scale = c.z * B / e.img.px;
      // tiny on screen: a dot is enough
      if (s.radius * c.z < 2) { g.fillStyle = s.wreck ? COLORS.wreckEdge : (s.side ? COLORS.enemyEdge : COLORS.hullEdge); g.fillRect(sx - 1, sy - 1, 2, 2); continue; }
      g.save();
      g.translate(sx, sy); g.rotate(s.a); g.scale(scale, scale);
      const ux = -s.L.com[0] / B * e.img.px, uy = -s.L.com[1] / B * e.img.px;
      g.drawImage(e.img.canvas, ux + e.img.ox * e.img.px - e.img.pad, uy + e.img.oy * e.img.px - e.img.pad);
      if (this.showShields && e.sh && s.shieldUp) {
        g.globalAlpha = 0.25 + 0.5 * (s.shield / s.L.shieldHp);
        g.drawImage(e.sh.canvas, ux + e.sh.ox * e.sh.px - e.sh.pad, uy + e.sh.oy * e.sh.px - e.sh.pad);
        g.globalAlpha = 1;
      }
      g.restore();
      if (s.warp.active) { g.strokeStyle = 'rgba(77,208,225,0.6)'; g.lineWidth = 2; g.beginPath(); g.arc(sx, sy, s.radius * c.z + 6, 0, 7); g.stroke(); }
      if (this.lockId === s.id) {
        const r = s.radius * c.z + 10;
        g.strokeStyle = 'rgba(255,255,255,0.7)'; g.lineWidth = 1.5;
        g.strokeRect(sx - r, sy - r, 2 * r, 2 * r);
      }
    }
    for (const id of this.cache.keys()) if (!seen.has(id)) this.cache.delete(id);
    // projectiles: batched lines by kind
    const P = world.proj;
    g.lineWidth = 1.5;
    for (const pass of [['#ffd27a', p => !p.missile && !p.heavy], ['#ff9b54', p => !p.missile && p.heavy], ['#ff5252', p => p.missile]]) {
      g.strokeStyle = pass[0]; g.beginPath();
      for (const p of P) {
        if (!pass[1](p)) continue;
        if (p.x < vx0 || p.x > vx1 || p.y < vy0 || p.y > vy1) continue;
        const [sx, sy] = this.toScreen(p.x, p.y);
        const k = p.missile ? 0.06 : 0.025;
        g.moveTo(sx, sy); g.lineTo(sx - p.vx * k * c.z * 2, sy - p.vy * k * c.z * 2);
      }
      g.stroke();
    }
    // beams
    for (const pass of [['rgba(234,128,252,0.8)', 'laser', 2], ['rgba(255,204,128,0.6)', 'pd', 1]]) {
      g.strokeStyle = pass[0]; g.lineWidth = pass[2]; g.beginPath();
      for (const b of world.beams) {
        if (b.kind !== pass[1]) continue;
        const [a, bb] = this.toScreen(b.x0, b.y0), [cc, d] = this.toScreen(b.x1, b.y1);
        g.moveTo(a, bb); g.lineTo(cc, d);
      }
      g.stroke();
    }
    // flashes (minimal effects, Taylor 11.3)
    for (const e of world.events) this.flashes.push({ ...e, life: e.k === 'boom' ? 0.35 : e.k === 'break' ? 0.3 : 0.12 });
    world.events.length = 0;
    if (this.flashes.length > 300) this.flashes.splice(0, this.flashes.length - 300);
    const now = 1 / 60;
    for (const f of this.flashes) {
      f.life -= now;
      const [sx, sy] = this.toScreen(f.x, f.y);
      const a = Math.max(0, f.life * 3);
      if (f.k === 'boom') { g.strokeStyle = `rgba(255,140,80,${a})`; g.lineWidth = 2; g.beginPath(); g.arc(sx, sy, (f.r || 20) * c.z, 0, 7); g.stroke(); }
      else { g.fillStyle = f.k === 'shield' ? `rgba(179,136,255,${a})` : f.k === 'break' ? `rgba(255,200,120,${a})` : `rgba(255,240,200,${a})`; g.fillRect(sx - 2, sy - 2, 4, 4); }
    }
    this.flashes = this.flashes.filter(f => f.life > 0);
  }

  drawGrid(g) {
    const c = this.cam, step = c.z > 0.6 ? 100 : c.z > 0.15 ? 500 : 2000;
    const [wx0, wy0] = this.toWorld(0, 0), [wx1, wy1] = this.toWorld(this.W, this.H);
    g.strokeStyle = 'rgba(255,255,255,0.035)'; g.lineWidth = 1; g.beginPath();
    for (let x = Math.floor(wx0 / step) * step; x < wx1; x += step) { const [sx] = this.toScreen(x, 0); g.moveTo(sx, 0); g.lineTo(sx, this.H); }
    for (let y = Math.floor(wy0 / step) * step; y < wy1; y += step) { const [, sy] = this.toScreen(0, y); g.moveTo(0, sy); g.lineTo(this.W, sy); }
    g.stroke();
  }
}

export { partCells };
