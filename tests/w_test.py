import os
ROOT=os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SHOTS=os.path.join(ROOT,'tests','shots'); os.makedirs(SHOTS,exist_ok=True)
from playwright.sync_api import sync_playwright
URL='file://'+os.path.join(ROOT,'index.html')
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome')
    for nm,vp,touch in [('pc',(1280,800),False),('land',(844,390),True),('port',(390,844),True)]:
        ctx=b.new_context(viewport={'width':vp[0],'height':vp[1]},has_touch=touch,is_mobile=touch)
        pg=ctx.new_page(); errs=[]; pg.on('pageerror',lambda e:errs.append(str(e)))
        pg.route('**/fonts.googleapis.com/**',lambda r:r.abort()); pg.goto(URL); pg.wait_for_timeout(400)
        pg.evaluate("setDesign(centred(FIXTURES.bomber.f()))"); pg.wait_for_timeout(200)
        print(nm,'yard status',pg.evaluate("$('status').textContent.slice(0,40)"))
        pg.screenshot(path=f'{SHOTS}/w_yard_{nm}.png')
        pg.click('#launch'); pg.wait_for_timeout(300)
        pg.locator('#d-pick-list [data-opp=raider]').click(); pg.wait_for_timeout(1500)
        # tap enemy to lock
        s=pg.evaluate("worldToScreen(D.them.pos)")
        if touch: pg.touchscreen.tap(s['x'],s['y'])
        else: pg.mouse.click(s['x'],s['y'])
        pg.wait_for_timeout(300)
        print(nm,'locking',pg.evaluate("D.me.locking"))
        # bomb a spot near the enemy
        s=pg.evaluate("worldToScreen({x:D.them.pos.x-20,y:D.them.pos.y})")
        if touch: pg.touchscreen.tap(s['x'],s['y'])
        else: pg.mouse.move(s['x'],s['y']); pg.mouse.click(s['x'],s['y'])
        pg.wait_for_timeout(200)
        print(nm,'proj',pg.evaluate("D.proj.length"), 'log', pg.evaluate("D.log.slice(-3).map(l=>l.text)"))
        pg.wait_for_timeout(2500)
        print(nm,'lock',pg.evaluate("D.me.lock.toFixed(2)"), pg.evaluate("dEl('d-tgt').textContent"), 'T',pg.evaluate("D.T"))
        pg.screenshot(path=f'{SHOTS}/w_duel_{nm}.png')
        print(nm,'errs',errs)
    b.close()
