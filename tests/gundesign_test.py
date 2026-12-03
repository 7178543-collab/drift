# Your gun designs: multi-barrel laws, saved designs become shipyard parts, and they fight in the duel.
import os, json
from playwright.sync_api import sync_playwright
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
ok = True
def check(name, cond, info=''):
    global ok; ok &= bool(cond); print(('OK  ' if cond else 'BAD ') + name, info)
GAT = """const gat={cells:{}}; const L=6;
  for (const y of [0,2,4,6,8,10]) { for(let x=13-L;x<13;x++) gat.cells[x+','+y]='barrel'; gat.cells[(12-L)+','+y]='breech'; }
  let free=[]; for(let y=0;y<11;y++) for(let x=0;x<13;x++) if(!gat.cells[x+','+y] && (y%2===1 || x<12-L)) free.push([x,y]);
  free.sort((a,b)=>Math.abs(a[1]-5)-Math.abs(b[1]-5)||b[0]-a[0]); let i=0;
  for (const [t,n] of [['mag',8],['rad',4]]) for(let k=0;k<n;k++){ const [x,y]=free[i++]; gat.cells[x+','+y]=t; }
  while(i<free.length){ const [x,y]=free[i++]; gat.cells[x+','+y]='frame'; }
  const need=Math.ceil(LAWS.compileLayout(gat,{type:'slug',slug:2,powder:1}).mass/LAWS.L.RING_T_PER_CELL); let n=0;
  for(const k in gat.cells){ if(n<need && gat.cells[k]==='frame' && +k.split(',')[1]%2===1){ gat.cells[k]='ring'; n++; } }"""
