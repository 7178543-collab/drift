// ======================= FLIGHT: thruster physics shared by the shipyard and the duel
// Ship-local frame: +x = forward (nose, right on the shipyard grid), +y = starboard (down on the grid).
// A thruster pushes any way it has a nozzle for: it vents out of each side that touches open space and
// pushes the ship the opposite way (r: 0 fwd, 1 starboard, 2 back, 3 port). A blocked side is disabled, so a
// thruster can work 1-4 ways. Full thrust one way at a time; pushing two ways at once splits it.
// Forces act at the part's centre, so off-centre thrust also twists the ship. Drives push +x only; the computer throttles each drive on its own, so drives off the
// centre of mass steer the ship like a tank and a lost drive is answered by easing off the other side.
// A flight computer (box-constrained least squares) picks thruster throttles to deliver a wanted
// force + twist; whatever it can't deliver simply doesn't happen.
const FLIGHT = (() => {
  const DIRS = [[1, 0], [0, 1], [-1, 0], [0, -1]];
  const EXH = ['left', 'up', 'right', 'down'];   // exhaust side (design frame) for each push in DIRS
  const DIR_NAME = ['forward', 'starboard', 'back', 'port'];
  // thruster force units relative to the part's `rcs` stat; TUNING.flight.rcsForceMul on top (Taylor Dec 2). Read on every model() so the dev Tune panel works live.
  const rcsMul = () => 1.5 * (typeof TUNING !== 'undefined' && TUNING.flight ? TUNING.flight.rcsForceMul : 1);
  const DRIVE_TRIM = 0.5;       // drives may sit this far (tiles) off the centre of mass; the trim tabs absorb it
  const K = 17.6;               // force / mass → tiles/s² (same as the duel's 2.2 * SPD)
  const DRIVE_MUL = 0.5 * 0.85; // a drive's force in solver units: the duel's MAIN_ACC (0.5) × untrained-crew factor (0.85)

  // parts: [{t, x, y, r, alive}], open(x, y) → true when that cell is empty space; mass(p) → tonnes
  // extra: actuators with no part of their own (a gyro's pure twist, pod thrusters) as [{fx, fy, tq, F}]
  function model(parts, open, massOf, extra) {
    let M = 0, mx = 0, my = 0;
    const live = parts.filter(p => p.alive !== false);
    live.forEach(p => { const d = PD(p), m = massOf(p); M += m; mx += m * (p.x + d.w / 2); my += m * (p.y + d.h / 2); });
    const com = M ? { x: mx / M, y: my / M } : { x: 0, y: 0 };
    let I = 0;
    live.forEach(p => { const d = PD(p), m = massOf(p), rx = p.x + d.w / 2 - com.x, ry = p.y + d.h / 2 - com.y; I += m * (rx * rx + ry * ry + (d.w * d.w + d.h * d.h) / 12); });
    I = Math.max(I, 1);
    const thr = [], drives = [], RCS_MUL = rcsMul();
    live.forEach(p => {
      const d = PD(p);
      if (roleOf(p.t) === 'rcs') {
        const rx = p.x + 0.5 - com.x, ry = p.y + 0.5 - com.y;   // designed thrusters (rcsDir) push only where they have ports
        for (let r = 0; r < 4; r++) { const [ux, uy] = DIRS[r], F = (d.rcsDir ? d.rcsDir[EXH[r]] : d.rcs) * RCS_MUL, ok = F > 0 && open(p.x - ux, p.y - uy); thr.push({ p, r, ux, uy, F, ok, rx, ry, fx: ux * F, fy: uy * F, tq: rx * uy * F - ry * ux * F }); }
      } else if (roleOf(p.t) === 'drive') {
        // Taylor: a drive can face any way. Facing forward it's a main drive (the throttle); turned, it pushes that way
        // under the flight computer like a big thruster: a brake (facing back) or a sideways shove. Its exhaust needs open space.
        const o = (p.o | 0) & 3, [ux, uy] = DIRS[o], ok = driveOpen(p, d, o, open);
        const rx = p.x + d.w / 2 - com.x, ry = p.y + d.h / 2 - com.y, F = d.thrust * DRIVE_MUL;
        if (!o) drives.push({ p, ok, F: d.thrust, ry, drive: true, fx: F, fy: 0, tq: -ry * F, rx });
        else thr.push({ p, r: o, ux, uy, F, ok, rx, ry, fx: ux * F, fy: uy * F, tq: rx * uy * F - ry * ux * F, side: true });
      }
    });
    const T = drives.filter(q => q.ok).reduce((a, q) => a + q.F, 0);
    const off = T ? drives.filter(q => q.ok).reduce((a, q) => a + q.F * q.ry, 0) / T : 0;   // + = push line below (starboard of) the COM
    const rg = Math.sqrt(I / Math.max(M, 1)) || 1;                                         // radius of gyration: makes twist comparable to force
    const act = thr.filter(q => q.ok).concat(drives.filter(q => q.ok).map(q => Object.assign({}, q, { F: q.fx }))).concat((extra || []).map(e => Object.assign({ p: null, F: e.F || Math.hypot(e.fx || 0, e.fy || 0) || 1, fx: 0, fy: 0, tq: 0 }, e)));
    // normal matrix for the solver: weight twist harder than force so the computer keeps the ship from spinning first
    const wT = 8 / rg, n = act.length, G = new Float64Array(n * n);
    for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) G[i * n + j] = act[i].fx * act[j].fx + act[i].fy * act[j].fy + wT * wT * act[i].tq * act[j].tq;
    for (let i = 0; i < n; i++) G[i * n + i] += 1e-3 * act[i].F * act[i].F;   // tiny fuel cost: no thrusters fighting each other
    const nonDrive = act.filter(q => !q.drive);
    const thrTurns = nonDrive.some(q => q.tq > 1e-3) && nonDrive.some(q => q.tq < -1e-3);   // can turn both ways without the drives
    const m = { M, com, I, rg, thr, act, drives, T, off, wT, G, thrTurns, u: new Float64Array(n), ub: new Float64Array(n).fill(1), Fsum: act.reduce((a, q) => a + Math.hypot(q.fx, q.fy), 0) };   // translation only (a gyro adds none)
    const gi = new Map(); m.grp = act.map(q => q.p && roleOf(q.p.t) === 'rcs' ? (gi.has(q.p) ? gi.get(q.p) : (gi.set(q.p, gi.size), gi.size - 1)) : -1); m.nGrp = gi.size;
    m.caps = caps(m);
    return m;
  }

  // the cells a drive vents into, for facing o (0 forward: out the left; 1 starboard: out the top; 2 back: out the right; 3 port: out the bottom)
  function driveOpen(p, d, o, open) {
    for (let k = 0; k < (o & 1 ? d.w : d.h); k++) {
      const [x, y] = o === 0 ? [p.x - 1, p.y + k] : o === 2 ? [p.x + d.w, p.y + k] : o === 1 ? [p.x + k, p.y - 1] : [p.x + k, p.y + d.h];
      if (!open(x, y)) return false;
    }
    return true;
  }
  // throttles u (0..1) that come closest to the wanted force (fx, fy) and twist tq
  function allocate(m, fx, fy, tq, iters) {
    const n = m.act.length, u = m.u, G = m.G, w2 = m.wT * m.wT;
    if (!n) return { fx: 0, fy: 0, tq: 0, use: 0 };
    const h = new Float64Array(n);
    for (let i = 0; i < n; i++) { const q = m.act[i]; h[i] = q.fx * fx + q.fy * fy + w2 * q.tq * tq; }
    for (let it = 0; it < (iters || 12); it++) for (let i = 0; i < n; i++) {   // projected Gauss-Seidel
      let g = -h[i]; for (let j = 0; j < n; j++) g += G[i * n + j] * u[j];
      u[i] = Math.min(m.ub[i], Math.max(0, u[i] - g / G[i * n + i]));
    }
    if (m.nGrp) {   // one thruster's nozzles share its thrust: throttles across its sides add up to at most 1
      const sum = new Float64Array(m.nGrp);
      for (let i = 0; i < n; i++) if (m.grp[i] >= 0) sum[m.grp[i]] += u[i];
      for (let i = 0; i < n; i++) if (m.grp[i] >= 0 && sum[m.grp[i]] > 1) u[i] /= sum[m.grp[i]];
    }
    let ax = 0, ay = 0, at = 0, use = 0;
    for (let i = 0; i < n; i++) { const q = m.act[i]; ax += q.fx * u[i]; ay += q.fy * u[i]; at += q.tq * u[i]; use += u[i]; }
    return { fx: ax, fy: ay, tq: at, use: use / n };
  }

  // what this layout can do, flat out, with no twist left over (for the shipyard readout and the HUD buttons)
  function caps(m) {
    const big = m.Fsum * 4 + 1, out = {};
    const run = (k, fx, fy, tq) => { m.u.fill(0); const r = allocate(m, fx, fy, tq, 60); out[k] = r; };
    m.ub.fill(1);
    run('fwd', big, 0, 0); run('back', -big, 0, 0); run('port', 0, -big, 0); run('stbd', 0, big, 0);
    run('ccw', 0, 0, -big * m.rg); run('cw', 0, 0, big * m.rg);
    m.u.fill(0);
    const acc = F => F / m.M * K * 4;                       // m/s²
    const alpha = t => Math.abs(t) / m.I * K;               // rad/s²
    return {
      fwd: acc(Math.max(0, out.fwd.fx)), back: acc(Math.max(0, -out.back.fx)),
      port: acc(Math.max(0, -out.port.fy)), stbd: acc(Math.max(0, out.stbd.fy)),
      turn: Math.min(alpha(out.ccw.tq), alpha(out.cw.tq)), turnCcw: alpha(out.ccw.tq), turnCw: alpha(out.cw.tq),
      driveAcc: acc(Math.max(0, out.fwd.fx)),                // straight-line push the computer can hold: drives (eased off if unbalanced) + forward thrusters
      driveRaw: acc(m.T * DRIVE_MUL)                         // every drive flat out
    };
  }

  // best push direction for a thruster at (x, y): away from an open side, preferring port/starboard (turning), then back (braking)
  function autoDir(x, y, open, com) {
    const pref = com && y + 0.5 < com.y ? [1, 3, 2, 0] : [3, 1, 2, 0];
    for (const r of pref) { const [ux, uy] = DIRS[r]; if (open(x - ux, y - uy)) return r; }
    return 2;
  }
  // gyro and pod-thruster actuators for a ship: gyros always; pod thrusters only once the pod is flying alone
  function extras(gyros, podF, alone, rg) {
    const out = [];
    if (gyros) { out.push({ tq: gyros * HELM.MODS.gyro.tq, F: gyros * HELM.MODS.gyro.tq / Math.max(1, rg) }, { tq: -gyros * HELM.MODS.gyro.tq, F: gyros * HELM.MODS.gyro.tq / Math.max(1, rg) }); }
    if (alone && podF) for (const [ux, uy] of DIRS) out.push({ fx: ux * podF, fy: uy * podF, F: podF, pod: true });   // pod: true -> runs off the pod battery
    return out;
  }
  return { DIRS, DIR_NAME, get RCS_MUL() { return rcsMul(); }, DRIVE_TRIM, DRIVE_MUL, K, model, allocate, caps, autoDir, extras, driveOpen };
})();
