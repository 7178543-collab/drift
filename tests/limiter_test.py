# Speed limiter: full throttle settles at the set speed; off = no cap; boost ignores it; it slows you if you're already over.
import os, json
from playwright.sync_api import sync_playwright
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
ok = True
def check(name, cond, info=''):
    global ok; ok &= bool(cond); print(('OK  ' if cond else 'BAD ') + name, info)
with sync_playwright() as p:
    b = p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox'])
    pg = b.new_page(viewport={'width': 1280, 'height': 800}); errs = []
    pg.add_init_script("try{localStorage.setItem('drift.heat','0')}catch(e){}")   # these check stock layouts and mass; heat has its own test (heat_sim_test)
    pg.on('pageerror', lambda e: errs.append(str(e))); pg.route('**/fonts.googleapis.com/**', lambda r: r.abort())
    pg.goto('file://' + os.path.join(ROOT, 'index.html')); pg.wait_for_timeout(400)
    r = pg.evaluate("""()=>{ const run=(lim,boost,start)=>{ setDesign(centred(FIXTURES.scout.f())); startDuel('needle'); setSpeed(0);
        const me=D.me; me.orders.helm='pilot'; D.them.pos={x:1e5,y:1e5}; autoBrake=0; speedLimit=lim; me.battery=1e6;
        me.vel={x:Math.cos(me.head)*start/M_PER_TILE,y:Math.sin(me.head)*start/M_PER_TILE};
        D.input.thrust=1; D.input.boost=boost; let mx=0; for(let i=0;i<300;i++){ steer(me,0.05); me.battery=1e6; mx=Math.max(mx,i>100?Math.hypot(me.vel.x,me.vel.y)*M_PER_TILE:0); }
        const end=Math.hypot(me.vel.x,me.vel.y)*M_PER_TILE; D.input.thrust=0; D.input.boost=false; D.over={kind:'draw'}; speedLimit=0; return {end:Math.round(end),mx:Math.round(mx)}; };
      return {lim100:run(100,false,0), off:run(0,false,0), boost:run(100,true,0), over:run(100,false,300)}; }""")
    check('full throttle holds the limit', 90 <= r['lim100']['end'] <= 106 and r['lim100']['mx'] <= 110, json.dumps(r['lim100']))
    check('off = no cap', r['off']['end'] > 150, json.dumps(r['off']))
    check('boost ignores the limit', r['boost']['end'] > 150, json.dumps(r['boost']))
    check('already over: slows to the limit', r['over']['end'] <= 106, json.dumps(r['over']))
    got = []
    for i in range(6):
        pg.evaluate("document.getElementById('d-lim').value=%d; document.getElementById('d-lim').dispatchEvent(new Event('input'))" % i)
        got.append([pg.evaluate("speedLimit"), pg.evaluate("document.getElementById('d-limv').textContent")])
    check('slider snaps to 10 25 50 100 150 Max', [g[0] for g in got] == [10, 25, 50, 100, 150, 0] and got[5][1] == 'Max' and got[0][1] == '10 m/s', json.dumps(got))
    check('no page errors', not errs, str(errs))
    b.close()
print('PASS' if ok else 'FAIL')
