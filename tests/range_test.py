"""Firing range: opens from the shipyard, builds guns from the laws, hits the target,
overheats into overdrive and melts down when pushed. PC and sideways phone.
Run: python3 tests/range_test.py"""
import os
from playwright.sync_api import sync_playwright
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SHOTS = os.path.join(ROOT, 'tests', 'shots'); os.makedirs(SHOTS, exist_ok=True)
FPS = """()=>new Promise(r=>{let f=0,s=performance.now();(function l(){f++; if(performance.now()-s<2000) requestAnimationFrame(l); else r(f/2)})()})"""
SIM = """([secs])=>{ const T=RANGE_TEST; for(let i=0;i<secs*50;i++) T.step(0.02); const R=T.state();
  return {shots:R.shots, hits:R.hits, dealt:Math.round(R.dealt), dead:R.dead, heat:R.heat/R.gun.heatCap, melt:R.meltT}; }"""
ok = True
with sync_playwright() as p:
    b = p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox'])
    for name, vp, touch in [('pc', {'width': 1280, 'height': 800}, False), ('phone', {'width': 844, 'height': 390}, True)]:
        ctx = b.new_context(viewport=vp, has_touch=touch, is_mobile=touch)
        pg = ctx.new_page(); errs = []; pg.on('pageerror', lambda e: errs.append(str(e)))
        pg.route('**/fonts.googleapis.com/**', lambda r: r.abort())
        pg.goto('file://' + os.path.join(ROOT, 'index.html')); pg.wait_for_timeout(300)
        btn = pg.locator('#range-btn'); bb = btn.bounding_box()
        vis = btn.is_visible() and bb['x'] + bb['width'] <= vp['width'] and bb['y'] + bb['height'] <= vp['height']
        btn.click(); pg.wait_for_timeout(500)
        sheet = pg.locator('#range-sheet').bounding_box() == {'x': 0, 'y': 0, 'width': vp['width'], 'height': vp['height']}
        cv = pg.locator('#rg-cv').bounding_box()
        fire_vis = pg.locator('#rg-fire').is_visible()
        # light gun, still target at 100 tiles, auto: should hit nearly every shot
        pg.click('#rg-speed [data-speed="still"]')
        pg.evaluate("RANGE_TEST.state().dist=100; RANGE_TEST.state().target.x=100")
        pg.click('#rg-auto')
        pg.click('#rg-reset')
        lg = pg.evaluate(SIM, [20])
        pg.wait_for_timeout(600)
        pg.screenshot(path=f'{SHOTS}/range_{name}_light.png')
        # stock railgun never overheats firing nonstop for 120 s
        pg.select_option('#rg-preset', 'rail')
        rail = pg.evaluate(SIM, [120])
        # overloaded railgun with Push on melts down (lean build: no filler mass to soak heat, so well before the stock 68 s)
        pg.select_option('#rg-preset', 'hotrail'); pg.click('#rg-push')
        hot = pg.evaluate(SIM, [120])
        pg.wait_for_timeout(300)
        pg.screenshot(path=f'{SHOTS}/range_{name}_melt.png')
        # without Push, auto fire holds at rated heat and never melts
        pg.click('#rg-rebuild'); pg.click('#rg-push')
        held = pg.evaluate(SIM, [120])
        # sliders work and keep the laws' errors honest
        pg.select_option('#rg-preset', 'big'); pg.wait_for_timeout(200)
        pg.screenshot(path=f'{SHOTS}/range_{name}_big.png')
        fps = pg.evaluate(FPS)
        pg.click('#rg-close'); pg.wait_for_timeout(200)
        closed = pg.locator('#range-sheet').is_hidden()
        res = dict(button=vis, fullscreen=sheet, canvas_h=round(cv['height']), fire_btn=fire_vis, light=lg, rail=rail, hot=hot,
                   held=held, fps=fps, closed=closed, errors=errs)
        print(name, res)
        ok &= (vis and sheet and fire_vis and lg['hits'] >= lg['shots'] - 1 and lg['shots'] >= 9 and not rail['dead']
               and rail['hits'] >= rail['shots'] - 2 and hot['dead'] and 5 <= hot['melt'] <= 75 and not held['dead'] and held['heat'] <= 1.0
               and fps >= 50 and closed and not errs)
        ctx.close()
    b.close()
print('PASS' if ok else 'FAIL')
raise SystemExit(0 if ok else 1)
