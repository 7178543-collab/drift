# Taylor Dec 2 (after tester Carson): per-group Auto with a lock, hand fire still works; light gun near-steady; grip slider; lock range +15%; stronger thrusters.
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
    r = pg.evaluate("""()=>{ const o={}; const k=CLASS_SHIPS.findIndex(c=>c.n==='Kestrel C');
      setDesign(centred(classDesign(k))); startDuel('raider'); setSpeed(0); const me=D.me, th=D.them;
      o.autoDefault=[D.auto[1],D.auto[2],D.auto[3]]; renderOrders(); o.chip=!!document.getElementById('d-ga1') && !document.getElementById('d-ga1').hidden;
      th.pos={x:me.pos.x+60,y:me.pos.y}; th.vel={x:0,y:0}; th.shield=0; me.lock=1;
      const g1=me.parts.filter(q=>q.g===1&&q.t==='lgun'), a0=me.ammo;
      for(let i=0;i<4;i++) combatTick(); o.noAutoFired=me.ammo!==a0;
      document.getElementById('d-ga1').click(); o.saved=localStorage.getItem('drift.gauto');
      const a1=me.ammo, n0=D.volley.length+D.shots.length; for(let i=0;i<4;i++){ me.lock=1; combatTick(); } o.autoFired=a1-me.ammo; o.g1cd=g1.map(q=>q.cd);
      o.g3still=me.parts.filter(q=>q.g===3).every(q=>!q.cd);
      // hand fire on a group that is not on Auto still works with the lock
      me.actT=0; me.battery=me.st.store; const a2=me.ammo; fireGroup(3); o.handG3=a2!==me.ammo;
      // aiming G1 by hand takes it off auto while held
      g1.forEach(q=>q.cd=0); D.aim={g:1}; const a3=me.ammo; me.lock=1; combatTick(); o.heldSkips=g1.every(q=>!q.cd); D.aim=null;
      // burst spread: rounds of one volley span most of the reload
      D.volley=[]; queueBurst(me, g1[0], null); const ts=D.volley.map(v=>v.at-D.clock); o.spread=+Math.max(...ts).toFixed(2);
      D.over={kind:'draw'}; document.getElementById('duel').hidden=true;
      o.lockR=TUNING.sensors.lockRange.cockpit; o.rcsMul=TUNING.flight.rcsForceMul;
      const sp=buildShip(heatFit(classDesign(0)),'x',0); o.side=+sp.st.fm.caps.port.toFixed(1);
      return o; }""")
    print(json.dumps(r))
    check('groups start with Auto off and each has an Auto switch', r['autoDefault'] == [False, False, False] and r['chip'])
    check('with a lock and Auto off, nothing fires on its own', not r['noAutoFired'])
    check('G1 on Auto fires at the lock each reload and is remembered', r['autoFired'] > 0 and '"1":true' in (r['saved'] or ''), json.dumps([r['autoFired'], r['saved']]))
    check('a group not on Auto stays quiet, and still fires when tapped', r['g3still'] and r['handG3'])
    check('holding a group to aim keeps Auto off it', r['heldSkips'])
    check('light gun burst spreads over most of its 2 s reload (near-steady)', 1.6 <= r['spread'] <= 2.0, str(r['spread']))
    check('lock range 15% longer (cockpit 138 tiles)', r['lockR'] == 138)
    check('thrusters push twice as hard: Sparrow slides at over 9 m/s² (pod battery and armour are real parts now, Dec 3)', r['rcsMul'] == 2 and r['side'] > 9, str(r['side']))
    # grip slider
    g = pg.evaluate("""()=>{ setDesign(centred(classDesign(0))); startDuel('tug'); setSpeed(0); const me=D.me; D.them.pos={x:1e5,y:1e5}; me.orders.helm='pilot';
      const slide=()=>{ const hx=Math.cos(me.head), hy=Math.sin(me.head); return Math.abs(-me.vel.x*hy+me.vel.y*hx); };
      const run=gr=>{ autoBrake=0; GRIP=gr; me.head=Math.PI/2; me.omega=0; me.vel={x:15,y:0}; me.pos={x:0,y:0}; D.input.turn=0; D.input.thrust=0; D.input.dir=null; D.input.strafe=0;
        for(let i=0;i<20;i++) steer(me,0.05); return +slide().toFixed(2); };
      const o={full:run(1), weak:run(0.2)}; GRIP=1; dEl('d-flyset').hidden=false; const s=dEl('d-grip'); s.value=30; s.dispatchEvent(new Event('input'));
      o.label=dEl('d-gripv').textContent; o.saved=localStorage.getItem('drift.grip'); o.G=GRIP; D.over={kind:'draw'}; document.getElementById('duel').hidden=true; return o; }""")
    print(json.dumps(g))
    check('grip slider: full grip kills slide faster than 20%', g['full'] < g['weak'], json.dumps(g))
    check('grip slider shows and saves its setting', g['label'] == '30%' and g['saved'] == '30' and abs(g['G'] - 0.3) < 1e-9)
    check('no page errors', not errs, str(errs[:3]))
    b.close()
print('PASS' if ok else 'FAIL')
