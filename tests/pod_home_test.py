"""Eject by direction, then fly the pod home yourself. Reach the home station = crew saved;
pod air runs out = all lost; autopilot flies the pod home; the hull stays as a wreck.
Run: python3 tests/pod_home_test.py"""
import os, json
from playwright.sync_api import sync_playwright
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
ok = True
def check(name, cond, info=''):
    global ok
    ok &= bool(cond); print(('OK  ' if cond else 'BAD ') + name, info)
SETUP = """localStorage.removeItem(CREW_KEY); setDesign(FIXTURES.waspnest.f()); startDuel('needle'); setSpeed(0);
  D.them.pos={x:4000,y:4000}; D.them.vel={x:0,y:0}; D.them.st.range=0; D.them.parts.forEach(p=>{ if (WEAPON[p.t]) p.alive=false; }); rebuildGrid(D.them); D.them.st=shipStats(D.them);"""
RUN = "const run=s=>{ for(let i=0;i<s*20 && !D.over;i++){ D.ships.forEach(x=>steer(x,0.05)); D.clock+=0.05; if(i%20===19){ D.T++; combatTick(); } } };"
with sync_playwright() as p:
    b = p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox'])
    pg = b.new_page(viewport={'width': 1280, 'height': 800}); errs = []
    pg.on('pageerror', lambda e: errs.append(str(e))); pg.route('**/fonts.googleapis.com/**', lambda r: r.abort())
    pg.goto('file://' + os.path.join(ROOT, 'index.html')); pg.wait_for_timeout(400)
    r = pg.evaluate("()=>{ " + SETUP + """ const v0={...D.me.vel}; const pod=ejectPod(D.me,'test',Math.PI/2);
        return {pod:!!pod, vy:pod.vel.y-v0.y, vx:pod.vel.x-v0.x, wrecks:D.wrecks.length, retreat:!!pod.retreat, home:D.home}; }""")
    check('eject goes the way you aimed', r['pod'] and r['vy'] > 9 and abs(r['vx']) < 0.5, json.dumps(r))
    check('the hull stays behind as a wreck', r['wrecks'] == 1)
    check('your pod is yours to fly (no auto escape)', not r['retreat'])
    r = pg.evaluate("()=>{ " + SETUP + RUN + """ ejectPod(D.me,'test'); D.me.orders.helm='auto'; run(200);
        return {over:D.over && D.over.why, safe:!!D.podSafe, T:D.T-D.ejectT}; }""")
    check('autopilot flies the pod home and the crew is saved', r['safe'], json.dumps(r))
    r = pg.evaluate("()=>{ " + SETUP + RUN + """ ejectPod(D.me,'test'); D.me.orders.helm='pilot'; D.input.thrust=0; D.input.turn=0; D.me.vel={x:0,y:0}; run(320);
        return {over:D.over && D.over.why, safe:!!D.podSafe}; }""")
    check('sitting still: the air runs out, all hands lost', r['over'] and 'air ran out' in r['over'] and not r['safe'], json.dumps(r))
    r = pg.evaluate("()=>{ " + SETUP + RUN + """ ejectPod(D.me,'test'); D.me.orders.helm='pilot'; const T0=D.T; run(60); D.me.pos={x:D.home.x+5,y:D.home.y}; run(2);
        return {over:D.over && D.over.why, safe:!!D.podSafe}; }""")
    check('reaching the station by hand saves the crew', r['safe'], json.dumps(r))
    # Taylor Dec 3: "What if I warp to the far side of an area then my ship dies?" Away from a station there is no home (D.home null).
    # Pod autopilot there used to throw every frame (D.home.x); now it keeps clear of their guns and waits for the rescue tug.
    import json as _j
    W = _j.load(open(os.path.join(ROOT, 'server/data/world.json')))
    P = {q['id']: q for s_ in W['systems'] for q in s_['places']}
    room = lambda pid: {'place': pid, 'name': P[pid]['name'], 'kind': P[pid]['kind'], 'contents': P[pid]['contents'], 'players': []}
    far = next(k for k, v in P.items() if v['kind'] == 'ore' and v['contents'].get('pirates', 0) == 0)
    r = pg.evaluate("r=>{ " + RUN + """ setDesign(FIXTURES.waspnest.f()); startPlace(r); setSpeed(0); const pod=ejectPod(D.me,'test'); D.me.orders.helm='auto'; run(320);
        return {home:D.home, pod:!!pod, over:D.over && D.over.why, safe:!!D.podSafe}; }""", room(far))
    check('no station here: pod autopilot runs without errors, and the rescue tug picks it up (tests/pod_rescue_test.py)', r['pod'] and r['home'] is None and r['safe'] and 'rescue tug' in (r['over'] or '') and not errs, json.dumps(r))
    pg.evaluate("()=>{ " + SETUP + " ejectPod(D.me,'test'); draw(); 0 }")
    check('no errors', not errs, str(errs[:3]))
    b.close()
print('PASS' if ok else 'FAIL')
