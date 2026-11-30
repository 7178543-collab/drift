"""Batch 4: starter ships. Slot caps about 50% of the grid; Scout, Hauler and Warship are spaceworthy and
fly at their size; a fresh game opens on the Scout; repair drones patch damage; large shields count.
Run: python3 tests/starters_test.py"""
import os, json
from playwright.sync_api import sync_playwright
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
ok = True
def check(name, cond, info=''):
    global ok
    ok &= bool(cond); print(('OK  ' if cond else 'BAD ') + name, info)
with sync_playwright() as p:
    b = p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox'])
    pg = b.new_page(viewport={'width': 1280, 'height': 800}); errs = []
    pg.on('pageerror', lambda e: errs.append(str(e))); pg.route('**/fonts.googleapis.com/**', lambda r: r.abort())
    pg.goto('file://' + os.path.join(ROOT, 'index.html')); pg.wait_for_timeout(400)
    pg.evaluate("localStorage.clear()"); pg.reload(); pg.wait_for_timeout(400)
    check('fresh game opens on the Scout', pg.evaluate("state.hull==='shuttle' && state.parts.some(p=>p.t==='helmS')"))
    caps = pg.evaluate("Object.values(HULLS).map(h=>+(h.slots/(h.w*h.h)).toFixed(2))")
    check('slot caps are 45-55% of the grid', all(0.45 <= c <= 0.55 for c in caps), str(caps))
    st = pg.evaluate("""()=>['scout','hauler','warship'].map(k=>{ setDesign(centred(PRESETS[k].f())); const s=analyse(), c=s.fm.caps;
        return {k, hull:state.hull, errors:s.errors, used:s.used, slots:s.slots, turn:+c.turn.toFixed(2), acc:+c.driveAcc.toFixed(1), off:+s.fm.off.toFixed(2)}; })""")
    for s in st: check(s['k'] + ' is spaceworthy and centred', s['errors'] == 0 and abs(s['off']) < 0.5, json.dumps(s))
    t = {s['k']: s for s in st}
    check('scooter → truck → train: each turns slower than the last', t['scout']['turn'] > t['hauler']['turn'] > t['warship']['turn'])
    check('Scout leaves room to upgrade', t['scout']['used'] <= t['scout']['slots'] - 4)
    r = pg.evaluate("""()=>{ setDesign(PRESETS.warship.f()); startDuel('scout'); setSpeed(0);
        const me=D.me, sh=me.st.shieldMax, p=me.parts.find(q=>q.t==='armour'); p.hp=p.max/4; const h0=p.hp; combatTick();
        return {shield:sh, drones:me.st.drones, healed:p.hp-h0}; }""")
    check('large shields count', r['shield'] >= 8 * 200, json.dumps(r))
    check('repair drones patch damage', r['drones'] == 4 and r['healed'] > 0)
    odd = pg.evaluate("[...Object.entries(HULLS).filter(([k,h])=>h.h%2).map(([k])=>k), ...Object.entries(PARTS).filter(([k,d])=>(d.w>1||d.h>1)&&(d.w%2||d.h%2)).map(([k])=>k)]")
    check('hulls are even height; parts bigger than 1x1 are even', not odd, str(odd))
    check('no errors', not errs, str(errs[:3]))
    b.close()
print('PASS' if ok else 'FAIL')
