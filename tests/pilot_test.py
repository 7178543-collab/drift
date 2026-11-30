import os
ROOT=os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SHOTS=os.path.join(ROOT,'tests','shots'); os.makedirs(SHOTS,exist_ok=True)
from playwright.sync_api import sync_playwright
import json
URL='file://'+os.path.join(ROOT,'index.html')
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome')
    # PC
    pg=b.new_page(viewport={'width':1280,'height':800}); errs=[]
    pg.on('pageerror',lambda e:errs.append(str(e)))
    pg.route('**/fonts.googleapis.com/**',lambda r:r.abort())
    pg.goto(URL); pg.wait_for_timeout(500)
    # wheel zoom on grid
    z0=pg.evaluate('zoom'); g=pg.locator('#grid').bounding_box()
    pg.mouse.move(g['x']+g['width']/2,g['y']+g['height']/2); pg.mouse.wheel(0,-300); pg.wait_for_timeout(200)
    print('wheel zoom',z0,'->',pg.evaluate('zoom'))
    pg.click('#mode-select')
    for _ in range(8): pg.mouse.wheel(0,-300); pg.wait_for_timeout(60)
    v=pg.evaluate("[$('viewport').scrollLeft,$('viewport').scrollTop]")
    pg.mouse.move(640,400); pg.mouse.down(button='right'); pg.mouse.move(540,340,steps=5); pg.mouse.up(button='right')
    print('right-drag pan',v,'->',pg.evaluate("[$('viewport').scrollLeft,$('viewport').scrollTop]"))
    pg.click('#launch'); pg.wait_for_timeout(300)
    btn=pg.locator('#d-pick-list button').first; btn.click(); pg.wait_for_timeout(300)
    h0=pg.evaluate('D.me.head')
    pg.keyboard.down('KeyD'); pg.keyboard.down('KeyW'); pg.wait_for_timeout(1200); pg.keyboard.up('KeyD'); pg.keyboard.up('KeyW')
    print('pc turn', round(h0,2),'->',round(pg.evaluate('D.me.head'),2),'vel',pg.evaluate('Math.hypot(D.me.vel.x,D.me.vel.y).toFixed(2)'))
    pg.keyboard.press('Space'); pg.wait_for_timeout(300)
    print('fire btn', pg.locator('#d-fire').is_visible(), pg.locator('#d-fire').text_content())
    pg.screenshot(path=SHOTS+'/pilot_pc.png')
    print('pc errs',errs)
    # phone, touch
    ctx=b.new_context(viewport={'width':844,'height':390},has_touch=True,is_mobile=True)
    pg=ctx.new_page(); errs=[]; pg.on('pageerror',lambda e:errs.append(str(e)))
    pg.route('**/fonts.googleapis.com/**',lambda r:r.abort())
    pg.goto(URL); pg.wait_for_timeout(500)
    pg.click('#mode-select')
    # touch-drag a part in select mode via CDP-free synthetic pointer events
    res=pg.evaluate('''()=>{const g=$('grid'), r=g.getBoundingClientRect();
      const part=state.parts.find(p=>p.t==='lgun')||state.parts[state.parts.length-1];
      const x0=r.left+(part.x+0.5)*cellPx, y0=r.top+(part.y+0.5)*cellPx;
      const ev=(t,x,y)=>g.dispatchEvent(new PointerEvent(t,{pointerId:7,pointerType:'touch',clientX:x,clientY:y,bubbles:true,isPrimary:true}));
      const before=[part.x,part.y]; ev('pointerdown',x0,y0); for(let k=1;k<=6;k++) ev('pointermove',x0,y0-k*cellPx/3); ev('pointerup',x0,y0-2*cellPx);
      return {t:part.t,before,after:[part.x,part.y],msg:$('msg')?$('msg').textContent:''};}''')
    print('touch drag move',res)
    # two-finger pinch
    z0=pg.evaluate('zoom')
    pg.evaluate('''()=>{const g=$('grid'), r=g.getBoundingClientRect(), cx=r.left+r.width/2, cy=r.top+r.height/2;
      const ev=(t,id,x,y)=>g.dispatchEvent(new PointerEvent(t,{pointerId:id,pointerType:'touch',clientX:x,clientY:y,bubbles:true}));
      ev('pointerdown',1,cx-20,cy); ev('pointerdown',2,cx+20,cy); for(let k=1;k<=5;k++){ev('pointermove',1,cx-20-k*10,cy);ev('pointermove',2,cx+20+k*10,cy);} ev('pointerup',1,cx-70,cy); ev('pointerup',2,cx+70,cy);}''')
    print('pinch zoom',z0,'->',round(pg.evaluate('zoom'),2))
    pg.screenshot(path=SHOTS+'/yard_phone.png')
    print('status',pg.evaluate("$('status').textContent.slice(0,60)")); pg.evaluate('localStorage.clear()'); pg.reload(); pg.wait_for_timeout(400)
    pg.click('#launch'); pg.wait_for_timeout(300); print(pg.evaluate("[$('duel').hidden, dEl('d-pick').hidden, dEl('d-pick-list').innerHTML.slice(0,200)]")); pg.locator('#d-pick-list button').first.click(); pg.wait_for_timeout(300)
    print('stick visible',pg.locator('#d-stick').is_visible(),'boost',pg.locator('#d-boost').is_visible())
    s=pg.locator('#d-stick').bounding_box(); h0=pg.evaluate('D.me.head')
    pg.evaluate('''()=>{const s=dEl('d-stick'), r=s.getBoundingClientRect(), cx=r.left+r.width/2, cy=r.top+r.height/2;
      const ev=(t,x,y)=>s.dispatchEvent(new PointerEvent(t,{pointerId:3,pointerType:'touch',clientX:x,clientY:y,bubbles:true}));
      ev('pointerdown',cx,cy+60); window._st=ev;}''')
    pg.wait_for_timeout(1500)
    print('stick steer',round(h0,2),'->',round(pg.evaluate('D.me.head'),2),'(want ~1.57)')
    pg.screenshot(path=SHOTS+'/pilot_phone.png')
    print('phone errs',errs)
    b.close()
