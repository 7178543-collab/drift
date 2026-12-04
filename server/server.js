#!/usr/bin/env node
// DRIFT four-player server. Plain Node, no packages.
//   node server/server.js            -> http://localhost:8787  (ws at /ws)
// Env: PORT, MAX_ONLINE (4), TIME_SCALE (1; tests use a small value), SAVE (path),
//      FREE_WARP (1 = warp without finishing the first quest; sandbox and old tests)
//
// The world is GTP's map (server/data/world.json, made by tools/world.py).
// Every place is its own room. Inside a room players fly with their own
// local coordinates (metres, 4 m/tile); the server relays positions to the
// others in that room. Leaving a room takes a warp (same system, needs a
// fitted warp drive that can carry the ship) or a gate (gate places only).
// Rooms with nobody in them cost nothing.
'use strict';
const http = require('http'), fs = require('fs'), path = require('path'), crypto = require('crypto');

const ROOT = path.join(__dirname, '..');
const PORT = +process.env.PORT || 8787;
const MAX_ONLINE = +process.env.MAX_ONLINE || 4;
const TIME_SCALE = +process.env.TIME_SCALE || 1;
const SAVE = process.env.SAVE || path.join(__dirname, 'save', 'players.json');
const FREE_WARP = process.env.FREE_WARP === '1';

// ---------- world ----------
const WORLD = JSON.parse(fs.readFileSync(path.join(__dirname, 'data', 'world.json'), 'utf8'));
const PLACES = {};                       // id -> {sys, place}
for (const s of WORLD.systems) for (const p of s.places) PLACES[p.id] = { sys: s, place: p };
const TRAVEL = WORLD.travel;
const CONTRACTS = JSON.parse(fs.readFileSync(path.join(__dirname, 'data', 'contracts_rest.json'), 'utf8')).contracts;
const CBY = Object.fromEntries(CONTRACTS.map(c => [c.id, c]));
const QUEST = JSON.parse(fs.readFileSync(path.join(__dirname, 'data', 'quest_first_warp.json'), 'utf8'));

function warpSeconds(fromId, toId) {
  const a = PLACES[fromId].place, b = PLACES[toId].place;
  const d = Math.hypot(a.x - b.x, a.y - b.y);
  const k = Math.min(1, d / TRAVEL.proposed_distance_scale_km);
  return TRAVEL.warp_seconds_min + (TRAVEL.warp_seconds_max - TRAVEL.warp_seconds_min) * k;
}

function systemView(sysId) {              // what a player sees on the system map
  const s = WORLD.systems.find(x => x.id === sysId);
  return { id: s.id, name: s.name, danger: s.danger, owner: s.owner,
    places: s.places.map(p => ({ id: p.id, name: p.name, kind: p.kind, x: p.x, y: p.y,
      to: p.kind === 'gate' ? PLACES[p.contents.destination_place].sys.name : undefined })) };
}

// ---------- accounts (saved to disk) ----------
let accounts = {};                        // token -> account
try { accounts = JSON.parse(fs.readFileSync(SAVE, 'utf8')); } catch (e) { accounts = {}; }
let saveTimer = null;
function save() {
  clearTimeout(saveTimer);
  saveTimer = setTimeout(() => {
    fs.mkdirSync(path.dirname(SAVE), { recursive: true });
    fs.writeFileSync(SAVE + '.tmp', JSON.stringify(accounts, null, 1));
    fs.renameSync(SAVE + '.tmp', SAVE);
  }, 200);
}
function newAccount(name) {
  const a = { id: crypto.randomBytes(4).toString('hex'), token: crypto.randomBytes(16).toString('hex'),
    name: String(name || 'Pilot').slice(0, 20), place: process.env.START_PLACE || WORLD.start.place, travel: null,
    ship: null, quest: { id: 'first_warp', step: 0 }, inv: {}, scrap: 0, created: Date.now() };
  accounts[a.token] = a; save(); return a;
}

