// ======================= SHIP TESTER (Taylor Dec 4: "a ship tester. Opens to a testing area with fixed edges...")
// Spliced into the duel <script> after race.js and tutorial.js by tools/build.py, so it shares D, steer(), combatTick() and the rest.
// The area: walls round the Laguna Seca track (TUNING.tester.margin tiles of space past it). You start on the left edge.
// One Raider sits in the top right corner and two in the bottom right, asleep: a group wakes when you hit one of its ships.
// Nothing here touches your career: no ammo or fuel used from the store, no XP, no losses. Reset puts everything back.
// Auto test: your ship on autopilot fights each ship on LADDER in turn, then runs timed laps of the track.
const TESTER = (() => {
  const LADDER = ['raider', 'mirror'];   // Taylor: the ladder gets all-new ships, built with him one at a time. Add their OPPONENTS keys here in order.
  let box = null;
  function area() {   // the walls, from the track's size
    if (box) return box;
    const t = RACE.track(), m = TUNING.tester.margin; let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
    t.pts.forEach(p => { x0 = Math.min(x0, p.x); y0 = Math.min(y0, p.y); x1 = Math.max(x1, p.x); y1 = Math.max(y1, p.y); });
    return (box = { x0: x0 - m, y0: y0 - m, x1: x1 + m, y1: y1 + m });
  }
  // a fresh D with you and the given opponents (OPPONENTS keys), like startDuel without the career parts
  function makeD(keys, autoCrew) {
    const me = buildShip({ parts: state.parts, blocks: blockList() }, 'You', 0);
    const foes = keys.map(k => { const o = OPPONENTS[k], s = buildShip(o.f(), o.n, 1); s.orders = { range: 'long', flee: 0, priority: 'weap', helm: 'auto' }; s.oppKey = k; s.lock = 0; return s; });
    const keep = D && D.me && D.me.orders ? D.me.orders : null;
    me.orders.range = 'long'; me.orders.helm = 'pilot'; me.orders.apGuns = apGunsSaved(); if (keep && !autoCrew) me.orders = Object.assign({}, keep);
    me.pos = { x: 0, y: 0 }; me.head = 0; me.locking = false; me.lock = 0;
    D = { me, them: foes[0], ships: [me, ...foes], wrecks: [], ejectT: -1, home: null, oppKey: keys[0], xp: null, T: 0, clock: 0, acc: 0, speed: 1, shots: [], parts: [], log: [], frames: [],
      lost: [[], []], pendingShots: [], proj: [], msl: [], volley: [], mouse: null, input: { turn: 0, thrust: 0, strafe: 0, boost: false }, over: null, replay: null, cam: { x: 0, y: 0, ppt: 2, mode: 'me' }, xray: false, pending: [],
      auto: autoCrew ? { 1: true, 2: true, 3: true } : groupAutoSaved(), test: { auto: !!autoCrew } };
    if (autoCrew) { me.orders = { range: 'long', flee: 0, priority: 'weap', helm: 'auto' }; me.crew = aiCrew(me, TUNING.tester.crewSkill); me.crewAll = []; me.crewExtra = {}; }
    else { const roster = loadCrew(); hireForSeats(me, roster); const seated = seatCrew(me, roster); me.crew = seated.crew; me.crewAll = seated.all; me.crewExtra = seated.extra; }
    foes.forEach(f => { f.crew = aiCrew(f, AI_SKILL[f.oppKey]); f.crewAll = []; f.crewExtra = {}; });
    for (const sh of D.ships) { sh.st = shipStats(sh); sh.battery = sh.st.store; sh.shield = sh.st.shieldMax; }   // full ammo and fuel: buildShip fills them, and the store isn't asked
    D.crewNews = null; D.salv = null; D.net = null; D.noStation = true; D.career = false; D.design = state.parts.map(p => p.t); D.lostParts = null; D.flares = [];
    return { me, foes };
  }
  const sig = sh => sh.parts.reduce((a, p) => a + (p.alive ? p.hp : 0), 0) + (sh.shield || 0);   // drops when it is hit
  // ---- the test area ----
  function start() {
    const { me, foes } = makeD(['raider', 'raider', 'raider']), b = area(), cy = (b.y0 + b.y1) / 2;
    me.pos = { x: b.x0 + 120, y: cy }; me.head = 0;
    const spots = [[b.x1 - 150, b.y0 + 150, 'top right'], [b.x1 - 150, b.y1 - 150, 'bottom right'], [b.x1 - 210, b.y1 - 200, 'bottom right']];
    foes.forEach((f, i) => { const [x, y, at] = spots[i]; f.pos = { x, y }; f.head = Math.atan2(cy - y, b.x0 - x); f.asleep = true; f.group = i ? 2 : 1; f.at = at; f.sig = sig(f); });
    D.race = { idx: null, next: 0, lapT0: null, laps: [], best: null, last: null, off: true, offT: 0, plan: null, drove: false };   // the track counts laps here too
    for (const sh of D.ships) bakeSkin(sh);
    if (!STATION.canvas) bakeStation();
    const el = dEl('duel'); el.hidden = false; el.classList.add('testing'); RACE.stop();
    dEl('d-result').hidden = true; dEl('d-replay').hidden = true; dEl('d-controls').hidden = false; dEl('d-pick').hidden = true;
    if (dEl('d-leave')) dEl('d-leave').hidden = true; if (dEl('d-hold')) { dEl('d-hold').hidden = true; dEl('d-holdp').hidden = true; }
    dEl('d-title').textContent = 'Ship tester';
    D.cam.x = me.pos.x; D.cam.y = me.pos.y; D.cam.ppt = 2;
    setSpeed(1); renderOrders(); renderHud(); renderLog();
    log('Ship tester. Walls all round; the race track is in the middle (laps count). One Raider sleeps in the top right corner, two in the bottom right. A group wakes when you hit it. Reset puts everything back.', 'sys');
    if (!D.raf) D.raf = requestAnimationFrame(loop);
  }
  function wake(g) {
    const grp = D.ships.filter(s => s.side === 1 && s.group === g && s.asleep); if (!grp.length) return;
    grp.forEach(s => { s.asleep = false; }); log((grp.length > 1 ? 'The ' + grp.length + ' Raiders' : 'The Raider') + ' in the ' + grp[0].at + ' corner ' + (grp.length > 1 ? 'wake' : 'wakes') + ' up and ' + (grp.length > 1 ? 'come' : 'comes') + ' for you.', 'bad');
  }
  // A hit wakes its group: a drop in hull or shield since the last look. Looked at every frame (shells, missiles) and right after
  // the ships fire each tick, before engineers and shields patch it back up; tick() then takes the patched value as the new normal.
  function hits() { if (!D || !D.test || D.test.auto) return; for (const sh of D.ships) if (sh.side === 1 && sh.asleep) { const s = sig(sh); if (s < sh.sig - 0.01) wake(sh.group); sh.sig = s; } }
  function retarget() {   // you lock the enemy in D.them: the nearest living one, kept while you're locked or locking
    const me = D.me, live = D.ships.filter(s => s.side === 1 && !s.dead && !s.fled); if (!live.length) return;
    const near = live.reduce((a, s) => (dist(me, s) < dist(me, a) ? s : a));
    const cur = D.them, gone = !cur || cur.dead || cur.fled;
    if (near === cur || (!gone && (me.lock >= 1 || me.locking || cur.picked))) return;   // your own pick stays until it's gone
    D.them = near; me.lock = 0; me.locking = false;
    D.ships = [me, near, ...D.ships.filter(s => s !== me && s !== near)];   // the target is ships[1] (shot effects look there)
  }
  function tick() {   // every combat tick in the test area, instead of the fight's end checks
    if (D.test.auto) return;
    for (const sh of D.ships) {
      if (sh.side !== 1) continue;
      if (sh.isPod && !sh.fled) { sh.fled = true; sh.pos = { x: 1e6, y: 1e6 }; }   // an enemy pod is out of the test
      if (sh.asleep) sh.sig = sig(sh);
    }
    if (!D.ships.some(s => s.side === 1 && !s.dead && !s.fled) && !D.test.clear) { D.test.clear = true; log('All three Raiders are down. Reset brings them back.', 'good'); }
    retarget();
    if ((D.me.dead || D.me.isPod) && !D.test.down) { D.test.down = true; log('Your ship is lost. Tap Reset to start again.', 'bad'); }
  }
  function frame() {   // the walls: nothing flies through them
    hits(); const b = area();
    for (const sh of D.ships.concat(D.wrecks)) {
      if (sh.fled) continue;
      if (sh.pos.x < b.x0) { sh.pos.x = b.x0; if (sh.vel.x < 0) sh.vel.x = 0; } else if (sh.pos.x > b.x1) { sh.pos.x = b.x1; if (sh.vel.x > 0) sh.vel.x = 0; }
      if (sh.pos.y < b.y0) { sh.pos.y = b.y0; if (sh.vel.y < 0) sh.vel.y = 0; } else if (sh.pos.y > b.y1) { sh.pos.y = b.y1; if (sh.vel.y > 0) sh.vel.y = 0; }
    }
  }
  function drawWorld(c, S) {
    const b = area(), [ax, ay] = S(b.x0, b.y0), [bx, by] = S(b.x1, b.y1);
    c.save(); c.strokeStyle = 'rgba(255,90,74,0.7)'; c.lineWidth = 3; c.setLineDash([14, 10]); c.strokeRect(ax, ay, bx - ax, by - ay); c.restore();
  }
  // ---- Auto test ----
  const step = dt => { D.clock += dt; if (D.race) RACE.frame(dt); D.ships.forEach(sh => steer(sh, dt)); D.wrecks.forEach(sh => steer(sh, dt)); stepProj(dt); stepMissiles(dt); stepVolley(); D.acc += dt; while (D.acc >= TICK) { D.acc -= TICK; combatTick(); } };
  const later = () => new Promise(r => setTimeout(r, 0));
  const hullOf = sh => { const a = sh.parts.reduce((s, p) => s + (p.max || 0), 0) || 1; return Math.round(100 * sh.parts.reduce((s, p) => s + (p.alive ? p.hp : 0), 0) / a); };
  async function fight(k) {
    const { me } = makeD([k], true), foe = D.them, dt = 1 / 30;
    me.pos = { x: 0, y: 0 }; me.head = 0; foe.pos = { x: TUNING.tester.startGap, y: 0 }; foe.head = Math.PI;
    let res = 'draw';
    for (let i = 0; i < TUNING.tester.fightSecs / dt; i++) {
      step(dt);
      const them = D.them;
      if (D.me.dead || D.me.isPod) { res = them.dead || them.isPod ? 'draw' : 'lost'; break; }
      if (them.dead || them.isPod || them.fled) { res = 'won'; break; }
      if (i % 300 === 299) await later();
    }
    return { name: OPPONENTS[k].n, res, secs: Math.round(D.T), hull: hullOf(me), theirs: hullOf(foe) };
  }
  async function laps() {
    makeD(['tug'], true); RACE.start(); RACE.stop(); D.race.plan = null; D.log = [];
    const me = D.me, dt = 1 / 30; let top = 0;
    for (let i = 0; i < TUNING.tester.lapSecs / dt && D.race.laps.length < TUNING.tester.laps && !me.dead; i++) {
      step(dt); top = Math.max(top, Math.hypot(me.vel.x, me.vel.y));
      if (i % 300 === 299) await later();
    }
    const R = D.race; return { laps: R.laps.map(l => +l.t.toFixed(1)), best: R.best, top: Math.round(top * M_PER_TILE) };
  }
  let running = false;
  function overlay() {
    let o = document.getElementById('tst-over');
    if (!o) {
      o = document.createElement('div'); o.id = 'tst-over'; o.hidden = true;
      o.innerHTML = '<div class="box" role="dialog" aria-label="Auto test"><h2>Auto test</h2><div class="st" id="tst-st"></div><div id="tst-rows"></div>'
        + '<div class="acts"><button class="btn" id="tst-copy" type="button">Copy results</button><button class="btn" id="tst-back" type="button">Back to the tester</button><button class="btn" id="tst-yard" type="button">Shipyard</button></div><textarea id="tst-out" readonly hidden></textarea></div>';
      document.body.appendChild(o);
      o.querySelector('#tst-back').addEventListener('click', () => { if (running) return; o.hidden = true; start(); });
      o.querySelector('#tst-yard').addEventListener('click', () => { if (running) return; o.hidden = true; dEl('duel').hidden = true; if (typeof renderTray === 'function') { renderTray(); render(); } });
      o.querySelector('#tst-copy').addEventListener('click', () => { const t = o.dataset.text || '', out = o.querySelector('#tst-out'); out.value = t; out.hidden = false; try { navigator.clipboard.writeText(t); } catch (_) { out.select(); } });
    }
    return o;
  }
  async function auto() {
    if (running) return; running = true;
    const o = overlay(), st = o.querySelector('#tst-st'), rows = o.querySelector('#tst-rows'), lines = [];
    o.hidden = false; dEl('duel').hidden = true; rows.innerHTML = ''; o.querySelectorAll('.acts button').forEach(b => { b.disabled = true; });
    const row = (a, cls, b) => { rows.insertAdjacentHTML('beforeend', '<div class="row"><b class="' + cls + '">' + a + '</b><span>' + b + '</span></div>'); };
    const t = s => Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0');
    let wins = 0;
    try {
      for (let i = 0; i < LADDER.length; i++) {
        st.textContent = 'Fight ' + (i + 1) + ' of ' + LADDER.length + ': vs ' + OPPONENTS[LADDER[i]].n + '…'; await later();
        const r = await fight(LADDER[i]); if (r.res === 'won') wins++;
        const txt = r.res === 'won' ? 'Won in ' + t(r.secs) + ', your hull ' + r.hull + '%' : r.res === 'lost' ? 'Lost after ' + t(r.secs) + ', theirs at ' + r.theirs + '%' : 'Draw after ' + t(r.secs) + ' (you ' + r.hull + '%, them ' + r.theirs + '%)';
        row((i + 1) + '. vs ' + r.name, r.res, txt); lines.push((i + 1) + '. vs ' + r.name + ': ' + txt);
      }
      st.textContent = 'Timing ' + TUNING.tester.laps + ' laps of Laguna Seca…'; await later();
      const L = await laps();
      const lt = L.best != null ? 'Best lap ' + RACE.fmtLap(L.best) + (L.laps.length > 1 ? ' (' + L.laps.map(x => RACE.fmtLap(x)).join(', ') + ')' : '') + ', top speed ' + L.top + ' m/s' : 'No clean lap in ' + TUNING.tester.lapSecs + ' s (top speed ' + L.top + ' m/s)';
      row('Track', L.best != null ? 'won' : 'lost', lt); lines.push('Track: ' + lt);
      st.textContent = 'Done. Won ' + wins + ' of ' + LADDER.length + ' fights. Autopilot flew your ship with a skill-' + TUNING.tester.crewSkill + ' crew, full ammo and fuel.';
    } catch (e) { st.textContent = 'Auto test stopped: ' + (e && e.message || e); }
    D.over = { kind: 'draw' };   // stop the last test ship; Back starts a fresh area
    o.dataset.text = 'DRIFT auto test · build ' + (typeof DRIFT_BUILD !== 'undefined' ? DRIFT_BUILD : '') + ' · ' + state.parts.length + ' parts\n' + lines.join('\n') + '\n' + st.textContent;
    running = false; o.querySelectorAll('.acts button').forEach(b => { b.disabled = false; });
  }
  dEl('d-treset').addEventListener('click', () => { if (D && D.test && !D.test.auto) start(); });
  dEl('d-tauto').addEventListener('click', () => { if (D && D.test) auto(); });
  return { start, tick, hits, frame, drawWorld, area, auto, LADDER, running: () => running };
})();
OPPONENTS.tester = { n: 'Ship tester', d: 'A walled test area round the race track. One Raider and a pair of Raiders sleep in the far corners until you hit them. Reset puts it all back. Auto test fights a ladder of ships and times your laps. Nothing here costs you anything.', f: () => raider(), tester: true };
