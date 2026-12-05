// Strict rules tests (Taylor 4.6: "Yes, strict"). Run: npm test  (node --test, no installs needed).
// Each test pins one rule from the v2 questionnaire so tuning can't quietly break it.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { analyze, encodeDesign, decodeDesign } from '../engine/ship.js';
import { World, stressWorld } from '../engine/sim.js';
import { weaponStats, shieldShape } from '../engine/weapons.js';
import { STOCK } from '../engine/stock.js';
import { TUNING, PARTS } from '../engine/data.js';

const P = (t, x, y, r = 0, extra = {}) => ({ t, x, y, r, tier: 1, s: {}, g: 1, ...extra });
const near = (a, b, eps = 1e-6) => Math.abs(a - b) <= eps;

test('every stock ship is valid: no overlaps, everything attached, forward thrust', () => {
  for (const [k, f] of Object.entries(STOCK)) {
    const L = analyze(f());
    assert.equal(L.overlap.size, 0, k + ' has overlapping parts');
    assert.ok(!L.problems.some(p => /Not attached/.test(p)), k + ' has loose parts');
    if (k !== 'dummy') assert.ok(L.thrustFwd > 0, k + ' has no forward thrust');
  }
});

test('station brick matches the bake-off spec: 20 x 15, 300 blocks', () => {
  const L = analyze(STOCK.stationBrick());
  const { minX, minY, maxX, maxY } = L.bounds;
  assert.equal(maxX - minX + 1, 20); assert.equal(maxY - minY + 1, 15);
  assert.equal(L.cells.size + L.fill.length, 300);
});

test('hull auto-fills enclosed gaps, not open notches', () => {
  const parts = [];
  for (let x = 0; x < 3; x++) for (let y = 0; y < 3; y++) if (!(x === 1 && y === 1)) parts.push(P('hull', x, y));
  const L = analyze({ parts });
  assert.deepEqual(L.fill, [[1, 1]]);
  const notch = analyze({ parts: parts.filter(p => !(p.x === 1 && p.y === 0)) });
  assert.equal(notch.fill.length, 0);
});

test('thrusters need a clear exhaust lane', () => {
  const clear = analyze({ parts: [P('pod', 1, 0), P('drive', 0, 0, 0)] });
  assert.equal(clear.thrusters[0].ok, true);
  const boxed = analyze({ parts: [P('hull', -2, 0), P('hull', -1, 0), P('drive', 0, 0, 0), P('pod', 1, 0)] });
  assert.equal(boxed.thrusters[0].ok, false);
  assert.ok(boxed.problems.some(p => /boxed in/.test(p)));
  // a gap still counts as blocked: the lane runs to open space
  const gap = analyze({ parts: [P('hull', -3, 0), P('drive', 0, 0, 0), P('pod', 1, 0), P('hull', -3, 1), P('hull', -2, 1), P('hull', -1, 1), P('hull', 0, 1)] });
  assert.equal(gap.thrusters[0].ok, false);
});

test('radiator efficiency by open sides: 1, 4/3, 5/3, 2 (Taylor 6.4)', () => {
  const eff = parts => analyze({ parts }).radiators[0];
  assert.ok(near(eff([P('radP', 0, 0)]).eff, 2));                                         // 4 open
  assert.ok(near(eff([P('radP', 0, 0), P('hull', -1, 0)]).eff, 5 / 3));                  // 3 open
  assert.ok(near(eff([P('radP', 0, 0), P('hull', -1, 0), P('hull', 1, 0)]).eff, 4 / 3)); // 2 open
  assert.ok(near(eff([P('radP', 0, 0), P('hull', -1, 0), P('hull', 1, 0), P('hull', 0, -1)]).eff, 1)); // 1 open
  const base = PARTS.radP.cool;
  assert.ok(near(eff([P('radP', 0, 0)]).cool, base * 2));
});

test('guns cannot shoot through their own hull', () => {
  const open = analyze({ parts: [P('pod', 0, 0), P('gunF', 1, 0, 0)] });
  assert.equal(open.weapons[0].open, 1);
  const blocked = analyze({ parts: [P('pod', 0, 0), P('gunF', 1, 0, 0), P('hull', 2, 0)] });
  assert.equal(blocked.weapons[0].open, 0);
  assert.ok(blocked.problems.some(p => /no line of fire/.test(p)));
  // a turret on top of a long ship sees up but not through the ship below it
  const parts = [P('pod', 0, 1), P('gunL', 0, 0)]; for (let x = 1; x < 6; x++) parts.push(P('hull', x, 1));
  const t = analyze({ parts }).weapons[0];
  const n = t.arc.length;
  assert.equal(t.arc[Math.round(n * 0.75) % n], 1);   // straight "up" (-y) is open
  assert.equal(t.arc[Math.round(n * 0.25) % n], 0);   // straight "down" (+y) is the pod
});