// ---------- rooms ----------
const online = new Map();                 // account id -> {acct, sock}
function roomOf(placeId) { return [...online.values()].filter(c => c.acct.place === placeId && !c.acct.travel); }
function send(c, msg) { if (c && c.sock) c.sock.sendJSON(msg); }
function toRoom(placeId, msg, except) { for (const c of roomOf(placeId)) if (c !== except) send(c, msg); }
function pub(a) { return { id: a.id, name: a.name, ship: a.ship ? a.ship.name : null, design: a.ship ? a.ship.design : null, pos: a.pos || null }; }

function enter(c) {                       // put c into its place's room and tell everyone
  const a = c.acct, P = PLACES[a.place];
  a.pos = { x: 0, y: 0, a: 0, vx: 0, vy: 0 };
  send(c, { t: 'room', place: a.place, name: P.place.name, kind: P.place.kind, contents: P.place.contents,
    system: systemView(P.sys.id), players: roomOf(a.place).filter(o => o !== c).map(o => pub(o.acct)) });
  toRoom(a.place, { t: 'join', player: pub(a) }, c);
}
function leave(c, why) { toRoom(c.acct.place, { t: 'leave', id: c.acct.id, why }, c); }

function startTravel(c, to, secs, kind) {
  duelEnd(c.acct.id, 'warped away');
  const a = c.acct;
  flyOff(c);
  leave(c, kind);
  a.travel = { kind, from: a.place, to, started: Date.now(), arrive: Date.now() + secs * 1000 * TIME_SCALE };
  save();
  send(c, { t: 'travel', kind, to, name: PLACES[to].place.name, seconds: secs });
}
function arrive(c) {
  const a = c.acct; a.place = a.travel.to; const kind = a.travel.kind, started = a.travel.started || 0; a.travel = null; save();
  if (kind === 'warp' && a.place === 'rest_nearfield_iron') questDone(c, 6);   // before the room, so the panel can say so on arrival
  if (kind === 'warp') contractArrival(c, started);
  enter(c);
}
setInterval(() => {                       // travel clock; offline travellers land on next login
  const now = Date.now();
  for (const c of online.values()) if (c.acct.travel && now >= c.acct.travel.arrive) arrive(c);
}, 50);

// ---------- the first quest: A Way Out (GTP's chatgpt/world/first-quest.txt) ----------
// The server keeps each pilot's step, their banked quest parts, workshop scrap and the drive they built,
// so nobody can skip the quest, build two drives or farm the reward. Steps (0-based):
//   0 accept the Sparrow (first ship report)      4 fabricate warpS (batt + tank + 7 scrap, once)
//   1 stop alongside the dead tender (pos)         5 fit it: a ship report with warpS that can warp
//   2 cut its battery + fuel tank loose            6 warp to Nearfield Iron -> done
//   3 bank both at the hangar (+7 scrap, once)
// The tender sits at TENDER in Taylor's Rest's local map (tiles, 4 m each; src/duel.js startPlace).
const TENDER = { x: 110, y: 40 }, NEAR_TILES = 25, STOP_TPS = 1;   // within ~100 m of its centre, under 4 m/s
const RECIPE = QUEST.recipe;
function questOf(a) {                      // older saves: fill in what's missing
  if (!a.quest) a.quest = { id: 'first_warp', step: 0 };
  if (a.quest.done && a.quest.step < 7) a.quest.step = 7;
  a.inv = a.inv || {}; a.scrap = a.scrap || 0; a.quest.cut = a.quest.cut || {};
  return a.quest;
}
function questView(a) {
  const q = questOf(a), st = QUEST.steps[q.step];
  return { t: 'quest', id: QUEST.quest_id, title: QUEST.title, step: q.step, of: QUEST.steps.length, done: !!q.done,
    giver: QUEST.giver.name, text: st ? st.text : '', kind: st ? st.objective.kind : null,
    cut: q.cut, inv: a.inv, scrap: a.scrap, recipe: { parts: RECIPE.consume_parts, scrap: RECIPE.consume_scrap, makes: RECIPE.produce_part } };
}
function questDone(c, step) {             // finish `step` if it's the current one; pays its reward once
  const a = c.acct, q = questOf(a);
  if (q.done || q.step !== step) return false;
  if (step === 3 && !q.paid) { a.scrap += 7; q.paid = true; }      // workshop credit, once per pilot
  q.step++;
  if (q.step >= QUEST.steps.length) q.done = true;
  save(); send(c, questView(a));
  return true;
}
function questShip(c) {                    // a ship report can finish step 0 or step 5
  const a = c.acct, q = questOf(a), s = a.ship;
  if (q.step === 0) questDone(c, 0);
  if (q.step === 5 && s && s.warpS > 0 && s.warpS <= (a.inv.warpS || 0) && s.warpCap > 0 && s.mass <= s.warpCap) questDone(c, 5);
}
const canWarp = a => FREE_WARP || questOf(a).step >= 6;


