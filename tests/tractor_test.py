# Taylor 2026-11-30 list 14: salvagers are a beam that pulls the wreck to you and holds it in front.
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
    r = pg.evaluate("()=>{ " + STEP + """ setDesign(centred(ladderDesign(0))); startDuel('tug'); setSpeed(0); const me=D.me, w=D.them;
        destroyPart(w, w.parts.findIndex(q=>HELM.isHelm(q.t)), me, null, []); step(0.2);
        me.orders.helm='pilot'; me.vel={x:0,y:0}; me.head=0; w.pos={x:me.pos.x+me.radius+w.radius+60, y:me.pos.y+25}; w.vel={x:4,y:-3};
        const d0=dist(me,w); step(10); const held=w.beam, d1=dist(me,w), rel=Math.hypot(w.vel.x-me.vel.x,w.vel.y-me.vel.y);
        const ahead=(w.pos.x-me.pos.x)*Math.cos(me.head)+(w.pos.y-me.pos.y)*Math.sin(me.head);
        me.vel={x:15,y:0}; step(4); const keeps=dist(me,w) < me.radius+w.radius+SALV.reach, cut=D.salv.used>0 || !!D.salv.cur;
        w.pos={x:me.pos.x+2000,y:me.pos.y}; step(0.2); const lost=!w.beam;
        return {d0:Math.round(d0), d1:Math.round(d1), held, rel:+rel.toFixed(2), ahead:Math.round(ahead), keeps, cut, lost}; }""")
    check('in range, the beam grabs the wreck and pulls it in', r['held'] and r['d1'] < r['d0'], json.dumps(r))
    check('it holds it in front of you, matching speed', r['ahead'] > 0 and r['rel'] < 2)
    check('it keeps hold while you fly, and the crew cuts', r['keeps'] and r['cut'])
    check('out of range, the beam lets go', r['lost'])
    r = pg.evaluate("()=>{ " + STEP + """ setDesign(centred(ladderDesign(0))); state.parts=state.parts.filter(q=>q.t!=='salv'); startDuel('tug'); setSpeed(0); const me=D.me, w=D.them;
        destroyPart(w, w.parts.findIndex(q=>HELM.isHelm(q.t)), me, null, []); me.vel={x:0,y:0}; w.pos={x:me.pos.x+me.radius+w.radius+40,y:me.pos.y}; w.vel={x:0,y:0}; step(3); return {beam:!!w.beam, moved:Math.round(Math.hypot(w.vel.x,w.vel.y)*100)}; }""")
    check('no salvager, no beam', not r['beam'] and r['moved'] == 0, json.dumps(r))
    check('no page errors', not errs, str(errs[:3]))
    b.close()
print('PASS' if ok else 'FAIL')
