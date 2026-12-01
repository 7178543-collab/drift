// Restward contracts board against server/server.js. Run: node tests/contracts_test.mjs
import { spawn } from 'node:child_process';
import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path';
const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'drift-con-')), SAVE = path.join(dir, 'players.json');
const PORT = 19000 + Math.floor(Math.random() * 900), SCALE = 0.02;
let bad = 0, n = 0; const ok = (c, msg) => { n++; if (!c) { bad++; console.log('BAD ' + msg); } };
const acct = (tok, name, inv) => ({ id: tok.slice(0, 8), token: tok, name, place: 'rest_station', travel: null,
  ship: { name: 'Sparrow S', mass: 100, warpCap: 250, design: null, warpS: 1 }, quest: { id: 'first_warp', step: 7, done: true, cut: {} }, inv, scrap: 0, created: 1 });
fs.writeFileSync(SAVE, JSON.stringify({ aaaaaaaa11111111: acct('aaaaaaaa11111111', 'Ann', {}), bbbbbbbb22222222: acct('bbbbbbbb22222222', 'Bo', { batt: 1 }),
  cccccccc33333333: { ...acct('cccccccc33333333', 'Cy', {}), quest: { id: 'first_warp', step: 3, cut: {} } } }));
const srv = spawn(process.execPath, ['server/server.js'], { env: { ...process.env, PORT, SAVE, TIME_SCALE: SCALE, FREE_WARP: '1' }, stdio: ['ignore', 'pipe', 'inherit'] });
await new Promise(r => srv.stdout.on('data', d => { if (String(d).includes('DRIFT server')) r(); }));
const sleep = ms => new Promise(r => setTimeout(r, ms));
function client(token) {
  const ws = new WebSocket(`ws://localhost:${PORT}/ws`), c = { ws, got: [] };
  ws.onmessage = e => c.got.push(JSON.parse(e.data)); c.send = o => ws.send(JSON.stringify(o));
  c.open = new Promise(r => (ws.onopen = () => { c.send({ t: 'hello', token }); r(); }));
  c.last = t => [...c.got].reverse().find(m => m.t === t); c.clear = () => (c.got.length = 0);
  c.errs = () => c.got.filter(m => m.t === 'err').map(m => m.err);
  return c;
}
const warp = async (c, to) => { c.send({ t: 'warp', to }); await sleep(900); };
try {
  const a = client('aaaaaaaa11111111'); await a.open; await sleep(200);
  ok(a.last('contracts') && a.last('contracts').list.length === 7 && a.last('contracts').open, 'board lists 7 jobs once the quest is done');
  // a warp with no contract pays nothing
  await warp(a, 'rest_nearfield_iron'); await warp(a, 'rest_station');
  ok(a.last('contracts') === undefined || a.last('contracts').scrap === 0, 'no contract: warp pays nothing');
  // accept, warp, paid once, cooldown
  a.send({ t: 'accept', id: 'rest_nearfield_check' }); await sleep(100);
  ok(a.last('contracts').active === 'rest_nearfield_check', 'accepted');
  a.send({ t: 'accept', id: 'rest_copper_check' }); await sleep(100);
  ok(a.errs().some(e => /already have/.test(e)), 'one active contract at a time'); a.clear();
  await warp(a, 'rest_quiet_copper'); ok(a.got.every(m => m.t !== 'paid'), 'wrong place pays nothing');
  await warp(a, 'rest_nearfield_iron');
  const paid = a.got.find(m => m.t === 'paid'); ok(paid && paid.scrap === 1 && paid.contract === 'rest_nearfield_check', 'warp arrival pays 1 scrap');
  ok(a.last('contracts').scrap === 1 && a.last('contracts').active === null, 'scrap banked, contract cleared');
  ok(a.last('contracts').list.find(c => c.id === 'rest_nearfield_check').cooldown > 0, 'cooldown started on payout');
  await warp(a, 'rest_station'); a.clear(); a.send({ t: 'accept', id: 'rest_nearfield_check' }); await sleep(100);
  ok(a.errs().some(e => /cooldown/.test(e)), 'cooldown blocks re-accept'); a.clear();
  await sleep(300);
  // tank job: a tank cut BEFORE accepting does not count
  await warp(a, 'rest_station'); a.send({ t: 'abandon' }); await warp(a, 'rest_tender');
  a.send({ t: 'salvaged', part: 'tank' }); await warp(a, 'rest_station');
  a.send({ t: 'accept', id: 'rest_tender_tank' }); await sleep(100); a.send({ t: 'bank', parts: ['tank'] }); await sleep(150);
  ok(!a.got.some(m => m.t === 'paid' && m.contract === 'rest_tender_tank'), 'tank cut before accepting does not pay');
  // now cut one after accepting
  await warp(a, 'rest_tender'); a.send({ t: 'salvaged', part: 'tank' }); await warp(a, 'rest_station'); a.clear();
  a.send({ t: 'bank', parts: ['tank'] }); await sleep(150);
  const tp = a.got.find(m => m.t === 'paid'); ok(tp && tp.scrap === 3 && tp.contract === 'rest_tender_tank', 'tank cut after accepting, banked at the Rest, pays 3');
  ok(a.last('contracts').inv.tank === 2, 'both tanks sit in the bank (the pilot keeps the part)');
  // battery job
  const b = client('bbbbbbbb22222222'); await b.open; await sleep(200);
  b.send({ t: 'turnin', id: 'rest_workshop_battery' }); await sleep(100); ok(b.errs().length === 1, 'turn-in with no active job is refused'); b.clear();
  b.send({ t: 'accept', id: 'rest_workshop_battery' }); await sleep(100);
  b.send({ t: 'turnin', id: 'rest_workshop_battery' }); await sleep(150);
  const bp = b.got.find(m => m.t === 'paid'); ok(bp && bp.scrap === 8, 'battery buy-back pays 8'); ok(b.last('contracts').inv.batt === 0, 'the battery is consumed');
  b.clear(); b.send({ t: 'accept', id: 'rest_workshop_battery' }); await sleep(100); ok(b.errs().some(e => /cooldown/.test(e)), 'battery job on cooldown');
  // tutorial not finished: the board is closed
  const c = client('cccccccc33333333'); await c.open; await sleep(200);
  ok(c.last('contracts').open === false, 'board closed before A Way Out is done');
  c.send({ t: 'accept', id: 'rest_nearfield_check' }); await sleep(100); ok(c.errs().some(e => /A Way Out/.test(e)), 'accept refused before the quest is done');
  console.log(bad ? bad + ' BAD of ' + n : 'contracts ok (' + n + ' checks)');
} catch (e) { console.log('BAD ' + e.message); bad++; }
srv.kill(); process.exit(bad ? 1 : 0);
