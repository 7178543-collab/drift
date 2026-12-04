# Taylor Dec 3: "What are the pod batteries for and why do they drain in seconds" -> option 2: the pod battery runs the pod thrusters.
# Before: a lone pod lost 1 charge a second to the helm's idle draw whatever you did, went flat in 12 s, and nothing changed.
# Now: no drain sitting still; pod thrusters draw TUNING.pod.thrusterDraw per thruster-second; flat = no push, gyro still turns.
import os, json
from playwright.sync_api import sync_playwright
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
ok = True
def check(name, cond, info=''):
    global ok; ok &= bool(cond); print(('OK  ' if cond else 'BAD ') + name, info)
SETUP = """localStorage.removeItem(CREW_KEY); setDesign(FIXTURES.waspnest.f()); startDuel('needle'); setSpeed(0);
  D.them.pos={x:4000,y:4000}; D.them.vel={x:0,y:0}; D.them.st.range=0; D.them.parts.forEach(p=>{ if (WEAPON[p.t]) p.alive=false; }); rebuildGrid(D.them); D.them.st=shipStats(D.them);"""
RUN = "const run=s=>{ for(let i=0;i<s*20 && !D.over;i++){ D.ships.forEach(x=>steer(x,0.05)); D.clock+=0.05; if(i%20===19){ D.T++; combatTick(); } } };"
IDLE = "D.input.turn=0; D.input.thrust=0; D.input.strafe=0; D.input.dir=null; D.input.boost=false;"
with sync_playwright() as p:
    b = p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox'])
    pg = b.new_page(viewport={'width': 1280, 'height': 800}); errs = []
    pg.on('pageerror', lambda e: errs.append(str(e))); pg.route('**/fonts.googleapis.com/**', lambda r: r.abort())
    pg.goto('file://' + os.path.join(ROOT, 'index.html')); pg.wait_for_timeout(400)

    r = pg.evaluate("()=>{ " + SETUP + RUN + " const shipIdle=D.me.st.idle; ejectPod(D.me,'test'); const me=D.me; me.orders.helm='pilot'; " + IDLE + """
        me.vel={x:0,y:0}; me.omega=0; run(60); return {store:me.st.store, bat:me.battery, idle:me.st.idle, shipIdle, failed:D.log.some(l=>/Power failure|battery flat/.test(l.text))}; }""")
    check('sitting still, the pod battery stays full (no drain; Dec 3: 24 built in plus any battery in the pod)', r['store'] >= 24 and r['bat'] == r['store'] and r['idle'] == 0 and not r['failed'], json.dumps(r))
    check('the ship itself still pays its helm idle draw', r['shipIdle'] > 0)

    r = pg.evaluate("()=>{ " + SETUP + RUN + " ejectPod(D.me,'test'); const me=D.me; me.orders.helm='pilot'; " + IDLE + """
        me.vel={x:0,y:0}; me.omega=0; me.head=0; run(1); D.input.dir={a:0,m:1}; const b0=me.battery, v0=me.vel.x; run(10); const used=b0-me.battery, dv=me.vel.x-v0;
        return {used:+used.toFixed(2), dv:+dv.toFixed(1), rate:TUNING.pod.thrusterDraw}; }""")
    check('pushing uses charge at about the set rate', abs(r['used'] - 10 * r['rate']) < 1.5 and r['dv'] > 5, json.dumps(r))

    r = pg.evaluate("()=>{ " + SETUP + RUN + " ejectPod(D.me,'test'); const me=D.me; me.orders.helm='pilot'; " + IDLE + """
        me.vel={x:0,y:0}; me.omega=0; me.head=0; me.battery=0.5; D.input.dir={a:0,m:1}; run(3);
        const flat=D.log.some(l=>/Pod battery flat/.test(l.text)), v0={...me.vel}; run(5); const dv=Math.hypot(me.vel.x-v0.x, me.vel.y-v0.y);
        D.input.dir=null; D.input.turn=1; const h0=me.head; run(3); const turned=Math.abs(me.head-h0);
        return {flat, dv:+dv.toFixed(2), turned:+turned.toFixed(2), bat:me.battery, brown:me.brown}; }""")
    check('a flat pod says so and can no longer push', r['flat'] and r['dv'] < 0.5 and r['bat'] == 0, json.dumps(r))
    check('...but the gyro still turns it', r['turned'] > 0.5)

    r = pg.evaluate("()=>{ " + SETUP + RUN + " ejectPod(D.me,'test'); const me=D.me; me.orders.helm='pilot'; " + IDLE + """
        me.vel={x:0,y:0}; me.battery=3.5; D.input.dir={a:0,m:1}; run(3); return D.log.filter(l=>/Pod battery low/.test(l.text)).length; }""")
    check('a low-battery warning comes first, once', r == 1, str(r))

    r = pg.evaluate("()=>{ " + SETUP + RUN + " ejectPod(D.me,'test'); D.me.orders.helm='auto'; run(200); return {safe:!!D.podSafe, bat:+D.me.battery.toFixed(1)}; }")
    check('autopilot still flies the pod home, with charge to spare', r['safe'] and r['bat'] > 6, json.dumps(r))

    # Dec 3 pod rework: no pod mods; a Battery part in the pod's frame goes with it
    r = pg.evaluate("()=>{ " + SETUP + " const f=D.me.parts.find(q=>q.t==='pod'); const n=D.me.parts.filter(q=>q.alive&&q.t==='batt'&&HELM.inside(f,q)).length; ejectPod(D.me,'test'); return {store:D.me.st.store, n, base:TUNING.pod.store}; }")
    check('the pod has 24 built in, plus 40 for each battery in its frame', r['store'] == r['base'] + 40 * r['n'] and r['base'] == 24, json.dumps(r))
    check('no page errors', not errs, str(errs[:3]))
    b.close()
print('PASS' if ok else 'FAIL')
