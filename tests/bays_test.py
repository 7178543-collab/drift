# Building (Taylor): start in Taylor's Rest's 10x6 bay; a construction module on any ship opens Space build around it,
# so a ship can grow itself (stations are just big ships). Career: only those two; sandbox keeps the classic sizes.
import os
from playwright.sync_api import sync_playwright
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
ok = True
def check(name, cond, info=''):
    global ok; ok &= bool(cond); print(('OK  ' if cond else 'BAD ') + name, info)
opts = "[...document.getElementById('hull').options].map(o=>o.value)"
with sync_playwright() as p:
    b = p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox'])
    pg = b.new_page(viewport={'width': 1280, 'height': 800}); errs = []
    pg.on('pageerror', lambda e: errs.append(str(e))); pg.route('**/fonts.googleapis.com/**', lambda r: r.abort())
    pg.goto('file://' + os.path.join(ROOT, 'index.html')); pg.evaluate("localStorage.clear()"); pg.reload(); pg.wait_for_timeout(400)
    check('menu: the 20 station-era ships (Hornet, Wren added Dec 3)', pg.evaluate("Object.keys(PRESETS).length===20 && Object.values(PRESETS).every(p=>/bay$/.test(p.grp))"))
    check('opponents: Raider, the 20, Mirror, the race track, the ship tester', pg.evaluate("Object.entries(OPPONENTS).filter(([k,o])=>!o.hidden).length===24"))
    check('sandbox: classic sizes + Taylor’s Rest bay, no Space build without a module', pg.evaluate(opts) == ['shuttle', 'corvette', 'frigate', 'bay'])
    pg.evaluate("setDesign(centred(classDesign(5))); const occ=occupancy(); outer: for(let y=0;y<HULLS[state.hull].h;y++) for(let x=0;x<HULLS[state.hull].w;x++) if(fits('forgeS',x,y,occ,0)){ state.parts.push({t:'forgeS',x,y}); break outer; } render(); renderBays();")
    check('a construction module adds Space build', 'space' in pg.evaluate(opts))
    n = pg.evaluate("state.parts.length")
    pg.select_option('#hull', 'space'); pg.wait_for_timeout(200)
    check('Space build keeps the whole ship, in a 40×24 area', pg.evaluate("[state.hull, HULLS.space.w, HULLS.space.h, state.parts.length, analyse().errors]") == ['space', 40, 24, n, 0])
    pg.evaluate("state.parts.push({t:'forgeL',x:1,y:1}); syncBay()")
    check('the biggest module sets the area (large: 160×96)', pg.evaluate("[HULLS.space.w, HULLS.space.h]") == [160, 96])
    pg.evaluate("state.parts.pop(); career(true); renderBays()")
    check('career: Taylor’s Rest bay + Space build only', pg.evaluate(opts) == ['bay', 'space'])
    pg.evaluate("setDesign(centred(classDesign(10))); startDuel('raider')")
    check('career: frigate size is locked without a module', not pg.evaluate("bayOwned('frigate')"))
    check('modules cost real scrap in career', pg.evaluate("[partPrice('forgeS'), partPrice('forgeL')]")[0] >= 100)
    check('no page errors', not errs, str(errs[:3]))
    b.close()
print('PASS' if ok else 'FAIL')
