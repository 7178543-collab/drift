"""Ship weight test knob (Taylor Dec 4, Carson: ships feel heavy starting and turning). TUNING.flight.weight scales every ship's
mass in flight; it sits in the dev TUNE panel. Run: python3 tests/weight_test.py"""
import os, json
from playwright.sync_api import sync_playwright
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
ok = True
def check(name, cond, info=''):
    global ok; ok &= bool(cond); print(('OK  ' if cond else 'BAD ') + name, info)
RUN = """(w) => { TUNING.flight.weight = w; setDesign(centred(classDesign(CLASS_SHIPS.findIndex(c=>c.n==='Wren')))); startDuel('tug'); setSpeed(0);
  const me = D.me; me.st = shipStats(me); D.them.pos = { x: 40000, y: 40000 }; me.pos = { x: 0, y: 0 }; me.vel = { x: 0, y: 0 }; me.omega = 0;
  const fm = me.st.fm, mass = me.st.mass; D.input.thrust = 1; D.input.turn = 0; D.input.dir = null;
  for (let i = 0; i < 20; i++) { steer(me, 0.05); } D.input.thrust = 0;
  const out = { M: fm.M, I: fm.I, mass, v: Math.hypot(me.vel.x, me.vel.y) };
  TUNING.flight.weight = 1; D.over = D.over || { kind: 'draw' }; document.getElementById('duel').hidden = true; return out; }"""
with sync_playwright() as p:
    b = p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox'])
    pg = b.new_page(viewport={'width': 1280, 'height': 800}); errs = []
    pg.on('pageerror', lambda e: errs.append(str(e))); pg.route('**/fonts.googleapis.com/**', lambda r: r.abort())
    pg.goto('file://' + os.path.join(ROOT, 'index.html') + '?dev=1'); pg.evaluate("localStorage.clear(); localStorage.setItem('drift.dev', '1')"); pg.reload(); pg.wait_for_timeout(500)
    check('default weight is 1', pg.evaluate("TUNING.flight.weight") == 1)
    a = pg.evaluate(RUN, 1); h = pg.evaluate(RUN, 0.5)
    check('half weight: half the mass and turning inertia', abs(h['M'] / a['M'] - 0.5) < 0.01 and abs(h['I'] / a['I'] - 0.5) < 0.01 and abs(h['mass'] / a['mass'] - 0.5) < 0.01, json.dumps([a, h]))
    check('half weight: speeds up faster on the same burn', h['v'] > a['v'] * 1.5, json.dumps([a['v'], h['v']]))
    pg.click('#dt-tab'); pg.wait_for_timeout(200)
    check('the TUNE panel has a Ship weight slider', pg.evaluate("!!document.querySelector('.dt-row[data-p=\"flight.weight\"]')"))
    check('no page errors', not errs, str(errs[:3]))
    b.close()
print('PASS' if ok else 'FAIL')
