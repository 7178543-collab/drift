// Four fake players against server/server.js. Run: node tests/server_test.mjs
// Prints "BAD ..." lines on failure (the suite loop greps for them), "server ok" on success.
import { spawn } from 'node:child_process';
import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path';

const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'drift-srv-'));
const SAVE = path.join(dir, 'players.json');
const PORT = 18000 + Math.floor(Math.random() * 1000);
const SCALE = 0.02;                        // 14 s warp -> ~0.3 s
let bad = 0;
const ok = (c, msg) => { if (!c) { bad++; console.log('BAD ' + msg); } };

function boot() {
  const p = spawn(process.execPath, ['server/server.js'], { env: { ...process.env, PORT, SAVE, TIME_SCALE: SCALE }, stdio: ['ignore', 'pipe', 'inherit'] });
  return new Promise(r => p.stdout.on('data', d => { if (String(d).includes('DRIFT server')) r(p); }));
}
function client(hello) {
  const ws = new WebSocket(`ws://localhost:${PORT}/ws`);
  const c = { ws, got: [], waiters: [] };
  ws.onmessage = e => {
    const m = JSON.parse(e.data); c.got.push(m);
    c.waiters = c.waiters.filter(w => (w.f(m) ? (w.r(m), false) : true));
  };
  c.send = o => ws.send(JSON.stringify(o));
  c.wait = (f, ms = 3000) => {
    const hit = c.got.find(f); if (hit) { c.got.splice(c.got.indexOf(hit), 1); return Promise.resolve(hit); }
    return new Promise((r, j) => { const w = { f, r: m => { c.got.splice(c.got.indexOf(m), 1); r(m); } }; c.waiters.push(w); setTimeout(() => j(new Error('timeout waiting')), ms); });
  };
  c.open = new Promise(r => (ws.onopen = () => { c.send({ t: 'hello', ...hello }); r(); }));
  return c;
}
const T = t => m => m.t === t;
const sleep = ms => new Promise(r => setTimeout(r, ms));

let srv = await boot();
try {
  // four players join Taylor's Rest
  const cs = [];
  for (let i = 0; i < 4; i++) {
    const c = client({ name: 'P' + i }); await c.open;
    const w = await c.wait(T('welcome')); c.id = w.id; c.token = w.token;
    const r = await c.wait(T('room'));
    ok(r.place === 'rest_station', `P${i} starts at rest_station, got ${r.place}`);
    ok(r.players.length === i, `P${i} sees ${i} others, got ${r.players.length}`);
    ok(r.system.places.length === 7, 'system map lists 7 Restward places');
    cs.push(c);
  }
  await cs[0].wait(m => m.t === 'join' && m.player.id === cs[3].id);

  // a fifth is turned away
  const c5 = client({ name: 'P4' }); await c5.open;
  ok((await c5.wait(T('err'))).err === 'server full', 'fifth player gets server full');
  c5.ws.close();

  // positions relay to the room
  cs[1].send({ t: 'pos', x: 120, y: -40, a: 1, vx: 3, vy: 0 });
  const p = await cs[0].wait(m => m.t === 'pos' && m.id === cs[1].id);
  ok(p.x === 120 && p.y === -40, 'position relayed');

  // no drive, too heavy, other system: refused
  cs[0].send({ t: 'warp', to: 'rest_nearfield_iron' });
  ok((await cs[0].wait(T('err'))).err === 'no warp drive fitted', 'no warp without a drive');
  cs[0].send({ t: 'ship', name: 'Sparrow S', mass: 300, warpCap: 250 });
  cs[0].send({ t: 'warp', to: 'rest_nearfield_iron' });
  ok((await cs[0].wait(T('err'))).err.startsWith('too heavy'), 'overweight ship cannot warp');
  cs[0].send({ t: 'ship', name: 'Sparrow S', mass: 159, warpCap: 250 });
  cs[0].send({ t: 'warp', to: 'ledger_station_1' });
  ok((await cs[0].wait(T('err'))).err === 'other systems need a gate', 'warp stays inside the system');
  cs[0].send({ t: 'gate' });
  ok((await cs[0].wait(T('err'))).err === 'fly to a gate first', 'gate only from a gate place');

  // the first warp: Rest -> Nearfield Iron, ~14.5 s game time
  const t0 = Date.now();
  cs[0].send({ t: 'warp', to: 'rest_nearfield_iron' });
  const tr = await cs[0].wait(T('travel'));
  ok(Math.abs(tr.seconds - 14.47) < 0.1, `Nearfield warp ~14.47 s, got ${tr.seconds}`);
  ok((await cs[1].wait(m => m.t === 'leave' && m.id === cs[0].id)).why === 'warp', 'room sees the warp out');
  const q = await cs[0].wait(T('quest'));
  ok(q.id === 'first_warp' && q.done, 'first quest completes on arrival');
  const r0 = await cs[0].wait(T('room'));
  ok(r0.place === 'rest_nearfield_iron' && r0.players.length === 0, 'arrived alone at Nearfield Iron');
  const took = (Date.now() - t0) / 1000 / SCALE;
  ok(took > 13 && took < 20, `warp took ~14.5 game s, got ${took.toFixed(1)}`);

  // a second player follows and they see each other
  cs[1].send({ t: 'ship', name: 'Wren', mass: 180, warpCap: 250 });
  cs[1].send({ t: 'warp', to: 'rest_nearfield_iron' });
  await cs[0].wait(m => m.t === 'join' && m.player.id === cs[1].id);
  ok((await cs[1].wait(T('room'))).players.some(x => x.id === cs[0].id), 'second player finds the first');
  cs[1].send({ t: 'chat', text: 'hi' });
  ok((await cs[0].wait(T('chat'))).text === 'hi', 'chat in room');

  // warp to the gate, jump to Cinder Transit (5 s)
  cs[0].send({ t: 'warp', to: 'rest_gate_cinder' }); await cs[0].wait(T('travel'));
  ok((await cs[0].wait(T('room'))).place === 'rest_gate_cinder', 'at the Cinder gate');
  cs[0].send({ t: 'gate' });
  const g = await cs[0].wait(T('travel'));
  ok(g.kind === 'gate' && g.seconds === 5 && g.to === 'cinder_gate_rest', 'gate jump 5 s to the other side');
  const rg = await cs[0].wait(T('room'));
  ok(rg.place === 'cinder_gate_rest' && rg.system.id === 'cinder', 'arrived in Cinder Transit');

  // reconnect with token keeps place; restart keeps it too
  cs[0].ws.close(); await sleep(100);
  const back = client({ token: cs[0].token }); await back.open;
  ok((await back.wait(T('welcome'))).id === cs[0].id, 'token signs back into the same pilot');
  ok((await back.wait(T('room'))).place === 'cinder_gate_rest', 'reconnect lands where you left');
  for (const c of [back, ...cs]) c.ws.close();
  await sleep(400);
  srv.kill(); await sleep(200);
  srv = await boot();
  const again = client({ token: cs[0].token }); await again.open;
  await again.wait(T('welcome'));
  ok((await again.wait(T('room'))).place === 'cinder_gate_rest', 'place survives a server restart');
  const s = JSON.parse(fs.readFileSync(SAVE, 'utf8'));
  ok(Object.keys(s).length === 4, `4 accounts saved, got ${Object.keys(s).length}`);
  again.ws.close();
} catch (e) { bad++; console.log('BAD ' + e.message); }
srv.kill();
fs.rmSync(dir, { recursive: true, force: true });
console.log(bad ? `server: ${bad} BAD` : 'server ok');
process.exit(bad ? 1 : 0);
