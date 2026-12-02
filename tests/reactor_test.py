# Reactor switch: off drops output in a few seconds and stops the waste heat; on spools back up over 10 s; the button shows the state.
# Dec 2: Mule and Swift now run fuel generators, so the reactor checks use the Mallet (reactor is its only power, with batteries).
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
    pg.goto('file://' + os.path.join(ROOT, 'index.html')); pg.evaluate("localStorage.clear()"); pg.reload(); pg.wait_for_timeout(400)
    r = pg.evaluate("""()=>{ const k=CLASS_SHIPS.findIndex(c=>c.n==='Mallet'); window.__k=k; setDesign(centred(classDesign(k,0))); startDuel('tug'); setSpeed(0); const me=D.me; D.them.pos={x:1e5,y:1e5};
      const step=n=>{ for(let i=0;i<n;i++){ reactorTick(me); me.st=shipStats(me); fireAll(me,D.them,[]); heatTick(me);} };
      const out={}; out.btnShown=!document.getElementById('d-reactor').hidden || (renderHud(), !document.getElementById('d-reactor').hidden);
      step(2); out.onGen=me.st.gen; me.reactorOn=false; step(2); out.mid=me.st.gen; step(3); out.offGen=me.st.gen; out.offLevel=me.reactor; me.heat=0; step(5); out.heatOff=me.heat; out.battDrop=me.battery<me.st.store;
      renderHud(); out.label=document.getElementById('d-reactor').textContent;
      me.reactorOn=true; step(3); out.spool3=me.st.gen; step(8); out.on=me.st.gen; renderHud(); out.label2=document.getElementById('d-reactor').textContent;
      D.over=D.over||{kind:'draw'}; document.getElementById('duel').hidden=true; return out; }""")
    check('button appears for a reactor ship', r['btnShown'])
    check('full output with the reactor on', r['onGen'] >= 25, json.dumps(r))
    check('output falls while stopping, then is zero', 0 < r['mid'] < r['onGen'] and r['offGen'] == 0 and r['offLevel'] == 0, json.dumps(r))
    check('no waste heat once it is off', r['heatOff'] == 0, str(r['heatOff']))
    check('batteries carry the ship', r['battDrop'])
    check('label says off, then back on', r['label'] == 'Reactor: off' and r['label2'] == 'Reactor: on', r['label'] + ' / ' + r['label2'])
    check('spools up over about 10 s, not instantly', 0 < r['spool3'] < r['on'] and r['on'] >= 25, json.dumps({'s3': r['spool3'], 'on': r['on']}))
    g = pg.evaluate("""()=>{ const d=classDesign(window.__k,0); d.parts=d.parts.filter(p=>p[0]!=='batt'); setDesign(centred(d)); startDuel('tug'); setSpeed(0); const me=D.me; me.st=shipStats(me); document.getElementById('d-reactor').click(); const r={on:me.reactorOn!==false, store:me.st.store}; D.over={kind:'draw'}; document.getElementById('duel').hidden=true; return r; }""")
    check('a reactor ship with no batteries and no other power: the switch refuses', g['on'] and g['store'] == 0, json.dumps(g))
    check('no page errors', not errs, str(errs[:3]))
    b.close()
print('PASS' if ok else 'FAIL')
