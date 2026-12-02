// Heat rules: exposure, radiator rates, efficiency curve, sources, meltdown. Pure node.
import fs from 'fs'; import vm from 'vm'; import assert from 'assert';
const ctx = {}; vm.createContext(ctx);
vm.runInContext(fs.readFileSync('src/tuning.js', 'utf8') + '\n' + fs.readFileSync('src/heat.js', 'utf8') + '\nthis.HEAT = HEAT; this.TUNING = TUNING;', ctx);
const { HEAT, TUNING } = ctx; let n = 0; const ok = (c, m) => { assert(c, m); n++; };
const near = (a, b, e = 1e-6) => Math.abs(a - b) < e;
// open space: a 4x3 hull with a 1-cell hole inside is NOT outside; the notch on the right edge is
const filled = (x, y) => x >= 0 && x < 4 && y >= 0 && y < 3 && !(x === 1 && y === 1) && !(x === 3 && y === 1);
const out = HEAT.outsideSpace(4, 3, filled);
ok(!out(1, 1), 'enclosed hole is not outside'); ok(out(3, 1), 'notch open to the edge is outside'); ok(out(-1, 0) && out(4, 2), 'beyond the grid is outside');
// open sides: corner part has 2, edge part 1, buried part 0
ok(HEAT.openSides(0, 0, 1, 1, out) === 2, 'corner 1x1 has two open sides');
ok(HEAT.openSides(1, 0, 1, 1, out) === 1, 'top-edge 1x1 has one open side');
ok(HEAT.openSides(1, 1, 1, 1, out) === 0, 'cell inside the hull: no open side (and the hole is enclosed)');
ok(HEAT.openSides(0, 0, 2, 2, out) === 2, '2x2 at the corner: two open sides');
// radiator rates from the table: 1x1 3/s, 2x2 14/s at full exposure; exposure by open sides 0/33/66/100
ok(near(HEAT.radiatorRate(1, 3), 3) && near(HEAT.radiatorRate(4, 3), 14) && near(HEAT.radiatorRate(4, 4), 14), 'full exposure at 3+ sides');
ok(near(HEAT.radiatorRate(4, 2), 14 * 0.66) && near(HEAT.radiatorRate(1, 1), 3 * 0.33) && HEAT.radiatorRate(1, 0) === 0, 'partial exposure');
// starter fits from ChatGPT: Sparrow two 1x1 = 6/s; two 2x2 = 28/s
ok(near(HEAT.coolingOf([{ cells: 1, sides: 3 }, { cells: 1, sides: 3 }]), 6) && near(HEAT.coolingOf([{ cells: 4, sides: 3 }, { cells: 4, sides: 3 }]), 28), 'starter radiator totals');
// efficiency: 1 to the warning (180), linear to 0.5 at meltdown (360), flat after
ok(HEAT.efficiency(0) === 1 && HEAT.efficiency(180) === 1, 'full efficiency up to warning');
ok(near(HEAT.efficiency(270), 0.75) && near(HEAT.efficiency(360), 0.5) && near(HEAT.efficiency(900), 0.5), 'derate curve');
ok(HEAT.status(100) === 'ok' && HEAT.status(180) === 'warn' && HEAT.status(359) === 'warn' && HEAT.status(360) === 'melt', 'status bands');
// sources: generator energy 0.5 per unit, propulsion 0.25; shots per ChatGPT tuning
ok(near(HEAT.sourceRate(6, 8), 3 + 2), 'source rate'); ok(HEAT.shotHeat('hgun') > HEAT.shotHeat('lgun') && HEAT.shotHeat('missile') === 0, 'shot heat');
// nuclear accounting (ChatGPT, Taylor approved): unused reactor output is heat once; fuel generators keep 0.5
ok(HEAT.nuclearUnused(25, 25) === 25 && HEAT.nuclearUnused(25, 24) === 24 && HEAT.nuclearUnused(25, 0) === 0 && HEAT.nuclearUnused(25, 99) === 25, 'nuclear unused output');
ok(near(HEAT.sourceRate(0, 0, 24), 24) && near(HEAT.sourceRate(6, 0, 0), 3) && near(HEAT.sourceRate(6, 8, 10), 3 + 2 + 10), 'sourceRate with nuclear');
// stepping never goes below zero; meltdown damage 4 HP/s only at meltdown
ok(HEAT.step(1, 0, 10, 1) === 0 && near(HEAT.step(10, 5, 2, 2), 16), 'step');
ok(HEAT.meltdownDamage(359, 1) === 0 && near(HEAT.meltdownDamage(360, 0.5), 2), 'meltdown damage');
// balance sanity: Sparrow generator 6 power at full + big boost burn stays under what two radiators remove only when idle-ish
ok(HEAT.sourceRate(6, 0) < HEAT.coolingOf([{ cells: 1, sides: 3 }, { cells: 1, sides: 3 }]), 'Sparrow idle generator heat is below its starter cooling');
console.log('heat_test ok', n, 'checks');
