# Recoil: switched off (Taylor). kickOf still gives each gun's round momentum. Salvage: zoom in on the wreck.
import os, json
from playwright.sync_api import sync_playwright
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
ok = True
def check(name, cond, info=''):
    global ok; ok &= bool(cond); print(('OK  ' if cond else 'BAD ') + name, info)
with sync_playwright() as p:
    b = p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox'])
    pg = b.new_page(viewport={'width': 844, 'height': 390}); errs = []
    pg.add_init_script("window.setDesignF = d => { setDesign(d); const H = HULLS[state.hull]; for (let y = 0; y < H.h; y++) for (let x = 0; x < H.w; x++) state.blocks[x + ',' + y] = 1; render(); };")   # old tests: a full rectangle hull (pre block hulls)
    pg.on('pageerror', lambda e: errs.append(str(e))); pg.route('**/fonts.googleapis.com/**', lambda r: r.abort())
    pg.goto('file://' + os.path.join(ROOT, 'index.html')); pg.wait_for_timeout(400)
    r = pg.evaluate("""()=>{ const out={kick:{lgun:kickOf('lgun'), hgun:kickOf('hgun'), spinal:kickOf('spinal'), thump:kickOf('cg_st_thumper')}};
      // fire a Thumper from a hauler: the ship moves back along the line by impulse / mass
      setDesignF(centred(FIXTURES.hauler.f())); state.parts=state.parts.filter(q=>!['lgun','miner','hgun','missile'].includes(q.t));
      let spot=null; for(let y=-20;y<40&&!spot;y++) for(let x=-20;x<40&&!spot;x++) if(fits('cg_st_thumper',x,y,occupancy(),0)) spot=[x,y];
      state.parts.push({t:'cg_st_thumper',x:spot[0],y:spot[1],g:1});
      startDuel('tug'); setSpeed(0); const me=D.me, tg=D.them; tg.pos={x:me.pos.x+80,y:me.pos.y}; tg.vel={x:0,y:0}; me.vel={x:0,y:0}; me.battery=1e5;
      const gp=me.parts.find(q=>q.t==='cg_st_thumper'); aimedShot(me,tg,gp,{...tg.pos},[]); out.offVx=me.vel.x; me.vel={x:0,y:0};
      out.off=out.offVx===0;
      D.over={kind:'draw'};
      // salvage zoom
      setDesignF(centred(FIXTURES.hauler.f())); startDuel('waspnest'); setSpeed(0); const w=D.them; w.dead=true; w.vel={x:0,y:0}; D.me.vel={x:0,y:0}; D.me.pos={x:w.pos.x+600,y:w.pos.y};
      D.cam.ppt=0.5; combatTick(); out.farPpt=D.cam.ppt; D.me.pos={x:w.pos.x-w.radius-4,y:w.pos.y}; combatTick(); out.nearPpt=D.cam.ppt; out.wreckPx=2*w.radius*D.cam.ppt;
      D.cam.ppt=40; D.salv.zoomed=false; combatTick(); out.noZoomOut=D.cam.ppt; D.over={kind:'draw'};
      return out; }""")
    print(json.dumps(r))
    k = r['kick']
    check('every stock gun and designed gun has a kick', all(v > 0 for v in k.values()), json.dumps(k))
    check('a big round kicks harder than a light-gun round', k['thump'] > 10 * k['lgun'])
    check('recoil is off (Taylor: most space games have none)', r['off'])
    check('salvage zooms in when you first get alongside', r['farPpt'] == 0.5 and r['nearPpt'] > 2 and r['wreckPx'] > 60, json.dumps([r['farPpt'], r['nearPpt'], r['wreckPx']]))
    check('the zoom never zooms you out', r['noZoomOut'] == 40)
    check('no page errors', not errs, str(errs[:3]))
    b.close()
print('PASS' if ok else 'FAIL')
