// Salvage Space simulation. Headless: plain data in, plain data out. No DOM, canvas or camera.
// Fixed tick (TUNING.tickRate). Each ship is ONE rigid body; its blocks are data until hit or drawn.

import { TUNING, PARTS } from './data.js';
import { analyze, shieldMask, normalizePart, DIRS } from './ship.js';
import { tierMul } from './weapons.js';

const B = TUNING.block;
const TAU = Math.PI * 2;
const wrapAng = a => { a %= TAU; if (a > Math.PI) a -= TAU; if (a < -Math.PI) a += TAU; return a; };
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

export function rng(seed) {             // mulberry32, deterministic
  let s = seed >>> 0;
  return () => { s = (s + 0x6D2B79F5) >>> 0; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}

export const POWER_SYSTEMS = ['shields', 'weapons', 'radiators', 'utility'];

let nextId = 1;

export class Ship {
  constructor(design, opts = {}) {
    this.id = nextId++;
    this.name = design.name || 'Ship';
    // Sim ships make the auto-filled hull explicit so it can be shot away and never "regrows".
    const base = design.parts.map(normalizePart);
    const L0 = analyze({ parts: base }, null, { fill: !opts.noFill });
    for (const [x, y] of L0.fill) base.push({ t: 'hull', x, y, r: 0, tier: 1, s: {}, g: 1, auto: true });
    this.design = { name: this.name, parts: base, color: design.color || null };
    this.alive = base.map(p => !!PARTS[p.t]);
    this.hpMax = base.map(p => PARTS[p.t] ? PARTS[p.t].hp * Math.sqrt(tierMul(p.tier)) : 0);
    this.hp = Float32Array.from(this.hpMax);
    this.side = opts.side ?? 0;
    this.x = opts.x || 0; this.y = opts.y || 0; this.a = opts.a || 0;
    this.vx = opts.vx || 0; this.vy = opts.vy || 0; this.w = opts.w || 0;
    this.ai = opts.ai || null;          // null = player/remote controlled
    this.wreck = !!opts.wreck;
    this.ctrl = { mx: 0, my: 0, turn: 0, face: null, fire: [false, false, false, false], aim: null, assist: true, boost: false };
    this.groupAuto = [true, true, true, true];   // index 1..3 used
    this.lock = null;                   // ship id the manual groups lock onto
    this.powerOrder = opts.powerOrder ? [...opts.powerOrder] : [...POWER_SYSTEMS];
    this.powerOn = { shields: true, weapons: true, radiators: true, utility: true };
    this.powerFrac = { shields: 1, weapons: 1, radiators: 1, utility: 1 };
    this.ver = 0;                       // bumps when blocks change (renderer re-caches)
    this.rebuild(true);
    this.energy = this.L.power.store;   // batteries start full
    this.heat = 0;
    this.fuel = this.L.fuelCap || 30;   // a little fuel in the lines even without a tank
    this.ammo = this.L.ammoCap + 20 * this.L.weapons.filter(w => w.st.ammoPerShot).length;
    this.shield = this.L.shieldHp; this.shieldBroken = false; this.shieldHitT = -99;
    this.warp = { on: false, charge: 0, active: false };
    this.wpn = this.L.weapons.map(() => ({ cd: 0 }));
    this.wantPower = 0; this.laserWant = 0;
    this.disabled = false; this.autoTarget = null; this.lastHitT = -99;
    this.stats = { dmgOut: 0, dmgIn: 0, shots: 0 };
  }

  rebuild(first = false) {
    const oldCom = this.L ? this.L.com : null;
    this.L = analyze(this.design, this.alive, { fill: false });
    if (!first && oldCom) {
      // keep the ship where it is on screen while its centre of mass moves
      const dx = this.L.com[0] - oldCom[0], dy = this.L.com[1] - oldCom[1];
      const c = Math.cos(this.a), s = Math.sin(this.a);
      this.x += dx * c - dy * s; this.y += dx * s + dy * c;
    }
    this.mask = this.L.shieldHp > 0 ? shieldMask(this.L) : null;
    const { minX, minY, maxX, maxY } = this.L.bounds;
    let r = 0;
    for (const [gx, gy] of [[minX, minY], [maxX + 1, minY], [minX, maxY + 1], [maxX + 1, maxY + 1]]) {
      r = Math.max(r, Math.hypot(gx * B - this.L.com[0], gy * B - this.L.com[1]));
    }
    this.radius = r;
    this.reach = r + (this.L.shieldDist + 1) * B;
    // weapon runtime state is re-keyed by part index
    if (this.wpn) {
      const old = new Map(this.Lw ? this.Lw.map((w, k) => [w.i, this.wpn[k]]) : []);
      this.wpn = this.L.weapons.map(w => old.get(w.i) || { cd: 0 });
    }
    this.Lw = this.L.weapons;
    if (this.shield !== undefined) this.shield = Math.min(this.shield, this.L.shieldHp);
    this.ver++;
    this.dirty = false;
  }

  toWorld(u, v) {                       // grid metres -> world
    const dx = u - this.L.com[0], dy = v - this.L.com[1];
    const c = Math.cos(this.a), s = Math.sin(this.a);
    return [this.x + dx * c - dy * s, this.y + dx * s + dy * c];
  }
  toLocal(wx, wy) {                     // world -> grid metres
    const dx = wx - this.x, dy = wy - this.y;
    const c = Math.cos(this.a), s = Math.sin(this.a);
    return [dx * c + dy * s + this.L.com[0], -dx * s + dy * c + this.L.com[1]];
  }
  get shieldUp() { return this.L.shieldHp > 0 && this.shield > 0 && !this.shieldBroken; }
  get blocks() { return this.L.cells.size; }
}

export class World {
  constructor(opts = {}) {
    this.ships = [];
    this.t = 0; this.tick = 0;
    this.dt = 1 / TUNING.tickRate;
    this.rand = rng(opts.seed ?? 1);
    this.proj = [];                     // bullets and missiles
    this.beams = [];                    // laser/pd lines this tick (for drawing)
    this.events = [];                   // hits/flashes for drawing; renderer drains
    this.bounds = opts.bounds || null;  // {x0,y0,x1,y1} walls (test area)
    this.projectileCap = opts.projectileCap ?? TUNING.projectileCap;
    this.dropped = 0;
    this.perf = { simMs: 0 };
  }

  add(design, opts) { const s = new Ship(design, opts); s.slot = this.added = (this.added || 0) + 1; this.ships.push(s); return s; }
  byId(id) { return this.ships.find(s => s.id === id) || null; }

  step() {
    const t0 = (typeof performance !== 'undefined' ? performance : Date).now();
    const dt = this.dt;
    this.beams.length = 0;
    this.buildGrid();
    if (this.tick % 15 === 0) this.pickTargets();
    for (const s of this.ships) {
      if (s.wreck) { this.integrate(s, dt, 0, 0, 0); continue; }
      if (s.ai) this.runAI(s);
      this.power(s, dt);
      this.fly(s, dt);
      this.weapons(s, dt);
      this.thermal(s, dt);
      this.shields(s, dt);
    }
    this.moveProjectiles(dt);
    // damage consequences: rebuild layouts, split off loose sections, check disabled
    const n = this.ships.length;
    for (let k = 0; k < n; k++) {
      const s = this.ships[k];
      if (s.dirty) { s.rebuild(); this.split(s); this.checkDisabled(s); }
    }
    this.ships = this.ships.filter(s => s.L.cells.size > 0);
    this.t += dt; this.tick++;
    this.perf.simMs = (typeof performance !== 'undefined' ? performance : Date).now() - t0;
  }

  // ---------- spatial grid for hit tests ----------
  buildGrid() {
    const G = this.gridSize = 400;
    const m = this.grid = new Map();
    for (const s of this.ships) {
      if (s.wreck) continue;
      const r = s.reach;
      const x0 = Math.floor((s.x - r) / G), x1 = Math.floor((s.x + r) / G);
      const y0 = Math.floor((s.y - r) / G), y1 = Math.floor((s.y + r) / G);
      for (let gx = x0; gx <= x1; gx++) for (let gy = y0; gy <= y1; gy++) {
        const k = gx * 73856093 ^ gy * 19349663;
        let a = m.get(k); if (!a) m.set(k, a = []); a.push(s);
      }
    }
  }
  near(x, y) {
    const G = this.gridSize;
    return this.grid.get(Math.floor(x / G) * 73856093 ^ Math.floor(y / G) * 19349663) || [];
  }

  pickTargets() {
    const live = this.ships.filter(s => !s.wreck && !s.disabled && !s.dummyInert);
    for (const s of this.ships) {
      if (s.wreck) continue;
      let best = null, bd = Infinity;
      for (const o of live) {
        if (o.side === s.side || o === s) continue;
        const d = (o.x - s.x) ** 2 + (o.y - s.y) ** 2;
        if (d < bd) { bd = d; best = o; }
      }
      s.autoTarget = best;
    }
  }

  // ---------- power: supply, batteries, priority shutdown ----------
  power(s, dt) {
    const P = s.L.power;
    const need = {
      shields: s.L.shieldHp > 0 && s.shield < s.L.shieldHp && !s.shieldBroken ? P.demandShield : 0,
      weapons: s.laserWant + s.wantPower,
      radiators: P.demandRad,
      utility: (s.warp.on ? s.L.power.demandUtil : 0),
    };
    let supply = P.supply + P.solar;
    const totalNeed = POWER_SYSTEMS.reduce((a, k) => a + (s.powerOn[k] ? need[k] : 0), 0);
    // generators burn fuel to cover what's missing
    if (totalNeed > supply && P.gen > 0 && s.fuel > 0) {
      const g = Math.min(P.gen, totalNeed - supply);
      supply += g; s.fuel = Math.max(0, s.fuel - g * 0.002 * dt);
    }
    const batt = Math.min(P.rate, s.energy / dt);
    let avail = supply + batt;
    for (const k of s.powerOrder) {
      const want = s.powerOn[k] ? need[k] : 0;
      if (!s.powerOn[k]) { s.powerFrac[k] = 0; continue; }
      if (want <= 0) { s.powerFrac[k] = 1; continue; }
      const got = Math.min(want, avail);
      s.powerFrac[k] = got / want; avail -= got;
    }
    const used = supply + batt - avail;
    const net = supply - used;                    // + charges, - drains
    s.energy = clamp(s.energy + (net >= 0 ? Math.min(net, P.rate) : net) * dt, 0, P.store);
    s.wantPower = 0; s.laserWant = 0;
  }

  // ---------- flight: thrusters, gyros, assist ----------
  fly(s, dt) {
    const L = s.L, c = s.ctrl;
    const ca = Math.cos(s.a), sa = Math.sin(s.a);
    // local velocity
    const lvx = s.vx * ca + s.vy * sa, lvy = -s.vx * sa + s.vy * ca;
    let mx = c.mx, my = c.my;
    const speed = Math.hypot(s.vx, s.vy);
    if (c.assist && !s.warp.active) {
      const inputMag = Math.hypot(mx, my);
      if (inputMag < 0.05 && speed > 0.5) {       // auto-brake
        const k = Math.min(1, speed / 20) * TUNING.assistBrake;
        mx = -lvx / speed * k; my = -lvy / speed * k;
      } else if (speed > TUNING.speedLimit) {     // speed limit: cancel the outward part of the push
        const ux = lvx / speed, uy = lvy / speed, along = mx * ux + my * uy;
        if (along > 0) { mx -= ux * (along + 0.5); my -= uy * (along + 0.5); }
      }
    }
    const heatSlow = s.heat > L.heatCap ? TUNING.overheatSlow : 1;
    let fx = 0, fy = 0, tq = 0, used = 0;
    const mag = Math.min(1, Math.hypot(mx, my));
    if (mag > 0.01 && s.fuel > 0) {
      const dx = mx / (Math.hypot(mx, my) || 1), dy = my / (Math.hypot(mx, my) || 1);
      for (const th of L.thrusters) {
        if (!th.ok) continue;
        const dot = th.fx * dx + th.fy * dy;
        if (dot <= 0.3) continue;
        const f = th.f * dot * mag * heatSlow * (c.boost ? 1.5 : 1);
        fx += th.fx * f; fy += th.fy * f;
        const rx = th.x - L.com[0], ry = th.y - L.com[1];
        tq += rx * th.fy * f - ry * th.fx * f;      // off-centre thrust turns the ship
        used += f;
      }
      s.fuel = Math.max(0, s.fuel - used * TUNING.fuelPerThrust * dt * (c.boost ? 2 : 1));
      if (used > 0) s.heat += L.thrusters.filter(t => t.main && t.ok).length * 2 * dt * (c.boost ? 3 : 1);
    }
    // gyros: chase the wanted spin, and fight thrust torque, up to their strength
    const I = L.inertia;
    const maxW = Math.max(0.15, Math.min(2.5, Math.sqrt(L.gyroTorque / I) * 1.4 + 0.15));
    let wDes;
    if (c.face != null) {
      const da = wrapAng(c.face - s.a);
      wDes = clamp(da * 3, -maxW, maxW);
    } else wDes = clamp(c.turn, -1, 1) * maxW;
    const gyroMax = L.gyroTorque + I * 0.1;       // a little attitude control even with no gyros
    const want = (wDes - s.w) * I / dt - tq;
    const gyro = clamp(want, -gyroMax, gyroMax);
    // warp
    let wx = 0, wy = 0;
    this.warpStep(s, dt);
    if (s.warp.active) { wx = ca * TUNING.warpAccel * L.mass; wy = sa * TUNING.warpAccel * L.mass; }
    else if (speed > TUNING.speedLimit * 1.05 && s.warpCooling) {
      wx = -s.vx / speed * TUNING.warpBrake * L.mass; wy = -s.vy / speed * TUNING.warpBrake * L.mass;
    } else s.warpCooling = false;
    const Fx = (fx * ca - fy * sa) + wx, Fy = (fx * sa + fy * ca) + wy;
    this.integrate(s, dt, Fx, Fy, tq + gyro);
  }

  integrate(s, dt, Fx, Fy, T) {
    const L = s.L;
    s.vx += Fx / L.mass * dt; s.vy += Fy / L.mass * dt;
    s.w += T / L.inertia * dt;
    s.x += s.vx * dt; s.y += s.vy * dt; s.a = wrapAng(s.a + s.w * dt);
    const b = this.bounds;
    if (b && !s.wreck) {                         // clear walls of the test area
      const r = s.radius * 0.5;
      if (s.x < b.x0 + r) { s.x = b.x0 + r; s.vx = Math.abs(s.vx) * 0.3; }
      if (s.x > b.x1 - r) { s.x = b.x1 - r; s.vx = -Math.abs(s.vx) * 0.3; }
      if (s.y < b.y0 + r) { s.y = b.y0 + r; s.vy = Math.abs(s.vy) * 0.3; }
      if (s.y > b.y1 - r) { s.y = b.y1 - r; s.vy = -Math.abs(s.vy) * 0.3; }
    }
  }

  // ---------- warp: charge = drive rate - blockers in range; hull hits drain it ----------
  warpStep(s, dt) {
    const W = s.warp;
    if (!s.L.warpRate) { W.on = false; W.active = false; W.charge = 0; return; }
    if (!W.on) {
      if (W.active) { W.active = false; s.warpCooling = true; }
      W.charge = Math.max(0, W.charge - 40 * dt);
      return;
    }
    if (W.active) {
      if (Math.hypot(s.x, s.y) > TUNING.warpCut) { W.on = false; W.active = false; s.warpCooling = true; }
      return;
    }
    W.charge += this.warpChargeRate(s) * s.powerFrac.utility * 3 * dt;
    W.charge = clamp(W.charge, 0, TUNING.warpChargeMax);
    if (W.charge >= TUNING.warpChargeMax) W.active = true;
  }
  warpChargeRate(s) {
    let anti = 0;
    for (const o of this.ships) {
      if (o === s || o.side === s.side || !o.L.antiWarp || o.wreck) continue;
      if (Math.hypot(o.x - s.x, o.y - s.y) <= o.L.antiWarpRange) anti += o.L.antiWarp * o.powerFrac.utility;
    }
    return s.L.warpRate - anti;
  }

  // ---------- weapons ----------
  weapons(s, dt) {
    const L = s.L;
    if (!L.weapons.length) return;
    const heatSlow = s.heat > L.heatCap ? TUNING.overheatSlow : 1;
    const lockT = s.lock != null ? this.byId(s.lock) : null;
    for (let k = 0; k < L.weapons.length; k++) {
      const w = L.weapons[k], rt = s.wpn[k], st = w.st;
      if (!w.open) continue;
      rt.cd -= dt * heatSlow;
      const auto = s.groupAuto[w.g];
      let tx = null, ty = null, tgt = null;
      if (st.kind === 'pd') {
        // point defence: nearest enemy missile in range
        if (rt.cd > 0) continue;
        const [mx0, my0] = s.toWorld(w.x, w.y);
        let best = null, bd = st.range * st.range;
        for (const p of this.proj) if (p.missile && p.side !== s.side && p.life > 0) {
          const d = (p.x - mx0) ** 2 + (p.y - my0) ** 2;
          if (d < bd) { bd = d; best = p; }
        }
        if (!best || !this.inArc(s, w, Math.atan2(best.y - my0, best.x - mx0))) continue;
        rt.cd = 1 / st.rate;
        s.wantPower += st.powerPerShot / dt * 0.2;
        s.heat += st.heatPerShot;
        if (this.rand() < TUNING.pdChance * s.powerFrac.weapons) { best.life = 0; this.events.push({ k: 'pop', x: best.x, y: best.y }); }
        this.beams.push({ x0: mx0, y0: my0, x1: best.x, y1: best.y, kind: 'pd' });
        continue;
      }
      if (auto) { tgt = s.autoTarget; }
      else {
        if (!s.ctrl.fire[w.g]) continue;
        if (lockT && !lockT.wreck) tgt = lockT;
        else if (s.ctrl.aim) { tx = s.ctrl.aim[0]; ty = s.ctrl.aim[1]; }
        else { const [fx0, fy0] = s.toWorld(w.x + Math.cos(w.fixedAng) * 1000, w.y + Math.sin(w.fixedAng) * 1000); tx = fx0; ty = fy0; }
      }
      const [mx, my] = s.toWorld(w.x, w.y);
      if (tgt) {
        if (tgt.wreck || tgt.disabled && auto) continue;
        // lead the target
        const d = Math.hypot(tgt.x - mx, tgt.y - my);
        const tt = st.speed ? d / st.speed : 0;
        tx = tgt.x + (tgt.vx - s.vx) * tt; ty = tgt.y + (tgt.vy - s.vy) * tt;
      }
      if (tx == null) continue;
      const dist = Math.hypot(tx - mx, ty - my);
      if (dist > st.range && auto) continue;
      let ang = Math.atan2(ty - my, tx - mx);
      if (!st.turret) {
        const fa = s.a + w.fixedAng;
        if (Math.abs(wrapAng(ang - fa)) > 0.12) { if (auto) continue; }
        ang = fa;
      } else if (!this.inArc(s, w, ang)) continue;
      if (st.kind === 'laser') {
        s.laserWant += st.powerPerSec;
        const pf = s.powerFrac.weapons;
        if (pf <= 0.05) continue;
        s.heat += st.heatPerSec * dt;
        const hit = this.beam(s, mx, my, ang, Math.min(dist + 50, st.range), tgt);
        if (hit) {
          const falloff = clamp(1 - Math.abs(hit.d - st.focus) / (st.range * 0.9), 0.15, 1);
          this.damageAt(hit.ship, hit, st.dps * dt * falloff * pf, 'laser', s);
          this.beams.push({ x0: mx, y0: my, x1: hit.x, y1: hit.y, kind: 'laser' });
        } else {
          this.beams.push({ x0: mx, y0: my, x1: mx + Math.cos(ang) * Math.min(dist, st.range), y1: my + Math.sin(ang) * Math.min(dist, st.range), kind: 'laser' });
        }
        continue;
      }
      if (rt.cd > 0) continue;
      const ammoNeed = st.ammoPerShot * st.burst;
      if (ammoNeed && s.ammo < ammoNeed) continue;
      rt.cd = 1 / st.rate;
      s.ammo -= ammoNeed;
      s.heat += st.heatPerShot * st.burst;
      for (let b = 0; b < st.burst; b++) {
        if (this.proj.length >= this.projectileCap) { this.dropped++; break; }
        const a2 = ang + (this.rand() - 0.5) * 2 * (st.spread || 0);
        if (st.kind === 'missile') {
          this.proj.push({ missile: true, x: mx, y: my, vx: s.vx + Math.cos(a2) * 120, vy: s.vy + Math.sin(a2) * 120, speed: st.speed, tgt: tgt ? tgt.id : null, dmg: st.dmg, blast: st.blast, side: s.side, owner: s.id, life: st.range / st.speed * 1.6, kind: 'missile' });
        } else {
          this.proj.push({ x: mx, y: my, vx: s.vx + Math.cos(a2) * st.speed, vy: s.vy + Math.sin(a2) * st.speed, dmg: st.dmg, side: s.side, owner: s.id, life: st.range / st.speed, kind: 'kinetic', heavy: st.dmg > 20 });
        }
        s.stats.shots++;
      }
    }
  }

  inArc(s, w, worldAng) {
    const local = wrapAng(worldAng - s.a);
    const n = s.L.arcN;
    const k = Math.round(((local + TAU) % TAU) / TAU * n) % n;
    return w.arc[k] === 1;
  }

  // ---------- projectiles ----------
  moveProjectiles(dt) {
    const P = this.proj;
    let j = 0;
    for (let i = 0; i < P.length; i++) {
      const p = P[i];
      if (p.life <= 0) continue;
      if (p.missile) {
        const t = p.tgt != null ? this.byIdFast(p.tgt) : null;
        let ang = Math.atan2(p.vy, p.vx);
        if (t && !t.wreck) {
          const want = Math.atan2(t.y - p.y, t.x - p.x);
          ang += clamp(wrapAng(want - ang), -TUNING.missileTurn * dt, TUNING.missileTurn * dt);
        }
        const sp = Math.min(p.speed, Math.hypot(p.vx, p.vy) + 400 * dt);
        p.vx = Math.cos(ang) * sp; p.vy = Math.sin(ang) * sp;
      }
      const x0 = p.x, y0 = p.y;
      p.x += p.vx * dt; p.y += p.vy * dt; p.life -= dt;
      const hit = this.trace(p, x0, y0, p.x, p.y);
      if (hit) {
        p.life = 0;
        if (p.missile) this.explode(hit, p);
        else this.damageAt(hit.ship, hit, p.dmg, 'kinetic', this.byIdFast(p.owner));
        continue;
      }
      P[j++] = p;
    }
    P.length = j;
  }
  byIdFast(id) {
    if (!this._idMap || this._idTick !== this.tick) { this._idMap = new Map(this.ships.map(s => [s.id, s])); this._idTick = this.tick; }
    return this._idMap.get(id) || null;
  }

  // Segment vs ships: shield shell first (if up), then the first block along the path.
  trace(p, x0, y0, x1, y1) {
    const cands = this.near(x1, y1);
    let best = null;
    for (const s of cands) {
      if (s.side === p.side || s.wreck) continue;
      // cheap circle test
      const ex = x1 - x0, ey = y1 - y0, l2 = ex * ex + ey * ey || 1;
      const tt = clamp(((s.x - x0) * ex + (s.y - y0) * ey) / l2, 0, 1);
      const cx = x0 + ex * tt - s.x, cy = y0 + ey * tt - s.y;
      if (cx * cx + cy * cy > s.reach * s.reach) continue;
      const h = this.march(s, x0, y0, x1, y1);
      if (h && (!best || h.f < best.f)) best = h;
    }
    return best;
  }

  // Walk a world segment through a ship's grid. Returns { ship, shield|cell, x, y, f }.
  march(s, x0, y0, x1, y1) {
    const [u0, v0] = s.toLocal(x0, y0), [u1, v1] = s.toLocal(x1, y1);
    const len = Math.hypot(u1 - u0, v1 - v0) / B;
    const n = Math.max(1, Math.ceil(len / 0.4));
    const up = s.shieldUp && s.mask;
    const M = s.mask;
    for (let i = 1; i <= n; i++) {
      const f = i / n;
      const gx = (u0 + (u1 - u0) * f) / B, gy = (v0 + (v1 - v0) * f) / B;
      const cx = Math.floor(gx), cy = Math.floor(gy);
      if (up) {
        const mx = cx - M.ox, my = cy - M.oy;
        if (mx >= 0 && my >= 0 && mx < M.W && my < M.H && M.mask[my * M.W + mx]) {
          return { ship: s, shield: true, x: x0 + (x1 - x0) * f, y: y0 + (y1 - y0) * f, f, gx, gy };
        }
      }
      const pi = s.L.cells.get(cx + ',' + cy);
      if (pi !== undefined) return { ship: s, cell: pi, x: x0 + (x1 - x0) * f, y: y0 + (y1 - y0) * f, f, gx, gy };
    }
    return null;
  }

  beam(s, mx, my, ang, len, tgt) {
    const x1 = mx + Math.cos(ang) * len, y1 = my + Math.sin(ang) * len;
    let h = null;
    if (tgt) h = this.march(tgt, mx, my, x1, y1);
    else h = this.trace({ side: s.side }, mx, my, x1, y1);
    if (h) h.d = Math.hypot(h.x - mx, h.y - my);
    return h;
  }

  // ---------- damage ----------
  damageAt(t, hit, dmg, kind, src) {
    if (!t || dmg <= 0) return;
    const M = TUNING.dmgMult[kind] || TUNING.dmgMult.kinetic;
    t.lastHitT = this.t;
    if (hit.shield) {
      const d = dmg * M.shield;
      t.shield -= d; t.shieldHitT = this.t;
      if (t.shield <= 0) { t.shield = 0; t.shieldBroken = true; }
      if (src) src.stats.dmgOut += d;
      t.stats.dmgIn += d;
      if (this.events.length < 400) this.events.push({ k: 'shield', x: hit.x, y: hit.y, id: t.id });
      return;
    }
    this.hurtPart(t, hit.cell, dmg, kind, src);
    if (this.events.length < 400) this.events.push({ k: kind === 'laser' ? 'burn' : 'hit', x: hit.x, y: hit.y });
  }

  hurtPart(t, pi, dmg, kind, src) {
    if (!t.alive[pi]) return;
    const cls = PARTS[t.design.parts[pi].t].cls;
    const M = TUNING.dmgMult[kind] || TUNING.dmgMult.kinetic;
    const d = dmg * (M[cls] ?? M.other);
    t.hp[pi] -= d;
    if (src) src.stats.dmgOut += d;
    t.stats.dmgIn += d;
    // hull damage (not shield damage) drains a charging warp drive (Taylor: shields don't)
    if (t.warp.on && !t.warp.active) t.warp.charge = Math.max(0, t.warp.charge - d * TUNING.warpHitDrain);
    if (t.hp[pi] <= 0) {
      t.alive[pi] = false; t.dirty = true;
      if (this.events.length < 400) { const [wx, wy] = t.toWorld(...this.partCentre(t, pi)); this.events.push({ k: 'break', x: wx, y: wy }); }
    }
  }
  partCentre(t, pi) {
    const inf = t.L.info[pi];
    if (inf) return [inf.gx * B, inf.gy * B];
    const p = t.design.parts[pi];
    return [(p.x + 0.5) * B, (p.y + 0.5) * B];
  }

  // Missiles: the warhead is stopped by a shield, but the blast still reaches blocks inside its radius.
  explode(hit, p) {
    const t = hit.ship;
    if (hit.shield) this.damageAt(t, hit, p.dmg * 0.5, 'missile', this.byIdFast(p.owner));
    else this.hurtPart(t, hit.cell, p.dmg * 0.5, 'missile', this.byIdFast(p.owner));
    const R = p.blast;                                  // in blocks
    const cx = hit.gx, cy = hit.gy;
    for (let y = Math.floor(cy - R); y <= Math.ceil(cy + R); y++) for (let x = Math.floor(cx - R); x <= Math.ceil(cx + R); x++) {
      const d = Math.hypot(x + 0.5 - cx, y + 0.5 - cy);
      if (d > R) continue;
      const pi = t.L.cells.get(x + ',' + y);
      if (pi === undefined) continue;
      this.hurtPart(t, pi, p.dmg * 0.5 * (1 - d / R) * 1.5, 'blast', this.byIdFast(p.owner));
    }
    this.events.push({ k: 'boom', x: hit.x, y: hit.y, r: R * B });
  }

  // ---------- heat & shields ----------
  thermal(s, dt) {
    const L = s.L;
    let cool = L.cells.size * TUNING.hullCooling;
    for (const r of L.radiators) cool += r.draw ? r.cool * s.powerFrac.radiators : r.cool;
    s.heat += L.heatGen * dt;
    s.heat = clamp(s.heat - cool * dt, 0, L.heatCap * 1.5);
  }
  shields(s, dt) {
    const L = s.L;
    if (!L.shieldHp) { s.shield = 0; return; }
    if (s.shieldBroken) {
      if (this.t - s.shieldHitT >= TUNING.shieldRestDelay) s.shieldBroken = false;
      else return;
    }
    s.shield = Math.min(L.shieldHp, s.shield + L.shieldRegen * s.powerFrac.shields * dt);
  }

  // ---------- splitting & disabled ----------
  split(s) {
    const L = s.L;
    const loose = [];
    L.info.forEach((inf, i) => { if (inf && !L.connected.has(i)) loose.push(i); });
    if (!loose.length) return;
    // group loose parts into connected pieces
    const looseSet = new Set(loose), done = new Set();
    for (const i0 of loose) {
      if (done.has(i0)) continue;
      const comp = [], stack = [i0]; done.add(i0);
      while (stack.length) {
        const i = stack.pop(); comp.push(i);
        for (const [x, y] of L.info[i].cells) for (const [dx, dy] of DIRS) {
          const j = L.cells.get((x + dx) + ',' + (y + dy));
          if (j !== undefined && looseSet.has(j) && !done.has(j)) { done.add(j); stack.push(j); }
        }
      }
      const parts = comp.map(i => ({ ...s.design.parts[i] }));
      const piece = new Ship({ name: s.name + ' wreck', parts }, { side: -1, wreck: true, noFill: true });
      // same place, same motion (plus a little spin)
      const [wx, wy] = s.toWorld(piece.L.com[0], piece.L.com[1]);
      piece.x = wx; piece.y = wy; piece.a = s.a;
      const rx = wx - s.x, ry = wy - s.y;
      piece.vx = s.vx - s.w * ry + rx * 0.05; piece.vy = s.vy + s.w * rx + ry * 0.05;
      piece.w = s.w + (this.rand() - 0.5) * 0.4;
      comp.forEach((i, k) => { piece.hp[k] = Math.max(1, s.hp[i]); });
      for (const i of comp) s.alive[i] = false;
      this.ships.push(piece);
    }
    s.rebuild();
  }

  checkDisabled(s) {
    if (s.wreck) return;
    const canFight = s.L.weapons.some(w => w.open && w.st.kind !== 'pd');
    const canFlee = s.L.thrusters.some(t => t.ok);
    s.disabled = !canFight && !canFlee;
  }

  // ---------- simple AI: close in, then circle and shoot ----------
  runAI(s) {
    const c = s.ctrl, t = s.autoTarget;
    c.assist = true;
    if (s.ai === 'inert' || !t || s.disabled) { c.mx = 0; c.my = 0; c.turn = 0; c.face = null; return; }
    const dx = t.x - s.x, dy = t.y - s.y, d = Math.hypot(dx, dy) || 1;
    const E = s.aiEngage || TUNING.aiEngage;
    const ux = dx / d, uy = dy / d;
    // approach no faster than we can stop: v = sqrt(2 a d)
    const acc = Math.max(0.5, s.L.thrustFwd / s.L.mass * 0.4);
    const cruise = 220;
    const sgn = ((s.slot ?? s.id) & 1) ? 1 : -1;   // per-world slot keeps runs repeatable
    let radial = clamp(Math.sqrt(2 * acc * Math.abs(d - E)) * Math.sign(d - E), -cruise, cruise);
    const orbit = d < E * 1.5 ? 60 : 0;
    // closing speed is measured relative to the target
    const rvx = s.vx - t.vx, rvy = s.vy - t.vy;
    const ex = ux * radial - uy * sgn * orbit - rvx, ey = uy * radial + ux * sgn * orbit - rvy;
    const ca = Math.cos(s.a), sa = Math.sin(s.a);
    const lx = ex * ca + ey * sa, ly = -ex * sa + ey * ca;
    const m = Math.hypot(lx, ly);
    c.mx = m > 5 ? lx / m : 0; c.my = m > 5 ? ly / m : 0;
    c.face = Math.atan2(dy, dx);
  }

  summary() {
    const sides = {};
    for (const s of this.ships) {
      if (s.wreck) continue;
      const k = s.side;
      sides[k] = sides[k] || { ships: 0, alive: 0, blocks: 0 };
      sides[k].ships++; if (!s.disabled) sides[k].alive++; sides[k].blocks += s.blocks;
    }
    return sides;
  }
  blockCount() { return this.ships.reduce((a, s) => a + s.blocks, 0); }
}

// The shared stress scenario: N station bricks, half per side, fixed seed.
export function stressWorld(designFn, n = 50, seed = 42) {
  const w = new World({ seed });
  const r = rng(seed);
  const per = Math.ceil(n / 2);
  for (let i = 0; i < n; i++) {
    const side = i < per ? 0 : 1;
    const k = side ? i - per : i;
    const col = k % 5, row = Math.floor(k / 5);
    const x = (side ? 1500 : -1500) + (side ? 1 : -1) * col * 320;
    const y = (row - (Math.ceil(per / 5) - 1) / 2) * 260 + (r() - 0.5) * 40;
    w.add(designFn(), { side, x, y, a: side ? Math.PI : 0, ai: 'brawler' });
  }
  return w;
}
