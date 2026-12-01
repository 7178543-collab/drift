# Starter armoury: five law-built gun designs seeded into "Your guns" on first run, each a working shipyard part that fights.
import os, json
from playwright.sync_api import sync_playwright
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
ok = True
def check(name, cond, info=''):
    global ok; ok &= bool(cond); print(('OK  ' if cond else 'BAD ') + name, info)
with sync_playwright() as p:
    b = p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox'])
    pg = b.new_page(viewport={'width': 1280, 'height': 800}); errs = []
    pg.add_init_script("window.setDesignF = d => { setDesign(d); const H = HULLS[state.hull]; for (let y = 0; y < H.h; y++) for (let x = 0; x < H.w; x++) state.blocks[x + ',' + y] = 1; render(); };")   # old tests: a full rectangle hull (pre block hulls)
    pg.on('pageerror', lambda e: errs.append(str(e))); pg.route('**/fonts.googleapis.com/**', lambda r: r.abort())
    pg.goto('file://' + os.path.join(ROOT, 'index.html')); pg.wait_for_timeout(500)
    r = pg.evaluate("""()=>{
      const out={list:GUNLIB.list().map(d=>d.id), guns:{}};
      for (const d of GUNLIB.list()) {
        const g=LAWS.compileLayout(d.layout,d.round), id='cg_'+d.id;
        out.guns[d.id]={err:g.errors, N:g.barrels, volley:+g.volley.toFixed(1), every:g.every, dps:+(g.volley/g.every).toFixed(1), power:g.power, range:Math.round(g.range), cool:g.heatPerS<=g.cool, mag:g.magShots, turret:g.turret, part:!!PARTS[id], cost: PARTS[id] ? volleyCost(id) : null, tiles:PARTS[id]?[PARTS[id].w,PARTS[id].h]:null};
      }
      // each fights: fit it alone to a hauler, fire at a still Tug 50 tiles out, count damage
      for (const d of GUNLIB.list()) {
        const id='cg_'+d.id;
        let spot=null;
        for (const ship of ['hauler','warship','empty']) {   // the Lance is long: it needs a big hull or an empty grid
          setDesignF(centred(FIXTURES[ship].f())); state.parts=state.parts.filter(q=>!['lgun','miner','hgun','missile','spinal'].includes(q.t));
          for(let y=-20;y<40&&!spot;y++) for(let x=-20;x<40&&!spot;x++) if(fits(id,x,y,occupancy(),0)) spot=[x,y];
          if (spot) { out.guns[d.id].ship=ship; break; }
        }
        if(!spot){ out.guns[d.id].fit=false; continue; }
        state.parts.push({t:id,x:spot[0],y:spot[1],g:1}); out.guns[d.id].fit=true;
        startDuel('tug'); setSpeed(0); const me=D.me, tg=D.them; tg.shield=0; tg.pos={x:me.pos.x+50,y:me.pos.y}; tg.vel={x:0,y:0}; me.battery=1e5;
        const gp=me.parts.find(q=>q.t===id), hp0=tg.parts.reduce((s,q)=>s+(q.hp||0),0), n0=D.shots.length;
        for (let k=0;k<6;k++){ aimedShot(me,tg,gp,{...tg.pos},[]); for(let j=0;j<40;j++){ D.clock+=0.1; stepVolley(); } }
        out.guns[d.id].rounds=D.shots.length-n0; out.guns[d.id].dealt=Math.round(hp0-tg.parts.reduce((s,q)=>s+(q.hp||0),0));
        D.over={kind:'draw'};
      }
      return out; }""")
    print(json.dumps(r, indent=1))
    check('five starter guns seeded', r['list'][:5] == ['st_buzzsaw', 'st_twin', 'st_thumper', 'st_flak', 'st_lance'], json.dumps(r['list']))
    for k, g in r['guns'].items():
        check(k + ' compiles clean, stays cool, is a part', not g['err'] and g['cool'] and g['part'], json.dumps(g['err']))
        check(k + ' volley power fits a ship (<= 80)', g['cost'] is not None and g['cost'] <= 80, str(g['cost']))
        check(k + ' fits a ship and hits', g.get('fit') and g.get('rounds', 0) >= g['N'] and g.get('dealt', 0) > 0, json.dumps([g.get('fit'), g.get('rounds'), g.get('dealt')]))
    check('Buzzsaw is many small rounds, Thumper one big one', r['guns']['st_buzzsaw']['N'] == 6 and r['guns']['st_thumper']['N'] == 1 and r['guns']['st_thumper']['volley'] > 3 * r['guns']['st_buzzsaw']['volley'])
    check('Lance is fixed', r['guns']['st_lance']['turret'] is False or not r['guns']['st_lance']['turret'])
    # deleting a starter keeps it deleted after reload
    pg.evaluate("()=>GUNLIB.save(GUNLIB.list().filter(d=>d.id!=='st_flak'))"); pg.reload(); pg.wait_for_timeout(500)
    check('a deleted starter stays deleted', 'st_flak' not in pg.evaluate("()=>GUNLIB.list().map(d=>d.id)"))
    check('no page errors', not errs, str(errs[:3]))
    b.close()
print('PASS' if ok else 'FAIL')
