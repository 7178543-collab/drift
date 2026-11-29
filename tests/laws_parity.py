"""src/laws.js must compute the same as tests/laws_check.py (draft 3.2).
Runs the JS in node for a spread of guns, rebuilds each one in Python, compares.
Also compiles the gun designer's stock placed layouts both ways, and checks rail cadence under low power.
Run: python3 tests/laws_parity.py"""
import json, os, subprocess, sys
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0, os.path.join(ROOT, 'tests'))
import laws_check as P

SPECS = [
    dict(kind='chem', cal=1, len=4, slug=5.1, charge=0.928, caps=1, rad=1, round='slug'),
    dict(kind='chem', cal=2, len=10, slug=23.2, charge=8.17, caps=1, rad=9, round='slug'),
    dict(kind='chem', cal=3, len=13, slug=270, charge=29.7, caps=1, rad=32, round='slug'),
    dict(kind='chem', cal=1, len=12, slug=0.4, charge=1.1, caps=1, rad=0, round='ap'),
    dict(kind='chem', cal=2, len=20, slug=5, charge=4, caps=1, rad=3, round='slug'),
    dict(kind='rail', cal=1, len=32, slug=9.73, charge=0, caps=15, rad=0, round='slug'),
    dict(kind='rail', cal=1, len=32, slug=9.73, charge=0, caps=30, rad=4, round='slug'),
    dict(kind='rail', cal=2, len=20, slug=40, charge=0, caps=25, rad=10, round='ap'),
]
js = """
require(process.argv[1]);
const specs = JSON.parse(process.argv[2]);
console.log(JSON.stringify(specs.map(s => { const g = LAWS.compile(s);
  return { parts: g.parts, w: g.w, h: g.h, dmg: g.dmg, v: g.v, every: g.every, power: g.power, mass: g.mass,
           range: g.range, heat: g.heatPerS, cool: g.cool, pen_hp: g.penHp, ammo: g.ammoKg, errors: g.errors,
           rads: LAWS.radsToStayCool(s), sig: g.sig, acc: g.acc, heat_cap: g.heatCap, edges: g.edges, mag: g.magShots }; })));
"""
out = subprocess.run(['node', '-e', js, os.path.join(ROOT, 'src', 'laws.js'), json.dumps(SPECS)],
                     capture_output=True, text=True, check=True).stdout
res = json.loads(out)
bad = 0
for spec, j in zip(SPECS, res):
    bp = dict(name=str(spec), kind=spec['kind'], w=j['w'], h=j['h'], bore=spec['cal'], slug_kg=spec['slug'],
              charge_kg=spec['charge'], parts=j['parts'])
    s = P.compile_gun(bp, spec['round'])
    pairs = [('dmg', s['dmg'], j['dmg']), ('v', s['v'], j['v']), ('every', s['every'], j['every']),
             ('power', s['power'], j['power']), ('mass', s['mass'], j['mass']), ('range', s['range_tiles'], j['range']),
             ('heat', s['heat_per_s'], j['heat']), ('cool', s['cool'], j['cool']), ('pen_hp', s['pen_hp'], j['pen_hp']),
             ('ammo', s['ammo_kg'], j['ammo']), ('sig', s['sig'], j['sig']), ('acc', s['acc'], j['acc']),
             ('heat_cap', s['heat_cap'], j['heat_cap']), ('edges', s['edges'], j['edges']), ('mag', s['mag_shots'], j['mag'])]
    diffs = [(k, a, b) for k, a, b in pairs if abs(a - b) > 1e-6 * max(1, abs(a))]
    tag = 'OK ' if not diffs and not j['errors'] else 'BAD'
    bad += bool(diffs or j['errors'])
    print(f"{tag} {spec['kind']} cal{spec['cal']} L{spec['len']} slug{spec['slug']}: {j['dmg']:.1f} dmg, {j['v']:.0f} m/s, "
          f"rads to stay cool {j['rads']}" + (f'  DIFFS {diffs}' if diffs else '') + (f"  ERR {j['errors']}" if j['errors'] else ''))

# the gun designer's stock layouts, placed cell by cell
js2 = """
require(process.argv[1]);
const out = {};
for (const [k, S] of Object.entries(LAWS.STOCK)) { const lay = S.layout(), g = LAWS.compileLayout(lay, S.round);
  out[k] = { cells: lay.cells, kind: g.spec.kind, slug: g.spec.slug, charge: g.spec.charge || 0, dmg: g.dmg, every: g.every, mass: g.mass,
             sig: g.sig, acc: g.acc, cool: g.cool, heat_cap: g.heatCap, mag: g.magShots, errors: g.errors,
             low: LAWS.compileLayout(lay, S.round, 3.75).every }; }
const light = LAWS.compileLayout(LAWS.STOCK.rail.layout(), { type: 'slug', slug: 0.001, powder: 1 });
out.light_rail_rejected = light.errors.some(e => /too light/.test(e));
let st = { phase: 'load', stored: 0 }, fired = [];
st = LAWS.railTick('load', 0, 30, 7.5, 7.5, 0, true);
for (const p of [7.5, 0, 3.75, 7.5, 7.5, 3.75]) { st = LAWS.railTick(st.phase, st.stored, 30, 7.5, p, 0, false); fired.push(st.fired); }
out.rail_tick = fired;
console.log(JSON.stringify(out));
"""
res2 = json.loads(subprocess.run(['node', '-e', js2, os.path.join(ROOT, 'src', 'laws.js')], capture_output=True, text=True, check=True).stdout)
for k in ('lgun', 'hgun', 'rail'):
    j = res2[k]
    cells = {tuple(map(int, c.split(','))): t for c, t in j['cells'].items()}
    s = P.compile_layout(cells, j['kind'], j['slug'], j['charge'])
    pairs = [('dmg', s['dmg'], j['dmg']), ('every', s['every'], j['every']), ('mass', s['mass'], j['mass']),
             ('acc', s['acc'], j['acc']), ('cool', s['cool'], j['cool']), ('heat_cap', s['heat_cap'], j['heat_cap']),
             ('mag', s['mag_shots'], j['mag'])]
    if s['sig'] is None or j['sig'] is None: pairs.append(('sig', 0 if s['sig'] is None else 1, 0 if j['sig'] is None else 1))
    else: pairs.append(('sig', s['sig'], j['sig']))
    diffs = [(n, a, b) for n, a, b in pairs if abs(a - b) > 1e-6 * max(1, abs(a))]
    bad += bool(diffs or j['errors'])
    print(('OK ' if not diffs and not j['errors'] else 'BAD') + f" placed stock {k}: {j['dmg']:.1f} dmg / {j['every']} s, cool {j['cool']:.2f}"
          + (f'  DIFFS {diffs}' if diffs else '') + (f"  ERR {j['errors']}" if j['errors'] else ''))
low = P.compile_layout({tuple(map(int, c.split(','))): t for c, t in res2['rail']['cells'].items()}, 'rail', res2['rail']['slug'], 0, ship_power=3.75)['every']
ok = res2['rail']['low'] == low == 9
bad += not ok; print(('OK ' if ok else 'BAD') + f" stock rail at half charge power: {res2['rail']['low']} ticks (Python {low})")
ok = res2['light_rail_rejected']; bad += not ok; print(('OK ' if ok else 'BAD') + ' 0.001 kg rail slug rejected in the designer')
ok = res2['rail_tick'] == [False] * 5 + [True]; bad += not ok; print(('OK ' if ok else 'BAD') + ' rail loads, pauses without power, fires on the sixth tick')
print('PASS' if not bad else 'FAIL')
sys.exit(1 if bad else 0)
