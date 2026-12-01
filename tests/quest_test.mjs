// The first quest's rules on the server (no FREE_WARP): order, one-time rewards, no double drive.
// Run: node tests/quest_test.mjs   Prints "BAD ..." on failure, "quest server ok" on success.
import { spawn } from 'node:child_process';
import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path';

const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'drift-q-'));
const SAVE = path.join(dir, 'players.json');
const PORT = 17000 + Math.floor(Math.random() * 1000);
let bad = 0;
const ok = (c, msg) => { if (!c) { bad++; console.log('BAD ' + msg); } };
const boot = () => { const p = spawn(process.execPath, ['server/server.js'], { env: { ...process.env, PORT, SAVE, TIME_SCALE: 0.02 }, stdio: ['ignore', 'pipe', 'inherit'] });
  return new Promise(r => p.stdout.on('data', d => { if (String(d).includes('DRIFT server')) r(p); })); };
function client(hello) {
  const ws = new WebSocket(`ws://localhost:${PORT}/ws`), c = { ws, got: [], waiters: [] };
  ws.onmessage = e => { const m = JSON.parse(e.data); c.got.push(m); c.waiters = c.waiters.filter(w => (w.f(m) ? (w.r(m), false) : true)); };
  c.send = o => ws.send(JSON.stringify(o));
  c.wait = (f, ms = 3000) => { const hit = c.got.find(f); if (hit) { c.got.splice(c.got.indexOf(hit), 1); return Promise.resolve(hit); }
    return new Promise((r, j) => { c.waiters.push({ f, r: m => { c.got.splice(c.got.indexOf(m), 1); r(m); } }); setTimeout(() => j(new Error('timeout waiting')), ms); }); };
  c.open = new Promise(r => (ws.onopen = () => { c.send({ t: 'hello', ...hello }); r(); }));
  return c;
}
const step = (c, n) => c.wait(m => m.t === 'quest' && m.step === n);
const err = c => c.wait(m => m.t === 'err');
const sleep = ms => new Promise(r => setTimeout(r, ms));
const SPARROW = { hull: 'bay', parts: [{ t: 'drive', x: 0, y: 0 }] };
const FITTED = { hull: 'bay', parts: [{ t: 'drive', x: 0, y: 0 }, { t: 'warpS', x: 4, y: 0 }] };

let srv = await boot();
try {
  const a = client({ name: 'A' }); await a.open;
  ok((await step(a, 0)).title === 'A Way Out', 'quest starts at step 1 with its title');
  a.send({ t: 'ship', name: 'Sparrow S', mass: 151, warpCap: 0, design: SPARROW });
  await step(a, 1);
  // can't skip ahead
  a.send({ t: 'fabricate', recipe: 'tutorial_warpS' });
  ok(/bring the battery/.test((await err(a)).err), 'no fabricate before the parts are home');
  a.send({ t: 'ship', name: 'Cheat', mass: 159, warpCap: 250, design: FITTED });
  a.send({ t: 'warp', to: 'rest_nearfield_iron' });
  ok(/finish A Way Out/.test((await err(a)).err), 'no warp before the quest says so, even with a drive in the design');
  a.send({ t: 'salvaged', part: 'batt' }); await sleep(100);
  ok(!a.got.some(m => m.t === 'quest' && m.step === 2), 'salvage before stopping at the tender does not count');
  // step 2: fly past fast (no), then stop alongside (yes)
  a.send({ t: 'pos', x: 105, y: 40, a: 0, vx: 5, vy: 0 }); await sleep(100);
  ok(!a.got.some(m => m.t === 'quest' && m.step === 2), 'flying past at speed does not count');
  a.send({ t: 'pos', x: 98, y: 40, a: 0, vx: 0.2, vy: 0 });
  await step(a, 2);
  a.send({ t: 'salvaged', part: 'lgun' });
  a.send({ t: 'salvaged', part: 'batt' });
  ok((await a.wait(m => m.t === 'quest' && m.step === 2 && m.cut.batt)).cut.lgun === undefined, 'only the battery and fuel tank count');
  a.send({ t: 'salvaged', part: 'tank' });
  await step(a, 3);
  a.send({ t: 'bank', parts: ['batt', 'tank', 'tank', 'lgun'] });
  const q4 = await step(a, 4);
  ok(q4.scrap === 7 && q4.inv.batt === 1 && q4.inv.tank === 1, 'banked: 7 scrap, one battery, one tank ' + JSON.stringify(q4.inv) + ' ' + q4.scrap);
  a.send({ t: 'bank', parts: ['batt', 'tank'] }); await sleep(100);
  a.send({ t: 'fabricate', recipe: 'tutorial_warpS' });
  ok((await a.wait(m => m.t === 'built')).part === 'warpS', 'fabricated one warpS');
  // the cheat design above already carries one warpS: building it finishes the fit step too
  const q6 = await step(a, 6);
  ok(q6.scrap === 0 && !q6.inv.batt && !q6.inv.tank && q6.inv.warpS === 1, 'recipe consumed batt + tank + 7 scrap: ' + JSON.stringify(q6.inv));
  a.send({ t: 'fabricate', recipe: 'tutorial_warpS' });
  ok(/already built/.test((await err(a)).err), 'no second drive');
  // two drives in the design but only one built
  a.send({ t: 'ship', name: 'Two', mass: 167, warpCap: 250, design: { hull: 'bay', parts: [...FITTED.parts, { t: 'warpS', x: 5, y: 0 }] } });
  a.send({ t: 'warp', to: 'rest_nearfield_iron' });
  ok(/haven’t built/.test((await err(a)).err), 'a second unbuilt warpS is refused');
  a.send({ t: 'ship', name: 'Sparrow S', mass: 159, warpCap: 250, design: FITTED });
  a.send({ t: 'warp', to: 'rest_nearfield_iron' });
  const done = await a.wait(m => m.t === 'quest' && m.done, 5000);
  ok(done.step === 7, 'quest done on arriving at Nearfield Iron');
  ok(await a.wait(m => m.t === 'room' && m.place === 'rest_nearfield_iron'), 'arrived');

  // a second pilot can't use A's progress; restart keeps A's
  const b = client({ name: 'B' }); await b.open;
  await step(b, 0);
  b.send({ t: 'ship', name: 'S', mass: 151, warpCap: 0, design: SPARROW }); await step(b, 1);
  b.send({ t: 'bank', parts: ['batt', 'tank'] }); await sleep(100);
  ok(!b.got.some(m => m.t === 'quest' && m.step > 1), 'B cannot bank parts it never cut');
  a.ws.close(); b.ws.close(); await sleep(400);
  srv.kill(); await sleep(200); srv = await boot();
  const saved = JSON.parse(fs.readFileSync(SAVE, 'utf8'));
  const A = Object.values(saved).find(x => x.name === 'A');
  ok(A && A.quest.done && A.inv.warpS === 1 && A.quest.paid, 'saved: quest done, one drive, paid once');
  const a2 = client({ token: A.token }); await a2.open;
  ok((await a2.wait(m => m.t === 'quest')).done, 'quest still done after a restart');
  a2.ws.close();
} catch (e) { bad++; console.log('BAD ' + e.message); }
srv.kill();
fs.rmSync(dir, { recursive: true, force: true });
console.log(bad ? `quest server: ${bad} BAD` : 'quest server ok');
process.exit(bad ? 1 : 0);
