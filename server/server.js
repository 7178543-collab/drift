#!/usr/bin/env node
// DRIFT four-player server. Plain Node, no packages.
//   node server/server.js            -> http://localhost:8787  (ws at /ws)
// Env: PORT, MAX_ONLINE (4), TIME_SCALE (1; tests use a small value), SAVE (path)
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

// ---------- world ----------
const WORLD = JSON.parse(fs.readFileSync(path.join(__dirname, 'data', 'world.json'), 'utf8'));
const PLACES = {};                       // id -> {sys, place}
for (const s of WORLD.systems) for (const p of s.places) PLACES[p.id] = { sys: s, place: p };
const TRAVEL = WORLD.travel;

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
    name: String(name || 'Pilot').slice(0, 20), place: WORLD.start.place, travel: null,
    ship: null, quest: { id: 'first_warp', step: 0 }, created: Date.now() };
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
  const a = c.acct;
  leave(c, kind);
  a.travel = { kind, from: a.place, to, arrive: Date.now() + secs * 1000 * TIME_SCALE };
  save();
  send(c, { t: 'travel', kind, to, name: PLACES[to].place.name, seconds: secs });
}
function arrive(c) {
  const a = c.acct; a.place = a.travel.to; const kind = a.travel.kind; a.travel = null; save();
  if (kind === 'warp' && a.quest && a.quest.id === 'first_warp' && a.place === 'rest_nearfield_iron') {
    a.quest.done = true; save(); send(c, { t: 'quest', id: 'first_warp', done: true });
  }
  enter(c);
}
setInterval(() => {                       // travel clock; offline travellers land on next login
  const now = Date.now();
  for (const c of online.values()) if (c.acct.travel && now >= c.acct.travel.arrive) arrive(c);
}, 50);

// ---------- messages ----------
const handlers = {
  warp(c, m) {
    const a = c.acct, to = m.to;
    if (a.travel) return { err: 'already travelling' };
    if (!PLACES[to]) return { err: 'no such place' };
    if (to === a.place) return { err: 'already here' };
    if (PLACES[to].sys.id !== PLACES[a.place].sys.id) return { err: 'other systems need a gate' };
    const s = a.ship;
    if (!s || !s.warpCap) return { err: 'no warp drive fitted' };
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
    c.acct.ship = { name: String(m.name || 'Ship').slice(0, 30), mass, warpCap: cap, design }; save();
    toRoom(c.acct.place, { t: 'ship', id: c.acct.id, ship: c.acct.ship.name, design, name: c.acct.name, pos: c.acct.pos }, c);
  },
  pos(c, m) {
    if (c.acct.travel) return;
    const n = k => (Number.isFinite(+m[k]) ? +m[k] : 0);
    c.acct.pos = { x: n('x'), y: n('y'), a: n('a'), vx: n('vx'), vy: n('vy') };
    toRoom(c.acct.place, { t: 'pos', id: c.acct.id, ...c.acct.pos }, c);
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
  send(c, { t: 'welcome', id: a.id, token: a.token, name: a.name, quest: a.quest });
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
  if (!c.acct.travel) leave(c, 'offline');
}

// ---------- http + websocket (RFC 6455, text frames only) ----------
const server = http.createServer((req, res) => {
  const url = req.url.split('?')[0];
  if (url === '/health') { res.writeHead(200, { 'content-type': 'application/json' }); return res.end(JSON.stringify({ ok: true, online: online.size })); }
  const file = url === '/' ? 'index.html' : url === '/sw.js' ? 'sw.js' : null;
  if (!file) { res.writeHead(404); return res.end('not found'); }
  res.writeHead(200, { 'content-type': file.endsWith('.js') ? 'text/javascript' : 'text/html; charset=utf-8' });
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
