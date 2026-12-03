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
      { const d=classDesign(sparrow); setDesign(centred({...d, parts:d.parts.filter(a=>!PARTS[a[0]].ammo)})); } startDuel('tug'); setSpeed(0); const s2=D.me; s2.st=shipStats(s2); out.sparrowCap=s2.st.ammoCap; out.sparrowRack=s2.st.ammoRack;
      return out; })()""")
    print(json.dumps(r))
    check('Merlin carries racks (400 rounds since Dec 3), starts full', r['rack'] and r['cap'] == 400 and r['full'] == 400, json.dumps(r))
    check('a full rack weighs more than an empty one (12 t for 400 rounds)', abs((r['mass0'] - r['massEmpty']) - 12) < 0.01, str(r['mass0'] - r['massEmpty']))
    check('no ammo: the group does not fire', r['firedEmpty'] == 0)
    check('with ammo the group fires and uses rounds', r['firedFull'] > 0 and r['after'] < 10, str([r['firedFull'], r['after']]))
    check('racks shot off: the rounds go with them', r['capNoRack'] == 0 and r['ammoNoRack'] == 0, str([r['capNoRack'], r['ammoNoRack']]))
    check('Sparrow with its racks removed gets 100 rounds per weapon', r['sparrowCap'] == 200 and not r['sparrowRack'])
    # Dec 2 (ammo-review.md, Taylor approved): rack table, rounds kept between flights in career, station refill
    k = pg.evaluate("""(()=>{ const o={caps:[PARTS.ammoS.ammo,PARTS.ammoM.ammo,PARTS.ammoL.ammo], hp:[partHP('ammoS'),partHP('ammoM'),partHP('ammoL')]};
      const merlin=CLASS_SHIPS.findIndex(c=>c.n==='Merlin'); localStorage.clear(); career(true); scrap(10); setDesign(centred(classDesign(merlin))); careerShort(state.parts).forEach(s=>setOwned(s.t, s.need));
      setDesign(centred(classDesign(merlin))); startDuel('tug'); setSpeed(0); o.launched=!document.getElementById('duel').hidden && D.oppKey==='tug' && !D.over; o.first=D.me.ammo;
      D.me.ammo=150; D.me.lock=1; D.them.pos={x:D.me.pos.x+60,y:D.me.pos.y}; D.me.battery=50; D.me.actT=0; fireGroup(1); o.afterShot=D.me.ammo; endDuel('fled','test'); D.over={kind:'fled'}; document.getElementById('duel').hidden=true;
      startDuel('tug'); setSpeed(0); o.kept=D.me.ammo; D.over={kind:'fled'}; document.getElementById('duel').hidden=true;
      renderStore(); o.row=document.getElementById('ammo-n').textContent; o.btn=(document.getElementById('ammo-refill')||{}).textContent||'';
      const r=ammoRefill(); o.bought=r.units; o.cost=r.cost; o.scrap=scrap(); o.full=ammoYard().have;
      lsSet(AMMO_KEY,0); scrap(-scrap()); renderStore(); o.ebtn=(document.getElementById('ammo-refill')||{}).textContent||''; const e=ammoRefill(); o.broke=[e.units,e.cost,!!e.free,ammoYard().have]; o.broke2=ammoRefill().units; lsSet(AMMO_KEY,60); o.broke3=ammoRefill().units;
      scrap(1); lsSet(AMMO_KEY,0); const r2=ammoRefill(); o.part=[r2.units,r2.cost];
      startDuel('tug'); setSpeed(0); endDuel('lost','test'); o.lostKey=localStorage.getItem(AMMO_KEY); D.over={kind:'lost'}; document.getElementById('duel').hidden=true;
      careerShort(state.parts).forEach(s=>setOwned(s.t, s.need)); startDuel('tug'); setSpeed(0); o.relaunched=D.oppKey==='tug'&&!D.over; o.reissued=D.me.ammo; D.over={kind:'lost'}; document.getElementById('duel').hidden=true;
      career(false); lsSet(AMMO_KEY,5); startDuel('tug'); setSpeed(0); o.sandbox=D.me.ammo; D.over={kind:'draw'}; document.getElementById('duel').hidden=true;
      return o; })()""")
    check('rack table 200/800/1600 rounds (Taylor Dec 3: doubled), 20/40/60 HP', k['caps'] == [200, 800, 1600] and k['hp'] == [20, 40, 60], json.dumps(k))
    check('career: first flight full, rounds you spend stay spent next flight', k['launched'] and k['first'] == 400 and k['afterShot'] < 350 and k['kept'] == k['afterShot'], json.dumps(k))
    check('store shows ammo and a priced refill', k['row'] == str(k['kept']) + '/400' and 'scrap' in k['btn'], k['row'] + ' | ' + k['btn'])
    check('refill: priced per round (0.01 scrap, rounded up), racks full after', k['cost'] == -(-k['bought'] // 100) and k['full'] == 400 and k['scrap'] == 10 - k['cost'], json.dumps(k))
    check('no scrap, empty racks: free emergency top-up to 50, once (not again at 50, not above 50)', k['broke'] == [50, 0, True, 50] and k['broke2'] == 0 and k['broke3'] == 0 and 'free' in k['ebtn'], json.dumps([k['broke'], k['broke2'], k['broke3'], k['ebtn']]))
    check('1 scrap buys 100 rounds', k['part'] == [100, 1], json.dumps(k['part']))
    check('lose the ship: the next one is issued full once', k['lostKey'] is None and k['relaunched'] and k['reissued'] == 400, json.dumps(k))
    check('sandbox: every flight starts full', k['sandbox'] == 400)
    check('no page errors', not errs, str(errs))
    b.close()
print('PASS' if ok else 'FAIL')
