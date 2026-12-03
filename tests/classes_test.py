# Class ships (ChatGPT, 3 bays x 5 roles): same checks as the ladder.
# Ship ladder (ChatGPT's block-hull presets): each ship is clean, balanced, its three upgrades fit on its own empty blocks, and it can beat the Raider (Sparrow-sized; Taylor: the Tug is too bulky to test light ships).
import os, json
from playwright.sync_api import sync_playwright
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
ok = True
def check(name, cond, info=''):
    global ok; ok &= bool(cond); print(('OK  ' if cond else 'BAD ') + name, info)
with sync_playwright() as p:
    b = p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox'])
    pg = b.new_page(viewport={'width': 1280, 'height': 800}); errs = []
    pg.add_init_script("try{localStorage.setItem('drift.heat','0')}catch(e){}")   # upgrade slots are checked at fixed coordinates; the nose fit slides the hull
    pg.on('pageerror', lambda e: errs.append(str(e))); pg.route('**/fonts.googleapis.com/**', lambda r: r.abort())
    pg.goto('file://' + os.path.join(ROOT, 'index.html')); pg.evaluate("localStorage.clear()"); pg.reload(); pg.wait_for_timeout(500)
    check('20 class ships: 10 shuttle (Hornet, Wren added Dec 3), 5 corvette, 5 frigate', pg.evaluate("CLASS_SHIPS.length===20 && CLASS_SHIPS.filter(c=>c.hull==='shuttle').length===10 && ['corvette','frigate'].every(h=>CLASS_SHIPS.filter(c=>c.hull===h).length===5)"))
    r = pg.evaluate("""()=>CLASS_SHIPS.map((L,i)=>{ const out={n:L.n, steps:[]};
      for(let u=0;u<=L.ups.length;u++){ const base=classDesign(i,0), c=centred(base), ox=c.parts[0][1]-base.parts[0][1], oy=c.parts[0][2]-base.parts[0][2];
        setDesign(c); let placed=true;
        for(let k=0;k<u;k++) for(const [t,x,y,g,r,s,o] of L.ups[k][1]){ if(!fits(t,x+ox,y+oy,occupancy(),o|0)) placed=false; else state.parts.push(HELM.fit(o?{t,x:x+ox,y:y+oy,o}:{t,x:x+ox,y:y+oy})); }
        aimThrusters(); const s=analyse(); out.steps.push({u, placed, errors:s.issues.filter(q=>q[0]==='e').length, off:Math.abs(s.fm.off||0), cruise:s.cruise, back:+s.fm.caps.back.toFixed(1)}); }
      return out; })""")
    for sh in r:
        check(sh['n'] + ': clean, centred, flies on its own power at every step', all(s['errors'] == 0 and s['off'] < 0.5 and s['cruise'] > 0 for s in sh['steps']), json.dumps(sh['steps']))
        check(sh['n'] + ': can brake (back thrust > 5) at every step', all(s['back'] > 5 for s in sh['steps']), json.dumps(sh['steps']))
        check(sh['n'] + ': every upgrade fits on its empty blocks, nothing removed (Mole has one since Dec 2)', all(s['placed'] for s in sh['steps']))
    for i in range(15):
        d = pg.evaluate("""(i)=>{ setDesign(centred(classDesign(i,0))); startDuel('raider'); setSpeed(0); D.me.orders.helm='auto'; let t=0;
            while(!D.over && !D.them.dead && !D.me.dead && t<600){ D.ships.forEach(s=>steer(s,0.05)); separate(); stepProj(0.05); stepMissiles(0.05); D.clock+=0.05; stepVolley(); D.acc+=0.05; while(D.acc>=TICK&&!D.over){D.acc-=TICK;combatTick();} t+=0.05; }
            const r=[CLASS_SHIPS[i].n, Math.round(t), !!D.them.dead]; D.over=D.over||{kind:'draw'}; document.getElementById('duel').hidden=true; return r; }""", i)
        armed = pg.evaluate('(i)=>CLASS_SHIPS[i].parts.some(p=>["lgun","missile","hgun"].includes(p[0]))', i)
        if armed: check(d[0] + ' beats the Raider on autopilot', d[2], str(d[1]) + ' s')
        else: print('--  ' + d[0] + ' unarmed, skip fight')
    check('no page errors', not errs, str(errs[:3]))
    b.close()
print('PASS' if ok else 'FAIL')
