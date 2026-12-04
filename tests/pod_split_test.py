"""The pod frame stays on the ship when hull breaks away elsewhere (Taylor's Dec 4 ships: the first split threw the pod away,
and its emergency magazine with it, so ships with no ammo rack went silent ~10 s into a fight).
Run: python3 tests/pod_split_test.py"""
import os, json, re
from playwright.sync_api import sync_playwright
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
CODE = re.search(r"CODE = '([^']*)'", open(os.path.join(ROOT, 'tests/ownship_test.py')).read()).group(1)   # Taylor's Dec 4 ship: pod magazine only
ok = True
def check(name, cond, info=''):
    global ok; ok &= bool(cond); print(('OK  ' if cond else 'BAD ') + name, info)
with sync_playwright() as p:
    b = p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox'])
    pg = b.new_page(viewport={'width': 1280, 'height': 800}); errs = []
    pg.on('pageerror', lambda e: errs.append(str(e))); pg.route('**/*google*/**', lambda r: r.abort()); pg.on('dialog', lambda d: d.accept())
    pg.goto('file://' + os.path.join(ROOT, 'index.html')); pg.evaluate("localStorage.clear()"); pg.reload(); pg.wait_for_timeout(500)
    pg.evaluate("c => loadShipCode(c)", CODE)
    r = pg.evaluate("""()=>{ startDuel('raider'); setSpeed(0); const me = D.me, f = me.parts.find(q => PARTS[q.t].frame), a0 = me.st.ammoCap;
        const t = me.parts.findIndex(q => q.t === 'solar' && q.y === 4 && q.x === 1); const out = [];   // a solar panel on the edge: kill the one holding it on
        const hold = me.parts.findIndex(q => q.alive && q.t === 'solar' && q.x === 2 && q.y === 4); destroyPart(me, hold, D.them, null, out); detachLoose(me);
        return { lost: me.lostTiles, frame: f.alive, cap: [a0, shipStats(me).ammoCap], guns: me.parts.filter(q => q.alive && q.t === 'lgun').length }; }""")
    check('hull breaks away and the pod frame stays, magazine and all', r['lost'] > 1 and r['frame'] and r['cap'][1] == r['cap'][0] > 0, json.dumps(r))
    r = pg.evaluate("""()=>{ const me = D.me, f = me.parts.find(q => PARTS[q.t].frame), out = [];
        me.parts.forEach((q, i) => { if (q.alive && q !== f && HELM.inside(f, q) && !HELM.isHelm(q.t)) destroyPart(me, i, D.them, null, out); }); detachLoose(me);
        return { frame: f.alive, dead: me.dead }; }""")
    check('the frame still stays while its cockpit lives', r['frame'] and not r['dead'], json.dumps(r))
    check('no page errors', not errs, str(errs[:3]))
    b.close()
print('PASS' if ok else 'FAIL')
