# Skills screen: points, picking, gating, respec, and the missile effect (Fast Launch faster, Long Burn longer lived).
import os, json
from playwright.sync_api import sync_playwright
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
ok = True
def check(name, cond, info=''):
    global ok; ok &= bool(cond); print(('OK  ' if cond else 'BAD ') + name, info)
MSL = """(id)=>{ const i=CLASS_SHIPS.findIndex(c=>c.parts.some(p=>p[0]==='missile')); setDesign(centred(classDesign(i,0))); startDuel('raider'); setSpeed(0);
  const p=D.me.parts.find(q=>q.alive&&q.t==='missile'); launchMissile(D.me, D.them, p, null); const m=D.msl[D.msl.length-1];
  const r={speed:m.speed, fuel:m.fuel, base:{speed:MSL.speed, fuel:WEAPON.missile.range/MSL.speed}}; D.over=D.over||{kind:'draw'}; document.getElementById('duel').hidden=true; return r; }"""
with sync_playwright() as p:
    b = p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox'])
    pg = b.new_page(viewport={'width': 1280, 'height': 900}); errs = []
    pg.on('pageerror', lambda e: errs.append(str(e))); pg.route('**/fonts.googleapis.com/**', lambda r: r.abort())
    pg.goto('file://' + os.path.join(ROOT, 'index.html')); pg.evaluate("localStorage.clear()"); pg.reload(); pg.wait_for_timeout(500)
    base = pg.evaluate(MSL, '')
    check('no skill: missile at base speed and life', abs(base['speed'] - base['base']['speed']) < 1e-9 and abs(base['fuel'] - base['base']['fuel']) < 1e-9)
    pg.evaluate("openCrew()"); pg.wait_for_timeout(200)
    check('skills section shows three trees', pg.locator('.sk-tree').count() == 3)
    check('nothing pickable at level 1', pg.locator('.sk-node:not([disabled])').count() == 0)
    pg.evaluate("rpgState().gunner.xp = 2440; renderCrew()"); pg.wait_for_timeout(100)
    en = pg.locator('.sk-node:not([disabled])'); names = [en.nth(i).inner_text().split('\n')[0] for i in range(en.count())]
    check('level 5 gunner can pick exactly Fast Launch or Long Burn', sorted(names) == ['Fast Launch', 'Long Burn'], str(names))
    pg.click('[data-pick=fast_launch]'); pg.wait_for_timeout(100)
    check('pick is saved', pg.evaluate("JSON.parse(localStorage.getItem('drift.rpg')).gunner.picks") == ['fast_launch'])
    check('the other option is now locked', pg.locator('[data-pick=long_burn]').is_disabled())
    f = pg.evaluate(MSL, '')
    check('Fast Launch: +10% speed, -10% life', abs(f['speed'] / f['base']['speed'] - 1.10) < 1e-6 and abs(f['fuel'] / f['base']['fuel'] - 0.90) < 1e-6, json.dumps(f))
    pg.click('[data-respec=gunner]'); pg.wait_for_timeout(50)
    check('respec asks to tap again', 'Tap again' in pg.locator('[data-respec=gunner]').inner_text())
    pg.click('[data-respec=gunner]'); pg.wait_for_timeout(100)
    s = pg.evaluate("JSON.parse(localStorage.getItem('drift.rpg')).gunner")
    check('respec: 33% of XP gone, picks cleared', s['xp'] == 2440 - 805 and s['picks'] == [], json.dumps(s))
    pg.evaluate("rpgState().gunner.xp = 2440; renderCrew()"); pg.click('[data-pick=long_burn]'); pg.wait_for_timeout(100)
    l = pg.evaluate(MSL, '')
    check('Long Burn: +10% life, -8% speed', abs(l['fuel'] / l['base']['fuel'] - 1.10) < 1e-6 and abs(l['speed'] / l['base']['speed'] - 0.92) < 1e-6, json.dumps(l))
    pg.screenshot(path=os.path.join(ROOT, 'tests', 'shots', 'skills.png'))
    check('no page errors', not errs, str(errs[:3]))
    b.close()
print('PASS' if ok else 'FAIL')