// ---------- Restward contracts board (GTP's chatgpt/world/contracts-rest.txt) ----------
// One active contract per pilot, taken at the Rest after A Way Out. Rewards pay once; the cooldown starts on payout and is
// kept per pilot per contract. Warp jobs pay only for a warp that began after you accepted (the tutorial arrival, gate jumps and
// just standing there pay nothing). The tank job needs a tank you cut at the objective place AFTER accepting, banked at the Rest.
// The battery job takes a banked battery from your bank (from any source) at the workshop.
function contractsOf(a) {
  if (!a.contracts) a.contracts = { active: null, accepted: 0, cd: {}, cut: false };
  a.hold = a.hold || {};
  return a.contracts;
}
function contractsView(a) {
  const k = contractsOf(a), now = Date.now();
  return { t: 'contracts', open: !!questOf(a).done, active: k.active, scrap: a.scrap, inv: a.inv,
    list: CONTRACTS.map(c => ({ id: c.id, giver: c.giver, text: c.text, kind: c.objective.kind, place: c.objective.place,
      placeName: PLACES[c.objective.place] ? PLACES[c.objective.place].place.name : c.objective.place, parts: c.objective.parts || null,
      reward: c.reward.scrap, cooldown: Math.max(0, Math.ceil(((k.cd[c.id] || 0) - now) / 1000 / TIME_SCALE)), active: k.active === c.id })) };
}
function contractPay(c, def) {
  const a = c.acct, k = contractsOf(a);
  a.scrap += def.reward.scrap; k.cd[def.id] = Date.now() + def.cooldown_min * 60 * 1000 * TIME_SCALE;
  k.active = null; k.cut = false; k.accepted = 0; save();
  send(c, { t: 'paid', contract: def.id, scrap: def.reward.scrap }); send(c, contractsView(a));
}
function contractArrival(c, started) {
  const a = c.acct, k = contractsOf(a), def = k.active && CBY[k.active];
  if (!def || def.objective.kind !== 'warp_arrival' || a.place !== def.objective.place) return;
  if (!(started >= k.accepted)) return;
  contractPay(c, def);
}

// ---------- shared encounters ----------
// A place's pirate is shared by everyone flying there. The first pilot to start flying (the host) runs it in their
// game and sends its state 10 times a second; the others draw that and send their hits back to the host.
// When the host stops flying, the next pilot in line takes over. A killed pirate stays dead for a while.
const ENC = {};                           // place -> { seed, deadUntil, flyers: [account ids, host first] }
const PIRATE_RESPAWN_MS = 5 * 60 * 1000;
function encOf(place) { return ENC[place] || (ENC[place] = { seed: crypto.randomInt(1, 2 ** 31), deadUntil: 0, flyers: [] }); }
function encView(place) {
  const e = encOf(place);
  if (e.deadUntil && Date.now() >= e.deadUntil * 1) { e.deadUntil = 0; e.seed = crypto.randomInt(1, 2 ** 31); }   // a new pirate moves in
  return { place, seed: e.seed, dead: e.deadUntil > Date.now(), host: e.flyers[0] || null };
}
function toFlyers(place, msg, exceptId) { for (const id of encOf(place).flyers) if (id !== exceptId) send(online.get(id), msg); }
function flyOff(c) {
  const id = c.acct.id;
  for (const [place, e] of Object.entries(ENC)) {
    const i = e.flyers.indexOf(id); if (i < 0) continue;
    e.flyers.splice(i, 1);
    if (i === 0 && e.flyers.length) toFlyers(place, { t: 'host', id: e.flyers[0] });
  }
}

