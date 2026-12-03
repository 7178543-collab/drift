# Taylor Dec 3: "What if I warp to the far side of an area then my ship dies... Will the pod make it back?" -> "1 for sure. Maybe 2 as well".
# 1. Away from a station, ejecting turns on a rescue beacon: a tug picks the pod up after TUNING.pod.rescueTime s (fee: rescueFee scrap, if you have it).
# 2. Jump home: costs jumpCost pod battery, charges jumpCharge s with the pod thrusters off, and a hit breaks the charge.
import os, json
from playwright.sync_api import sync_playwright
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
ok = True
def check(name, cond, info=''):
    global ok; ok &= bool(cond); print(('OK  ' if cond else 'BAD ') + name, info)
W = json.load(open(os.path.join(ROOT, 'server/data/world.json')))
P = {q['id']: q for s in W['systems'] for q in s['places']}
room = lambda pid: {'place': pid, 'name': P[pid]['name'], 'kind': P[pid]['kind'], 'contents': P[pid]['contents'], 'players': []}
FAR = room(next(k for k, v in P.items() if v['kind'] == 'ore' and v['contents'].get('pirates', 0) == 0))
STATION = room(next(k for k, v in P.items() if v['kind'] == 'station'))
RUN = "const run=s=>{ for(let i=0;i<s*20 && !D.over;i++){ D.ships.forEach(x=>steer(x,0.05)); D.clock+=0.05; if(i%20===19) combatTick(); /* combatTick counts D.T itself: one tick = one second */ } };"
GO = "setDesign(FIXTURES.waspnest.f()); startPlace(r); setSpeed(0); if(!D.them.dead){ D.them.pos={x:9000,y:9000}; D.them.parts.forEach(p=>{ if(WEAPON[p.t]) p.alive=false; }); D.them.st=shipStats(D.them); } const pod=ejectPod(D.me,'test'); const me=D.me; me.orders.helm='pilot'; D.input.dir=null; D.input.thrust=0; D.input.turn=0; me.vel={x:0,y:0}; "
with sync_playwright() as p:
    b = p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox'])
    pg = b.new_page(viewport={'width': 1280, 'height': 800}); errs = []
    pg.on('pageerror', lambda e: errs.append(str(e))); pg.route('**/*google*/**', lambda r: r.abort())
    pg.goto('file://' + os.path.join(ROOT, 'index.html')); pg.wait_for_timeout(400)

    r = pg.evaluate("r=>{ " + RUN + " localStorage.setItem(ECON.SCRAP,'25'); " + GO + """ const on=!!D.rescue, said=D.log.some(l=>/Rescue beacon on/.test(l.text)); run(TUNING.pod.rescueTime - 5); const before=!D.over; run(10);
        return {on, said, before, safe:!!D.podSafe, why:D.over&&D.over.why, scrap:scrap(), fee:TUNING.pod.rescueFee}; }""", FAR)
    check('no station here: ejecting turns on the rescue beacon and says so', r['on'] and r['said'], json.dumps(r))
    check('the tug picks the pod up on time: crew saved, fee paid', r['before'] and r['safe'] and 'rescue tug' in r['why'] and r['scrap'] == 25 - r['fee'])
    r = pg.evaluate("r=>{ " + RUN + " localStorage.setItem(ECON.SCRAP,'0'); " + GO + " run(TUNING.pod.rescueTime + 3); return {safe:!!D.podSafe, why:D.over&&D.over.why, scrap:scrap()}; }", FAR)
    check('broke: the tug still comes, free', r['safe'] and 'charged' not in r['why'] and r['scrap'] == 0, json.dumps(r))
    r = pg.evaluate("r=>{ " + RUN + " const t=TUNING.pod.rescueTime; TUNING.pod.rescueTime=POD_AIR+60; " + GO + " run(POD_AIR + 5); TUNING.pod.rescueTime=t; return {safe:!!D.podSafe, why:D.over&&D.over.why}; }", FAR)
    check('a tug slower than the air is too late', not r['safe'] and 'air ran out' in r['why'], json.dumps(r))
    r = pg.evaluate("r=>{ " + RUN + GO + " renderHud(); return {rescue:!!D.rescue, jump:!document.getElementById('d-podjump').hidden}; }", STATION)
    check('at a station: no beacon (fly in), but Jump home is offered', not r['rescue'] and r['jump'], json.dumps(r))

    r = pg.evaluate("r=>{ " + RUN + GO + """ renderHud(); const btn=document.getElementById('d-podjump'); const shown=!btn.hidden, label=btn.textContent; btn.click(); const charging=!!D.podJump;
        D.input.dir={a:0,m:1}; const v0=me.vel.x; run(5); const dv=Math.abs(me.vel.x-v0); D.input.dir=null; const b0=me.battery;
        run(TUNING.pod.jumpCharge + 1); return {shown, label, charging, dv:+dv.toFixed(2), safe:!!D.podSafe, why:D.over&&D.over.why, used:+(b0-me.battery).toFixed(1)}; }""", FAR)
    check('Jump home: the button shows on the pod with its cost, and a tap starts the charge', r['shown'] and str(8) in r['label'] and r['charging'], json.dumps(r))
    check('thrusters are off while it charges', r['dv'] < 0.2)
    check('when it finishes the pod is home and the charge is spent', r['safe'] and 'jumped home' in r['why'] and abs(r['used'] - 8) < 0.01)
    r = pg.evaluate("r=>{ " + RUN + GO + " me.battery=5; const btn=document.getElementById('d-podjump'); btn.click(); return {jump:!!D.podJump, said:D.log.some(l=>/Not enough charge/.test(l.text))}; }", FAR)
    check('not enough charge: no jump, and it says why', not r['jump'] and r['said'], json.dumps(r))
    r = pg.evaluate("r=>{ " + RUN + GO + " const btn=document.getElementById('d-podjump'); btn.click(); run(5); me.parts[0].hp-=5; run(2); return {jump:!!D.podJump, said:D.log.some(l=>/jump charge broke/.test(l.text)), over:!!D.over}; }", FAR)
    check('a hit breaks the charge', not r['jump'] and r['said'] and not r['over'], json.dumps(r))
    r = pg.evaluate("r=>{ " + RUN + GO + " const btn=document.getElementById('d-podjump'); btn.click(); run(2); btn.click(); const stopped=!D.podJump; D.input.dir={a:0,m:1}; const v0=me.vel.x; run(3); return {stopped, dv:+Math.abs(me.vel.x-v0).toFixed(1)}; }", FAR)
    check('tapping again stops the charge and gives the thrusters back', r['stopped'] and r['dv'] > 1, json.dumps(r))
    r = pg.evaluate("()=>{ setDesign(FIXTURES.waspnest.f()); startDuel('needle'); setSpeed(0); renderHud(); return document.getElementById('d-podjump').hidden; }")
    check('no Jump button while you still have a ship', r)
    check('no page errors', not errs, str(errs[:3]))
    b.close()
print('PASS' if ok else 'FAIL')