test('cut-off sections split away as wrecks; the pod side stays the ship', () => {
  const w = new World();
  const s = w.add({ parts: [P('pod', 0, 0), P('hull', 1, 0), P('hull', 2, 0), P('gunL', 3, 0)] });
  const hullIdx = s.design.parts.findIndex(p => p.t === 'hull' && p.x === 1);
  w.hurtPart(s, hullIdx, 1e9, 'kinetic', null);
  w.step();
  const wrecks = w.ships.filter(x => x.wreck);
  assert.equal(wrecks.length, 1);
  assert.deepEqual(wrecks[0].design.parts.map(p => p.t).sort(), ['gunL', 'hull']);
  assert.equal(s.L.cells.size, 1);                         // just the pod left
  assert.equal(s.L.weapons.length, 0);
});

test('ships never die: losing guns and thrust means disabled, not deleted', () => {
  const w = new World();
  const s = w.add({ parts: [P('pod', 1, 0), P('drive', 0, 0), P('gunL', 2, 0)] });
  for (let i = 0; i < s.design.parts.length; i++) if (s.design.parts[i].t !== 'pod') w.hurtPart(s, i, 1e9, 'kinetic', null);
  w.step();
  assert.ok(w.ships.includes(s));
  assert.equal(s.disabled, true);
});

function shieldShip() {
  const w = new World();
  const s = w.add({ parts: [P('pod', 0, 0), P('reactor', 1, 0), P('shield', 2, 0), P('reactor', 0, 1)] });
  s.L.shieldHp = 100; s.L.shieldRegen = 10; s.shield = 100;
  return { w, s };
}

test('shield: 100 HP, +10/s regen vs 9 dps never drops below 91 (Taylor 9.2)', () => {
  const { w, s } = shieldShip();
  let low = 100;
  for (let i = 0; i < 30 * 20; i++) {
    w.damageAt(s, { shield: true, x: 0, y: 0 }, 9 * w.dt, 'missile', null);   // missile = 1.0 vs shield
    w.step();
    low = Math.min(low, s.shield);
  }
  assert.ok(low >= 91 - 1e-9, 'shield fell to ' + low);
  assert.equal(s.shieldBroken, false);
});

test('shield: one pool, breaks at 0 and stays down until 4 s with no hits', () => {
  const { w, s } = shieldShip();
  w.damageAt(s, { shield: true, x: 0, y: 0 }, 1000, 'missile', null);
  assert.equal(s.shield, 0); assert.equal(s.shieldBroken, true); assert.equal(s.shieldUp, false);
  for (let i = 0; i < 30 * 3.5; i++) w.step();
  assert.equal(s.shield, 0, 'regenerated too early');
  w.damageAt(s, { shield: true, x: 0, y: 0 }, 1, 'missile', null);      // a hit resets the 4 s clock
  for (let i = 0; i < 30 * 3.5; i++) w.step();
  assert.equal(s.shield, 0);
  for (let i = 0; i < 30 * 1; i++) w.step();
  assert.ok(s.shield > 0 && !s.shieldBroken);
});

test('shield slider: further out means thinner', () => {
  const a = shieldShape({ distHp: -1 }), b = shieldShape({ distHp: 1 });
  assert.ok(b.dist > a.dist && b.hpMul < a.hpMul);
  assert.equal(shieldShape({}).dist, TUNING.shieldBaseDist);
});

test('damage matrix: lasers strong vs shields, kinetic strong vs armour, blast ignores shields', () => {
  const M = TUNING.dmgMult;
  assert.ok(M.laser.shield > M.kinetic.shield);
  assert.ok(M.kinetic.armor > M.laser.armor);
  assert.equal(M.blast.shield, 0);
  const w = new World();
  const s = w.add({ parts: [P('pod', 0, 0), P('armorH', 1, 0)] });
  const i = 1, hp0 = s.hp[i];
  w.hurtPart(s, i, 10, 'laser', null);
  assert.ok(near(hp0 - s.hp[i], 10 * M.laser.armor));
  const hp1 = s.hp[i];
  w.hurtPart(s, i, 10, 'kinetic', null);
  assert.ok(near(hp1 - s.hp[i], 10 * M.kinetic.armor));
});

test('missile blast reaches blocks inside a shield', () => {
  const w = new World();
  const s = w.add({ parts: [P('pod', 0, 0), P('reactor', 1, 0), P('shield', 2, 0), P('hull', 3, 0)] });
  s.shield = s.L.shieldHp;
  const before = s.hp.reduce((a, b) => a + b, 0);
  const [hx, hy] = s.toWorld(5 * 10, 0.5 * 10);
  w.explode({ ship: s, shield: true, x: hx, y: hy, gx: 4.6, gy: 0.5 }, { dmg: 100, blast: 3, owner: null });
  const after = s.hp.reduce((a, b) => a + b, 0);
  assert.ok(after < before, 'no block damage through the shield');
});

