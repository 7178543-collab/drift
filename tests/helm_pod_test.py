"""Batch 3: the helm pod. Seats and mods in the shipyard, crew seated from the pod, mods change the fight,
eject makes the pod its own ship, a pod that gets clear saves the crew, a destroyed pod kills them all.
Run: python3 tests/helm_pod_test.py"""
import os, json
from playwright.sync_api import sync_playwright
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SHOTS = os.path.join(ROOT, 'tests', 'shots'); os.makedirs(SHOTS, exist_ok=True)
ok = True
def check(name, cond, info=''):
    global ok
    ok &= bool(cond); print(('OK  ' if cond else 'BAD ') + name, info)
RUN = """(lim)=>{ let t=0; while(!D.over && !D.them.dead && t<lim){ D.ships.forEach(s=>steer(s,0.05)); D.wrecks.forEach(s=>steer(s,0.05)); separate(); stepProj(0.05); stepMissiles(0.05); D.clock+=0.05; stepVolley(); D.acc+=0.05; while(D.acc>=TICK&&!D.over){D.acc-=TICK;combatTick();} t+=0.05; } return t; }"""
with sync_playwright() as p:
    b = p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox'])
    pg = b.new_page(viewport={'width': 1280, 'height': 800}); errs = []
    pg.on('pageerror', lambda e: errs.append(str(e))); pg.route('**/fonts.googleapis.com/**', lambda r: r.abort())
    pg.goto('file://' + os.path.join(ROOT, 'index.html')); pg.wait_for_timeout(400)
    pg.evaluate("window.RUN=" + RUN + "; 0")
    # 1. shipyard (Dec 3 pod rework): the pod is a 3x2 frame; the crew ride in a 1x2 cockpit inside it; old pods upgrade
    r = pg.evaluate("""()=>{ setDesign(FIXTURES.waspnest.f()); const f=state.parts.find(p=>p.t==='pod'), c=state.parts.find(p=>p.t==='cabin');
        const back=decode(encode()).parts.find(p=>p.t==='cabin');
        return {seats:c&&c.seats, inPod:!!(f&&c&&HELM.inside(f,c)), bseats:back&&back.seats, old:state.parts.some(p=>/^helm[SML]$/.test(p.t)), tray:[...document.querySelectorAll('[data-part]')].map(e=>e.dataset.part)}; }""")
    check('an old large pod upgrades to a pod frame with the cockpit (3 fixed crew) inside', r['seats'] == ['pilot', 'gunner', 'engineer'] and r['inPod'] and not r['old'], json.dumps(r['seats']))
    check('seats survive save/load', r['seats'] == r['bseats'])
    check('the pod and the cockpit are in the tray; the old helms and the one-cell cockpit are not', r['tray'] and 'pod' in r['tray'] and 'cabin' in r['tray'] and 'bridge' not in r['tray'] and not any(t in r['tray'] for t in ('helmS', 'helmM', 'helmL', 'gunpost', 'engpost')), str(r['tray'][:8]))
    pg.evaluate("openDetails(true)"); pg.wait_for_timeout(200)
    t = pg.inner_text('#podpanel')
    check('pod panel: what is in the pod and what is built in', 'In the pod' in t and 'Cockpit' in t and 'Built in' in t, t[:160])
    pg.screenshot(path=os.path.join(SHOTS, 'pod_panel.png'))
    pg.evaluate("openDetails(false)")
    # 2. crew from seats, mods in the fight
    r = pg.evaluate("""()=>{ localStorage.removeItem(CREW_KEY); setDesign(FIXTURES.waspnest.f()); startDuel('needle'); setSpeed(0);
        const me=D.me; const lockNo=(()=>{ const f=me.st.firectl; me.st.firectl=false; const a=lockTime(me,D.them); me.st.firectl=f; return a; })();
        return {all:me.crewAll.length, roles:me.crewAll.map(c=>c.role), extra:me.crewExtra, scanner:me.st.scanner, firectl:me.st.firectl,
          lock:+lockTime(me,D.them).toFixed(2), lockNo:+lockNo.toFixed(2), hp:me.parts.find(p=>p.t==='cabin').max, eject:!dEl('d-eject').hidden,
          hired:D.log.filter(l=>/rookie/.test(l.text)).length}; }""")
    check('three crew seated: pilot, gunner, engineer', r['all'] == 3 and sorted(r['roles']) == ['engineer', 'gunner', 'pilot'], json.dumps(r))
    check('the cockpit holds the crew (90 hit points)', r['hp'] == 90, json.dumps(r))
    check('eject button shows for a pod ship', r['eject'])
    # 3. eject
    r = pg.evaluate("""()=>{ const hull=D.me, v0={...hull.vel}; const pod=ejectPod(hull,'test.'); renderHud();
        return {isPod:D.me.isPod, same:D.me===pod, wrecks:D.wrecks.length, hullDead:hull.dead, kick:+Math.hypot(pod.vel.x-v0.x,pod.vel.y-v0.y).toFixed(1),
          crew:pod.crewAll.length, parts:pod.parts.length, button:dEl('d-eject').hidden, pods:D.ships.indexOf(pod), podF:pod.fm?1:0,
          port:+pod.st.fm.caps.port.toFixed(1)}; }""")
    check('eject: the pod becomes your ship, the hull a wreck', r['isPod'] and r['same'] and r['wrecks'] == 1 and r['hullDead'] and r['pods'] == 0, json.dumps(r))
    check('pod gets a kick of 80 m/s', abs(r['kick'] - 20) < 0.2)
    check('crew go with the pod, and so does everything in its frame', r['crew'] == 3 and r['parts'] >= 2)
    check('pod thrusters work once alone', r['port'] > 1)
    check('eject button gone after ejecting', r['button'])
    t = pg.evaluate("RUN(400)")
    r = pg.evaluate("""()=>({over:D.over, safe:!!D.podSafe, dead:D.me.dead, alive:loadCrew().people.filter(p=>p.alive).length, mem:loadCrew().memorial.length})""")
    check('pod fight ends', bool(r['over']), json.dumps(r))
    if r['safe']:
        check('pod got clear: nobody died', r['mem'] == 0)
    else:
        check('pod destroyed: everyone in it died', r['mem'] == 3)
    # replay through the eject
    pg.evaluate("startReplay()"); pg.wait_for_timeout(100)
    rr = pg.evaluate("""()=>{ const N=D.frames.length-1; const k=D.ejectT; let n=[]; for(const i of [0,Math.max(0,k-1),Math.min(N,k+1),N]){ applyFrame(D.frames[i],D.frames[Math.min(N,i+1)],0.5); n.push(D.ships[0].isPod?1:0, D.wrecks.length);} D.replay.playing=false; return n; }""")
    check('replay swaps hull for pod at the eject', rr[0] == 0 and rr[1] == 0 and rr[-2] == 1 and rr[-1] == 1, str(rr))
    pg.evaluate("D.replay=null")
    # 4. pod destroyed kills all aboard
    r = pg.evaluate("""()=>{ localStorage.removeItem(CREW_KEY); setDesign(FIXTURES.bomber.f()); startDuel('needle'); setSpeed(0);
        const pod=ejectPod(D.me,'test.'); destroyPart(pod, pod.parts.findIndex(q=>q.t==='cabin'), D.them, 'spinal', []); combatTick();
        return {kind:D.over&&D.over.kind, why:D.over&&D.over.why, mem:loadCrew().memorial.map(m=>m.role)}; }""")
    check('pod destroyed: lost, all hands', r['kind'] == 'lost' and len(r['mem']) == 3, json.dumps(r))
    # 5. power gone: auto-eject
    r = pg.evaluate("""()=>{ setDesign(FIXTURES.tug.f()); startDuel('needle'); setSpeed(0);
        D.me.parts.forEach(p=>{ if(['nuke','gen','solar','batt'].includes(p.t)) {p.alive=false;p.hp=0;} }); rebuildGrid(D.me); D.me.battery=0; combatTick();
        return {pod:!!D.me.isPod, over:!!D.over, booster:+Math.hypot(D.me.vel.x-D.wrecks[0].vel.x, D.me.vel.y-D.wrecks[0].vel.y).toFixed(1)}; }""")
    check('power gone: the pod ejects by itself', r['pod'] and not r['over'], json.dumps(r))
    check('the pod leaves at 80 m/s (the booster mod is gone, Dec 3)', abs(r['booster'] - 20) < 0.5, json.dumps(r))
    # 6. cockpit ship: no eject
    r = pg.evaluate("""()=>{ setDesign(FIXTURES.needle.f()); startDuel('needle'); renderHud(); return {btn:dEl('d-eject').hidden, ej:!!ejectPod(D.me)}; }""")
    check('cockpit ship has no eject', r['btn'] and not r['ej'])
    # 7. AI duels still finish (a win now opens salvage, so a dead enemy counts as finished)
    res = []
    for opp in ['needle', 'waspnest', 'bomber', 'tug']:
        r = pg.evaluate("""(opp)=>{ setDesign(FIXTURES.waspnest.f()); startDuel(opp); setSpeed(0); D.me.orders.helm='auto'; const t=RUN(300); return {opp, t:Math.round(t), over:D.over ? D.over.kind : D.them.dead ? 'won (salvage)' : null, pod:!!D.me.isPod}; }""", opp)
        res.append(r)
    check('AI duels finish', all(r['over'] for r in res), json.dumps(res))
    check('no errors', not errs, str(errs[:3]))
    b.close()
print('PASS' if ok else 'FAIL')
