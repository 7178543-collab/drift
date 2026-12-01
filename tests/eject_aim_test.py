"""Eject aim: tap Eject, then touch anywhere on screen (including straight up) to pick the launch direction.
Run: python3 tests/eject_aim_test.py"""
import os, json, math
from playwright.sync_api import sync_playwright
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
ok = True
def check(name, cond, info=''):
    global ok
    ok &= bool(cond); print(('OK  ' if cond else 'BAD ') + name, info)
with sync_playwright() as p:
    b = p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox'])
    pg = b.new_page(viewport={'width': 844, 'height': 390}, has_touch=True); errs = []
    pg.on('pageerror', lambda e: errs.append(str(e))); pg.route('**/fonts.googleapis.com/**', lambda r: r.abort())
    pg.goto('file://' + os.path.join(ROOT, 'index.html')); pg.wait_for_timeout(400)
    pg.evaluate("localStorage.clear()"); pg.reload(); pg.wait_for_timeout(400)
    pg.evaluate("setDesign(centred(FIXTURES.scout.f())); startDuel('tug'); setSpeed(0); renderHud();")
    pg.wait_for_timeout(300)
    # quick tap on Eject arms it, doesn't launch
    bx = pg.evaluate("(()=>{const r=dEl('d-eject').getBoundingClientRect(); return {x:r.left+r.width/2, y:r.top+r.height/2};})()")
    pg.touchscreen.tap(bx['x'], bx['y']); pg.wait_for_timeout(150)
    r = pg.evaluate("({arm:!!D.ejectArm, bar:!dEl('d-ejectbar').hidden, pod:!!podOf(D.me), isPod:!!D.me.isPod})")
    check('tapping Eject arms it without launching', r['arm'] and r['bar'] and r['pod'] and not r['isPod'], json.dumps(r))
    # cancel
    pg.click('#d-eject-cancel'); pg.wait_for_timeout(100)
    check('cancel disarms', pg.evaluate("!D.ejectArm && dEl('d-ejectbar').hidden"))
    # arm again, then touch just above the ship (screen up = world -y): pod goes up
    pg.touchscreen.tap(bx['x'], bx['y']); pg.wait_for_timeout(150)
    s = pg.evaluate("(()=>{ D.cam.mode='free'; D.cam.x=D.me.pos.x; D.cam.y=D.me.pos.y-20/D.cam.ppt*0; return worldToScreen(D.me.pos); })()"); pg.wait_for_timeout(100); s = pg.evaluate("worldToScreen(D.me.pos)")
    cdp = pg.context.new_cdp_session(pg)
    pt = lambda x, y: [{'x': x, 'y': y, 'id': 1}]
    cdp.send('Input.dispatchTouchEvent', {'type': 'touchStart', 'touchPoints': pt(s['x'] + 40, s['y'] + 40)})
    cdp.send('Input.dispatchTouchEvent', {'type': 'touchMove', 'touchPoints': pt(s['x'], s['y'] - 90)})
    pg.wait_for_timeout(80)
    mid = pg.evaluate("({aim: D.aim && D.aim.g, isPod: !!D.me.isPod})")
    cdp.send('Input.dispatchTouchEvent', {'type': 'touchEnd', 'touchPoints': []})
    pg.wait_for_timeout(150)
    r = pg.evaluate("(()=>{ const hull=D.wrecks[0]; const v={x:D.me.vel.x-(hull?hull.vel.x:0), y:D.me.vel.y-(hull?hull.vel.y:0)}; return {isPod:!!D.me.isPod, ang:+Math.atan2(v.y,v.x).toFixed(2), arm:!!D.ejectArm, bar:!dEl('d-ejectbar').hidden}; })()")
    check('while aiming, nothing launches yet', mid['aim'] == 'eject' and not mid['isPod'], json.dumps(mid))
    check('touching above the ship launches the pod upward', r['isPod'] and abs(r['ang'] + math.pi / 2) < 0.15 and not r['arm'] and not r['bar'], json.dumps(r))
    # Launch away from enemy button
    pg.evaluate("setDesign(centred(FIXTURES.scout.f())); startDuel('tug'); setSpeed(0); renderHud();"); pg.wait_for_timeout(200)
    pg.touchscreen.tap(bx['x'], bx['y']); pg.wait_for_timeout(100); pg.click('#d-eject-away'); pg.wait_for_timeout(100)
    check('launch-away button ejects', pg.evaluate("!!D.me.isPod && dEl('d-ejectbar').hidden"))
    # the button itself: drag straight up from it (it has room) and let go -> pod goes up, hard
    pg.evaluate("setDesign(centred(FIXTURES.scout.f())); startDuel('tug'); setSpeed(0); renderHud();"); pg.wait_for_timeout(200)
    bx = pg.evaluate("(()=>{const r=dEl('d-eject').getBoundingClientRect(); return {x:r.left+r.width/2, y:r.top+r.height/2, top:r.top, right:innerWidth-r.right};})()")
    cdp.send('Input.dispatchTouchEvent', {'type': 'touchStart', 'touchPoints': pt(bx['x'], bx['y'])})
    for k in range(1, 6): cdp.send('Input.dispatchTouchEvent', {'type': 'touchMove', 'touchPoints': pt(bx['x'], bx['y'] - 8 * k)})
    cdp.send('Input.dispatchTouchEvent', {'type': 'touchEnd', 'touchPoints': []}); pg.wait_for_timeout(150)
    r = pg.evaluate("(()=>{ const h=D.wrecks[0]; const v={x:D.me.vel.x-h.vel.x, y:D.me.vel.y-h.vel.y}; return {isPod:!!D.me.isPod, ang:+Math.atan2(v.y,v.x).toFixed(2), ms:+(Math.hypot(v.x,v.y)*4).toFixed(0)}; })()")
    check('button has room on every side', bx['top'] > 60 and bx['right'] > 50, json.dumps(bx))
    check('drag up from the button: pod goes up', r['isPod'] and abs(r['ang'] + math.pi / 2) < 0.1, json.dumps(r))
    check('pod leaves with force (80 m/s)', abs(r['ms'] - 80) < 2, json.dumps(r))
    check('no errors', not errs, str(errs[:3]))
    b.close()
print('PASS' if ok else 'FAIL')
