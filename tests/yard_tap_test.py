# Shipyard on a sideways phone: a wobbly finger tap still places, parts go centred on the finger, failed taps say why (toast).
import os, json
from playwright.sync_api import sync_playwright
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
ok = True
def check(name, cond, info=''):
    global ok; ok &= bool(cond); print(('OK  ' if cond else 'BAD ') + name, info)
with sync_playwright() as p:
    b = p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox'])
    pg = b.new_page(viewport={'width': 900, 'height': 415}, has_touch=True, is_mobile=True, device_scale_factor=2.6); errs = []
    pg.on('pageerror', lambda e: errs.append(str(e))); pg.route('**/fonts.googleapis.com/**', lambda r: r.abort())
    pg.goto('file://' + os.path.join(ROOT, 'index.html')); pg.wait_for_timeout(500)
    tap = """([sx,sy,wob])=>{ const g=document.getElementById('grid'), r=g.getBoundingClientRect(), x=r.left+(sx+0.5)*cellPx, y=r.top+(sy+0.5)*cellPx;
      const ev=(t,dx)=>g.dispatchEvent(new PointerEvent(t,{bubbles:true,pointerId:7,pointerType:'touch',isPrimary:true,clientX:x+dx,clientY:y+dx/2,button:0}));
      ev('pointerdown',0); ev('pointermove',wob); ev('pointerup',wob); return state.parts.length; }"""
    pg.evaluate("()=>{ setDesign({hull:Object.keys(HULLS).find(k=>HULLS[k].w>=20)||state.hull, parts:[]}); { const H=HULLS[state.hull]; for(let y=0;y<H.h;y++) for(let x=0;x<H.w;x++) state.blocks[x+','+y]=1; } selected='cargo'; mirrorMode=false; render(); }")
    d = pg.evaluate("()=>[PARTS.cargo.w,PARTS.cargo.h,HULLS[state.hull].w,HULLS[state.hull].h]")
    n = pg.evaluate(tap, [6, 6, 12])
    check('a tap with a 12 px finger wobble still places the part', n == 1, json.dumps(d))
    pos = pg.evaluate("()=>state.parts[0] && [state.parts[0].x,state.parts[0].y]")
    w, h = d[0], d[1]
    check('the part is centred on the tapped slot', pos == [6 - (w - 1) // 2, 6 - (h - 1) // 2] or (w == 1 and pos == [6, 6]), json.dumps(pos))
    big = pg.evaluate("()=>{ const id=Object.keys(PARTS).find(k=>PARTS[k].w>=3&&PARTS[k].h>=3&&!PARTS[k].retired); selected=id; state.parts=[]; for(let y=0;y<HULLS[state.hull].h;y++) for(let x=0;x<HULLS[state.hull].w;x++) if((x+y)%2===0) state.parts.push({t:'cargo',x,y}); render(); return id }")
    pg.evaluate(tap, [5, 4, 0])
    t = pg.evaluate("()=>{const t=document.getElementById('ytoast'); return t && t.classList.contains('on') && getComputedStyle(t).display!=='none' ? t.innerText : ''}")
    check('a tap that fails pops up why', 'fit' in t.lower() or 'slot' in t.lower(), big + ': ' + t[:80] + ' | msg: ' + pg.inner_text('#msg')[:80] + ' | n=' + str(pg.evaluate('state.parts.length')))
    pg.evaluate("()=>{document.getElementById('ytoast').classList.remove('on'); partMsg();}")
    check('plain hints stay quiet', not pg.evaluate("()=>document.getElementById('ytoast').classList.contains('on')"))
    check('a big drag still scrolls instead of placing', pg.evaluate(tap, [12, 3, 40]) == pg.evaluate("()=>state.parts.length"))
    # mirror placing: pairs across the centre line, removed in pairs
    m = pg.evaluate("""()=>{ state.parts=[]; mirrorMode=true; selected='cargo'; eraseMode=false; selectMode=false; render(); return 0; }""")
    n = pg.evaluate(tap, [4, 1, 0]); H = pg.evaluate("HULLS[state.hull].h")
    ys = sorted(pg.evaluate("state.parts.map(q=>q.y)"))
    check('mirror on: one tap places a pair, mirrored top/bottom', n == 2 and ys == [1, H - 2], json.dumps(ys))
    pg.evaluate("()=>{ eraseMode=true; render(); }"); n = pg.evaluate(tap, [4, H - 2, 0])
    check('mirror on: removing one removes its twin', n == 0)
    pg.evaluate("()=>{ eraseMode=false; mirrorMode=false; render(); }"); n = pg.evaluate(tap, [4, 1, 0])
    check('mirror off: one part per tap', n == 1)
    check('no page errors', not errs, str(errs[:3]))
    b.close()
print('PASS' if ok else 'FAIL')
