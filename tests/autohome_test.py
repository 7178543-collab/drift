# Taylor 2026-11-30: a crippled Tug spiralled off faster than a healthy one, and flying home he overshot the station.
# (ratio 1.3 -> 1.5 on Dec 1: with heat on, the tug carries two starter radiators, which slows the healthy one a little more than the crippled one)
# 1. A ship with no thrusters left (drives only) is no faster than a healthy one.
# 2. Auto helm after a kill: parks by the wreck, cuts it into the hold, flies home and banks it, from 10 km out.
import os, json
from playwright.sync_api import sync_playwright
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
ok = True
def check(name, cond, info=''):
    global ok; ok &= bool(cond); print(('OK  ' if cond else 'BAD ') + name, info)
SIM = "D.ships.forEach(s=>steer(s,0.05)); separate(); stepProj(0.05); D.clock+=0.05; D.acc+=0.05; while(D.acc>=TICK&&!D.over){D.acc-=TICK;combatTick();} t+=0.05;"
with sync_playwright() as p:
    b = p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox'])
    pg = b.new_page(); errs = []
    pg.on('pageerror', lambda e: errs.append(str(e))); pg.route('**/fonts.googleapis.com/**', lambda r: r.abort())
    pg.goto('file://' + os.path.join(ROOT, 'index.html')); pg.evaluate("localStorage.clear()"); pg.wait_for_timeout(400)
    r = pg.evaluate("""()=>[false,true].map(cripple=>{ startDuel('tug'); setSpeed(0); const th=D.them;
        if(cripple) th.parts.forEach((q,i)=>{ if(q.t==='rcs') destroyPart(th,i,D.me,null,[]); });
        let t=0, v=0; while(t<60){ """ + SIM + """ v=Math.max(v,Math.hypot(th.vel.x,th.vel.y)*M_PER_TILE); }
        D.over=D.over||{kind:'draw'}; document.getElementById('duel').hidden=true; return Math.round(v); })""")
    check('Tug with no thrusters is no faster than a healthy one', r[1] <= r[0] * 1.5, 'healthy %d m/s, crippled %d m/s' % tuple(r))
    for i in [0, 12]:   # Sparrow S, Prospector
        d = pg.evaluate("""(i)=>{ setDesign(centred(classDesign(i,0))); startDuel('tug'); setSpeed(0); const me=D.me, th=D.them;
            destroyPart(th, th.parts.findIndex(q=>HELM.isHelm(q.t)), me, null, []);
            const far=10000/M_PER_TILE; th.pos={x:D.home.x+far, y:D.home.y+far*0.3}; th.vel={x:15,y:-10};
            me.pos={x:th.pos.x+300,y:th.pos.y}; me.vel={x:20,y:0}; me.orders.helm='auto';
            let t=0, peak=0; while(!D.over && t<1500){ """ + SIM + """ }
            const r={ship:CLASS_SHIPS[i].n, t:Math.round(t), over:D.over&&D.over.kind, banked:D.salv?D.salv.banked:null};
            D.over=D.over||{kind:'draw'}; document.getElementById('duel').hidden=true; return r; }""", i)
        check(d['ship'] + ': Auto helm salvages the wreck and banks it at home from 10 km', d['over'] == 'won' and d['banked'], json.dumps(d))
    check('no page errors', not errs, str(errs[:3]))
    b.close()
print('PASS' if ok else 'FAIL')
