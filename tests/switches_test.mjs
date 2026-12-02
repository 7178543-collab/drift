// Block switches and heat sinks: pure rules (src/switches.js, HEAT.stepSinks). Run: node tests/switches_test.mjs
import fs from 'fs'; import vm from 'vm'; import assert from 'assert';
const ctx = {}; vm.createContext(ctx);
vm.runInContext(['src/tuning.js', 'src/heat.js', 'src/switches.js'].map(f => fs.readFileSync(f, 'utf8')).join('\n') + '\nthis.HEAT = HEAT; this.TUNING = TUNING; this.SWITCH = SWITCH;', ctx);
const { HEAT, TUNING, SWITCH } = ctx; let n = 0; const ok = (c, m) => { assert(c, m); n++; };
const near = (a, b, e = 1e-6) => Math.abs(a - b) < e;
// switches
const sh = { t: 'shield' };
ok(SWITCH.ready(sh) && !SWITCH.spooling(sh), 'a new block starts Ready');
ok(SWITCH.ready({ t: 'cargo' }) && !SWITCH.can('cargo'), 'non-switchable parts are always ready');
SWITCH.set([sh], false); ok(!SWITCH.ready(sh), 'switching off stops it at once');
ok(SWITCH.spooling(sh) && SWITCH.spoolDraw(sh) === 3, 'spooling down draws its start power');
SWITCH.step(sh, 1, true); ok(SWITCH.level(sh) === 0 && SWITCH.state([sh]) === 'off', 'shield is off after 1 s');
SWITCH.set([sh], true); SWITCH.step(sh, 1, true); ok(near(SWITCH.level(sh), 0.5) && !SWITCH.ready(sh) && SWITCH.state([sh]) === 'starting 50%', 'half spooled after 1 of 2 s');
SWITCH.step(sh, 1, false); ok(near(SWITCH.level(sh), 0.5), 'spool-up pauses without power');
SWITCH.step(sh, 1, true); ok(SWITCH.ready(sh) && SWITCH.spoolDraw(sh) === 0, 'Ready after 2 s, no spool draw');
const lg = { t: 'lgun' }; SWITCH.set([lg], false); ok(SWITCH.level(lg) === 0, 'down 0 = instant off'); SWITCH.set([lg], true); ok(!SWITCH.ready(lg), 'off-then-on still pays the spool-up');
const rd = { t: 'radar' }, rd2 = { t: 'radar' }; SWITCH.set([rd], false); ok(SWITCH.state([rd, rd2]) === 'mixed', 'mixed group');
ok(near(SWITCH.heatOfDraw(9), 0.9), 'heat per draw 0.1 (shieldL 9 -> 0.9)');
for (const [t, s] of Object.entries(TUNING.switches.blocks)) ok(s.up >= 0 && s.down >= 0 && s.start >= 0, t + ' has sane times');
// sinks: 10 surplus, small sink takes 8/s for 7.5 s and leaks 2/s
let sinks = [{ cells: 1, stored: 0 }], h = 0;
h = HEAT.stepSinks(h, 10, 0, sinks, 1); ok(near(sinks[0].stored, 8) && near(h, 2), 'small sink takes 8 of 10, ship gets 2');
for (let i = 0; i < 7; i++) h = HEAT.stepSinks(h, 10, 0, sinks, 1);
ok(near(sinks[0].stored, 60) && near(h, 20), 'small sink full at 60 after 7.5 s worth');
h = HEAT.stepSinks(h, 10, 0, sinks, 1); ok(near(h, 30), 'full sink passes everything to the ship');
// no drain while the ship is hot; drain at release rate once cold
h = HEAT.stepSinks(h, 0, 5, sinks, 1); ok(near(h, 25) && near(sinks[0].stored, 60), 'ship cools first, sink holds');
h = 0; h = HEAT.stepSinks(h, 0, 5, sinks, 1); ok(h === 0 && near(sinks[0].stored, 58), 'cold ship: sink drains at 2/s');
h = HEAT.stepSinks(1, 0, 5, sinks, 1); ok(h === 0 && near(sinks[0].stored, 56), 'spare after cooling the ship drains the sink');
const big = [{ cells: 4, stored: 0 }]; let hb = 0; for (let i = 0; i < 18; i++) hb = HEAT.stepSinks(hb, 10, 0, big, 1);
ok(near(big[0].stored, 180) && near(hb, 0), 'large sink takes the full 10/s for 18 s');
ok(near(HEAT.stepSinks(50, 3, 5, [], 1), HEAT.step(50, 3, 5, 1)) && near(HEAT.stepSinks(5, 10, 3, [], 1), HEAT.step(5, 10, 3, 1)), 'no sinks = old step');
console.log('switches_test: ' + n + ' checks OK');