// ---------- duels (Taylor Dec 4: "go duel") ----------
// One pilot challenges another in the same room; the other accepts. Each game runs its own ship and sends its state
// and the hits it lands; the server only introduces them, relays, and ends it when one side reports a loss or leaves.
const CHAL = new Map();                   // challenged id -> { from, at }
const DUEL = new Map();                   // id -> opponent id (both ways)
const CHAL_MS = 30000;
function duelEnd(id, why, won) {          // id lost (or left); tell the other side they won
  const o = DUEL.get(id); if (!o) return;
  DUEL.delete(id); DUEL.delete(o);
  send(online.get(o), { t: 'dover', won: true, why: String(why || '').slice(0, 80) });
  if (won !== undefined) send(online.get(id), { t: 'dover', won: false, why: String(why || '').slice(0, 80) });
}
function duelRelay(c, m, keys) {          // pass my message to my opponent, only the listed fields
  const o = DUEL.get(c.acct.id); if (!o) return;
  const out = { t: m.t };
  for (const k of keys) if (m[k] !== undefined) out[k] = Array.isArray(m[k]) ? m[k].slice(0, 400) : m[k];
  send(online.get(o), out);
}

// ---------- messages ----------
const handlers = {
  challenge(c, m) {
    const a = c.acct, o = online.get(String(m.to || ''));
    if (!o || o === c) return { err: 'that pilot isn’t here' };
    if (a.travel || o.acct.travel || o.acct.place !== a.place) return { err: 'you both need to be in the same place' };
    if (DUEL.has(a.id) || DUEL.has(o.acct.id)) return { err: 'already in a duel' };
    if (!a.ship || !a.ship.design) return { err: 'open the shipyard and pick your ship first' };
    CHAL.set(o.acct.id, { from: a.id, at: Date.now() });
    send(o, { t: 'duelask', from: a.id, name: a.name, ship: a.ship.name });
  },
  duelyes(c, m) {
    const a = c.acct, ch = CHAL.get(a.id), o = ch && online.get(ch.from);
    CHAL.delete(a.id);
    if (!ch || ch.from !== m.from || !o || Date.now() - ch.at > CHAL_MS) return { err: 'that challenge has expired' };
    if (o.acct.travel || a.travel || o.acct.place !== a.place) return { err: 'they’ve left' };
    if (DUEL.has(a.id) || DUEL.has(o.acct.id)) return { err: 'already in a duel' };
    if (!a.ship || !a.ship.design || !o.acct.ship || !o.acct.ship.design) return { err: 'both pilots need a ship' };
    DUEL.set(a.id, o.acct.id); DUEL.set(o.acct.id, a.id);
    send(o, { t: 'duelgo', vs: a.id, name: a.name, ship: a.ship.name, design: a.ship.design, left: true });
    send(c, { t: 'duelgo', vs: o.acct.id, name: o.acct.name, ship: o.acct.ship.name, design: o.acct.ship.design, left: false });
  },
  duelno(c, m) {
    const ch = CHAL.get(c.acct.id); CHAL.delete(c.acct.id);
    if (ch && ch.from === m.from) send(online.get(ch.from), { t: 'duelno', name: c.acct.name });
  },
  dstate(c, m) { duelRelay(c, m, ['x', 'y', 'h', 'vx', 'vy', 'hp', 'sh', 'dead']); },   // my own ship, for their copy of it
  dhit(c, m) { duelRelay(c, m, ['hp', 'sh']); },                                         // hits I landed on their ship
  dfx(c, m) { duelRelay(c, m, ['s']); },                                                 // my shots, drawn only
  dend(c, m) { duelEnd(c.acct.id, m.why); },                                             // I lost, ejected or left
  dclear(c) {                                                                            // I won: close it (they've had my last hits)
    const o = DUEL.get(c.acct.id); if (!o) return;
    DUEL.delete(c.acct.id); DUEL.delete(o);
    send(online.get(o), { t: 'dover', won: false });
  },
  fly(c, m) {                             // started or stopped flying the place you're in
    flyOff(c);
    if (!m.on || c.acct.travel) return;
    encOf(c.acct.place).flyers.push(c.acct.id);
    send(c, { t: 'enc', ...encView(c.acct.place) });
  },
  pstate(c, m) {                          // the host's pirate, for everyone else flying here
    const e = encOf(c.acct.place); if (e.flyers[0] !== c.acct.id) return;
    if (m.dead && !e.deadUntil) e.deadUntil = Date.now() + PIRATE_RESPAWN_MS * TIME_SCALE;
    toFlyers(c.acct.place, { t: 'pstate', x: m.x, y: m.y, h: m.h, vx: m.vx, vy: m.vy, sh: m.sh, hp: m.hp, tg: m.tg, dead: !!m.dead }, c.acct.id);
  },
  fx(c, m) {                              // shots in someone's game, drawn on the others' screens
    if (!encOf(c.acct.place).flyers.includes(c.acct.id) || !Array.isArray(m.s)) return;
    toFlyers(c.acct.place, { t: 'fx', id: c.acct.id, s: m.s.slice(0, 40) }, c.acct.id);
  },
  phit(c, m) {                            // someone else's hits on the pirate, for the host to apply
    const e = encOf(c.acct.place), host = e.flyers[0];
    if (!host || host === c.acct.id || !e.flyers.includes(c.acct.id) || !Array.isArray(m.hp)) return;
    send(online.get(host), { t: 'phit', from: c.acct.id, hp: m.hp.slice(0, 400), sh: m.sh });
  },
  warp(c, m) {
    const a = c.acct, to = m.to;
    if (a.travel) return { err: 'already travelling' };
    if (!PLACES[to]) return { err: 'no such place' };
    if (to === a.place) return { err: 'already here' };
    if (PLACES[to].sys.id !== PLACES[a.place].sys.id) return { err: 'other systems need a gate' };
    const s = a.ship;
    if (!s || !s.warpCap) return { err: 'no warp drive fitted' };
    if (!canWarp(a)) return { err: 'finish A Way Out first: build and fit your own warp drive' };
    if (!FREE_WARP && s.warpS > (a.inv.warpS || 0)) return { err: 'that ship has a warp drive you haven’t built' };
    if (s.mass > s.warpCap) return { err: `too heavy for this drive (${Math.round(s.mass)} t > ${s.warpCap} t)` };
    startTravel(c, to, warpSeconds(a.place, to), 'warp');
  },
  gate(c) {
    const a = c.acct, P = PLACES[a.place].place;
    if (a.travel) return { err: 'already travelling' };
    if (P.kind !== 'gate') return { err: 'fly to a gate first' };
    startTravel(c, P.contents.destination_place, TRAVEL.gate_seconds, 'gate');
  },
  ship(c, m) {                            // client reports its fitted ship; checked properly once builds live here
    const mass = +m.mass, cap = +m.warpCap || 0;
    if (!(mass > 0 && mass < 1e6) || cap < 0) return { err: 'bad ship' };
    let design = null;   // the shipyard design, so others in the room can draw the ship
    if (m.design && typeof m.design === 'object' && JSON.stringify(m.design).length <= 65536) design = m.design;
    // how many warpS the design carries: counted from the design itself when there is one
    const nW = design && Array.isArray(design.parts) ? design.parts.filter(p => p && (p.t || p[0]) === 'warpS').length : Math.max(0, +m.warpS || 0);
    c.acct.ship = { name: String(m.name || 'Ship').slice(0, 30), mass, warpCap: cap, design, warpS: nW }; save();
    toRoom(c.acct.place, { t: 'ship', id: c.acct.id, ship: c.acct.ship.name, design, name: c.acct.name, pos: c.acct.pos }, c);
    questShip(c);
  },
  pos(c, m) {
    if (c.acct.travel) return;
    const n = k => (Number.isFinite(+m[k]) ? +m[k] : 0);
    c.acct.pos = { x: n('x'), y: n('y'), a: n('a'), vx: n('vx'), vy: n('vy') };
    toRoom(c.acct.place, { t: 'pos', id: c.acct.id, ...c.acct.pos }, c);
    const P = c.acct.pos;
    if (questOf(c.acct).step === 1 && c.acct.place === 'rest_station' && Math.hypot(P.x - TENDER.x, P.y - TENDER.y) < NEAR_TILES && Math.hypot(P.vx, P.vy) < STOP_TPS) questDone(c, 1);
  },
  salvaged(c, m) {                        // a part from your own dead tender went into the hold
    const a = c.acct, q = questOf(a), t = m.part;
    if (q.done && typeof t === 'string' && t.length < 20) {   // after the tutorial: track what you carry, and what you cut for a contract
      const k = contractsOf(a), def = k.active && CBY[k.active];
      a.hold[t] = (a.hold[t] || 0) + 1;
      if (def && def.objective.kind === 'salvage_and_bank' && a.place === def.objective.place && def.objective.parts.some(p => p.t === t)) k.cut = true;
      save(); return;
    }
    if (a.place !== 'rest_station' || !RECIPE.consume_parts[t]) return;
    if (q.step < 2 || q.step > 3) return;
    q.cut[t] = 1; save();
    if (q.step === 2 && Object.keys(RECIPE.consume_parts).every(k => q.cut[k])) questDone(c, 2); else send(c, questView(a));
  },
  dropped(c, m) {
    const a = c.acct, q = questOf(a);
    if (q.done) { const k = contractsOf(a), t = m.part; if (a.hold[t] > 0) a.hold[t]--; const def = k.active && CBY[k.active];
      if (def && def.objective.kind === 'salvage_and_bank' && def.objective.parts.some(p => p.t === t) && !(a.hold[t] > 0)) k.cut = false; save(); return; }
     if (q.step <= 3 && q.cut[m.part]) { delete q.cut[m.part]; if (q.step === 3) q.step = 2; save(); send(c, questView(c.acct)); } },
  bank(c, m) {                            // home at the hangar: the tender parts you cut are banked with the workshop
    const a = c.acct, q = questOf(a), list = Array.isArray(m.parts) ? m.parts : [];
    if (q.done && a.place === 'rest_station') {   // after the tutorial: what you cut goes in your bank; a tank cut for the contract pays it
      const k = contractsOf(a), def = k.active && CBY[k.active], was = { ...a.inv };
      for (const t of list) if (typeof t === 'string' && a.hold[t] > 0) { a.hold[t]--; a.inv[t] = (a.inv[t] || 0) + 1; }
      if (def && def.objective.kind === 'salvage_and_bank' && k.cut && def.objective.parts.every(p => (a.inv[p.t] || 0) > (was[p.t] || 0))) contractPay(c, def); else { save(); send(c, contractsView(a)); }
      return;
    }
    if (a.place !== 'rest_station' || q.step !== 3) return;
    for (const t of Object.keys(RECIPE.consume_parts)) if (q.cut[t] && list.includes(t)) { a.inv[t] = (a.inv[t] || 0) + 1; delete q.cut[t]; }
    if (Object.entries(RECIPE.consume_parts).every(([t, n]) => (a.inv[t] || 0) >= n)) questDone(c, 3); else { save(); send(c, questView(a)); }
  },
  fabricate(c, m) {                       // the tutorial recipe, once: batt + tank + 7 scrap -> one warpS you own
    const a = c.acct, q = questOf(a);
    if (m.recipe !== RECIPE.id) return { err: 'no such recipe' };
    if (q.step !== 4) return { err: q.step < 4 ? 'bring the battery and fuel tank home first' : 'you already built your warp drive' };
    if (a.place !== 'rest_station') return { err: 'the workshop is at Taylor’s Rest' };
    const short = Object.entries(RECIPE.consume_parts).filter(([t, n]) => (a.inv[t] || 0) < n).map(([t]) => t);
    if (short.length || a.scrap < RECIPE.consume_scrap) return { err: 'missing ' + (short.join(' + ') || RECIPE.consume_scrap + ' scrap') };
    for (const [t, n] of Object.entries(RECIPE.consume_parts)) a.inv[t] -= n;   // all in one step: nothing to half-fail
    a.scrap -= RECIPE.consume_scrap;
    a.inv[RECIPE.produce_part] = (a.inv[RECIPE.produce_part] || 0) + RECIPE.quantity;
    send(c, { t: 'built', part: RECIPE.produce_part });
    questDone(c, 4);
    questShip(c);                         // already fitted in the shipyard? then step 5 goes too
  },
  quest(c) { send(c, questView(c.acct)); },
  contracts(c) { send(c, contractsView(c.acct)); },
  accept(c, m) {
    const a = c.acct, k = contractsOf(a), def = CBY[m.id];
    if (!def) return { err: 'no such contract' };
    if (!questOf(a).done) return { err: 'finish A Way Out first' };
    if (a.place !== 'rest_station') return { err: 'the board is at Taylor’s Rest' };
    if (k.active) return { err: 'you already have a contract' };
    if ((k.cd[def.id] || 0) > Date.now()) return { err: 'that job is on cooldown' };
    k.active = def.id; k.accepted = Date.now(); k.cut = false; save(); send(c, contractsView(a));
  },
  abandon(c) { const k = contractsOf(c.acct); k.active = null; k.cut = false; k.accepted = 0; save(); send(c, contractsView(c.acct)); },
  turnin(c, m) {                          // workshop buy-back: one banked part for scrap, in one step
    const a = c.acct, k = contractsOf(a), def = k.active && CBY[k.active];
    if (!def || def.objective.kind !== 'deliver_banked_parts' || def.id !== m.id) return { err: 'no such job is active' };
    if (a.place !== def.objective.place) return { err: 'hand it over at the workshop' };
    if (!def.objective.parts.every(p => (a.inv[p.t] || 0) >= p.count)) return { err: 'you have no banked ' + def.objective.parts.map(p => p.t).join(' + ') };
    for (const p of def.objective.parts) a.inv[p.t] -= p.count;
    contractPay(c, def);
  },
  chat(c, m) { toRoom(c.acct.place, { t: 'chat', id: c.acct.id, name: c.acct.name, text: String(m.text || '').slice(0, 200) }); },
  map(c, m) {                             // look at any system you know about (all of them, for now)
    const sid = m.system || PLACES[c.acct.place].sys.id;
    if (!WORLD.systems.some(s => s.id === sid)) return { err: 'no such system' };
    send(c, { t: 'map', system: systemView(sid) });
  },
};