with sync_playwright() as p:
    b = p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox'])
    pg = b.new_page(viewport={'width': 1280, 'height': 800}); errs = []
    pg.on('pageerror', lambda e: errs.append(str(e))); pg.route('**/fonts.googleapis.com/**', lambda r: r.abort())
    pg.goto('file://' + os.path.join(ROOT, 'index.html')); pg.wait_for_timeout(400)
    r = pg.evaluate("()=>{" + GAT + """
      const out={}; const g=LAWS.compileLayout(gat,{type:'slug',slug:2,powder:1}); out.gat={err:g.errors, N:g.barrels, volley:g.volley, dmg:g.dmg};
      // touching barrels merge into one fat run (calibre 2 here): error, not two barrels
      const bad={cells:JSON.parse(JSON.stringify(gat.cells))}; for(let x=7;x<13;x++) bad.cells[x+',1']='barrel'; out.merged=LAWS.compileLayout(bad,{type:'slug',slug:2,powder:1}).errors.join(' | ');
      const odd={cells:JSON.parse(JSON.stringify(gat.cells))}; delete odd.cells['7,10']; odd.cells['7,10']='frame'; out.mismatch=LAWS.compileLayout(odd,{type:'slug',slug:2,powder:1}).errors.join(' | ');
      localStorage.removeItem('drift.guns');
      GUNLIB.save([{id:'gat', name:'Buzzsaw', cls:'M', layout:gat, round:{type:'slug',slug:2,powder:1}},
                   {id:'can', name:'Thumper', cls:'M', layout:LAWS.STOCK.hgun.layout(), round:LAWS.STOCK.hgun.round},
                   {id:'junk', name:'Broken', cls:'S', layout:{cells:{'0,0':'barrel'}}, round:{type:'slug',slug:1,powder:1}}]);
      out.parts=Object.keys(PARTS).filter(k=>k.startsWith('cg_')); out.inOrder=WEAPON_ORDER.includes('cg_gat');
      out.gp={w:PARTS.cg_gat.w,h:PARTS.cg_gat.h,m:PARTS.cg_gat.m,dps:PARTS.cg_gat.dps}; out.gw={burst:WEAPON.cg_gat.burst,range:WEAPON.cg_gat.range,v:WEAPON.cg_gat.v};
      out.cw={burst:WEAPON.cg_can.burst, dps:PARTS.cg_can.dps};
      out.chip=!!document.querySelector('[data-part=cg_gat]');
      // fit both to a frigate and fight
      setDesign(centred(FIXTURES.warship.f())); state.parts=state.parts.filter(q=>!['lgun','miner','hgun','missile','spinal','bomb'].includes(q.t));   // room for two 4x4 guns
      const occ=occupancy(); const spot=(t)=>{ for(let y=-20;y<40;y++) for(let x=-20;x<40;x++) if(fits(t,x,y,occupancy(),0)) return [x,y]; return null; };
      const s1=spot('cg_gat'); if(s1) state.parts.push({t:'cg_gat',x:s1[0],y:s1[1],g:1}); const s2=spot('cg_can'); if(s2) state.parts.push({t:'cg_can',x:s2[0],y:s2[1],g:2});
      out.fitted=[!!s1,!!s2];
      setSpeed && 0; startDuel('tug'); setSpeed(0); const me=D.me, tg=D.them; tg.shield=0; tg.pos={x:me.pos.x+120,y:me.pos.y}; tg.vel={x:0,y:0}; me.battery=1e5;
      const gp=me.parts.find(q=>q.t==='cg_gat'), cp=me.parts.find(q=>q.t==='cg_can'); for(let a=0;a<6.3;a+=0.1){ const q={x:me.pos.x+120*Math.cos(a),y:me.pos.y+120*Math.sin(a)}; if(canBear(me,gp,q.x,q.y)){ tg.pos=q; break; } }   // Dec 3 line of fire: put the target where the gun can see it
      const n0=D.shots.length, hp0=tg.st.hp; aimedShot(me,tg,gp,{...tg.pos},[]); for(let k=0;k<30;k++){ D.clock+=0.1; stepVolley(); }
      out.gatRounds=D.shots.length-n0; const n1=D.shots.length; aimedShot(me,tg,cp,{...tg.pos},[]); out.canRounds=D.shots.length-n1;
      D.over={kind:'draw'};
      // a deleted design drops out of a saved ship instead of crashing it
      const code=encode(state); GUNLIB.save(GUNLIB.list().filter(d=>d.id!=='gat')); setDesign(decode(code)); out.afterDelete=state.parts.some(q=>q.t==='cg_gat'); out.canKept=state.parts.some(q=>q.t==='cg_can');
      localStorage.removeItem('drift.guns'); registerGuns();
      return out; }""")
    check('6-barrel Gatling compiles', not r['gat']['err'] and r['gat']['N'] == 6 and abs(r['gat']['volley'] - 6 * r['gat']['dmg']) < 1e-6, json.dumps(r['gat']))
    check('touching barrels count as one run', 'calibre' in r['merged'] or 'match' in r['merged'] or 'solid' in r['merged'], r['merged'])
    check('mismatched barrels are an error', 'must match' in r['mismatch'], r['mismatch'])
    check('valid designs become parts; broken ones do not', sorted(r['parts']) == ['cg_can', 'cg_gat'] and r['inOrder'], json.dumps(r['parts']))
    check('part stats come from the laws', r['gp']['w'] >= 3 and r['gp']['m'] > 30 and r['gw']['burst'] == 6 and r['gw']['v'] > 100, json.dumps([r['gp'], r['gw']]))
    check('single-barrel cannon fires one round', r['cw']['burst'] == 1, json.dumps(r['cw']))
    check('your guns show in the shipyard palette', r['chip'])
    check('both fit on a warship', all(r['fitted']), json.dumps(r['fitted']))
    check('Gatling fires 6 rounds a volley, cannon 1', r['gatRounds'] == 6 and r['canRounds'] == 1, json.dumps([r['gatRounds'], r['canRounds']]))
    check('a deleted design drops out of a saved ship', not r['afterDelete'] and r['canKept'])
    check('no page errors', not errs, str(errs[:3]))
    b.close()
print('PASS' if ok else 'FAIL')
