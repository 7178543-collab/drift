// RPG core: XP table, pilot share carry, picks, cap, respec, command caps. Pure node, no browser.
import fs from 'fs'; import vm from 'vm'; import assert from 'assert';
const ctx = {}; vm.createContext(ctx);
vm.runInContext(fs.readFileSync('src/tuning.js', 'utf8') + '\n' + fs.readFileSync('src/rpg.js', 'utf8') + '\nthis.RPG = RPG; this.TUNING = TUNING;', ctx);
const { RPG, TUNING } = ctx; let n = 0; const ok = (c, m) => { assert(c, m); n++; };
// XP table from ChatGPT's proposal
const table = { 1: 0, 2: 340, 5: 2440, 10: 9540, 15: 21140, 20: 37240, 25: 57840, 30: 82940 };
for (const [L, x] of Object.entries(table)) ok(RPG.xpFor(+L) === x, 'xp for level ' + L);
ok(RPG.levelOf(339) === 1 && RPG.levelOf(340) === 2 && RPG.levelOf(1e9) === 30, 'levelOf edges');
// 36 nodes, ids unique
ok(Object.keys(RPG.NODE).length === 36, '36 nodes, got ' + Object.keys(RPG.NODE).length);
// only complete ranks are open: missile rank I is, ballistics rank I (Open Choke not wired) is not
{ const g = RPG.fresh(); g.gunner.xp = 82940; ok(RPG.canPick(g, 'tight_volley') === 'not available yet', 'unwired rank stays closed');
  ok(RPG.canPick(g, 'fast_launch') === '' && RPG.canPick(g, 'long_burn') === '', 'missile rank I open');
  RPG.pick(g, 'fast_launch'); ok(RPG.canPick(g, 'hot_pursuit') === 'not available yet', 'missile rank II closed until wired'); }
for (const id of Object.keys(RPG.NODE)) RPG.LIVE.add(id);   // the rest of this file tests the rules themselves
// pilot share carries: ten awards of 1 equals one of 10; 300 gunner XP pays 120
let a = RPG.fresh(), b = RPG.fresh();
for (let i = 0; i < 10; i++) RPG.award(a, 'gunner', 1); RPG.award(b, 'gunner', 10);
ok(a.pilot.xp === 4 && b.pilot.xp === 4 && a.shareCarry === b.shareCarry, 'share independent of award size');
let s = RPG.fresh(); RPG.award(s, 'gunner', 300); RPG.award(s, 'engineer', 150); ok(s.pilot.xp === 180, 'pilot share 40%: ' + s.pilot.xp);
RPG.award(s, 'pilot', 100); ok(s.pilot.xp === 280, 'pilot direct pays no share onto itself');
// picks: need level, rank order, one per rank, points
s = RPG.fresh(); ok(RPG.canPick(s, 'tight_volley') !== '', 'blocked below level 5');
RPG.award(s, 'gunner', 2440); ok(RPG.level(s, 'gunner') === 5 && RPG.pointsFree(s, 'gunner') === 1, 'level 5 gives 1 point');
ok(RPG.pick(s, 'tight_volley') === '' && RPG.pointsFree(s, 'gunner') === 0, 'rank I costs 1');
ok(RPG.canPick(s, 'open_choke') !== '', 'one pick per rank per branch');
ok(RPG.canPick(s, 'heavy_loads') !== '', 'rank II needs level 15');
RPG.award(s, 'gunner', 21140 - 2440); ok(RPG.level(s, 'gunner') === 15 && RPG.pointsFree(s, 'gunner') === 2, 'level 15: points 3 earned, 1 spent');
ok(RPG.pick(s, 'fast_launch') === '', 'rank I in another branch costs 1');
ok(RPG.canPick(s, 'heavy_loads') !== '', 'now only 1 point left, rank II costs 2');
// points at 30: 6 earned
RPG.award(s, 'gunner', 82940); ok(RPG.level(s, 'gunner') === 30 && RPG.pointsEarned(s, 'gunner') === 6, 'six points at 30');
// base bonus and cap
s = RPG.fresh(); RPG.award(s, 'engineer', 82940);
ok(Math.abs(RPG.bonus(s, 'cooling') - 0.058) < 1e-9, 'engineer base cooling +5.8% at 30: ' + RPG.bonus(s, 'cooling'));
RPG.pick(s, 'fast_governor'); RPG.pick(s, 'radiator_bank');
ok(Math.abs(RPG.bonus(s, 'cooling') - (0.058 + 0.17)) < 1e-9 && RPG.bonus(s, 'cooling') <= 0.25, 'radiator bank within cap');
ok(Math.abs(RPG.bonus(s, 'battHeatEff', 'power') + 0.12) < 1e-9, 'trade-off kept in full');
// cap clamps positives but never penalties
const cs = RPG.fresh(); cs.engineer.xp = 82940; cs.engineer.picks = ['radiator_bank']; TUNING.rpg.baseBonusPerLevel.engineer.cooling = 0.02;
ok(Math.abs(RPG.bonus(cs, 'cooling') - 0.25) < 1e-9, 'positive bonus capped at 25%'); TUNING.rpg.baseBonusPerLevel.engineer.cooling = 0.002;
// respec: 33% of that tree's XP, rounded down, picks cleared, other trees untouched
s = RPG.fresh(); RPG.award(s, 'gunner', 10000); RPG.pick(s, 'tight_volley'); const pil = s.pilot.xp;
const cost = RPG.respec(s, 'gunner'); ok(cost === 3300 && s.gunner.xp === 6700 && s.gunner.picks.length === 0, 'respec 33%: ' + cost);
ok(s.pilot.xp === pil, 'gunner respec leaves pilot XP alone');
ok(RPG.level(s, 'gunner') === 8 && RPG.pointsFree(s, 'gunner') === 1, 'points recalculated from the new level');
// command caps
s = RPG.fresh(); ok(RPG.commandCaps(s).drones === 0 && RPG.commandCaps(s).hangar === 2, 'level 1 caps');
RPG.award(s, 'pilot', 82940); const c = RPG.commandCaps(s); ok(c.drones === 4 && c.wing === 4 && c.hangar === 8, 'level 30 caps');
s.pilot.xp = RPG.xpFor(14); ok(RPG.commandCaps(s).drones === 1, 'level 14 still on the level 10 row');
console.log('rpg_test: ' + n + ' checks passed');
