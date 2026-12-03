# Taylor Dec 3 (screenshot at 827 m/s, his ship at the left edge): the camera must keep up with your ship at any speed.
import os, json
from playwright.sync_api import sync_playwright
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
ok = True
def check(name, cond, info=''):
    global ok; ok &= bool(cond); print(('OK  ' if cond else 'BAD ') + name, info)
with sync_playwright() as p:
    b = p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox'])
    pg = b.new_page(viewport={'width': 1170, 'height': 540}, has_touch=True, is_mobile=True); errs = []
    pg.on('pageerror', lambda e: errs.append(str(e))); pg.route('**/*google*/**', lambda r: r.abort())
    pg.goto('file://' + os.path.join(ROOT, 'index.html')); pg.wait_for_timeout(400)
    RUN = """(mode)=>{ setDesign(centred(classDesign(0))); startDuel('tug'); setSpeed(0); D.cam.mode=mode; D.cam.ppt=6; const me=D.me; D.them.pos={x:me.pos.x+1e6,y:0};
        const v=827/M_PER_TILE; let worst=0; for(let i=0;i<300;i++){ me.vel={x:v,y:v*0.3}; me.pos.x+=me.vel.x/60; me.pos.y+=me.vel.y/60; updateCamera(1/60); if(i<30) continue;
          const s=worldToScreen(me.pos), r=space().getBoundingClientRect(); worst=Math.max(worst, Math.hypot(s.x-(r.left+r.width/2), s.y-(r.top+r.height/2))); }
        const r=space().getBoundingClientRect(); D.over={kind:'draw'}; return {worst:Math.round(worst), half:Math.round(Math.min(r.width,r.height)/2)}; }"""
    r = pg.evaluate(RUN, 'me')
    check('Follow: you at 827 m/s keeps your ship near the middle of the screen', r['worst'] < 20, json.dumps(r))
    r = pg.evaluate("""()=>{ setDesign(centred(classDesign(0))); startDuel('tug'); setSpeed(0); D.cam.mode='me'; updateCamera(1/60); D.cam.mode='both'; const x0=D.cam.x; updateCamera(1/60); const step=Math.abs(D.cam.x-x0);
        const tx=(D.me.pos.x+D.them.pos.x)/2, gap=Math.abs(tx-x0); D.over={kind:'draw'}; return {step:+step.toFixed(1), gap:+gap.toFixed(1)}; }""")
    check('switching Follow still eases over (no jump)', r['gap'] == 0 or r['step'] < r['gap'] * 0.2, json.dumps(r))
    check('no page errors', not errs, str(errs[:3]))
    b.close()
print('PASS' if ok else 'FAIL')
