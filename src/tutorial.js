// ======================= TUTORIAL: the Wren loop (Taylor Dec 4; plan in ideas/2026-12-04-tutorial.md)
// Spliced into the duel <script> after src/duel.js and src/race.js by tools/build.py, so it shares D, startDuel(), draw() and the rest.
// A guided story that replaces First Flight: meet the Wren, launch from Taylor's Rest, fly to the rocks and mine, a Raider shows up,
// fight it, salvage the wreck, fly home and bank, refit in the yard (your pick: miners for guns, or two holds for missile racks),
// then fly again. One task card at a time with a ring on the button or place to use; every step has its own Skip.
// Lose during the trip and that step starts again with what you had when it began. It runs in Sandbox; Career is switched on at the end.
const TUT = (() => {
  const KEY = 'drift.tut';
  const touch = () => { try { return matchMedia('(pointer: coarse)').matches; } catch (_) { return false; } };
  const ROCK_AT = { x: 330, y: -40 };   // tiles from Taylor's Rest: about 1.3 km out
  const ORE_GOAL = 12;                  // tonnes to mine before the pirate shows up
  const SLOW = 100;                     // m/s: speed limit on the way to the rock, so letting go stops you near it
  let st = null;                        // { i: step index, carry: { ore, hold }, prevCareer }
  const load = () => { try { return JSON.parse(localStorage.getItem(KEY) || 'null'); } catch (_) { return null; } };
  const save = () => { try { if (st) localStorage.setItem(KEY, JSON.stringify(st)); else localStorage.removeItem(KEY); } catch (_) {} };
  const wrenIndex = () => Math.max(0, CLASS_SHIPS.findIndex(c => c.n === 'Wren'));
  const count = t => state.parts.filter(p => p.t === t).length;
  const inFlight = () => !!(D && D.tut && !dEl('duel').hidden && !D.over);
  const rock = () => D && D.rocks && D.rocks[0];
  const near = (a, x, y, r) => Math.hypot(a.pos.x - x, a.pos.y - y) < r;
  const ms = v => Math.round(v * M_PER_TILE);
  const mg = () => { const q = (D && D.me && !dEl('duel').hidden ? D.me.parts : state.parts).find(p => p.t === 'missile'); return (q && q.g) || 3; };   // the missiles' fire group

  // ---------- the steps ----------
  const STEPS = [
    { id: 'ship', where: 'yard', title: 'Meet the Wren',
      text: () => 'This is your ship. Two <b>guns</b> at the nose, two green <b>mining lasers</b>, two <b>salvagers</b>, four <b>cargo holds</b>, and the purple <b>pod</b> where your crew sits. Tap <b>Launch</b> to fly out of Taylor’s Rest.',
      ring: () => '#launch', launch: true, skip: () => startTrip(1) },
    { id: 'fly', where: 'flight', title: 'Fly to the rocks',
      text: () => (touch() ? 'Drag the <b>stick</b> (bottom left) the way you want to go.' : 'Steer with <b>W A S D</b> or the arrow keys.') + ' Head for the <b>marked rock</b>, about 1.3 km out, and let go a little before you get there.',
      ring: () => touch() ? '#d-stick' : null, world: () => rock() && { x: rock().x, y: rock().y, r: rock().r + 6, label: 'FLY HERE' },
      done: () => rock() && near(D.me, rock().x, rock().y, rock().r + 120),
      skip: () => { const R = rock(); D.me.pos = { x: R.x - R.r - D.me.radius - 6, y: R.y }; D.me.vel = { x: 0, y: 0 }; } },
    { id: 'mine', where: 'flight', title: 'Mine some ore',
      text: () => 'Slow down beside the rock: under <b>' + ms(MINE.relV) + ' m/s</b> and within <b>' + ms(MINE.reach) + ' m</b>, the lasers cut ore into your hold. ' + (touch() ? 'Let go of the stick and the auto brake slows you.' : 'Let go of the keys and the auto brake slows you.') + ' Get <b>' + ORE_GOAL + ' t</b>.',
      ring: () => '#d-spd', world: () => rock() && { x: rock().x, y: rock().y, r: rock().r + 6, label: Math.min(ORE_GOAL, Math.floor(ore())) + ' / ' + ORE_GOAL + ' t' },
      done: () => ore() >= ORE_GOAL, skip: () => addOre(ORE_GOAL - ore()) },
    { id: 'fight', where: 'flight', title: 'Pirate!',
      text: () => D && D.me.lock >= 1 ? 'Locked on. Now ' + (touch() ? 'tap <b>Fire G1</b>' : 'press <b>1</b> (or tap Fire G1)') + ' to shoot. Keep your nose toward it: guns only fire where they can see.'
        : 'A Raider is coming for your ore. ' + (touch() ? 'Tap <b>LOCK</b>' : 'Press <b>T</b> (or tap LOCK)') + ' once it’s within range, then fire group 1.',
      ring: () => D && D.me.lock >= 1 ? '#d-g1' : '#d-lockbtn', world: () => D && !D.them.dead && { x: D.them.pos.x, y: D.them.pos.y, r: D.them.radius + 6, label: 'RAIDER ' + ms(dist(D.me, D.them)) + ' m', col: '#ff6b6b' },
      enter: () => bringRaider(), done: () => D.them.dead, skip: () => killRaider() },
    { id: 'salvage', where: 'flight', title: 'Salvage the wreck',
      text: () => 'The Raider is a wreck, and it’s yours. Fly close: your salvager <b>beam</b> grabs it and the crew cuts parts into your hold. Cut at least one part.',
      world: () => D && { x: D.them.pos.x, y: D.them.pos.y, r: D.them.radius + 6, label: 'WRECK' },
      enter: () => { if (D.salv && !D.salv.wreckSaid) { D.salv.wreckSaid = true; log('The Raider is a wreck. Your salvager beam grabs it within ' + ms(SALV.beam) + ' m.', 'good'); if (dEl('d-leave')) dEl('d-leave').hidden = false; renderHold(); } },
      done: () => D.salv && D.salv.hold.length >= 1, skip: () => takePart() },
    { id: 'home', where: 'flight', title: 'Fly home and bank it',
      text: () => 'Take it home. Follow the green arrow to <b>Taylor’s Rest</b>: the ore sells and the parts go in your store. Or tap <b>Autopilot</b> and let the ship fly you there.',
      ring: () => '#d-helm', done: () => false,
      skip: () => { D.me.pos = { x: D.home.x, y: D.home.y }; D.me.vel = { x: 0, y: 0 }; } },
    { id: 'refit', where: 'yard', title: 'Make it yours',
      text: () => 'Change the fit. Pick one:<br>• Swap the 2 green <b>mining lasers</b> for <b>light guns</b> (4 guns), or<br>• Swap the 2 <b>cargo holds</b> next to them for <b>missile racks</b>.<br>Tap <b>Remove</b>, tap the parts, then <b>Place</b> the new ones from the Weapons tab.',
      ring: () => (count('miner') > 0 && count('cargo') > 2) ? '#mode-remove' : '#mode-place',   // on Remove until one whole pair is gone
      done: () => (count('miner') === 0 && count('lgun') >= 4) || count('missile') >= 2,
      skip: () => { const d = centred(classDesign(wrenIndex())); d.parts = d.parts.map(q => (Array.isArray(q) ? q[0] : q.t) === 'miner' ? (Array.isArray(q) ? ['lgun', q[1], q[2]] : { ...q, t: 'lgun' }) : q); setDesign(d); } },
    { id: 'again', where: 'yard', title: 'Fly again',
      text: () => 'Now try your new fit. Tap <b>Launch</b> and take on another Raider.' + (count('missile') ? ' Missiles have their own button: lock, then fire <b>G' + mg() + '</b>.' : ''),
      ring: () => '#launch', launch: true, skip: () => finish() },
    { id: 'again-fly', where: 'flight', title: 'Fly again',
      text: () => 'Lock on and fire. Feel the difference your refit made.' + (count('missile') ? ' Missiles: fire <b>G' + mg() + '</b>.' : ''),
      ring: () => D && D.me.lock >= 1 ? (count('missile') ? '#d-g' + mg() : '#d-g1') : '#d-lockbtn',   // the new weapon's button
      world: () => D && !D.them.dead && { x: D.them.pos.x, y: D.them.pos.y, r: D.them.radius + 6, label: 'RAIDER', col: '#ff6b6b' },
      done: () => D.them.dead, skip: () => killRaider() },
  ];
  const step = () => st && STEPS[st.i];

  // ---------- trip setup ----------
  const savedBrake = () => { try { return +(localStorage.getItem(AB_KEY) || 0) || 0; } catch (_) { return 0; } };
  function brake(v) {   // sets this flight's auto-brake and its slider; never saves
    autoBrake = v / 100; const a = dEl('d-ab'), t = dEl('d-abv'); if (a) a.value = v; if (t) t.textContent = v ? v + '%' : 'Off';
  }
  const tutBrake = () => { if (!savedBrake()) brake(100); };   // the cards say letting go slows you, even for someone who had it off
  const savedLimit = () => { try { return +(localStorage.getItem(LIM_KEY) || 0) || 0; } catch (_) { return 0; } };
  function limit(v) {   // this flight's speed limit and its slider; never saves
    speedLimit = v; const a = dEl('d-lim'), t = dEl('d-limv'); if (a) a.value = [10, 25, 50, 100, 150, 0].indexOf(v); if (t) t.textContent = v ? v + ' m/s' : 'Max';
  }
  const keepBrake = () => { try { if (!savedBrake()) localStorage.setItem(AB_KEY, 100); } catch (_) {} brake(savedBrake() || 100); };   // Taylor Dec 10: it stays on after the tutorial
  const ownFlight = () => { brake(savedBrake()); limit(savedLimit()); };
  function ore() { return D && D.salv ? oreTons(D.salv.ore) : 0; }
  function addOre(t) { if (!D.salv || t <= 0) return; D.salv.ore = D.salv.ore || {}; D.salv.ore.iron_ore = (D.salv.ore.iron_ore || 0) + t; D.salv.used += t; renderHold(); }
  function quietSalv() {   // a hold before any kill, so the lasers can mine (startSalvage talks about a wreck)
    const me = D.me, cap = me.parts.filter(p => p.alive && p.t === 'cargo').length * (PARTS.cargo.cargo || 20), tools = me.parts.filter(p => p.alive && p.t === 'salv' && SWITCH.ready(p)).length;
    D.salv = { cap, used: 0, tools, hold: [], cur: null, warned: {} };
  }
  function bringRaider() {   // it comes in from beyond the rocks, 1.2 km out
    const me = D.me, th = D.them; D.tut.hold = false; limit(savedLimit());   // full speed for the fight
    th.pos = { x: me.pos.x + 300, y: me.pos.y - 120 }; th.vel = { x: 0, y: 0 }; th.head = Math.atan2(me.pos.y - th.pos.y, me.pos.x - th.pos.x);
    log('Contact! A Raider is coming in fast. It wants your ore.', 'bad'); D.cam.mode = 'both'; renderOrders();
  }
  function killRaider() {
    const th = D.them; D.tut.hold = false;
    if (!th.dead) { if (dist(D.me, th) > 120) { th.pos = { x: D.me.pos.x + 60, y: D.me.pos.y }; th.vel = { x: 0, y: 0 }; } destroyPart(th, th.parts.findIndex(q => q.alive && HELM.isHelm(q.t)), D.me, null, []); th.dead = true; }
  }
  function takePart() {
    const th = D.them, p = th.parts.find(q => q.alive && WEAPON[q.t]) || th.parts.find(q => q.alive && q.t !== 'blk' && !HELM.isFrame(q.t));
    if (p) { p.alive = false; p.hp = 0; p.salvaged = true; rebuildGrid(th); D.salv.hold.push(p.t); D.salv.used += PD(p).w * PD(p).h * SALV.m3PerCell; renderHold(); }
  }
  function startTrip(i) {
    if (!st) return;
    st.i = i; save();
    try { if (matchMedia('(pointer: coarse)').matches && typeof goLandscape === 'function') goLandscape(); } catch (_) {}
    startDuel('raider');
    if (!D || dEl('duel').hidden) return;
    const me = D.me, th = D.them;
    D.tut = { hold: true }; tutBrake(); limit(i <= 2 && !savedLimit() ? SLOW : savedLimit());
    D.home = { x: 0, y: 0 }; me.pos = { x: HOME_R + me.radius + 6, y: 0 }; me.vel = { x: 0, y: 0 }; me.head = 0;
    const R = { x: ROCK_AT.x, y: ROCK_AT.y, r: 16, type: 'iron_ore', rich: 1.2, left: 400, pts: Array.from({ length: 9 }, (_, k) => 0.75 + 0.25 * Math.abs(Math.sin(k * 2.1))), rot: 0.4 };
    D.rocks = [R, { ...R, x: ROCK_AT.x + 70, y: ROCK_AT.y + 90, r: 11, left: 200, rot: 1.9 }, { ...R, x: ROCK_AT.x - 40, y: ROCK_AT.y - 110, r: 9, left: 150, rot: 3.1 }];
    th.pos = { x: 40000, y: 40000 }; th.vel = { x: 0, y: 0 };   // parked far off until the fight step
    quietSalv();
    const c = st.carry || {};
    if (i > 2 && c.ore) addOre(c.ore);
    if (i > 1) { me.pos = { x: R.x - R.r - me.radius - 6, y: R.y }; }
    if (i > 2 && ore() < ORE_GOAL) addOre(ORE_GOAL - ore());
    if (i === 3) bringRaider();
    if (i > 3) { th.pos = { x: me.pos.x + 60, y: me.pos.y }; killRaider(); }
    if (i > 4) { (c.hold && c.hold.length ? c.hold : ['lgun']).forEach(t => { D.salv.hold.push(t); D.salv.used += 5; }); }
    D.log = []; log('Taylor’s Rest. ' + (i <= 2 ? 'Rocks with iron ore about 1.3 km out.' : 'The tutorial picks up where you were.'), 'sys');
    dEl('d-title').textContent = 'Tutorial · ' + STEPS[i].title;
    D.cam.mode = 'me'; fitCamera(); renderHud(); renderLog(); renderHold();
    entered = -1; show();
  }
  function startAgain() {
    st.i = STEPS.findIndex(s => s.id === 'again-fly'); save();
    try { if (matchMedia('(pointer: coarse)').matches && typeof goLandscape === 'function') goLandscape(); } catch (_) {}
    startDuel('raider'); if (!D || dEl('duel').hidden) return;
    D.tut = { hold: false, again: true }; tutBrake(); limit(savedLimit()); dEl('d-title').textContent = 'Tutorial · Fly again';
    entered = -1; show();
  }

  // ---------- flow ----------
  let entered = -1;
  function tick() {   // every combat tick while a tutorial flight runs (hooked in combatTick)
    if (!st || !D.tut) return;
    const s = step(); if (!s || s.where !== 'flight') return;
    if (entered !== st.i) { entered = st.i; if (s.enter) s.enter(); show(); }
    if (!D.them.dead && D.salv && !D.over) mineTick();   // mining before any kill
    if (D.salv) st.carry = { ore: ore(), hold: D.salv.hold.slice() };
    if (s.done && s.done()) next();
  }
  function next() {
    if (!st) return;
    st.i++; save(); entered = -1;
    const s = step(); if (!s) return finish();
    if (s.where === 'flight' && D && D.tut) { dEl('d-title').textContent = 'Tutorial · ' + s.title; if (s.enter) { entered = st.i; s.enter(); } }
    show();
  }
  function onEnd(kind, why) {   // hooked at the top of endDuel; true = the tutorial took over
    if (!st || !D || !D.tut) return false;
    const s = step();
    if (s && s.id === 'home' && kind === 'won') { st.i = STEPS.findIndex(x => x.id === 'refit'); save(); D.tut = null; D.tutBanked = true; setTimeout(show, 50); return false; }   // banked: the normal result shows, then the refit card
    if (s && s.id === 'again-fly' && kind === 'won') { D.tut = null; finish(); return false; }
    if (kind === 'lost' || kind === 'draw' || kind === 'fled') {   // retry from the step that went wrong
      const i = st.i; D.over = { kind, why, T: D.T }; log(why, 'bad');
      card('That didn’t work out', esc(why) + '<br>Trying this step again with what you had when it started.', null);
      setTimeout(() => { if (!st) return; if (STEPS[i].id === 'again-fly') startAgain(); else startTrip(i); }, 2200);
      return true;
    }
    return false;
  }
  function finish() {
    const done = !!st; st = null; save(); career(true); keepBrake(); limit(savedLimit());
    try { if (typeof renderStatus === 'function') renderStatus(analyse()); } catch (_) {}
    card('Tutorial complete', 'You built, flew, mined, fought, salvaged, banked and refitted. <b>Career is on</b>: what you bank is yours to build with. Fly from the shipyard whenever you’re ready.<br><b>Auto-brake</b> stays on: let go and your ship slows down. To turn it off, tap <b>Flight</b> while flying and slide Auto-brake to Off.', null, true);
    return done;
  }
  function start() {   // from the start screen: replaces First Flight
    st = { i: 0, carry: {}, prevCareer: career() }; career(false); save();
    try { setDesign(centred(classDesign(wrenIndex()))); } catch (_) {}
    if (D && !dEl('duel').hidden) { try { dEl('d-back').click(); } catch (_) {} }
    entered = -1; show();
  }
  function quit() { if (!st) return; const pc = st.prevCareer; st = null; save(); career(pc); ownFlight(); hideCard(); }

  // ---------- the card and the ring ----------
  const css = `
.tut-card { position: fixed; z-index: 250; left: 50%; transform: translateX(-50%); width: min(440px, calc(100vw - 24px)); background: rgba(19,29,45,0.96); border: 1px solid #ffb547; border-radius: 12px;
  padding: 10px 12px; color: #dde5f0; font: 14px/1.4 var(--sans, system-ui, sans-serif); box-shadow: 0 8px 28px rgba(0,0,0,0.55); display: none; }
.tut-card.on { display: block; }
.tut-card.yard { bottom: 10px; left: auto; right: 10px; transform: none; width: min(400px, calc(100vw - 24px)); } .tut-card.flight { top: 64px; }
.tut-card h3 { margin: 0 0 4px; font-size: 14px; color: #ffb547; display: flex; gap: 8px; align-items: baseline; }
.tut-card h3 small { color: #8592a8; font-weight: 400; margin-left: auto; font-size: 11px; }
.tut-card .tut-row { display: flex; gap: 8px; justify-content: flex-end; margin-top: 8px; }
.tut-card .btn { min-height: 30px; padding: 4px 10px; font-size: 12px; }
.tut-card.min .tut-body, .tut-card.min .tut-row { display: none; } .tut-card.min h3 { margin: 0; cursor: pointer; }
.tut-ring { position: fixed; z-index: 249; pointer-events: none; border: 3px solid #ffb547; border-radius: 12px; box-shadow: 0 0 0 4px rgba(255,181,71,0.25); display: none; animation: tutpulse 1.1s ease-in-out infinite; }
@keyframes tutpulse { 0%, 100% { opacity: 1; transform: scale(1); } 50% { opacity: 0.55; transform: scale(1.06); } }
@media (max-height: 460px) { .tut-card.yard { width: min(360px, 44vw); font-size: 12px; } .tut-card.flight { top: auto; bottom: 64px; width: min(380px, 46vw); left: auto; right: 10px; transform: none; font-size: 12px; } }`;
  let el = null, ring = null, raf = 0;
  const esc = s => String(s).replace(/[&<>]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' }[c]));
  function build() {
    const s = document.createElement('style'); s.textContent = css; document.head.appendChild(s);
    el = document.createElement('div'); el.className = 'tut-card'; el.setAttribute('role', 'status'); el.setAttribute('aria-live', 'polite');
    el.innerHTML = '<h3><span class="tut-title"></span><small class="tut-n"></small><button class="btn tut-min" type="button" aria-label="Hide or show the tutorial card">–</button></h3><div class="tut-body"></div><div class="tut-row"><button class="btn tut-quit" type="button">End tutorial</button><button class="btn tut-skip" type="button">Skip this step</button></div>';
    document.body.appendChild(el);
    ring = document.createElement('div'); ring.className = 'tut-ring'; document.body.appendChild(ring);
    el.querySelector('.tut-min').addEventListener('click', e => { e.stopPropagation(); el.classList.toggle('min'); });
    el.querySelector('h3').addEventListener('click', () => el.classList.remove('min'));   // a folded card opens again from its title
    // short screens (phones sideways): the card covers the ship, so it folds to its title while you work; tap the title to read it again
    document.addEventListener('pointerdown', e => { if (el.classList.contains('on') && !el.dataset.final && !el.contains(e.target) && matchMedia('(max-height: 460px)').matches) el.classList.add('min'); }, true);
    el.querySelector('.tut-skip').addEventListener('click', () => { if (el.dataset.final) { hideCard(); return; } skipStep(); });
    el.querySelector('.tut-quit').addEventListener('click', () => { if (confirm('End the tutorial? You can start it again from the start screen (First flight).')) quit(); });
  }
  function card(title, html, n, final) {
    if (!el) build();
    el.querySelector('.tut-title').textContent = title; el.querySelector('.tut-body').innerHTML = html;
    el.querySelector('.tut-n').textContent = n || '';
    el.querySelector('.tut-skip').textContent = final ? 'Close' : 'Skip this step'; el.dataset.final = final ? '1' : '';
    el.querySelector('.tut-quit').hidden = !!final;
    if (final) Object.assign(el.style, { top: '', bottom: '', left: '', right: '' });   // the last card is taller: back to its roomiest spot
    const fl = !dEl('duel').hidden; el.classList.toggle('flight', fl); el.classList.toggle('yard', !fl); el.classList.remove('min');
    el.classList.add('on');
    if (!raf) raf = requestAnimationFrame(follow);
  }
  function hideCard() { if (el) el.classList.remove('on'); if (ring) ring.style.display = 'none'; }
  const shown = { flight: 0, yard: 0 };
  function show() {
    const s = step(); if (!s) return hideCard();
    const flying = D && !dEl('duel').hidden && !D.over;
    if (s.where === 'flight' && !flying) {   // a trip step, but we're in the yard (left early, or reloaded): offer to carry on
      card('Tutorial: ' + s.title, 'Tap <b>Launch</b> to carry on from this step.', 'Step ' + (st.i + 1) + ' of ' + STEPS.length); return;
    }
    card(s.title, s.text(), 'Step ' + (st.i + 1) + ' of ' + STEPS.length);
    if (s.where === 'yard' && !dEl('duel').hidden) hideCard();   // the Victory screen first; the card comes with the shipyard
  }
  function skipStep() {
    const s = step(); if (!s) return;
    if (s.where === 'flight' && !(D && D.tut && !dEl('duel').hidden)) { startTrip(st.i); return; }
    if (s.skip) s.skip();
    if (s.id === 'home') return;   // the trip ends at the station; onEnd moves on
    if (s.where === 'yard' && s.launch && s.id === 'ship') return;   // skip() started the trip
    if (s.id === 'again') return;
    if (STEPS[st.i] === s) next();
  }
  let lastText = '';
  function follow() {   // keep the ring on its button, refresh the card text, watch the yard steps
    raf = 0; if (!st && !(el && el.classList.contains('on'))) return;
    const s = step();
    if (s && s.where === 'yard' && dEl('duel').hidden && s.done && s.done()) next();
    if (s && el && el.classList.contains('on')) {
      const flying = D && !dEl('duel').hidden && !D.over && s.where === 'flight';
      if (flying || s.where === 'yard') { const t = s.text(); if (t !== lastText) { lastText = t; el.querySelector('.tut-body').innerHTML = t; } }
      const sel = (flying || (s.where === 'yard' && dEl('duel').hidden)) ? (s.ring && s.ring()) : (s.where === 'flight' ? '#launch' : null), tg = sel && document.querySelector(sel);
      const r = tg && tg.getBoundingClientRect();
      place(s);
      if (r && r.width > 0 && r.height > 0) { Object.assign(ring.style, { display: 'block', left: (r.left - 6) + 'px', top: (r.top - 6) + 'px', width: (r.width + 12) + 'px', height: (r.height + 12) + 'px' }); }
      else ring.style.display = 'none';
    } else if (ring) ring.style.display = 'none';
    raf = requestAnimationFrame(follow);
  }
  // Short screens (phones sideways): in flight the card sits just above the fire buttons; during the refit it sits top left,
  // so it never covers the button it is telling you to tap.
  function place(s) {
    const short = matchMedia('(max-height: 460px)').matches;
    const row = short && el.classList.contains('flight') ? document.getElementById('d-grprow') : null, g = row && row.getBoundingClientRect();
    const bottom = g && g.height ? Math.round(innerHeight - g.top + 8) + 'px' : '';
    const top = short && el.classList.contains('yard') && s.id === 'refit' ? '6px' : '';
    if (el.style.bottom !== (top ? 'auto' : bottom)) el.style.bottom = top ? 'auto' : bottom;
    if (el.style.top !== top) { el.style.top = top; el.style.left = top ? '10px' : ''; el.style.right = top ? 'auto' : ''; }   // top left: Launch stays clear
  }
  function drawWorld(c, S, ppt, W, H) {   // the marked rock / pirate / wreck, with an edge arrow when it's off screen
    const s = step(); if (!st || !s || !s.world || !D || D.over) return;
    const m = s.world(); if (!m) return;
    const [x, y] = S(m.x, m.y), r = Math.max(14, m.r * ppt), col = m.col || '#ffb547', pulse = 0.6 + 0.4 * Math.sin(D.clock * 6);
    c.save(); c.strokeStyle = col; c.globalAlpha = pulse; c.lineWidth = 2.5; c.setLineDash([8, 6]);
    c.beginPath(); c.arc(x, y, r + 8, 0, Math.PI * 2); c.stroke(); c.setLineDash([]); c.globalAlpha = 1;
    c.font = '600 11px "IBM Plex Mono", monospace'; c.fillStyle = col; c.textAlign = 'center'; c.fillText(m.label || '', x, y - r - 14); c.textAlign = 'left';
    if (x < 0 || y < 0 || x > W || y > H) {
      const cx = W / 2, cy = H / 2, a = Math.atan2(y - cy, x - cx), k = Math.min((W / 2 - 40) / Math.abs(Math.cos(a) || 1e-9), (H / 2 - 40) / Math.abs(Math.sin(a) || 1e-9));
      const ex = cx + Math.cos(a) * k, ey = cy + Math.sin(a) * k;
      c.beginPath(); c.moveTo(ex + Math.cos(a) * 16, ey + Math.sin(a) * 16); c.lineTo(ex + Math.cos(a + 2.5) * 12, ey + Math.sin(a + 2.5) * 12); c.lineTo(ex + Math.cos(a - 2.5) * 12, ey + Math.sin(a - 2.5) * 12); c.closePath(); c.fill();
      const t = (m.label || '') + (m.label && /m$/.test(m.label) ? '' : ' ' + ms(Math.hypot(m.x - D.me.pos.x, m.y - D.me.pos.y)) + ' m'), tw = c.measureText(t).width / 2 + 6;
      c.textAlign = 'center'; c.fillText(t, Math.max(tw, Math.min(W - tw, ex - Math.cos(a) * 34)), ey - Math.sin(a) * 26 + 4 + (Math.abs(Math.cos(a)) > 0.7 ? 22 : 0)); c.textAlign = 'left';
    }
    c.restore();
  }
  // Launch in a tutorial step starts the tutorial's flight instead of the opponent list
  document.addEventListener('click', e => {
    const b = e.target.closest && e.target.closest('#launch'); if (!b || !st) return;
    const s = step(); if (!s) return;
    if (s.id === 'refit') { e.preventDefault(); e.stopImmediatePropagation(); card(s.title, s.text() + '<br><b>Make your swap first</b>, or tap Skip this step.', 'Step ' + (st.i + 1) + ' of ' + STEPS.length); return; }
    e.preventDefault(); e.stopImmediatePropagation();
    if (s.id === 'ship') startTrip(1);
    else if (s.id === 'again') startAgain();
    else if (s.where === 'flight') { if (s.id === 'again-fly') startAgain(); else startTrip(st.i); }
  }, true);
  // back in the yard after the trip (or after leaving it): show the right card
  addEventListener('DOMContentLoaded', () => { st = load(); if (st) setTimeout(show, 400); });
  if (document.readyState !== 'loading') { st = load(); if (st) setTimeout(show, 400); }
  setInterval(() => { if (st && dEl('duel').hidden && el && el.classList.contains('flight')) show(); }, 700);
  return { start, quit, tick, onEnd, drawWorld, active: () => !!st, step: () => step() && step().id, next, skip: skipStep, STEPS };
})();
