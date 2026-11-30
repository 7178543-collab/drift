"""Gun designer: paint a gun on the grid by hand, the laws check it, then test-fire it.
Also stock blueprints, meltdown with Push, PC and sideways phone.
Run: python3 tests/guns_test.py"""
import os
from playwright.sync_api import sync_playwright
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SHOTS = os.path.join(ROOT, 'tests', 'shots'); os.makedirs(SHOTS, exist_ok=True)
FPS = """()=>new Promise(r=>{let f=0,s=performance.now();(function l(){f++; if(performance.now()-s<2000) requestAnimationFrame(l); else r(f/2)})()})"""
SIM = """([secs])=>{ const T=GUNS_TEST; for(let i=0;i<secs*50;i++) T.step(0.02); const G=T.state();
  return {shots:G.shots, hits:G.hits, dealt:Math.round(G.dealt), dead:G.dead, heat:+(G.heat/G.gun.heatCap).toFixed(2), melt:G.meltT}; }"""
ok = True
with sync_playwright() as p:
    b = p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox'])
    for name, vp, touch in [('pc', {'width': 1280, 'height': 800}, False), ('phone', {'width': 844, 'height': 390}, True)]:
        ctx = b.new_context(viewport=vp, has_touch=touch, is_mobile=touch)
        pg = ctx.new_page(); errs = []; pg.on('pageerror', lambda e: errs.append(str(e)))
        pg.route('**/fonts.googleapis.com/**', lambda r: r.abort())
        pg.goto('file://' + os.path.join(ROOT, 'index.html')); pg.wait_for_timeout(300)
        pg.evaluate("localStorage.removeItem('drift.gun.v1')")
        btn = pg.locator('#guns-btn'); bb = btn.bounding_box()
        vis = btn.is_visible() and bb['x'] + bb['width'] <= vp['width']
        btn.click(); pg.wait_for_timeout(400)
        pg.select_option('#gy-stock', 'lgun'); pg.wait_for_timeout(100)   # yards open on a slider gun now; check the stock light gun
        full = pg.locator('#gy-sheet').bounding_box() == {'x': 0, 'y': 0, 'width': vp['width'], 'height': vp['height']}
        stock_ok = pg.evaluate("GUNS_TEST.state().gun.errors.length === 0 && Math.round(GUNS_TEST.state().gun.dmg) === 8")
        # paint a calibre-1 cannon by hand on the Small grid: clear, then click cells
        if pg.get_attribute('#gq-adv', 'aria-pressed') != 'true': pg.click('#gq-adv')   # painting lives under Advanced
        pg.click('#gy-clear')
        geo = pg.evaluate("""()=>{ const cv=document.getElementById('gy-cv'), r=cv.getBoundingClientRect(), W=cv.clientWidth, H=cv.clientHeight-50, g=LAWS.GRID.S;
            const cell=Math.max(6,Math.floor(Math.min((W-40)/g.w,(H-30)/g.h))); return {l:r.left+Math.floor((W-cell*g.w)/2), t:r.top+Math.floor(16+(H-16-cell*g.h)/2), cell}; }""")
        at = lambda x, y: (geo['l'] + (x + 0.5) * geo['cell'], geo['t'] + (y + 0.5) * geo['cell'])
        def paint(tool, cells):
            pg.click(f'#gy-pal [data-t="{tool}"]')
            for x, y in cells:
                pg.mouse.click(*at(x, y))
        # Small grid is 5x3 for calibre 1; the run snaps to the centre line with its muzzle on the right edge
        paint('barrel', [(1, 0)])
        snapped = pg.evaluate("JSON.stringify(GUNS_TEST.state().layout.cells)") == '{"4,1":"barrel"}'
        paint('barrel', [(3, 1), (2, 1)])
        no_breech_err = pg.evaluate("GUNS_TEST.state().gun.errors.some(e => e.includes('breech'))") and snapped
        paint('breech', [(1, 1)])
        paint('mag', [(0, 1)])
        paint('frame', [(0, 0), (0, 2), (2, 2), (3, 2)])
        paint('ring', [(1, 0)])
        paint('rad', [(2, 0)])
        g = pg.evaluate("(()=>{const g=GUNS_TEST.state().gun; return {err:g.errors, cal:g.spec.cal, len:g.spec.len, dmg:g.dmg, turret:g.turret, mass:g.mass};})()")
        built = not g['err'] and g['cal'] == 1 and g['len'] == 3 and g['turret']
        pg.screenshot(path=f'{SHOTS}/guns_{name}_design.png')
        # muzzle blocked is an error
        paint('frame', [(3, 0)]); pg.mouse.click(*at(3, 0))
        pg.click('#gy-erase'); pg.mouse.click(*at(3, 0))
        # test fire the hand-built gun at a still target
        pg.click('#gy-go'); pg.wait_for_timeout(300)
        mode = pg.evaluate("GUNS_TEST.state().mode")
        pg.click('#gy-speed [data-speed="still"]')
        pg.evaluate("(()=>{const G=GUNS_TEST.state(); G.dist=80; G.target.x=80;})()")
        pg.click('#gy-auto'); pg.click('#gy-reset')
        hand = pg.evaluate(SIM, [20])
        pg.wait_for_timeout(500)
        pg.screenshot(path=f'{SHOTS}/guns_{name}_test.png')
        # stock railgun: fixed mount, never overheats; overload it with capacitors + Push and it melts
        pg.click('#gy-back'); pg.select_option('#gy-stock', 'rail'); pg.wait_for_timeout(200)
        pg.screenshot(path=f'{SHOTS}/guns_{name}_rail_design.png')
        rail_fixed = pg.evaluate("GUNS_TEST.state().gun.turret === false && GUNS_TEST.state().gun.errors.length === 0")
        pg.click('#gy-go'); rail = pg.evaluate(SIM, [60])
        pg.evaluate("""(()=>{ const G=GUNS_TEST.state(); let n=0; for (const k of Object.keys(G.layout.cells)) if (G.layout.cells[k]==='frame' && n<25) { G.layout.cells[k]='cap'; n++; } GUNS_TEST.changed(); })()""")
        pg.click('#gy-push')
        hot = pg.evaluate(SIM, [120])
        pg.wait_for_timeout(300)
        pg.screenshot(path=f'{SHOTS}/guns_{name}_melt.png')
        fps = pg.evaluate(FPS)
        pg.click('#gy-close'); closed = pg.locator('#gy-sheet').is_hidden()
        res = dict(button=vis, full=full, stock_ok=stock_ok, breech_err=no_breech_err, hand=g, built=built, mode=mode, fire=hand,
                   rail_fixed=rail_fixed, rail=rail, hot=hot, fps=fps, closed=closed, errors=errs)
        print(name, res)
        ok &= (vis and full and stock_ok and no_breech_err and built and mode == 'test' and hand['shots'] >= 9 and hand['hits'] >= hand['shots'] - 1
               and rail_fixed and not rail['dead'] and rail['hits'] >= rail['shots'] - 1 and hot['dead'] and fps >= 50 and closed and not errs)
        ctx.close()
    b.close()
print('PASS' if ok else 'FAIL')
raise SystemExit(0 if ok else 1)
