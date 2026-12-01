import os
ROOT=os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SHOTS=os.path.join(ROOT,'tests','shots'); os.makedirs(SHOTS,exist_ok=True)
from playwright.sync_api import sync_playwright
URL='file://'+os.path.join(ROOT,'index.html')
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome')
    pg=b.new_page(viewport={'width':1280,'height':800}); errs=[]
    pg.on('pageerror',lambda e:errs.append(str(e)))
    pg.route('**/fonts.googleapis.com/**',lambda r:r.abort())
    pg.goto(URL); pg.wait_for_timeout(400)
    for k in ['needle','waspnest','bomber']:
        iss=pg.evaluate(f"(()=>{{setDesign(FIXTURES['{k}'].f()); const s=analyse(); return [s.used+'/'+s.slots, (s.issues||[]).map(x=>x[1]).join(' | ')]}})()")
        print(k, iss)
    pg.evaluate("setDesign(FIXTURES.waspnest.f())")
    # group assign: select first two lguns -> group 3
    pg.click('#mode-select')
    pg.evaluate("sel.clear(); state.parts.forEach((p,i)=>{if(p.t==='lgun'&&sel.size<2) sel.add(i)}); render(); $('seltools').hidden=false")
    pg.click('#sel-grp [data-grp="3"]'); print('msg:',pg.inner_text('#msg')[:90])
    print('code keeps g:', decode(encode()) if False else pg.evaluate("decode(encode()).parts.filter(p=>p.g===3).length"))
    pg.screenshot(path=SHOTS+'/grp_yard.png')
    pg.click('#launch'); pg.wait_for_timeout(300)
    pg.locator('#d-pick-list button').first.click(); pg.wait_for_timeout(300)
    print('ship rcs', pg.evaluate("[D.me.st.rcs, D.me.st.mass, D.me.parts.filter(p=>p.g===3).length]"))
    print('buttons', [pg.inner_text(f'#d-g{g}') for g in (1,2,3)], pg.is_hidden('#d-g2'))
    pg.evaluate("D.speed=1"); 
    v=lambda: pg.evaluate("Math.hypot(D.me.vel.x,D.me.vel.y).toFixed(1)")
    pg.keyboard.down('KeyW'); pg.wait_for_timeout(2500); pg.keyboard.up('KeyW')
    print('after W', v()); pg.wait_for_timeout(1500); print('coast 1.5s', v())
    h0=pg.evaluate('D.me.head'); pg.keyboard.down('KeyD'); pg.wait_for_timeout(800); pg.keyboard.up('KeyD')
    print('pivot', round(pg.evaluate('D.me.head')-h0,2),'speed still', v())
    pg.keyboard.down('KeyS'); pg.wait_for_timeout(2500); pg.keyboard.up('KeyS'); print('after brake', v())
    pg.keyboard.down('KeyE'); pg.wait_for_timeout(1000); pg.keyboard.up('KeyE'); print('after strafe', v())
    pg.keyboard.press('Digit1'); pg.wait_for_timeout(100); print('g1', pg.inner_text('#d-g1'), pg.evaluate("D.auto[1]"))
    pg.screenshot(path=SHOTS+'/flight_pc.png')
    print('errs',errs)
    ctx=b.new_context(viewport={'width':844,'height':390},has_touch=True,is_mobile=True)
    pg=ctx.new_page(); e2=[]; pg.on('pageerror',lambda e:e2.append(str(e)))
    pg.route('**/fonts.googleapis.com/**',lambda r:r.abort())
    pg.goto(URL); pg.wait_for_timeout(400)
    pg.evaluate("setDesign(FIXTURES.needle.f())")
    pg.evaluate("openLaunch()"); pg.wait_for_timeout(300)
    pg.locator('#d-pick-list button').first.click(); pg.wait_for_timeout(300)
    pg.evaluate("D.me.vel.x=60"); 
    bb=pg.locator('#d-ab').bounding_box(); print('auto-brake slider visible', pg.is_visible('#d-ab'), bb)   # the brake button became the auto-brake slider
    pg.screenshot(path=SHOTS+'/flight_phone.png'); print('phone errs',e2)
