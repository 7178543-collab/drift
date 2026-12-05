// Browser smoke test: every screen loads, builder places + undoes, flight moves, stress runs. No console errors.
// Run: npm run test:ui   (needs Playwright + Chromium: npm i -D playwright && npx playwright install chromium)
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
let chromium;
try { ({ chromium } = await import('playwright')); }
catch { try { ({ chromium } = createRequire(import.meta.url)('playwright')); } catch { console.log('SKIP: playwright not installed'); process.exit(0); } }

const types = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css' };
const srv = http.createServer((q, r) => {
  let p = path.join(root, decodeURIComponent(q.url.split('?')[0]));
  if (!p.startsWith(root)) { r.writeHead(403); return r.end(); }
  if (p.endsWith(path.sep)) p += 'index.html';
  fs.readFile(p, (e, d) => { if (e) { r.writeHead(404); r.end(); } else { r.writeHead(200, { 'content-type': types[path.extname(p)] || 'application/octet-stream' }); r.end(d); } });
});
await new Promise(res => srv.listen(0, res));
const url = `http://localhost:${srv.address().port}/index.html`;
const fails = [], errs = [];
const check = (ok, msg) => { console.log((ok ? 'ok   ' : 'FAIL ') + msg); if (!ok) fails.push(msg); };

const b = await chromium.launch();
for (const [name, opts] of [['desktop', { viewport: { width: 1280, height: 760 } }], ['phone landscape', { viewport: { width: 844, height: 390 }, hasTouch: true }]]) {
  const p = await b.newPage(opts);
  p.on('pageerror', e => errs.push(`${name}: ${e.message}`));
  p.on('console', m => { if (m.type() === 'error') errs.push(`${name}: ${m.text()}`); });
  await p.goto(url); await p.waitForTimeout(400);
  check(await p.locator('#hangar .card').count() >= 4, `${name}: hangar shows the stock ships`);

  await p.click('#rail [data-go=builder]'); await p.waitForTimeout(400);
  const parts = () => p.evaluate(async () => (await import('./app/builder.js'))._state.d.parts.length);
  const n0 = await parts();
  await p.click('.pitem:nth-child(2)');
  const box = await p.locator('#b-cv').boundingBox();
  await p.mouse.click(box.x + 30, box.y + box.height / 2);
  const n1 = await parts();
  await p.click('#b-undo');
  check(n1 === n0 + 1 && await parts() === n0, `${name}: builder places a part and undo removes it`);

  await p.click('#rail [data-go=test]'); await p.waitForTimeout(500);
  const pos = () => p.evaluate(async () => { const { me } = (await import('./app/fly.js'))._state(); return [me.x, me.a]; });
  const [x0] = await pos();
  await p.keyboard.down('w'); await p.waitForTimeout(1200); await p.keyboard.up('w');
  const [x1] = await pos();
  check(x1 - x0 > 5, `${name}: W thrusts the ship forward (${(x1 - x0).toFixed(0)} m)`);
  await p.keyboard.down('d'); await p.waitForTimeout(800); await p.keyboard.up('d');
  const [, a1] = await pos();
  check(Math.abs(a1) > 0.2, `${name}: D turns the ship (${a1.toFixed(2)} rad)`);

  await p.click('#rail [data-go=stress]'); await p.waitForTimeout(200);
  await p.click('[data-n="10"]'); await p.click('[data-a=start]'); await p.waitForTimeout(3000);
  const st = await p.evaluate(async () => (await import('./app/stress.js'))._state());
  check(st.world && st.world.ships.length >= 10 && st.stats.avg > 0, `${name}: stress test runs (${st.stats.avg.toFixed(0)} fps here)`);
  await p.click('[data-a=stop]');
  check(await p.locator('.result pre').count() === 1, `${name}: stress result appears`);
  await p.click('#rail [data-go=settings]'); await p.waitForTimeout(200);
  await p.close();
}
await b.close(); srv.close();
check(errs.length === 0, 'no console errors' + (errs.length ? ':\n  ' + errs.join('\n  ') : ''));
process.exit(fails.length ? 1 : 0);
