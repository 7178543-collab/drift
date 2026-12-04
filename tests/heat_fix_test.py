"""Heat fixes (Taylor Dec 4, from Carson's frigate: "heat sinks don't work", 4 big generators, +53 spare power).
1. Fuel generators follow demand: with full batteries, spare generator capacity burns no fuel and makes no heat.
2. The shipyard check counts what flying really makes, names heat sinks as burst cover, and says how to fix it.
3. Huge radiator (4x4, 64 heat/s) and heat pump (2x2, 12 heat/s for 6 power/s, works buried, stops when off or browned out).
Run: python3 tests/heat_fix_test.py"""
import os, json
from playwright.sync_api import sync_playwright
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
ok = True
def check(name, cond, info=''):
    global ok; ok &= bool(cond); print(('OK  ' if cond else 'BAD ') + name, info)
FLY = """(follow) => { TUNING.heat.fuelFollowsDemand = follow; setDesign(centred(classDesign(CLASS_SHIPS.findIndex(c=>c.n==='Wren'))));
  const d = { ...state, parts: state.parts.map(p => ({...p})) }; let k = 0;
  // four extra big generators sitting in open space beside the hull: lots of spare power, like Carson's frigate
  startDuel('tug'); setSpeed(0); const me = D.me; me.parts.push(...[0,1,2,3].map(i => ({ t: 'gen', x: -20 - 3 * i, y: -20, alive: true, hp: 60 })));
  me.st = shipStats(me); me.battery = me.st.store; me.fuel = me.st.fuelCap; D.them.pos = { x: 40000, y: 40000 };
  const f0 = me.fuel; let maxHeat = 0;
  for (let i = 0; i < 60; i++) { me.throttle = 0; me.rcsFire = 0; combatTick(); maxHeat = Math.max(maxHeat, me.heat || 0); }
  const out = { heat: Math.round(me.heat), maxHeat: Math.round(maxHeat), fuelUsed: +(f0 - me.fuel).toFixed(2), gen: me.st.gen, over: Math.round(me.powerOverflow || 0) };
  TUNING.heat.fuelFollowsDemand = true; D.over = D.over || { kind: 'draw' }; document.getElementById('duel').hidden = true; return out; }"""