function onHello(sock, m) {
  let a = m.token && accounts[m.token];
  if ((!a || !online.has(a.id)) && online.size >= MAX_ONLINE) return sock.sendJSON({ t: 'err', err: 'server full' });
  if (!a) {
    if (Object.keys(accounts).length >= +(process.env.MAX_ACCOUNTS || 8)) return sock.sendJSON({ t: 'err', err: 'server full (accounts)' });
    a = newAccount(m.name);
  }
  const old = online.get(a.id);
  if (old) { old.sock.sendJSON({ t: 'err', err: 'signed in elsewhere' }); old.sock.close(); online.delete(a.id); }
  const c = { acct: a, sock };
  online.set(a.id, c);
  sock.client = c;
  send(c, { t: 'welcome', id: a.id, token: a.token, name: a.name, quest: questOf(a) });
  send(c, questView(a)); send(c, contractsView(a));
  if (a.travel && Date.now() >= a.travel.arrive) arrive(c);
  else if (a.travel) send(c, { t: 'travel', kind: a.travel.kind, to: a.travel.to, name: PLACES[a.travel.to].place.name,
    seconds: (a.travel.arrive - Date.now()) / 1000 / TIME_SCALE });
  else enter(c);
}

function onMessage(sock, text) {
  let m; try { m = JSON.parse(text); } catch (e) { return; }
  if (!sock.client) return m.t === 'hello' ? onHello(sock, m) : sock.sendJSON({ t: 'err', err: 'say hello first' });
  const h = handlers[m.t];
  if (!h) return;
  const r = h(sock.client, m);
  if (r && r.err) sock.sendJSON({ t: 'err', err: r.err, re: m.t });
}
function onClose(sock) {
  const c = sock.client;
  if (!c || online.get(c.acct.id) !== c) return;
  online.delete(c.acct.id);
  flyOff(c);
  CHAL.delete(c.acct.id); duelEnd(c.acct.id, 'left the server');
  if (!c.acct.travel) leave(c, 'offline');
}

