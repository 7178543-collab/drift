"""Taylor Dec 4: (1) salvage zooms to both ships; fly out of range (or empty the wreck) and the camera follows you again, come back
and it's both again; Follow pressed by hand stays as set. (2) the home arrow slides clear of the tutorial card. (3) PC: weapon
groups sit right above LOCK. Run: python3 tests/salvcam_test.py"""
import os, json
from playwright.sync_api import sync_playwright
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
ok = True
def check(name, cond, info=''):
    global ok; ok &= bool(cond); print(('OK  ' if cond else 'BAD ') + name, info)
with sync_playwright() as p:
    b = p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox'])
    pg = b.new_page(viewport={'width': 1280, 'height': 800}); errs = []
    pg.on('pageerror', lambda e: errs.append(str(e))); pg.route('**/fonts.googleapis.com/**', lambda r: r.abort())
    pg.goto('file://' + os.path.join(ROOT, 'index.html')); pg.evaluate("localStorage.clear()"); pg.reload(); pg.wait_for_timeout(500)
    pg.evaluate("setDesign(centred(classDesign(CLASS_SHIPS.findIndex(c=>c.n==='Wren'))))")
    pg.click('#launch'); pg.wait_for_timeout(300); pg.click('#d-pick-list [data-opp="raider"]'); pg.wait_for_timeout(300)
    r = pg.evaluate("()=>{ const l = document.getElementById('d-lockbtn').getBoundingClientRect(), g = document.getElementById('d-g1').getBoundingClientRect(); return { dy: Math.round(l.top - g.bottom), dx: Math.round(Math.abs(l.right - g.right)) }; }")
    check('PC: the fire buttons sit right above LOCK', 0 <= r['dy'] < 30 and r['dx'] < 80, json.dumps(r))
    r = pg.evaluate("""()=>{ setSpeed(0); const me = D.me, w = D.them; w.dead = true; combatTick();
        const park = () => { me.pos = { x: w.pos.x - w.radius - me.radius - 3, y: w.pos.y }; me.vel = { ...w.vel }; combatTick(); updateCamera(0.016); return D.cam.mode; };
        const a = park(); me.pos = { x: w.pos.x - 400, y: w.pos.y }; updateCamera(0.016); const away = D.cam.mode;
        const back = park();
        w.parts.forEach(q => { q.alive = false; }); updateCamera(0.016); const empty = D.cam.mode;
        return { a, away, back, empty }; }""")
    check('salvage camera: both alongside, you when away, both again back, you when the wreck is empty', r == {'a': 'both', 'away': 'me', 'back': 'both', 'empty': 'me'}, json.dumps(r))
    r = pg.evaluate("""()=>{ const c = document.createElement('div'); c.className = 'tut-card on'; c.style.cssText = 'position:fixed;display:block;left:400px;top:0;width:480px;height:220px'; document.body.appendChild(c);
        const cv = space(), W = cv.clientWidth, H = cv.clientHeight, a = -Math.PI / 2, k = H / 2 - 30, kk = clearOfCards(W / 2, H / 2, a, k); c.remove();
        return { k: Math.round(k), kk: Math.round(kk), y: Math.round(H / 2 - kk) }; }""")
    check('home arrow: slides below a card that covers the top edge', r['kk'] < r['k'] and r['y'] > 220, json.dumps(r))
    # Systems on the ship card takes a real mouse click (it used to fall through to the space view)
    pg.evaluate("startDuel('raider')"); pg.wait_for_timeout(300)
    bb = pg.locator('#d-sys').bounding_box(); pg.mouse.click(bb['x'] + bb['width'] / 2, bb['y'] + bb['height'] / 2); pg.wait_for_timeout(200)
    check('PC: clicking Systems opens the systems panel', pg.evaluate("!document.getElementById('d-syspanel').hidden"))
    pg.click('#d-syspanel [data-close]'); pg.wait_for_timeout(200)
    check('PC: Close in the systems panel closes it', pg.evaluate("document.getElementById('d-syspanel').hidden"))
    pg.mouse.click(bb['x'] + bb['width'] / 2, bb['y'] + bb['height'] / 2); pg.wait_for_timeout(200); pg.keyboard.press('Escape'); pg.wait_for_timeout(200)
    check('PC: Esc closes the systems panel', pg.evaluate("document.getElementById('d-syspanel').hidden"))
    check('no page errors', not errs, str(errs[:3]))
    b.close()
print('PASS' if ok else 'FAIL')
