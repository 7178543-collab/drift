# Fuel use (Taylor Dec 2: yes, after ChatGPT's Mule/Swift review found fuel was never used up).
# Generators burn their listed fuel a second while running; switched off they burn nothing; out of fuel they stop.
# Career/Online keep fuel per ship; Store refill (0.01 scrap a unit, min 1) and a free 50 top-up when broke; Sandbox starts full.
import os, json
from playwright.sync_api import sync_playwright
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
ok = True
def check(name, cond, info=''):
    global ok; ok &= bool(cond); print(('OK  ' if cond else 'BAD ') + name, info)
END = "D.over=D.over||{kind:'draw'}; document.getElementById('duel').hidden=true;"
with sync_playwright() as p:
    b = p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox'])
    pg = b.new_page(viewport={'width': 1280, 'height': 800}); errs = []
    pg.on('pageerror', lambda e: errs.append(str(e))); pg.route('**/fonts.googleapis.com/**', lambda r: r.abort())
    pg.goto('file://' + os.path.join(ROOT, 'index.html')); pg.evaluate("localStorage.clear()"); pg.reload(); pg.wait_for_timeout(400)
    r = pg.evaluate("""()=>{ const o={}; const sp=CLASS_SHIPS.findIndex(c=>c.n==='Sparrow S'), sw=CLASS_SHIPS.findIndex(c=>c.n==='Swift');
      const fly=(i)=>{ setDesign(centred(classDesign(i))); startDuel('tug'); setSpeed(0); const me=D.me; D.them.pos={x:1e5,y:1e5}; return me; };
      let me=fly(sp); o.cap=me.st.fuelCap; o.start=me.fuel; o.burn=me.st.fuelBurn; for(let i=0;i<10;i++) combatTick(); o.after10=+me.fuel.toFixed(2);
      renderHud(); o.bar=!document.getElementById('d-fuel').hidden; o.barText=document.querySelector('#d-fuel b').textContent;
      me.parts.filter(p=>p.t==='gen').forEach(p=>{p.on=false; p.lvl=0;}); const f0=me.fuel; for(let i=0;i<5;i++) combatTick(); o.offBurn=+(f0-me.fuel).toFixed(3);
      me.parts.filter(p=>p.t==='gen').forEach(p=>{p.on=true; p.lvl=1;}); me.fuel=0.05; const L0=D.log.length; combatTick(); combatTick(); me.st=shipStats(me);
      o.dryGen=me.st.genFuel; o.dryFuel=me.fuel; o.dryLog=D.log.slice(L0).filter(l=>/Out of fuel/.test(l.text)).length; combatTick(); combatTick(); o.dryLog2=D.log.slice(L0).filter(l=>/Out of fuel/.test(l.text)).length;
      ${END}
      me=fly(sw); o.swBurn=me.st.fuelBurn; o.swCap=me.st.fuelCap; me.parts.filter(p=>p.t==='tank').forEach(p=>p.alive=false); me.st=shipStats(me); o.noTankCap=me.st.fuelCap; o.noTankFuel=me.fuel; o.noTankGen=me.st.genFuel; ${END}
      // career: fuel kept between flights, refill, lost ship, broke top-up
      localStorage.clear(); career(true); scrap(10); setDesign(centred(classDesign(sp))); careerShort(state.parts).forEach(s=>setOwned(s.t, s.need));
      startDuel('tug'); setSpeed(0); D.them.pos={x:1e5,y:1e5}; o.c1=D.me.fuel; D.me.fuel=150; endDuel('fled','test'); D.over={kind:'fled'}; document.getElementById('duel').hidden=true;
      startDuel('tug'); setSpeed(0); o.kept=D.me.fuel; D.over={kind:'fled'}; document.getElementById('duel').hidden=true;
      renderStore(); o.row=(document.getElementById('fuel-n')||{}).textContent; o.btn=(document.getElementById('fuel-refill')||{}).textContent||'';
      const r=fuelRefill(); o.bought=[r.units,r.cost,scrap(),fuelYard().have];
      lsSet(FUEL_KEY,0); scrap(-scrap()); renderStore(); o.ebtn=(document.getElementById('fuel-refill')||{}).textContent||''; const e=fuelRefill(); o.broke=[e.units,e.cost,!!e.free,fuelYard().have]; o.broke2=fuelRefill().units;
      careerShort(state.parts).forEach(s=>setOwned(s.t, s.need)); startDuel('tug'); setSpeed(0); endDuel('lost','test'); o.lostKey=localStorage.getItem(FUEL_KEY); D.over={kind:'lost'}; document.getElementById('duel').hidden=true;
      careerShort(state.parts).forEach(s=>setOwned(s.t, s.need)); startDuel('tug'); setSpeed(0); o.reissued=D.me.fuel; D.over={kind:'lost'}; document.getElementById('duel').hidden=true;
      career(false); lsSet(FUEL_KEY,5); startDuel('tug'); setSpeed(0); o.sandbox=D.me.fuel; ${END}
      setDesign(centred(classDesign(sp))); o.yard=[...document.querySelectorAll('body *')].filter(e=>e.children.length===0&&/h at full output/.test(e.textContent)).map(e=>e.textContent)[0]||'';
      return o; }""".replace("${END}", END))
    print(json.dumps(r))
    check('Sparrow: 200 fuel, one generator burns 0.1 a second', r['cap'] == 200 and r['start'] == 200 and abs(r['burn'] - 0.1) < 1e-9, json.dumps([r['cap'], r['start'], r['burn']]))
    check('10 s of flight uses some fuel, at most 1 (Dec 4: generators burn only for the power used); the HUD shows a Fuel bar', 199 - 0.01 <= r['after10'] < 200 and r['bar'] and r['barText'] == str(round(r['after10'])) + '/200', json.dumps([r['after10'], r['bar'], r['barText']]))
    check('generator switched off burns nothing', r['offBurn'] == 0, str(r['offBurn']))
    check('out of fuel: the generator stops and the log says so once', r['dryGen'] == 0 and r['dryFuel'] == 0 and r['dryLog'] == 1 and r['dryLog2'] == 1, json.dumps([r['dryGen'], r['dryFuel'], r['dryLog'], r['dryLog2']]))
    check('Swift: two generators burn 0.2 a second', abs(r['swBurn'] - 0.2) < 1e-9 and r['swCap'] == 200, json.dumps([r['swBurn'], r['swCap']]))
    check('tanks shot off: their fuel goes with them, generators stop', r['noTankCap'] == 0 and r['noTankFuel'] == 0 and r['noTankGen'] == 0)
    check('career: first flight full, fuel left over is kept next flight', r['c1'] == 200 and r['kept'] == 150, json.dumps([r['c1'], r['kept']]))
    check('Store shows fuel and a priced refill; 50 fuel costs 1 scrap', r['row'] == '150/200' and 'Refill 50 fuel (1 scrap)' in r['btn'] and r['bought'] == [50, 1, 9, 200], json.dumps([r['row'], r['btn'], r['bought']]))
    check('broke and empty: free top-up to 50, once', r['broke'] == [50, 0, True, 50] and r['broke2'] == 0 and 'free' in r['ebtn'], json.dumps([r['broke'], r['broke2'], r['ebtn']]))
    check('lose the ship: the next one is issued full once', r['lostKey'] is None and r['reissued'] == 200, json.dumps([r['lostKey'], r['reissued']]))
    check('sandbox: every flight starts full', r['sandbox'] == 200)
    check('yard endurance is labelled "at full output" and uses 1 s ticks (Sparrow: 0.6 h)', '0.6 h at full output' in r['yard'], r['yard'])
    check('no page errors', not errs, str(errs[:3]))
    b.close()
print('PASS' if ok else 'FAIL')
