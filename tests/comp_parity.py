"""src/laws.js compileComponent must match tests/laws_check.py compile_component (draft 3.4, section 5).
Random layouts per family, plus the stock ones, plus blocked sides and partial sunlight. Run: python3 tests/comp_parity.py"""
import json, os, random, subprocess, sys
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0, os.path.join(ROOT, 'tests'))
import laws_check as P
random.seed(7)
cases = []
for kind, types in P.COMPONENT_TYPES.items():
    cases.append(dict(kind=kind, cells={f'{x},{y}': t for (x, y), t in P.stock_component(kind).items()}, sides=None, sun=1))
    for i in range(25):
        w, h = random.randint(2, 10), random.randint(2, 10)
        pool = list(types) + ['rad', 'frame']
        cells = {}
        for y in range(h):
            for x in range(w):
                if random.random() < 0.8: cells[f'{x},{y}'] = random.choice(pool)
        sides = None if i % 3 else random.sample(['left', 'right', 'up', 'down'], random.randint(0, 3))
        cases.append(dict(kind=kind, cells=cells, sides=sides, sun=round(random.random(), 2) if kind == 'solar' else 1))
js = """require(process.argv[1]); const cs = JSON.parse(process.argv[2]);
console.log(JSON.stringify(cs.map(c => { const g = LAWS.compileComponent(c.kind, c.cells, null, c.sides, c.sun);
  return { errors: g.errors, mass: g.mass, thrust: g.thrust, rcs: g.rcs, burn: g.burn, gen: g.gen, fuel: g.fuel, store: g.store, fuelcap: g.fuelcap,
    cool: g.cool, heat: g.heatPerS, frac: g.sustainedFraction, sgen: g.sustainedGen, sus: g.sustainedExhaust, fp: g.footprint, ok: g.placementOk }; })));"""
res = json.loads(subprocess.run(['node', '-e', js, os.path.join(ROOT, 'src', 'laws.js'), json.dumps(cases)], capture_output=True, text=True, check=True).stdout)
bad = checked = rejected = 0
for c, j in zip(cases, res):
    cells = {tuple(map(int, k.split(','))): t for k, t in c['cells'].items()}
    try:
        s = P.compile_component(c['kind'], cells, open_sides=c['sides'], sunlight=c['sun'])
    except ValueError as e:
        rejected += 1
        if not j['errors']: bad += 1; print('BAD JS accepts what Python rejects', c['kind'], e)
        continue
    if j['errors']: bad += 1; print('BAD JS rejects what Python accepts', c['kind'], j['errors']); continue
    checked += 1
    pairs = [('mass', s['mass'], j['mass']), ('thrust', s['thrust'], j['thrust']), ('rcs', s['rcs'], j['rcs']), ('burn', s['burn'], j['burn']),
             ('gen', s['gen'], j['gen']), ('fuel', s['fuel'], j['fuel']), ('store', s['store'], j['store']), ('fuelcap', s['fuelcap'], j['fuelcap']),
             ('cool', s['cool'], j['cool']), ('heat', s['heat_per_s'], j['heat']), ('frac', s['sustained_fraction'], j['frac']),
             ('sgen', s['sustained_gen'], j['sgen']), ('fp', list(s['footprint']), j['fp']), ('ok', s['placement_ok'], j['ok'])]
    pairs += [('sus_' + d, s['sustained_exhaust'][d], j['sus'][d]) for d in ('left', 'right', 'up', 'down')]
    for name, a, b in pairs:
        if (a != b) if not isinstance(a, float) else abs(a - b) > 1e-9:
            bad += 1; print('BAD', c['kind'], name, a, b)
print(f'{checked} matched, {rejected} rejected by both')
print('PASS' if bad == 0 and checked > 30 else 'FAIL')
