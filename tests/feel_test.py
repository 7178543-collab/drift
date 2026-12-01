"""Batch 1 feel fixes (Taylor 2026-12-01):
- a thumb anywhere on the left of the screen is the movement stick, centred where it lands (no camera pan)
- the camera follows your ship by default; a finger-pan looks around, then comes back after 4 s
- a world-fixed grid is drawn, and the zoom label says its spacing
- hulls never collide: two ships can sit on the same spot
Run: python3 tests/feel_test.py"""
import os, json
from playwright.sync_api import sync_playwright
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
ok = True
def check(name, cond, info=''):
    global ok
    ok &= bool(cond); print(('OK  ' if cond else 'BAD ') + name, info)
PTR = "(t,x,y,id)=>space().dispatchEvent(new PointerEvent(t,{pointerId:id,pointerType:'touch',clientX:x,clientY:y,bubbles:true,isPrimary:id===1}))"
with sync_playwright() as p:
    b = p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox'])
    ctx = b.new_context(viewport={'width': 844, 'height': 390}, has_touch=True, is_mobile=True); pg = ctx.new_page(); errs = []
    pg.on('pageerror', lambda e: errs.append(str(e))); pg.route('**/fonts.googleapis.com/**', lambda r: r.abort())
    pg.goto('file://' + os.path.join(ROOT, 'index.html')); pg.wait_for_timeout(400)
    pg.evaluate("localStorage.removeItem('drift.stick')"); pg.reload(); pg.wait_for_timeout(300)
    pg.evaluate('setDesign(centred(classDesign(5)))'); pg.click('#launch'); pg.wait_for_timeout(300); pg.locator('#d-pick-list button').first.click(); pg.wait_for_timeout(400)
    pg.evaluate("setSpeed(0)")

    check('camera follows your ship from the start', pg.evaluate("D.cam.mode==='me'"))

    # floating stick: touch at (200,200), well away from the fixed stick, drag up 50 px
    r = pg.evaluate("(()=>{ const P=" + PTR + "; const cam0={x:D.cam.x,y:D.cam.y}; P('pointerdown',200,200,7); const stk=dEl('d-stick').getBoundingClientRect(); const c={x:stk.left+stk.width/2,y:stk.top+stk.height/2};"
                    " P('pointermove',200,150,7); const dir=D.input.dir; const out={centre:[Math.round(c.x),Math.round(c.y)], dir: dir&&{a:+dir.a.toFixed(2),m:+dir.m.toFixed(2)}, mode:D.cam.mode, camMoved: Math.hypot(D.cam.x-cam0.x,D.cam.y-cam0.y)};"
                    " P('pointerup',200,150,7); out.after=D.input.dir; out.back=dEl('d-stick').style.transform; return out; })()")
    check('left-side touch puts the stick centre under the thumb', abs(r['centre'][0] - 200) <= 2 and abs(r['centre'][1] - 200) <= 2, json.dumps(r))
    check('dragging it steers (up the screen)', r['dir'] and abs(r['dir']['a'] + 1.57) < 0.05 and r['dir']['m'] > 0.3, json.dumps(r))
    check('a left-side drag never pans the camera', r['mode'] == 'me' and r['camMoved'] < 0.001, json.dumps(r))
    check('lifting the thumb lets go and the stick goes home', r['after'] is None and r['back'] == '', json.dumps(r))

    # right side: a drag still pans and leaves follow, then comes back after 4 s
    r = pg.evaluate("(()=>{ const P=" + PTR + "; P('pointerdown',650,200,8); P('pointermove',600,180,8); P('pointerup',600,180,8); return D.cam.mode; })()")
    check('right-side drag pans (follow off for a look)', r == 'free', r)
    pg.evaluate("D.cam.panT = performance.now() - 5000"); pg.wait_for_timeout(300)
    check('4 s after the pan the camera follows you again', pg.evaluate("D.cam.mode") == 'me')

    # grid label
    lab = pg.evaluate("dEl('d-zoom').textContent")
    check('zoom label shows the grid spacing', 'grid' in lab, lab)
    check('grid step grows as you zoom out', pg.evaluate("gridStep(0.05) > gridStep(1) && gridStep(1) > gridStep(20)"))

    # no hull collision
    r = pg.evaluate("(()=>{ D.them.pos={x:D.me.pos.x,y:D.me.pos.y}; separate(); return Math.hypot(D.them.pos.x-D.me.pos.x, D.them.pos.y-D.me.pos.y); })()")
    check('ships on the same spot are not pushed apart', r < 1e-9, str(r))
    check('no page errors', not errs, str(errs))
    b.close()
print('ALL OK' if ok else 'FAILED'); raise SystemExit(0 if ok else 1)
