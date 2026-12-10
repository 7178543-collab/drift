// ======================= DUEL: phase 1 battle simulator =======================
// ======================= CREW: named people with skills, experience, traits, and permanent death
const CREW_KEY = 'drift.crew.v1';
const FIRST = ['Ada', 'Mara', 'Jonas', 'Ilse', 'Teo', 'Rook', 'Sana', 'Wren', 'Kofi', 'Petra', 'Dax', 'Yuki', 'Oren', 'Lena', 'Bram', 'Noor', 'Cass', 'Emil', 'Vera', 'Hal'];
const LAST = ['Kerr', 'Voss', 'Ibarra', 'Lund', 'Achebe', 'Marsh', 'Okafor', 'Reyes', 'Strand', 'Holm', 'Quill', 'Sato', 'Varga', 'Dunmore', 'Pike', 'Nakai', 'Brandt', 'Mercer'];
const TRAITS = {
  steady: { n: 'Steady hands', d: 'Rail aim 30% steadier.', role: 'gunner' },
  cool: { n: 'Cool under fire', d: 'Never panics.', role: null },
  panic: { n: 'Panics', d: 'Below 30% hull: −25% at their job.', role: null },
  wrench: { n: 'Born with a wrench', d: 'Field repairs doubled.', role: 'engineer' },
  hotshot: { n: 'Hotshot', d: 'Boost costs 30% less.', role: 'pilot' }
};
const pick = a => a[Math.floor(Math.random() * a.length)];
function newRecruit(role) {
  return { id: Date.now().toString(36) + Math.random().toString(36).slice(2, 6), name: pick(FIRST) + ' ' + pick(LAST), role,
    skill: Math.round((1.5 + Math.random() * 2.5) * 10) / 10, xp: 0, fights: 0, wins: 0, traits: [], alive: true, joined: new Date().toISOString().slice(0, 10) };
}
function loadCrew() {
  let c = null; try { c = JSON.parse(localStorage.getItem(CREW_KEY)); } catch (_) {}
  if (!c || !c.people) {
    c = { people: [newRecruit('pilot'), newRecruit('gunner'), newRecruit('engineer')], memorial: [] };
    c.people[0].skill = 4; saveCrew(c);
  }
  if (!c.people.some(p => p.alive && p.role === 'pilot')) { c.people.push(newRecruit('pilot')); saveCrew(c); }
  return c;
}
function saveCrew(c) { try { localStorage.setItem(CREW_KEY, JSON.stringify(c)); } catch (_) {} }
// crew sit in the helm's seats (pods have 1, 2 or 4; the cockpit 1). Each seat has a role.
function seatRoles(sh) { const h = sh.parts.find(p => HELM.isHelm(p.t)); if (!h) return []; return (h.seats || HELM.defaultSeats(PD(h).seats || 1)).filter(r => r && r !== 'none'); }
// best living person for each seat; a second person in the same role adds +1 skill to that job
function seatCrew(sh, roster) {
  const crew = {}, all = [], extra = {}, used = new Set();
  for (const role of seatRoles(sh)) {
    const best = roster.people.filter(p => p.alive && p.role === role && !used.has(p.id)).sort((a, b) => b.skill - a.skill)[0];
    if (!best) continue;
    used.add(best.id); all.push(best);
    if (!crew[role]) crew[role] = best; else extra[role] = (extra[role] || 0) + 1;
  }
  return { crew, all, extra };
}
function assignCrew(sh, roster) { return seatCrew(sh, roster).crew; }
// an empty seat gets a rookie at launch, so a 4-seat pod always flies full
function hireForSeats(sh, roster) {
  const need = {}, hired = [];
  seatRoles(sh).forEach(r => { need[r] = (need[r] || 0) + 1; });
  for (const [role, n] of Object.entries(need)) {
    const have = roster.people.filter(p => p.alive && p.role === role).length;
    for (let k = have; k < n; k++) { const r = newRecruit(role); roster.people.push(r); hired.push(r); }
  }
  if (hired.length) saveCrew(roster);
  return hired;
}
const AI_SKILL = { raider: 4 };   // the first-fight Raider gets a skill-4 crew (ChatGPT's autopilot review); every other enemy crew is skill 6
function aiCrew(sh, skill) { const out = {}; seatRoles(sh).forEach(role => { if (!out[role]) out[role] = { name: 'enemy ' + role, role, skill: skill || 6, traits: [] }; }); return out; }
const helmAlive = sh => sh.parts.some(p => p.alive && HELM.isHelm(p.t));
// skill at a job right now: 0 if the helm is gone or nobody sits in that role
function crewSkill(sh, role) {
  const c = sh.crew && sh.crew[role]; if (!c) return 0;
  if (!helmAlive(sh)) return 0;
  let s = Math.min(10, c.skill + ((sh.crewExtra && sh.crewExtra[role]) || 0));
  if (c.traits.includes('panic') && sh.st && sh.maxHP && sh.st.hp / sh.maxHP < 0.3) s *= 0.75;
  return s;
}
const hasTrait = (sh, role, t) => !!(sh.crew && sh.crew[role] && sh.crew[role].traits.includes(t) && crewSkill(sh, role));
const gunMul = sh => { const s = crewSkill(sh, 'gunner'); return s ? 0.7 + 0.04 * s : 0.7; };         // skill 9 → 1.06
const lockMul = sh => { const s = crewSkill(sh, 'gunner'); return s ? 1.6 - 0.11 * s : 1.6; };       // skill 9 → 0.61
const shakeOf = sh => { const s = crewSkill(sh, 'gunner'); return (s ? 0.012 - 0.0009 * s : 0.012) * (hasTrait(sh, 'gunner', 'steady') ? 0.7 : 1); };
const engRegen = sh => { const s = crewSkill(sh, 'engineer'); return s ? 1 + 0.25 * s : 1; };        // per emitter per tick

// One scale everywhere: 1 tile = 4 m. Ships fly as the exact tile layout built in the shipyard.
// Combat resolves in ticks (the design doc's tick is 2 s; sped up to 1 s here). Movement is continuous.

const TICK = 1.0;
const DMG = 1; // prototype pace: all part damage doubled so fights take about a minute
const ART = 8; // art pixels per tile in the hull skin
const WEAPON = {
  spinal:  { range: 600, acc: 1,    sig: 110, pen: true,  kind: 'spinal',  n: 'railgun', every: 4, aimed: true },
  bomb:    { range: 320, acc: 1,    sig: 1,   pen: false, kind: 'bomb',    n: 'bomb', every: 5, aimed: true },
  hgun:    { range: 560, acc: 0.75, sig: 60,  pen: true,  kind: 'turret',  n: 'heavy gun', len: 20, bw: 4, every: 3 },
  missile: { range: 600, acc: 0.9,  sig: 14,  pen: false, kind: 'missile', n: 'missile rack', every: 3 },
  hmsl:    { range: 600, acc: 0.9,  sig: 14,  pen: false, kind: 'missile', n: 'heat-seeker rack', every: 4, heat: true },   // Dec 4: fire and forget, chases heat
  lgun:    { range: 360, acc: 0.85, sig: 8,   pen: false, kind: 'turret',  n: 'light gun', len: 9, bw: 2, every: 2, burst: 10 }   // Taylor: rapid fire, 10 rounds a volley (300 rpm)
};
for (const k of Object.keys(WEAPON)) if (TUNING.rangeProfiles[k]) WEAPON[k].range = TUNING.rangeProfiles[k].reach;   // reach lives in the one tuning table
const WEAPON_ORDER = ['hgun', 'missile', 'hmsl', 'lgun']; // group weapons: need a lock; fire in volleys, then reload (each shot hits for `every` ticks' worth)
const ACT_LOCK = 0.5; // seconds between your trigger presses (a whole volley is one press)
const AIM_GAIN = 2.5; // the aim circle moves this much faster than your thumb
// A burst weapon splits each volley into rounds fired one after another, each hit-tested on its own.
function queueBurst(sh, p, aim) {
  const W = WEAPON[p.t], n = W.burst || 1, gap = (W.every || 1) * TUNING.weapons.burstSpread / n;   // spread over most of the reload: a near-steady stream
  for (let k = 1; k < n; k++) D.volley.push({ at: D.clock + k * gap, sh, p, aim: aim ? { x: aim.x, y: aim.y } : null, round: true });
}
// ---------- recoil (direction.md: recoil pushes your own ship) ----------
// Plain momentum: each round shoves the firing ship back along its line by slug kg × muzzle m/s ÷ ship mass.
// Stock guns use their law designs (LAWS.STOCK); a burst splits the design's one round across its rounds.
const KICK = {};   // N·s per round, by weapon type
function kickOf(wt) {
  if (KICK[wt] !== undefined) return KICK[wt];
  let k = 0;
  try {
    const P = PARTS[wt], stock = { lgun: 'lgun', hgun: 'hgun', spinal: 'rail' }[wt];
    if (P && P.gun) k = P.gun.spec.slug * P.gun.v;
    else if (stock && typeof LAWS !== 'undefined') { const S = LAWS.STOCK[stock], g = LAWS.compileLayout(S.layout(), S.round); k = g.spec.slug * g.v / (WEAPON[wt].burst || 1); }
  } catch (_) { k = 0; }
  return (KICK[wt] = k || 0);
}
const RECOIL_ON = false;   // Taylor 2026-11-30: "I don't think most space games have recoil" — off; kickOf stays for the laws readout
function recoil(sh, wt, ux, uy) {
  if (!RECOIL_ON) return 0;
  const k = kickOf(wt), M = (sh.st && sh.st.mass) || 0; if (!k || !M) return 0;
  const dv = k / (M * 1000) / M_PER_TILE;   // m/s → tiles/s
  sh.vel.x -= ux * dv; sh.vel.y -= uy * dv; return dv;
}
// ---------- your gun designs as ship parts ----------
// Every valid design saved in the gun yard (GUNLIB) becomes part 'cg_<id>': its size, mass, power, damage, rate,
// range, muzzle speed, accuracy and barrel count all come from the laws (LAWS.compileLayout). Nothing is typed in.
function registerGuns() {
  if (typeof PARTS === 'undefined' || typeof LAWS === 'undefined') return;
  for (const id of Object.keys(PARTS)) if (PARTS[id].custom) { delete PARTS[id]; delete WEAPON[id]; if (typeof SPRITES !== 'undefined') delete SPRITES[id]; if (typeof WEAP_PARTS !== 'undefined') WEAP_PARTS.delete(id); }
  for (let i = WEAPON_ORDER.length - 1; i >= 0; i--) if (!WEAPON[WEAPON_ORDER[i]]) WEAPON_ORDER.splice(i, 1);
  for (const k of Object.keys(KICK)) delete KICK[k];
  const list = typeof GUNLIB !== 'undefined' ? GUNLIB.list() : [];
  for (const d of list) {
    let g; try { g = LAWS.compileLayout(d.layout, d.round); } catch (_) { continue; }
    if (!g || g.empty || g.errors.length) continue;
    const ev = n => (n > 1 && n % 2 ? n + 1 : n), fw = Math.max(1, Math.ceil(g.w / 4)), fh = Math.max(1, Math.ceil(g.h / 4));   // parts bigger than 1×1 are even, like every hull and stock part
    const id = 'cg_' + d.id, w = fw * fh > 1 ? ev(fw) : 1, h = fw * fh > 1 ? ev(fh) : 1, N = g.barrels || 1;
    const dps = g.volley / g.every;
    PARTS[id] = { g: 'X', n: d.name, k: 'weap', w, h, m: Math.round(g.mass * 10) / 10, fire: Math.max(1, Math.round(g.power / g.every)), dps, arc: 1, custom: d.id, gun: g,
      d: 'Your design. ' + (N > 1 ? N + ' barrels, ' + Math.round(g.dmg * 10) / 10 + ' a round' : Math.round(g.dmg) + ' a shot') + ' every ' + g.every + ' s (' + (Math.round(dps * 10) / 10) + '/s), range ' + Math.round(g.range) + ' tiles, ' + Math.round(g.v) + ' m/s' + (g.pen ? ', penetrates' : '') + (g.turret ? '' : '. Fixed: aim by turning') + '.' };
    WEAPON[id] = { range: Math.round(g.range), acc: g.acc, sig: g.sig || 30, pen: !!g.pen, kind: 'turret', n: d.name.toLowerCase(), every: g.every, burst: N,
      v: g.v / M_PER_TILE, arc: g.turret ? 2.4 : 0.35, len: Math.min(30, 4 + g.spec.len * 1.2), bw: 1 + g.spec.cal };
    WEAPON_ORDER.push(id);
    if (typeof WEAP_PARTS !== 'undefined') WEAP_PARTS.add(id);
    if (typeof DEF_GRP !== 'undefined') DEF_GRP[id] = w * h >= 4 ? 2 : 1;
    if (typeof SPRITES !== 'undefined') SPRITES[id] = gunSprite(id);
  }
  if (typeof renderTray === 'function' && typeof SPRITES !== 'undefined' && SPRITES.lgun) {   // after boot only
    if (state && state.parts.some(q => !PARTS[q.t])) state.parts = state.parts.filter(q => PARTS[q.t]);   // a deleted design comes off the ship
    renderTray(); render();
  }
}
// ---------- your module designs as ship parts (laws 3.4 section 5) ----------
// Every valid design saved in the module yard (MODLIB) becomes part 'cm_<id>' with role = its family, so the game
// treats it as the stock part it replaces (roleOf). Ratings are the laws' sustained ones (thermal derating included).
function registerMods() {
  if (typeof PARTS === 'undefined' || typeof LAWS === 'undefined' || !LAWS.compileComponent) return;
  for (const id of Object.keys(PARTS)) if (PARTS[id].mod) { delete PARTS[id]; if (typeof SPRITES !== 'undefined') delete SPRITES[id]; }
  const list = typeof MODLIB !== 'undefined' ? MODLIB.list() : [];
  const NAME = { drive: 'drive', rcs: 'thruster', gen: 'generator', nuke: 'reactor', solar: 'solar panel', batt: 'battery', tank: 'fuel tank' };
  for (const d of list) {
    let g; try { g = LAWS.compileComponent(d.kind, d.cells, d.cls); } catch (_) { continue; }
    if (!g || g.empty || g.errors.length) continue;
    if ((d.kind === 'rcs' || d.kind === 'solar') && g.tiles > 1) continue;   // thrusters and panels are one hull tile
    const id = 'cm_' + d.id, [w, h] = g.footprint, r1 = x => Math.round(x * 100) / 100;   // exact stats inside; r1 only for the description
    const P = { g: 'M', n: d.name, k: d.kind === 'drive' || d.kind === 'rcs' ? 'prop' : 'power', w, h, m: g.mass, role: d.kind, mod: d.id, comp: g };
    if (d.kind === 'drive') { P.thrust = g.sustainedExhaust.left; P.burn = g.burn * g.sustainedFraction; }
    if (d.kind === 'rcs') { P.rcsDir = Object.assign({}, g.sustainedExhaust); P.rcs = Math.max(...Object.values(g.sustainedExhaust)); P.burn = g.burn * g.sustainedFraction; }
    if (d.kind === 'gen' || d.kind === 'nuke' || d.kind === 'solar') { P.gen = g.sustainedGen; if (g.fuel) P.fuel = g.sustainedFuel; }
    if (d.kind === 'batt') P.store = g.store;
    if (d.kind === 'tank') P.fuelcap = g.fuelcap;
    const ways = d.kind === 'rcs' ? Object.entries(P.rcsDir).filter(([, v]) => v > 0).map(([k, v]) => ({ left: 'forward', right: 'back', up: 'down', down: 'up' })[k] + ' ' + r1(v)).join(', ') : '';
    const out = d.kind === 'drive' ? 'thrust ' + r1(P.thrust) + ', ' + r1(P.burn) + ' power a tick' : d.kind === 'rcs' ? 'pushes ' + ways + ', one way at a time, ' + r1(P.burn) + ' power a tick'
      : d.kind === 'batt' ? 'stores ' + r1(P.store) + ' power' : d.kind === 'tank' ? 'holds ' + r1(P.fuelcap) + ' fuel' : '+' + r1(P.gen) + ' power' + (P.fuel ? ', burns ' + r1(P.fuel) + ' fuel a tick' : '');
    P.d = 'Your ' + NAME[d.kind] + ' design: ' + out + (g.sustainedFraction < 1 ? ' (heat-limited to ' + Math.round(g.sustainedFraction * 100) + '%)' : '') + '.' +
      (d.kind === 'drive' ? ' Needs open space behind it (left).' : d.kind === 'solar' ? ' Outer edge only.' : d.kind === 'nuke' ? ' Blows up when destroyed.' : '');
    PARTS[id] = P;
    if (typeof SPRITES !== 'undefined') SPRITES[id] = gunSprite(id);
  }
  if (typeof renderTray === 'function' && typeof SPRITES !== 'undefined' && SPRITES.lgun) {
    if (state && state.parts.some(q => !PARTS[q.t])) state.parts = state.parts.filter(q => PARTS[q.t]);
    renderTray(); render();
  }
}
// a saved gun's (or module's) sprite: its own cells, drawn in the yard's colours on a dark plate
function gunSprite(id) {
  const d = PARTS[id], g = d.gun || d.comp, cv = document.createElement('canvas'), W = d.w * PX, H = d.h * PX;
  cv.width = W; cv.height = H; const c = cv.getContext('2d');
  c.fillStyle = '#0b0f15'; c.fillRect(0, 0, W, H); c.strokeStyle = '#3a4352'; c.strokeRect(0.5, 0.5, W - 1, H - 1);
  const COL = Object.assign({}, (typeof GUNS_TEST !== 'undefined' && GUNS_TEST.COMP) || {}, (typeof MODLIB !== 'undefined' && MODLIB.COMP) || {}), k = Math.min(W / g.w, H / g.h), ox = (W - g.w * k) / 2, oy = (H - g.h * k) / 2;
  for (const [key, t] of Object.entries(g.cells || {})) { const [x, y] = key.split(',').map(Number); c.fillStyle = (COL[t] && COL[t].c) || '#888'; c.fillRect(ox + (x - g.box.x0) * k, oy + (y - g.box.y0) * k, Math.max(1, k - 0.5), Math.max(1, k - 0.5)); }
  return cv;
}
const ammoCost = t => { const c = TUNING.ammo.cost[t]; return c != null ? c : (PARTS[t] && PARTS[t].k === 'weap' && !PARTS[t].ammo ? 1 : 0); };   // round-units one volley uses
function takeAmmo(sh, t) { const c = ammoCost(t); if (!c) return true; if ((sh.ammo || 0) < c) { sh.dry = true; return false; } sh.ammo -= c; if (D && sh === D.me) ammoSave(); return true; }
// Rounds you carry (Taylor Dec 2, chatgpt/proposals/ammo-review.md): Career and Online keep them between flights; Sandbox starts every flight full.
// A ship that has never flown, or replaces one you lost, starts with its full load once. Refill at the station (Store) for scrap.
const AMMO_KEY = 'drift.ammo.v1';
const ammoKept = () => !(D && D.pvp) && (career() || !!(D && D.net));   // a duel between players uses nothing up
function ammoSave() { if (D && D.me && !D.replay && ammoKept()) lsSet(AMMO_KEY, Math.max(0, Math.round(D.me.ammo || 0))); }
function ammoIssue(me) { if (!ammoKept()) return; const v = lsGet(AMMO_KEY, null); if (v != null) me.ammo = Math.min(me.st.ammoCap, Math.max(0, +v || 0)); }
function ammoYard() {   // the current design's capacity and what it carries now
  const sh = buildShip({ parts: state.parts, blocks: blockList() }, 'x', 0), cap = sh.st.ammoCap, v = lsGet(AMMO_KEY, null);
  return { cap, have: v == null ? cap : Math.min(cap, Math.max(0, +v || 0)) };
}
function ammoRefill() {   // pure-ish: price from TUNING.ammo.resupply; buys as many rounds as your scrap covers
  const R = TUNING.ammo.resupply, a = ammoYard(), need = a.cap - a.have;
  if (need <= 0) return { units: 0, cost: 0, why: 'Racks are full.' };
  const have = scrap();
  if (have < R.minChargeScrap) {   // broke: a free emergency top-up, only when the racks are nearly empty (Taylor Dec 2: "sure for now")
    const top = Math.min(a.cap, R.emergencyRounds || 0) - a.have;
    if (top > 0) { lsSet(AMMO_KEY, a.have + top); return { units: top, cost: 0, free: true }; }
    return { units: 0, cost: 0, why: 'Not enough scrap: a refill costs at least ' + R.minChargeScrap + '.' };
  }
  const units = Math.min(need, Math.floor(have / R.pricePerRoundScrap)), cost = Math.max(R.minChargeScrap, Math.ceil(units * R.pricePerRoundScrap - 1e-9));
  scrap(-cost); lsSet(AMMO_KEY, a.have + units); return { units, cost };
}
function ammoRow() {
  const a = ammoYard(), R = TUNING.ammo.resupply, need = a.cap - a.have, cost = need > 0 ? Math.max(R.minChargeScrap, Math.ceil(need * R.pricePerRoundScrap - 1e-9)) : 0;
  const top = scrap() < R.minChargeScrap ? Math.min(a.cap, R.emergencyRounds || 0) - a.have : 0;
  if (top > 0) return '<div class="row"><span>Ammo: <b id="ammo-n">' + a.have + '/' + a.cap + '</b></span><button type="button" class="btn small" id="ammo-refill">Emergency top-up: ' + top + ' rounds (free)</button></div>';
  return '<div class="row"><span>Ammo: <b id="ammo-n">' + a.have + '/' + a.cap + '</b></span>' + (need > 0 ? '<button type="button" class="btn small" id="ammo-refill">Refill ' + need + ' rounds (' + cost + ' scrap)</button>' : '<small>full</small>') + '</div>';
}
// Fuel you carry (Taylor Dec 2). Same rules as ammo: Career and Online keep it between flights; Sandbox starts every flight full.
const FUEL_KEY = 'drift.fuel.v1';
function fuelSave() { if (D && D.me && !D.replay && ammoKept()) lsSet(FUEL_KEY, Math.max(0, Math.round((D.me.fuel || 0) * 10) / 10)); }
function fuelIssue(me) { if (!ammoKept()) return; const v = lsGet(FUEL_KEY, null); if (v != null) { me.fuel = Math.min(me.st.fuelCap, Math.max(0, +v || 0)); me.st = shipStats(me); } }
function fuelTick(sh) {   // your ship burns what its generators are burning this second
  if (!TUNING.fuel.enabled || !D || sh !== D.me || D.replay || !sh.st.fuelBurn) return;
  const was = sh.fuel; sh.fuel = Math.max(0, sh.fuel - genUse(sh).fuelBurn * TICK);
  if (was > 0 && sh.fuel <= 0) log('Out of fuel. The generators stop; batteries and solar are all you have.', 'bad');
  else if (was > sh.st.fuelCap * 0.1 && sh.fuel <= sh.st.fuelCap * 0.1) log('Fuel low: ' + Math.round(sh.fuel) + ' left.', 'bad');
  if (D.T % 5 === 0) fuelSave();
}
function fuelYard() {
  const sh = buildShip({ parts: state.parts, blocks: blockList() }, 'x', 0), cap = Math.round(sh.st.fuelCap), v = lsGet(FUEL_KEY, null);
  return { cap, have: v == null ? cap : Math.min(cap, Math.max(0, Math.round(+v || 0))) };
}
function fuelPrice(n) { const R = TUNING.fuel.resupply; return n > 0 ? Math.max(R.minChargeScrap, Math.ceil(n * R.pricePerUnitScrap - 1e-9)) : 0; }
function fuelRefill() {
  const R = TUNING.fuel.resupply, a = fuelYard(), need = a.cap - a.have;
  if (need <= 0) return { units: 0, cost: 0, why: 'Tanks are full.' };
  const have = scrap();
  if (have < R.minChargeScrap) {   // broke: free top-up so nobody is stranded
    const top = Math.min(a.cap, R.emergencyUnits || 0) - a.have;
    if (top > 0) { lsSet(FUEL_KEY, a.have + top); return { units: top, cost: 0, free: true }; }
    return { units: 0, cost: 0, why: 'Not enough scrap: a refill costs at least ' + R.minChargeScrap + '.' };
  }
  const units = Math.min(need, Math.floor(have / R.pricePerUnitScrap)), cost = fuelPrice(units);
  scrap(-cost); lsSet(FUEL_KEY, a.have + units); return { units, cost };
}
function fuelRow() {
  const a = fuelYard(), R = TUNING.fuel.resupply, need = a.cap - a.have; if (!a.cap) return '';
  const top = scrap() < R.minChargeScrap ? Math.min(a.cap, R.emergencyUnits || 0) - a.have : 0, n = '<span>Fuel: <b id="fuel-n">' + a.have + '/' + a.cap + '</b></span>';
  if (top > 0) return '<div class="row">' + n + '<button type="button" class="btn small" id="fuel-refill">Emergency top-up: ' + top + ' fuel (free)</button></div>';
  return '<div class="row">' + n + (need > 0 ? '<button type="button" class="btn small" id="fuel-refill">Refill ' + need + ' fuel (' + fuelPrice(need) + ' scrap)</button>' : '<small>full</small>') + '</div>';
}
const volleyCost = wt => PARTS[wt].fire * (WEAPON[wt].every || 1);
const BOMB = { speed: 90, blast: 4.5, dmg: 70 };
// How far your sensors can hold a lock (tiles). Every gun reaches further than any lock: past lock range you aim by hand.
const LOCK_RANGE = TUNING.sensors.lockRange;   // Taylor: lock range larger (values in src/tuning.js)
const SHOT_SPEED = { turret: 180, missile: 110 };
// Homing missiles are real objects in flight: they turn at a set rate, burn out, and can be outrun or out-turned.
const MSL = { speed: 110, turn: 2.2, seek: 70, cone: 0.9 };   // tiles/s, rad/s, seeker reach (tiles), seeker half-angle (rad)   // tiles/s: an aimed round takes time to arrive, so lead the target
const RAIL_GIMBAL = 0.05; // max rail gimbal (~3°) with a gunner; the pilot alone gets half
const gimbal = sh => { const s = crewSkill(sh, 'gunner'); return RAIL_GIMBAL * (s ? 0.5 + 0.06 * s : 0.5); };
const VISIBLE_OUTSIDE = new Set(['blk', 'drive', 'rcs', 'solar', 'lgun', 'missile', 'hmsl', 'flare', 'hgun', 'spinal', 'bomb']);
const DEF_GROUP = { lgun: 1, hgun: 2, missile: 3 };
const KIND_COL = { crew: '#b38cff', prop: '#5fb0ff', power: '#ffb547', weap: '#ff5a4a', def: '#9aa8bb', ew: '#40e0c8', ind: '#c2a060' };
const RANGES = { close: 100, medium: 200, long: 360 };
const SPD = 8; // flight speeds scale with the 10x wider battlespace
const MAIN_ACC = 0.5;   // main-drive acceleration scale (halved so a typical ship takes ~10 s to reach fighting speed)
const REV_STOP = 0.4;   // below this speed (tiles/s), holding back reverses instead of braking
const REV_FRAC = 0.5;   // reverse thrust, as a share of thruster strength
const M_PER_TILE = 4;
const AB_KEY = 'drift.autobrake';
let autoBrake = 0;    // 0..1, set by the HUD slider
let speedLimit = 0;   // m/s, 0 = max (no limit) (Taylor: adjustable speed limiter). Boost ignores it.
const LIM_KEY = 'drift.speedlimit';
// one-thumb stick: 'screen' = point where to go on screen; 'car' = left/right turns, up/down is throttle
let STICK_MODE = 'screen', ASSIST = true;   // assist (grip): thrusters kill sideways slide so you go where the nose points
let GRIP = TUNING.flight.gripDefault;   // grip strength 0.1..1: the share of the side thrusters grip may use (Taylor Dec 2: adjustable)
const GRIP_KEY = 'drift.grip';
try { STICK_MODE = localStorage.getItem('drift.stick') === 'car' ? 'car' : 'screen'; ASSIST = localStorage.getItem('drift.assist') !== 'off'; } catch (_) {}
const PRIORITY_KINDS = { any: null, weap: ['weap'], prop: ['prop'], power: ['power'] };

const HEXC = {};
function rgb(h) { if (HEXC[h]) return HEXC[h]; const n = parseInt(h.slice(1), 16); return (HEXC[h] = [n >> 16 & 255, n >> 8 & 255, n & 255]); }
function hs(a, b) { let n = (a * 374761393 + b * 668265263) | 0; n = Math.imul(n ^ (n >>> 13), 1274126177); return (n ^ (n >>> 16)) >>> 0; }
const angNorm = a => { while (a > Math.PI) a -= 2 * Math.PI; while (a < -Math.PI) a += 2 * Math.PI; return a; };
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

// ---------- ships ----------
function partHP(t) { if (t === 'bridge') return 30; const d = PARTS[t]; return d.hp || 10 * d.w * d.h; }

// Starter radiators (heat on): a design with a fuel generator and no radiator gets two, on the open edge, each with its own hull block.
// Small generators (6 power or less, the Sparrow) get two 1x1; bigger ones get two 2x2. Idempotent: a design that has a radiator is left alone.
function heatFit1(design) {
  if (!TUNING.heat.enabled) return design;
  const tOf = p => p.t || p[0], oOf = p => p.t ? p.o : p[6];
  let gen = 0, has = false; design.parts.forEach(p => { const d = PARTS[tOf(p)]; if (!d) return; if (d.rad) has = true; if (d.fuel) gen += d.gen; });
  if (has || !gen) return design;
  const Hd = hullDims(design.hull, design.odd), occ = new Set(), key = (x, y) => x + ',' + y;
  const mark = (t, x, y, o) => { const d = PD({ t, o: (o || 0) & 3 }); for (let dy = 0; dy < d.h; dy++) for (let dx = 0; dx < d.w; dx++) occ.add(key(x + dx, y + dy)); };
  design.parts.forEach(p => mark(tOf(p), p.t ? p.x : p[1], p.t ? p.y : p[2], oOf(p)));
  (design.blocks || []).forEach(([x, y]) => occ.add(key(x, y)));
  let W = Hd ? Hd.w : 0, H = Hd ? Hd.h : 0; occ.forEach(k => { const [x, y] = k.split(',').map(Number); W = Math.max(W, x + 1); H = Math.max(H, y + 1); });
  const kind = gen <= 8 ? 'rad' : 'radL', size = kind === 'rad' ? 1 : 2;
  // cells a radiator must not take: next to a weapon, drive or thruster, and the exhaust lane behind a drive
  const avoid = new Set(), laneOnly = new Set(); const nb = (x, y) => [[x - 1, y], [x + 1, y], [x, y - 1], [x, y + 1]];
  let bx0 = 1e9, bx1 = -1, by0 = 1e9, by1 = -1;
  design.parts.forEach(p => {
    const t = tOf(p), d = PD({ t, o: (oOf(p) || 0) & 3 }), px = p.t ? p.x : p[1], py = p.t ? p.y : p[2], role = roleOf(t);
    bx0 = Math.min(bx0, px); bx1 = Math.max(bx1, px + d.w); by0 = Math.min(by0, py); by1 = Math.max(by1, py + d.h);
    if (!(WEAPON[t] || role === 'drive' || role === 'rcs' || t === 'spinal' || t === 'bomb' || t === 'scanner' || role === 'solar')) return;
    for (let dy = 0; dy < d.h; dy++) for (let dx = 0; dx < d.w; dx++) nb(px + dx, py + dy).forEach(([x, y]) => avoid.add(key(x, y)));
    if (role === 'drive') for (let dy = 0; dy < d.h; dy++) for (let x = 0; x < px; x++) { avoid.add(key(x, py + dy)); laneOnly.add(key(x, py + dy)); }
  });
  const sidesAt = (x, y, ex) => { const trial = new Set(occ); (ex || []).forEach(c => trial.add(c)); for (let dy = 0; dy < size; dy++) for (let dx = 0; dx < size; dx++) trial.add(key(x + dx, y + dy));
    return HEAT.openSides(x, y, size, size, HEAT.outsideSpace(W, H, (cx, cy) => trial.has(key(cx, cy)))); };
  let cand = [];
  for (const block of [avoid, laneOnly, new Set()]) {   // strictest first; loosen only when there is no room for two
    cand = [];
    for (let y = 0; y + size <= H; y++) for (let x = 0; x + size <= W; x++) {
      let ok = true, touch = false;
      for (let dy = 0; dy < size && ok; dy++) for (let dx = 0; dx < size; dx++) { const k = key(x + dx, y + dy); if (occ.has(k) || block.has(k)) { ok = false; break; } }
      if (!ok) continue;
      for (let i = 0; i < size; i++) if (occ.has(key(x + i, y - 1)) || occ.has(key(x + i, y + size)) || occ.has(key(x - 1, y + i)) || occ.has(key(x + size, y + i))) touch = true;
      if (touch) cand.push({ x, y, sides: sidesAt(x, y) });
    }
    if (cand.length >= 2) break;
  }
  const ymid = by0 + by1, overlap = (a, b) => Math.abs(a.x - b.x) < size && Math.abs(a.y - b.y) < size;
  let pair = null;   // best mirrored pair across the ship's centre line (keeps the centre of mass where it was), else the best two
  cand.sort((a, b) => b.sides - a.sides);
  for (const a of cand) { const m = cand.find(c => c.x === a.x && c.y === ymid - a.y - size && !overlap(a, c)); if (m && a.sides + m.sides >= (pair ? pair.score : 0) + 0 && a.sides + m.sides > (pair ? pair.score : -1)) pair = { a, m, score: a.sides + m.sides }; }
  const added = [];
  const take = c => { added.push([kind, c.x, c.y]); for (let dy = 0; dy < size; dy++) for (let dx = 0; dx < size; dx++) occ.add(key(c.x + dx, c.y + dy)); };
  if (pair && pair.score >= 4) { take(pair.a); take(pair.m); }
  else { for (const c of cand) { if (added.length >= 2) break; if (added.some(a => overlap({ x: a[1], y: a[2] }, c))) continue; take(c); } }
  if (!added.length) return design;
  const out = { ...design, parts: design.parts.concat(added) };
  if (design.blocks && design.blocks.length) { out.blocks = design.blocks.slice(); added.forEach(([, x, y]) => { for (let dy = 0; dy < size; dy++) for (let dx = 0; dx < size; dx++) out.blocks.push([x + dx, y + dy]); }); }
  return out;
}
// A solid hull that fills its bay has no room outside it. Slide the whole ship up to two tiles and use the first slide that leaves room for both radiators
// (the nose fit: hull one tile back, a radiator at each nose corner). Falls back to the ship where it is.
function heatFit(design) {
  if (!TUNING.heat.enabled || design.ejected || design.parts.some(p => PARTS[p.t || p[0]] && PARTS[p.t || p[0]].rad) || !design.parts.some(p => PARTS[p.t || p[0]] && PARTS[p.t || p[0]].fuel)) return design;
  const first = heatFit1(design);
  const added = d => d.parts.length - design.parts.length;
  if (added(first) >= 2) return first;
  const Hd = hullDims(design.hull, design.odd); if (!Hd) return first;
  const tOf = p => p.t || p[0];
  for (const [dx, dy] of [[-1, 0], [1, 0], [0, -1], [0, 1], [-2, 0], [2, 0], [-1, -1], [-1, 1], [1, -1], [1, 1]]) {
    const mv = design.parts.map(p => p.t ? { ...p, x: p.x + dx, y: p.y + dy } : (q => { q = p.slice(); q[1] += dx; q[2] += dy; return q; })(p));
    const bl = design.blocks && design.blocks.map(([x, y]) => [x + dx, y + dy]);
    let ok = true; mv.forEach(p => { const d = PD({ t: tOf(p), o: ((p.t ? p.o : p[6]) || 0) & 3 }), x = p.t ? p.x : p[1], y = p.t ? p.y : p[2]; if (x < 0 || y < 0 || x + d.w > Hd.w || y + d.h > Hd.h) ok = false; });
    if (bl) bl.forEach(([x, y]) => { if (x < 0 || y < 0 || x >= Hd.w || y >= Hd.h) ok = false; });
    if (!ok) continue;
    const moved = { ...design, parts: mv }; if (bl) moved.blocks = bl;
    const r = heatFit1(moved);
    if (r.parts.length - mv.length >= 2) return r;
  }
  return first;
}
function buildShip(design, name, side) {
  const noFit = !!(design && design.noFit);   // a player's ship in a duel: built exactly as they built it, so part numbers match their game
  design = HELM.upgradeDesign(design);   // old helmS/M/L become the one 3x2 pod
  if (side === 1 && !noFit) design = heatFit(design);   // enemies only. Your ship flies exactly as the yard shows it (Taylor Dec 4: invisible auto radiators blocked his guns)
  if (design.blocks && design.blocks.length) {   // block hull: every block without a part on it is a bare hull tile
    const cov = new Set(); for (const p of design.parts) { const t = p.t || p[0]; if (PARTS[t] && PARTS[t].frame) continue; /* Taylor Dec 3: the pod frame is a floor, its empty slots are bare hull */ const x = p.t ? p.x : p[1], y = p.t ? p.y : p[2], d = PD({ t, o: (p.t ? p.o : p[6]) & 3 }); for (let dy = 0; dy < d.h; dy++) for (let dx = 0; dx < d.w; dx++) cov.add((x + dx) + ',' + (y + dy)); }
    design = { ...design, parts: design.parts.concat(design.blocks.filter(([x, y]) => !cov.has(x + ',' + y)).map(([x, y]) => ({ t: 'blk', x, y }))) };
  }
  const parts = design.parts.map(p => {
    const t = p.t || p[0], x = p.t ? p.x : p[1], y = p.t ? p.y : p[2], hp = partHP(t);
    const r = p.t ? p.r : p[4];
    const q = { t, x, y, o: (p.t ? p.o : p[6]) & 3 || 0, hp, max: hp, alive: true, known: VISIBLE_OUTSIDE.has(roleOf(t)), aim: 0, g: (p.t ? p.g : p[3]) || DEF_GROUP[t] || 0, r: r == null ? null : r };
    if (HELM.isHelm(t)) {   // seats and mods ride on the helm part; pod armour adds hit points
      if (p.t) { q.seats = p.seats && p.seats.slice(); q.mods = p.mods && p.mods.slice(); } else HELM.unpack(q, p[5]);
      HELM.fit(q); q.hp = q.max = hp + HELM.count(q, 'armour') * HELM.MODS.armour.hp;
    }
    return q;
  });
  let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9;
  parts.forEach(p => { const d = PD(p); x0 = Math.min(x0, p.x); y0 = Math.min(y0, p.y); x1 = Math.max(x1, p.x + d.w); y1 = Math.max(y1, p.y + d.h); });
  parts.forEach(p => { p.x -= x0; p.y -= y0; });
  const sh = { name, side, parts, W: x1 - x0, H: y1 - y0, pos: { x: 0, y: 0 }, vel: { x: 0, y: 0 }, head: 0, throttle: 0,
    battery: 0, shield: 0, dead: false, fled: false, lostTiles: 0, dealt: 0, orbit: Math.random() < 0.5 ? 1 : -1,
    skin: null, skinKey: '', spin: 0, retreat: false, waypoint: null, killer: null,
    orders: { range: 'long', flee: 0, priority: 'weap', helm: 'pilot' }, auto: { 1: false, 2: false, 3: false }, actT: 0, boost: false, rcsFire: 0 };
  rebuildGrid(sh);
  let cx = 0, cy = 0, n = 0;
  parts.forEach(p => { const d = PD(p); for (let dy = 0; dy < d.h; dy++) for (let dx = 0; dx < d.w; dx++) { cx += p.x + dx + 0.5; cy += p.y + dy + 0.5; n++; } });
  sh.cx = cx / n; sh.cy = cy / n; sh.tiles0 = n;
  // thrusters from older designs have no direction: point each away from an open side
  const fm0 = flightModel(sh);
  parts.forEach(p => { if (roleOf(p.t) === 'rcs' && p.r == null) p.r = FLIGHT.autoDir(p.x, p.y, (x, y) => cellAt(sh, x, y) === -1, fm0.com); });
  const fm1 = flightModel(sh); sh.cx = fm1.com.x; sh.cy = fm1.com.y;   // the ship turns about its centre of mass
  sh.radius = Math.hypot(sh.W, sh.H) / 2;
  sh.maxHP = parts.reduce((a, p) => a + p.max, 0);
  sh.st = shipStats(sh); sh.battery = sh.st.store; sh.shield = sh.st.shieldMax;
  return sh;
}
function rebuildGrid(sh) {
  const g = Array.from({ length: sh.H }, () => Array(sh.W).fill(-1));
  sh.parts.forEach((p, i) => { if (!p.alive || (PARTS[p.t] && PARTS[p.t].frame)) return; const d = PD(p); for (let dy = 0; dy < d.h; dy++) for (let dx = 0; dx < d.w; dx++) g[p.y + dy][p.x + dx] = i; });   // the pod frame holds no cell: its parts do
  sh.grid = g;
}
function cellAt(sh, x, y) { return (x < 0 || y < 0 || x >= sh.W || y >= sh.H) ? -1 : sh.grid[y][x]; }
// Line of fire (Taylor Dec 3, option B: "guns shouldn't shoot through or over your own ship"; no cone; only the guns that bear fire).
// A gun can fire at a point only if the straight line from it to that point leaves your ship without crossing another live cell.
// Missiles shoot straight out of an open side (the one nearest the target) and then turn to home.
function canBear(sh, p, wx, wy) {
  const c = partCentre(p), t = worldToLocal(sh, wx, wy), dx = t.x - c.x, dy = t.y - c.y, L = Math.hypot(dx, dy), k = sh.parts.indexOf(p);
  if (L < 0.01) return false;
  const ux = dx / L, uy = dy / L, end = Math.min(L, sh.W + sh.H);
  for (let s = 0.25; s < end; s += 0.25) {
    const x = Math.floor(c.x + ux * s), y = Math.floor(c.y + uy * s);
    if (x < 0 || y < 0 || x >= sh.W || y >= sh.H) return true;
    const o = sh.grid[y][x]; if (o !== -1 && o !== k) return false;
  }
  return true;
}
function launchDir(sh, p, wx, wy) {   // world heading a missile leaves this rack on, or null when every side is covered
  const c = partCentre(p), want = Math.atan2(wy - sh.pos.y, wx - sh.pos.x); let best = null, bd = 9;
  for (const [ux, uy] of FLIGHT.DIRS) {
    const far = localToWorld(sh, c.x + ux * (sh.W + sh.H), c.y + uy * (sh.H + sh.W)); if (!canBear(sh, p, far.x, far.y)) continue;
    const a = sh.head + Math.atan2(uy, ux), d = Math.abs(angNorm(a - want)); if (d < bd) { bd = d; best = a; }
  }
  return best;
}
const hasLine = (sh, p, wx, wy) => WEAPON[p.t].kind === 'missile' ? launchDir(sh, p, wx, wy) != null : WEAPON[p.t].kind === 'turret' ? canBear(sh, p, wx, wy) : true;
function openBehind(sh, p) { const d = PD(p); for (let dy = 0; dy < d.h; dy++) if (cellAt(sh, p.x - 1, p.y + dy) !== -1) return false; return true; }

const partMass = p => { const d = PD(p); return (d.m + d.w * d.h * HULL_MASS_PER_SLOT) * (TUNING.flight.weight || 1); };   // flight.weight: Taylor's test knob
function flightModel(sh) {
  const h = sh.parts.find(p => p.alive && HELM.isHelm(p.t));
  const ex = h ? FLIGHT.extras(Math.max(HELM.count(h, 'gyro'), sh.isPod ? 1 : 0), Math.max(HELM.count(h, 'podrcs'), sh.isPod ? 1 : 0) * HELM.MODS.podrcs.f, !!sh.isPod, 3) : [];
  return FLIGHT.model(sh.parts, (x, y) => cellAt(sh, x, y) === -1, partMass, ex);
}
function shipStats(sh) {
  const s = { rcs: 0, rcsBurn: 0, mass: 0, thrust: 0, gen: 0, idle: 0, burn: 0, store: 0, shieldMax: 0, emitters: 0, tiles: 0, hp: 0, tanks: 0,
    gunpost: false, engpost: false, scanner: false, spinalDps: 0, dps: 0, range: 0, genFuel: 0, genNuke: 0, heatEff: 1, swDraw: 0, swHeat: 0 };
  sh.parts.forEach(p => {
    if (!p.alive) return; const d = PD(p);
    s.mass += d.m + d.w * d.h * HULL_MASS_PER_SLOT; s.tiles += d.w * d.h; s.hp += p.hp;
    const rdy = SWITCH.ready(p);   // a switched-off or spooling block does not work (src/switches.js)
    if (roleOf(p.t) === 'tank') s.tanks++; if (p.t === 'scanner' && rdy) { s.scanner = true; s.scanPart = true; } if (p.t === 'drones' && rdy) s.drones = (s.drones || 0) + 1;
    if (HELM.isHelm(p.t)) { s.helmSensors = HELM.count(p, 'sensors') > 0; s.store += HELM.count(p, 'batt') * HELM.MODS.batt.store + (sh.isPod ? TUNING.pod.store : 0); if (HELM.count(p, 'sensors')) s.scanner = true; s.firectl = HELM.count(p, 'firectl') > 0; s.gyros = HELM.count(p, 'gyro'); s.podF = HELM.count(p, 'podrcs') * HELM.MODS.podrcs.f; }
    s.store += d.store || 0; if (rdy) { s.shieldMax += d.shield || 0; if (d.shield) s.emitters++; if (!(sh.isPod && HELM.isHelm(p.t))) s.idle += d.idle || 0; } s.dps += d.dps || 0;   // a lone pod pays no helm idle: its battery is for its thrusters, air is its own clock
    if (SWITCH.can(p.t)) { const sd = SWITCH.spoolDraw(p); s.idle += sd; s.swDraw += sd + (rdy ? d.idle || 0 : 0); }
    if (p.t === 'spinal') s.spinalDps += d.dps;
    if (WEAPON[p.t]) s.range = Math.max(s.range, WEAPON[p.t].range);
    if (roleOf(p.t) === 'drive' && !(p.o & 3) && openBehind(sh, p)) { s.thrust += d.thrust; s.burn += d.burn; }   // turned drives brake and steer; only forward ones are the main drive
    if (roleOf(p.t) === 'rcs') { s.rcs += d.rcs; s.rcsBurn += d.burn; }
  });
  s.fm = flightModel(sh);
  s.fuelCap = sh.parts.reduce((a, p) => a + (p.alive && roleOf(p.t) === 'tank' ? (PD(p).fuelcap || 0) : 0), 0);   // shoot a tank off and its fuel goes with it
  if (sh.fuel == null || sh.fuel > s.fuelCap) sh.fuel = s.fuelCap;
  const dryTanks = TUNING.fuel.enabled && sh.fuel <= 0; s.fuelBurn = 0;
  sh.parts.forEach(p => { if (!p.alive) return; const d = PD(p); if (!d.gen) return; if (d.fuel && (!s.tanks || dryTanks)) return; const lvl = p.t === 'nuke' ? (sh.reactor == null ? 1 : sh.reactor) : SWITCH.level(p), out = d.gen * lvl; s.gen += out; if (d.fuel) { s.fuelBurn += d.fuel * lvl; if (p.t === 'nuke') s.genNuke += out; else { s.genFuel += out; s.fuelBurnGen = (s.fuelBurnGen || 0) + d.fuel * lvl; } } });
  s.gunpost = !!crewSkill(sh, 'gunner'); s.engpost = !!crewSkill(sh, 'engineer');   // a seated gunner / engineer
  s.lockR = !sh.parts.some(p => p.alive && HELM.isHelm(p.t)) ? 0 : s.scanPart ? LOCK_RANGE.scanner : s.firectl ? LOCK_RANGE.firectl : s.helmSensors ? LOCK_RANGE.sensors : LOCK_RANGE.cockpit;
  if (s.engpost) s.gen = Math.round(s.gen * (1 + 0.02 * crewSkill(sh, 'engineer')));
  s.swHeat = SWITCH.heatOfDraw(s.swDraw);   // switched blocks turn their draw into a little heat
  if (TUNING.heat.enabled) { s.heatEff = HEAT.efficiency(sh.heat || 0); s.gen *= s.heatEff; s.thrust *= s.heatEff; }   // a hot ship makes less power and thrust
  { const A = TUNING.ammo; let cap = 0, rack = false;   // ammo: racks hold rounds; rounds weigh something, so a spent ship is lighter
    sh.parts.forEach(p => { if (!p.alive) return; const d = PD(p); if (d.ammo) { cap += d.ammo; rack = true; } });
    if (rack) sh.hadRack = true;   // shoot the racks off and the rounds go with them
    if (!rack && !sh.hadRack) cap = A.emergencyPerWeapon * sh.parts.filter(p => p.alive && ammoCost(p.t)).length;
    s.ammoCap = cap; s.ammoRack = rack; if (sh.ammo == null || sh.ammo > cap) sh.ammo = cap;
    if (rack) s.mass += sh.ammo * A.unitMass; }
  s.mass *= TUNING.flight.weight || 1;
  return s;
}
// ---------- heat (rules in src/heat.js; everything here is skipped while TUNING.heat.enabled is false) ----------
function radiatorsOf(sh) {   // living radiators with their open sides; recomputed only when the hull grid changes
  if (sh._radGrid === sh.grid && sh._rads) return sh._rads;
  const out = HEAT.outsideSpace(sh.W, sh.H, (x, y) => sh.grid[y][x] >= 0);
  const list = [];
  sh.parts.forEach(p => { if (!p.alive) return; const d = PD(p); if (d.cool) list.push({ cells: d.cool, internal: true }); if (d.rad) list.push({ cells: d.rad, sides: HEAT.openSides(p.x, p.y, d.w, d.h, out) }); });
  sh._radGrid = sh.grid; sh._rads = list; return list;
}
// Reactor switch (Taylor Dec 1: every block will get on/off with its own times; the reactor is first). Output follows sh.reactor (0..1):
// up over nuclearSpoolSeconds, down over nuclearShutdownSeconds. Off means no output and so no waste heat, but the ship runs on its batteries.
function reactorTick(sh) {
  if (!sh.parts.some(p => p.alive && p.t === 'nuke')) return;
  const T = TUNING.heat, on = sh.reactorOn !== false, lvl = sh.reactor == null ? 1 : sh.reactor;
  sh.reactor = on ? Math.min(1, lvl + TICK / T.nuclearSpoolSeconds) : Math.max(0, lvl - TICK / T.nuclearShutdownSeconds);
}
// Block switches: each living switchable part spools toward its setting; spooling up pauses while the ship is short of power.
function switchTick(sh) { sh.parts.forEach(p => { if (p.alive) SWITCH.step(p, TICK, !sh.brown); }); }
function switchGroups(sh) {   // switchable part types this ship has alive, in a fixed order, with their parts
  const g = {}; sh.parts.forEach(p => { if (p.alive && SWITCH.can(p.t)) (g[p.t] = g[p.t] || []).push(p); });
  return Object.keys(TUNING.switches.blocks).filter(t => g[t]).map(t => ({ t, parts: g[t] }));
}
// Taylor Dec 4: fuel generators follow demand. Power with nowhere to go last tick (batteries full: sh.powerOverflow) is taken off the
// fuel generators first (they throttle), then the reactor (it can't, so its unused output is heat, as before).
function genUse(sh) {
  const st = sh.st, over = Math.max(0, sh.powerOverflow || 0);
  if (!TUNING.heat.fuelFollowsDemand) return { fuelUsed: st.genFuel, nukeUnused: HEAT.nuclearUnused(st.genNuke, over), fuelBurn: st.fuelBurn };
  const spare = Math.min(st.genFuel, over), frac = st.genFuel > 0 ? 1 - spare / st.genFuel : 1;
  return { fuelUsed: st.genFuel - spare, nukeUnused: HEAT.nuclearUnused(st.genNuke, over - spare), fuelBurn: Math.max(0, st.fuelBurn - (st.fuelBurnGen || 0) * (1 - frac)), frac };
}
function sinkFill(sh) { let s = 0, c = 0; sh.parts.forEach(p => { const d = PD(p); if (p.alive && d.sink) { s += p.sinkHeat || 0; c += HEAT.sinkSpec(d.sink).cap; } }); return { stored: s, cap: c }; }
function heatTick(sh) {
  if (!TUNING.heat.enabled) { sh.heat = 0; return; }
  const st = sh.st, eff = HEAT.efficiency(sh.heat || 0);
  const u = genUse(sh);
  const made = HEAT.sourceRate(u.fuelUsed, (sh.throttle > 0.05 ? st.burn : 0) + (sh.rcsFire > 0.05 ? st.rcsBurn : 0), u.nukeUnused / TICK) + (st.swHeat || 0);
  sh.heatRate = made;
  const pumps = sh.brown ? 0 : sh.parts.reduce((a, p) => a + (p.alive && PD(p).pump && SWITCH.ready(p) ? (TUNING.heat.pumpByCells[PD(p).pump] || {}).cool || 0 : 0), 0);   // a browned-out pump stops
  // heat sinks: a sink that is destroyed or breaks away dumps what it held into the ship, so it can't be used to throw heat away
  const sinks = [];
  sh.parts.forEach(p => { const d = PD(p); if (!d.sink) return; if (!p.alive) { if (p.sinkHeat) { sh.heat = (sh.heat || 0) + p.sinkHeat; p.sinkHeat = 0; } return; } sinks.push({ p, cells: d.sink, stored: p.sinkHeat || 0 }); });
  sh.heat = HEAT.stepSinks(sh.heat || 0, made, HEAT.coolingOf(radiatorsOf(sh)) * eff + pumps, sinks, TICK);
  sinks.forEach(k => { k.p.sinkHeat = k.stored; });
  const hot = HEAT.status(sh.heat);
  if (hot === 'warn' && !sh.hotWarned && sh === D.me) { sh.hotWarned = true; log('Ship is running hot. Power and thrust are falling.', 'bad'); }
  if (hot === 'ok') sh.hotWarned = false;
  const dmg = HEAT.meltdownDamage(sh.heat, TICK);
  if (dmg) {
    if (sh === D.me && !sh.meltWarned) { sh.meltWarned = true; log('MELTDOWN. The hull is cooking itself. Stop firing and cut the drive.', 'bad'); }
    const live = sh.parts.map((p, i) => i).filter(i => sh.parts[i].alive); const i = live[Math.floor(Math.random() * live.length)];
    if (i != null) { const P = sh.parts[i]; P.hp -= dmg; if (P.hp <= 0) destroyPart(sh, i, sh, null, []); }
  } else sh.meltWarned = false;
}
const heatShot = (sh, t) => { if (TUNING.heat.enabled) sh.heat = (sh.heat || 0) + HEAT.shotHeat(t); };
const partCentre = (p) => { const d = PD(p); return { x: p.x + d.w / 2, y: p.y + d.h / 2 }; };
function localToWorld(sh, lx, ly) {
  const dx = lx - sh.cx, dy = ly - sh.cy, c = Math.cos(sh.head), s = Math.sin(sh.head);
  return { x: sh.pos.x + dx * c - dy * s, y: sh.pos.y + dx * s + dy * c };
}
function worldToLocal(sh, wx, wy) { const dx = wx - sh.pos.x, dy = wy - sh.pos.y, c = Math.cos(-sh.head), s = Math.sin(-sh.head); return { x: sh.cx + dx * c - dy * s, y: sh.cy + dx * s + dy * c }; }
function dirToLocal(sh, vx, vy) { const c = Math.cos(-sh.head), s = Math.sin(-sh.head); return { x: vx * c - vy * s, y: vx * s + vy * c }; }

// ---------- hull skin: tiles merge into one plated hull; only exterior parts show ----------
const PLATES = ['#2c313a', '#2f343d', '#292e36', '#30363f'];
function skinKeyOf(sh) { return sh.parts.map(p => !p.alive ? 'x' : p.hp >= p.max ? '0' : p.hp > p.max / 2 ? '1' : '2').join(''); }
function bakeSkin(sh) {
  const key = skinKeyOf(sh);
  if (sh.skin && key === sh.skinKey) return;
  sh.skinKey = key;
  const W = sh.W * ART, H = sh.H * ART;
  const cv = sh.skin || document.createElement('canvas'); cv.width = W; cv.height = H;
  const c = cv.getContext('2d'), img = c.createImageData(W, H), D = img.data;
  const put = (x, y, h) => { if (x < 0 || y < 0 || x >= W || y >= H) return; const k = (y * W + x) * 4, v = rgb(h); D[k] = v[0]; D[k + 1] = v[1]; D[k + 2] = v[2]; D[k + 3] = 255; };
  const has = (tx, ty) => cellAt(sh, tx, ty) >= 0;
  const OUT = '#07090c', stripe = sh.side === 0 ? '#a4521e' : '#8a2228';
  for (let ty = 0; ty < sh.H; ty++) for (let tx = 0; tx < sh.W; tx++) {
    if (!has(tx, ty)) continue;
    const U = !has(tx, ty - 1), Dn = !has(tx, ty + 1), L = !has(tx - 1, ty), R = !has(tx + 1, ty);
    const base = PLATES[hs(tx >> 1, ty + sh.side * 7) % 4];
    for (let j = 0; j < ART; j++) for (let i = 0; i < ART; i++) {
      const px = tx * ART + i, py = ty * ART + j;
      const cut = (a, b) => a + b < 3 ? 'x' : (a + b === 3 ? 'o' : null);
      let k = null;
      if (U && L) k = k || cut(i, j); if (U && R) k = k || cut(7 - i, j); if (Dn && L) k = k || cut(i, 7 - j); if (Dn && R) k = k || cut(7 - i, 7 - j);
      if (k === 'x') continue;
      let col = base;
      const h = hs(px + sh.side * 999, py);
      if (h % 29 === 0) col = '#252a31';
      if (h % 41 === 0) col = '#3a404a';
      if ((i === 2 || i === 5) && (j === 2 || j === 5) && hs(tx, ty) % 3 === 0) col = '#4a5260';
      if ((tx % 2 === 0 && i === 0) || j === 0) col = '#1c2027';
      if (U && j === 3 && tx % 3 !== 2) col = stripe;
      if (U && j === 1) col = '#5a6474'; if (L && i === 1) col = '#4a5361';
      if (Dn && j === 6) col = '#16191e'; if (R && i === 6) col = '#16191e';
      if ((U && j === 0) || (Dn && j === 7) || (L && i === 0) || (R && i === 7) || k === 'o') col = OUT;
      put(px, py, col);
    }
  }
  sh.parts.forEach((p, idx) => {
    if (!p.alive) return;
    const d = PD(p), X0 = p.x * ART, Y0 = p.y * ART, PW = d.w * ART, PH = d.h * ART;
    const ring = (r0, r1, r2) => { for (let j = 0; j < PH; j++) for (let i = 0; i < PW; i++) { const dd = Math.hypot(i + 0.5 - PW / 2, j + 0.5 - PH / 2); if (dd <= r0) put(X0 + i, Y0 + j, '#5a6474'); else if (dd <= r1) put(X0 + i, Y0 + j, '#1a1e24'); else if (dd <= r2) put(X0 + i, Y0 + j, '#3c4450'); } };
    if (roleOf(p.t) === 'drive') {
      for (let j = 1; j < PH - 1; j++) for (let i = 2; i < 6; i++) put(X0 + i, Y0 + j, j === 1 ? '#3d4551' : '#1a1e24');
      if (openBehind(sh, p)) for (let j = 2; j < PH - 2; j++) { put(X0, Y0 + j, '#ff7a2a'); put(X0 + 1, Y0 + j, '#c4501c'); }
    } else if (roleOf(p.t) === 'rcs') {
      for (let j = 2; j < 6; j++) for (let i = 2; i < 6; i++) put(X0 + i, Y0 + j, (i === 2 || j === 2) ? '#3d4551' : '#1a1e24');
      const [ux, uy] = FLIGHT.DIRS[p.r || 0];   // nozzle on the side opposite the push
      for (let k = 2; k < 6; k++) { const a = ux ? (ux > 0 ? 0 : 7) : k, b = uy ? (uy > 0 ? 0 : 7) : k, a2 = ux ? (ux > 0 ? 1 : 6) : k, b2 = uy ? (uy > 0 ? 1 : 6) : k; put(X0 + a, Y0 + b, '#8a93a3'); put(X0 + a2, Y0 + b2, '#6a7282'); }
    } else if (p.t === 'lgun') ring(1.2, 2.2, 3.4);
    else if (p.t === 'hgun') ring(3, 8, 10.5);
    else if (p.t === 'bomb') { ring(3.5, 5.5, 7.5); for (let j = -1; j < 1; j++) for (let i = -1; i < 1; i++) put(X0 + PW / 2 + i, Y0 + PH / 2 + j, '#ff7a2a'); }
    else if (p.t === 'missile' || p.t === 'hmsl') {
      for (let j = 1; j < 7; j++) for (let i = 1; i < 7; i++) put(X0 + i, Y0 + j, '#22262d');
      for (const [a, b] of [[2, 2], [4, 2], [2, 4], [4, 4]]) { put(X0 + a, Y0 + b, '#0b0d10'); put(X0 + a + 1, Y0 + b, '#0b0d10'); put(X0 + a, Y0 + b + 1, '#0b0d10'); put(X0 + a + 1, Y0 + b + 1, p.t === 'hmsl' ? '#ffb547' : '#c4501c'); }
    } else if (p.t === 'spinal') {
      const o = p.o & 3, vert = o & 1, L = vert ? PH : PW, mid = (vert ? X0 + PW / 2 : Y0 + PH / 2);
      const at = (s, k, col) => vert ? put(mid + k, Y0 + s, col) : put(X0 + s, mid + k, col);   // s along the barrel, k across it
      for (let s = 0; s < L; s++) {
        at(s, -4, '#4c5564'); at(s, -3, '#22262d'); at(s, -2, '#0d0f13');
        at(s, -1, s % 4 === 0 ? '#ff6a2b' : '#3a170b'); at(s, 0, s % 4 === 2 ? '#ff6a2b' : '#3a170b');
        at(s, 1, '#0d0f13'); at(s, 2, '#22262d'); at(s, 3, '#16191e');
      }
      const m = o === 0 || o === 1 ? L - 1 : 0; at(m, -1, '#ffb35c'); at(m, 0, '#ffb35c');
    } else if (roleOf(p.t) === 'solar') {
      for (let j = 1; j < 7; j++) for (let i = 1; i < 7; i++) put(X0 + i, Y0 + j, (i % 3 === 0 || j % 3 === 0) ? '#0e1a2a' : ((i + j) % 5 === 0 ? '#3a6aa8' : '#1d3a66'));
    }
    if (p.hp < p.max) {
      const f = 1 - p.hp / p.max;
      for (let j = 0; j < PH; j++) for (let i = 0; i < PW; i++) {
        if (cellAt(sh, p.x + (i / ART | 0), p.y + (j / ART | 0)) !== idx) continue;
        const r = hs(X0 + i + 77, Y0 + j) % 100;
        if (r < f * 40) put(X0 + i, Y0 + j, r % 3 ? '#14110f' : '#3a1d10');
        else if (r < f * 44) put(X0 + i, Y0 + j, '#ff7a2a');
      }
    }
  });
  c.putImageData(img, 0, 0); sh.skin = cv;
}

// ---------- station backdrop: 160 x 100 tiles, same scale as the ships ----------
const STATION = { x: -440, y: -125, w: 400, h: 250, name: 'Kessa Citadel', canvas: null };
function bakeStation() {
  const S = STATION, P = 3, W = S.w * P, H = S.h * P, k = 2.5;
  const rects = [[16, 30, 128, 40], [0, 42, 160, 16], [56, 0, 48, 100], [30, 18, 20, 12], [110, 18, 20, 12], [30, 70, 20, 12], [110, 70, 20, 12]].map(r => r.map(v => Math.round(v * k)));
  const inS = (x, y) => rects.some(([a, b, w, h]) => x >= a && y >= b && x < a + w && y < b + h);
  const cv = document.createElement('canvas'); cv.width = W; cv.height = H;
  const c = cv.getContext('2d'), img = c.createImageData(W, H), D = img.data;
  const put = (x, y, h) => { const k = (y * W + x) * 4, v = rgb(h); D[k] = v[0]; D[k + 1] = v[1]; D[k + 2] = v[2]; D[k + 3] = 255; };
  for (let ty = 0; ty < S.h; ty++) for (let tx = 0; tx < S.w; tx++) {
    if (!inS(tx, ty)) continue;
    const U = !inS(tx, ty - 1), Dn = !inS(tx, ty + 1), L = !inS(tx - 1, ty), R = !inS(tx + 1, ty);
    const base = ['#272c34', '#2a2f37', '#242830', '#2d323b'][hs(tx >> 2, ty >> 2) % 4];
    for (let j = 0; j < P; j++) for (let i = 0; i < P; i++) {
      let col = base;
      if ((tx % 4 === 0 && i === 0) || (ty % 4 === 0 && j === 0)) col = '#1a1e24';
      const h = hs(tx * 4 + i, ty * 4 + j);
      const wv = hs(tx, ty * 3 + 1);
      if (i === 1 && j === 2 && wv % 7 === 0) col = wv % 3 ? '#6a5a40' : '#ffd9a0';
      if (U && j === 0 || L && i === 0) col = '#4c5564';
      if (Dn && j === P - 1 || R && i === P - 1) col = '#101216';
      put(tx * P + i, ty * P + j, col);
    }
  }
  // hangar mouth on the right arm, facing the fight
  for (let y = 115 * P; y < 135 * P; y++) for (let x = 375 * P; x < 400 * P; x++) put(x, y, (x + y) % 9 === 0 ? '#e8923a' : '#05070a');
  for (const [x, y] of [[0, 125], [399, 105], [399, 144], [200, 0], [200, 249]]) for (let j = 0; j < P; j++) for (let i = 0; i < P; i++) put(x * P + i, y * P + j, '#ff3b3b');
  c.putImageData(img, 0, 0); S.canvas = cv;
}

// ---------- duel state ----------
let D = null; // the running duel
const dEl = id => document.getElementById(id);

const OPPONENTS = {   // hidden: old hand-built ships kept as test fixtures only; the picker shows the Raider, the 15 station-bay ships and Mirror
  raider: { n: 'Raider', d: 'Sparrow-sized pirate with one light gun. Your first real fight.', f: () => raider() },
  scout: { n: 'Scout', hidden: true, d: 'The starter shuttle. Tiny, quick, one light gun. Hard to pin down, easy to break.', f: () => scout() },
  hauler: { n: 'Hauler', hidden: true, d: 'Mining frigate with a big hold and two light guns. Steady, and tougher than it looks.', f: () => hauler() },
  warship: { n: 'Warship', hidden: true, d: 'Capital ship. Heavy turrets, a railgun, missiles, big shields and repair drones. Slow to turn: get behind it.', f: () => warship() },
  needle: { n: 'Needle', hidden: true, d: 'One spinal railgun, nuclear reactor, armoured flanks, no gunner. Hits like a train, turns like one. Stay off its nose.', f: () => needle() },
  waspnest: { n: 'Waspnest', hidden: true, d: 'Eleven light guns, shields, generators. Death by a thousand cuts.', f: () => waspnest() },
  bomber: { n: 'Bomber', hidden: true, d: 'Two bomb launchers, full crew, heavy armour. Watch for the red rings and get clear.', f: () => bomber() },
  tug: { n: 'Tug', hidden: true, d: 'Warp tug with no guns. Target practice.', f: () => tug() },
  mirror: { n: 'Mirror', d: 'Your own current design. Find its weak spot before it finds yours.', f: () => ({ hull: state.hull, odd: state.odd, parts: state.parts.map(p => ({ ...p, seats: p.seats && p.seats.slice(), mods: p.mods && p.mods.slice() })) }) }
};

function startDuel(oppKey) {
  if (OPPONENTS[oppKey] && OPPONENTS[oppKey].tester && typeof TESTER !== 'undefined') return TESTER.start();   // the ship tester sets up its own area
  dEl('duel').classList.remove('testing');
  if (career() && careerShort(state.parts).length) {   // career: every non-starter part must be in your store
    dEl('duel').hidden = true;
    if (typeof setMsg === 'function') setMsg('<strong>Career: parts missing.</strong> You need ' + careerShort(state.parts).map(s => s.need - s.own + ' more ' + PARTS[s.t].n.toLowerCase()).join(', ') + '. Salvage them, buy them with scrap in Ship details, or switch to Sandbox.');
    return;
  }
  if (!bayOwned(state.hull)) {   // career: ships are built in your station's bay
    dEl('duel').hidden = true;
    if (typeof setMsg === 'function') setMsg('<strong>Career: build in Taylor’s Rest’s bay</strong>, or fit a construction module and use Space build. Or switch to Sandbox.');
    return;
  }
  const me = buildShip({ parts: state.parts, blocks: blockList() }, 'You', 0);
  const opp = OPPONENTS[oppKey];
  const them = buildShip(opp.f(), opp.n, 1);
  me.pos = { x: 0, y: 0 }; me.head = 0;
  them.pos = { x: 500, y: (Math.random() - 0.5) * 240 }; them.head = Math.PI;
  them.orders = { range: 'long', flee: 0, priority: 'weap', helm: 'auto' };
  const keepOrders = D && D.me ? D.me.orders : null;
  me.orders.range = 'long'; me.orders.helm = 'pilot'; me.orders.apGuns = apGunsSaved();
  if (keepOrders) me.orders = Object.assign({}, keepOrders);
  D = { me, them, ships: [me, them], wrecks: [], ejectT: -1, home: { x: -700, y: (Math.random() - 0.5) * 300 }, oppKey, xp: { sec: 0, blockAt: 0, blockDealt: 0, blocks: 0, gunner: 0, engineer: 0, pilot: 0, done: false }, T: 0, clock: 0, acc: 0, speed: 1, shots: [], parts: [], log: [], frames: [],
    lost: [[], []], pendingShots: [], proj: [], msl: [], volley: [], mouse: null, input: { turn: 0, thrust: 0, strafe: 0, boost: false }, over: null, replay: null, cam: { x: 250, y: 0, ppt: 2, mode: 'me' }, xray: false, pending: [], auto: groupAutoSaved() };
  me.locking = false; me.lock = 0; them.lock = 0;
  const roster = loadCrew(), hired = hireForSeats(me, roster), seated = seatCrew(me, roster);
  me.crew = seated.crew; me.crewAll = seated.all; me.crewExtra = seated.extra; them.crew = aiCrew(them, AI_SKILL[oppKey]); them.crewAll = []; them.crewExtra = {};
  for (const sh of [me, them]) { sh.st = shipStats(sh); sh.battery = sh.st.store; sh.shield = sh.st.shieldMax; }
  ammoIssue(me); fuelIssue(me);   // career: the rounds and fuel you came home with, not a free refill
  D.crewNews = null; D.salv = null; D.net = null; D.noStation = false; D.career = career(); D.design = state.parts.map(p => p.t); D.lostParts = null; if (dEl('d-leave')) dEl('d-leave').hidden = true; if (dEl('d-hold')) { dEl('d-hold').hidden = true; dEl('d-holdp').hidden = true; }
  bakeSkin(me); bakeSkin(them);
  if (!STATION.canvas) bakeStation();
  recordFrame([]);
  dEl('duel').hidden = false;
  dEl('d-result').hidden = true; dEl('d-replay').hidden = true; dEl('d-controls').hidden = false; dEl('d-pick').hidden = true;
  dEl('d-title').textContent = 'Duel · vs ' + them.name;
  fitCamera();
  setSpeed(1);
  hired.forEach(r => log('A rookie ' + r.role + ', ' + r.name + ', takes an empty seat (skill ' + r.skill.toFixed(1) + ').', 'sys'));
  renderOrders(); renderHud(); renderLog();
  log('Contact. ' + them.name + ' at ' + (dist(me, them) * 4 / 1000).toFixed(1) + ' km. Its layout is hidden: hits and scans reveal it.', 'sys');
  if (opp.race) RACE.start(); else { RACE.stop(); shootHint(); }   // the race track: no opponent, just laps
  if (!D.raf) D.raf = requestAnimationFrame(loop);
}
const dist = (a, b) => Math.hypot(a.pos.x - b.pos.x, a.pos.y - b.pos.y);
const other = sh => sh === D.me ? D.them : (D.coop && sh === D.them && D.coop.tgShip) || D.me;   // a shared pirate may be chasing another player

// ---------- escape pod ----------
// The helm pod is a ship in a ship: eject it and it flies on its own with whatever mods it carries.
const EJECT_KICK = 80 / M_PER_TILE, EJECT_BOOST = 200 / M_PER_TILE;   // Taylor: eject with force   // m/s → tiles/s
// Salvage (Taylor: build, fly, fight, salvage, return, upgrade). After a win the wreck is yours: park alongside and
// your crew cuts parts loose into the hold. Fly home to Taylor's Rest to bank them. Die or leave first and the hold is lost.
const SALV = { beam: 200, pull: 4000, reach: 20, relV: 6, m3PerCell: 5, handSecPerCell: 6, toolSecPerCell: 1.5, KEY: 'drift.salvage' };
function salvStore() { try { return JSON.parse(localStorage.getItem(SALV.KEY) || '{}') || {}; } catch (_) { return {}; } }
function salvBank(list) { const st = salvStore(); list.forEach(t => { st[t] = (st[t] || 0) + 1; }); try { localStorage.setItem(SALV.KEY, JSON.stringify(st)); } catch (_) {} return st; }
const salvList = list => { const n = {}; list.forEach(t => { n[t] = (n[t] || 0) + 1; }); return Object.entries(n).map(([t, k]) => PARTS[t].n.toLowerCase() + (k > 1 ? ' ×' + k : '')).join(', '); };
function startSalvage() {
  const me = D.me, cap = me.parts.filter(p => p.alive && p.t === 'cargo').length * (PARTS.cargo.cargo || 20), tools = me.parts.filter(p => p.alive && p.t === 'salv' && SWITCH.ready(p)).length;
  D.salv = { cap, used: D.net ? netHold().reduce((v, t) => v + holdVol(t), 0) + oreTons(netOre()) : 0, tools, hold: [], cur: null, warned: {} };   // online: what you already carry takes room
  log(cap ? (tools ? 'The wreck is yours. Get within ' + Math.round(SALV.beam * M_PER_TILE) + ' m and your salvager beam pulls it in and holds it while the crew cuts parts into your hold. ' : 'The wreck is yours. Park alongside it (slow, close) to cut parts into your hold. ') + 'Then fly home to Taylor’s Rest to bank them. ' + (tools ? tools + ' salvager' + (tools > 1 ? 's' : '') + ' working.' : 'No salvager: the crew cuts by hand, slowly.') + ' Tap a part on the wreck to cut it next.'
          : 'The wreck is yours, but you have no cargo hold to carry anything. Fit cargo holds in the shipyard. Leave when ready.', 'good');
  dEl('d-leave').hidden = false; renderHold();
}
// Taylor: the salvager is a beam. In range it pulls the wreck in and holds it just off your nose, matching your speed,
// so the crew can cut while you move. More salvagers pull harder; a heavy wreck comes slowly.
// Taylor Dec 3: when you turn, the wreck swings round to your nose at TUNING.salvage.beamSwing rad/s instead of whipping across.
// The beam lets go on its own when nothing left on the wreck fits in your hold, and the Tractor button switches it off and on.
const salvFits = () => { const S = D.salv, w = D.them; if (!S || !S.cap || !w) return false; const room = S.cap - S.used; return w.parts.some(p => p.alive && PD(p).w * PD(p).h * SALV.m3PerCell <= room); };
const beamState = () => { const S = D.salv; if (!S || !D.me || !D.me.parts.some(p => p.alive && p.t === 'salv') || !D.them || !D.them.parts.some(p => p.alive)) return 'none'; return S.beamOff ? 'off' : salvFits() ? 'on' : 'full'; };
function tractor(w, dt) {
  const me = D.me; w.beam = false; if (me.dead || me.fled || me.isPod || me.brown) { w.tAng = null; return; }
  const tools = me.parts.filter(p => p.alive && p.t === 'salv' && SWITCH.ready(p)).length; if (!tools || !w.parts.some(p => p.alive)) return;
  const bs = beamState(); if (D.salv && D.salv.shownBs !== bs) renderHold();   // keep the Tractor button's label in step (hold emptied, wreck stripped)
  if (bs !== 'on') { if (bs === 'full' && D.salv && !D.salv.warned.beamFull && dist(me, w) <= SALV.beam + w.radius + me.radius) { D.salv.warned.beamFull = true; log('Hold full: the tractor lets the wreck go. Drop something to grab it again, or fly home.', 'sys'); renderHold(); } w.tAng = null; return; }
  if (dist(me, w) > SALV.beam + w.radius + me.radius) { w.tAng = null; return; }
  w.beam = true;
  if (w.tAng == null) w.tAng = Math.atan2(w.pos.y - me.pos.y, w.pos.x - me.pos.x);   // grab it where it is, then bring it round to your nose
  w.tAng += clamp(angNorm(me.head - w.tAng), -TUNING.salvage.beamSwing * dt, TUNING.salvage.beamSwing * dt);
  const off = me.radius + w.radius + 3, tx = me.pos.x + Math.cos(w.tAng) * off, ty = me.pos.y + Math.sin(w.tAng) * off;
  const wm = w.parts.filter(p => p.alive).reduce((a, p) => a + partMass(p), 0) || 1, a = clamp(tools * SALV.pull / wm, 1, 30);
  const ex = tx - w.pos.x, ey = ty - w.pos.y, e = Math.hypot(ex, ey), sp = e > 0.01 ? Math.min(25, Math.sqrt(2 * a * e) * 0.7, e * 2) / e : 0;   // reel it in and stop it on the spot, no bounce
  const wx = me.vel.x + ex * sp, wy = me.vel.y + ey * sp;
  const dvx = wx - w.vel.x, dvy = wy - w.vel.y, m = Math.hypot(dvx, dvy), k = m > 0 ? Math.min(m, a * dt) / m : 0;
  w.vel.x += dvx * k; w.vel.y += dvy * k; w.spin = (w.spin || 0) * (1 - Math.min(1, 2 * dt));
}
function salvageTick() {
  if (D.salv) D.salv.working = false;
  const me = D.me, w = D.them, S = D.salv, home = !!D.home && Math.hypot(me.pos.x - D.home.x, me.pos.y - D.home.y) < HOME_R;
  if (home && D.net && netHold().length) { S.hold = netHold().concat(S.hold); netHold([]); }
  if (home && D.net && oreTons(netOre()) > 0) { const o = netOre(); S.ore = S.ore || {}; for (const k in o) S.ore[k] = (S.ore[k] || 0) + o[k]; netOre({}); }
  if (home && oreTons(S.ore) >= 0.5 && !S.hold.length) { const v = oreValue(S.ore), what = oreList(S.ore); scrap(v); S.ore = {}; endDuel('won', 'Home at ' + (D.net ? D.net.name : 'Taylor’s Rest') + '. Sold ' + what + ' for ' + v + ' scrap.'); return; }
  if (home && S.hold.length && oreTons(S.ore) >= 0.5) { const v = oreValue(S.ore), what = oreList(S.ore); scrap(v); S.ore = {}; salvBank(S.hold); S.banked = S.hold.slice(); netReport({ t: 'bank', parts: S.hold.slice() }); endDuel('won', 'Home at ' + (D.net ? D.net.name : 'Taylor’s Rest') + '. Banked: ' + salvList(S.hold) + '. Sold ' + what + ' for ' + v + ' scrap.'); return; }
  if (home && S.hold.length) { salvBank(S.hold); S.banked = S.hold.slice(); netReport({ t: 'bank', parts: S.hold.slice() }); endDuel('won', 'Home at ' + (D.net ? D.net.name : 'Taylor’s Rest') + '. Banked: ' + salvList(S.hold) + '.'); return; }
  const left = w.parts.filter(p => p.alive);
  if (!left.length) { if (!S.warned.empty) { S.warned.empty = true; log('Nothing left on the wreck. Fly home to bank your hold.', 'sys'); } return; }
  const near = dist(me, w) < w.radius + SALV.reach || (w.beam && dist(me, w) < me.radius + w.radius + SALV.reach), slow = Math.hypot(me.vel.x - w.vel.x, me.vel.y - w.vel.y) < SALV.relV;
  if (near && !S.zoomed) { S.zoomed = true; zoomOnWreck(); }   // first time alongside: zoom in so you can tap parts
  if (!near || !slow) { if (S.cur) { log(near ? 'Salvage paused: match the wreck’s speed.' : 'Salvage paused: get alongside the wreck.', 'sys'); S.cur = null; } return; }
  if (!S.cur) {   // the part you tapped, if it fits; else the best part that still fits: weapons first, then the heaviest
    const vol = p => PD(p).w * PD(p).h * SALV.m3PerCell, room = S.cap - S.used;
    const filler = p => p.t === 'blk' && w.parts.some(f => f.alive && HELM.isFrame(f.t) && HELM.inside(f, p));   // a pod frame's empty cells go with the frame
    const fits = left.filter(p => vol(p) <= room && !filler(p)).sort((a, b) => (!!WEAPON[b.t] - !!WEAPON[a.t]) || (PARTS[b.t].m || 0) - (PARTS[a.t].m || 0));
    if (S.pick && S.pick.alive && vol(S.pick) <= room) { fits.unshift(S.pick); S.pick = null; }
    if (!fits.length) { if (!S.warned.full) { S.warned.full = true; log(S.cap ? 'Hold full (' + Math.round(S.used) + ' of ' + S.cap + ' m³). Fly home to bank it.' : 'No cargo hold. Leave when ready.', 'sys'); } return; }
    const p = fits[0], cells = PD(p).w * PD(p).h;
    S.cur = { p, prog: 0, need: cells * (S.tools ? SALV.toolSecPerCell / S.tools : SALV.handSecPerCell), vol: vol(p) };
    log('Cutting loose their ' + PD(p).n.toLowerCase() + ' (' + Math.ceil(S.cur.need) + ' s).', 'me');
  }
  if (S.tools && toolsStalled(me)) return;
  S.cur.prog += TICK; if (S.tools) S.working = true;
  if (S.cur.prog >= S.cur.need) {
    const p = S.cur.p, pd0 = PD(p), pc = localToWorld(w, p.x + pd0.w / 2, p.y + pd0.h / 2); (D.fx = D.fx || []).push({ k: 'cut', x: pc.x, y: pc.y, t0: D.clock, txt: pd0.n });
    p.alive = false; p.hp = 0; p.salvaged = true;
    if (HELM.isFrame(p.t)) w.parts.forEach(q => { if (q.t === 'blk' && q.alive && HELM.inside(p, q)) { q.alive = false; q.hp = 0; } });
    rebuildGrid(w);
    S.hold.push(p.t); S.used += S.cur.vol; S.cur = null; netReport({ t: 'salvaged', part: p.t });
    log('In the hold: ' + PD(p).n.toLowerCase() + '. Hold ' + Math.round(S.used) + ' of ' + S.cap + ' m³.', 'good'); renderHold();
  }
}
// the hold panel: what you carry (volume each) and Drop to throw one overboard and free the room
const holdVol = t => PARTS[t].w * PARTS[t].h * SALV.m3PerCell;
function renderHold() {
  const b = dEl('d-hold'), pnl = dEl('d-holdp'), S = D && D.salv; if (!b || !pnl) return;
  if (!S || D.over) { b.hidden = true; pnl.hidden = true; if (dEl('d-beam')) dEl('d-beam').hidden = true; return; }
  b.hidden = false; b.textContent = 'Hold ' + Math.round(S.used) + '/' + S.cap;
  const tb = dEl('d-beam'); if (tb) { const bs = beamState(); S.shownBs = bs; tb.hidden = bs === 'none'; tb.textContent = { on: 'Tractor: on', off: 'Tractor: off', full: 'Tractor: hold full' }[bs] || 'Tractor'; tb.setAttribute('aria-pressed', bs === 'on'); }
  const n = {}; S.hold.forEach(t => { n[t] = (n[t] || 0) + 1; });
  const rows = Object.entries(n).sort((a, b) => PARTS[b[0]].m - PARTS[a[0]].m);
  const ores = Object.entries(S.ore || {}).filter(([, t]) => t >= 0.5);
  pnl.innerHTML = '<h4>CARGO HOLD · ' + Math.round(S.used) + ' of ' + S.cap + ' m³</h4>' + (!S.cap ? '<div class="empty">No cargo hold fitted.</div>' : !rows.length && !ores.length ? '<div class="empty">Empty.</div>' :
    rows.map(([t, k]) => '<div class="hrow"><span>' + PARTS[t].n + (k > 1 ? ' ×' + k : '') + ' · ' + holdVol(t) + ' m³</span><button type="button" class="btn" data-drop="' + t + '">Drop</button></div>').join('') +
    ores.map(([k, t]) => '<div class="hrow"><span>' + ORE[k].n + ' · ' + Math.round(t) + ' t</span><button type="button" class="btn" data-drop="ore:' + k + '">Drop</button></div>').join(''));
}
function dropHold(t) {
  if (t.startsWith('ore:') && D && D.salv && !D.over) { const k = t.slice(4), S = D.salv; S.used -= S.ore[k] || 0; delete S.ore[k]; S.warned.mineFull = false; log('Dumped the ' + ORE[k].n.toLowerCase() + '.', 'sys'); renderHold(); return; }
  const S = D && D.salv, i = S ? S.hold.indexOf(t) : -1; if (i < 0 || D.over) return;
  S.hold.splice(i, 1); S.used -= holdVol(t); S.warned.full = false; S.warned.beamFull = false; if (!S.hold.includes(t)) netReport({ t: 'dropped', part: t });
  log('Dropped ' + PARTS[t].n.toLowerCase() + ' overboard. Hold ' + Math.round(S.used) + ' of ' + S.cap + ' m³.', 'sys');
  renderHold();
}
// Salvage zoom: centre between you and the wreck, close enough that the wreck fills about a third of the screen.
// Taylor Dec 4 ("quest marker is covered"): an edge arrow slides in along its line until no card or the log sits on it.
function clearOfCards(cx, cy, a, k) {
  const cv = space(); if (!cv) return k; const o = cv.getBoundingClientRect();
  const rs = [...document.querySelectorAll('.tut-card.on, #d-log')].map(e => e.getBoundingClientRect()).filter(r => r.width && r.height);
  const hit = (x, y) => rs.some(r => x + o.left > r.left - 24 && x + o.left < r.right + 24 && y + o.top > r.top - 24 && y + o.top < r.bottom + 24);
  while (k > 60 && hit(cx + Math.cos(a) * k, cy + Math.sin(a) * k)) k -= 8;
  return k;
}
function zoomOnWreck() {
  const cv = space(); if (!cv || !cv.clientWidth) return;
  const w = cv.clientWidth, h = Math.max(1, cv.clientHeight - 120), a = D.me.pos, b = D.them.pos;
  const fitBoth = Math.min(w / (Math.abs(a.x - b.x) + 2 * D.them.radius + 20), h / (Math.abs(a.y - b.y) + 2 * D.them.radius + 20));
  const want = 0.35 * Math.min(w, h) / (2 * D.them.radius);
  D.cam.ppt = clamp(Math.min(want, fitBoth), D.cam.ppt, 48);   // only ever zooms in
  D.cam.mode = 'both'; D.cam.salvAuto = true; renderOrders();
}
// Taylor: choose what to cut. Tap a part on the wreck: it is cut next (the current cut stops). Tap it again to unpick.
function salvPickAt(x, y) {
  const S = D.salv, w = D.them; if (!S || !w.dead) return false;
  const p0 = screenToWorld(x, y), l = worldToLocal(w, p0.x, p0.y);
  let k = cellAt(w, Math.floor(l.x), Math.floor(l.y));
  if (k < 0 || !w.parts[k].alive) {   // a fat finger: nearest live cell within 2 tiles
    let best = 9;
    for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) { const j = cellAt(w, Math.floor(l.x) + dx, Math.floor(l.y) + dy), d = Math.hypot(dx, dy); if (j >= 0 && w.parts[j].alive && d < best) { best = d; k = j; } }
    if (best > 2.5) return false;
  }
  const p = w.parts[k], vol = PD(p).w * PD(p).h * SALV.m3PerCell;
  if (S.pick === p) { S.pick = null; log('Unpicked. The crew chooses what to cut.', 'sys'); return true; }
  if (S.cur && S.cur.p === p) return true;
  if (vol > S.cap - S.used) { log('Their ' + PD(p).n.toLowerCase() + ' won’t fit: ' + vol + ' m³, ' + (S.cap - S.used) + ' free. Drop something from the hold.', 'sys'); return true; }
  S.pick = p; if (S.cur) S.cur = null;
  log('Cut next: their ' + PD(p).n.toLowerCase() + '.', 'me');
  return true;
}
function leaveSalvage() {
  if (!D || D.over || !D.salv) return;
  if (D.net) { const h = netHold().concat(D.salv.hold), o = netOre(); for (const k in D.salv.ore || {}) o[k] = (o[k] || 0) + D.salv.ore[k]; netHold(h); netOre(o);
    const what = [h.length ? salvList(h) : '', oreList(o)].filter(Boolean).join(', ');
    endDuel('won', what ? 'Hold aboard: ' + what + '. Bank it at any station.' : 'You left.'); return; }
  endDuel('won', D.salv.hold.length ? 'You left before reaching Taylor’s Rest. The unbanked hold (' + salvList(D.salv.hold) + ') is lost.' : 'You left the wreck behind.');
}
// ---------- career economy (Taylor: "Both") ----------
// Career mode: starter parts are free. Any other part needs a banked copy in the store, or scrap to buy one.
// Scrap comes from melting banked parts. Parts lost with your ship (destroyed, or the whole hull) leave the store.
// Sandbox (the default): build anything, as before. Salvage still banks.
const ECON = { FREE: new Set(['blk', 'pod', 'cabin', 'genS', 'miner', 'helmS', 'bridge', 'life', 'drive', 'rcs', 'solar', 'rad', 'radL', 'ic', 'icL', 'sink', 'sinkL', 'radH', 'pump', 'ammoS', 'ammoM', 'ammoL', 'gen', 'batt', 'tank', 'lgun', 'frame', 'armour', 'cargo', 'salv']),
  CAREER: 'drift.career', SCRAP: 'drift.scrap' };
const lsGet = (k, d) => { try { const v = localStorage.getItem(k); return v == null ? d : JSON.parse(v); } catch (_) { return d; } };
const lsSet = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (_) {} };
// ---------- crew XP (src/rpg.js rules; direction.md section 19) ----------
// Gunner pays a 300 XP block for every 30 s of fighting that removes at least 40 HP (max 2 a fight), and 200 XP for winning a
// fight where you dealt at least 20. Targets with no weapons (the tug) are practice and pay nothing. Engineer XP waits for
// manual systems actions (power tasking, heat): the engineer's automatic patching is passive and pays none.
const RPG_KEY = 'drift.rpg';
let RPGS = null;
function rpgState() {
  if (RPGS) return RPGS;
  const st = RPG.fresh(), saved = lsGet(RPG_KEY, null);
  if (saved && typeof saved === 'object') RPG.TREES.forEach(t => { if (saved[t] && saved[t].xp > 0) st[t].xp = Math.floor(saved[t].xp); if (saved[t] && Array.isArray(saved[t].picks)) st[t].picks = saved[t].picks.filter(id => RPG.NODE[id]); st.shareCarry = saved.shareCarry || 0; });
  return (RPGS = st);
}
function rpgPay(tree, xp, why) {
  const st = rpgState(), before = RPG.TREES.map(t => RPG.level(st, t)), p0 = st.pilot.xp;
  RPG.award(st, tree, xp); lsSet(RPG_KEY, st);
  if (D && D.xp) { D.xp[tree] += xp; D.xp.pilot += st.pilot.xp - p0 - (tree === 'pilot' ? xp : 0); }
  const L = RPG.level(st, tree); log('+' + xp + ' ' + tree + ' XP: ' + why + ' (level ' + L + ')', 'good');
  RPG.TREES.forEach((t, i) => { const now = RPG.level(st, t); if (now > before[i]) log('Your ' + t + ' reached level ' + now + '.', 'good'); });
}
function rpgTick() {   // once a second
  const me = D.me, them = D.them; if (!D.xp || D.test || D.over || !me || !them || me === them || me.dead || me.fled || them.dead) return;
  if (!them.parts.some(p => p.alive && WEAPON[p.t])) return;   // no guns: practice target
  D.xp.sec++;
  if (D.xp.sec - D.xp.blockAt >= 30) {
    if (me.dealt - D.xp.blockDealt >= 40 && D.xp.blocks < 2) { D.xp.blocks++; rpgPay('gunner', 300, 'sustained fire'); }
    D.xp.blockAt = D.xp.sec; D.xp.blockDealt = me.dealt;
  }
}
function rpgFightEnd(kind) {
  if (!D.xp || D.xp.done) return; D.xp.done = true;
  const me = D.me, them = D.them; if (!me || !them || me === them || !them.parts.some(p => WEAPON[p.t])) return;   // a target that never had guns is practice
  if (kind === 'won' && me.dealt >= 20) rpgPay('gunner', 200, 'fight won');
}
function career(on) { if (on !== undefined) lsSet(ECON.CAREER, !!on); return !!lsGet(ECON.CAREER, false); }
function scrap(add) { const n = Math.max(0, (+lsGet(ECON.SCRAP, 0) || 0) + (add || 0)); if (add) lsSet(ECON.SCRAP, n); return n; }
const partPrice = t => Math.max(1, Math.round((PARTS[t].m || 1) * 2)), scrapValue = t => Math.max(1, Math.round(PARTS[t].m || 1));
const isFree = t => ECON.FREE.has(t);
function ownedOf(t) { return isFree(t) ? Infinity : salvStore()[t] || 0; }
function setOwned(t, n) { const st = salvStore(); if (n > 0) st[t] = n; else delete st[t]; lsSet(SALV.KEY, st); }
function careerShort(parts) {   // non-starter parts the design uses beyond what's in the store
  const need = {}; parts.forEach(p => { if (!isFree(p.t)) need[p.t] = (need[p.t] || 0) + 1; });
  return Object.entries(need).filter(([t, n]) => n > ownedOf(t)).map(([t, n]) => ({ t, need: n, own: ownedOf(t) }));
}
// Building (Taylor): stations are just giant ships. You start in Taylor's Rest's 10×6 ship bay. A construction module on any
// ship opens the builder around that ship in space ("Space build"), up to the module's area: the ship can grow itself (a miner
// into a mining factory) or anything else that fits. Career: modules cost scrap, so they are the way up. Sandbox: classic sizes too.
const REST_BAY = { w: 10, h: 6 };
const FORGE = { forgeS: { w: 40, h: 24 }, forgeM: { w: 80, h: 48 }, forgeL: { w: 160, h: 96 }, forgeX: { w: 400, h: 240 } };   // Taylor: the biggest one should be silly big
function forgeArea(parts) { let best = null; (parts || state.parts).forEach(p => { const f = FORGE[Array.isArray(p) ? p[0] : p.t]; if (f && (!best || f.w * f.h > best.w * best.h)) best = f; }); return best; }
function syncBay() { HULLS.bay.w = REST_BAY.w; HULLS.bay.h = REST_BAY.h; const f = forgeArea(); if (f) { HULLS.space.w = f.w; HULLS.space.h = f.h; HULLS.space.slots = f.w * f.h; } }
function buildBays() { const f = forgeArea() || state.hull === 'space'; return (career() ? ['bay'] : ['shuttle', 'corvette', 'frigate', 'bay']).concat(f ? ['space'] : []); }
function bayOwned(h) {   // career: a hull size is yours if it fits in Taylor's Rest's bay or in this ship's Space build area
  if (!career() || h === 'bay') return true; const H = HULLS[h], f = forgeArea(), fit = A => A && H.w <= A.w && H.h <= A.h;
  return h === 'space' ? !!f : fit(REST_BAY) || fit(f);
}
function bayLock(h) { return ''; }
function buyPart(t) { if (isFree(t)) return true; const c = partPrice(t); if (scrap() < c) return false; scrap(-c); setOwned(t, ownedOf(t) + 1); return true; }
function scrapPart(t) { const n = salvStore()[t] || 0; if (!n) return false; setOwned(t, n - 1); scrap(scrapValue(t)); return true; }
function careerLosses(kind) {   // what this fight cost you from the store
  if (!D.career) return [];
  const shipGone = kind === 'lost' || D.me.isPod || D.me.dead;
  const gone = shipGone ? D.design.filter(t => !isFree(t)) : D.me.parts.filter(p => !p.alive && !p.salvaged && !isFree(p.t)).map(p => p.t);
  gone.forEach(t => setOwned(t, ownedOf(t) - 1));
  return gone;
}
const HOME_R = 25, POD_AIR = 300;   // reach within this many tiles of your home station; the pod's air lasts this many seconds
const podClear = tg => (D.T - D.ejectT < 8 ? 1e9 : Math.max(200, (tg.st.range || 0) * 1.25));   // clear = 8 s alive and well outside their guns
// Taylor Dec 3 pod rework: the pod is the frame; it can eject while the cockpit inside it is alive
const podOf = sh => !sh.isPod && !sh.dead && sh.parts.find(f => f.alive && HELM.isFrame(f.t) && sh.parts.some(q => q.alive && HELM.isHelm(q.t) && HELM.inside(f, q)));
// Taylor Dec 3: the pod's warp works for the whole ship while the pod is aboard: it charges slowly, speed is capped and the weapons are off meanwhile
const shipWarping = sh => !!(D && D.podJump && D.podJump.ship && sh === D.me && !sh.isPod);
const podHP = sh => sh.parts.reduce((a, q) => a + (q.alive ? q.hp : 0), 0);   // the whole pod's hit points: a hit anywhere on it shows here
function podFlightDefaults() {   // (renders the bar so the pod buttons show straight away)   // Taylor Dec 3: every pod ejects with auto brake off and grip on (for this flight; your saved settings are untouched)
  autoBrake = 0; ASSIST = true;
  const ab = dEl('d-ab'), abv = dEl('d-abv'), as = dEl('d-assist'); if (ab) ab.value = 0; if (abv) abv.textContent = 'Off'; if (as) { as.textContent = 'Grip: on'; as.setAttribute('aria-pressed', true); }
  if (D.me.orders) D.me.orders.helm = 'pilot';   // you fly it until you pick Autopilot home
  try { renderOrders(); } catch (_) {}
}
function ejectPod(sh, why, dir) {   // dir: world angle to fire the pod out; default away from the enemy
  const f = podOf(sh); if (!f || !D || D.over) return null;
  const fd = PD(f), at = localToWorld(sh, f.x + fd.w / 2, f.y + fd.h / 2);
  // Taylor Dec 3: the pod takes everything in its frame with it
  const inner = sh.parts.filter(q => q.alive && q !== f && HELM.inside(f, q) && q.t !== 'blk'), cells = HELM.frameCells({ x: 0, y: 0, o: f.o });
  const pod = buildShip({ parts: [{ t: f.t, x: 0, y: 0, o: f.o }].concat(inner.map(q => ({ t: q.t, x: q.x - f.x, y: q.y - f.y, o: q.o, g: q.g, r: q.r, seats: q.seats, mods: q.mods }))), blocks: cells, ejected: true }, sh === D.me ? 'Your escape pod' : sh.name + ' pod', sh.side);
  pod.isPod = true; inner.forEach((q, k) => { const n = pod.parts[k + 1]; n.hp = q.hp; n.cd = q.cd; }); pod.parts.forEach(q => { q.known = true; });
  pod.maxHP = pod.parts.reduce((a, q) => a + (q.max || 0), 0);
  pod.crew = sh.crew; pod.crewAll = sh.crewAll; pod.crewExtra = sh.crewExtra; pod.orders = { ...sh.orders, helm: 'pilot' };
  pod.retreat = sh !== D.me;                            // an enemy pod runs on its own; yours is yours to fly
  pod.st = shipStats(pod); pod.battery = pod.st.store;
  const tg = other(sh), ax = sh.pos.x - tg.pos.x, ay = sh.pos.y - tg.pos.y, al = Math.hypot(ax, ay) || 1;
  const kick = EJECT_KICK;
  pod.pos = { x: at.x, y: at.y }; pod.head = sh.head; pod.omega = sh.omega || 0;
  const ux = dir == null ? ax / al : Math.cos(dir), uy = dir == null ? ay / al : Math.sin(dir);
  pod.vel = { x: sh.vel.x + ux * kick, y: sh.vel.y + uy * kick };
  if (dir != null) pod.head = dir;
  // the hull is left behind: dead, drifting, still a target until it fades
  f.alive = false; inner.forEach(q => { q.alive = false; q.hp = 0; }); sh.parts.forEach(q => { if (q.t === 'blk' && HELM.inside(f, q)) q.alive = false; }); rebuildGrid(sh);
  sh.dead = true; sh.wreck = true; sh.spin = (Math.random() - 0.5) * 0.4;
  D.wrecks.push(sh);
  D.ships[D.ships.indexOf(sh)] = pod;
  if (sh === D.me) D.me = pod; else D.them = pod;
  D.ejectT = D.T;
  if (pod === D.me) podFlightDefaults();
  if (pod === D.me && !D.home) { D.rescue = { at: D.T + TUNING.pod.rescueTime }; log('Rescue beacon on: no station here, so a tug is on its way (about ' + TUNING.pod.rescueTime + ' s). Stay alive and clear of their guns. Or charge Warp home if the battery allows.', 'sys'); }
  bakeSkin(pod);
  spark(at, '#ffd27a', 22); spark(at, '#ff7a2a', 14);   // the charge that blows the pod clear
  log((sh === D.me || pod === D.me ? 'EJECT. ' : sh.name + ' ejects. ') + (why || '') + ' The pod is away' + (kick === EJECT_BOOST ? ' on its booster' : '') + '.', pod === D.me ? 'bad' : 'good');
  if (pod === D.me) { log('Get to ' + (D.home ? (D.net && D.net.station ? D.net.name : 'Taylor’s Rest') : 'safety') + ' before your air runs out (' + POD_AIR + ' s). Autopilot home flies you there; Warp home jumps there (' + TUNING.pod.jumpCost + ' battery, ' + TUNING.pod.jumpCharge + ' s to charge); or fly it yourself.', 'sys'); }   // Taylor Dec 3: say what to do
  return pod;
}

function log(text, who) { D.log.push({ t: D.T, text, who }); if (D.log.length > 60) D.log.shift(); renderLog(); }

// an engine shot off can leave the thrust off centre: say so once, and what the flight computer does about it
function checkBalance(sh) {
  const fm = sh.st.fm, off = Math.abs(fm.off) > FLIGHT.DRIVE_TRIM && sh.st.thrust > 0;
  if (off && !sh.offWarned) {
    sh.offWarned = true;
    const who = sh === D.me ? 'Your' : sh.name + '’s', keep = fm.caps.driveRaw ? Math.round(100 * fm.caps.driveAcc / fm.caps.driveRaw) : 0;
    log(who + ' thrust is off centre after losing a drive. The flight computer eases off the other side to fly straight: about ' + keep + '% of thrust left.', sh === D.me ? 'bad' : 'good');
  }
  if (!off) sh.offWarned = false;
}
// ---------- combat tick ----------
function combatTick() {
  D.T++;
  rpgTick();
  const events = [], shotsRec = D.pendingShots.splice(0);
  D.ships.forEach(sh => { if (sh.remote) { sh.st = shipStats(sh); return; } if (!sh.dead && !sh.fled) { reactorTick(sh); switchTick(sh); sh.st = shipStats(sh); fuelTick(sh); heatTick(sh); sh.parts.forEach(p => { if (p.cd > 0) p.cd--; }); checkBalance(sh); } });
  D.lost[0][D.T] = 0; D.lost[1][D.T] = 0;
  for (const sh of (Math.random() < 0.5 ? D.ships : [...D.ships].reverse())) if (coopMayFire(sh) && !sh.asleep && !sh.remote && !(D.tut && D.tut.hold && sh === D.them)) fireAll(sh, other(sh), shotsRec);
  if (D.test) TESTER.hits();   // tester: a hit wakes a sleeping group (before repairs patch it)
  for (const sh of D.ships) {
    if (sh.dead || sh.fled || sh.remote) continue;   // a player's ship in a duel repairs in its own game
    const st = sh.st = shipStats(sh);
    if (!sh.brown && st.emitters) sh.shield = Math.min(st.shieldMax, sh.shield + engRegen(sh) * st.emitters);
    if (st.engpost) { // engineer patches the worst-hit part a little every tick
      let w = null; for (const p of sh.parts) if (p.alive && p.hp < p.max && (!w || p.hp / p.max < w.hp / w.max)) w = p;
      if (w) w.hp = Math.min(w.max, w.hp + Math.max(1, Math.round(crewSkill(sh, 'engineer') / 3)) * (hasTrait(sh, 'engineer', 'wrench') ? 2 : 1));
    }
    if (st.drones && !sh.brown) {   // repair drones: patch the worst-hit living parts
      let budget = st.drones * PARTS.drones.repair;
      const hurt = sh.parts.filter(p => p.alive && p.hp < p.max).sort((a, b) => a.hp / a.max - b.hp / b.max);
      for (const p of hurt) { if (budget <= 0) break; const add = Math.min(budget, p.max - p.hp); p.hp += add; budget -= add; }
    }
    sh.shield = Math.min(sh.shield, st.shieldMax);
    const tg = other(sh);
    if (st.scanner && !tg.dead && dist(sh, tg) < 300 && D.T % 3 === 0) {
      const hidden = tg.parts.filter(p => p.alive && !p.known);
      if (hidden.length) { const p = hidden[Math.floor(Math.random() * hidden.length)]; p.known = true; if (sh === D.me) log('Scanner reads their ' + PD(p).n.toLowerCase() + '.', 'me'); }
    }
  }
  // end conditions
  const me = D.me, them = D.them;
  if (!D.over && D.tut && typeof TUT !== 'undefined') TUT.tick();   // the tutorial's steps (src/tutorial.js)
  if (D.test) { if (!D.over) TESTER.tick(); return; }   // ship tester (src/tester.js): its own rules, no fight ending, nothing recorded
  if (!D.over && D.pvp) pvpCheck();
  else if (!D.over) {
    if (me.isPod) {   // only the pod is left: fly it home to the station, or don't make it
      if (me.dead) endDuel('lost', 'Your escape pod was destroyed. All hands lost.');
      else if (D.home && Math.hypot(me.pos.x - D.home.x, me.pos.y - D.home.y) < HOME_R) { D.podSafe = true; endDuel('lost', 'Your ship is lost, but you flew the pod back to ' + (D.net && D.net.station ? D.net.name : 'Taylor’s Rest') + '. Your crew made it. The wreck is still out there.'); }
      else if (D.podJump && podHP(me) < D.podJump.hp) { const back = TUNING.pod.hitSetback; D.podJump.at = Math.min(D.T + TUNING.pod.jumpCharge, D.podJump.at + back); D.podJump.hp = podHP(me); log('Hit! The warp charge slips back ' + back + ' s.', 'bad'); }   // Taylor Dec 3: a hit ticks the timer back, it doesn't reset it
      else if (D.podJump && D.T >= D.podJump.at) { me.battery = Math.max(0, me.battery - TUNING.pod.jumpCost); D.podSafe = true; endDuel('lost', 'Your ship is lost, but the pod warped home on its battery. Your crew made it. The wreck is still out there.'); }
      else if (D.rescue && D.T >= D.rescue.at) { const fee = Math.min(TUNING.pod.rescueFee, scrap()); if (fee) scrap(-fee); D.podSafe = true; endDuel('lost', 'Your ship is lost, but a rescue tug picked up your pod. Your crew made it' + (fee ? ' (the tug charged ' + fee + ' scrap)' : '') + '. The wreck is still out there.'); }
      else if (D.T - D.ejectT >= POD_AIR) endDuel('lost', D.home ? 'The pod’s air ran out before you reached the station. All hands lost.' : 'The pod’s air ran out. There was no station here to fly to. All hands lost.');
      else if (D.T - D.ejectT >= POD_AIR - 30 && !D.airWarn) { D.airWarn = true; log('Pod air: 30 seconds left.', 'bad'); }
    }
    else if (me.dead && them.dead) endDuel('draw', 'Both ships destroyed.');
    else if (me.dead) endDuel('lost', helmName(me) + ' was destroyed. Everyone in it was lost.' + (D.salv && D.salv.hold.length ? ' The hold went with it.' : ''));
    else if (D.podJump && D.podJump.ship && podHP(me) < D.podJump.hp) { const back = TUNING.pod.hitSetback; D.podJump.at = Math.min(D.T + TUNING.pod.shipWarpCharge, D.podJump.at + back); D.podJump.hp = podHP(me); log('Hit! The warp charge slips back ' + back + ' s.', 'bad'); }
    else if (D.podJump && D.podJump.ship && D.T >= D.podJump.at) { me.battery = Math.max(0, me.battery - TUNING.pod.shipWarpCost); endDuel('fled', 'You warped out on the pod’s drive and made it home.'); }
    else if (them.dead) { rpgFightEnd('won'); if (!D.salv) { if (!D.net) log('Their bridge is gone. ' + them.name + ' is a wreck.', 'good'); startSalvage(); } salvageTick(); if (!D.over) mineTick(); }
    else if (D.race) { }   // a race runs until you leave
    else if (me.fled) endDuel('fled', 'You broke off and escaped.');
    else if (them.fled) endDuel('won', them.name + ' ran.');
    else if (D.T >= 600 && !D.net && !D.tut) endDuel('draw', 'Time limit reached.');   // online: no clock, and a friend may still be fighting it   // 10 minutes: tough targets take a while with light guns
    else if (!me.st.dps && !them.st.dps && !D.net) endDuel('draw', 'Neither ship has a working weapon left.');
    else if (!them.st.gen && them.battery < 1) { them.dead = true; log(them.name + ' has no power left. Its crew abandons ship: it’s a wreck.', 'good'); startSalvage(); }   // a dead hulk can be salvaged too
    else if (!me.st.gen && me.battery < 1) { if (!ejectPod(me, 'Power is gone.')) endDuel('lost', 'Your power is gone. You drift, helpless.'); }
  }
  recordFrame(shotsRec);
}

// Tools cost power while they work (Taylor Dec 2: yes). Salvagers draw PARTS.salv.work each while the beam holds the wreck
// or the crew is cutting; mining lasers draw PARTS.miner.work each while they mine. Short of power (brown-out) they stop until the battery recovers.
function toolDraw(sh) {
  if (sh !== D.me || !D.salv) return 0;
  const n = t => sh.parts.filter(p => p.alive && p.t === t && SWITCH.ready(p)).length;
  const salv = (D.salv.working || (D.them && D.them.beam)) ? n('salv') * (PARTS.salv.work || 0) : 0, mine = D.mineWorked ? n('miner') * (PARTS.miner.work || 0) : 0;
  sh.toolDraw = salv + mine; return sh.toolDraw;
}
function toolsStalled(me) {   // true (and says so once) when the ship is browned out and its tools have to wait
  if (!me.brown) return false;   // the warning below shows once per trip, not every time the battery dips
  if (D.salv && !D.salv.warned.toolPower && me === D.me) { D.salv.warned.toolPower = true; log('Not enough power for the tools. They stop until the battery recovers.', 'bad'); }
  return true;
}
const helmName = sh => { const h = sh.parts.find(p => HELM.isHelm(p.t)); return h && (h.t === 'cabin' || HELM.isPod(h.t)) ? 'Your pod cockpit' : 'Your cockpit'; };
function fireAll(sh, tg, shotsRec) {
  if (sh.dead || sh.fled || shipWarping(sh)) return;   // no weapons while the warp charges
  const st = sh.st;
  const podDraw = sh.isPod ? (sh.podUse || 0) * TUNING.pod.thrusterDraw : 0; sh.podUse = 0;
  let pool = sh.battery + st.gen - st.idle - (sh.throttle > 0.05 ? st.burn : 0) - (sh.rcsFire > 0.05 ? st.rcsBurn : 0) - toolDraw(sh) - podDraw;
  if (sh.isPod && sh === D.me && !sh.podLowSaid && st.store && pool > 0 && pool <= st.store * 0.25) { sh.podLowSaid = true; log('Pod battery low: save the thrusters for braking at the station.', 'bad'); }
  if (pool <= 0 && sh.isPod) { if (!sh.brown && sh === D.me) log('Pod battery flat: the pod thrusters are dead. The gyro still turns you, but you can only drift now.', 'bad'); sh.brown = true; pool = 0; }
  else if (pool < 0) { if (!sh.brown && sh === D.me) log('Power failure. Shields down until power recovers.', 'bad'); sh.brown = true; sh.shield = 0; pool = 0; }
  else sh.brown = false;
  if (tg.dead || tg.fled) { sh.powerOverflow = Math.max(0, pool - st.store); sh.battery = Math.min(st.store, pool); return; }
  const dx = tg.pos.x - sh.pos.x, dy = tg.pos.y - sh.pos.y, dd = Math.hypot(dx, dy);
  const rel = angNorm(Math.atan2(dy, dx) - sh.head);
  const tgSpeed = Math.hypot(tg.vel.x, tg.vel.y);
  const pilot = sh === D.me && sh.orders.helm !== 'auto';   // you fire by hand in every helm mode but the internal AI one
  let starved = 0, changed = false;
  if (!pilot) { // the computer flies this ship, so it also aims the rail and the bombs
    for (const p of sh.parts) {
      if (!p.alive || !(p.t === 'spinal' || p.t === 'bomb') || (p.cd || 0) > 0 || !SWITCH.ready(p)) continue;
      const cost = PD(p).fire;
      if (pool < cost) { starved++; continue; }
      if (p.t === 'spinal') {
        const ray = railRay(sh, p); aimRail(sh, ray);
        if (!traceRail(ray, tg).length) continue;
        if (!takeAmmo(sh, 'spinal')) continue;
        pool -= cost; heatShot(sh, 'spinal'); fireRail(sh, p, shotsRec);
      } else if (dd < WEAPON.bomb.range) {
        const lead = dd / BOMB.speed, aim = { x: tg.pos.x + tg.vel.x * lead + (Math.random() - 0.5) * (st.gunpost ? 12 : 24), y: tg.pos.y + tg.vel.y * lead + (Math.random() - 0.5) * (st.gunpost ? 12 : 24) };
        if (Math.hypot(aim.x - sh.pos.x, aim.y - sh.pos.y) < BOMB.blast + sh.radius + 4) continue;
        if (!takeAmmo(sh, 'bomb')) continue;
        pool -= cost; fireBomb(sh, p, aim);
      }
    }
  }
  const locked = sh.lock >= 1, crewGuns = apCrew(sh), autoG = g => D.auto[g] || crewGuns;   // Taylor Dec 4: Orders > Autopilot guns: Crew fires all = every group fires at the lock while the autopilot flies
  if (pilot && !(locked && [1, 2, 3].some(autoG))) { sh.starved = starved; sh.powerOverflow = Math.max(0, pool - st.store); sh.battery = Math.min(st.store, pool); return; }   // flying by hand: only groups you set to Auto fire on their own, and only at a lock (Taylor Dec 2)
  for (const wt of WEAPON_ORDER) {
    const W = WEAPON[wt];
    for (const p of sh.parts) {
      if (!p.alive || p.t !== wt || !SWITCH.ready(p)) continue;
      if (pilot && (!autoG(p.g) || (D.aim && D.aim.g === p.g) || (D.queued && D.queued[p.g]))) continue;   // a queued hand shot isn't stolen by auto-fire   // your group: auto switched off, or you're aiming it by hand
      if (dd > W.range) continue;
      if (!hasLine(sh, p, tg.pos.x, tg.pos.y)) continue;   // its line to them crosses your own ship
      if (W.every && (p.cd || 0) > 0) continue;
      const cost = volleyCost(wt);
      if (pool < cost) { starved++; continue; }
      if (!takeAmmo(sh, wt)) continue;
      pool -= cost; heatShot(sh, wt);
      if (W.every) p.cd = W.every;
      if (locked) changed = shoot(sh, tg, p, wt, dd, tgSpeed, shotsRec) || changed;
      else changed = aimedShot(sh, tg, p, aiAim(sh, tg, p), shotsRec) || changed;   // the computer leads the target by eye
    }
  }
  sh.starved = starved;
  sh.powerOverflow = Math.max(0, pool - st.store);
  sh.battery = Math.min(st.store, pool);
  if (changed) detachLoose(tg);
}

// Targeting factor for auto weapons: gun accuracy x target size x range x how fast the target crosses your sights x lock.
function hitChance(sh, tg, wt) {
  const W = WEAPON[wt], dx = tg.pos.x - sh.pos.x, dy = tg.pos.y - sh.pos.y, dd = Math.hypot(dx, dy) || 1;
  if (dd > W.range || !(sh.lock >= 1)) return 0;
  let acc = W.acc * Math.min(1, Math.sqrt(tg.st.tiles / W.sig));
  acc *= clamp(1 - dd / (W.range * 1.2), 0.2, 1);   // accuracy falls off steadily with distance
  const rvx = tg.vel.x - sh.vel.x, rvy = tg.vel.y - sh.vel.y, trans = Math.abs(rvx * dy - rvy * dx) / dd;
  acc /= 1 + trans / SPD * W.sig / 300;
  acc *= gunMul(sh); // the pilot can work the guns, badly; a gunner does it properly, better with skill
  return Math.min(0.97, acc);
}
function lockTime(sh, tg) { let t = 2.5; t *= lockMul(sh); if (sh.st.scanner) t *= 0.8; if (sh.st.firectl) t *= 0.8; if (tg.parts.some(p => p.alive && p.t === 'jammer' && SWITCH.ready(p))) t *= 2; return t; }
function updateLock(sh, dt) {
  const tg = other(sh), want = sh === D.me && sh.orders.helm !== 'auto' ? sh.locking || apCrew(sh) : true;
  const ok = want && !tg.dead && !tg.fled && dist(sh, tg) <= (sh.st.lockR || 0), prev = sh.lock || 0;
  sh.lock = ok ? Math.min(1, prev + dt / lockTime(sh, tg)) : Math.max(0, prev - dt * 0.8);
  if (sh === D.me && prev < 1 && sh.lock >= 1) log(sh.orders.helm === 'auto' || apCrew(sh) ? 'Target locked. Your crew fires on its own.' : [1, 2, 3].some(g => D.auto[g] && sh.parts.some(p => p.alive && p.g === g && WEAPON[p.t])) ? 'Target locked. Your Auto groups are firing; tap the others to shoot.' : touchUI() ? 'Target locked. Tap Fire G1 to shoot.' : 'Target locked. Press 1 (or tap Fire G1) to shoot.', 'good');   // Carson, Dec 2: couldn't see how to fire
  if (sh === D.me && prev >= 1 && sh.lock < 1) log('Lock lost: they are past your ' + Math.round(sh.st.lockR) + '-tile lock range. Hold a group and drag to aim.', 'sys');
}

function shoot(sh, tg, p, wt, dd, tgSpeed, rec, round) {
  if (WEAPON[wt].kind === 'missile') { launchMissile(sh, tg, p, null); return false; }   // locked: it homes from launch
  if (!round && WEAPON[wt].burst > 1) queueBurst(sh, p, null);
  const W = WEAPON[wt];
  // Taylor: lock seemed to miss (a dice roll hit ~50% even point-blank, worse than aiming by hand). Locked fire now
  // flies a real round like hand aim: the computer leads the target, and gun and gunner wobble decide the rest.
  if (W.kind === 'turret') {
    const c0 = partCentre(p), f0 = localToWorld(sh, c0.x, c0.y), v = W.v || SHOT_SPEED[W.kind] || 240;
    let t = 0; for (let i = 0; i < 4; i++) t = Math.hypot(tg.pos.x + tg.vel.x * t - f0.x, tg.pos.y + tg.vel.y * t - f0.y) / v;
    return aimedShot(sh, tg, p, { x: tg.pos.x + tg.vel.x * t, y: tg.pos.y + tg.vel.y * t }, rec, true);
  }
  p.known = true;
  const c = partCentre(p), from = localToWorld(sh, c.x, c.y);
  const lands = Math.random() < hitChance(sh, tg, wt);
  let to, hit = false, destroyed = [];
  if (lands) {
    const res = applyHit(sh, tg, PARTS[wt].dps * DMG * (W.every || 1) / (W.burst || 1), W, wt);
    to = res.point; hit = res.hull ? 'hull' : 'shield'; destroyed = res.destroyed;
  } else {   // a miss passes clear beside the hull and keeps flying out to full range
    const ax = tg.pos.x - from.x, ay = tg.pos.y - from.y, L = Math.hypot(ax, ay) || 1, side = Math.random() < 0.5 ? -1 : 1;
    const off = side * (tg.radius + 1.5 + Math.random() * 4), px = ax + (-ay / L) * off, py = ay + (ax / L) * off, pl = Math.hypot(px, py) || 1;
    to = { x: from.x + px / pl * W.range, y: from.y + py / pl * W.range };
  }
  const len = hit ? dd : W.range, dur = W.kind === 'missile' ? 0.4 + len * 0.005 : 0.12 + len * 0.0012;
  const shot = { wt, from, to, hit, side: sh.side, t0: D.clock, dur, destroyed };
  if (hit) { shot.tgt = tg; shot.loc = worldToLocal(tg, to.x, to.y); }
  D.shots.push(shot); rec.push(shot);
  return destroyed.length > 0;
}

// ---------- aimed group fire (no lock needed) ----------
// The round flies to the point you picked at its own speed; it hits if the target is there when it arrives.
function aimedShot(sh, tg, p, aim, rec, round) {
  if (WEAPON[p.t].kind === 'missile') { launchMissile(sh, tg, p, aim); return false; }
  if (!round && WEAPON[p.t].burst > 1) queueBurst(sh, p, aim);
  const W = WEAPON[p.t], c = partCentre(p), from = localToWorld(sh, c.x, c.y), v = W.v || SHOT_SPEED[W.kind] || 240;
  p.known = true;
  // the round leaves along your aim line (plus gun and gunner wobble) and keeps going to the gun's full range
  const wob = (1.15 - W.acc * gunMul(sh)) * 0.1, a = Math.atan2(aim.y - from.y, aim.x - from.x) + (Math.random() - 0.5) * 2 * wob;
  const ux = Math.cos(a), uy = Math.sin(a), T = W.range / v;
  recoil(sh, p.t, ux, uy);
  // closest pass between the round and the target as both move (target keeps its velocity)
  const rx = from.x - tg.pos.x, ry = from.y - tg.pos.y, wx = ux * v - tg.vel.x, wy = uy * v - tg.vel.y, w2 = wx * wx + wy * wy || 1;
  // walk the round's path through the target's bounding circle and test the real hull cells (empty corners don't count)
  let tc = -1;
  const b2 = rx * wx + ry * wy, R = tg.radius + 0.5, disc = b2 * b2 - w2 * (rx * rx + ry * ry - R * R);
  if (!tg.dead && !tg.fled && disc > 0) {
    const t0 = Math.max(0, (-b2 - Math.sqrt(disc)) / w2), t1 = Math.min(T, (-b2 + Math.sqrt(disc)) / w2), dt = 0.3 / Math.sqrt(w2);
    for (let t = t0; t <= t1 && tc < 0; t += dt) {
      const l = worldToLocal(tg, tg.pos.x + rx + wx * t, tg.pos.y + ry + wy * t), k = cellAt(tg, Math.floor(l.x), Math.floor(l.y));
      if (k >= 0 && tg.parts[k].alive) tc = t;
    }
  }
  let hit = false, destroyed = [], shot;
  if (tc >= 0) {   // its path crosses a real part: it hits. No dice roll, so what you see is what lands.
    const res = applyHit(sh, tg, PD(p).dps * DMG * (W.every || 1) / (W.burst || 1), W, p.t);
    hit = res.hull ? 'hull' : 'shield'; destroyed = res.destroyed;
    shot = { wt: p.t, from, to: res.point, hit, side: sh.side, t0: D.clock, dur: Math.max(0.12, tc), destroyed, tgt: tg, loc: worldToLocal(tg, res.point.x, res.point.y) };
  } else shot = { wt: p.t, from, to: { x: from.x + ux * W.range, y: from.y + uy * W.range }, hit, side: sh.side, t0: D.clock, dur: Math.max(0.12, T), destroyed };
  D.shots.push(shot); rec.push(shot);
  return destroyed.length > 0;
}
// the computer's aim when it has no lock: lead the target, with an error that a good gunner shrinks
function aiAim(sh, tg, p) {
  const c = partCentre(p), from = localToWorld(sh, c.x, c.y), W = WEAPON[p.t];
  const t = Math.hypot(tg.pos.x - from.x, tg.pos.y - from.y) / (W.v || SHOT_SPEED[W.kind] || 240), sk = crewSkill(sh, 'gunner') || 2;
  const err = tg.radius * (1.6 - 0.1 * sk) + Math.hypot(tg.vel.x, tg.vel.y) * t * 0.25;
  return { x: tg.pos.x + tg.vel.x * t + (Math.random() - 0.5) * 2 * err, y: tg.pos.y + tg.vel.y * t + (Math.random() - 0.5) * 2 * err };
}

// ---------- aimed weapons ----------
// Railgun: fires down the nose (the mount gimbals ~2° toward the target) and punches through every part in its line.
// a rail fires out the way it faces: o = 0 nose, 1 starboard, 2 aft, 3 port (broadsides)
function railRay(sh, p) {
  const c = partCentre(p), o = p.o & 3, [fx, fy] = FLIGHT.DIRS[o], half = PARTS.spinal.w / 2, base = sh.head + o * Math.PI / 2;
  return { from: localToWorld(sh, c.x + fx * half, c.y + fy * half), ux: Math.cos(base), uy: Math.sin(base), base, R: WEAPON.spinal.range };
}
// which way most of a ship's live rails face (0-3), or -1 with none
function railFace(sh) { const n = [0, 0, 0, 0]; sh.parts.forEach(p => { if (p.alive && p.t === 'spinal') n[p.o & 3]++; }); const m = Math.max(...n); return m ? n.indexOf(m) : -1; }
function aimPoint(tg) { // middle of what's left of the hull (a split hull's old centre can be empty space)
  let x = 0, y = 0, n = 0;
  for (const p of tg.parts) if (p.alive) { const c = partCentre(p), k = PD(p).w * PD(p).h; x += c.x * k; y += c.y * k; n += k; }
  return n ? localToWorld(tg, x / n, y / n) : { ...tg.pos };
}
function aimRail(sh, ray) {
  const tg = other(sh); if (tg.dead || tg.fled) return false;
  const ap = aimPoint(tg), b = Math.atan2(ap.y - ray.from.y, ap.x - ray.from.x);
  if (Math.abs(angNorm(b - ray.base)) > gimbal(sh)) return false;
  ray.ux = Math.cos(b); ray.uy = Math.sin(b); return true;
}
function traceRail(ray, tg) {
  const out = []; if (tg.dead || tg.fled) return out;
  const rx = tg.pos.x - ray.from.x, ry = tg.pos.y - ray.from.y, along = rx * ray.ux + ry * ray.uy, perp = Math.abs(rx * ray.uy - ry * ray.ux);
  if (along < -tg.radius || along > ray.R + tg.radius || perp > tg.radius + 1) return out;
  const seen = new Set(), t1 = Math.min(ray.R, along + tg.radius + 1);
  for (let t = Math.max(0, along - tg.radius - 1); t <= t1; t += 0.25) {
    const l = worldToLocal(tg, ray.from.x + ray.ux * t, ray.from.y + ray.uy * t), cx = Math.floor(l.x), cy = Math.floor(l.y), i = cellAt(tg, cx, cy);
    if (i >= 0 && tg.parts[i].alive && !seen.has(i)) { seen.add(i); out.push({ i, cx, cy }); }
  }
  return out;
}
function fireRail(sh, p, rec) {
  const tg = other(sh), ray = railRay(sh, p); aimRail(sh, ray);
  const err = (Math.random() - 0.5) * 2 * shakeOf(sh), ca = Math.cos(err), sa = Math.sin(err); // hand shake on the trigger
  [ray.ux, ray.uy] = [ray.ux * ca - ray.uy * sa, ray.ux * sa + ray.uy * ca];
  p.cd = WEAPON.spinal.every; p.known = true; recoil(sh, 'spinal', ray.ux, ray.uy);
  const cells = traceRail(ray, tg), destroyed = [];
  let dmg = 90 * DMG, end = { x: ray.from.x + ray.ux * ray.R, y: ray.from.y + ray.uy * ray.R }, impact = null, hull = false, n = 0;
  if (cells.length) {
    impact = localToWorld(tg, cells[0].cx + 0.5, cells[0].cy + 0.5);
    if (tg.shield > 0) { const a = Math.min(tg.shield, dmg); tg.shield -= a; dmg -= a; sh.dealt += a; }
    for (const c of cells) {
      if (dmg <= 0) { end = localToWorld(tg, c.cx + 0.5, c.cy + 0.5); break; }
      const P = tg.parts[c.i]; if (!P.alive) continue;
      P.known = true; hull = true; n++;
      const take = Math.min(P.hp, dmg); P.hp -= take; dmg -= take; sh.dealt += take;
      if (P.hp <= 0) destroyPart(tg, c.i, sh, 'spinal', destroyed);
    }
    if (!hull) end = impact;
  }
  const shot = { wt: 'spinal', from: ray.from, to: end, impact, hit: cells.length ? (hull ? 'hull' : 'shield') : false, side: sh.side, t0: D.clock, dur: 0.15, destroyed };
  D.shots.push(shot); rec.push(shot);
  if (destroyed.length) detachLoose(tg);
  if (sh === D.me) log(!cells.length ? 'Rail missed. Put the nose on them.' : hull ? 'Rail hit: punched through ' + n + (n === 1 ? ' part.' : ' parts.') : 'Rail hit their shield.', cells.length ? 'good' : 'sys');
  return cells.length > 0;
}

// Bomb: a slow shell that bursts where you aimed (or on contact). Blast hurts any ship in range, yours included.
function fireBomb(sh, p, aim) {
  const c = partCentre(p), from = localToWorld(sh, c.x, c.y);
  let dx = aim.x - from.x, dy = aim.y - from.y; const L = Math.hypot(dx, dy) || 1, fuse = Math.min(L, WEAPON.bomb.range); dx /= L; dy /= L;
  p.cd = WEAPON.bomb.every; p.known = true;
  D.proj.push({ side: sh.side, owner: sh, x: from.x, y: from.y, ux: dx, uy: dy, fuse, flown: 0, from, land: { x: from.x + dx * fuse, y: from.y + dy * fuse }, t0: D.clock });
}
// ---------- homing missiles ----------
// Locked: the missile homes on the target from launch. Hand-aimed: it flies at your circle and its seeker
// picks up the enemy if they come within its reach and in front of it. It burns out after its range.
function launchMissile(sh, tg, p, aim) {
  const W = WEAPON[p.t], c = partCentre(p), from = localToWorld(sh, c.x, c.y);
  p.known = true;
  const at = aim || tg.pos, side = launchDir(sh, p, at.x, at.y), h = side != null ? side : Math.atan2(at.y - from.y, at.x - from.x);   // straight out of its open side, then it homes
  if (W.heat) { D.msl.push({ side: sh.side, owner: sh, x: from.x, y: from.y, h, aim: { ...at }, tgt: null, heat: true, speed: MSL.speed, fuel: W.range / MSL.speed, dmg: PD(p).dps * DMG * (W.every || 1), W, wt: p.t, trail: [], g: p.g }); return; }   // heat-seeker: flies at the aim point, its seeker picks the target
  D.msl.push({ side: sh.side, owner: sh, x: from.x, y: from.y, h, aim: aim ? { ...aim } : null, tgt: aim ? null : tg,
    speed: MSL.speed * (sh === D.me ? RPG.mult(rpgState(), 'speed', 'msl') : 1), fuel: W.range / MSL.speed * (sh === D.me ? RPG.mult(rpgState(), 'lifetime', 'msl') : 1), dmg: PD(p).dps * DMG * (W.every || 1), W, wt: p.t, trail: [], g: p.g, held: !!(aim && sh === D.me && D.aim && D.aim.fired && D.aim.g === p.g) });
}
// Heat signature (Dec 4): heat made per second (sh.heatRate, from heatTick) weighted up, plus the heat the ship holds.
const heatSig = sh => (sh.heatRate || 0) * TUNING.seeker.sigPerHeatRate + (sh.heat || 0);
function heatSeek(m) {   // the hottest enemy ship or flare in front of it and within its reach for that heat; re-chosen every step, so a flare can steal it
  const K = TUNING.seeker; let best = null, score = 0;
  const look = (o, sig, r) => { const dx = o.pos.x - m.x, dy = o.pos.y - m.y, d = Math.hypot(dx, dy); if (d > Math.min(K.seekMax, K.seekBase + K.seekPerSig * sig) + r) return;
    if (Math.abs(angNorm(Math.atan2(dy, dx) - m.h)) > K.cone) return; const sc = (sig + 1) / Math.max(10, d); if (sc > score) { score = sc; best = o; } };
  for (const sh of D.ships) if (sh.side !== m.side && !sh.dead && !sh.fled) look(sh, heatSig(sh), sh.radius);
  for (const f of D.flares || []) if (f.side !== m.side && !f.dead) look(f, f.heat, 0);
  if (best && best !== m.tgt && !best.flare && best === D.me && !m.warned) { m.warned = true; log('Heat-seeker on you! Cool down or turn away.', 'bad'); }
  m.tgt = best; if (best) m.aim = null;
}
function stepFlares(dt) {   // flares drift and burn out; each ship's launchers pop one when a heat-seeker closes on it
  const K = TUNING.seeker; D.flares = (D.flares || []).filter(f => { f.pos.x += f.vel.x * dt; f.pos.y += f.vel.y * dt; f.t -= dt; f.heat = K.flareHeat * Math.max(0, f.t / K.flareLife); return f.t > 0; });
  for (const sh of D.ships) {
    if (sh.dead || sh.fled) continue;
    if (sh.flares == null) sh.flares = sh.parts.filter(p => p.alive && p.t === 'flare').length * K.flarePer;
    if (!sh.flares || (sh.flareCd || 0) > D.clock || !sh.parts.some(p => p.alive && p.t === 'flare')) continue;
    const m = (D.msl || []).find(q => q.heat && !q.dead && q.tgt === sh && Math.hypot(q.x - sh.pos.x, q.y - sh.pos.y) < K.flarePopRange);
    if (!m) continue;
    const a = Math.atan2(sh.vel.y, sh.vel.x) + Math.PI + (Math.random() - 0.5);   // thrown out behind
    D.flares.push({ flare: true, side: sh.side, pos: { x: sh.pos.x, y: sh.pos.y }, vel: { x: sh.vel.x * 0.4 + Math.cos(a) * 30, y: sh.vel.y * 0.4 + Math.sin(a) * 30 }, t: K.flareLife, heat: K.flareHeat });
    sh.flares--; sh.flareCd = D.clock + K.flareCooldown;
    if (sh === D.me) log('Flare away (' + sh.flares + ' left).', 'good'); else log(sh.name + ' pops a flare.', 'sys');
  }
}
function stepMissiles(dt) {
  if (!D.msl) D.msl = [];
  stepFlares(dt);
  steerHeldMissiles();
  for (const m of D.msl) {
    if (m.dead) continue;
    const foe = D.ships.find(sh => sh.side !== m.side && !sh.dead && !sh.fled);
    if (m.tgt && (m.tgt.dead || m.tgt.fled)) m.tgt = null;
    if (m.heat) heatSeek(m);
    else if (!m.tgt && foe) {   // seeker: an enemy close and in front gets locked
      const dx = foe.pos.x - m.x, dy = foe.pos.y - m.y;
      if (Math.hypot(dx, dy) < MSL.seek + foe.radius && Math.abs(angNorm(Math.atan2(dy, dx) - m.h)) < MSL.cone) m.tgt = foe;
    }
    let want = m.h;
    if (m.tgt) {   // lead pursuit: steer for where they'll be when it gets there
      const t = Math.hypot(m.tgt.pos.x - m.x, m.tgt.pos.y - m.y) / (m.speed || MSL.speed);
      want = Math.atan2(m.tgt.pos.y + m.tgt.vel.y * t - m.y, m.tgt.pos.x + m.tgt.vel.x * t - m.x);
    } else if (m.aim) {
      if (Math.hypot(m.aim.x - m.x, m.aim.y - m.y) < 3) m.aim = null; else want = Math.atan2(m.aim.y - m.y, m.aim.x - m.x);
    }
    m.h += clamp(angNorm(want - m.h), -MSL.turn * dt, MSL.turn * dt);
    const ms = m.speed || MSL.speed; m.x += Math.cos(m.h) * ms * dt; m.y += Math.sin(m.h) * ms * dt; m.fuel -= dt;
    m.trail.push({ x: m.x, y: m.y }); if (m.trail.length > 14) m.trail.shift();
    let hitShip = null;
    for (const sh of D.ships) {
      if (sh.side === m.side || sh.dead || sh.fled || Math.hypot(sh.pos.x - m.x, sh.pos.y - m.y) > sh.radius + 2) continue;
      if (sh.shield > 0) { hitShip = sh; break; }   // the shield bubble stops it at the edge
      const l = worldToLocal(sh, m.x, m.y);
      for (let j = -1; j <= 1 && !hitShip; j++) for (let i = -1; i <= 1 && !hitShip; i++) { const k = cellAt(sh, Math.floor(l.x) + i, Math.floor(l.y) + j); if (k >= 0 && sh.parts[k].alive) hitShip = sh; }
      if (hitShip) break;
    }
    if (m.tgt && m.tgt.flare && Math.hypot(m.tgt.pos.x - m.x, m.tgt.pos.y - m.y) < TUNING.seeker.decoyedAt) { m.dead = true; spark({ x: m.x, y: m.y }, '#ffb547', 6); if (m.owner === D.me) log('Your heat-seeker went for a flare.', 'sys'); continue; }
    if (hitShip) {
      m.dead = true;
      const res = applyHit(m.owner, hitShip, m.dmg, m.W, m.wt);
      const shot = { wt: 'missile', from: res.point, to: res.point, hit: res.hull ? 'hull' : 'shield', side: m.side, t0: D.clock, dur: 0.01, destroyed: res.destroyed };
      D.shots.push(shot); D.pendingShots.push(shot);
      if (res.destroyed.length) detachLoose(hitShip);
    } else if (m.fuel <= 0) {
      m.dead = true; spark({ x: m.x, y: m.y }, '#8a93a3', 3);
      if (m.owner === D.me) log('Missile burned out.', 'sys');
    }
  }
  D.msl = D.msl.filter(m => !m.dead);
}
function stepProj(dt) {
  for (const b of D.proj) {
    if (b.dead) continue;
    const step = Math.min(BOMB.speed * dt, b.fuse - b.flown);
    b.x += b.ux * step; b.y += b.uy * step; b.flown += step;
    let hitShip = false;
    for (const sh of D.ships) {
      if (sh === b.owner || sh.dead || sh.fled || Math.hypot(sh.pos.x - b.x, sh.pos.y - b.y) > sh.radius + 2) continue;
      const l = worldToLocal(sh, b.x, b.y);
      for (let j = -1; j <= 1 && !hitShip; j++) for (let i = -1; i <= 1 && !hitShip; i++) { const k = cellAt(sh, Math.floor(l.x) + i, Math.floor(l.y) + j); if (k >= 0 && sh.parts[k].alive) hitShip = true; }
    }
    if (hitShip || b.flown >= b.fuse - 1e-6) detonate(b);
  }
  D.proj = D.proj.filter(b => !b.dead);
}
function detonate(b) {
  b.dead = true;
  const at = { x: b.x, y: b.y }, R = BOMB.blast, by = b.owner;
  const shot = { wt: 'bomb', from: b.from, to: at, hit: false, side: b.side, t0: D.clock, dur: 0.45, destroyed: [] };
  boom(at, 3);
  for (const sh of D.ships) {
    if (sh.dead || sh.fled || Math.hypot(sh.pos.x - at.x, sh.pos.y - at.y) > sh.radius + R) continue;
    const per = []; let total = 0;
    sh.parts.forEach((P, i) => {
      if (!P.alive) return; const d = PD(P); let m = 1e9;
      for (let y = 0; y < d.h; y++) for (let x = 0; x < d.w; x++) { const w = localToWorld(sh, P.x + x + 0.5, P.y + y + 0.5); m = Math.min(m, Math.hypot(w.x - at.x, w.y - at.y)); }
      if (m < R) { const v = BOMB.dmg * DMG * (1 - m / R); per.push([i, v]); total += v; }
    });
    if (!total) continue;
    let frac = 1;
    if (sh.shield > 0) { const a = Math.min(sh.shield, total); sh.shield -= a; if (sh !== by) by.dealt += a; frac = (total - a) / total; }
    shot.hit = frac > 0 ? 'hull' : (shot.hit || 'shield');
    const before = shot.destroyed.length; let n = 0;
    for (const [i, v] of per) {
      const P = sh.parts[i]; if (!P.alive || frac <= 0) continue;
      P.known = true; n++;
      const take = Math.min(P.hp, v * frac); P.hp -= take; if (sh !== by) by.dealt += take;
      if (P.hp <= 0) destroyPart(sh, i, by, 'bomb', shot.destroyed);
    }
    if (shot.destroyed.length > before) detachLoose(sh);
    if (sh === D.me && by === D.me) log('Your own bomb caught you: ' + n + ' parts hit.', 'bad');
    else if (by === D.me) log(frac > 0 ? 'Bomb hit: ' + n + ' parts in the blast.' : 'Bomb burst on their shield.', 'good');
    else if (sh === D.me) log('Their bomb hit you: ' + n + ' parts in the blast.', 'bad');
  }
  if (!shot.hit && by === D.me) log('Bomb missed.', 'sys');
  D.shots.push(shot); D.pendingShots.push(shot);
}

// Eject armed: the next touch anywhere in space aims the pod (arrow from your ship to your finger), release launches
function armEject(on) {
  if (!D) return; D.ejectArm = !!on && !D.over && !D.replay && !!podOf(D.me);
  dEl('d-ejectbar').hidden = !D.ejectArm; if (!D.ejectArm) dEl('d-ejectbar').classList.remove('aiming'); dEl('d-eject').setAttribute('aria-pressed', D.ejectArm);
}
// ---------- your trigger ----------
function pilotFire() {
  if (!D || D.over || D.replay) return;
  const sh = D.me; if (sh.dead || sh.fled) return;
  const sp = sh.parts.filter(p => p.alive && p.t === 'spinal');
  if (!sp.length) return;
  const live = sp.filter(p => SWITCH.ready(p)); if (!live.length) { flashFire('Offline'); return; }
  const ready = live.filter(p => !(p.cd > 0));
  if (!ready.length) { flashFire('Charging'); return; }
  if (D.clock < sh.actT) return; sh.actT = D.clock + ACT_LOCK;
  for (const p of ready) {
    if (sh.battery < PARTS.spinal.fire) { log('Not enough power for the rail: needs ' + PARTS.spinal.fire + '.', 'bad'); flashFire('No power'); break; }
    if (!takeAmmo(sh, 'spinal')) { log('Out of ammo for the rail.', 'bad'); flashFire('No ammo'); break; }
    sh.battery -= PARTS.spinal.fire; heatShot(sh, 'spinal'); fireRail(sh, p, D.pendingShots);
  }
  renderHud();
}
function playerBomb(pt) {
  if (!D || D.over || D.replay) return false;
  const sh = D.me; if (sh.dead || sh.fled) return false;
  const bs = sh.parts.filter(p => p.alive && p.t === 'bomb');
  if (!bs.length) return false;
  if (!bs.some(p => SWITCH.ready(p))) { log('Bomb launcher is switched off. Turn it on in Systems.', 'sys'); return true; }
  const p = bs.find(p => !(p.cd > 0) && SWITCH.ready(p));
  if (!p) { log('Bomb launcher reloading.', 'sys'); return true; }
  if (D.clock < sh.actT) return true;
  if (sh.battery < PARTS.bomb.fire) { log('Not enough power for a bomb: needs ' + PARTS.bomb.fire + '.', 'bad'); return true; }
  if (!takeAmmo(sh, 'bomb')) { log('Out of ammo for bombs.', 'bad'); return true; }
  sh.battery -= PARTS.bomb.fire; sh.actT = D.clock + ACT_LOCK; fireBomb(sh, p, pt); renderHud(); return true;
}
function groupKinds(g) { return [...new Set(D.me.parts.filter(p => p.g === g && WEAPON[p.t]).map(p => PD(p).n.toLowerCase() + 's'))].join(', '); }
// Per-group Auto (Taylor Dec 2): with a lock, a group on Auto fires at the locked ship every time it reloads. Tapping a group still
// fires it by hand, and holding it to aim takes it off the lock while you hold. So: autocannon on the lock, missiles where you point.
const GAUTO_KEY = 'drift.gauto', APGUNS_KEY = 'drift.apguns';
// Autopilot guns (Taylor Dec 4, "a switch for both"): 'you' = the autopilot only flies, you lock and fire (each group's Auto still works);
// 'crew' = while the autopilot flies, the crew locks on and every group fires at the lock. You can still fire and aim by hand.
const apCrew = sh => sh === D.me && sh.orders.helm !== 'pilot' && sh.orders.helm !== 'auto' && !sh.isPod && sh.orders.apGuns === 'crew';
function apGunsSaved() { try { return localStorage.getItem(APGUNS_KEY) === 'crew' ? 'crew' : 'you'; } catch (_) { return 'you'; } }
function groupAutoSaved() { try { const v = JSON.parse(localStorage.getItem(GAUTO_KEY)); if (v && typeof v === 'object') return { 1: !!v[1], 2: !!v[2], 3: !!v[3] }; } catch (_) {} return { 1: false, 2: false, 3: false }; }
function toggleGroupAuto(g) {
  if (!D || !D.me) return;
  D.auto[g] = !D.auto[g]; try { localStorage.setItem(GAUTO_KEY, JSON.stringify(D.auto)); } catch (_) {}
  log(D.auto[g] ? 'G' + g + ' Auto: fires at your lock each time it reloads' + (D.me.lock >= 1 ? '.' : ', once you have a lock.') + ' You can still fire or aim it by hand.' : 'G' + g + ' Auto off: it fires only when you tell it.', 'sys');
  renderOrders();
}
function setAuto(g) {
  if (!D || !D.me) return;
  log(D.me.orders.helm === 'auto' ? 'Autopilot fires group ' + g + ' (' + groupKinds(g) + ') for you.' : 'Group ' + g + ' fires on its own while you hold a lock. Hold the button and drag to aim it by hand.', 'sys'); renderOrders();
}
// One press = the whole group fires, staggered a few hundredths apart. Power for the volley comes out of the battery at once.
function fireGroup(g, aim) {
  if (!D || D.over || D.replay) return;
  const sh = D.me, tg = D.them; if (sh.dead || sh.fled) return;
  if (shipWarping(sh)) { log('Weapons are off while the warp charges. Tap Warp to stop it.', 'sys'); return; }
  if (sh.orders.helm === 'auto') { setAuto(g); return; }
  if (aim) return fireAimed(g, aim);
  const guns = sh.parts.filter(p => p.alive && p.g === g && WEAPON_ORDER.includes(p.t));
  if (!guns.length) return;
  if (D.clock < sh.actT) return;
  if (!(sh.lock >= 1) && guns.every(p => WEAPON[p.t].heat)) return fireAimed(g, { x: sh.pos.x + Math.cos(sh.head) * 300, y: sh.pos.y + Math.sin(sh.head) * 300 });   // heat-seekers need no lock: out ahead of the nose
  if (!(sh.lock >= 1)) { log('No lock. Hold G' + g + ' and drag the circle to aim, or get within ' + Math.round(sh.st.lockR) + ' tiles and lock.', 'sys'); flashGroup(g, 'Hold to aim'); return; }
  const dx = tg.pos.x - sh.pos.x, dy = tg.pos.y - sh.pos.y, dd = Math.hypot(dx, dy), rel = angNorm(Math.atan2(dy, dx) - sh.head);
  let n = 0, cool = 0, far = 0, arc = 0, poor = 0, dry = 0, off = 0;
  for (const p of guns) {
    const W = WEAPON[p.t];
    if (!SWITCH.ready(p)) { off++; continue; }
    if (p.cd > 0) { cool++; continue; }
    if (dd > W.range) { far++; continue; }
    if (!hasLine(sh, p, tg.pos.x, tg.pos.y)) { arc++; continue; }   // only the guns that bear fire
    const cost = volleyCost(p.t); if (sh.battery < cost) { poor++; continue; }
    if (!takeAmmo(sh, p.t)) { dry++; continue; }
    sh.battery -= cost; heatShot(sh, p.t); p.cd = W.every; p.known = true;
    D.volley.push({ at: D.clock + n * 0.06, sh, p });
    n++;
  }
  if (!n) { flashGroup(g, cool ? 'Reloading' : far ? 'Out of range' : arc ? 'No line' : dry ? 'No ammo' : off && !poor ? 'Offline' : 'No power'); return; }
  sh.actT = D.clock + ACT_LOCK;
  if (poor) log('Power ran short: ' + poor + ' gun' + (poor > 1 ? 's' : '') + ' in group ' + g + ' didn’t fire.', 'bad');
  renderOrders();
}
function fireAimed(g, aim) {
  if (shipWarping(D.me)) return;
  const sh = D.me, guns = sh.parts.filter(p => p.alive && p.g === g && WEAPON_ORDER.includes(p.t));
  if (!guns.length || D.clock < sh.actT) return;
  let n = 0, cool = 0, poor = 0, dry = 0, off = 0, blocked = 0;
  for (const p of guns) {
    const W = WEAPON[p.t];
    if (!SWITCH.ready(p)) { off++; continue; }
    if (p.cd > 0) { cool++; continue; }
    if (!hasLine(sh, p, aim.x, aim.y)) { blocked++; continue; }   // Taylor Dec 3: only the guns that bear fire
    const cost = volleyCost(p.t); if (sh.battery < cost) { poor++; continue; }
    if (!takeAmmo(sh, p.t)) { dry++; continue; }
    sh.battery -= cost; heatShot(sh, p.t); p.cd = W.every; p.known = true;
    D.volley.push({ at: D.clock + n * 0.06, sh, p, aim: { x: aim.x, y: aim.y } }); sh.aimPt = { x: aim.x, y: aim.y, t: D.clock, g };
    n++;
  }
  if (!n) { flashGroup(g, cool ? 'Reloading' : blocked ? 'No line' : dry ? 'No ammo' : off && !poor ? 'Offline' : 'No power');
    if (blocked && !cool && (D.noLineT || -9) < D.clock - 3) { D.noLineT = D.clock; log('G' + g + ' held fire: its guns can\u2019t see that spot (your hull is in the way, or they only point forward). Turn your nose toward it.', 'sys'); }
    return; }
  sh.actT = D.clock + ACT_LOCK;
  const far = guns.filter(p => Math.hypot(aim.x - sh.pos.x, aim.y - sh.pos.y) > WEAPON[p.t].range).length;
  if (far) log('Aimed past their range: ' + far + ' gun' + (far > 1 ? 's' : '') + ' fall short.', 'sys');
  if (poor) log('Power ran short: ' + poor + ' gun' + (poor > 1 ? 's' : '') + ' in group ' + g + ' didn’t fire.', 'bad');
  renderOrders();
}
// Held aim: hold a group and steer its circle; it fires once, there, when you let go. No lead: that's on you.
// (stepHeld is kept for the old fire-while-held mode, now off.)
const FIRE_WHILE_HELD = false;
const HELM_SHORT = { follow: 'Follow', circleL: 'Circle L', circleR: 'Circle R', strafeL: 'Strafe L', strafeR: 'Strafe R' };   // short labels so the bottom bar fits
const HELM_MODES = { pilot: 'Pilot: you', follow: 'Auto: follow', circleL: 'Auto: circle left', circleR: 'Auto: circle right', strafeL: 'Auto: strafe left', strafeR: 'Auto: strafe right' };
const onlyMissiles = g => { const gs = D.me.parts.filter(p => p.alive && p.g === g && WEAPON_ORDER.includes(p.t)); return gs.length && gs.every(p => p.t === 'missile' || p.t === 'hmsl'); };
function releaseHeld(g) { (D.msl || []).forEach(m => { if (m.owner === D.me && m.g === g) m.held = false; }); }
function releaseAim(a) {   // a drag (not a tap) on a group just ended: one volley at the circle
  if (!D || D.over || D.replay || D.me.dead || D.me.fled || D.me.orders.helm === 'auto') return;
  const sh = D.me, pt = screenToWorld(a.x, a.y), guns = sh.parts.filter(p => p.alive && p.g === a.g && WEAPON_ORDER.includes(p.t));
  if (!guns.length) { log(noWeapons(a.g), 'sys'); return; }
  sh.actT = Math.min(sh.actT, D.clock);   // a release always gets its shot
  if (guns.some(p => !(p.cd > 0))) { fireAimed(a.g, pt); return; }
  // still reloading: hold the shot and fire it the moment the guns are loaded
  D.queued = D.queued || {};
  D.queued[a.g] = { pt, until: D.clock + Math.max(...guns.map(p => p.cd || 0)) + 0.5 };
  flashGroup(a.g, 'Queued');
}
function stepQueued() {   // released shots waiting on a reload
  if (!D.queued || D.over || D.replay) return;
  const sh = D.me;
  for (const g in D.queued) {
    const q = D.queued[g];
    if (D.clock > q.until || sh.dead || sh.fled) { delete D.queued[g]; continue; }
    const guns = sh.parts.filter(p => p.alive && p.g === +g && WEAPON_ORDER.includes(p.t));
    if (guns.some(p => !(p.cd > 0))) { delete D.queued[g]; sh.actT = Math.min(sh.actT, D.clock); fireAimed(+g, q.pt); }
  }
}
function heldAim() {
  const a = D.aim; if (!a || ![1, 2, 3].includes(a.g)) return null;
  if (a.moved < 8 && performance.now() - a.t0 < 250) return null;   // could still be a tap
  return { g: a.g, pt: screenToWorld(a.x, a.y) };
}
function stepHeld() {
  if (D.over || D.replay) return;
  stepQueued();
  const sh = D.me; if (sh.dead || sh.fled || sh.orders.helm === 'auto') return;
  if (!FIRE_WHILE_HELD) return;
  const h = heldAim(); if (!h) return;
  const guns = sh.parts.filter(p => p.alive && p.g === h.g && WEAPON_ORDER.includes(p.t));
  if (!guns.length || D.clock < sh.actT || !guns.some(p => !(p.cd > 0) && sh.battery >= volleyCost(p.t))) return;
  fireAimed(h.g, h.pt);
}
// Tap a group: switch its auto-fire on or off. Auto groups fire on their own while you hold a lock.
const noWeapons = g => 'Group ' + g + ' has no weapons. Your guns are in ' + ([1, 2, 3].filter(k => D.me.parts.some(p => p.alive && p.g === k && WEAPON_ORDER.includes(p.t))).map(k => 'G' + k).join(', ') || 'no group') + '.';
function tapGroup(g, at) {
  if (!D.me.parts.some(p => p.alive && p.g === g && WEAPON_ORDER.includes(p.t))) { log(noWeapons(g), 'sys'); return; }
  if (D.me.orders.helm === 'auto') { setAuto(g); return; }
  if (D.me.lock >= 1) { fireGroup(g); return; }
  if (at) { D.me.actT = Math.min(D.me.actT, D.clock); fireAimed(g, screenToWorld(at.x, at.y)); return; }
  flashGroup(g, 'No lock'); log(touchUI() ? 'No lock. Tap LOCK (or tap the enemy) first, or hold Fire G' + g + ' and drag to aim.' : 'No lock. Lock on (T, right-click or tap them), or hold G' + g + ' and drag to aim.', 'sys');
}
// missiles you fired by hand follow your aim while you still hold their group
function steerHeldMissiles() {
  if (!D.msl || !D.aim || ![1, 2, 3].includes(D.aim.g)) return;
  const pt = screenToWorld(D.aim.x, D.aim.y);
  for (const m of D.msl) if (!m.dead && m.owner === D.me && m.g === D.aim.g && m.held) { m.aim = { x: pt.x, y: pt.y }; m.tgt = null; }
}
function stepVolley() {
  if (!D.volley || !D.volley.length) return;
  const due = D.volley.filter(v => v.at <= D.clock); if (!due.length) return;
  D.volley = D.volley.filter(v => v.at > D.clock);
  for (const v of due) {
    const sh = v.sh, tg = other(sh);
    // Taylor Dec 3: aimed rounds still fly once the enemy is a wreck (they used to spend ammo and vanish); only lock-fired ones need a live target
    if (!v.p.alive || sh.dead || sh.fled || (!v.aim && (tg.dead || tg.fled))) continue;
    if (WEAPON[v.p.t].kind === 'turret' && !(v.aim ? canBear(sh, v.p, v.aim.x, v.aim.y) : canBear(sh, v.p, tg.pos.x, tg.pos.y))) continue;   // turned since: your own hull is in the way
    const dd = dist(sh, tg);
    if (v.aim ? aimedShot(sh, tg, v.p, v.aim, D.pendingShots, v.round) : shoot(sh, tg, v.p, v.p.t, dd, Math.hypot(tg.vel.x, tg.vel.y), D.pendingShots, v.round)) detachLoose(tg);
  }
}
function flashGroup(g, t) { const b = dEl('d-g' + g); if (!b) return; b.dataset.flash = t; setTimeout(() => { delete b.dataset.flash; renderOrders(); }, 700); renderOrders(); }
// Touch screen or keyboard: hints name the controls the player actually has.
const touchUI = () => { try { return matchMedia('(pointer: coarse)').matches; } catch (_) { return false; } };
function shootHint() {   // once a fight, for an armed ship you fly yourself
  const me = D.me; if (D.replay || me.orders.helm === 'auto' || !me.parts.some(p => p.g && WEAPON[p.t])) return;
  const m = Math.round((me.st.lockR || 0) * M_PER_TILE);
  log(touchUI() ? 'To shoot: fly within ' + m + ' m, tap LOCK (or tap the enemy), then tap Fire G1.' : 'To shoot: get within ' + m + ' m, press T (or right-click the enemy) to lock, then press 1 to fire group 1.', 'sys');
}
function toggleLock(on) {
  const sh = D.me; sh.locking = on === undefined ? !sh.locking : on;
  if (!sh.locking) sh.lock = Math.min(sh.lock || 0, 0.99);
  log(sh.locking ? 'Locking on to ' + D.them.name + '…' : 'Lock released. Guns and missiles hold.', 'sys'); renderHud();
}
function flashFire(t) { const b = dEl('d-fire'); if (!b) return; b.dataset.flash = t; setTimeout(() => { delete b.dataset.flash; renderHud(); }, 600); renderHud(); }

function applyHit(sh, tg, dmg, W, wt) {
  const res = { hull: false, destroyed: [], point: null };
  const toShooter = { x: sh.pos.x - tg.pos.x, y: sh.pos.y - tg.pos.y };
  const L = Math.hypot(toShooter.x, toShooter.y) || 1;
  if (tg.shield > 0) {
    const a = Math.min(tg.shield, dmg); tg.shield -= a; dmg -= a; sh.dealt += a;
    if (dmg <= 0) { res.point = { x: tg.pos.x + toShooter.x / L * (tg.radius + 1.2), y: tg.pos.y + toShooter.y / L * (tg.radius + 1.2) }; return res; }
  }
  res.hull = true;
  // aim point: a known part of the ordered priority, else anywhere on the hull
  const cells = [];
  tg.parts.forEach((p, i) => { if (!p.alive) return; const d = PD(p); for (let dy = 0; dy < d.h; dy++) for (let dx = 0; dx < d.w; dx++) cells.push({ i, x: p.x + dx, y: p.y + dy }); });
  if (!cells.length) { res.point = { ...tg.pos }; return res; }
  let pick = cells[Math.floor(Math.random() * cells.length)];
  const kinds = PRIORITY_KINDS[sh.orders.priority];
  if (kinds && Math.random() < 0.6) {
    const pri = cells.filter(c => tg.parts[c.i].known && kinds.includes(PARTS[tg.parts[c.i].t].k));
    if (pri.length) pick = pri[Math.floor(Math.random() * pri.length)];
  }
  // the shot enters from the side facing the shooter: walk outward from the aim cell; outermost part takes the hit first
  const u = dirToLocal(tg, toShooter.x / L, toShooter.y / L);
  const list = [], seen = new Set();
  let x = pick.x + 0.5, y = pick.y + 0.5;
  for (let k = 0; k < 400; k++) {
    const cx = Math.floor(x), cy = Math.floor(y);
    if (cx < -1 || cy < -1 || cx > tg.W || cy > tg.H) break;
    const i = cellAt(tg, cx, cy);
    if (i >= 0 && !seen.has(i)) { seen.add(i); list.push({ i, cx, cy }); }
    x += u.x * 0.35; y += u.y * 0.35;
  }
  list.reverse();
  for (const c of list) {
    const P = tg.parts[c.i]; if (!P.alive) continue;
    if (!res.point) res.point = localToWorld(tg, c.cx + 0.5, c.cy + 0.5);
    P.known = true;
    const take = Math.min(P.hp, dmg); P.hp -= take; dmg -= take; sh.dealt += take;
    if (P.hp <= 0) destroyPart(tg, c.i, sh, wt, res.destroyed);
    if (dmg <= 0 || !W.pen) break;
  }
  if (!res.point) res.point = { ...tg.pos };
  return res;
}

function destroyPart(tg, i, by, wt, out) {
  const P = tg.parts[i]; if (!P.alive) return;
  const d = PD(P);
  P.alive = false; P.hp = 0;
  tg.lostTiles += d.w * d.h; D.lost[tg.side][D.T] = (D.lost[tg.side][D.T] || 0) + d.w * d.h;
  const c = partCentre(P);
  out.push({ x: c.x, y: c.y, big: d.w * d.h, ship: tg.side });
  rebuildGrid(tg);
  const whose = tg === D.me ? 'Your' : 'Their';
  const how = wt ? ' (' + (by === D.me ? 'your ' : 'their ') + WEAPON[wt].n + ')' : '';
  if (HELM.isHelm(P.t)) {   // the helm goes, and everyone sitting in it
    tg.dead = true; tg.spin = (Math.random() - 0.5) * 0.6; tg.killer = { wt, by: by.name, T: D.T };
    (tg.crewAll || []).forEach(c => { c.died = true; });
    const names = (tg.crewAll || []).map(c => c.name).join(', ');
    log(whose + (tg.isPod ? ' escape pod' : HELM.isPod(P.t) ? ' helm pod' : ' cockpit') + ' destroyed' + how + '.' + (tg === D.me && names ? ' Lost with it: ' + names + '.' : ''), tg === D.me ? 'bad' : 'good');  } else if (['nuke', 'gen', 'spinal', 'hgun', 'warpL', 'warpM', 'warpH', 'shield', 'drive'].includes(P.t) || d.w * d.h >= 2) {
    log(whose + ' ' + d.n.toLowerCase() + ' destroyed' + how + '.', tg === D.me ? 'bad' : 'good');
  }
  if (roleOf(P.t) === 'nuke') {
    log((tg === D.me ? 'Your' : 'Their') + ' reactor breaches.', tg === D.me ? 'bad' : 'good');
    tg.parts.forEach((Q, j) => {
      if (!Q.alive) return; const q = partCentre(Q);
      if (Math.hypot(q.x - c.x, q.y - c.y) < 3) { Q.hp -= 60; Q.known = true; if (Q.hp <= 0) destroyPart(tg, j, by, null, out); }
    });
  }
}

function detachLoose(sh) {
  rebuildGrid(sh);
  const bi = sh.parts.findIndex(p => p.alive && HELM.isHelm(p.t));
  if (bi < 0) return;
  const seen = new Set([bi]), q = [bi];
  while (q.length) {
    const i = q.pop(), p = sh.parts[i], d = PD(p);
    for (let dy = -1; dy <= d.h; dy++) for (let dx = -1; dx <= d.w; dx++) {
      const edge = (dy === -1 || dy === d.h) !== (dx === -1 || dx === d.w); if (!edge) continue;
      const j = cellAt(sh, p.x + dx, p.y + dy);
      if (j >= 0 && !seen.has(j)) { seen.add(j); q.push(j); }
    }
  }
  let n = 0;
  sh.parts.forEach((p, i) => {
    if (!p.alive || seen.has(i)) return;
    if (PARTS[p.t] && PARTS[p.t].frame && sh.parts.some((q, j) => seen.has(j) && HELM.inside(p, q))) return;   // the pod frame holds no cell, so the walk never reaches it: it stays while anything inside it is still attached (it used to break off at the first split, magazine and all)
    p.alive = false; n += PD(p).w * PD(p).h;
    const c = partCentre(p), w = localToWorld(sh, c.x, c.y);
    for (let k = 0; k < 6; k++) D.parts.push({ x: w.x, y: w.y, vx: sh.vel.x + (Math.random() - 0.5) * 3, vy: sh.vel.y + (Math.random() - 0.5) * 3, t0: D.clock, life: 4, col: '#3a404a', size: 0.5, debris: true });
  });
  if (n) { sh.lostTiles += n; D.lost[sh.side][D.T] = (D.lost[sh.side][D.T] || 0) + n; log((sh === D.me ? 'Your' : 'Their') + ' hull splits: ' + n + (n === 1 ? ' tile breaks' : ' tiles break') + ' away.', sh === D.me ? 'bad' : 'good'); rebuildGrid(sh); }
}

// ---------- movement and standing orders ----------
// Tactical AI, also your autopilot: kites when it outranges you, otherwise works round to your rear
// (behind your turret arcs and onto your drives), sidesteps a spinal's line of fire, and backs off to recharge.
// Taylor: autopilot just drives. Follow, circle left/right, strafe left/right, all at your guns' lock range; you lock and fire.
function helmDecide(sh, tg, st, dd, to) {
  const d = helmDecide0(sh, tg, st, dd, to); d.relK = TUNING.autopilot.matchK; return d;   // Taylor Dec 4: matching their full speed on top of the chase ran both ships up past 500 m/s
}
function helmDecide0(sh, tg, st, dd, to) {
  const R = Math.max(40, Math.min(st.range || 120, st.lockR || 120) * 0.7), m = sh.orders.helm, side = /L$/.test(m) ? 1 : -1;   // screen y points down: left is anticlockwise
  if (m === 'follow') {
    if (dd > R + 20) return { des: to, thr: 1, gap: dd - R, rel: true };
    if (dd < R - 30) return { des: to, course: to + Math.PI, thr: 0.6, gap: R - dd, rel: true };
    return { des: to, thr: 0, rel: true };
  }
  if (dd > R * 1.6) return { des: to, thr: 1, gap: dd - R, rel: true };          // too far for a circle: close in first
  const c = to + side * (Math.PI / 2 - clamp((dd - R) * 0.02, -0.7, 0.7));   // round them, pulled back to radius R
  if (m.startsWith('circle')) return { des: c, thr: 0.45, rel: true };            // nose along the circle
  return { des: to, course: c, thr: 0.35, rel: true };                             // strafe: nose on them, slide round
}
function aiDecide(sh, tg, st, dd, to) {
  // guns only fire with a lock, so fight inside lock range too (the Sparrow's small helm locks at 120, its guns reach 360)
  const myR = Math.min(RANGES[sh.orders.range], Math.max(40, st.range * 0.8), Math.max(40, (st.lockR || 0) * 0.8)), thR = Math.min(tg.st.range || 0, tg.st.lockR || Infinity);
  const spinal = st.spinalDps > 0 && st.spinalDps >= st.dps * 0.5;
  const phi = Math.atan2(sh.pos.y - tg.pos.y, sh.pos.x - tg.pos.x);   // where I sit around them
  const offNose = angNorm(phi - tg.head);                              // 0 = straight down their nose
  sh.boost = false;
  for (const b of D.proj) { // a shell coming down near me: get clear of the blast (doesn't always spot it in time)
    if (b.side === sh.side || b.dead) continue;
    if (b.seen === undefined) b.seen = Math.random() < 0.8;
    const tLeft = (b.fuse - b.flown) / BOMB.speed, d = Math.hypot(sh.pos.x - b.land.x, sh.pos.y - b.land.y);
    if (b.seen && tLeft < 1.8 && d < BOMB.blast + sh.radius + 6) { sh.boost = sh.battery > st.store * 0.2; return { des: Math.atan2(sh.pos.y - b.land.y, sh.pos.x - b.land.x), thr: 1 }; }
  }
  if (st.shieldMax && st.store && sh.shield < st.shieldMax * 0.15 && sh.battery < st.store * 0.15 && st.hp / sh.maxHP > 0.3) sh.recharge = true;
  if (sh.recharge && (sh.shield > st.shieldMax * 0.7 || sh.battery > st.store * 0.6)) sh.recharge = false;
  const railLine = tg.parts.filter(p => p.alive && p.t === 'spinal' && !(p.cd > 1)).map(p => angNorm(phi - tg.head - (p.o & 3) * Math.PI / 2)).find(a => Math.abs(a) < 0.3);
  if (railLine !== undefined && dd < WEAPON.spinal.range + 40) {
    sh.boost = sh.battery > st.store * 0.3;
    const side = phi + (railLine >= 0 ? 1 : -1) * Math.PI / 2;
    return { des: side + angNorm(to - side) * 0.3, thr: 1 };
  }
  if (sh.recharge) return dd < thR + 80 ? { des: to + Math.PI, thr: 1 } : { des: to, thr: 0 };
  if (spinal) {
    const R = Math.min(myR, Math.max(thR + 50, 120));
    if (dd > R + 20) return { des: to, thr: 1 };
    if (dd < R - 40) return { des: to, thr: -0.5 };
    const f = railFace(sh);
    return { des: to - (f > 0 ? f : 0) * Math.PI / 2, thr: 0 };   // broadside ships turn their rail side on
  }
  const kite = myR > thR + 40;
  const R = kite ? Math.min(myR, thR + 60) : Math.max(50, myR * 0.75);
  if (dd > R + 20) return { des: to, thr: 1, gap: dd - R, rel: true };   // close in, but arrive at fighting range instead of flying through it
  if (dd < R - 30) return { des: to + Math.PI + sh.orbit * 0.6, thr: 0.8, gap: R - dd, rel: true };
  // Taylor: fights felt like two flies circling a light. At range, stand off nose-on and fight; only when their guns are
  // on you, sidestep (strafe, still facing them), and pick a side for a few seconds instead of jittering.
  const aimed = Math.abs(offNose) < 0.35 && (tg.st.dps || tg.st.spinalDps);
  if (D.clock > (sh.jinkT || 0)) { sh.jink = Math.random() < 0.5 ? -1 : 1; sh.jinkT = D.clock + 4 + Math.random() * 4; }
  const back = clamp((dd - R) * 0.02, -0.7, 0.7);
  if (!aimed) return { des: to, course: to + sh.jink * (Math.PI / 2 - back), thr: 0.15, rel: true, relK: 0.5 };   // hold station, a slow drift
  return { des: to, course: to + sh.jink * (Math.PI / 2 - back), thr: 0.45, rel: true, relK: 0.5 };              // jink sideways while they aim
}

function steer(sh, dt) {
  if ((D.tut && D.tut.hold && sh === D.them) || sh.asleep) { sh.vel.x = sh.vel.y = 0; sh.omega = 0; return; }   // tester: a sleeping Raider waits in its corner   // tutorial: the Raider waits off-map until the fight step
  if (sh.dead || sh.fled) {
    sh.pos.x += sh.vel.x * dt; sh.pos.y += sh.vel.y * dt; sh.head += sh.spin * dt; sh.throttle = 0;
    sh.vel.x *= 1 - 0.05 * dt; sh.vel.y *= 1 - 0.05 * dt; if (sh === D.them && D.salv) tractor(sh, dt); return;
  }
  const st = sh.st, tg = other(sh);
  updateLock(sh, dt);
  // Newtonian: drives push forward only; each thruster pushes one way at its own spot, so it also twists the ship.
  // A flight computer turns what you ask for (turn, brake, slide) into thruster throttles; what the layout can't do doesn't happen.
  const fm = st.fm, M = Math.max(1, fm.M), K = FLIGHT.K, skP = crewSkill(sh, 'pilot');
  const TF = TUNING.flight;
  let driveF = st.thrust * MAIN_ACC * (st.engpost ? 0.9 + 0.015 * crewSkill(sh, 'engineer') : 0.85) * TF.driveForceMul;   // effective drive force
  let vmax = Math.min(14, st.thrust / M * 9) * SPD * TF.cruiseSpeedMul;
  const warpCap = shipWarping(sh) ? TUNING.pod.chargeSpeedCap / M_PER_TILE : 0; if (warpCap) vmax = Math.min(vmax, warpCap);   // Taylor Dec 3: capped speed while the warp charges
  const wmax = 2.6 * (0.85 + 0.03 * (skP || 3)) * TF.spinCapMul;      // the fastest the pilot will let it spin (rad/s)
  const dx = tg.pos.x - sh.pos.x, dy = tg.pos.y - sh.pos.y, dd = Math.hypot(dx, dy), to = Math.atan2(dy, dx);
  const hpFrac = st.hp / sh.maxHP;
  const fleeing = sh.retreat || (sh.orders.flee > 0 && hpFrac < sh.orders.flee);
  const pilot = sh === D.me && (sh.orders.helm === 'pilot' || !!D.race);   // in a race the autopilot drives through your own controls
  if (sh.boost && sh.battery > 1 && st.thrust) { driveF *= 2; vmax *= 1.6; sh.battery = Math.max(0, sh.battery - 8 * dt * (hasTrait(sh, 'pilot', 'hotshot') ? 0.7 : 1)); }
  else if (sh.boost && sh === D.me && sh.battery <= 1) sh.boost = false;
  const hx = Math.cos(sh.head), hy = Math.sin(sh.head);
  const vl = { x: sh.vel.x * hx + sh.vel.y * hy, y: -sh.vel.x * hy + sh.vel.y * hx };   // velocity in the ship's frame
  const v = Math.hypot(vl.x, vl.y), big = fm.Fsum * 1.2 + 1, stopF = v / dt * M / K;     // force that would stop us this frame
  let Fx = 0, Fy = 0, main = 0, wantW = 0;
  if (sh.omega == null) sh.omega = 0;
  if (pilot && !fleeing) {
    const I = D.input;
    sh.boost = I.boost;
    wantW = I.turn * wmax;                                               // stick (car) / A D
    let braking = false, autoB = false;
    if (I.dir && I.dir.m > 0) {                                          // screen stick: face that way and go
      const diff = angNorm(I.dir.a - sh.head), aMax = Math.max(0.05, fm.caps.turn);
      wantW = clamp(Math.abs(diff) < 0.15 ? diff * 6 : Math.sign(diff) * Math.sqrt(2 * aMax * Math.abs(diff)) * 0.8, -wmax, wmax);
      const ux = Math.cos(I.dir.a), uy = Math.sin(I.dir.a), along = v > 0.5 ? (sh.vel.x * ux + sh.vel.y * uy) / v : 1;
      if (Math.cos(diff) > 0.75) { main = I.dir.m; Fx = big * I.dir.m; }   // nose on the stick: drives burn (that also brakes a reverse), grip eats the slide
      else if (along < -0.3 && v > 0.5) { const k = Math.min(big, stopF) / v; Fx = -vl.x * k; Fy = -vl.y * k; braking = true; }   // still swinging round: thrusters brake
    }
    if (I.thrust > 0) { main = I.thrust; Fx = big * I.thrust; }          // forward: drives, plus any thruster that can push forward
    if (I.thrust < 0) {                                                  // back: brake to a stop, then reverse
      if (vl.x > REV_STOP) { const k = Math.min(big, stopF) / (v || 1); Fx = -vl.x * k; Fy = -vl.y * k; }
      else { Fx = -big; Fy = -Math.sign(vl.y) * Math.min(big, Math.abs(vl.y) / dt * M / K); }
      braking = true;
    } else if (!I.thrust && !I.strafe && !(I.dir && I.dir.m > 0) && autoBrake > 0 && v > 0) {      // auto-brake bleeds off speed when you let go
      const k = Math.min(fm.Fsum * autoBrake, stopF) / v; Fx = -vl.x * k; Fy = -vl.y * k; braking = true; autoB = true;
    }
    // Turn-hold (Taylor Dec 3: "felt like it was pushing my ship"). A ship whose thrusters can't make a clean twist (thrusters
    // only at the back, say) pushes itself every time it turns, and nothing took that push back out. With grip on and no
    // thrust asked for, the computer holds the velocity you let go of the controls with (fixed in space), minus what grip would
    // bleed off sideways anyway, and steers back to it: a spin no longer creeps, and coasting and grip behave as before.
    // With grip on, auto-brake works through turn-hold (Dec 10): on its own it could only use the thrusters, so a lopsided
    // ship picked up a drift from turning that it never lost. Turn-hold can use the drives too.
    const holdB = autoB && ASSIST && TUNING.flight.turnHold > 0;
    if (holdB) braking = false;
    const hands = I.thrust || I.strafe || (I.dir && I.dir.m > 0) || braking || I.boost;
    const gripF = GRIP >= 1 ? big : Math.max(0.1, Math.min(fm.caps.port, fm.caps.stbd)) / M_PER_TILE * M / K * GRIP;   // grip uses up to GRIP of the side thrust
    let holdY = null;
    if (!ASSIST || hands || !(TUNING.flight.turnHold > 0)) sh.holdV = null;
    else {
      if (!sh.holdV) sh.holdV = { x: sh.vel.x, y: sh.vel.y };
      if (holdB) {   // the held velocity itself winds down at the auto-brake's rate
        const h = Math.hypot(sh.holdV.x, sh.holdV.y), k = h > 0 ? Math.max(0, h - Math.min(fm.Fsum * autoBrake, big) / M * K * dt) / h : 0;
        sh.holdV.x *= k; sh.holdV.y *= k;
      }
      const sx = -hy, sy = hx, hs = sh.holdV.x * sx + sh.holdV.y * sy, cut = clamp(hs, -gripF / M * K * dt, gripF / M * K * dt);
      sh.holdV.x -= sx * cut; sh.holdV.y -= sy * cut;                    // grip's own job: the held velocity's sideways part bleeds off
      const hlx = sh.holdV.x * hx + sh.holdV.y * hy, lim = big * TUNING.flight.turnHold;
      Fx = clamp(-(vl.x - hlx) / dt * M / K, -lim, lim); holdY = hs - cut;
      if (Fx > 0 && st.thrust && fm.T) { main = Math.min(1, Fx / (fm.T * FLIGHT.DRIVE_MUL)); Fx = 0; }   // most ships can only push forward with the drives
    }
    if (I.strafe) Fy = I.strafe * big;
    else if (holdY != null) Fy = clamp(-(vl.y - holdY) / dt * M / K, -gripF, gripF);
    else if (ASSIST && !braking && v > 0.05) Fy = clamp(-vl.y / dt * M / K, -gripF, gripF);   // grip: kill the sideways slide
    const lim = warpCap ? Math.min(warpCap, speedLimit ? speedLimit / M_PER_TILE : warpCap) : speedLimit / M_PER_TILE;
    if (lim > 0 && !sh.boost && v >= lim * 0.98) {   // speed limiter: drives won't push you faster; thrusters bleed off any excess
      if (vl.x > 0) { main = 0; if (Fx > 0) Fx = 0; }
      if (v > lim) { const k = Math.min(big, (v - lim) / dt * M / K) / v; Fx -= vl.x * k; Fy -= vl.y * k; }
    }
  } else {
    // flight computer (AI and autopilot): pick a heading and a velocity, then match it with drives + thrusters
    let des = sh.head, thr = 0, course = null;
    // autopilot after a kill: park by the wreck while there's something to cut and room for it, then fly home and stop there
    const S = D.salv, wreckLeft = S && tg.dead && tg.parts.some(p => p.alive) && (!S.cap || S.used < S.cap);
    const homing = sh === D.me && !!D.home && (sh.isPod || (tg.dead && !wreckLeft && (S ? S.hold.length : true)));   // no station here (D.home null): nowhere to fly home to
    const parking = sh === D.me && !sh.isPod && tg.dead && wreckLeft;
    const aStop = Math.max(fm.caps.back, fm.caps.fwd * 0.6, 1) / M_PER_TILE * 0.5;   // how hard we can slow down (flip and burn if need be), with margin
    let goal = null;
    if (homing) goal = { x: D.home.x, y: D.home.y, r: HOME_R * 0.4, v: { x: 0, y: 0 } };
    else if (parking && tg.beam) goal = { x: sh.pos.x, y: sh.pos.y, r: 1, v: { x: sh.vel.x, y: sh.vel.y }, hold: true };   // the beam has it: hold course and let the beam bring it in (matching the wreck while the beam matched us ran both off at 1800 m/s)
    else if (parking) goal = { x: tg.pos.x, y: tg.pos.y, r: tg.radius + (sh.parts.some(p => p.alive && p.t === 'salv') ? sh.radius + SALV.beam * 0.5 : SALV.reach * 0.5), v: tg.vel };   // a beam pulls it in from range
    if (goal && goal.hold) sh.homeD = 0;
    else if (goal) { const hx2 = goal.x - sh.pos.x, hy2 = goal.y - sh.pos.y; des = Math.atan2(hy2, hx2); sh.homeD = Math.hypot(hx2, hy2); }
    else if (sh.isPod && sh === D.me) { if (!tg.dead && dd < podClear(tg)) { des = to + Math.PI; thr = 1; } else thr = 0; }   // your pod with no home in reach: keep clear of their guns, then sit and save charge
    else if (tg.dead) thr = 0;
    else if (fleeing) { des = to + Math.PI; thr = 1; if (dd > (sh.isPod ? podClear(tg) : 900)) { sh.fled = true; log((sh === D.me ? 'You' : sh.name) + ' cleared the area.', sh === D.me ? 'sys' : 'good'); } }
    else { const d = sh === D.me && HELM_MODES[sh.orders.helm] ? helmDecide(sh, tg, st, dd, to) : aiDecide(sh, tg, st, dd, to); des = d.des; thr = d.thr; if (d.course != null) course = d.course; const gv = d.relK != null ? { x: tg.vel.x * d.relK, y: tg.vel.y * d.relK } : tg.vel; if (d.gap != null) goal = { gap: d.gap, v: gv, ai: true }; else if (d.rel) goal = { gap: 1e9, v: gv, ai: true }; }   // relK < 1: two ships matching each other don't drag the whole fight off across the map
    if (course == null) course = des;   // where we want to go; des may become the way to point the drives
    const left = goal ? Math.max(0, goal.ai ? goal.gap : sh.homeD - goal.r) : 0;
    const vt = goal && goal.ai ? Math.min(Math.max(0, thr) * vmax * (fm.thrTurns ? 1 : 0.5), Math.sqrt(2 * aStop * left) + 1)
      : goal ? Math.min(sh.isPod ? 30 : vmax, Math.sqrt(2 * aStop * left), left * 0.5 + 0.3) : sh.isPod ? Math.max(Math.hypot(sh.vel.x, sh.vel.y), EJECT_KICK * 1.5) : Math.max(0, thr) * vmax * (fm.thrTurns ? 1 : 0.5);   // no thrusters left to turn with: every turn burns the drives, so cruise slower
    const tvx = Math.cos(course) * vt + (goal ? goal.v.x : 0), tvy = Math.sin(course) * vt + (goal ? goal.v.y : 0);
    // too fast and the thrusters can't brake it (lost, or never had any): swing round and burn the drives against the drift
    const ovx = sh.vel.x - tvx, ovy = sh.vel.y - tvy, over = Math.hypot(ovx, ovy);
    if (over > Math.max(2, vt * 0.15) && Math.min(fm.caps.back, fm.caps.port, fm.caps.stbd) < 2 && driveF > 0) des = Math.atan2(-ovy, -ovx);
    const diff = angNorm(des - sh.head), aMax = Math.max(0.05, fm.caps.turn);
    // lead the turn: how fast the wanted heading itself is swinging (a target crossing the nose), smoothed
    const rate = sh.lastDes == null ? 0 : clamp(angNorm(des - sh.lastDes) / dt, -wmax, wmax); sh.lastDes = des;
    sh.desRate = (sh.desRate || 0) + (rate - (sh.desRate || 0)) * Math.min(1, dt * 4);
    const close = Math.abs(diff) < 0.15 ? diff * 6 : Math.sign(diff) * Math.sqrt(2 * aMax * Math.abs(diff)) * 0.8;   // brake the spin in time to stop on target
    wantW = clamp(sh.desRate + close, -wmax, wmax);
    const dvx = tvx - sh.vel.x, dvy = tvy - sh.vel.y, f = dvx * hx + dvy * hy;
    let da = 0;
    if (f > 0 && Math.abs(diff) < 0.6 && driveF > 0) {
      da = Math.min(driveF / M * K, f / dt); main = da / (driveF / M * K);
    }
    const rx = dvx - hx * da * dt, ry = dvy - hy * da * dt;             // what's left for the thrusters, in the ship's frame
    Fx = (rx * hx + ry * hy) / dt * M / K; Fy = (-rx * hy + ry * hx) / dt * M / K;
    const fl = Math.hypot(Fx, Fy); if (fl > big) { Fx *= big / fl; Fy *= big / fl; }
  }
  if (!st.thrust) main = 0;
  sh.thrMain = main;
  // one solver for drives and thrusters: drives are forward-only actuators at their own spot, throttled one by one.
  // Off-centre drives help turn (tank steering) while you're burning; a lost drive is met by easing off the other side.
  const dScale = st.thrust ? driveF / (st.thrust * FLIGHT.DRIVE_MUL) : 0;        // engineer skill and boost on top of the solver's drive force
  const useDrives = main > 0 || !fm.thrTurns;                                      // coasting: thrusters turn the ship; no thrusters: the drives must
  // Taylor 2026-12-01: thrusters drive too. A thruster pushes every way it has a free nozzle, forward included, so its forward push adds to the drives
  const podDry = sh.isPod && (sh.battery <= 0 || (sh === D.me && !!D.podJump));   // flat, or holding charge for the emergency jump                                       // flat pod battery: its thrusters are dead, the gyro still turns it
  fm.act.forEach((q, i) => { fm.ub[i] = q.drive ? (useDrives && st.thrust ? 1 : 0) : q.pod && podDry ? 0 : 1; if (fm.u[i] > fm.ub[i]) fm.u[i] = fm.ub[i]; });
  const tqWant = (wantW - sh.omega) * fm.I / (K * 0.12), fxWant = Fx + main * fm.T * FLIGHT.DRIVE_MUL;
  if (!fxWant && !Fy && Math.abs(wantW - sh.omega) < 1e-4) fm.u.fill(0);           // nothing asked: everything off (no leftover trickle)
  else FLIGHT.allocate(fm, fxWant, Fy, tqWant);
  let gfx = 0, gfy = 0, gtq = 0, use = 0, nT = 0, dU = 0, nD = 0, pU = 0, nP = 0;
  fm.act.forEach((q, i) => {
    const u = fm.u[i], k = q.drive ? dScale : 1;
    gfx += q.fx * u * k; gfy += q.fy * u * k; gtq += q.tq * u * k;
    if (q.drive) { dU += u; nD++; } else { use += u; nT++; } if (q.pod) { pU += u; nP++; }
    if (q.p) { if (q.drive || q.side) q.p.fire = u; else { (q.p.fireDirs || (q.p.fireDirs = [0, 0, 0, 0]))[q.r] = u; } }
  });
  const got = { fx: gfx, fy: gfy, tq: gtq, use: nT ? use / nT : 0 };
  main = nD ? dU / nD : 0;
  sh.omega += got.tq / fm.I * K * dt;
  sh.omega = clamp(sh.omega, -6, 6);
  sh.head += sh.omega * dt;
  const axl = got.fx / M * K, ayl = got.fy / M * K;
  const ax = axl * hx - ayl * hy, ay = axl * hy + ayl * hx;
  sh.throttle = main; sh.rcsFire = got.use; if (nP) sh.podUse = (sh.podUse || 0) + pU * dt;   // pod thruster-seconds (one pushing flat out = 1 a second) since the last combat tick
  sh.vel.x += ax * dt; sh.vel.y += ay * dt;
  // no drag and no speed cap: you keep what you build. vmax is only the flight computer's cruise speed.
  sh.pos.x += sh.vel.x * dt; sh.pos.y += sh.vel.y * dt;
  if (!sh.trail) sh.trail = [];
  if (!sh.trail.length || Math.hypot(sh.pos.x - sh.trail[sh.trail.length - 1].x, sh.pos.y - sh.trail[sh.trail.length - 1].y) > 6) { sh.trail.push({ x: sh.pos.x, y: sh.pos.y }); if (sh.trail.length > 60) sh.trail.shift(); }
  sh.parts.forEach(p => {
    if (!p.alive || !WEAPON[p.t] || WEAPON[p.t].kind !== 'turret') return;
    const c = partCentre(p), w = localToWorld(sh, c.x, c.y);
    // Taylor Dec 4 photo: aiming ahead, the barrels pointed back at the enemy behind him. Your turrets follow your aim circle
    // while you hold it (and a moment after an aimed shot); otherwise they track the enemy.
    const ap = sh === D.me && D.aim && D.aim.g ? (p.g === D.aim.g ? screenToWorld(D.aim.x, D.aim.y) : null) : sh.aimPt && sh.aimPt.g === p.g && D.clock - sh.aimPt.t < 2 ? sh.aimPt : null;
    const at = ap || tg.pos;
    const a = clamp(angNorm(Math.atan2(at.y - w.y, at.x - w.x) - sh.head), -2.4, 2.4);
    p.aim += clamp(angNorm(a - p.aim), -3 * dt, 3 * dt);
  });
}
// Taylor 2026-12-01: hulls never collide. Ships, wrecks and stations pass through each other; bullets still hit everything.
// Kept as a no-op so the sim loop and tests that call it still run.
function separate() {}

// ---------- replay recording ----------
function recordFrame(shotsRec) {
  D.frames.push({
    T: D.T,
    w: D.wrecks.map(sh => ({ ref: sh, x: sh.pos.x, y: sh.pos.y, h: sh.head })),
    s: D.ships.map(sh => ({ ref: sh, x: sh.pos.x, y: sh.pos.y, h: sh.head, th: sh.throttle, sd: sh.shield, k: skinKeyOf(sh), kn: sh.parts.map(p => p.known ? 1 : 0).join(''), aims: sh.parts.map(p => p.aim) })),
    shots: shotsRec.map(s => ({ wt: s.wt, from: { ...s.from }, to: { ...s.to }, hit: s.hit, side: s.side, dur: s.dur, destroyed: s.destroyed })),
    log: D.log.filter(l => l.t === D.T).map(l => l.text)
  });
}
function applyFrame(f, f2, frac) {
  D.ships = f.s.map(a => a.ref || D.ships[0]);
  D.wrecks = (f.w || []).map(w => { w.ref.pos.x = w.x; w.ref.pos.y = w.y; w.ref.head = w.h; return w.ref; });
  D.ships.forEach((sh, i) => {
    const a = f.s[i], b0 = (f2 || f).s[i], b = b0.ref === a.ref ? b0 : a;
    sh.pos.x = a.x + (b.x - a.x) * frac; sh.pos.y = a.y + (b.y - a.y) * frac;
    sh.head = a.h + angNorm(b.h - a.h) * frac; sh.throttle = a.th; sh.shield = a.sd;
    sh.parts.forEach((p, j) => {
      const code = a.k[j];
      p.alive = code !== 'x'; p.hp = code === '0' ? p.max : code === '1' ? p.max * 0.7 : code === '2' ? p.max * 0.3 : 0;
      p.known = a.kn[j] === '1'; p.aim = a.aims[j];
    });
    rebuildGrid(sh);
  });
}

const cap = s => s[0].toUpperCase() + s.slice(1);
// After a fight: the dead go to the memorial, survivors learn (more from a win), sometimes they pick up a trait
function settleCrew(kind) {
  const roster = loadCrew(), news = [];
  for (const c0 of D.me.crewAll || Object.values(D.me.crew || {})) {
    const c = roster.people.find(p => p.id === c0.id); if (!c) continue;
    const role = c.role;
    let died = c0.died;
    if (!died && kind === 'lost' && !D.podSafe && Math.random() < 0.35) died = true; // went down with the ship
    if (died) {
      c.alive = false; c.died = new Date().toISOString().slice(0, 10); c.diedVs = D.them.name;
      roster.memorial.unshift({ name: c.name, role: c.role, skill: c.skill, fights: c.fights + 1, wins: c.wins, traits: c.traits, died: c.died, vs: D.them.name });
      news.push([cap(role) + ' ' + c.name, 'killed. Skill ' + c.skill.toFixed(1) + ', ' + (c.fights + 1) + (c.fights ? ' fights.' : ' fight.')]);
      continue;
    }
    c.fights++; if (kind === 'won') c.wins++;
    const before = c.skill, gain = (kind === 'won' ? 0.35 : kind === 'draw' ? 0.2 : 0.15) * (1 - c.skill / 12);
    c.skill = Math.min(10, Math.round((c.skill + gain) * 10) / 10);
    let tr = '';
    if (Math.random() < 0.08) { // rare: a trait is something that happened to them
      const opts = Object.keys(TRAITS).filter(t => !c.traits.includes(t) && (!TRAITS[t].role || TRAITS[t].role === c.role) && (t !== 'panic' || kind === 'lost') && !(t === 'panic' && c.traits.includes('cool')) && !(t === 'cool' && c.traits.includes('panic')));
      const w = opts.length && pick(opts);
      if (w) { c.traits.push(w); tr = ', now ' + TRAITS[w].n.toLowerCase(); }
    }
    news.push([cap(role) + ' ' + c.name, 'skill ' + before.toFixed(1) + ' → ' + c.skill.toFixed(1) + tr]);
  }
  if (!roster.people.some(p => p.alive && p.role === 'pilot')) { const r = newRecruit('pilot'); roster.people.push(r); news.push(['New pilot', r.name + ' signs on, skill ' + r.skill.toFixed(1)]); }
  saveCrew(roster); D.crewNews = news;
}
function endDuel(kind, why) {
  if (D.tut && typeof TUT !== 'undefined' && TUT.onEnd(kind, why)) return;   // tutorial: a loss retries the step
  if (D.pvp) {   // a duel between players: nothing lost, nothing earned
    D.over = { kind, why, T: D.T }; D.lostParts = null; D.crewNews = null;
    log(why, kind === 'won' ? 'good' : kind === 'lost' ? 'bad' : 'sys');
    setTimeout(showResult, 1800); return;
  }
  if (D.net && typeof NET !== 'undefined') NET.flyOff();
  if (D.net && kind === 'lost' && (netHold().length || oreTons(netOre()) > 0)) { why += ' The cargo you carried (' + [salvList(netHold()), oreList(netOre())].filter(Boolean).join(', ') + ') went with the ship.'; netHold([]); netOre({}); }
  if (kind === 'lost' && ammoKept()) { try { localStorage.removeItem(AMMO_KEY); localStorage.removeItem(FUEL_KEY); } catch (_) {} } else { ammoSave(); fuelSave(); }   // lose the ship: the next one is issued full once
  D.over = { kind, why, T: D.T }; D.lostParts = careerLosses(kind); if (dEl('d-leave')) dEl('d-leave').hidden = true; if (dEl('d-hold')) { dEl('d-hold').hidden = true; dEl('d-holdp').hidden = true; }
  settleCrew(kind); rpgFightEnd(kind);
  log(why, kind === 'won' ? 'good' : kind === 'lost' ? 'bad' : 'sys');
  setTimeout(showResult, 1800);
}

// ---------- online places (src/net.js) ----------
// "Fly here" in the Online panel: fly the place you're in. Other players in the room are drawn from their
// position updates (no combat with them yet). Every place has a derelict to salvage; at Taylor's Rest it's
// the dead tender from the first quest (a battery and a fuel tank), and the hangar mouth is home for banking.
function tenderDesign() {
  const d = classDesign(0), keep = { batt: 1, tank: 1 };
  d.parts = d.parts.filter(p => { const t = p.t || p[0]; if (keep[t]) { keep[t]--; return true; } return false; });
  return d;
}
// What's at a place (GTP's world.json contents): pirates 1-5 → a live pirate ship to fight; otherwise a wreck to cut up,
// bigger with the salvage tier. Every station (not just the Rest) is a home: its hangar mouth banks your hold.
// The hold rides with you between places (NETHOLD) and banks at the next station you fly into.
const PIRATE_SHIPS = [null, () => raider(), () => classDesign(1), () => classDesign(6), () => classDesign(11), () => classDesign(11, 2)];   // Raider, Shrike, Peregrine, Mallet, Mallet U2
const WRECK_SHIPS = [[2, 3], [2, 3], [5, 7, 8], [10, 12, 13], [10, 11, 12, 13]];   // by salvage tier: shuttles, corvettes, frigates
const NETHOLD = 'drift.net.hold';
function rng32(seed) { let a = seed >>> 0 || 1; return () => { a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
function wreckDesign(ids, keep, R, must) {   // a class ship with some parts stripped or blown off; `must` keeps at least one part of that type (the Restward contract jobs need a tank and a battery)
  R = R || Math.random;
  const d = classDesign(ids[Math.floor(R() * ids.length)]), all = d.parts.slice();
  d.parts = d.parts.filter(() => R() < keep);
  if (must && !d.parts.some(p => (p.t || p[0]) === must)) { const q = all.find(p => (p.t || p[0]) === must); if (q) d.parts.push(q); }
  return d;
}
function placeEncounter(room, enc) {
  const R = enc ? rng32(enc.seed) : Math.random;   // shared places: the server's seed, so everyone gets the same thing
  const c = room.contents || {}, pir = Math.max(0, Math.min(5, c.pirates | 0)), tier = Math.max(0, Math.min(4, c.salvage_tier | 0));
  const E = placeEncounterBase(room, R, c, pir, tier, enc);
  if (room.kind === 'ore' && Array.isArray(c.ores) && c.ores.length) { E.rocks = makeRocks(c.ores, R); E.say += ' Ore: ' + c.ores.map(o => ORE[o.type] ? ORE[o.type].n.toLowerCase() : o.type).join(', ') + '. Park by a rock with mining lasers fitted; any station buys ore.'; }
  return E;
}
function placeEncounterBase(room, R, c, pir, tier, enc) {
  if (room.place === 'rest_station') return { n: 'Dead tender', f: tenderDesign, dead: true, at: { x: 110, y: 40 },
    say: 'The dead tender is 0.7 km out: park alongside and cut its battery and fuel tank loose, then bring them back to the hangar.' };
  if (pir) { const f = PIRATE_SHIPS[pir], n = 'Pirate ' + (pir === 1 ? 'Raider' : CLASS_SHIPS[[0, 0, 1, 6, 11, 11][pir]].n), at = { x: 520, y: (R() - 0.5) * 240 };
    if (enc && enc.dead) return { n: n + ' (wreck)', f, dead: true, at, say: 'Someone killed the ' + n.toLowerCase() + ' here. Its wreck is still worth cutting.' };
    return { n, f, dead: false, shared: !!enc, at, say: n + ' (danger ' + pir + ') is closing from 2 km. Kill it and its wreck is yours to cut up.' }; }
  if (room.kind === 'wreck' || room.kind === 'ruin') return { n: room.kind === 'ruin' ? 'Old hulk' : 'Wreck', f: () => wreckDesign(WRECK_SHIPS[tier], 0.75, R, room.place === 'rest_tender' ? 'tank' : null), dead: true, at: { x: 200, y: 60 },
    say: 'A ' + (tier >= 3 ? 'big ' : '') + 'wreck drifts 0.8 km out. Cut what you can carry.' };
  if (room.kind === 'ore') return { n: 'Dead miner', f: () => room.place === 'rest_quiet_copper' ? wreckDesign([2], 0.6, R, 'batt') : wreckDesign(WRECK_SHIPS[1], 0.6, R), dead: true, at: { x: 180, y: -50 },
    say: 'Ore field. A dead miner drifts 0.7 km out.' };
  if (room.kind === 'gate') return { n: 'Beacon', f: tenderDesign, dead: true, at: { x: 160, y: 40 }, say: 'The gate. Jump from the Online panel.' };
  return { n: 'Derelict', f: () => wreckDesign(WRECK_SHIPS[1], 0.6, R), dead: true, at: { x: 160, y: 40 }, say: 'A derelict drifts nearby.' };
}
// ---------- mining ----------
// Ore places get 4-6 rocks (same for everyone there). Park within MINE.reach of one, slow, with mining lasers
// and a free hold: each laser takes perMiner t a second × the rock's richness. Ore is 1 m³ a tonne in the hold,
// rides between places like parts, and any station hangar buys it for scrap (value per tonne by ore).
const ORE = { iron_ore: { n: 'Iron ore', col: '#8a5a44', v: 1 }, copper_ore: { n: 'Copper ore', col: '#b87a3c', v: 1.5 }, silicate_ore: { n: 'Silicate ore', col: '#9aa0a8', v: 1 },
  carbon_ore: { n: 'Carbon ore', col: '#4a4d56', v: 1.2 }, uranium_ore: { n: 'Uranium ore', col: '#6aa84f', v: 3 } };
const MINE = { reach: 20, relV: 6, perMiner: 0.15, KEY: 'drift.net.ore' };
function makeRocks(ores, R) {
  const rocks = [], n = 4 + Math.floor(R() * 3);
  for (let i = 0; i < n; i++) {
    const o = ores[i % ores.length], rich = Math.max(1, o.richness | 0), r = 5 + R() * 9;
    rocks.push({ x: 160 + R() * 280, y: (R() - 0.5) * 380, r, type: ORE[o.type] ? o.type : 'iron_ore', rich, left: Math.round(r * r * 0.8 * rich), pts: Array.from({ length: 9 }, () => 0.7 + R() * 0.3), rot: R() * 6.28 });
  }
  return rocks;
}
function netOre(v) { if (v !== undefined) lsSet(MINE.KEY, v); return lsGet(MINE.KEY, {}) || {}; }
const oreTons = o => Object.values(o || {}).reduce((a, t) => a + t, 0);
const oreList = o => Object.entries(o || {}).filter(([, t]) => t >= 0.5).map(([k, t]) => Math.round(t) + ' t ' + (ORE[k] ? ORE[k].n.toLowerCase() : k)).join(', ');
const oreValue = o => Math.round(Object.entries(o || {}).reduce((a, [k, t]) => a + t * (ORE[k] ? ORE[k].v : 1), 0));
function mineTick() {
  const me = D.me, S = D.salv; D.mining = null; D.mineWorked = false;
  if (!D.rocks || !S || me.dead || me.fled || me.isPod) return;
  const miners = me.parts.filter(p => p.alive && p.t === 'miner' && SWITCH.ready(p)).length; if (!miners) return;
  let best = null;
  for (const r of D.rocks) { if (r.left <= 0) continue; const d = Math.hypot(r.x - me.pos.x, r.y - me.pos.y) - r.r - me.radius; if (d < MINE.reach && (!best || d < best.d)) best = { r, d }; }
  if (!best) return;
  if (Math.hypot(me.vel.x, me.vel.y) * M_PER_TILE > MINE.relV * M_PER_TILE) { if (!S.warned.mineSlow) { S.warned.mineSlow = true; log('Slow down to mine.', 'sys'); } return; }
  const room = S.cap - S.used; if (room < 0.05) { if (!S.warned.mineFull) { S.warned.mineFull = true; log('Hold full of ore. Fly to a station to sell it.', 'sys'); } return; }
  if (toolsStalled(me)) return;
  const R = best.r, take = Math.min(room, R.left, miners * MINE.perMiner * R.rich * TICK); D.mineWorked = take > 0;
  R.left -= take; S.ore = S.ore || {}; S.ore[R.type] = (S.ore[R.type] || 0) + take; S.used += take; D.mining = R;
  if (!S.warned.mine) { S.warned.mine = true; log('Mining ' + ORE[R.type].n.toLowerCase() + ': ' + miners + ' laser' + (miners > 1 ? 's' : '') + ', ' + (miners * MINE.perMiner * R.rich).toFixed(1) + ' t a second.', 'me'); }
  if (R.left <= 0) log('That rock is mined out.', 'sys');
  renderHold();
}
function drawRocks(c, S, ppt) {
  for (const R of D.rocks || []) {
    const [x, y] = S(R.x, R.y), rr = Math.max(3, R.r * ppt), o = ORE[R.type];
    c.fillStyle = R.left > 0 ? o.col : '#2a2d33'; c.strokeStyle = '#15171b'; c.lineWidth = 1;
    c.beginPath(); R.pts.forEach((k, i) => { const a = R.rot + i / R.pts.length * 6.283; c[i ? 'lineTo' : 'moveTo'](x + Math.cos(a) * rr * k, y + Math.sin(a) * rr * k); }); c.closePath(); c.fill(); c.stroke();
    if (rr > 14) { c.font = '600 10px "IBM Plex Mono", monospace'; c.fillStyle = '#8a93a3'; c.textAlign = 'center'; c.fillText(R.left > 0 ? o.n.toUpperCase() + ' · ' + Math.round(R.left) + ' T' : 'MINED OUT', x, y + rr + 12); c.textAlign = 'left'; }
  }
  if (D.mining && !D.over) {   // the laser: you to the rock
    const [ax, ay] = S(D.me.pos.x, D.me.pos.y), [bx, by] = S(D.mining.x, D.mining.y);
    c.strokeStyle = 'rgba(255,210,122,' + (0.5 + 0.3 * Math.sin(D.clock * 20)) + ')'; c.lineWidth = 2; c.beginPath(); c.moveTo(ax, ay); c.lineTo(bx, by); c.stroke();
  }
}
function netHold(v) { if (v !== undefined) lsSet(NETHOLD, v); return lsGet(NETHOLD, []) || []; }
function startPlace(room, enc, myId) {
  const station = room.kind === 'station', E = placeEncounter(room, enc);
  OPPONENTS._place = { n: E.n, hidden: true, f: E.f };
  startDuel('_place');
  if (dEl('duel').hidden || !D || D.oppKey !== '_place') return false;   // career said no
  const me = D.me, w = D.them;
  if (E.dead) { w.dead = true; w.vel = { x: 0, y: 0 }; w.spin = 0; }
  D.net = { place: room.place, name: room.name, station, peers: {}, sendT: 0 };
  ammoIssue(me); fuelIssue(me);   // online keeps your rounds and fuel between flights too
  D.noStation = !station;
  D.rocks = E.rocks || null; D.mining = null;
  D.coop = E.shared ? { me: myId, host: !enc.host || enc.host === myId, tgId: myId, tgShip: null, st: null, sendT: 0, last: w.parts.map(p => p.hp), lastSh: 0 } : null;
  if (station) { D.home = { x: -50, y: 0 }; me.pos = { x: -50 + me.radius + 12, y: 0 }; }
  else { D.home = null; me.pos = { x: 0, y: 0 }; }
  w.pos = { x: E.at.x, y: E.at.y }; if (!E.dead) w.head = Math.PI;
  if (D.coop) D.coop.lastSh = w.shield;
  me.head = 0; me.vel = { x: 0, y: 0 };
  (room.players || []).forEach(netPeer);
  D.log = [];
  const carry = netHold();
  log(room.name + '. ' + E.say + (carry.length ? (station ? ' Your hold (' + salvList(carry) + ') banks when you reach the hangar.' : ' Aboard: ' + salvList(carry) + '. Bank it at a station.') : ''), 'sys');
  dEl('d-title').textContent = 'Online · ' + room.name;
  fitCamera(); renderHud(); renderLog();
  return true;
}
// ---------- shared pirate (server: ENC) ----------
// Host: runs the pirate as usual, picks the nearest player as its target and sends its state 10/s.
// Its guns only fire from the game of the player it's aiming at, so each player takes hits in their own game.
// Everyone else: the pirate is a puppet that follows the host's state; hits on it go to the host, lowest hit points win.
// Once it's dead the sharing stops and everyone cuts up their own copy of the wreck.
const coopPuppet = sh => !!(D.coop && !D.coop.host && sh === D.them && !sh.dead);
function coopMayFire(sh) {
  if (!D.coop || sh !== D.them) return true;
  return D.coop.host ? other(sh) === D.me : D.coop.tgId === D.coop.me;
}
function coopMerge(hp, sh) {   // take the lower hit points for every part someone else reports
  const w = D.them, out = [];
  (hp || []).forEach((h, i) => {
    const [k, v] = Array.isArray(h) ? h : [i, h], P = w.parts[k];
    if (!P || v == null || v >= P.hp) return;
    P.hp = v; P.known = true;
    if (v <= 0 && P.alive) destroyPart(w, k, D.me, null, out);
  });
  out.forEach(b => boom(b, b.big));
  if (sh != null && sh < w.shield) w.shield = sh;
}
function coopHost(id) { if (D && D.coop) { D.coop.host = id === D.coop.me; if (D.coop.host) log('You’re now running the pirate here.', 'sys'); } }
function coopState(m) {   // guest: the host's pirate. Host numbers win, except hits we made that the host hasn't heard yet.
  if (!D || !D.coop || D.coop.host) return;
  const C = D.coop, w = D.them, pend = new Set(), hp = [];
  w.parts.forEach((p, i) => { if (p.hp < C.last[i]) { pend.add(i); hp.push([i, Math.max(0, Math.round(p.hp))]); } });
  if ((hp.length || w.shield < C.lastSh) && typeof NET !== 'undefined') NET.coop({ t: 'phit', hp, sh: Math.round(w.shield) });   // flush them first
  C.st = { ...m, at: performance.now() }; C.tgId = m.tg;
  const out = [];
  (m.hp || []).forEach((v, i) => {
    const P = w.parts[i]; if (!P || v == null) return;
    const want = pend.has(i) ? Math.min(P.hp, v) : v;
    if (!P.alive) return;                 // gone here: the host hears about it from the flush above
    P.hp = want; if (want < P.max) P.known = true;
    if (want <= 0) destroyPart(w, i, D.me, null, out);
  });
  out.forEach(b => boom(b, b.big));
  w.shield = m.sh != null ? (w.shield < C.lastSh ? Math.min(w.shield, m.sh) : m.sh) : w.shield;
  if (m.dead && !w.dead) { w.dead = true; w.vel = { x: m.vx, y: m.vy }; }
  C.last = w.parts.map((p, i) => m.hp && m.hp[i] != null ? Math.min(m.hp[i], p.hp) : p.hp); C.lastSh = w.shield;
}
function coopHit(m) { if (D && D.coop && D.coop.host && !D.them.dead) coopMerge(m.hp, m.sh); }   // host: a guest's hits
function coopStep(dt, now, k) {
  const C = D.coop, w = D.them; if (!C) return;
  if (!C.host && C.st && !w.dead) {   // puppet: chase where the host says it is
    const t = C.st, age = Math.min(1, (now - t.at) / 1000), tx = t.x + t.vx * age, ty = t.y + t.vy * age;
    w.pos.x += (tx - w.pos.x) * k; w.pos.y += (ty - w.pos.y) * k; w.vel = { x: t.vx, y: t.vy };
    let da = t.h - w.head; da = Math.atan2(Math.sin(da), Math.cos(da)); w.head += da * k;
  }
  C.sendT -= dt; if (C.sendT > 0 || typeof NET === 'undefined') return;
  C.sendT = 0.1;
  if (C.host) {
    if (C.sentDead) return;
    const cand = [{ id: C.me, sh: D.me }].concat(Object.entries(D.net.peers).filter(([, p]) => now - p.tgt.at < 3000).map(([id, sh]) => ({ id, sh })))
      .filter(c => c.sh && !c.sh.dead && !c.sh.fled);
    let best = cand[0];
    for (const c of cand) if (dist(c.sh, w) < dist(best.sh, w) - 30) best = c;   // switch only when someone is clearly closer
    if (best) { C.tgId = best.id; C.tgShip = best.sh === D.me ? null : best.sh; }
    NET.coop({ t: 'pstate', x: +w.pos.x.toFixed(2), y: +w.pos.y.toFixed(2), h: +w.head.toFixed(3), vx: +w.vel.x.toFixed(2), vy: +w.vel.y.toFixed(2),
      sh: Math.round(w.shield), hp: w.parts.map(p => Math.max(0, Math.round(p.hp))), tg: C.tgId, dead: !!w.dead });
    if (w.dead) C.sentDead = true;
  } else if (!w.dead || C.last.some((h, i) => w.parts[i].hp < h)) {
    const hp = []; w.parts.forEach((p, i) => { if (p.hp < C.last[i]) hp.push([i, Math.max(0, Math.round(p.hp))]); });
    if (hp.length || w.shield < C.lastSh) NET.coop({ t: 'phit', hp, sh: Math.round(w.shield) });
    C.last = w.parts.map(p => p.hp); C.lastSh = w.shield;
  }
}
// Shots seen on a friend's screen: every new shot in my game (mine, or the pirate firing at me) goes out with the
// position updates; theirs come back and are drawn only (teal for a friend's guns). No damage rides on these.
function netShotsOut() {
  const out = [];
  for (const s of D.shots) {
    if (s.sent || s.net || out.length >= 40) continue;
    s.sent = true;
    out.push([s.wt, +s.from.x.toFixed(1), +s.from.y.toFixed(1), +s.to.x.toFixed(1), +s.to.y.toFixed(1), +s.dur.toFixed(2), s.hit === 'shield' ? 2 : s.hit ? 1 : 0, s.side === 0 ? 2 : 1]);
  }
  if (out.length && typeof NET !== 'undefined') NET.coop({ t: D.pvp ? 'dfx' : 'fx', s: out });
}
function netShotsIn(m) {
  if (!D || !D.net || !Array.isArray(m.s)) return;
  for (const a of m.s.slice(0, 40)) {
    const [wt, fx, fy, tx, ty, dur, hit, side] = a;
    if (!WEAPON[wt] && wt !== 'bomb') continue;
    D.shots.push({ wt, from: { x: +fx, y: +fy }, to: { x: +tx, y: +ty }, dur: Math.min(3, +dur || 0.3), hit: hit === 2 ? 'shield' : hit ? 'hull' : false, side: side === 1 ? 1 : 2, t0: D.clock, destroyed: [], net: true });
  }
}
function netReport(o) { if (D && D.net && typeof NET !== 'undefined') NET.report(o); }   // first-quest progress for the server
function netPeers() { return D && D.net ? Object.values(D.net.peers) : []; }
function netPeer(p) {   // someone in the room: build their ship from the design they sent
  if (!D || !D.net || !p || !p.design) return;
  try {
    const sh = buildShip(p.design, p.name, 2), q = p.pos || { x: -20, y: 30, a: 0, vx: 0, vy: 0 };
    sh.pos = { x: q.x, y: q.y }; sh.head = q.a || 0; sh.tgt = { ...q, at: performance.now() };
    D.net.peers[p.id] = sh;
  } catch (e) { /* a design we can't build: skip them */ }
}
function netPos(m) { const sh = D && D.net && D.net.peers[m.id]; if (sh) sh.tgt = { x: m.x, y: m.y, a: m.a, vx: m.vx, vy: m.vy, at: performance.now() }; }
function netLeave(id) { if (D && D.net) delete D.net.peers[id]; }
function netStep(dt) {
  const now = performance.now(), k = Math.min(1, dt * 8);
  coopStep(dt, now, k);
  for (const sh of netPeers()) {   // chase where they should be now (last report + velocity × age)
    const t = sh.tgt, age = Math.min(1, (now - t.at) / 1000), tx = t.x + t.vx * age, ty = t.y + t.vy * age;
    sh.pos.x += (tx - sh.pos.x) * k; sh.pos.y += (ty - sh.pos.y) * k; sh.vel = { x: t.vx, y: t.vy };
    let da = t.a - sh.head; da = Math.atan2(Math.sin(da), Math.cos(da)); sh.head += da * k;
    sh.trail = sh.trail || []; sh.trail.push({ x: sh.pos.x, y: sh.pos.y }); if (sh.trail.length > 30) sh.trail.shift();
  }
  D.net.sendT -= dt;
  if (D.net.sendT <= 0 && !D.over && typeof NET !== 'undefined') {
    D.net.sendT = 0.1;
    netShotsOut();
    const me = D.me; NET.sendPos({ x: +me.pos.x.toFixed(2), y: +me.pos.y.toFixed(2), a: +me.head.toFixed(3), vx: +me.vel.x.toFixed(2), vy: +me.vel.y.toFixed(2) });
  }
}

// ---------- duels between players (Taylor Dec 4: "go duel"; server: challenge / duelgo) ----------
// Each game flies its own ship for real and the other pilot's ship as a puppet that follows their reports (10/s).
// Hits I land on the puppet go to them (lowest hit points win, as with the shared pirate); hits they land on mine come back
// the same way. Whoever is destroyed, ejects, loses power, runs or leaves reports it and the server tells the other side
// they won. Nothing is lost or earned: no parts, cargo, rounds, fuel, crew or XP.
const PVP_GAP = 300;   // tiles each side of the middle at the start (2.4 km apart)
function startPvp(m) {
  if (!m || !m.design) return false;
  if (D && D.net && !D.over) { ammoSave(); fuelSave(); if (typeof NET !== 'undefined') NET.flyOff(); }   // you were flying a place: it stops, your rounds and fuel kept
  OPPONENTS._pvp = { n: String(m.name || 'Pilot').slice(0, 30), hidden: true, f: () => ({ ...m.design, noFit: true }) };
  try { startDuel('_pvp'); } catch (e) { return false; }
  if (dEl('duel').hidden || !D || D.oppKey !== '_pvp') return false;   // career said no
  const me = D.me, them = D.them, L = !!m.left;
  D.career = false; D.home = null; D.noStation = true; D.xp = null; D.net = null; D.coop = null;
  me.ammo = me.st.ammoCap; me.fuel = me.st.fuelCap; me.st = shipStats(me);   // full rounds and fuel; none of it is kept
  me.pos = { x: L ? -PVP_GAP : PVP_GAP, y: 0 }; me.head = L ? 0 : Math.PI; me.vel = { x: 0, y: 0 };
  them.pos = { x: L ? PVP_GAP : -PVP_GAP, y: 0 }; them.head = L ? Math.PI : 0; them.vel = { x: 0, y: 0 };
  them.remote = true; them.crew = {}; them.orders.helm = 'pilot';
  D.pvp = { vs: m.vs, st: null, last: them.parts.map(p => p.hp), lastSh: them.shield, sendT: 0 };
  D.log = [];
  log('Duel with ' + them.name + (m.ship ? ' (' + m.ship + ')' : '') + '. Last ship flying wins. Nothing is lost.', 'sys');
  dEl('d-title').textContent = 'Duel · vs ' + them.name;
  fitCamera(); renderHud(); renderLog();
  return true;
}
function pvpLose(short, why) {   // tell the server (it tells them they won), then end here
  if (!D || !D.pvp || D.over) return;
  if (typeof NET !== 'undefined') { pvpSend(true); NET.duel({ t: 'dend', why: short }); }
  endDuel('lost', why);
}
function pvpCheck() {   // the duel's end rules, once a tick
  const me = D.me, them = D.them, vs = them.name;
  if (me.dead) pvpLose('was destroyed', helmName(me) + ' was destroyed. ' + vs + ' wins the duel.');
  else if (me.isPod) pvpLose('ejected', 'You ejected. ' + vs + ' wins the duel.');
  else if (me.fled) pvpLose('ran', 'You broke off. ' + vs + ' wins the duel.');
  else if (D.podJump && D.podJump.ship && D.T >= D.podJump.at) pvpLose('warped out', 'You warped out. ' + vs + ' wins the duel.');
  else if (!me.st.gen && me.battery < 1) pvpLose('lost all power', 'Your power is gone. ' + vs + ' wins the duel.');
  else if (them.dead) {   // send the killing hits, then close the duel on the server (they hear they lost)
    if (typeof NET !== 'undefined') { pvpSend(false); NET.duel({ t: 'dclear', why: 'was destroyed' }); }
    endDuel('won', vs + '’s ship is destroyed. You win the duel.');
  }
}
function pvpHits() {   // hits I made on their ship since the last report, as [part, hit points]
  const P = D.pvp, w = D.them, hp = [];
  w.parts.forEach((p, i) => { const h = p.alive ? p.hp : 0; if (h < P.last[i]) hp.push([i, Math.max(0, Math.round(h))]); });
  return hp;
}
function pvpSend(final) {
  const P = D.pvp, me = D.me, w = D.them;
  NET.duel({ t: 'dstate', x: +me.pos.x.toFixed(2), y: +me.pos.y.toFixed(2), h: +me.head.toFixed(3), vx: +me.vel.x.toFixed(2), vy: +me.vel.y.toFixed(2),
    sh: Math.round(me.shield), hp: me.isPod ? undefined : me.parts.map(p => p.alive ? Math.max(0, Math.round(p.hp)) : 0), dead: !!(me.dead || me.isPod || final) });   // a pod's parts aren't the ship's
  const hp = pvpHits();
  if (hp.length || w.shield < P.lastSh) NET.duel({ t: 'dhit', hp, sh: Math.round(w.shield) });
  P.last = w.parts.map(p => p.alive ? p.hp : 0); P.lastSh = w.shield;
}
function pvpStep(dt) {
  const P = D.pvp, w = D.them, now = performance.now(), k = Math.min(1, dt * 8);
  if (P.st && !w.dead) {   // their ship: chase where they said it is (last report + velocity × age)
    const t = P.st, age = Math.min(1, (now - t.at) / 1000), tx = t.x + t.vx * age, ty = t.y + t.vy * age;
    w.pos.x += (tx - w.pos.x) * k; w.pos.y += (ty - w.pos.y) * k; w.vel = { x: t.vx, y: t.vy };
    let da = t.h - w.head; da = Math.atan2(Math.sin(da), Math.cos(da)); w.head += da * k;
  }
  P.sendT -= dt; if (P.sendT > 0 || D.over || D.replay || typeof NET === 'undefined') return;
  P.sendT = 0.1;
  netShotsOut();
  pvpSend(false);
}
function pvpState(m) {   // their report on their own ship. Their numbers win, except hits I made that they haven't heard yet.
  if (!D || !D.pvp || D.over) return;
  const P = D.pvp, w = D.them, pend = new Set(pvpHits().map(h => h[0]));
  if (typeof NET !== 'undefined' && (pend.size || w.shield < P.lastSh)) { NET.duel({ t: 'dhit', hp: pvpHits(), sh: Math.round(w.shield) }); }   // flush them first
  P.st = { x: +m.x || 0, y: +m.y || 0, h: +m.h || 0, vx: +m.vx || 0, vy: +m.vy || 0, at: performance.now() };
  const out = [];
  (Array.isArray(m.hp) ? m.hp : []).forEach((v, i) => {
    const Q = w.parts[i]; if (!Q || v == null || !Q.alive) return;
    const want = pend.has(i) ? Math.min(Q.hp, +v) : +v;
    Q.hp = Math.min(Q.max, want); if (want < Q.max) Q.known = true;
    if (want <= 0) destroyPart(w, i, D.me, null, out);
  });
  out.forEach(b => boom(b, b.big));
  if (m.sh != null) w.shield = w.shield < P.lastSh ? Math.min(w.shield, +m.sh) : +m.sh;
  if (m.dead && !w.dead) w.dead = true;
  P.last = w.parts.map(p => p.alive ? p.hp : 0); P.lastSh = w.shield;
}
function pvpHit(m) {   // hits they landed on my ship
  if (!D || !D.pvp || D.over) return;
  const me = D.me, out = [];
  (Array.isArray(m.hp) ? m.hp : []).forEach(h => {
    if (!Array.isArray(h)) return;
    const P = me.parts[h[0]], v = +h[1];
    if (!P || !P.alive || !(v < P.hp)) return;
    P.hp = v; if (v <= 0) destroyPart(me, h[0], D.them, null, out);
  });
  out.forEach(b => boom(b, b.big));
  if (out.length) detachLoose(me);
  if (m.sh != null && +m.sh < me.shield) me.shield = Math.max(0, +m.sh);
}
function pvpFx(m) {   // their shots, drawn only (in their game my ship is side 2, theirs side 0)
  if (!D || !D.pvp || !Array.isArray(m.s)) return;
  for (const a of m.s.slice(0, 40)) {
    if (!Array.isArray(a)) continue;
    const [wt, fx, fy, tx, ty, dur, hit, side] = a;
    if (side !== 2 || (!WEAPON[wt] && wt !== 'bomb')) continue;
    D.shots.push({ wt, from: { x: +fx, y: +fy }, to: { x: +tx, y: +ty }, dur: Math.min(3, +dur || 0.3), hit: hit === 2 ? 'shield' : hit ? 'hull' : false, side: 1, t0: D.clock, destroyed: [], net: true });
  }
}
function pvpOver(m) {   // the server: they lost, ejected, ran or left
  if (!D || !D.pvp || D.over) return;
  if (m.won) endDuel('won', D.them.name + ' ' + (m.why || 'gave up') + '. You win the duel.');
  else endDuel('lost', (D.me.dead ? helmName(D.me) + ' was destroyed. ' : '') + D.them.name + ' wins the duel.');
}

// ---------- rendering ----------
const space = () => dEl('space');
let STARS = null;
function makeStars() { STARS = Array.from({ length: 260 }, () => ({ x: Math.random(), y: Math.random(), z: 0.15 + Math.random() * 0.85, b: Math.random() })); }

// grid spacing in metres: the nice step that puts lines roughly 90–220 px apart at this zoom
function gridStep(ppt) { const want = 140 / ppt * M_PER_TILE; for (const m of [10, 25, 50, 100, 250, 500, 1000, 2500, 5000, 10000, 25000, 50000]) if (m >= want * 0.65) return m; return 100000; }
function fitCamera() {
  const cv = space(), a = D.me.pos, b = D.them.pos;
  const side = Math.min(cv.clientWidth * 0.25, ((document.querySelector('.duel .card.me') || {}).offsetWidth || 0) + 24);   // keep both ships clear of the side cards and minimap
  const w = Math.max(100, cv.clientWidth - 2 * side), h = cv.clientHeight - 120;
  const span = Math.max(Math.abs(a.x - b.x) + 80, (Math.abs(a.y - b.y) + 80) * w / Math.max(1, h));
  if (D.cam.mode === 'me') {   // centred on you: fit the other ship on the same side, but never shrink yours to a speck
    D.cam.ppt = clamp(w / (2 * span), 1.5, 48); D.cam.x = a.x; D.cam.y = a.y;
  } else { D.cam.ppt = clamp(w / span, 0.03, 48); D.cam.x = (a.x + b.x) / 2; D.cam.y = (a.y + b.y) / 2; }
}

function draw() {
  const cv = space(), dpr = window.devicePixelRatio || 1, w = cv.clientWidth, h = cv.clientHeight;
  if (cv.width !== Math.round(w * dpr) || cv.height !== Math.round(h * dpr)) { cv.width = Math.round(w * dpr); cv.height = Math.round(h * dpr); }
  const c = cv.getContext('2d'); c.setTransform(dpr, 0, 0, dpr, 0, 0);
  c.fillStyle = '#04060a'; c.fillRect(0, 0, w, h);
  const cam = D.cam, ppt = cam.ppt;
  const S = (x, y) => [(x - cam.x) * ppt + w / 2, (y - cam.y) * ppt + h / 2];
  // stars
  if (!STARS) makeStars();
  for (const s of STARS) {
    const sx = ((s.x * w - cam.x * s.z * 0.6) % w + w) % w, sy = ((s.y * h - cam.y * s.z * 0.6) % h + h) % h;
    c.fillStyle = s.b > 0.93 ? '#9aa3b3' : s.b > 0.7 ? '#4a5262' : '#262c38';
    const r = s.b > 0.93 ? 2 : 1; c.fillRect(sx | 0, sy | 0, r, r);
  }
  // grid: fixed in the world, so you can see yourself move even when the stars are sparse
  const gm = gridStep(ppt), gt = gm / M_PER_TILE, gpx = gt * ppt;
  if (gpx > 24) {
    c.strokeStyle = 'rgba(110,130,160,0.2)'; c.lineWidth = 1; c.beginPath();
    const x0 = cam.x - w / 2 / ppt, y0 = cam.y - h / 2 / ppt;
    for (let gx = Math.floor(x0 / gt) * gt; gx < x0 + w / ppt + gt; gx += gt) { const sx = Math.round((gx - cam.x) * ppt + w / 2) + 0.5; c.moveTo(sx, 0); c.lineTo(sx, h); }
    for (let gy = Math.floor(y0 / gt) * gt; gy < y0 + h / ppt + gt; gy += gt) { const sy = Math.round((gy - cam.y) * ppt + h / 2) + 0.5; c.moveTo(0, sy); c.lineTo(w, sy); }
    c.stroke();
  }
  if (D.race) RACE.drawTrack(c, S, ppt, w, h);
  // station
  const st = STATION;
  if (st.canvas && !D.noStation) {
    const [sx, sy] = S(st.x, st.y);
    c.imageSmoothingEnabled = ppt < 4;
    c.drawImage(st.canvas, sx, sy, st.w * ppt, st.h * ppt);
    if (st.w * ppt > 40) { c.font = '600 12px "IBM Plex Mono", monospace'; c.fillStyle = '#8a93a3'; c.fillText(st.name.toUpperCase() + ' · ' + st.w * 4 / 1000 + ' × ' + st.h * 4 / 1000 + ' KM', sx, sy - 8); }
  }
  // my weapon range ring
  if (!D.over && !D.replay && D.me.st.range) {
    const [mx, my] = S(D.me.pos.x, D.me.pos.y);
    c.strokeStyle = 'rgba(232,146,58,0.22)'; c.setLineDash([4, 6]); c.lineWidth = 1;
    c.beginPath(); c.arc(mx, my, D.me.st.range * ppt, 0, Math.PI * 2); c.stroke(); c.setLineDash([]);
    if (D.me.st.lockR) { // lock range: inside it the computer can hold a lock and the guns fire on their own
      c.strokeStyle = 'rgba(64,224,200,0.25)'; c.setLineDash([2, 5]);
      c.beginPath(); c.arc(mx, my, D.me.st.lockR * ppt, 0, Math.PI * 2); c.stroke(); c.setLineDash([]);
    }
  }
  if (D.aim && D.aim.g === 'eject' && !D.over && !D.replay) { // eject direction: an arrow from your ship to your thumb
    const r = space().getBoundingClientRect(), ax = D.aim.x - r.left, ay = D.aim.y - r.top, [mx, my] = S(D.me.pos.x, D.me.pos.y), a = Math.atan2(ay - my, ax - mx);
    c.strokeStyle = '#ff6b6b'; c.fillStyle = '#ff6b6b'; c.lineWidth = 2;
    c.beginPath(); c.moveTo(mx, my); c.lineTo(ax, ay); c.stroke();
    c.beginPath(); c.moveTo(ax, ay); c.lineTo(ax - Math.cos(a - 0.4) * 14, ay - Math.sin(a - 0.4) * 14); c.lineTo(ax - Math.cos(a + 0.4) * 14, ay - Math.sin(a + 0.4) * 14); c.closePath(); c.fill();
    c.font = '12px system-ui'; c.fillText('EJECT this way', ax + 12, ay - 12);
  } else if (D.aim && !D.over && !D.replay) { // the aim circle you're dragging from a group button
    const r = space().getBoundingClientRect(), ax = D.aim.x - r.left, ay = D.aim.y - r.top, wp = screenToWorld(D.aim.x, D.aim.y);
    const guns = D.me.parts.filter(p => p.alive && p.g === D.aim.g && WEAPON_ORDER.includes(p.t));
    const reach = guns.length ? Math.max(...guns.map(p => WEAPON[p.t].range)) : 0, inR = Math.hypot(wp.x - D.me.pos.x, wp.y - D.me.pos.y) <= reach;
    const bear = guns.some(p => hasLine(D.me, p, wp.x, wp.y));   // Taylor Dec 4 video: aimed behind the ship, fixed nose guns can't see it, nothing said why
    const why = !guns.length ? ': no weapons in this group' : !bear ? ': guns can\u2019t see there, turn your nose' : !inR ? ' out of range' : '';
    const [mx, my] = S(D.me.pos.x, D.me.pos.y), col = inR && bear ? '#e8923a' : '#7a8494';
    c.strokeStyle = col; c.lineWidth = 2; c.globalAlpha = 0.9;
    c.beginPath(); c.arc(ax, ay, 18, 0, Math.PI * 2); c.stroke();
    c.beginPath(); c.moveTo(ax - 26, ay); c.lineTo(ax - 10, ay); c.moveTo(ax + 10, ay); c.lineTo(ax + 26, ay); c.moveTo(ax, ay - 26); c.lineTo(ax, ay - 10); c.moveTo(ax, ay + 10); c.lineTo(ax, ay + 26); c.stroke();
    c.setLineDash([3, 6]); c.lineWidth = 1; c.beginPath(); c.moveTo(mx, my); c.lineTo(ax, ay); c.stroke(); c.setLineDash([]);
    c.fillStyle = col; c.font = '12px system-ui'; c.fillText('G' + D.aim.g + why, ax + 22, ay - 20); c.globalAlpha = 1;
  }
  if (D.them && D.them.beam && !D.over) {   // tractor beam: you to the wreck, with motes flowing in along it so you can see it pulling
    const [ax, ay] = S(D.me.pos.x, D.me.pos.y), [bx, by] = S(D.them.pos.x, D.them.pos.y), L = Math.hypot(bx - ax, by - ay) || 1;
    c.save(); c.lineCap = 'round';
    c.strokeStyle = 'rgba(120,230,255,0.18)'; c.lineWidth = 9; c.beginPath(); c.moveTo(ax, ay); c.lineTo(bx, by); c.stroke();
    c.strokeStyle = 'rgba(120,230,255,0.7)'; c.lineWidth = 2.5; c.setLineDash([8, 6]); c.lineDashOffset = -(D.clock * 40 % 14);
    c.beginPath(); c.moveTo(ax, ay); c.lineTo(bx, by); c.stroke(); c.setLineDash([]); c.lineDashOffset = 0;
    c.fillStyle = 'rgba(190,245,255,0.95)';
    for (let k = 0; k < 6; k++) { const u = 1 - ((D.clock * 0.9 + k / 6) % 1), mx = ax + (bx - ax) * u, my = ay + (by - ay) * u; c.beginPath(); c.arc(mx, my, 2.5, 0, Math.PI * 2); c.fill(); }   // motes drift from the wreck to you
    c.restore();
    const gap = Math.round(Math.max(0, dist(D.me, D.them) - D.me.radius - D.them.radius) * M_PER_TILE);
    if (gap > 40) { c.font = '12px system-ui'; c.fillStyle = 'rgba(160,240,255,0.95)'; c.textAlign = 'center'; c.fillText('TRACTOR ' + gap + ' m', (ax + bx) / 2, (ay + by) / 2 - 10); c.textAlign = 'left'; }   // close in, the beam itself says enough
  }
  if (D.salv && D.salv.cur && D.them && !D.over) {   // cutting: a hot beam from your hull to the part, sparks, and a ring that fills as it comes loose
    const cu = D.salv.cur, pd = PD(cu.p), m = localToWorld(D.them, cu.p.x + pd.w / 2, cu.p.y + pd.h / 2), [px, py] = S(m.x, m.y), [ax, ay] = S(D.me.pos.x, D.me.pos.y), fr = Math.min(1, cu.prog / cu.need), rr = Math.max(10, Math.hypot(pd.w, pd.h) * 0.6 * ppt);
    c.save(); c.lineCap = 'round';
    c.strokeStyle = 'rgba(255,170,60,' + (0.55 + 0.35 * Math.sin(D.clock * 30)) + ')'; c.lineWidth = 3; c.beginPath(); c.moveTo(ax, ay); c.lineTo(px, py); c.stroke();
    c.strokeStyle = 'rgba(255,240,200,0.9)'; c.lineWidth = 1; c.beginPath(); c.moveTo(ax, ay); c.lineTo(px, py); c.stroke();
    c.strokeStyle = 'rgba(255,255,255,0.18)'; c.lineWidth = 4; c.beginPath(); c.arc(px, py, rr, 0, Math.PI * 2); c.stroke();
    c.strokeStyle = '#ffd27a'; c.lineWidth = 4; c.beginPath(); c.arc(px, py, rr, -Math.PI / 2, -Math.PI / 2 + fr * Math.PI * 2); c.stroke();
    c.fillStyle = '#ffe9a8';
    for (let k = 0; k < 7; k++) { const a = (D.clock * 13 + k * 2.4) % (Math.PI * 2), r = rr * (0.4 + ((D.clock * 7 + k * 0.37) % 1) * 1.1); c.fillRect(px + Math.cos(a) * r - 1, py + Math.sin(a) * r - 1, 2.5, 2.5); }   // sparks
    c.restore();
  }
  if (D.fx && D.fx.length) {   // a part came loose: a ring that opens out and a label that floats up
    D.fx = D.fx.filter(f => D.clock - f.t0 < 1.4);
    for (const f of D.fx) { const t = (D.clock - f.t0) / 1.4, [fx, fy] = S(f.x, f.y);
      c.save(); c.globalAlpha = 1 - t; c.strokeStyle = '#7fe8ff'; c.lineWidth = 3; c.beginPath(); c.arc(fx, fy, 8 + t * 46, 0, Math.PI * 2); c.stroke();
      c.fillStyle = '#ffe9a8'; c.font = '600 13px system-ui'; c.textAlign = 'center'; c.fillText('+ ' + f.txt, fx, fy - 14 - t * 30); c.restore(); }
  }
  groupFill();
  // rail sight: nose line plus the ~2° gimbal cone; turns bright when the target sits inside it
  const sights = D.me.dead || D.replay || D.me.orders.helm === 'auto' ? [] : D.me.parts.filter(p => p.alive && p.t === 'spinal').filter((p, i, all) => all.findIndex(q => (q.o & 3) === (p.o & 3)) === i);   // one sight per side
  for (const mySp of sights) {
    const ray = railRay(D.me, mySp), R = ray.R, inCone = aimRail(D.me, ray), ready = !(mySp.cd > 0);
    const [ax, ay] = S(ray.from.x, ray.from.y);
    c.lineWidth = 1;
    for (const s of [-1, 1]) { const a = ray.base + s * gimbal(D.me), [bx, by] = S(ray.from.x + Math.cos(a) * R, ray.from.y + Math.sin(a) * R); c.strokeStyle = 'rgba(255,106,43,0.16)'; c.beginPath(); c.moveTo(ax, ay); c.lineTo(bx, by); c.stroke(); }
    const [bx, by] = S(ray.from.x + ray.ux * R, ray.from.y + ray.uy * R);
    c.strokeStyle = inCone ? (ready ? 'rgba(255,80,40,0.95)' : 'rgba(255,80,40,0.4)') : (ready ? 'rgba(255,106,43,0.5)' : 'rgba(255,106,43,0.18)');
    c.lineWidth = inCone ? 2 : 1.5; c.setLineDash(inCone ? [] : [2, 6]);
    c.beginPath(); c.moveTo(ax, ay); c.lineTo(bx, by); c.stroke(); c.setLineDash([]);
  }
  // debris & particles behind ships
  drawParticles(c, S, ppt, true);
  drawRocks(c, S, ppt);
  if (D.tut && typeof TUT !== 'undefined') TUT.drawWorld(c, S, ppt, w, h);
  if (D.test && typeof TESTER !== 'undefined') TESTER.drawWorld(c, S);
  for (const sh of D.wrecks) drawShip(c, sh, S, ppt);
  for (const sh of D.ships) drawShip(c, sh, S, ppt);
  for (const sh of netPeers()) { drawShip(c, sh, S, ppt); const [px, py] = S(sh.pos.x, sh.pos.y); c.font = '600 11px "IBM Plex Mono", monospace'; c.fillStyle = '#5fd3c8'; c.textAlign = 'center'; c.fillText(sh.name, px, py - Math.max(10, sh.radius * ppt) - 6); c.textAlign = 'left'; }
  drawShots(c, S, ppt);
  drawParticles(c, S, ppt, false);
  drawOverlay(c, S, ppt);
  // scale readout
  drawMini();
  { const gm = gridStep(ppt); const zl = dEl('d-zoom'); zl.innerHTML = (ppt >= 16 ? (ppt / 16).toFixed(ppt >= 32 ? 0 : 1) + '×' : '1:' + Math.round(16 / ppt)) + '<span class="zgrid"> · grid ' + (gm >= 1000 ? gm / 1000 + ' km' : gm + ' m') + '</span>'; }   // the grid size hides on short phones (bar space, Dec 3)
}

const MINI = { base: 1000, perRadar: 1000 };   // tiles. 4 km bare, +4 km for each working radar part
function miniRange(sh) { return MINI.base + MINI.perRadar * sh.parts.filter(p => p.alive && p.t === 'radar' && SWITCH.ready(p)).length; }
function drawMini() {   // the minimap: you in the middle, north up like the main view. Things past its edge sit on the rim as hollow pips.
  const cv = dEl('d-mini'); if (!cv || !D || !D.me) return;
  const dpr = window.devicePixelRatio || 1, w = cv.clientWidth, h = cv.clientHeight; if (!w) return;
  if (cv.width !== Math.round(w * dpr)) { cv.width = Math.round(w * dpr); cv.height = Math.round(h * dpr); }
  const c = cv.getContext('2d'); c.setTransform(dpr, 0, 0, dpr, 0, 0); c.clearRect(0, 0, w, h);
  const me = D.me, R = miniRange(me), r = w / 2 - 4, cx = w / 2, cy = h / 2, k = r / R;
  c.strokeStyle = '#1f2630'; c.lineWidth = 1; c.beginPath(); c.arc(cx, cy, r / 2, 0, Math.PI * 2); c.stroke();
  if (me.st.lockR) { c.strokeStyle = 'rgba(64,224,200,0.3)'; c.setLineDash([2, 3]); c.beginPath(); c.arc(cx, cy, Math.min(r, me.st.lockR * k), 0, Math.PI * 2); c.stroke(); c.setLineDash([]); }
  const pip = (x, y, col, size, sq) => {
    let dx = (x - me.pos.x) * k, dy = (y - me.pos.y) * k; const d = Math.hypot(dx, dy), out = d > r - size;
    if (out) { dx *= (r - size) / d; dy *= (r - size) / d; }
    c.fillStyle = c.strokeStyle = col; c.lineWidth = 1.5; c.beginPath();
    if (sq) c.rect(cx + dx - size, cy + dy - size, size * 2, size * 2); else c.arc(cx + dx, cy + dy, size, 0, Math.PI * 2);
    out ? c.stroke() : c.fill();
  };
  if (D.home) pip(D.home.x, D.home.y, '#5fd39a', 4, true);
  for (const r of D.rocks || []) if (r.left > 0) pip(r.x, r.y, ORE[r.type].col, 2);
  for (const sh of D.wrecks) if (sh !== D.them) pip(sh.pos.x, sh.pos.y, '#8a93a3', 2.5);
  for (const sh of netPeers()) pip(sh.pos.x, sh.pos.y, '#5fd3c8', 3);
  for (const sh of D.ships) if (sh !== D.them && sh !== D.me && sh.side !== D.me.side && !sh.fled && !sh.dead) pip(sh.pos.x, sh.pos.y, sh.asleep ? '#a35a50' : '#ff5a4a', 2.5);   // tester: the other enemies
  const tg = D.them; if (tg && !tg.fled) pip(tg.pos.x, tg.pos.y, tg.dead ? '#ffd27a' : '#ff5a4a', 3.5);
  for (const m of D.msl || []) { const dx = (m.x - me.pos.x) * k, dy = (m.y - me.pos.y) * k; if (Math.hypot(dx, dy) < r) { c.fillStyle = m.side === me.side ? '#ffd27a' : '#ff6a5a'; c.fillRect(cx + dx - 1, cy + dy - 1, 2, 2); } }
  c.save(); c.translate(cx, cy); c.rotate(me.head); c.fillStyle = '#e8923a'; c.beginPath(); c.moveTo(6, 0); c.lineTo(-4, -4); c.lineTo(-2, 0); c.lineTo(-4, 4); c.closePath(); c.fill(); c.restore();
  c.font = '600 9px "IBM Plex Mono", monospace'; c.fillStyle = '#6b7483'; c.textAlign = 'center'; c.fillText(Math.round(R * M_PER_TILE / 1000) + ' km', cx, h - 6); c.textAlign = 'left';
}
function drawShip(c, sh, S, ppt) {
  if (sh.fled && !D.replay) return;
  bakeSkin(sh);
  const [x, y] = S(sh.pos.x, sh.pos.y), k = ppt / ART;
  const size = Math.max(sh.W, sh.H) * ppt;
  if (sh.trail && sh.trail.length > 1 && !D.replay) { // wake: shows motion when the ship is only a few pixels
    const col = sh === D.me ? '232,146,58' : sh.side === 2 ? '95,211,200' : '255,90,74';
    for (let i = 1; i < sh.trail.length; i++) {
      const [ax, ay] = S(sh.trail[i - 1].x, sh.trail[i - 1].y), [bx, by] = S(sh.trail[i].x, sh.trail[i].y);
      c.strokeStyle = 'rgba(' + col + ',' + (0.35 * i / sh.trail.length) + ')'; c.lineWidth = 1; c.beginPath(); c.moveTo(ax, ay); c.lineTo(bx, by); c.stroke();
    }
  }
  c.save(); c.translate(x, y); c.rotate(sh.head); c.scale(k, k); c.translate(-sh.cx * ART, -sh.cy * ART);
  // engine burn
  if (!sh.dead) {
    sh.parts.forEach(p => {
      const o = (p.o | 0) & 3;
      if (!p.alive || roleOf(p.t) !== 'drive' || !FLIGHT.driveOpen(p, PD(p), o, (x, y) => cellAt(sh, x, y) === -1)) return;
      const th = D.replay || p.fire == null ? (o ? 0 : sh.throttle) : p.fire;   // each drive burns at its own throttle
      if (th < 0.02) return;
      const d = PD(p), half = (o & 1 ? d.h : d.w) * ART / 2, len = (5 + 16 * th) * (sh.boost && !o ? 1.8 : 1) * (0.85 + Math.random() * 0.3);
      c.save(); c.translate((p.x + d.w / 2) * ART, (p.y + d.h / 2) * ART); c.rotate(o * Math.PI / 2);   // flame out of the back of the drive, whichever way it faces
      c.fillStyle = '#ff7a2a'; c.fillRect(-half - len, -2, len, 4);
      c.fillStyle = '#ffc06a'; c.fillRect(-half - len * 0.6, -1, len * 0.6, 2);
      c.fillStyle = '#fff1c8'; c.fillRect(-half - 3, -1, 3, 2); c.restore();
    });
  }
  if (!sh.dead) {   // thruster puffs come out of the nozzle, sized by how hard each one fires
    sh.parts.forEach(p => {
      if (!p.alive || roleOf(p.t) !== 'rcs' || !p.fireDirs) return;
      p.fireDirs.forEach((f, dir) => {   // a puff out of each nozzle that's firing
        if (!(f > 0.05)) return;
        const [ux, uy] = FLIGHT.DIRS[dir];
        for (let k = 0; k < 3; k++) {
          if (Math.random() > 0.5 + f * 0.5) continue;
          const r = 4 + Math.random() * 10 * f, j = (Math.random() - 0.5) * 3;
          c.fillStyle = 'rgba(220,235,255,' + (0.45 + Math.random() * 0.45) + ')';
          c.fillRect(p.x * ART + 4 - ux * r + uy * j - 1, p.y * ART + 4 - uy * r + ux * j - 1, 2, 2);
        }
      });
    });
  }
  c.imageSmoothingEnabled = k < 1;
  c.drawImage(sh.skin, 0, 0);
  // turret barrels
  sh.parts.forEach(p => {
    if (!p.alive) return; const W = WEAPON[p.t]; if (!W || W.kind !== 'turret') return;
    const cc = partCentre(p);
    c.save(); c.translate(cc.x * ART, cc.y * ART); c.rotate(p.aim);
    c.fillStyle = '#6a7585'; c.fillRect(0, -W.bw / 2, W.len, W.bw / 2);
    c.fillStyle = '#1e2228'; c.fillRect(0, 0, W.len, W.bw / 2);
    c.fillStyle = '#a3adbb'; c.fillRect(W.len - 1, -W.bw / 2, 1, W.bw);
    c.restore();
    c.fillStyle = '#5a6474'; c.fillRect(cc.x * ART - 1, cc.y * ART - 1, 2, 2);
  });
  // x-ray: your parts by type; theirs only where known
  if (D.xray) {
    sh.parts.forEach(p => {
      if (!p.alive) return; if (sh !== D.me && !p.known) return;
      const d = PD(p); c.fillStyle = KIND_COL[d.k]; c.globalAlpha = 0.38;
      c.fillRect(p.x * ART + 1, p.y * ART + 1, d.w * ART - 2, d.h * ART - 2); c.globalAlpha = 1;
    });
  }
  c.restore();
  // shield bubble
  if (sh.shield > 0 && !sh.dead) {
    c.strokeStyle = 'rgba(64,224,200,' + (0.12 + 0.25 * Math.min(1, sh.shield / Math.max(1, sh.st.shieldMax))) + ')'; c.lineWidth = Math.max(1, ppt * 0.15);
    c.beginPath(); c.ellipse(x, y, (sh.W / 2 + 1.5) * ppt, (sh.H / 2 + 1.5) * ppt, sh.head, 0, Math.PI * 2); c.stroke();
  }
  // marker when the ship is tiny on screen
  if (size < 18) {
    const col = sh.wreck ? '#8a93a6' : sh === D.me ? '#e8923a' : '#ff5a4a';
    c.strokeStyle = col; c.lineWidth = 1.5; if (sh.isPod) { c.beginPath(); c.arc(x, y, 8, 0, Math.PI * 2); c.stroke(); } else c.strokeRect(x - 11, y - 11, 22, 22);
    if (!sh.dead) { c.beginPath(); c.moveTo(x + Math.cos(sh.head) * 11, y + Math.sin(sh.head) * 11); c.lineTo(x + Math.cos(sh.head) * 20, y + Math.sin(sh.head) * 20); c.stroke(); }
    c.font = '600 11px "IBM Plex Mono", monospace'; c.fillStyle = col; c.fillText(sh.wreck ? 'WRECK' : sh === D.me ? (sh.isPod ? 'YOUR POD' : 'YOU') : sh.name.toUpperCase(), x + 15, y + (sh.wreck ? 18 : 4));
  }
}

function drawOverlay(c, S, ppt) {
  const me = D.me, tg = D.them, mono = '600 11px "IBM Plex Mono", monospace';
  if (D.home) {   // your home station: fly the pod here. An arrow on the screen edge points to it when it's off screen.
    const [hx, hy] = S(D.home.x, D.home.y), W = c.canvas.clientWidth || c.canvas.width, H = c.canvas.clientHeight || c.canvas.height, r = Math.max(10, HOME_R * ppt);
    const podMode = (me.isPod || !!D.salv) && !D.over;   // the pod, or a hold to bring home: point the way
    c.strokeStyle = podMode ? '#5fd39a' : 'rgba(95,211,154,0.45)'; c.lineWidth = 1.5;
    c.beginPath(); c.arc(hx, hy, r, 0, Math.PI * 2); c.stroke();
    c.strokeRect(hx - 7, hy - 7, 14, 14); c.beginPath(); c.moveTo(hx - 13, hy); c.lineTo(hx + 13, hy); c.moveTo(hx, hy - 13); c.lineTo(hx, hy + 13); c.stroke();
    c.font = mono; c.fillStyle = c.strokeStyle; c.fillText('TAYLOR’S REST', hx + 16, hy - 10);
    if (podMode && (hx < 0 || hy < 0 || hx > W || hy > H)) {
      const cx = W / 2, cy = H / 2, a = Math.atan2(hy - cy, hx - cx), k = Math.min((W / 2 - 30) / Math.abs(Math.cos(a) || 1e-9), (H / 2 - 30) / Math.abs(Math.sin(a) || 1e-9));
      const kk = clearOfCards(cx, cy, a, k), ex = cx + Math.cos(a) * kk, ey = cy + Math.sin(a) * kk, dist = Math.round(Math.hypot(D.home.x - me.pos.x, D.home.y - me.pos.y) * M_PER_TILE);
      c.fillStyle = '#5fd39a'; c.beginPath(); c.moveTo(ex + Math.cos(a) * 14, ey + Math.sin(a) * 14); c.lineTo(ex + Math.cos(a + 2.5) * 10, ey + Math.sin(a + 2.5) * 10); c.lineTo(ex + Math.cos(a - 2.5) * 10, ey + Math.sin(a - 2.5) * 10); c.closePath(); c.fill();
      c.fillText('TAYLOR’S REST ' + dist + ' m', ex - Math.cos(a) * 30 - 30, ey - Math.sin(a) * 22);
    }
    if (D.salv && !D.over && !tg.parts.every(p => !p.alive)) {   // salvage reach around the wreck
      const [wx, wy] = S(tg.pos.x, tg.pos.y); c.strokeStyle = 'rgba(255,210,122,0.55)'; c.setLineDash([5, 5]); c.lineWidth = 1.5;
      c.beginPath(); c.arc(wx, wy, (tg.radius + SALV.reach) * ppt, 0, Math.PI * 2); c.stroke(); c.setLineDash([]);
      const Sv = D.salv; c.font = mono; c.fillStyle = '#ffd27a';
      for (const [p, dash] of [[Sv.cur && Sv.cur.p, false], [Sv.pick, true]]) {   // the part being cut (solid) and your pick (dashed)
        if (!p || !p.alive) continue;
        const d = PD(p), m = localToWorld(tg, p.x + d.w / 2, p.y + d.h / 2), [px, py] = S(m.x, m.y);
        c.strokeStyle = dash ? '#7fe8ff' : '#ffd27a'; c.lineWidth = 2; if (dash) c.setLineDash([4, 3]);
        c.beginPath(); c.arc(px, py, Math.max(8, Math.hypot(d.w, d.h) * 0.6 * ppt), 0, Math.PI * 2); c.stroke(); c.setLineDash([]);
      }
      c.fillStyle = '#ffd27a'; c.textAlign = 'center';
      c.fillText('SALVAGE · hold ' + Math.round(Sv.used) + '/' + Sv.cap + ' m³' + (Sv.cur ? ' · cutting ' + PD(Sv.cur.p).n.toLowerCase() + ' ' + Math.min(99, Math.round(Sv.cur.prog / Sv.cur.need * 100)) + '%' : ''), (c.canvas.clientWidth || c.canvas.width) / 2, (c.canvas.clientHeight || c.canvas.height) - 62);   // centred above the bottom bar, clear of the flight stack
      c.textAlign = 'left';
    }
  }
  // pod air, rescue and jump clocks: drawn everywhere, not only where there's a station (Taylor Dec 3)
  if (D.race && !D.over) RACE.drawHud(c, c.canvas.clientWidth || c.canvas.width, c.canvas.clientHeight || c.canvas.height);
  if (me.isPod && !D.over) { const W = c.canvas.clientWidth || c.canvas.width, H = c.canvas.clientHeight || c.canvas.height; const left = Math.max(0, Math.ceil(POD_AIR - (D.T - D.ejectT))); c.fillStyle = left <= 30 ? '#ff6b6b' : '#9fb0c4'; c.textAlign = 'center'; c.font = '700 13px "IBM Plex Mono", monospace'; c.fillText((D.home && !D.podJump ? 'GET TO ' + (D.net && D.net.station ? D.net.name : 'TAYLOR’S REST').toUpperCase() + ' · ' : '') + 'POD AIR ' + left + ' s' + (D.rescue ? '  ·  RESCUE IN ' + Math.max(0, Math.ceil(D.rescue.at - D.T)) + ' s' : '') + (D.podJump ? '  ·  JUMP IN ' + Math.max(0, Math.ceil(D.podJump.at - D.T)) + ' s' : ''), (c.canvas.clientWidth || c.canvas.width) / 2, H - 72); c.textAlign = 'left'; }   // centred above the bottom bar: on phones the stick covers the bottom-left corner
  // shells in flight; enemy shells show where they will burst so you can get clear
  for (const b of D.proj) {
    const [x, y] = S(b.x, b.y), mine = b.side === me.side;
    if (!mine) { const [lx, ly] = S(b.land.x, b.land.y); c.strokeStyle = 'rgba(255,90,74,0.7)'; c.setLineDash([4, 4]); c.lineWidth = 1.5; c.beginPath(); c.arc(lx, ly, Math.max(8, BOMB.blast * ppt), 0, Math.PI * 2); c.stroke(); c.setLineDash([]); }
    c.fillStyle = mine ? '#ffd27a' : '#ff6a5a'; c.beginPath(); c.arc(x, y, Math.max(2.5, ppt * 0.6), 0, Math.PI * 2); c.fill();
    c.strokeStyle = mine ? 'rgba(255,210,122,0.35)' : 'rgba(255,106,90,0.35)'; c.lineWidth = 1; c.beginPath(); c.moveTo(x, y); c.lineTo(x - b.ux * 14, y - b.uy * 14); c.stroke();
  }
  for (const f of D.flares || []) { const [x, y] = S(f.pos.x, f.pos.y), a = Math.max(0.2, f.t / TUNING.seeker.flareLife); c.fillStyle = 'rgba(255,190,80,' + a + ')'; c.beginPath(); c.arc(x, y, 3 + 4 * a, 0, Math.PI * 2); c.fill(); }   // flares
  for (const m of D.msl || []) {   // missiles in flight, with a short smoke trail
    const mine = m.side === me.side, [x, y] = S(m.x, m.y);
    c.strokeStyle = 'rgba(200,200,210,0.3)'; c.lineWidth = 1.5; c.beginPath();
    m.trail.forEach((q, i) => { const [a, b] = S(q.x, q.y); i ? c.lineTo(a, b) : c.moveTo(a, b); }); c.stroke();
    c.fillStyle = m.heat ? (mine ? '#ffb547' : '#ff8a3a') : mine ? '#ffd27a' : '#ff6a5a'; c.beginPath(); c.arc(x, y, Math.max(2.5, ppt * 0.5), 0, Math.PI * 2); c.fill();
    if (!mine && m.tgt === me) { c.strokeStyle = 'rgba(255,90,74,0.8)'; c.lineWidth = 1; c.beginPath(); c.arc(x, y, 7, 0, Math.PI * 2); c.stroke(); }   // homing on you
  }
  if (D.replay || me.dead) return;
  // lock reticle
  if (!tg.dead && !tg.fled && ((me.lock || 0) > 0 || me.locking)) {
    const [x, y] = S(tg.pos.x, tg.pos.y), r = Math.max(16, tg.radius * ppt + 6), L = me.lock || 0, locked = L >= 1;
    const col = locked ? '#ff5a4a' : '#e8b03a', k = Math.min(r * 0.45, 10), spin = locked ? 0 : (1 - L) * 0.8;
    c.save(); c.translate(x, y); c.rotate(spin); c.strokeStyle = col; c.lineWidth = 2;
    for (const [sx, sy] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { c.beginPath(); c.moveTo(sx * r, sy * (r - k)); c.lineTo(sx * r, sy * r); c.lineTo(sx * (r - k), sy * r); c.stroke(); }
    c.restore();
    c.font = mono; c.fillStyle = col; c.fillText(locked ? 'LOCKED' : 'LOCK ' + Math.round(L * 100) + '%', x - r, y + r + 14);
  }
  // bomb aim at the mouse (PC)
  const hasBomb = me.parts.some(p => p.alive && p.t === 'bomb');
  if (hasBomb && D.mouse && me.orders.helm !== 'auto') {
    const w = screenToWorld(D.mouse.x, D.mouse.y), d = Math.hypot(w.x - me.pos.x, w.y - me.pos.y), ok = d <= WEAPON.bomb.range;
    const [x, y] = S(w.x, w.y), [mx, my] = S(me.pos.x, me.pos.y), r = Math.max(6, BOMB.blast * ppt);
    c.strokeStyle = ok ? 'rgba(255,210,122,0.8)' : 'rgba(255,90,74,0.6)'; c.lineWidth = 1.5;
    c.beginPath(); c.arc(x, y, r, 0, Math.PI * 2); c.moveTo(x - r - 5, y); c.lineTo(x - r + 3, y); c.moveTo(x + r - 3, y); c.lineTo(x + r + 5, y); c.stroke();
    c.setLineDash([3, 6]); c.strokeStyle = 'rgba(255,210,122,0.25)'; c.beginPath(); c.moveTo(mx, my); c.lineTo(x, y); c.stroke(); c.setLineDash([]);
    if (!ok) { c.font = mono; c.fillStyle = '#ff8a7a'; c.fillText('OUT OF RANGE', x + r + 6, y + 4); }
  }
}
function screenToWorld(x, y) { const r = space().getBoundingClientRect(); return { x: D.cam.x + (x - r.left - r.width / 2) / D.cam.ppt, y: D.cam.y + (y - r.top - r.height / 2) / D.cam.ppt }; }
function worldToScreen(p) { const r = space().getBoundingClientRect(); return { x: (p.x - D.cam.x) * D.cam.ppt + r.width / 2 + r.left, y: (p.y - D.cam.y) * D.cam.ppt + r.height / 2 + r.top }; }
function shipNear(x, y) {   // the enemy ship under a tap or click (nearest one within its size or 40 px), or null
  let best = null, bd = Infinity;
  for (const sh of D.ships) {
    if (sh.side === D.me.side || sh.dead || sh.fled) continue;
    const s = worldToScreen(sh.pos), d = Math.hypot(x - s.x, y - s.y);
    if (d < Math.max(40, sh.radius * D.cam.ppt + 10) && d < bd) { best = sh; bd = d; }
  }
  return best;
}
function pickTarget(sh) {   // make sh your target: the lock starts over on it, and it stays your pick until it dies
  if (D.them) D.them.picked = false;
  D.them = sh; sh.picked = true; D.me.lock = 0; D.me.locking = false;
  D.ships = [D.me, sh, ...D.ships.filter(s => s !== D.me && s !== sh)];   // the target is ships[1] (shot effects look there)
  log('Target: ' + sh.name + '.', 'sys');
}
function handleTap(x, y) {
  if (D && !D.over && !D.replay && D.salv && salvPickAt(x, y)) return;
  if (!D || D.over || D.replay || D.me.dead || D.me.orders.helm === 'auto') return;
  const other = shipNear(x, y);   // Taylor Dec 4: "I can't choose who I autolock to": tap (or right-click) any enemy to lock that one
  if (other && other !== D.them) { pickTarget(other); toggleLock(true); return; }
  const tg = D.them, s = worldToScreen(tg.pos), near = !tg.dead && Math.hypot(x - s.x, y - s.y) < Math.max(40, tg.radius * D.cam.ppt + 10);
  if (near && !D.me.locking) { toggleLock(true); return; }
  if (playerBomb(screenToWorld(x, y))) return;
  if (near) toggleLock();
}

function drawShots(c, S, ppt) {
  const now = D.clock;
  D.shots = D.shots.filter(s => now - s.t0 < s.dur + 0.4);
  for (const s of D.shots) {
    const f = clamp((now - s.t0) / s.dur, 0, 1);
    if (s.tgt && s.loc && !s.landed) s.to = localToWorld(s.tgt, s.loc.x, s.loc.y);   // the round flies into the hull wherever it has moved to
    const [x0, y0] = S(s.from.x, s.from.y), [x1, y1] = S(s.to.x, s.to.y);
    if (s.wt === 'spinal') {
      const a = 1 - clamp((now - s.t0) / (s.dur + 0.35), 0, 1);
      c.strokeStyle = 'rgba(255,106,43,' + a + ')'; c.lineWidth = Math.max(2, ppt * 0.7); c.beginPath(); c.moveTo(x0, y0); c.lineTo(x1, y1); c.stroke();
      c.strokeStyle = 'rgba(255,241,200,' + a + ')'; c.lineWidth = Math.max(1, ppt * 0.2); c.beginPath(); c.moveTo(x0, y0); c.lineTo(x1, y1); c.stroke();
    } else if (s.wt === 'bomb') {
      const [bx, by] = S(s.to.x, s.to.y), a = 1 - f;
      c.strokeStyle = 'rgba(255,190,90,' + a + ')'; c.lineWidth = 2; c.beginPath(); c.arc(bx, by, Math.max(6, BOMB.blast * ppt) * (0.3 + 0.7 * f), 0, Math.PI * 2); c.stroke();
      c.fillStyle = 'rgba(255,120,40,' + a * 0.35 + ')'; c.fill();
    } else if (f < 1) {
      const px = x0 + (x1 - x0) * f, py = y0 + (y1 - y0) * f;
      if (s.wt === 'missile') {
        const bend = Math.sin(f * Math.PI) * 18 * (s.side ? -1 : 1);
        const nx = -(y1 - y0), ny = x1 - x0, nl = Math.hypot(nx, ny) || 1;
        const mx = px + nx / nl * bend, my = py + ny / nl * bend;
        const ms = Math.max(3, ppt * TUNING.tracers.missile);   // scales with zoom
        c.fillStyle = '#ffd27a'; c.fillRect(mx - ms / 2, my - ms / 2, ms, ms);
        c.fillStyle = 'rgba(200,200,210,0.25)'; c.fillRect(mx - ms * 1.3, my - ms / 3, ms, ms * 2 / 3);
      } else {
        const TR = TUNING.tracers, hv = s.wt === 'hgun';   // tracer size in tiles so it grows as you zoom in; old pixel sizes are the floor
        const len = hv ? Math.max(16, ppt * TR.hgunLen) : Math.max(9, ppt * TR.gunLen), dx = x1 - x0, dy = y1 - y0, dl = Math.hypot(dx, dy) || 1;
        c.strokeStyle = s.side === 0 ? '#ffd27a' : s.side === 2 ? '#5fd3c8' : '#ff8a6a'; c.lineWidth = hv ? Math.max(3, ppt * TR.hgunW) : Math.max(1.5, ppt * TR.gunW);
        c.beginPath(); c.moveTo(px - dx / dl * len, py - dy / dl * len); c.lineTo(px, py); c.stroke();
      }
    }
    if (f >= 1 && !s.landed) {
      s.landed = true;
      if (s.hit && s.wt !== 'bomb') spark(s.impact || s.to, s.hit === 'shield' ? '#40e0c8' : '#ffb35c', s.wt === 'spinal' ? 14 : s.wt === 'hgun' ? 9 : 4);
      for (const d of s.net ? [] : s.destroyed || []) { const tg = D.ships[d.ship !== undefined ? d.ship : 1 - s.side]; const w = localToWorld(tg, d.x, d.y); boom(w, d.big); }
    }
  }
}
function spark(p, col, n) { for (let k = 0; k < n; k++) D.parts.push({ x: p.x, y: p.y, vx: (Math.random() - 0.5) * 8, vy: (Math.random() - 0.5) * 8, t0: D.clock, life: 0.35 + Math.random() * 0.3, col, size: 0.25 }); }
function boom(p, big) {
  const n = 10 + big * 4;
  for (let k = 0; k < n; k++) { const a = Math.random() * 6.28, v = Math.random() * (3 + big); D.parts.push({ x: p.x, y: p.y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, t0: D.clock, life: 0.5 + Math.random() * 0.8, col: ['#fff1c8', '#ffc06a', '#ff7a2a', '#8a2a10'][k % 4], size: 0.35 + Math.random() * 0.5 }); }
  for (let k = 0; k < 3 + big; k++) D.parts.push({ x: p.x, y: p.y, vx: (Math.random() - 0.5) * 2.5, vy: (Math.random() - 0.5) * 2.5, t0: D.clock, life: 6, col: '#2c313a', size: 0.45, debris: true });
}
function drawParticles(c, S, ppt, debrisOnly) {
  const now = D.clock;
  D.parts = D.parts.filter(p => now - p.t0 < p.life);
  for (const p of D.parts) {
    if (!!p.debris !== debrisOnly) continue;
    const age = now - p.t0, [x, y] = S(p.x + p.vx * age, p.y + p.vy * age), s = clamp(p.size * ppt, 1, p.debris ? 14 : 9);
    c.globalAlpha = p.debris ? Math.min(1, (p.life - age)) : 1 - age / p.life;
    c.fillStyle = p.col; c.fillRect(x - s / 2, y - s / 2, s, s);
  }
  c.globalAlpha = 1;
}

// ---------- loop ----------
let lastT = 0;
function loop(ts) {
  D.raf = requestAnimationFrame(loop);
  if (dEl('duel').hidden) { lastT = ts; return; }
  const real = Math.min(0.05, (ts - (lastT || ts)) / 1000); lastT = ts;
  if (D.replay) stepReplay(real);
  else {
    const dt = real * D.speed;
    D.clock += dt;
    if (dt > 0) {
      if (D.race) RACE.frame(dt);   // race: autopilot drives the line, the lap clock runs
      D.ships.forEach(sh => { if (!coopPuppet(sh) && !sh.remote) steer(sh, dt); }); D.wrecks.forEach(sh => steer(sh, dt)); if (D.test) TESTER.frame(dt); separate(); stepProj(dt); stepMissiles(dt); stepVolley(); stepHeld();
      D.acc += dt;
      while (D.acc >= TICK && !D.over) { D.acc -= TICK; combatTick(); renderHud(); renderOrders(); }
      if (D.over) D.acc = 0;
    }
  }
  if (D.net) netStep(real);
  if (D.pvp) pvpStep(real);
  updateCamera(real);
  draw();
  renderGauge();
}
// speedometer + drift arrow: nose points up, the arrow shows which way you are actually moving
let gaugeT = 0;
function renderGauge() {
  const now = performance.now(); if (now - gaugeT < 80) return; gaugeT = now;
  const me = D.me; if (!me) return;
  const v = Math.hypot(me.vel.x, me.vel.y), el = dEl('d-spd');
  el.textContent = Math.round(v * M_PER_TILE);
  const cv = dEl('d-drift'), c = cv.getContext('2d'), W = cv.width, R = W / 2;
  c.clearRect(0, 0, W, W);
  c.strokeStyle = '#2a3444'; c.lineWidth = 3; c.beginPath(); c.arc(R, R, R - 4, 0, Math.PI * 2); c.stroke();
  c.fillStyle = '#8a93a3'; c.beginPath(); c.moveTo(R, 10); c.lineTo(R - 8, 26); c.lineTo(R + 8, 26); c.closePath(); c.fill();   // your nose
  if (v * M_PER_TILE >= 1) {
    const a = Math.atan2(me.vel.y, me.vel.x) - me.head - Math.PI / 2, L = R - 12;   // heading-relative, nose = up
    const ex = R + Math.cos(a) * L, ey = R + Math.sin(a) * L;
    c.strokeStyle = '#ffd27a'; c.lineWidth = 6; c.lineCap = 'round'; c.beginPath(); c.moveTo(R, R); c.lineTo(ex, ey); c.stroke();
    c.fillStyle = '#ffd27a'; c.beginPath(); c.arc(ex, ey, 7, 0, Math.PI * 2); c.fill();
  }
}
function updateCamera(dt) {
  const cam = D.cam;
  let tx = cam.x, ty = cam.y;
  if (!D.ships.length) return;
  if (cam.salvAuto && D.salv && D.them && !D.over && !D.replay) {   // Taylor Dec 4: salvage zooms to both ships; fly off (or empty the wreck) and it follows you again, come back and it's both
    const w = D.them, near = dist(D.me, w) < w.radius + D.me.radius + SALV.reach + 40 && w.parts.some(p => p.alive);
    if (!near && cam.mode === 'both') { cam.mode = 'me'; cam.salvAway = true; renderOrders(); }
    else if (near && cam.salvAway && cam.mode === 'me') { cam.mode = 'both'; cam.salvAway = false; renderOrders(); }
  }
  if (cam.mode === 'both') { const alive = D.ships.filter(s => !s.fled || D.replay); tx = alive.reduce((a, s) => a + s.pos.x, 0) / alive.length; ty = alive.reduce((a, s) => a + s.pos.y, 0) / alive.length; }
  else if (cam.mode === 'me') { tx = D.me.pos.x; ty = D.me.pos.y; }
  // a finger-pan leaves follow for a look around; 4 s after the last pan it comes back to your ship (Follow: off from the button stays off)
  if (cam.mode === 'free' && cam.panT && performance.now() - cam.panT > 4000) { cam.mode = 'me'; cam.panT = 0; renderOrders(); }
  // Taylor Dec 3 (screenshot at 827 m/s, ship at the screen edge): a plain ease-in lags by speed/4, so fast ships left the screen.
  // Carry the camera along with the target's own movement, and ease only the leftover offset (mode switches, pans).
  if (cam.mode !== 'free' && cam.prevT && cam.prevT.mode === cam.mode) { cam.x += tx - cam.prevT.x; cam.y += ty - cam.prevT.y; }
  cam.prevT = cam.mode === 'free' ? null : { x: tx, y: ty, mode: cam.mode };
  const k = Math.min(1, dt * 4); cam.x += (tx - cam.x) * k; cam.y += (ty - cam.y) * k;
}

// ---------- HUD ----------
const SYS_NAME = { gen: 'Generators', genS: 'Small generators', shield: 'Shields', shieldL: 'Large shields', drones: 'Repair drones', rbeam: 'Repair beam', pd: 'Point defence', radar: 'Radar', scanner: 'Scanner', jammer: 'Jammer',
  lgun: 'Light guns', missile: 'Missiles', hgun: 'Heavy guns', spinal: 'Railgun', bomb: 'Bombs', miner: 'Mining lasers', salv: 'Salvagers' };
function renderSystems() {   // the Systems button and its panel: one toggle per switchable block type (src/switches.js)
  const me = D.me, b = dEl('d-sys'), pn = dEl('d-syspanel'); if (!b || !pn) return;
  const groups = switchGroups(me); b.hidden = !groups.length; if (!groups.length) { pn.hidden = true; return; }
  const busy = groups.some(g => g.parts.some(p => SWITCH.spooling(p))), offN = groups.filter(g => !g.parts.every(p => SWITCH.ready(p))).length;
  b.textContent = 'Systems' + (busy ? ' …' : offN ? ' (' + offN + ' off)' : '');
  b.setAttribute('aria-expanded', pn.hidden ? 'false' : 'true');
  if (pn.hidden) return;
  const html = groups.map(g => { const st = SWITCH.state(g.parts), sp = SWITCH.spec(g.t);
    return '<button type="button" class="btn small sysb" data-t="' + g.t + '" aria-pressed="' + (g.parts.some(SWITCH.isOn) ? 'true' : 'false') + '">' + SYS_NAME[g.t] + (g.parts.length > 1 ? ' ×' + g.parts.length : '') + ': <b>' + st + '</b><small>' + sp.up + ' s up · ' + sp.down + ' s down</small></button>'; }).join('');
  if (pn.dataset.html !== html) { pn.innerHTML = '<div class="syshead"><b>Systems</b><button type="button" class="btn small" data-close>Close</button></div>' + html; pn.dataset.html = html; }   // Taylor Dec 4: the panel covers the Systems button on PC, so it needs its own Close
}
function toggleSystem(t) {
  if (!D || D.over || !D.me) return;
  const me = D.me, g = switchGroups(me).find(x => x.t === t); if (!g) return;
  const turnOn = !g.parts.some(SWITCH.isOn);
  if (!turnOn && (t === 'gen' || t === 'genS') && !(me.battery > 1 || me.parts.some(p => p.alive && p.t !== t && PD(p).gen && (p.t !== 'nuke' || me.reactorOn !== false) && (!PD(p).fuel || me.st.tanks)))) {
    log('Generators stay on: your batteries are empty and nothing else makes power, so shutting them down would leave the ship dead.', 'bad'); return; }
  SWITCH.set(g.parts, turnOn);
  const sp = SWITCH.spec(t);
  log(SYS_NAME[t] + (turnOn ? ' starting: ready in ' + sp.up + ' s.' : sp.down ? ' shutting down.' : ' off.'), turnOn ? 'good' : 'sys');
  renderHud();
}
function bar(id, frac, label) { const el = dEl(id); el.querySelector('i').style.width = clamp(frac, 0, 1) * 100 + '%'; el.querySelector('b').textContent = label; }
function renderHelm() {}
function renderHud() {
  const me = D.me, them = D.them, st = me.st;
  renderHelm();
  dEl('d-tick').textContent = 'T ' + D.T;
  bar('d-hull', st.hp / me.maxHP, Math.round(st.hp / me.maxHP * 100) + '%');
  bar('d-shield', st.shieldMax ? me.shield / st.shieldMax : 0, st.shieldMax ? Math.round(me.shield) + '/' + st.shieldMax : 'none');
  { const rb = dEl('d-reactor'), has = me.parts.some(p => p.alive && p.t === 'nuke'); rb.hidden = !has;
    if (has) { const l = me.reactor == null ? 1 : me.reactor, on = me.reactorOn !== false; rb.textContent = 'Reactor: ' + (on ? (l < 1 ? 'starting ' + Math.round(l * 100) + '%' : 'on') : (l > 0 ? 'stopping' : 'off')); rb.setAttribute('aria-pressed', on ? 'true' : 'false'); } }
  { const fb = dEl('d-fuel'), cap = Math.round(st.fuelCap || 0), show = cap > 0 && TUNING.fuel.enabled && me.parts.some(p => p.alive && PD(p).fuel); if (fb) { fb.hidden = !show; if (show) { bar('d-fuel', me.fuel / cap, Math.round(me.fuel) + '/' + cap); fb.classList.toggle('hot', me.fuel <= 0); } } }
  { const ab = dEl('d-ammo'), cap = st.ammoCap || 0; ab.hidden = !cap; if (cap) { bar('d-ammo', me.ammo / cap, Math.round(me.ammo) + '/' + cap); ab.classList.toggle('hot', me.ammo <= 0); if (me.dry && !me.dryLogged) { me.dryLogged = true; log('Out of ammo.', 'bad'); } } }
  { const hb = dEl('d-heat'); hb.hidden = !TUNING.heat.enabled; if (TUNING.heat.enabled) { const sk = sinkFill(me); bar('d-heat', (me.heat || 0) / TUNING.heat.meltdown, Math.round(me.heat || 0) + '/' + TUNING.heat.meltdown + (sk.cap && sk.stored >= 0.5 ? ' · sink ' + Math.round(sk.stored) : ''));   /* sink shown only while it holds heat, so the line fits a phone */ hb.classList.toggle('full', !!sk.cap && sk.stored >= sk.cap - 0.5); hb.classList.toggle('hot', HEAT.status(me.heat) !== 'ok'); } }
  renderSystems();
  bar('d-power', st.store ? me.battery / st.store : (me.brown ? 0 : 1), st.store ? Math.round(me.battery) + '/' + st.store : (me.brown ? 'short' : 'no store'));
  const known = them.parts.filter(p => p.known).length;
  bar('d-tshield', them.st.shieldMax ? them.shield / them.st.shieldMax : 0, them.st.shieldMax ? Math.round(them.shield) : (them.shield > 0 ? Math.round(them.shield) : 'down'));
  bar('d-intel', known / them.parts.length, known + '/' + them.parts.length + ' parts');
  dEl('d-dist').textContent = (dist(me, them) * 4 / 1000).toFixed(2) + ' km · ' + Math.round(dist(me, them)) + ' tiles';
  dEl('d-crew').textContent = Object.entries(me.crew || {}).map(([r, c]) => (crewSkill(me, r) ? '' : '✕ ') + c.name.split(' ')[1] + ' (' + r + ' ' + c.skill.toFixed(0) + ')').join(' · ') || 'No crew';
  dEl('d-starved').hidden = !me.starved;
  const fb = dEl('d-fire'), sp = me.parts.filter(p => p.alive && p.t === 'spinal');
  fb.hidden = !sp.length || me.orders.helm === 'auto';
  if (sp.length) { const cd = Math.max(0, Math.min(...sp.map(p => p.cd || 0))); const wp = shipWarping(D.me); fb.textContent = fb.dataset.flash || (wp ? 'Rail off · warping' : cd > 0 ? 'Rail ' + cd : 'Rail'); fb.classList.toggle('ready', !cd && !fb.dataset.flash && !wp); fb.classList.toggle('off', wp); }
  const bb = dEl('d-bombst'), bs = me.parts.filter(p => p.alive && p.t === 'bomb');
  bb.hidden = !bs.length || me.orders.helm === 'auto';
  if (bs.length) { const cd = Math.max(0, Math.min(...bs.map(p => p.cd || 0))); const wpB = shipWarping(D.me); bb.classList.toggle('off', wpB); bb.textContent = wpB ? 'Bomb off · warping' : cd > 0 ? 'Bomb reloading ' + cd : (matchMedia('(pointer: coarse)').matches ? 'Bomb ready: tap a spot' : 'Bomb ready: click a spot'); bb.classList.toggle('ready', !cd && !wpB); }
  const lb = dEl('d-lockbtn'); lb.setAttribute('aria-pressed', !!me.locking); lb.hidden = me.orders.helm === 'auto';
  lb.textContent = me.lock >= 1 ? 'Locked' : me.locking ? 'Lock ' + Math.round((me.lock || 0) * 100) + '%' : 'Lock';
  bar('d-lock', me.lock || 0, me.lock >= 1 ? 'locked' : me.locking ? Math.round((me.lock || 0) * 100) + '%' : 'none');
  const kinds = [['lgun', 'Light'], ['hgun', 'Heavy'], ['missile', 'Missile'], ['hmsl', 'Heat']].filter(([t]) => me.parts.some(p => p.alive && p.t === t));
  dEl('d-tgt').textContent = !kinds.length ? 'No auto weapons' : kinds.map(([t, n]) => n + ' ' + (dist(me, them) > WEAPON[t].range ? 'out' : me.lock >= 1 ? Math.round(hitChance(me, them, t) * 100) + '%' : '–')).join(' · ');
  dEl('d-boost').setAttribute('aria-pressed', !!me.boost);
  dEl('d-eject').hidden = !podOf(me) || !!D.over || !!D.replay;
  { const jb = dEl('d-podjump'); if (jb) { jb.hidden = !(me.isPod || podOf(me)) || !!D.over || !!D.replay || !!D.race; const need = me.isPod ? TUNING.pod.jumpCost : TUNING.pod.shipWarpCost; jb.textContent = D.podJump ? 'Warp ' + Math.max(0, Math.ceil(D.podJump.at - D.T)) + ' s' : 'Warp · ' + need;   /* short: it sits beside the ship card on phones */ jb.classList.toggle('short', !D.podJump && me.battery < need); jb.setAttribute('aria-pressed', !!D.podJump); } }
  if (!D.ejectArm || !podOf(me) || D.over || D.replay) armEject(false);
  dEl('d-flypad').hidden = !!D.over || (me.isPod && me.orders.helm !== 'pilot'); dEl('d-flypad').classList.toggle('apilot', me.orders.helm !== 'pilot');   // Taylor Dec 4: on autopilot the fire buttons and LOCK (which live in the pad) stay; the stick and Boost hide
  dEl('d-starved').textContent = me.starved ? me.starved + ' gun' + (me.starved > 1 ? 's' : '') + ' held: not enough power' : '';
}
function renderLog() {
  const items = D.log.slice(-5);
  dEl('d-log').innerHTML = items.map(l => '<li class="' + l.who + '"><span>T' + l.t + '</span> ' + l.text + '</li>').join('');
}
function renderOrders() {
  const o = D.me.orders;
  document.querySelectorAll('#d-orders [data-o]').forEach(b => b.setAttribute('aria-pressed', String(o[b.dataset.o]) === b.dataset.v));
  { const on = o.helm !== 'pilot', pod = D.me.isPod; dEl('d-helm').textContent = pod ? (on ? 'Autopilot home: ON' : 'Autopilot home') : on ? 'Autopilot: ON' : 'Autopilot: off'; dEl('d-helm').setAttribute('aria-pressed', on); dEl('d-helm-mode').hidden = !on || pod; dEl('d-helm-mode').textContent = HELM_SHORT[o.helm] || 'AI'; }   // Taylor Dec 3: no fight modes in the pod, just home
  for (const g of [1, 2, 3]) {
    const n = D.me.parts.filter(p => p.alive && p.g === g && WEAPON[p.t]).length, b = dEl('d-g' + g);
    b.hidden = !D.me.parts.some(p => p.g === g && WEAPON[p.t]);
    const gs = D.me.parts.filter(p => p.alive && p.g === g && WEAPON_ORDER.includes(p.t)), cd = gs.length ? Math.min(...gs.map(p => p.cd || 0)) : 0;
    const lost = !n && !b.hidden; b.classList.toggle('lost', lost);   // Taylor Dec 3: G1 went to ×0 and he didn't notice
    const warp = shipWarping(D.me) && n > 0; b.classList.toggle('off', warp);   // Dec 4: weapons are off while the warp charges; the button looked ready
    b.textContent = b.dataset.flash || (lost ? 'G' + g + ' guns lost' : warp ? 'G' + g + ' off · warping' : 'Fire G' + g + ' ×' + n + (cd > 0 ? ' ' + cd : ''));
    b.classList.toggle('ready', !cd && n > 0 && !warp); b.classList.toggle('auto', !!D.auto[g] && o.helm !== 'auto'); b.setAttribute('aria-pressed', 'false');
    const ab = dEl('d-ga' + g); if (ab) { ab.hidden = b.hidden || o.helm === 'auto'; ab.setAttribute('aria-pressed', String(!!D.auto[g])); ab.textContent = D.auto[g] ? 'Auto ✓' : 'Auto'; }
    const pr = b.parentNode; if (pr && pr.classList.contains('gpair')) pr.hidden = b.hidden;
  }
  dEl('d-xray').setAttribute('aria-pressed', D.xray);
  dEl('d-follow').textContent = { both: 'Follow: both', me: 'Follow: you', free: 'Follow: off' }[D.cam.mode];
}
// each group button fills left to right as its guns reload
function groupFill() {
  if (!D || !D.me) return;
  for (const g of [1, 2, 3]) {
    const b = dEl('d-g' + g); if (!b || b.hidden) continue;
    const gs = D.me.parts.filter(p => p.alive && p.g === g && WEAPON_ORDER.includes(p.t));
    const f = gs.length ? gs.reduce((a, p) => a + 1 - Math.min(1, (p.cd || 0) / WEAPON[p.t].every), 0) / gs.length : 0;
    b.style.setProperty('--fill', Math.round(f * 100) + '%');
  }
}
function setSpeed(s) { D.speed = s; document.querySelectorAll('#d-speed button').forEach(b => b.setAttribute('aria-pressed', Number(b.dataset.s) === s)); }

function showResult() {
  if (!D || !D.over || D.replay) return;
  const me = D.me, them = D.them, o = D.over;
  const title = { won: 'Victory', lost: 'Destroyed', fled: 'Escaped', draw: 'Draw' }[o.kind];
  const known = them.parts.filter(p => p.known).length;
  let killer = '';
  if (me.killer) killer = 'Killed at T' + me.killer.T + ' by their ' + (me.killer.wt ? WEAPON[me.killer.wt].n : 'reactor blast') + ', which reached your bridge through the hull.';
  dEl('d-res-title').textContent = D.pvp ? ({ won: 'You win the duel', lost: 'You lost the duel' }[o.kind] || 'Duel over') : D.net ? ({ won: 'Done', lost: 'Destroyed', fled: 'Left', draw: 'Done' }[o.kind]) : title;
  dEl('d-res-again').textContent = D.net ? 'Fly again' : 'Rematch';
  dEl('d-res-again').hidden = !!D.pvp;   // a rematch is a new challenge from the Online panel
  dEl('d-res-yard').textContent = D.net || D.pvp ? 'Back to Online' : 'Edit ship';
  dEl('d-res-replay').hidden = !!D.tutBanked;   // the tutorial's banked screen has one way on: to the shipyard
  if (D.tutBanked) { dEl('d-res-again').hidden = true; dEl('d-res-yard').textContent = 'Go to the shipyard'; }
  dEl('d-res-yard').classList.toggle('go', !!D.tutBanked);
  dEl('d-res-title').className = o.kind;
  dEl('d-res-why').textContent = o.why;
  dEl('d-res-stats').innerHTML = [
    ['Fight lasted', o.T + ' ticks'],
    ['You lost', me.lostTiles + ' of ' + me.tiles0 + ' tiles'],
    ['They lost', them.lostTiles + ' of ' + them.tiles0 + ' tiles'],
    ['Damage dealt', 'you ' + Math.round(me.dealt) + ' · them ' + Math.round(them.dealt)],
    ...(D.xp && (D.xp.gunner || D.xp.engineer) ? [['Crew XP earned', (D.xp.gunner ? 'gunner +' + D.xp.gunner + ' (level ' + RPG.level(rpgState(), 'gunner') + ')' : '') + (D.xp.pilot ? ' · pilot +' + D.xp.pilot + ' (level ' + RPG.level(rpgState(), 'pilot') + ')' : '')]] : []),
    ['Intel on them', known + ' of ' + them.parts.length + ' parts'],
    ...(D.salv ? [['Salvage banked', D.salv.banked ? salvList(D.salv.banked) : 'nothing']] : []),
    ...(D.career ? [['Parts lost from your store', D.lostParts && D.lostParts.length ? salvList(D.lostParts) : 'none']] : []),
    ...(D.crewNews || [])
  ].map(r => '<tr><td>' + r[0] + '</td><td>' + r[1] + '</td></tr>').join('');
  dEl('d-res-killer').textContent = killer;
  dEl('d-res-killer').hidden = !killer;
  dEl('d-result').hidden = false;
}

// ---------- replay ----------
function startReplay() {
  dEl('d-result').hidden = true; dEl('d-controls').hidden = true; dEl('d-replay').hidden = false;
  D.replay = { rt: 0, playing: true, last: -1 }; D.msl = [];
  D.shots = []; D.parts = [];
  D.xray = true; renderOrders();
  const sl = dEl('d-rslider'); sl.max = D.frames.length - 1; sl.value = 0;
  drawLossChart();
}
function stepReplay(dt) {
  const R = D.replay, N = D.frames.length - 1;
  if (R.playing) { R.rt += dt * 2; D.clock += dt * 2; if (R.rt >= N) { R.rt = N; R.playing = false; dEl('d-rplay').textContent = 'Play'; } }
  const k = Math.floor(R.rt), frac = R.rt - k;
  applyFrame(D.frames[k], D.frames[Math.min(N, k + 1)], frac);
  if (k !== R.last) {
    if (R.playing && k > R.last) {
      for (let j = R.last + 1; j <= k; j++) D.frames[j].shots.forEach(s => D.shots.push({ ...s, t0: D.clock, landed: false }));
    }
    R.last = k;
    dEl('d-rslider').value = k;
    dEl('d-rtick').textContent = 'T ' + D.frames[k].T + ' / ' + D.frames[N].T;
    const lines = []; for (let j = Math.max(0, k - 3); j <= k; j++) D.frames[j].log.forEach(t => lines.push('<li><span>T' + D.frames[j].T + '</span> ' + t + '</li>'));
    dEl('d-log').innerHTML = lines.slice(-5).join('');
  }
}
function drawLossChart() {
  const cv = dEl('d-rchart'), dpr = window.devicePixelRatio || 1, w = cv.clientWidth, h = cv.clientHeight;
  cv.width = w * dpr; cv.height = h * dpr; const c = cv.getContext('2d'); c.setTransform(dpr, 0, 0, dpr, 0, 0);
  const N = D.frames.length, bw = w / Math.max(1, N), mid = h / 2;
  let mx = 1; for (let t = 0; t < N; t++) mx = Math.max(mx, D.lost[0][t] || 0, D.lost[1][t] || 0);
  c.fillStyle = '#1f2630'; c.fillRect(0, mid, w, 1);
  for (let t = 0; t < N; t++) {
    const a = D.lost[1][t] || 0, b = D.lost[0][t] || 0;
    if (a) { c.fillStyle = '#e8923a'; c.fillRect(t * bw, mid - a / mx * (mid - 2), Math.max(1, bw - 1), a / mx * (mid - 2)); }
    if (b) { c.fillStyle = '#ff5a4a'; c.fillRect(t * bw, mid + 1, Math.max(1, bw - 1), b / mx * (mid - 2)); }
  }
}

// ---------- input ----------
function initDuelInput() {
  const cv = space(), ptrs = new Map();
  let drag = null, pinch = null, floatStick = null;   // floatStick: set up by the stick block below
  const FLOAT_ZONE = 0.4;   // Taylor: a thumb anywhere on the left of the screen is the stick, centred where it lands
  cv.addEventListener('contextmenu', e => { e.preventDefault(); });
  cv.addEventListener('mousemove', e => { if (!D) return; D.mouse = { x: e.clientX, y: e.clientY }; if (D.aim && D.aim.key) { D.aim.moved += Math.abs(e.clientX - D.aim.x) + Math.abs(e.clientY - D.aim.y); D.aim.x = e.clientX; D.aim.y = e.clientY; } });
  cv.addEventListener('mouseleave', () => { if (D) D.mouse = null; });
  cv.addEventListener('pointerdown', e => {
    if (D && D.ejectArm && !D.over && !D.replay && podOf(D.me) && !ptrs.size) {
      try { cv.setPointerCapture(e.pointerId); } catch (_) {}
      D.aim = { g: 'eject', id: e.pointerId, x: e.clientX, y: e.clientY, onSpace: true }; dEl('d-ejectbar').classList.add('aiming'); return;
    }
    if (floatStick && e.pointerType === 'touch' && D && D.input && !D.replay && !floatStick.busy()) {
      const r = cv.getBoundingClientRect();
      if (e.clientX < r.left + r.width * FLOAT_ZONE) { try { cv.setPointerCapture(e.pointerId); } catch (_) {} floatStick.start(e); return; }
    }
    try { cv.setPointerCapture(e.pointerId); } catch (_) {} ptrs.set(e.pointerId, { x: e.clientX, y: e.clientY }); if (ptrs.size === 1) drag = { x: e.clientX, y: e.clientY, cx: D.cam.x, cy: D.cam.y, moved: false }; else { drag = null; const [a, b] = [...ptrs.values()]; pinch = { d: Math.hypot(a.x - b.x, a.y - b.y), ppt: D.cam.ppt }; } });
  cv.addEventListener('pointermove', e => {
    if (floatStick && floatStick.owns(e)) { floatStick.move(e); return; }
    if (D && D.aim && D.aim.onSpace && D.aim.id === e.pointerId) { D.aim.x = e.clientX; D.aim.y = e.clientY; return; }
    if (!ptrs.has(e.pointerId)) return; ptrs.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (pinch && ptrs.size >= 2) { const [a, b] = [...ptrs.values()]; D.cam.ppt = clamp(pinch.ppt * Math.hypot(a.x - b.x, a.y - b.y) / pinch.d, 0.03, 48); return; }
    if (drag) { const dx = e.clientX - drag.x, dy = e.clientY - drag.y; if (Math.hypot(dx, dy) > 6) { drag.moved = true; if (D.cam.mode !== 'free') { D.cam.mode = 'free'; renderOrders(); } } if (drag.moved) { D.cam.x = drag.cx - dx / D.cam.ppt; D.cam.y = drag.cy - dy / D.cam.ppt; D.cam.panT = performance.now(); } }
  });
  const up = e => {
    if (floatStick && floatStick.owns(e)) { floatStick.end(); return; }
    if (D && D.aim && D.aim.onSpace && D.aim.id === e.pointerId) {
      const a = D.aim; D.aim = null; armEject(false);
      if (e.type === 'pointerup' && podOf(D.me) && D.me === D.ships[0] && !D.over) { const w = screenToWorld(a.x, a.y); ejectPod(D.me, 'You pulled the handle.', Math.atan2(w.y - D.me.pos.y, w.x - D.me.pos.x)); renderHud(); }
      return;
    }
    if (e.type === 'pointerup' && drag && !drag.moved && !pinch && ptrs.size === 1) { if (e.button === 2) { if (D.me.orders.helm !== 'auto') { const o = shipNear(e.clientX, e.clientY); if (o && o !== D.them) { pickTarget(o); toggleLock(true); } else toggleLock(); } } else handleTap(e.clientX, e.clientY); }
    ptrs.delete(e.pointerId); if (ptrs.size < 2) pinch = null; if (!ptrs.size) drag = null;
  };
  cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up);
  cv.addEventListener('wheel', e => { e.preventDefault(); D.cam.ppt = clamp(D.cam.ppt * (e.deltaY < 0 ? 1.15 : 1 / 1.15), 0.03, 48); }, { passive: false });

  fastTap(dEl('d-zin'), () => { D.cam.ppt = clamp(D.cam.ppt * 1.5, 0.03, 48); });
  fastTap(dEl('d-zout'), () => { D.cam.ppt = clamp(D.cam.ppt / 1.5, 0.03, 48); });
  fastTap(dEl('d-follow'), () => { D.cam.salvAuto = false; D.cam.mode = { both: 'me', me: 'free', free: 'both' }[D.cam.mode]; D.cam.panT = 0; renderOrders(); });
  fastTap(dEl('d-xray'), () => { D.xray = !D.xray; renderOrders(); });
  fastTap(dEl('d-helm'), () => { const o = D.me.orders;
    if (D.me.isPod) { o.helm = o.helm === 'pilot' ? 'home' : 'pilot'; log(o.helm === 'pilot' ? 'You fly the pod.' : D.home ? 'Autopilot home: flying you to ' + (D.net && D.net.station ? D.net.name : 'Taylor’s Rest') + '.' : 'Autopilot home: no station here, so it keeps you clear of their guns until the tug comes.', 'sys'); renderOrders(); renderHud(); return; }
    o.helm = o.helm === 'pilot' ? (D.lastAuto || 'follow') : 'pilot'; if (o.helm !== 'pilot') D.lastAuto = o.helm; log(o.helm === 'pilot' ? 'You have the helm.' : 'Autopilot on: ' + HELM_SHORT[o.helm] + '. It flies; you still lock and fire.', 'sys'); renderOrders(); renderHud(); });   // one tap on, one tap off
  fastTap(dEl('d-helm-mode'), () => { const o = D.me.orders, k = Object.keys(HELM_SHORT); if (o.helm === 'pilot') return; o.helm = k[(k.indexOf(o.helm) + 1) % k.length]; D.lastAuto = o.helm; log('Autopilot: ' + HELM_SHORT[o.helm] + '.', 'sys'); renderOrders(); renderHud(); });
  [1, 2, 3].forEach(g => {   // each group button gets an Auto switch beside it
    const b = dEl('d-g' + g), w = document.createElement('div'), a = document.createElement('button');
    w.className = 'gpair'; a.className = 'btn gauto'; a.id = 'd-ga' + g; a.type = 'button'; a.textContent = 'Auto'; a.setAttribute('aria-pressed', 'false');
    a.title = 'Auto: with a lock, this group fires at the locked ship every time it reloads. You can still fire or aim it by hand.';
    b.parentNode.insertBefore(w, b); w.appendChild(b); w.appendChild(a);
    fastTap(a, () => toggleGroupAuto(g));
  });
  [1, 2, 3].forEach(g => dEl('d-grprow').appendChild(dEl('d-g' + g).parentNode));   // groups sit right above LOCK (phones: by the thumb; Taylor Dec 4: on PC too, LOCK was far from them)
  // Group buttons: tap = auto-fire on/off; hold and drag = a circle you steer, it fires there when you let go.
  [1, 2, 3].forEach(g => {
    const b = dEl('d-g' + g);
    b.addEventListener('pointerdown', e => {
      if (!D || D.over || D.replay || D.me.orders.helm === 'auto') return;
      e.preventDefault(); try { b.setPointerCapture(e.pointerId); } catch (_) {}
      const start = worldToScreen(D.them.pos), r = space().getBoundingClientRect();
      D.aim = { g, id: e.pointerId, t0: performance.now(), px: e.clientX, py: e.clientY, moved: 0,
        x: clamp(start.x, r.left + 20, r.right - 20), y: clamp(start.y, r.top + 20, r.bottom - 20) };
    });
    b.addEventListener('pointermove', e => {
      const a = D && D.aim; if (!a || a.id !== e.pointerId) return;
      const dx = e.clientX - a.px, dy = e.clientY - a.py, r = space().getBoundingClientRect();
      a.px = e.clientX; a.py = e.clientY; a.moved += Math.abs(dx) + Math.abs(dy);
      if (e.pointerType === 'mouse') { a.x = clamp(e.clientX, r.left, r.right); a.y = clamp(e.clientY, r.top, r.bottom); }   // PC: the circle is the mouse
      else { a.x = clamp(a.x + dx * AIM_GAIN, r.left, r.right); a.y = clamp(a.y + dy * AIM_GAIN, r.top, r.bottom); }
    });
    const end = (e, cancel) => {
      const a = D && D.aim; if (!a || a.id !== e.pointerId) return;
      D.aim = null;
      if (cancel) return;
      const tap = a.moved < 24 && performance.now() - a.t0 < 400;   // generous: worn or cracked screens jitter (Taylor Dec 3)
      if (tap) tapGroup(g); else releaseAim(a);
    };
    b.addEventListener('pointerup', e => end(e, false));
    b.addEventListener('pointercancel', e => end(e, true));
    b.addEventListener('click', e => { if (e.detail === 0) tapGroup(g); });   // keyboard / screen reader activation
    b.addEventListener('contextmenu', e => { e.preventDefault(); });
  });
  dEl('d-fire').addEventListener('pointerdown', e => { e.preventDefault(); pilotFire(); });
  fastTap(dEl('d-lockbtn'), () => toggleLock());
  dEl('d-full').addEventListener('click', () => { if (document.fullscreenElement) document.exitFullscreen().catch(() => {}); else goLandscape(); });
  { // Eject: tap launches away from the enemy; hold and drag to pick the direction, release to go
    const b = dEl('d-eject');
    b.addEventListener('pointerdown', e => {
      if (!D || D.over || D.replay || !podOf(D.me)) return;
      e.preventDefault(); try { b.setPointerCapture(e.pointerId); } catch (_) {}
      // like a stick: the way you drag from the button's centre is the way the pod goes
      const br = b.getBoundingClientRect(), p = worldToScreen(D.me.pos), tg = D.them, a = Math.atan2(D.me.pos.y - tg.pos.y, D.me.pos.x - tg.pos.x);
      D.aim = { g: 'eject', id: e.pointerId, t0: performance.now(), cx: br.left + br.width / 2, cy: br.top + br.height / 2, moved: 0, ang: a, x: p.x + Math.cos(a) * 110, y: p.y + Math.sin(a) * 110 };
      b.classList.add('aiming');
    });
    b.addEventListener('pointermove', e => {
      const a = D && D.aim; if (!a || a.g !== 'eject' || a.id !== e.pointerId) return;
      const dx = e.clientX - a.cx, dy = e.clientY - a.cy; a.moved = Math.max(a.moved, Math.hypot(dx, dy));
      if (Math.hypot(dx, dy) < 14) return;
      const p = worldToScreen(D.me.pos); a.ang = Math.atan2(dy, dx); a.x = p.x + Math.cos(a.ang) * 110; a.y = p.y + Math.sin(a.ang) * 110;
    });
    b.addEventListener('pointerup', e => {
      const a = D && D.aim; if (!a || a.g !== 'eject' || a.id !== e.pointerId) return;
      D.aim = null; b.classList.remove('aiming'); if (!podOf(D.me) || D.me !== D.ships[0]) return;
      const tap = a.moved < 14 && performance.now() - a.t0 < 300;
      if (tap) { armEject(!D.ejectArm); return; }   // a tap arms it: then touch anywhere on screen to aim
      if (a.moved < 14) return;                     // held without dragging: nothing picked, nothing happens
      armEject(false); ejectPod(D.me, 'You pulled the handle.', a.ang); renderHud();
    });
    b.addEventListener('pointercancel', () => { b.classList.remove('aiming'); if (D && D.aim && D.aim.g === 'eject') D.aim = null; });
    b.addEventListener('click', e => { if (e.detail === 0 && D && !D.replay && podOf(D.me)) { armEject(false); ejectPod(D.me, 'You pulled the handle.'); renderHud(); } });
    dEl('d-eject-away').addEventListener('click', () => { if (!D || D.over || D.replay || !podOf(D.me)) return armEject(false); armEject(false); ejectPod(D.me, 'You pulled the handle.'); renderHud(); });
    dEl('d-eject-cancel').addEventListener('click', () => armEject(false));
  }
  fastTap(dEl('d-sys'), () => { const pn = dEl('d-syspanel'); pn.hidden = !pn.hidden; if (D && D.me) renderHud(); });
  dEl('d-syspanel').addEventListener('click', e => { if (e.target.closest('[data-close]')) { dEl('d-syspanel').hidden = true; if (D && D.me) renderHud(); return; } const b = e.target.closest('[data-t]'); if (b) toggleSystem(b.dataset.t); });
  document.addEventListener('keydown', e => { if (e.key === 'Escape' && !dEl('d-syspanel').hidden) { dEl('d-syspanel').hidden = true; if (D && D.me) renderHud(); } });
  fastTap(dEl('d-reactor'), () => { if (!D || D.over || !D.me) return; if (D.me.reactorOn !== false && !(D.me.battery > 1 || D.me.parts.some(p => p.alive && p.t !== 'nuke' && PD(p).gen && (!PD(p).fuel || D.me.st.tanks)))) { log('Reactor stays on: your batteries are empty and nothing else makes power, so shutting down would leave the ship dead.', 'bad'); return; } D.me.reactorOn = D.me.reactorOn === false; log(D.me.reactorOn ? 'Reactor starting. Full output in ' + TUNING.heat.nuclearSpoolSeconds + ' s.' : 'Reactor shutting down. You run on batteries.', D.me.reactorOn ? 'good' : 'bad'); renderHud(); });
  addEventListener('keydown', e => { if (e.code === 'KeyX' && D && !D.over && !D.replay && !dEl('duel').hidden && podOf(D.me)) { ejectPod(D.me, 'You pulled the handle.'); renderHud(); } });
  const bst = dEl('d-boost');
  bst.addEventListener('pointerdown', e => { e.preventDefault(); D.input.boost = true; renderHud(); });
  ['pointerup', 'pointercancel', 'pointerleave'].forEach(ev => bst.addEventListener(ev, () => { D.input.boost = false; renderHud(); }));
  const KEYS = { KeyW: 'up', ArrowUp: 'up', KeyS: 'down', ArrowDown: 'down', KeyA: 'left', ArrowLeft: 'left', KeyD: 'right', ArrowRight: 'right', KeyQ: 'sl', KeyE: 'sr' };
  const held = new Set();
  const applyKeys = () => { D.input.turn = (held.has('right') ? 1 : 0) - (held.has('left') ? 1 : 0); D.input.thrust = (held.has('up') ? 1 : 0) - (held.has('down') ? 1 : 0); D.input.strafe = (held.has('sr') ? 1 : 0) - (held.has('sl') ? 1 : 0); };
  // left thumb: the movement stick
  {
    const stk = dEl('d-stick'), knob = dEl('d-knob'), modeB = dEl('d-stickmode'), asB = dEl('d-assist');
    const showMode = () => { modeB.textContent = 'Stick: ' + (STICK_MODE === 'car' ? 'car' : 'screen'); stk.classList.toggle('car', STICK_MODE === 'car'); asB.textContent = 'Grip: ' + (ASSIST ? 'on' : 'off'); asB.setAttribute('aria-pressed', ASSIST); };
    showMode();
    fastTap(modeB, () => { STICK_MODE = STICK_MODE === 'car' ? 'screen' : 'car'; try { localStorage.setItem('drift.stick', STICK_MODE); } catch (_) {} showMode();
      log(STICK_MODE === 'car' ? 'Car stick: left and right turn, up is throttle, down brakes then reverses.' : 'Screen stick: push the way you want to go. Push against your motion to brake.', 'sys'); });
    fastTap(asB, () => { ASSIST = !ASSIST; try { localStorage.setItem('drift.assist', ASSIST ? 'on' : 'off'); } catch (_) {} showMode();
      log(ASSIST ? 'Grip on: thrusters kill sideways slide.' : 'Grip off: you drift. Q E or the stick slide you sideways.', 'sys'); });
    let sid = null;
    const set = e => {
      const r = stk.getBoundingClientRect(), R = r.width / 2, dx = e.clientX - r.left - R, dy = e.clientY - r.top - R, L = Math.hypot(dx, dy), k = L > R ? R / L : 1;
      knob.style.transform = 'translate(' + dx * k + 'px,' + dy * k + 'px)';
      const x = dx * k / R, y = dy * k / R, m = Math.min(1, L / R), dead = 0.18;
      if (STICK_MODE === 'car') {
        D.input.dir = null;
        D.input.turn = Math.abs(x) < dead ? 0 : (x - Math.sign(x) * dead) / (1 - dead);
        D.input.thrust = Math.abs(y) < dead ? 0 : -(y - Math.sign(y) * dead) / (1 - dead);
      } else {
        D.input.turn = 0; D.input.thrust = 0;
        D.input.dir = m < dead ? null : { a: Math.atan2(dy, dx), m: (m - dead) / (1 - dead) };   // the camera never rotates, so screen = world
      }
    };
    const off = () => { sid = null; knob.style.transform = ''; stk.style.transform = ''; stk.classList.remove('floating'); D.input.dir = null; D.input.turn = 0; D.input.thrust = 0; applyKeys(); };
    // floating: the stick jumps so its centre is under the thumb, then works exactly like the fixed one
    floatStick = {
      busy: () => sid !== null,
      owns: e => sid !== null && e.pointerId === sid,
      start: e => { stk.style.transform = ''; const r = stk.getBoundingClientRect(); stk.style.transform = 'translate(' + (e.clientX - r.left - r.width / 2) + 'px,' + (e.clientY - r.top - r.height / 2) + 'px)'; stk.classList.add('floating'); sid = e.pointerId; set(e); },
      move: e => set(e),
      end: () => off()
    };
    stk.addEventListener('pointerdown', e => { if (!D || !D.input) return; e.preventDefault(); sid = e.pointerId; try { stk.setPointerCapture(e.pointerId); } catch (_) {} set(e); });
    stk.addEventListener('pointermove', e => { if (e.pointerId === sid) set(e); });
    ['pointerup', 'pointercancel', 'lostpointercapture'].forEach(ev => stk.addEventListener(ev, e => { if (e.pointerId === sid) off(); }));
    stk.addEventListener('contextmenu', e => e.preventDefault());
  }
  fastTap(dEl('d-flysetb'), () => { const p = dEl('d-flyset'), b = dEl('d-flysetb'); p.hidden = !p.hidden; b.setAttribute('aria-expanded', !p.hidden); b.setAttribute('aria-pressed', !p.hidden); });
  const ab = dEl('d-ab');
  const setAB = v => { autoBrake = v / 100; ab.value = v; dEl('d-abv').textContent = v ? v + '%' : 'Off'; try { localStorage.setItem(AB_KEY, v); } catch (_) {} };
  ab.addEventListener('input', () => setAB(+ab.value));
  let abSaved = TUNING.flight.autoBrakeDefault; try { const v = localStorage.getItem(AB_KEY); if (v != null) abSaved = +v || 0; } catch (_) {}
  setAB(abSaved);
  { const gr = dEl('d-grip');   // grip strength slider (10%..Full)
    const setGrip = v => { GRIP = Math.max(0.1, Math.min(1, v / 100)); gr.value = Math.round(GRIP * 100); dEl('d-gripv').textContent = GRIP >= 1 ? 'Full' : Math.round(GRIP * 100) + '%'; try { localStorage.setItem(GRIP_KEY, Math.round(GRIP * 100)); } catch (_) {} };
    gr.addEventListener('input', () => setGrip(+gr.value));
    let gs = Math.round(TUNING.flight.gripDefault * 100); try { const v = localStorage.getItem(GRIP_KEY); if (v != null) gs = +v || gs; } catch (_) {}
    setGrip(gs); }
  const lm = dEl('d-lim');
  // Taylor: snap to 10, 25, 50, 100, 150 m/s or Max (no limit)
  const LIM_STEPS = [10, 25, 50, 100, 150, 0];
  const setLim = v => { speedLimit = v; lm.value = LIM_STEPS.indexOf(v); dEl('d-limv').textContent = v ? v + ' m/s' : 'Max'; try { localStorage.setItem(LIM_KEY, v); } catch (_) {} };
  lm.addEventListener('input', () => setLim(LIM_STEPS[+lm.value]));
  let limSaved = 0; try { limSaved = +(localStorage.getItem(LIM_KEY) || 0) || 0; } catch (_) {}
  setLim(LIM_STEPS.includes(limSaved) ? limSaved : 0);
  document.addEventListener('keydown', e => {
    if (dEl('duel').hidden || !D || !D.input) return;
    if (KEYS[e.code]) { held.add(KEYS[e.code]); applyKeys(); e.preventDefault(); }
    else if (e.code === 'Space') { e.preventDefault(); if (!e.repeat) pilotFire(); }
    else if ((e.code === 'KeyT' || e.code === 'Tab') && !e.repeat) { e.preventDefault(); if (D.me.orders.helm !== 'auto') toggleLock(); }
    else if (['Digit1', 'Digit2', 'Digit3'].includes(e.code) && !e.repeat) {
      const g = +e.code.slice(5);
      if (D.me.orders.helm === 'auto' || D.me.lock >= 1 || !D.mouse) tapGroup(g);
      else if (onlyMissiles(g)) { tapGroup(g, D.mouse); D.aim = { g, key: e.code, t0: performance.now(), moved: 99, x: D.mouse.x, y: D.mouse.y, fired: true }; }   // missiles go now and follow the mouse while held
      else D.aim = { g, key: e.code, t0: performance.now(), moved: 0, x: D.mouse.x, y: D.mouse.y, mx: D.mouse.x, my: D.mouse.y };
    }
    else if (e.code === 'KeyB' && !e.repeat && D.mouse) playerBomb(screenToWorld(D.mouse.x, D.mouse.y));
    else if (e.key === 'Shift') { D.input.boost = true; }
  });
  document.addEventListener('keyup', e => {
    if (!D || !D.input) return;
    if (KEYS[e.code]) { held.delete(KEYS[e.code]); applyKeys(); }
    else if (e.key === 'Shift') D.input.boost = false;
    else if (D.aim && D.aim.key === e.code) { const a = D.aim; D.aim = null; if (a.fired) { releaseHeld(a.g); return; } releaseAim(a); }   // release fires at the mouse (a quick tap too)
  });
  fastTap(dEl('d-retreat'), () => { D.me.retreat = !D.me.retreat; dEl('d-retreat').setAttribute('aria-pressed', D.me.retreat); log(D.me.retreat ? 'Breaking off. Get 3.6 km clear to escape.' : 'Retreat cancelled.', 'sys'); });
  fastTap(dEl('d-open-orders'), () => { dEl('d-orders').hidden = !dEl('d-orders').hidden; });
  dEl('d-close-orders').addEventListener('click', () => { dEl('d-orders').hidden = true; });
  dEl('d-orders').addEventListener('click', e => { const b = e.target.closest('[data-o]'); if (!b) return; const v = b.dataset.v; D.me.orders[b.dataset.o] = b.dataset.o === 'flee' ? Number(v) : v; if (b.dataset.o === 'apGuns') { try { localStorage.setItem(APGUNS_KEY, v); } catch (_) {} log(v === 'crew' ? 'Autopilot guns: while the autopilot flies, your crew locks on and fires every group.' : 'Autopilot guns: the autopilot only flies. You lock and fire.', 'sys'); } renderOrders(); });
  dEl('d-speed').addEventListener('click', e => { const b = e.target.closest('[data-s]'); if (b) setSpeed(Number(b.dataset.s)); });
  dEl('d-back').addEventListener('click', () => { if (D && D.pvp && !D.over && !D.replay) pvpLose('left the duel', 'You left the duel. ' + D.them.name + ' wins.');
    if (D && D.net && !D.over && !D.replay) { if (D.salv) leaveSalvage(); else endDuel('fled', 'You left ' + D.net.name + '.'); }   // online: leaving the view ends the flight (hold kept aboard)
    dEl('duel').hidden = true; if (typeof renderTray === 'function') { renderTray(); render(); }   // store counts may have changed
    if (D && D.pvp && typeof NET !== 'undefined') NET.open(); });
  dEl('d-leave').addEventListener('click', leaveSalvage);
  // Taylor Dec 3: the pod's emergency jump home. Costs TUNING.pod.jumpCost battery at the end; thrusters are off while it charges; a hit breaks it.
  fastTap(dEl('d-podjump'), () => { const me = D && D.me; if (!me || D.over || D.replay) return;
    if (!me.isPod) {   // the whole ship warps on the pod's drive
      if (!podOf(me)) return;
      if (D.podJump) { D.podJump = null; log('Warp stopped. Weapons back on.', 'sys'); renderHud(); return; }
      const need = TUNING.pod.shipWarpCost; if (me.battery < need) { log('Not enough charge to warp: it needs ' + need + ', you have ' + Math.floor(me.battery) + '.', 'bad'); return; }
      D.podJump = { ship: true, at: D.T + TUNING.pod.shipWarpCharge, hp: podHP(me) }; log('Warp charging: ' + TUNING.pod.shipWarpCharge + ' s on the pod’s drive. Speed is capped at ' + TUNING.pod.chargeSpeedCap + ' m/s and the weapons are off; each hit sets it back ' + TUNING.pod.hitSetback + ' s. Tap Warp again to stop.', 'sys'); renderHud(); return;
    }
    if (D.podJump) { D.podJump = null; log('Jump stopped. Thrusters back on.', 'sys'); renderHud(); return; }
    const need = TUNING.pod.jumpCost; if (me.battery < need) { log('Not enough charge to jump home: it needs ' + need + ', the pod has ' + Math.floor(me.battery) + '.' + (D.rescue ? ' Wait for the rescue tug.' : ''), 'bad'); return; }
    D.podJump = { at: D.T + TUNING.pod.jumpCharge, hp: podHP(me) }; log('Warp home charging: ' + TUNING.pod.jumpCharge + ' s. Thrusters are off while it charges, and each hit sets it back ' + TUNING.pod.hitSetback + ' s. Tap Warp again to stop.', 'sys'); renderHud(); });
  fastTap(dEl('d-beam'), () => { const S = D && D.salv; if (!S || D.over) return; const bs = beamState(); if (bs === 'full') { log('Hold full: the tractor stays off. Drop something (Hold) or fly home to bank it.', 'sys'); return; } S.beamOff = !S.beamOff; if (S.beamOff && D.them) D.them.tAng = null; log(S.beamOff ? 'Tractor off. The wreck drifts free.' : 'Tractor on.', 'sys'); renderHold(); });
  dEl('d-hold').addEventListener('click', () => { const pnl = dEl('d-holdp'); pnl.hidden = !pnl.hidden; dEl('d-hold').setAttribute('aria-expanded', String(!pnl.hidden)); renderHold(); });
  dEl('d-holdp').addEventListener('click', e => { const b = e.target.closest('[data-drop]'); if (b) dropHold(b.dataset.drop); });
  dEl('d-res-yard').addEventListener('click', () => { dEl('duel').hidden = true; if (D && (D.net || D.pvp) && typeof NET !== 'undefined') NET.open(); });
  dEl('d-res-again').addEventListener('click', () => { if (D && D.net && typeof NET !== 'undefined') { dEl('duel').hidden = true; NET.flyAgain(); } else startDuel(D.oppKey); });
  dEl('d-res-replay').addEventListener('click', startReplay);
  dEl('d-rplay').addEventListener('click', () => { const R = D.replay; if (R.rt >= D.frames.length - 1) { R.rt = 0; R.last = -1; } R.playing = !R.playing; dEl('d-rplay').textContent = R.playing ? 'Pause' : 'Play'; });
  dEl('d-rslider').addEventListener('input', e => { const R = D.replay; R.rt = Number(e.target.value); R.last = -1; R.playing = false; dEl('d-rplay').textContent = 'Play'; D.shots = []; });
  dEl('d-rexit').addEventListener('click', () => { D.replay = null; dEl('d-replay').hidden = true; showResult(); });
  dEl('d-pick-list').addEventListener('click', e => { const b = e.target.closest('[data-opp]'); if (b) startDuel(b.dataset.opp); });
  dEl('d-pick-cancel').addEventListener('click', () => { dEl('d-pick').hidden = true; dEl('duel').hidden = true; });
  new ResizeObserver(() => { if (D && D.replay) drawLossChart(); }).observe(dEl('d-replay'));
}

// Phones: full screen + landscape when you launch (Android honours the lock; iPhone shows a 'turn sideways' card instead)
function goLandscape() {
  const el = document.documentElement, req = el.requestFullscreen || el.webkitRequestFullscreen;
  if (req && !document.fullscreenElement) {
    try { const p = req.call(el, { navigationUI: 'hide' }); if (p && p.then) p.then(() => { if (screen.orientation && screen.orientation.lock) screen.orientation.lock('landscape').catch(() => {}); }).catch(() => {}); } catch (_) {}
  }
}
// Phone taps (Taylor Dec 3, older phone): a browser drops a button's click when another finger is down (a thumb on the stick)
// or the finger slides a little. fastTap acts on touch/pen pointerup inside the button (with slack) whatever other fingers do,
// and swallows the click that may follow. Mouse and keyboard keep the normal click.
function fastTap(el, fn) {
  let st = null, until = 0;
  el.addEventListener('pointerdown', e => { if (e.pointerType !== 'mouse') st = { id: e.pointerId, x: e.clientX, y: e.clientY }; });
  el.addEventListener('pointercancel', e => { if (st && st.id === e.pointerId) st = null; });
  el.addEventListener('pointerup', e => {
    if (!st || st.id !== e.pointerId) return; const s = st; st = null;
    const r = el.getBoundingClientRect(), pad = 18;
    if (Math.hypot(e.clientX - s.x, e.clientY - s.y) > 30 || e.clientX < r.left - pad || e.clientX > r.right + pad || e.clientY < r.top - pad || e.clientY > r.bottom + pad) return;
    until = performance.now() + 700; fn(e);
  });
  el.addEventListener('click', e => { if (performance.now() < until) { until = 0; e.stopImmediatePropagation(); return; } fn(e); });
}
function openCrew() {
  let el = document.getElementById('crew-sheet');
  if (!el) {
    el = document.createElement('div'); el.id = 'crew-sheet'; el.className = 'crew-sheet';
    el.innerHTML = '<div class="crew-panel" role="dialog" aria-label="Crew"><div class="crew-head"><b>Crew</b><span class="spacer"></span><button class="btn" data-hire="pilot" type="button">Hire pilot</button><button class="btn" data-hire="gunner" type="button">Hire gunner</button><button class="btn" data-hire="engineer" type="button">Hire engineer</button><button class="btn" id="crew-close" type="button">Close</button></div><div class="crew-body"></div></div>';
    document.body.appendChild(el);
    el.addEventListener('click', e => {
      if (e.target === el || e.target.id === 'crew-close') { el.hidden = true; return; }
      const h = e.target.closest('[data-hire]'); if (h) { const r = loadCrew(); r.people.push(newRecruit(h.dataset.hire)); saveCrew(r); renderCrew(); }
      const pk = e.target.closest('[data-pick]'); if (pk) { const why = RPG.pick(rpgState(), pk.dataset.pick); if (why) setMsg(why); else lsSet(RPG_KEY, rpgState()); renderCrew(); return; }
      const rs = e.target.closest('[data-respec]'); if (rs) { if (rs.dataset.armed) { RPG.respec(rpgState(), rs.dataset.respec); lsSet(RPG_KEY, rpgState()); renderCrew(); } else { rs.dataset.armed = '1'; rs.textContent = 'Tap again to respec (' + RPG.respecCost(rpgState(), rs.dataset.respec) + ' XP)'; } return; }
      const f = e.target.closest('[data-fire]'); if (f) { const r = loadCrew(); r.people = r.people.filter(p => p.id !== f.dataset.fire); saveCrew(r); renderCrew(); }
    });
  }
  el.hidden = false; renderCrew();
}
// Crew levels and skills (src/rpg.js). Each tree: level, XP to the next level, free points, and its branches. A rank shows its two
// choices; ranks whose effects are not in the game yet are shown as coming soon and cannot be picked.
function skillsHTML() {
  const st = rpgState(), pct = n => (n > 0 ? '+' : '') + Math.round(n * 100) + '%';
  const tree = tr => {
    const L = RPG.level(st, tr), x = st[tr].xp, lo = RPG.xpFor(L), hi = L >= 30 ? lo : RPG.xpFor(L + 1), free = RPG.pointsFree(st, tr);
    const base = Object.entries(TUNING.rpg.baseBonusPerLevel[tr]).map(([k, v]) => pct(v * (L - 1)) + ' ' + k.replace('fly.', '')).join(', ');
    const br = Object.entries(RPG.BRANCHES[tr]).map(([bk, b]) => '<div class="sk-branch"><div class="sk-name">' + b.n + '</div>' + [1, 2].map(rk => {
      const open = RPG.rankOpen(tr, bk, rk);
      return '<div class="sk-rank"><span class="sk-r">' + (rk === 1 ? 'I' : 'II') + '</span>' + b[rk].map(nd => {
        const picked = st[tr].picks.includes(nd.id), why = open ? RPG.canPick(st, nd.id) : 'Coming soon', fx = Object.entries(nd.fx).map(([k, v]) => pct(v) + ' ' + k.split('.').pop().replace(/Eff$/, ' efficiency').replace(/([a-z])([A-Z])/g, '$1 $2').toLowerCase()).join(', ') + (open ? '' : ' · coming soon');
        return '<button type="button" class="sk-node' + (picked ? ' on' : '') + '" data-pick="' + nd.id + '"' + (picked || why ? ' disabled' : '') + ' title="' + (why && !picked ? why : '') + '"><b>' + nd.n + '</b><span>' + fx + '</span></button>';
      }).join('') + '</div>';
    }).join('') + '</div>').join('');
    return '<div class="sk-tree"><div class="sk-head"><b>' + cap(tr) + '</b> level ' + L + ' · ' + x + (L < 30 ? ' / ' + hi + ' XP' : ' XP') + ' · ' + free + ' point' + (free === 1 ? '' : 's') + ' free</div>' +
      '<div class="crew-skill"><i style="width:' + (L >= 30 ? 100 : Math.round((x - lo) / (hi - lo) * 100)) + '%"></i><span>' + (base ? 'level bonus ' + base : '') + '</span></div>' + br +
      '<button type="button" class="btn small" data-respec="' + tr + '"' + (x ? '' : ' disabled') + '>Respec (costs ' + RPG.respecCost(st, tr) + ' XP)</button></div>';
  };
  return '<h4>Levels and skills</h4><p class="crew-note">Earn XP by fighting. Every 5 levels a gunner, engineer or pilot gets a skill point. Rank I costs 1 point (level 5), Rank II costs 2 (level 15). Pick one of the two in each rank. Each pick trades something away. Respec costs a third of that tree\'s XP.</p><div class="sk-grid">' + RPG.TREES.map(tree).join('') + '</div>';
}
function renderCrew() {
  const r = loadCrew(), body = document.querySelector('#crew-sheet .crew-body');
  const ship = { parts: state.parts.map(p => ({ ...p, alive: true })) }, aboard = seatCrew(ship, r).all, roles = seatRoles(ship);
  const helm = ship.parts.find(p => HELM.isHelm(p.t)), where = helm ? (helm.t === 'cabin' ? 'the pod cockpit' : HELM.isPod(helm.t) ? 'the helm pod' : 'the cockpit') : 'the helm';
  const card = p => {
    const on = aboard.some(a => a.id === p.id), hasSeat = roles.includes(p.role);
    return '<div class="crew-card' + (on ? ' on' : '') + '"><div class="crew-top"><b>' + p.name + '</b><span class="role">' + p.role + '</span></div>' +
      '<div class="crew-skill"><i style="width:' + p.skill * 10 + '%"></i><span>skill ' + p.skill.toFixed(1) + '</span></div>' +
      '<div class="crew-meta">' + p.fights + (p.fights === 1 ? ' fight · ' : ' fights · ') + p.wins + (p.wins === 1 ? ' win' : ' wins') + ' · since ' + p.joined + '</div>' +
      (p.traits.length ? '<div class="crew-traits">' + p.traits.map(t => '<span title="' + TRAITS[t].d + '">' + TRAITS[t].n + '</span>').join('') + '</div>' : '') +
      '<div class="crew-meta">' + (on ? 'Aboard: a seat in ' + where : hasSeat ? 'Reserve (the ' + p.role + ' seats are full)' : 'Ashore: ' + where + ' has no ' + p.role + ' seat') + '</div>' +
      (!on ? '<button class="btn small" data-fire="' + p.id + '" type="button">Dismiss</button>' : '') + '</div>';
  };
  const alive = r.people.filter(p => p.alive);
  body.innerHTML = skillsHTML() + '<p class="crew-note">Your crew ride in the helm, one per seat; you set each seat\'s job in the shipyard, and the best person for it flies. A second person in the same job adds +1 skill. Empty seats get a rookie at launch. If the helm is destroyed, everyone in it dies. A helm pod can eject and run; if it gets clear, they all live. The dead don\'t come back.</p>' +
    ['pilot', 'gunner', 'engineer'].map(role => '<h4>' + cap(role) + 's</h4><div class="crew-grid">' + (alive.filter(p => p.role === role).sort((a, b) => b.skill - a.skill).map(card).join('') || '<div class="crew-meta">None. Hire one.</div>') + '</div>').join('') +
    '<h4>Memorial</h4>' + (r.memorial.length ? '<table class="memorial">' + r.memorial.map(m => '<tr><td><b>' + m.name + '</b></td><td>' + m.role + ', skill ' + m.skill.toFixed(1) + '</td><td>' + m.fights + (m.fights === 1 ? ' fight, ' : ' fights, ') + m.wins + (m.wins === 1 ? ' win' : ' wins') + '</td><td>killed vs ' + m.vs + ', ' + m.died + '</td></tr>').join('') + '</table>' : '<div class="crew-meta">No one has died yet.</div>');
}
function openLaunch() {
  if (matchMedia('(pointer: coarse)').matches) goLandscape();
  const s = analyse();
  if (s.hard) { setMsg('<strong>Not spaceworthy yet.</strong> Fix the ' + s.hard + ' problem' + (s.hard > 1 ? 's' : '') + ' in Details before launching.'); if (window.innerWidth < 1024) openDetails(true); return; }
  // Dec 3 promised "Test flight anyway" for performance-only problems (power short, no fuel tank, warp); s.hard was worked out but never used (Taylor Dec 4: "cant launch ship")
  if (s.errors && !confirm('This ship has ' + s.errors + ' problem' + (s.errors > 1 ? 's' : '') + ' (' + s.issues.filter(i => i[0] === 'e').map(i => i[1].split(/[.:]/)[0]).join('; ') + '). It can still fly, it just won\u2019t perform well. Test flight anyway?')) { if (window.innerWidth < 1024) openDetails(true); return; }
  if (s.errors) setMsg('<strong>Test flight:</strong> ' + s.errors + ' problem' + (s.errors > 1 ? 's' : '') + ' still in Details.');
  if (!s.dps) setMsg('<strong>Heads up:</strong> this design has no weapons. You can still launch.');
  dEl('d-pick-list').innerHTML = Object.entries(OPPONENTS).filter(([k, o]) => !o.hidden).map(([k, o]) => '<button type="button" class="opp" data-opp="' + k + '"><b>' + o.n + '</b><span>' + o.d + '</span></button>').join('');
  dEl('duel').hidden = false;
  if (!D) { D = { me: buildShip({ parts: state.parts }, 'You', 0), them: null, ships: [], cam: { x: 0, y: 0, ppt: 14, mode: 'both' }, shots: [], parts: [], clock: 0, frames: [], log: [] }; D.them = D.me; D.ships = []; }
  dEl('d-pick').hidden = false;
}
