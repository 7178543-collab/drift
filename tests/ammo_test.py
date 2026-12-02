# Ammo (Taylor Dec 1): every weapon that shoots something needs something to shoot. Racks hold rounds; rounds weigh; no rack = a small emergency magazine.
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
    pg.click('#launch'); pg.wait_for_timeout(300)
    r = pg.evaluate("(()=>{ " + STEP + """
      const merlin = CLASS_SHIPS.findIndex(c=>c.n==='Merlin'), sparrow = CLASS_SHIPS.findIndex(c=>c.n==='Sparrow S');
      setDesign(centred(classDesign(merlin))); startDuel('tug'); setSpeed(0); const me=D.me; me.st=shipStats(me);
      const out={cap:me.st.ammoCap, rack:me.st.ammoRack, full:me.ammo, mass0:me.st.mass};
      me.ammo = 0; me.st=shipStats(me); out.massEmpty=me.st.mass;
      const g1=me.parts.filter(p=>p.alive&&p.g===1&&WEAPON[p.t]); me.lock=1; D.them.pos={x:me.pos.x+60,y:me.pos.y}; me.battery=me.st.store;
      const before=D.volley.length; fireGroup(1); out.firedEmpty=D.volley.length-before;
      me.ammo=10; me.st=shipStats(me); me.parts.forEach(p=>p.cd=0); me.actT=0; D.clock+=1; const b2=D.volley.length; fireGroup(1); out.firedFull=D.volley.length-b2; out.after=me.ammo;
      // racks shot off: ammo clamps to the new capacity
      me.ammo=150; me.parts.filter(p=>PD(p).ammo).forEach(p=>{p.alive=false}); me.st=shipStats(me); out.capNoRack=me.st.ammoCap; out.ammoNoRack=me.ammo;
      // an old ship without a rack uses the emergency magazine
      setDesign(centred(classDesign(sparrow))); startDuel('tug'); setSpeed(0); const s2=D.me; s2.st=shipStats(s2); out.sparrowCap=s2.st.ammoCap; out.sparrowRack=s2.st.ammoRack;
      return out; })()""")
    print(json.dumps(r))
    check('Merlin carries racks (200 rounds), starts full', r['rack'] and r['cap'] == 200 and r['full'] == 200, json.dumps(r))
    check('a full rack weighs more than an empty one (6 t for 200 rounds)', abs((r['mass0'] - r['massEmpty']) - 6) < 0.01, str(r['mass0'] - r['massEmpty']))
    check('no ammo: the group does not fire', r['firedEmpty'] == 0)
    check('with ammo the group fires and uses rounds', r['firedFull'] > 0 and r['after'] < 10, str([r['firedFull'], r['after']]))
    check('racks shot off: the rounds go with them', r['capNoRack'] == 0 and r['ammoNoRack'] == 0, str([r['capNoRack'], r['ammoNoRack']]))
    check('Sparrow (no rack) gets 100 rounds per weapon', r['sparrowCap'] == 200 and not r['sparrowRack'])
    check('no page errors', not errs, str(errs))
    b.close()
print('PASS' if ok else 'FAIL')
