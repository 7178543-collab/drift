# Taylor 2026-11-30 PC list 13 + 15: autopilot only flies (follow / circle / strafe), lock only locks, you fire;
# no lock = fire at the mouse (hold shows the line); missiles track the lock or follow the mouse while held.
import os, json
from playwright.sync_api import sync_playwright
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
ok = True
def check(name, cond, info=''):
    global ok; ok &= bool(cond); print(('OK  ' if cond else 'BAD ') + name, info)
STEP = "const step=s=>{ for(let t=0;t<s;t+=0.05){ D.ships.forEach(q=>steer(q,0.05)); separate(); stepProj(0.05); stepMissiles(0.05); D.clock+=0.05; stepVolley(); D.acc+=0.05; while(D.acc>=TICK&&!D.over){D.acc-=TICK;combatTick();} } };"
with sync_playwright() as p:
    b = p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox'])
    pg = b.new_page(viewport={'width': 1280, 'height': 800}); errs = []
    pg.on('pageerror', lambda e: errs.append(str(e))); pg.route('**/fonts.googleapis.com/**', lambda r: r.abort())
    pg.goto('file://' + os.path.join(ROOT, 'index.html')); pg.evaluate("localStorage.clear()"); pg.reload(); pg.wait_for_timeout(400)
    pg.click('#launch'); pg.wait_for_timeout(300); pg.evaluate("setDesign(centred(classDesign(5))); startDuel('tug'); setSpeed(0); 0")
    seen = [pg.inner_text('#d-helm')]; pg.click('#d-helm'); seen.append(pg.inner_text('#d-helm')); modes = []
    for _ in range(5): modes.append(pg.inner_text('#d-helm-mode')); pg.click('#d-helm-mode'); pg.wait_for_timeout(30)
    pg.click('#d-helm'); seen.append(pg.inner_text('#d-helm'))
    check('autopilot: one tap on, one tap off; mode button cycles Follow, Circle L/R, Strafe L/R', seen == ['Autopilot: off', 'Autopilot: ON', 'Autopilot: off'] and modes == ['Follow', 'Circle L', 'Circle R', 'Strafe L', 'Strafe R'] and pg.evaluate("D.me.orders.helm")=='pilot', json.dumps([seen, modes]))
    for mode in ['follow', 'circleL', 'strafeR']:
        r = pg.evaluate("(mode)=>{ " + STEP + """ startDuel('tug'); setSpeed(0); const me=D.me, th=D.them; me.orders.helm=mode; me.locking=true;
            step(20); const ds=[], a=[]; let locked=0; for(let i=0;i<40;i++){ step(1); ds.push(dist(me,th)); a.push(Math.atan2(me.pos.y-th.pos.y, me.pos.x-th.pos.x)); if(me.lock>=1) locked++; }
            let sw=0; for(let i=1;i<a.length;i++) sw+=angNorm(a[i]-a[i-1]);
            return {mode, dMin:Math.round(Math.min(...ds)), dMax:Math.round(Math.max(...ds)), lockR:me.st.lockR, sweep:+sw.toFixed(2), locked, dealt:Math.round(me.dealt), shots:D.shots.filter(s=>s.side===me.side).length}; }""", mode)
        check(mode + ': stays inside lock range and holds the lock', r['dMax'] < r['lockR'] and r['locked'] >= 35, json.dumps(r))
        check(mode + ': the autopilot never fires', r['shots'] == 0)
        if mode != 'follow': check(mode + ': goes round them', abs(r['sweep']) > 0.5)   # Kestrel C strafes slowly: 45-70 degrees in this window
    # left really is left (anticlockwise on screen, y down)
    sw = pg.evaluate("()=>{ " + STEP + """ const out={}; for(const m of ['circleL','circleR']){ startDuel('tug'); setSpeed(0); const me=D.me, th=D.them; th.orders.helm='hold'; th.vel={x:0,y:0}; me.orders.helm=m; step(15);
        let p=Math.atan2(me.pos.y-th.pos.y, me.pos.x-th.pos.x), s=0; for(let i=0;i<30;i++){ step(0.5); const q=Math.atan2(me.pos.y-th.pos.y, me.pos.x-th.pos.x); s+=angNorm(q-p); p=q; } out[m]=+s.toFixed(2); } return out; }""")
    check('circle left and right go opposite ways', sw['circleL'] * sw['circleR'] < 0, json.dumps(sw))
    # missiles: locked = home on them; fired by hand while held = follow the aim point
    r = pg.evaluate("()=>{ " + STEP + """ startDuel('tug'); setSpeed(0); const me=D.me, th=D.them; me.orders.helm='pilot'; me.battery=1e4; me.actT=0;
        const gun=me.parts.find(p=>WEAPON_ORDER.includes(p.t)); gun.t='missile'; gun.g=3; gun.cd=0;
        th.pos={x:me.pos.x+60,y:me.pos.y}; th.vel={x:0,y:0}; me.lock=1; me.locking=true; tapGroup(3); step(0.3);
        const locked=D.msl.filter(m=>!m.dead).every(m=>m.tgt===th);
        D.msl=[]; me.lock=0; me.locking=false; gun.cd=0; me.actT=0; th.pos={x:me.pos.x-400,y:me.pos.y+300};
        const s0=worldToScreen({x:me.pos.x+40,y:me.pos.y}); D.aim={g:3, key:'Digit3', t0:performance.now(), moved:99, x:s0.x, y:s0.y, fired:true}; tapGroup(3, s0); step(0.3);
        const held=D.msl.filter(m=>!m.dead && m.held).length;
        const s1=worldToScreen({x:me.pos.x, y:me.pos.y-50}); D.aim.x=s1.x; D.aim.y=s1.y; step(0.2);
        const m=D.msl.find(m=>!m.dead), follows=m && Math.abs(m.aim.y-(me.pos.y-50))<2;
        releaseHeld(3); D.aim=null; return {locked, held, follows}; }""")
    check('locked missiles home on the target', r['locked'], json.dumps(r))
    check('hand-fired missiles follow the mouse while the key is held', r['held'] >= 1 and r['follows'])
    check('no page errors', not errs, str(errs[:3]))
    b.close()
print('PASS' if ok else 'FAIL')
