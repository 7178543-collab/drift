"""Autopilot (Taylor Dec 4):
1. On autopilot your fire buttons, their Auto switches and LOCK stay on screen and work (the pad they live in used to hide).
2. Follow vs the Raider no longer runs both ships up past 500 m/s (it reached ~700 when it matched the Raider's full speed).
Run: python3 tests/autopilot_test.py"""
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
        pg.evaluate("setDesign(centred(classDesign(CLASS_SHIPS.findIndex(c=>c.n==='Wren')))); startDuel('raider')"); pg.wait_for_timeout(400)
        pg.evaluate("()=>{ const t = D.them; t.pos = { x: D.me.pos.x + 120, y: D.me.pos.y }; t.vel = { x: 0, y: 0 }; D.me.head = 0; }")
        pg.click('#d-helm'); pg.wait_for_timeout(300)
        r = pg.evaluate("""()=>{ const vis = id => { const e = document.getElementById(id), r = e.getBoundingClientRect(); return !e.hidden && r.width > 0 && r.height > 0 && getComputedStyle(e).visibility !== 'hidden'; };
            return { helm: D.me.orders.helm, g1: vis('d-g1'), a1: vis('d-ga1'), lock: vis('d-lockbtn'), stick: vis('d-stick'), boost: vis('d-boost') }; }""")
        check('autopilot on: G1, its Auto and LOCK visible; stick and Boost hidden', r['helm'] != 'pilot' and r['g1'] and r['a1'] and r['lock'] and not r['stick'] and not r['boost'], json.dumps(r))
        pg.click('#d-lockbtn'); pg.wait_for_function("D.me.lock >= 1", timeout=20000)
        pg.evaluate("()=>{ D.me.parts.forEach(q => { if (q.g === 1) q.cd = 0; }); D.me.actT = 0; }")
        n0 = pg.evaluate("D.me.dealt + D.shots.filter(s => s.side === 0).length + D.volley.length")
        pg.click('#d-g1'); pg.wait_for_timeout(1200)
        n1 = pg.evaluate("D.me.dealt + D.shots.filter(s => s.side === 0).length + D.volley.length")
        check('autopilot on: LOCK then tapping G1 fires', n1 > n0, f'{n0} -> {n1}')
        pg.click('#d-ga1'); pg.wait_for_timeout(200)
        check('autopilot on: the Auto switch beside G1 works', pg.evaluate("!!D.auto[1]"))
        # Orders > Autopilot guns > Crew fires all: no lock pressed, every group fires by itself
        pg.evaluate("()=>{ D.auto = { 1: false, 2: false, 3: false }; D.me.locking = false; D.me.lock = 0; }")
        pg.click('#d-open-orders'); pg.click('#d-orders [data-o="apGuns"][data-v="crew"]'); pg.click('#d-close-orders')
        pg.evaluate("()=>{ D.me.parts.forEach(q => { if (q.g) q.cd = 0; }); D.me.actT = 0; }")
        n0 = pg.evaluate("D.me.ammo")
        pg.wait_for_function("D.me.ammo < " + str(n0), timeout=15000)
        r = pg.evaluate("()=>({ lock: D.me.lock, ammo: D.me.ammo, saved: localStorage.getItem('drift.apguns') })")
        check('Crew fires all: the crew locks on and fires with no buttons pressed', r['lock'] >= 1 and r['ammo'] < n0 and r['saved'] == 'crew', json.dumps(r) + f' from {n0}')
        check('no page errors', not errs, str(errs[:3]))
        ctx.close()
    # speed: Follow vs the Raider in the real loop at 4x for ~60 s of game time
    pg = b.new_page(viewport={'width': 1280, 'height': 800}); pg.route('**/fonts.googleapis.com/**', lambda r: r.abort())
    pg.goto('file://' + os.path.join(ROOT, 'index.html')); pg.evaluate("localStorage.clear()"); pg.reload(); pg.wait_for_timeout(500)
    pg.evaluate("setDesign(centred(classDesign(CLASS_SHIPS.findIndex(c=>c.n==='Wren')))); startDuel('raider'); D.me.orders.helm = 'follow'; D.me.locking = true; setSpeed(4);")
    mx = 0
    for i in range(40):
        pg.wait_for_timeout(400)
        v = pg.evaluate("[Math.hypot(D.me.vel.x, D.me.vel.y) * M_PER_TILE, Math.hypot(D.them.vel.x, D.them.vel.y) * M_PER_TILE, !!D.over]")
        mx = max(mx, v[0], v[1])
        if v[2]: break
    check('Follow vs the Raider stays under 300 m/s', mx < 300, f'max {round(mx)} m/s')
    b.close()
print('PASS' if ok else 'FAIL')
