"""Hangar view wired into the shipyard: open from the header button, toggle internals,
close, empty hull, PC and sideways phone. Run: python3 tests/hangar_view_test.py"""
import os
from playwright.sync_api import sync_playwright
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SHOTS = os.path.join(ROOT, 'tests', 'shots'); os.makedirs(SHOTS, exist_ok=True)
FPS = """()=>new Promise(r=>{let f=0,s=performance.now();(function l(){f++; if(performance.now()-s<2000) requestAnimationFrame(l); else r(f/2)})()})"""
ok = True
with sync_playwright() as p:
    b = p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox'])
    for name, vp, touch in [('pc', {'width': 1280, 'height': 800}, False), ('phone', {'width': 844, 'height': 390}, True)]:
        ctx = b.new_context(viewport=vp, has_touch=touch, is_mobile=touch)
        pg = ctx.new_page(); errs = []; pg.on('pageerror', lambda e: errs.append(str(e)))
        pg.route('**/fonts.googleapis.com/**', lambda r: r.abort())
        pg.goto('file://' + os.path.join(ROOT, 'index.html')); pg.wait_for_timeout(300)
        # empty hull first
        pg.evaluate("setDesign({hull:'corvette',parts:[]})")
        btn = pg.locator('#hangar-btn')
        vis = btn.is_visible() and btn.bounding_box()['x'] + btn.bounding_box()['width'] <= vp['width']
        btn.click(); pg.wait_for_timeout(200)
        empty_ok = pg.locator('#hangar-empty').is_visible()
        pg.click('#hangar-close')
        # a real design
        pg.evaluate("setDesign(centred(FIXTURES.bomber.f()))")
        btn.click(); pg.wait_for_timeout(700)
        pg.screenshot(path=f'{SHOTS}/hangarview_{name}.png')
        bb = pg.locator('#hangar-cv').bounding_box()
        covers = pg.locator('#hangar-sheet').bounding_box() == {'x': 0, 'y': 0, 'width': vp['width'], 'height': vp['height']} and bb['height'] > vp['height'] * 0.6
        fps = pg.evaluate(FPS)
        pg.click('#hangar-inside'); pg.wait_for_timeout(500)
        pg.screenshot(path=f'{SHOTS}/hangarview_{name}_inside.png')
        pressed = pg.get_attribute('#hangar-inside', 'aria-pressed')
        pg.click('#hangar-close'); pg.wait_for_timeout(200)
        closed = pg.locator('#hangar-sheet').is_hidden() and pg.evaluate('hangarApi === null')
        # shipyard still works: launch a duel
        pg.click('#launch'); pg.wait_for_timeout(400)
        duel = pg.locator('#duel').is_visible() or pg.locator('#d-pick').is_visible()
        res = dict(full_screen=covers, button_visible=vis, empty_msg=empty_ok, fps=fps, internals=pressed == 'true', closed=closed, launch_ok=duel, errors=errs)
        print(name, res)
        ok &= covers and vis and empty_ok and fps >= 50 and pressed == 'true' and closed and duel and not errs
        ctx.close()
    b.close()
print('PASS' if ok else 'FAIL')
raise SystemExit(0 if ok else 1)