// ---------- http + websocket (RFC 6455, text frames only) ----------
const server = http.createServer((req, res) => {
  const url = req.url.split('?')[0];
  if (url === '/health') { res.writeHead(200, { 'content-type': 'application/json' }); return res.end(JSON.stringify({ ok: true, online: online.size })); }
  const STATIC = { '/': 'index.html', '/index.html': 'index.html', '/sw.js': 'sw.js', '/help.html': 'help.html',   // a fixed list: nothing else on disk is served
    '/app/manifest.webmanifest': 'app/manifest.webmanifest', '/app/icon-192.png': 'app/icon-192.png', '/app/icon-512.png': 'app/icon-512.png', '/app/apple-touch-icon.png': 'app/apple-touch-icon.png' };   // the install-as-app files (Taylor Dec 4: "This app cannot be installed")
  const file = STATIC[url] || null;
  if (!file) { res.writeHead(404); return res.end('not found'); }
  const TYPE = { js: 'text/javascript', html: 'text/html; charset=utf-8', webmanifest: 'application/manifest+json', png: 'image/png' };
  res.writeHead(200, { 'content-type': TYPE[file.split('.').pop()] });
  fs.createReadStream(path.join(ROOT, file)).pipe(res);
});

server.on('upgrade', (req, socket) => {
  if (req.url.split('?')[0] !== '/ws' || !req.headers['sec-websocket-key']) return socket.destroy();
  const accept = crypto.createHash('sha1').update(req.headers['sec-websocket-key'] + '258EAFA5-E914-47DA-95CA-C5AB0DC85B11').digest('base64');
  socket.write('HTTP/1.1 101 Switching Protocols\r\nUpgrade: websocket\r\nConnection: Upgrade\r\nSec-WebSocket-Accept: ' + accept + '\r\n\r\n');
  socket.setNoDelay(true);
  let buf = Buffer.alloc(0), parts = [], closed = false;
  const sock = {
    client: null,
    sendJSON(o) { if (!closed) socket.write(frame(1, Buffer.from(JSON.stringify(o)))); },
    close() { if (!closed) { closed = true; socket.end(frame(8, Buffer.alloc(0))); } },
  };
  socket.on('data', d => {
    buf = Buffer.concat([buf, d]);
    for (;;) {
      if (buf.length < 2) return;
      const fin = buf[0] & 0x80, op = buf[0] & 0x0f, masked = buf[1] & 0x80;
      let len = buf[1] & 0x7f, off = 2;
      if (len === 126) { if (buf.length < 4) return; len = buf.readUInt16BE(2); off = 4; }
      else if (len === 127) { if (buf.length < 10) return; len = Number(buf.readBigUInt64BE(2)); off = 10; }
      if (len > 1 << 20) return socket.destroy();
      const need = off + (masked ? 4 : 0) + len;
      if (buf.length < need) return;
      let data = buf.subarray(off + (masked ? 4 : 0), need);
      if (masked) { const k = buf.subarray(off, off + 4); data = Buffer.from(data.map((b, i) => b ^ k[i & 3])); }
      buf = buf.subarray(need);
      if (op === 8) { sock.close(); return; }
      if (op === 9) { socket.write(frame(10, data)); continue; }
      if (op === 10) continue;
      parts.push(data);
      if (fin) { const text = Buffer.concat(parts).toString('utf8'); parts = []; onMessage(sock, text); }
    }
  });
  const done = () => { if (!sock.gone) { sock.gone = true; closed = true; onClose(sock); } };
  socket.on('close', done); socket.on('error', done);
});

function frame(op, data) {
  const n = data.length;
  const head = n < 126 ? Buffer.from([0x80 | op, n])
    : n < 65536 ? Buffer.from([0x80 | op, 126, n >> 8, n & 255])
    : (() => { const h = Buffer.alloc(10); h[0] = 0x80 | op; h[1] = 127; h.writeBigUInt64BE(BigInt(n), 2); return h; })();
  return Buffer.concat([head, data]);
}

server.listen(PORT, () => console.log(`DRIFT server on http://localhost:${PORT}  (${Object.keys(PLACES).length} places, max ${MAX_ONLINE} online)`));
module.exports = { warpSeconds };
