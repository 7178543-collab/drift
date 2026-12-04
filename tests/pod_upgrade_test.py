# Taylor 2026-12-01 (direction.md section 16): one 3x2 pod. Old helmS/M/L designs upgrade on load without losing parts or flying worse,
# and every stock design (fixtures, presets, the 18 class ships) still loads clean.
import os, json
from playwright.sync_api import sync_playwright
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
ok = True
def check(name, cond, info=''):
    global ok; ok &= bool(cond); print(('OK  ' if cond else 'BAD ') + name, info)
with sync_playwright() as p:
    b = p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox'])
    pg = b.new_page(viewport={'width': 1280, 'height': 800}); errs = []
    pg.on('pageerror', lambda e: errs.append(str(e))); pg.route('**/fonts.googleapis.com/**', lambda r: r.abort())
    pg.goto('file://' + os.path.join(ROOT, 'index.html')); pg.evaluate("localStorage.clear()"); pg.reload(); pg.wait_for_timeout(500)
    r = pg.evaluate("""()=>{ const bad=[]; const list=Object.keys(FIXTURES).map(k=>['fx:'+k, ()=>FIXTURES[k].f()]).concat(Object.keys(PRESETS).filter(k=>k!=='empty').map(k=>['pr:'+k, ()=>PRESETS[k].f()])).concat(CLASS_SHIPS.map((c,i)=>['cl:'+c.n, ()=>classDesign(i,0)]));
      for (const [n,f] of list) { const d=f(); const before=d.parts.length; setDesign(centred(d)); const s=analyse(), kinds=state.parts.filter(q=>HELM.isPod(q.t)).length, old=state.parts.some(q=>/^helm[SML]$/.test(q.t));
        const errs=s.issues.filter(q=>q[0]==='e').map(q=>q[1].slice(0,60)); if (errs.length || Math.abs(s.fm.off||0)>=0.5 || old || state.parts.length < before - 0) bad.push({n, errs, off:+(s.fm.off||0).toFixed(2), old, before, after:state.parts.length}); }
      return {n:list.length, bad}; }""")
    check('every stock design loads clean with one pod and no lost parts (%d checked)' % r['n'], not r['bad'], json.dumps(r['bad'])[:400])
    r = pg.evaluate("""()=>{ setDesign({hull:'corvette', parts:[['helmL',6,2,0,null,'pilot,gunner,engineer,gunner|firectl,sensors,armour,podrcs,podrcs,batt'],['drive',0,3],['cargo',12,3]]});
      const h=state.parts.find(q=>q.t==='pod'), c=state.parts.find(q=>q.t==='cabin'); return {pod:!!h, seats:c&&c.seats, inPod:h?state.parts.filter(q=>HELM.inside(h,q)).map(q=>q.t).sort():null, legacy:state.parts.some(q=>/^helm[SML]$/.test(q.t))}; }""")
    # Dec 3 pod rework: the pod is a frame; its crew ride in a 1x2 cockpit and the mods that have a part become that part (armour); the rest are built in or gone
    check('an old large pod becomes a pod frame with a cockpit and its armour', r['pod'] and not r['legacy'] and r['seats'] == ['pilot', 'gunner', 'engineer'] and r['inPod'] == ['armour', 'cabin'], json.dumps(r))
    r = pg.evaluate("""()=>{ const d=decode('DRIFT1.'+btoa(JSON.stringify({h:'corvette',p:[['helmM',5,2,0,null,'pilot,engineer|batt,,,,'],['drive',0,2],['drive',0,3]]}))); setDesign(d); return {pod:state.parts.some(q=>q.t==='pod'), n:state.parts.length}; }""")
    check('an old save code upgrades when loaded (pod, cockpit, its battery mod as a battery, two drives)', r['pod'] and r['n'] == 5, json.dumps(r))
    r = pg.evaluate("""()=>{ setDesign({hull:'corvette', parts:[['pod',6,2],['drive',0,3]]}); startDuel('tug'); const pod=D.me.parts.find(p=>p.t==='pod'); const out={all:D.me.crewAll.length, hp:pod.max, cells:PD(pod).w*PD(pod).h}; D.over={kind:'draw'}; document.getElementById('duel').hidden=true; return out; }""")
    check('a pod in a fight seats three crew', r['all'] == 3 and r['cells'] == 6, json.dumps(r))
    check('no page errors', not errs, str(errs[:3]))
    b.close()
print('PASS' if ok else 'FAIL')