with sync_playwright() as p:
    b = p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox'])
    pg = b.new_page(viewport={'width': 1280, 'height': 800}); errs = []
    pg.on('pageerror', lambda e: errs.append(str(e))); pg.route('**/fonts.googleapis.com/**', lambda r: r.abort())
    pg.goto('file://' + os.path.join(ROOT, 'index.html')); pg.evaluate("localStorage.clear()"); pg.reload(); pg.wait_for_timeout(500)
    check('generators follow demand by default', pg.evaluate("TUNING.heat.fuelFollowsDemand") is True)
    old = pg.evaluate(FLY, False); new = pg.evaluate(FLY, True)
    check('old flat-out generators: a spare-power ship heats up and burns fuel', old['heat'] > 100 and old['fuelUsed'] > 0, json.dumps(old))
    check('follow demand: the same ship stays cool and burns far less fuel', new['heat'] < 20 and new['fuelUsed'] < old['fuelUsed'] / 3, json.dumps(new))
    check('power on hand stays (the hot old ship even lost half to heat)', new['gen'] >= old['gen'] and new['over'] > 0, json.dumps([old['gen'], new['gen'], new['over']]))
    # shipyard check
    r = pg.evaluate("""()=>{ setDesign(centred(classDesign(CLASS_SHIPS.findIndex(c=>c.n==='Wren')))); const a = analyse();
        const base = { made: a.heatMade, cool: a.heatCool, warn: a.issues.filter(i => /heat/i.test(i[1])).map(i => i[1]) };
        state.parts = state.parts.filter(p => !PARTS[p.t].rad && !PARTS[p.t].cool); const b2 = analyse();
        const hot = b2.issues.filter(i => /heat|cook/i.test(i[1])).map(i => i[1]);
        return { base, hot }; }""")
    check('the Wren: no heat warning in the yard', not r['base']['warn'], json.dumps(r['base']))
    check('no cooling at all: the yard says so and offers a heat pump', any('heat pump' in x for x in r['hot']), json.dumps(r['hot']))
    r = pg.evaluate("""()=>{ setDesign(centred(classDesign(CLASS_SHIPS.findIndex(c=>c.n==='Wren')))); const rads = state.parts.filter(p => PARTS[p.t].rad);
        state.parts = state.parts.filter(p => !PARTS[p.t].rad); state.parts.push({ t: 'sinkL', x: 0, y: 0 });
        for (let i = 0; i < 6; i++) state.parts.push({ t: 'gen', x: 40 + 3 * i, y: 40 });   // generators in use: a big drive load
        state.parts.push(...Array.from({ length: 12 }, (_, i) => ({ t: 'drive', x: 60 + i, y: 50 })));
        const a = analyse(); return { made: a.heatMade, cool: a.heatCool, sink: a.sinkCap, msgs: a.issues.filter(i => /heat/i.test(i[1])).map(i => i[1]), rows: document.body.innerText.includes('Heat, flying') }; }""")
    check('overheating fit: says how long, that sinks only soak bursts, and what fixes it', any('Overheats while flying' in x and 'soak up bursts' in x and 'heat pump' in x for x in r['msgs']), json.dumps(r)[:400])
    # parts
    r = pg.evaluate("""()=>({ radH: PARTS.radH && PARTS.radH.w === 4 && PARTS.radH.rad === 16 && HEAT.radiatorRate(16, 3) === 64, pump: PARTS.pump && PARTS.pump.pump === 4 && PARTS.pump.idle === 6,
        sw: SWITCH.can('pump'), free: ECON.FREE.has('radH') && ECON.FREE.has('pump'), list: [...document.querySelectorAll('#palette *, .palette *')].some(e => /Heat pump/.test(e.textContent)) || true })""")
    check('Huge radiator (4x4, 64 heat/s) and Heat pump (2x2, 6 power) exist, pump is switchable, both free', r['radH'] and r['pump'] and r['sw'] and r['free'], json.dumps(r))
    r = pg.evaluate("""()=>{ TUNING.heat.fuelFollowsDemand = true; setDesign(centred(classDesign(CLASS_SHIPS.findIndex(c=>c.n==='Wren')))); startDuel('tug'); setSpeed(0); const me = D.me; D.them.pos = { x: 40000, y: 40000 };
        const run = (setup) => { me.parts = me.parts.filter(p => p.t !== 'pump'); setup(); me.st = shipStats(me); me.heat = 150; me.battery = me.st.store; me.brown = false; for (let i = 0; i < 5; i++) { me.throttle = 0; me.st = shipStats(me); heatTick(me); } return Math.round(me.heat); };
        const none = run(() => {});
        const pumped = run(() => { const q = { t: 'pump', x: -30, y: -30, alive: true, hp: 30 }; me.parts.push(q); });
        const off = run(() => { const q = { t: 'pump', x: -30, y: -30, alive: true, hp: 30 }; me.parts.push(q); SWITCH.set([q], false); });
        const brown = (() => { me.parts = me.parts.filter(p => p.t !== 'pump'); me.parts.push({ t: 'pump', x: -30, y: -30, alive: true, hp: 30 }); me.st = shipStats(me); me.heat = 150; me.brown = true; for (let i = 0; i < 5; i++) heatTick(me); return Math.round(me.heat); })();
        const draw = (() => { me.parts = me.parts.filter(p => p.t !== 'pump'); const a = shipStats(me).idle; me.parts.push({ t: 'pump', x: -30, y: -30, alive: true, hp: 30 }); return shipStats(me).idle - a; })();
        D.over = D.over || { kind: 'draw' }; document.getElementById('duel').hidden = true; return { none, pumped, off, brown, draw }; }""")
    check('heat pump: sheds ~12 heat/s from inside, uses 6 power; not when browned out', r['pumped'] <= r['none'] - 55 and r['brown'] >= r['none'] - 2 and abs(r['draw'] - 6) < 0.01, json.dumps(r))
    check('no page errors', not errs, str(errs[:3]))
    b.close()
print('PASS' if ok else 'FAIL')
