"""Pick your lock target (Taylor Dec 4: "I can't choose who I autolock to"). In the Ship tester (three Raiders), tapping or right-clicking
a Raider that isn't your target makes it the target and starts the lock; the tester's nearest-Raider rule leaves your pick alone.
Run: python3 tests/pick_target_test.py"""
import os, json
from playwright.sync_api import sync_playwright
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
ok = True
def check(name, cond, info=''):
    global ok; ok &= bool(cond); print(('OK  ' if cond else 'BAD ') + name, info)
with sync_playwright() as p:
    b = p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox'])
    for name, vp, touch in [('pc', {'width': 1280, 'height': 800}, False), ('phone', {'width': 844, 'height': 390}, True)]:
        ctx = b.new_context(viewport=vp, has_touch=touch, is_mobile=touch); pg = ctx.new_page(); errs = []
        pg.on('pageerror', lambda e: errs.append(str(e))); pg.route('**/fonts.googleapis.com/**', lambda r: r.abort())
        pg.goto('file://' + os.path.join(ROOT, 'index.html')); pg.evaluate("localStorage.clear()"); pg.reload(); pg.wait_for_timeout(500)
        print('--', name)
        pg.evaluate("setDesign(centred(classDesign(CLASS_SHIPS.findIndex(c=>c.n==='Wren'))))")
        pg.click('#launch'); pg.wait_for_timeout(300); pg.click('#d-pick-list [data-opp="tester"]'); pg.wait_for_timeout(500)
        # bring all three Raiders on screen around you, the first one nearest
        pg.evaluate("""()=>{ setSpeed(0); const me = D.me, f = D.ships.filter(s => s.side === 1);
            f.forEach((s, i) => { s.pos = { x: me.pos.x + 60 + i * 25, y: me.pos.y + (i - 1) * 30 }; s.vel = { x: 0, y: 0 }; });
            D.cam.mode = 'me'; D.cam.x = me.pos.x + 80; D.cam.y = me.pos.y; D.cam.ppt = 3; for (let k = 0; k < 3; k++) combatTick(); }""")
        pg.wait_for_timeout(800)   # let the camera settle before reading where the Raider is on screen
        r = pg.evaluate("""()=>{ const f = D.ships.filter(s => s.side === 1), far = f.find(s => s !== D.them), s = worldToScreen(far.pos);
            window._far = far; const el = document.elementFromPoint(s.x, s.y);
            return { cur: D.ships.indexOf(D.them), far: D.ships.indexOf(far), x: s.x, y: s.y, el: el && (el.id || el.className) }; }""")
        if touch: pg.touchscreen.tap(r['x'], r['y'])
        else: pg.mouse.click(r['x'], r['y'], button='right')
        pg.wait_for_timeout(200)
        r2 = pg.evaluate("""(xy)=>{ return { same: D.them === window._far, locking: !!D.me.locking, idx: D.ships.indexOf(D.them),
            log: Array.from(document.querySelectorAll('#d-log li')).map(l => l.textContent).join(' | ') }; }""", [r['x'], r['y']])
        check('a tap or right-click on another Raider makes it the target and starts the lock', r2['same'] and r2['locking'] and r2['idx'] == 1 and 'Target:' in r2['log'], json.dumps([r, r2]))
        r3 = pg.evaluate("""()=>{ const pick = D.them; D.me.locking = false; D.me.lock = 0; for (let k = 0; k < 20; k++) combatTick(); return D.them === pick; }""")
        check("the tester doesn't swap your pick back to the nearest Raider, even with the lock released", r3)
        r4 = pg.evaluate("""()=>{ const pick = D.them; pick.dead = true; for (let k = 0; k < 3; k++) combatTick(); return D.them !== pick && !D.them.dead; }""")
        check('when your pick dies, the target moves to a living Raider', r4)
        check('no page errors', not errs, str(errs[:3]))
        ctx.close()
    b.close()
print('PASS' if ok else 'FAIL')
