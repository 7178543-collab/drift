# Career bays (Taylor: limited only by the bays you have, bigger bays harder to get): start with shuttle + corvette, buy bigger ones with scrap.
import os
from playwright.sync_api import sync_playwright
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
ok = True
def check(name, cond, info=''):
    global ok; ok &= bool(cond); print(('OK  ' if cond else 'BAD ') + name, info)
with sync_playwright() as p:
    b = p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox'])
    pg = b.new_page(viewport={'width': 1280, 'height': 800}); errs = []
    pg.on('pageerror', lambda e: errs.append(str(e))); pg.route('**/fonts.googleapis.com/**', lambda r: r.abort())
    pg.goto('file://' + os.path.join(ROOT, 'index.html')); pg.evaluate("localStorage.clear()"); pg.reload(); pg.wait_for_timeout(400)
    check('sandbox: every bay open', pg.evaluate("Object.keys(HULLS).every(bayOwned)"))
    pg.evaluate("career(true); renderBays()")
    check('career: shuttle and corvette open, frigate locked', pg.evaluate("bayOwned('shuttle') && bayOwned('corvette') && !bayOwned('frigate')"))
    check('locked bays show their price in the yard menu', '🔒 150' in pg.evaluate("$('hull').innerHTML"))
    check('bigger bays cost more', pg.evaluate("const v=Object.keys(HULLS).map(k=>BAY_PRICE[k]); v.every((x,i)=>!i||x>=v[i-1])"))
    pg.on('dialog', lambda d: d.accept())
    pg.select_option('#hull', 'frigate'); pg.wait_for_timeout(100)
    check('no scrap: picking a locked bay stays put', pg.evaluate("state.hull") != 'frigate', pg.evaluate("state.hull"))
    pg.evaluate("setDesign(centred(classDesign(10))); startDuel('raider')")
    check('career: a frigate design will not launch without the bay', pg.evaluate("document.getElementById('duel').hidden") and 'bay' in pg.evaluate("$('msg').textContent"))
    pg.evaluate("scrap(200); setDesign(centred(ladderDesign(0)))"); pg.select_option('#hull', 'frigate'); pg.wait_for_timeout(100)
    check('with 200 scrap: buying the frigate bay works and costs 150', pg.evaluate("state.hull==='frigate' && bayOwned('frigate') && scrap()===50"), str(pg.evaluate("[state.hull, scrap()]")))
    check('no page errors', not errs, str(errs[:3]))
    b.close()
print('PASS' if ok else 'FAIL')
