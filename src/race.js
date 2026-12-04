// ======================= RACE: a time-trial track (Taylor Dec 3: "Build a race track. I like Laguna Seca. Test the ships on it.")
// Spliced into the duel <script> right after src/duel.js by tools/build.py, so it shares D, steer(), draw() and the rest.
// The track is a closed centre line (control points in metres, smoothed), TUNING.race.scale times life size, TUNING.race.width tiles wide.
// Laps run through numbered gates in order; a gate only counts while you are on the track, so cutting across doesn't pay.
// Autopilot in a race is a racing driver: it follows the centre line, brakes for each turn and floors it on the straights.
const RACE = (() => {
  // Modelled on WeatherTech Raceway Laguna Seca (anticlockwise, 11 turns): front straight with the turn 1 kink, the Andretti hairpin,
  // turns 3 to 6, the climb up the Rahal straight, the Corkscrew (left then right), the turn 9 sweeper, turn 10 and the turn 11 hairpin.
  // x east, y south, metres. An approximation drawn for this game, not survey data.
  const CTRL = [
    [0, 0], [300, 0], [600, 0],                                       // front straight, start/finish at [0,0]
    [700, -10], [790, -40],                                           // T1 kink
    [860, -70], [900, -120], [895, -180], [850, -215], [790, -215],   // T2 Andretti hairpin
    [730, -215], [690, -235], [670, -280],                            // T3
    [670, -330], [690, -370], [740, -385],                            // T4
    [800, -395], [840, -430], [845, -490],                            // T5
    [840, -560], [820, -620], [770, -650], [700, -655],               // T6 onto the Rahal straight
    [500, -650], [300, -640],                                         // Rahal straight (the climb)
    [220, -635], [180, -610], [170, -570],                            // T8 Corkscrew: left...
    [160, -530], [130, -505], [90, -500],                             // T8A: ...then right
    [20, -490], [-40, -450], [-70, -380], [-75, -300],                // T9 Rainey curve
    [-85, -240], [-120, -200], [-170, -185],                          // T10
    [-230, -170], [-270, -130], [-275, -70], [-245, -20], [-180, 0], [-100, 0]   // T11 hairpin onto the straight
  ];
  const LABELS = [[4, 'T1'], [7, 'T2 ANDRETTI'], [11, 'T3'], [14, 'T4'], [17, 'T5'], [20, 'T6'], [23, 'RAHAL STRAIGHT'], [26, 'T8 CORKSCREW'], [33, 'T9'], [36, 'T10'], [40, 'T11']];
  const GATES = 16, STEP = 2;   // gates per lap; centre-line spacing in tiles
  let T = null;
  function build() {
    const R = TUNING.race, k = R.scale / M_PER_TILE, P = CTRL.map(([x, y]) => [x * k, y * k]), n = P.length, raw = [];
    for (let i = 0; i < n; i++) {   // closed Catmull-Rom through the control points
      const p0 = P[(i - 1 + n) % n], p1 = P[i], p2 = P[(i + 1) % n], p3 = P[(i + 2) % n];
      const seg = Math.max(2, Math.ceil(Math.hypot(p2[0] - p1[0], p2[1] - p1[1]) / 0.5));
      for (let j = 0; j < seg; j++) { const t = j / seg, t2 = t * t, t3 = t2 * t;
        const f = (a, b, c, d) => 0.5 * (2 * b + (-a + c) * t + (2 * a - 5 * b + 4 * c - d) * t2 + (-a + 3 * b - 3 * c + d) * t3);
        raw.push([f(p0[0], p1[0], p2[0], p3[0]), f(p0[1], p1[1], p2[1], p3[1]), i]); }
    }
    let L = 0; const cum = [0]; for (let i = 1; i <= raw.length; i++) { const a = raw[i - 1], b = raw[i % raw.length]; L += Math.hypot(b[0] - a[0], b[1] - a[1]); cum.push(L); }
    const N = Math.round(L / STEP), pts = []; let j = 0;
    for (let i = 0; i < N; i++) {   // resample at even spacing
      const s = i * L / N; while (cum[j + 1] < s) j++;
      const a = raw[j], b = raw[(j + 1) % raw.length], u = (s - cum[j]) / ((cum[j + 1] - cum[j]) || 1);
      pts.push({ x: a[0] + (b[0] - a[0]) * u, y: a[1] + (b[1] - a[1]) * u, c: a[2] });
    }
    const ds = L / N;
    pts.forEach((p, i) => { const a = pts[(i - 1 + N) % N], b = pts[(i + 1) % N], tx = b.x - a.x, ty = b.y - a.y, l = Math.hypot(tx, ty) || 1; p.tx = tx / l; p.ty = ty / l; p.nx = -p.ty; p.ny = p.tx; });
    pts.forEach((p, i) => { const a = pts[(i - 3 + N) % N], b = pts[(i + 3) % N]; const da = angNorm(Math.atan2(b.ty, b.tx) - Math.atan2(a.ty, a.tx)); p.k = da / (6 * ds); });   // curvature, 1/tiles (+ = right turn on screen)
    const gates = []; for (let g = 0; g < GATES; g++) gates.push(Math.round(g * N / GATES) % N);
    const labels = LABELS.map(([ci, t]) => { const i = pts.findIndex(p => p.c === ci); return { i, t }; });
    T = { pts, N, L, ds, gates, labels, key: R.scale + ':' + R.width };
    return T;
  }
  const track = () => (T && T.key === TUNING.race.scale + ':' + TUNING.race.width ? T : build());
  function nearest(x, y, from) {   // closest centre-line point, searching near the last one (or everywhere)
    const t = track(); let best = -1, bd = Infinity;
    const scan = i => { const p = t.pts[i], d = (p.x - x) ** 2 + (p.y - y) ** 2; if (d < bd) { bd = d; best = i; } };
    if (from == null) for (let i = 0; i < t.N; i++) scan(i);
    else { for (let k = -30; k <= 120; k++) scan(((from + k) % t.N + t.N) % t.N); if (Math.sqrt(bd) > TUNING.race.width * 2) return nearest(x, y); }
    return { i: best, d: Math.sqrt(bd) };
  }
  // ---- the racing driver's speed plan for one ship: how fast it can take each point of the track
  function plan(sh) {
    const t = track(), c = sh.st.fm.caps, R = TUNING.race;
    const aLat = Math.max(0.5, Math.min(c.port, c.stbd) / M_PER_TILE) * R.driverGrip;    // tiles/s², what grip can hold
    const aBr = Math.max(0.5, Math.max(c.back, c.fwd * 0.6) / M_PER_TILE) * R.driverBrake;   // tiles/s²: brake thrusters, or flip and burn
    const wmax = 2.6 * (0.85 + 0.03 * (crewSkill(sh, 'pilot') || 3)) * TUNING.flight.spinCapMul * 0.8;
    const v = t.pts.map(p => { const k = Math.abs(p.k) + 1e-6; return Math.min(Math.sqrt(aLat / k), wmax / k, 2000); });
    for (let pass = 0; pass < 2; pass++) for (let i = t.N - 1; i >= 0; i--) { const nx = v[(i + 1) % t.N]; v[i] = Math.min(v[i], Math.sqrt(nx * nx + 2 * aBr * t.ds)); }
    return { v, aLat, aBr };
  }
  // ---- per-frame driving (autopilot) and lap keeping
  function drive(sh, dt) {
    const Rc = D.race, t = track(), P = Rc.plan || (Rc.plan = plan(sh)), I = D.input;
    const v = Math.hypot(sh.vel.x, sh.vel.y), i = Rc.idx;
    const look = Math.max(6, v * TUNING.race.driverLook) / t.ds, aim = t.pts[Math.round(i + look) % t.N];
    const vReq = P.v[Math.round(i + Math.max(1, v * 0.15 / t.ds)) % t.N];
    const a = Math.atan2(aim.y - sh.pos.y, aim.x - sh.pos.x), hx = Math.cos(sh.head), hy = Math.sin(sh.head);
    // the velocity we want: toward the aim point at the planned speed. What's missing is the push to make.
    const ex = Math.cos(a) * vReq - sh.vel.x, ey = Math.sin(a) * vReq - sh.vel.y, e = Math.hypot(ex, ey);
    const along = ex * hx + ey * hy, slip = v > 1 ? Math.acos(clamp((sh.vel.x * hx + sh.vel.y * hy) / v, -1, 1)) : 0;
    I.turn = 0; I.strafe = 0; I.boost = false; I.thrust = 0;
    if (along < -1 && slip < 0.8 && Math.abs(ex * -hy + ey * hx) < -along) { I.dir = { a, m: 0.001 }; I.thrust = -1; }   // brakes, nose still swinging into the turn
    else if (e > Math.max(2, v * 0.2)) I.dir = { a: Math.atan2(ey, ex), m: 1 };   // way off: point the drives where the push is needed (flip and burn to slow down)
    else I.dir = { a, m: v < vReq * 0.97 ? 1 : 0.001 };                            // on the line: floor it or hold
    Rc.drove = true;
  }
  function frame(dt) {   // before steer(): autopilot drives; lap keeping runs every frame on the race clock
    const Rc = D.race, me = D.me; if (!Rc || me.dead) return;
    if (me.orders.helm !== 'pilot') drive(me, dt);
    else if (Rc.drove) { Rc.drove = false; Object.assign(D.input, { turn: 0, thrust: 0, strafe: 0, boost: false, dir: null }); }
    const t = track(), n = nearest(me.pos.x, me.pos.y, Rc.idx), prev = Rc.idx; Rc.idx = n.i;
    const off = n.d > TUNING.race.width / 2;
    if (off !== Rc.off) { Rc.off = off; }
    if (off && Rc.lapT0 != null) Rc.offT += dt;
    const fwd = ((n.i - prev) % t.N + t.N) % t.N, crossed = g => fwd > 0 && fwd < t.N / 2 && ((g - prev + t.N) % t.N) > 0 && ((g - prev + t.N) % t.N) <= fwd;
    if (crossed(0)) {   // the start/finish line
      if (Rc.lapT0 != null) {
        const lapT = D.clock - Rc.lapT0, clean = Rc.next === GATES;
        if (clean) { Rc.laps.push({ t: lapT, off: Rc.offT }); Rc.last = lapT; if (Rc.best == null || lapT < Rc.best) { Rc.best = lapT; log('Lap ' + Rc.laps.length + ': ' + fmtLap(lapT) + ' · best lap.', 'good'); } else log('Lap ' + Rc.laps.length + ': ' + fmtLap(lapT) + '.', 'sys'); }
        else log('Lap not counted: you missed gate ' + Rc.next + ' (cut the track). Go round again.', 'bad');
      }
      Rc.lapT0 = D.clock; Rc.next = 1; Rc.offT = 0;
    }
    else if (Rc.lapT0 != null && Rc.next < GATES && crossed(t.gates[Rc.next]) && !off) Rc.next++;
  }
  const fmtLap = s => Math.floor(s / 60) + ':' + (s % 60).toFixed(1).padStart(4, '0');
  function start() {   // called at the end of startDuel when the picked opponent is the track
    const me = D.me, them = D.them, t = track(), p0 = t.pts[t.N - Math.round(30 / t.ds)];
    them.fled = true; them.pos = { x: 0, y: 1e6 }; D.ships = [me];   // no opponent: just you and the clock
    D.home = null; D.noStation = true;
    me.pos = { x: p0.x, y: p0.y }; me.head = Math.atan2(p0.ty, p0.tx); me.vel = { x: 0, y: 0 };
    D.race = { idx: t.N - Math.round(30 / t.ds), next: 0, lapT0: null, laps: [], best: null, last: null, off: false, offT: 0, plan: null, drove: false };
    D.cam.mode = 'me'; D.cam.ppt = 3; D.cam.x = me.pos.x; D.cam.y = me.pos.y; D.cam.prevT = null;
    D.log = []; log('Laguna Seca. Cross the line to start the clock. Laps count when you go through every gate on the track. Autopilot drives the racing line.', 'sys');
    dEl('d-title').textContent = 'Race · Laguna Seca'; dEl('duel').classList.add('racing');
    renderHud(); renderLog();
  }
  function stop() { const el = dEl('duel'); if (el) el.classList.remove('racing'); }
  function drawTrack(c, S, ppt, w, h) {
    const t = track(), W = TUNING.race.width, P = t.pts, Rc = D.race;
    const path = off => { c.beginPath(); P.forEach((p, i) => { const [x, y] = S(p.x + p.nx * off, p.y + p.ny * off); i ? c.lineTo(x, y) : c.moveTo(x, y); }); c.closePath(); };
    c.lineJoin = 'round';
    path(0); c.strokeStyle = 'rgba(70,78,92,0.35)'; c.lineWidth = W * ppt; c.stroke();                       // tarmac
    c.lineWidth = Math.max(1.5, ppt * 0.8); c.setLineDash([Math.max(4, 3 * ppt), Math.max(4, 3 * ppt)]);
    for (const s of [-1, 1]) { path(s * W / 2); c.strokeStyle = 'rgba(232,90,70,0.8)'; c.stroke(); }          // kerbs
    c.setLineDash([]); path(0); c.strokeStyle = 'rgba(200,210,225,0.12)'; c.lineWidth = 1; c.stroke();
    t.gates.forEach((gi, g) => {   // gates: start/finish chequered, the next one lit
      const p = P[gi], [ax, ay] = S(p.x + p.nx * W / 2, p.y + p.ny * W / 2), [bx, by] = S(p.x - p.nx * W / 2, p.y - p.ny * W / 2);
      c.strokeStyle = g === 0 ? '#e6e9ee' : Rc && g === Rc.next % GATES ? '#40e0c8' : 'rgba(64,224,200,0.25)'; c.lineWidth = g === 0 ? Math.max(3, ppt * 1.5) : 2;
      if (g === 0) c.setLineDash([Math.max(3, ppt * 1.5), Math.max(3, ppt * 1.5)]);
      c.beginPath(); c.moveTo(ax, ay); c.lineTo(bx, by); c.stroke(); c.setLineDash([]);
    });
    if (ppt > 0.6) { c.font = '600 12px "IBM Plex Mono", monospace'; c.fillStyle = 'rgba(232,176,58,0.75)'; c.textAlign = 'center';
      t.labels.forEach(l => { const p = P[l.i], side = p.k > 0 ? -1 : 1, [x, y] = S(p.x + p.nx * side * (W * 0.5 + 18), p.y + p.ny * side * (W * 0.5 + 18)); if (x > -80 && x < w + 80 && y > -20 && y < h + 20) c.fillText(l.t, x, y); });
      c.textAlign = 'start'; }
  }
  function drawHud(c, w, h) {
    const Rc = D.race; if (!Rc) return;
    const now = Rc.lapT0 != null ? D.clock - Rc.lapT0 : null;
    const txt = (Rc.lapT0 == null ? 'CROSS THE LINE TO START' : 'LAP ' + (Rc.laps.length + 1) + ' · ' + fmtLap(now) + ' · GATE ' + Rc.next + '/' + GATES)
      + (Rc.last != null ? ' · LAST ' + fmtLap(Rc.last) : '') + (Rc.best != null ? ' · BEST ' + fmtLap(Rc.best) : '');
    c.font = '600 13px "IBM Plex Mono", monospace'; c.textAlign = 'center';
    c.fillStyle = 'rgba(4,6,10,0.7)'; const tw = c.measureText(txt).width; c.fillRect(w / 2 - tw / 2 - 8, h - 96, tw + 16, 20);
    c.fillStyle = '#e8b03a'; c.fillText(txt, w / 2, h - 81);
    if (Rc.off && Rc.lapT0 != null) { c.fillStyle = (D.clock * 3 | 0) % 2 ? '#ff5a4a' : '#ff9b8f'; c.fillText('OFF TRACK: gates don’t count out here', w / 2, h - 104); }
    c.textAlign = 'start';
  }
  // ---- test bench: drive one ship round the track with the race autopilot, no drawing. Returns lap times.
  function bench(design, laps, maxSecs) {
    setDesign(centred(design)); OPPONENTS.race.f = () => tug(); startDuel('race');
    const me = D.me; me.orders.helm = 'auto'; me.crew = aiCrew(me, 6); me.st = shipStats(me); D.race.plan = null; D.speed = 1;
    const dt = 1 / 30; let top = 0;
    for (let i = 0; i < (maxSecs || 600) / dt && D.race.laps.length < (laps || 2) && !D.over; i++) {
      D.clock += dt; frame(dt); steer(me, dt); D.acc += dt; while (D.acc >= TICK && !D.over) { D.acc -= TICK; combatTick(); }
      top = Math.max(top, Math.hypot(me.vel.x, me.vel.y));
    }
    const R = D.race, out = { laps: R.laps.map(l => +l.t.toFixed(1)), off: R.laps.map(l => +l.off.toFixed(1)), best: R.best && +R.best.toFixed(1), top: Math.round(top * M_PER_TILE), dead: me.dead, gate: R.next, fuel: Math.round(me.fuel), heat: Math.round(me.heat || 0) };
    D.over = { kind: 'draw' }; stop(); dEl('duel').hidden = true; return out;
  }
  return { track, plan, frame, start, stop, drawTrack, drawHud, bench, fmtLap, GATES };
})();
OPPONENTS.race = { n: 'Race track · Laguna Seca', d: 'No opponent: a time trial round an 11-turn track modelled on Laguna Seca, Corkscrew and all. Autopilot drives the racing line.', race: true, f: () => tug() };
