"""src/laws.js must compute the same as tests/laws_check.py.
Runs the JS in node for a spread of guns, rebuilds each one in Python, compares.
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
           rads: LAWS.radsToStayCool(s) }; })));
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
             ('ammo', s['ammo_kg'], j['ammo'])]
    diffs = [(k, a, b) for k, a, b in pairs if abs(a - b) > 1e-6 * max(1, abs(a))]
    tag = 'OK ' if not diffs and not j['errors'] else 'BAD'
    bad += bool(diffs or j['errors'])
    print(f"{tag} {spec['kind']} cal{spec['cal']} L{spec['len']} slug{spec['slug']}: {j['dmg']:.1f} dmg, {j['v']:.0f} m/s, "
          f"rads to stay cool {j['rads']}" + (f'  DIFFS {diffs}' if diffs else '') + (f"  ERR {j['errors']}" if j['errors'] else ''))
print('PASS' if not bad else 'FAIL')
sys.exit(1 if bad else 0)
