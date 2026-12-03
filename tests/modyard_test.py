# Module designer (laws 3.4 section 5): stock layouts saved as designs behave exactly like the stock parts; the yard UI paints and saves.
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
    pg.goto('file://' + os.path.join(ROOT, 'index.html')); pg.wait_for_timeout(400)
    r = pg.evaluate("""()=>{ const out={}; localStorage.removeItem('drift.mods');
      const K=['drive','rcs','gen','nuke','solar','batt','tank'];
      MODLIB.save(K.map(k=>({id:k, name:'My '+k, kind:k, cls:'M', cells:LAWS.stockComponent(k)})).concat([{id:'junk',name:'Junk',kind:'drive',cls:'S',cells:{'0,0':'drive_core'}}]));
      out.parts=Object.keys(PARTS).filter(k=>k.startsWith('cm_')).sort();
      out.same={}; for(const k of K){ const a=PARTS[k], c=PARTS['cm_'+k]; out.same[k]=['thrust','rcs','burn','gen','fuel','store','fuelcap','w','h'].filter(f=>(a[f]||0)!==(c[f]||0)).map(f=>f+':'+a[f]+'/'+c[f]); }
      out.chips=['cm_drive','cm_nuke'].every(id=>document.querySelector('[data-part='+id+']'));
      // swap a scout's stock drives/thrusters for the designed ones: same flight stats
      setDesign(centred(FIXTURES.scout.f())); const s0=analyse();
      state.parts.forEach(q=>{ if(['drive','rcs','gen','nuke','batt','tank'].includes(q.t)) q.t='cm_'+q.t; }); const s1=analyse();
      out.ana=[s0.thrust,s1.thrust,s0.gen,s1.gen,s0.mass,s1.mass];
      startDuel('tug'); setSpeed(0); const st=shipStats(D.me); out.duel={thrust:st.thrust, rcs:st.rcs, gen:st.gen};
      D.over={kind:'draw'}; document.getElementById('duel').hidden=true;
      localStorage.removeItem('drift.mods'); registerMods(); out.left=Object.keys(PARTS).filter(k=>k.startsWith('cm_')).length;
      return out; }""")
    check('valid designs become parts, broken ones do not', r['parts'] == ['cm_batt', 'cm_drive', 'cm_gen', 'cm_nuke', 'cm_rcs', 'cm_solar', 'cm_tank'], json.dumps(r['parts']))
    check('stock layouts match stock parts', all(not v for v in r['same'].values()), json.dumps(r['same']))
    check('designs show in the shipyard palette', r['chips'])
    check('scout with designed modules = stock scout', r['ana'][0] == r['ana'][1] and r['ana'][2] == r['ana'][3] and r['ana'][0] > 0, json.dumps(r['ana']))
    check('designed drives push in a duel', r['duel']['thrust'] > 0 and r['duel']['rcs'] > 0, json.dumps(r['duel']))
    check('deleting designs removes the parts', r['left'] == 0)
    # ChatGPT's section 5 audit: one-sided thrusters must not push every way; stats stay exact (no rounding gains)
    a = pg.evaluate("""()=>{ const A={'0,0':'rcs_port','1,0':'rcs_core','2,0':'rcs_core','3,0':'rcs_core','0,1':'rcs_core','1,1':'rcs_core','2,1':'rcs_core','3,1':'rcs_core','0,2':'rcs_core','1,2':'rcs_frame','2,2':'rcs_frame','3,2':'rcs_frame','0,3':'rcs_frame'};
      MODLIB.save([{id:'a',name:'RCS-A',kind:'rcs',cls:'S',cells:A},{id:'s',name:'Sun',kind:'solar',cls:'S',cells:{'0,0':'solar_cell'}}]);
      const mk=t=>FLIGHT.model([{t,x:0,y:0,alive:true}],()=>true,p=>PARTS[p.t].m).thr.filter(q=>q.ok).map(q=>[q.ux,q.uy,q.F]);
      const out={mul:TUNING.flight.rcsForceMul, a:mk('cm_a'), stock:mk('rcs').length, m:PARTS.cm_a.m, sun:[PARTS.cm_s.m,PARTS.cm_s.gen]};
      localStorage.removeItem('drift.mods'); registerMods(); return out; }""")
    check('one-sided thruster pushes only where it has ports', len(a['a']) == 2 and a['stock'] == 4 and all(abs(f - 33 * a['mul']) < 1e-9 for *_, f in a['a']), json.dumps(a))
    check('designed parts keep exact mass and output', a['m'] == 2.625 and a['sun'] == [0.125, 0.0625], json.dumps([a['m'], a['sun']]))
    # UI: open, load stock reactor, break it, fix it, save
    pg.click('#mods-btn'); pg.wait_for_timeout(200)
    check('Modules screen opens', pg.is_visible('#my-sheet'))
    pg.select_option('#my-kind', 'nuke'); pg.wait_for_timeout(100)
    check('stock reactor loads and works', 'Works' in pg.inner_text('#my-check') and '+25' in pg.inner_text('#my-stats'), pg.inner_text('#my-stats'))
    pg.click('#mq-adv'); pg.click('#my-clear'); pg.click('[data-t=nuke_core]')
    box = pg.locator('#my-cv').bounding_box(); pg.mouse.click(box['x'] + box['width'] / 2, box['y'] + box['height'] / 2); pg.wait_for_timeout(100)
    check('one core alone does not work', '✗' in pg.inner_text('#my-check'), pg.inner_text('#my-check'))
    pg.select_option('#my-kind', 'drive'); pg.wait_for_timeout(50); pg.select_option('#my-kind', 'batt'); pg.wait_for_timeout(50)
    pg.fill('#my-name', 'Big cell'); pg.click('#my-save'); pg.wait_for_timeout(100)
    saved = pg.evaluate("()=>[MODLIB.list().map(d=>d.name), !!Object.values(PARTS).find(d=>d.n==='Big cell')]")
    check('Save puts it in the library and the shipyard', saved[0] == ['Big cell'] and saved[1], json.dumps(saved))
    pg.select_option('#my-kind', 'rcs'); pg.wait_for_timeout(50)
    check('thrusters are Small grid only', pg.is_disabled('#my-cls [data-cls=M]'))
    pg.click('#my-close'); check('closes back to the shipyard', not pg.is_visible('#my-sheet'))
    # sliders: each family builds a working part that gives exactly the slider value; thrusters by direction
    q = pg.evaluate("""()=>{const bad=[],Q=MODLIB.QUICK;
      for(const kind of ['drive','gen','nuke','solar','batt','tank']) for(let k=Q[kind].min;k<=Q[kind].max;k++){
        const g=LAWS.compileComponent(kind,MODLIB.quickCells(kind,k),'L'), o=Q[kind].out(k);
        const got=kind==='drive'?g.sustainedExhaust.left:kind==='batt'?g.store:kind==='tank'?g.fuelcap:g.sustainedGen;
        if(g.errors.length||Math.abs(got-o)>1e-6||(kind==='solar'&&g.tiles>1)) bad.push(kind+k);}
      const same=['drive','gen','nuke','batt','tank'].every(k=>{const a=LAWS.compileComponent(k,MODLIB.quickCells(k,Q[k].def),'L'),b=LAWS.compileComponent(k,LAWS.stockComponent(k),'L');return a.mass===b.mass&&a.tiles===b.tiles});
      const one=LAWS.compileComponent('rcs',MODLIB.quickCells('rcs',0,{left:true}),'S').sustainedExhaust, all=LAWS.compileComponent('rcs',MODLIB.quickCells('rcs',0,{left:true,right:true,up:true,down:true}),'S').sustainedExhaust;
      return {bad, same, one, all}}""")
    check('every slider setting builds a working module', not q['bad'], str(q['bad'][:5]))
    check('slider at stock = stock mass and size', q['same'])
    check('thruster directions: one way 24.75, all ways 22 each', q['one']['left'] == 24.75 and q['one']['right'] == 0 and all(v == 22 for v in q['all'].values()), json.dumps([q['one'], q['all']]))
    pg.click('#mods-btn'); pg.select_option('#my-kind', 'batt'); pg.wait_for_timeout(50)
    pg.locator('#mq-k').fill('10'); pg.wait_for_timeout(100)
    check('battery slider to 10 = stores 100', 'Stores100' in pg.inner_text('#my-stats').replace(' ', '').replace('\t', '').replace('\n', ''), pg.inner_text('#my-stats'))
    pg.click('#my-close')
    check('no page errors', not errs, str(errs[:3]))
    b.close()
print('PASS' if ok else 'FAIL')