test('warp charge = drive rate minus enemy blockers in range (10 - 3 = 7; 10 vs 11 goes nowhere)', () => {
  const w = new World();
  const me = w.add({ parts: [P('pod', 0, 0), P('warp', 1, 0), P('reactor', 2, 0)] }, { side: 0 });
  assert.equal(me.L.warpRate, 10);
  const foe = w.add({ parts: [P('pod', 0, 0), P('antiwarp', 1, 0), P('reactor', 2, 0)] }, { side: 1, x: 500 });
  assert.equal(w.warpChargeRate(me), 7);
  foe.x = 999999;                                   // out of range
  assert.equal(w.warpChargeRate(me), 10);
  foe.x = 500; foe.L.antiWarp = 11;
  assert.equal(w.warpChargeRate(me), -1);
  me.warp.on = true;
  for (let i = 0; i < 90; i++) w.step();
  assert.equal(me.warp.charge, 0); assert.equal(me.warp.active, false);
});

test('warp: hull hits drain the charge, shield hits do not', () => {
  const w = new World();
  const s = w.add({ parts: [P('pod', 0, 0), P('warp', 1, 0), P('reactor', 2, 0), P('hull', 3, 0)] });
  s.warp.on = true; s.warp.charge = 50;
  w.damageAt(s, { shield: true, x: 0, y: 0 }, 20, 'missile', null);
  assert.equal(s.warp.charge, 50);
  w.hurtPart(s, 3, 10, 'kinetic', null);
  assert.ok(near(s.warp.charge, 50 - 10 * TUNING.warpHitDrain));
});

test('power priority: short supply feeds systems in order', () => {
  const w = new World();
  const s = w.add({ parts: [P('pod', 0, 0), P('hull', 1, 0)] });
  s.L.shieldHp = 100; s.shield = 50;
  s.L.power = { supply: 10, solar: 0, gen: 0, store: 0, rate: 0, demandShield: 8, demandRad: 5, demandUtil: 0 };
  w.power(s, w.dt);
  assert.equal(s.powerFrac.shields, 1);
  assert.ok(near(s.powerFrac.radiators, 2 / 5));
  s.powerOrder = ['radiators', 'shields', 'weapons', 'utility'];
  w.power(s, w.dt);
  assert.equal(s.powerFrac.radiators, 1);
  assert.ok(near(s.powerFrac.shields, 5 / 8));
  s.powerOn.radiators = false;                      // mode switch: radiators off frees power
  w.power(s, w.dt);
  assert.equal(s.powerFrac.shields, 1);
});

test('weapon sliders reshape a gun but keep damage per second inside a tier', () => {
  for (const type of ['gunL', 'gunH', 'gunF', 'rail', 'missile']) {
    const base = weaponStats(type, 1, {});
    for (const hr of [-1, 0, 1]) for (const ba of [-1, 0, 1]) {
      const st = weaponStats(type, 1, { heatRate: hr, burstAcc: ba });
      assert.ok(near(st.dmg * st.rate * st.burst, base.dps, 1e-9), `${type} hr${hr} ba${ba}`);
    }
    const far = weaponStats(type, 1, { rangeDmg: 1 });
    assert.ok(far.range > base.range && far.dps < base.dps && far.dps >= base.dps * 0.85 - 1e-9);
  }
  // fast fire costs heat; big bursts cost accuracy
  assert.ok(weaponStats('gunL', 1, { heatRate: 1 }).heatPerShot * weaponStats('gunL', 1, { heatRate: 1 }).rate > weaponStats('gunL', 1, {}).heatPerShot * weaponStats('gunL', 1, {}).rate);
  assert.ok(weaponStats('gunL', 1, { burstAcc: 1 }).spread > weaponStats('gunL', 1, {}).spread);
});

test('tiers follow 1, 2, 3, 9, 10', () => {
  assert.deepEqual([1, 2, 3, 4, 5].map(t => weaponStats('gunL', t, {}).dps / weaponStats('gunL', 1, {}).dps), [1, 2, 3, 9, 10]);
});

test('share codes round-trip', () => {
  const d = STOCK.starterFighter(); d.parts[0].s = { rangeDmg: 0.5 }; d.parts[0].tier = 3;
  const back = decodeDesign(encodeDesign(d));
  assert.equal(back.name, d.name);
  assert.deepEqual(back.parts.map(p => [p.t, p.x, p.y, p.r, p.tier, p.g]), d.parts.map(p => [p.t, p.x, p.y, p.r, p.tier, p.g]));
  assert.deepEqual(back.parts[0].s, { rangeDmg: 0.5 });
  assert.throws(() => decodeDesign('nope'));
});

test('stress scenario is deterministic for a seed', () => {
  const run = () => { const w = stressWorld(STOCK.stationBrick, 10, 42); for (let i = 0; i < 30 * 40; i++) w.step(); return { s: w.summary(), b: w.blockCount(), n: w.ships.length, p: w.ships.slice(0, 5).map(s => [s.x.toFixed(3), s.y.toFixed(3)]) }; };
  assert.deepEqual(run(), run());
});

test('stress scenario: 50 bricks actually fight and the sim stays fast', () => {
  const w = stressWorld(STOCK.stationBrick, 50, 42);
  let tot = 0;
  for (let i = 0; i < 30 * 60; i++) { w.step(); tot += w.perf.simMs; }
  assert.ok(w.blockCount() < 15000, 'no blocks destroyed in 60 s');
  assert.ok(tot / (30 * 60) < 8, 'average sim tick too slow: ' + (tot / 1800).toFixed(2) + ' ms');
});
