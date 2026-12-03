# Block switches (Systems panel) and heat sinks in play: guns go Offline at once and come back after their spool time; shields off drop the
# shield and its draw; the panel lists the ship's blocks and fits a phone; the generator interlock; a destroyed sink dumps its heat into the ship;
# starter ships carry their cooling mix on bare cells with no yard errors. Run: python3 tests/systems_test.py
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
    # starter cooling mix
    m = pg.evaluate("""()=>CLASS_SHIPS.map((L,i)=>{ const d=classDesign(i); setDesign(d); const s=analyse(); const res=new Set((d.reserve||[]).map(c=>c.join(',')));
        const add=d.parts.filter(a=>['sink','sinkL','ic','icL'].includes(a[0])); const onRes=add.some(a=>{ const e=PARTS[a[0]]; for(let y=0;y<e.h;y++) for(let x=0;x<e.w;x++) if(res.has((a[1]+x)+','+(a[2]+y))) return true; return false; });
        return {n:L.n, add:add.map(a=>a[0]).sort().join('+'), errors:s.errors, onRes}; })""")
    by = {x['n']: x for x in m}
    check('Shrike (own layout) and Kestrel C (mix): internal cooler + sink; Heron: large pair', by['Shrike']['add'] == 'ic+sink' and by['Kestrel C']['add'] == 'ic+sink' and by['Heron']['add'] == 'icL+sinkL', json.dumps({k: by[k]['add'] for k in ['Shrike', 'Kestrel C', 'Heron']}))
    bal = pg.evaluate("""()=>CLASS_SHIPS.map((L,i)=>{ const d=classDesign(i), bare={...d, parts:d.parts.filter(a=>!['sink','sinkL','ic','icL'].includes(a[0]))};
        const off=x=>{ const s=buildShip(heatFit(x),'x',0); return s.st.fm.off; }; return {n:L.n, d:Math.abs(off(d)-off(bare)), waits:(COOL_MIX_WAITS[L.n]||[]).join('+')}; })""")
    check('the cooling mix keeps every ship balanced on its drive line (centre of mass moves under 0.02 tile)', all(x['d'] < 0.02 for x in bal), json.dumps([x for x in bal if x['d'] >= 0.02]))
    sp = classDesign_parts = pg.evaluate("()=>CLASS_SHIPS[0].parts.map(a=>a[0])")
    check('redesigned Sparrow S carries its own cooling (ic + sink + 2 radiators), the mix adds nothing and nothing waits',
          by['Sparrow S']['add'] == 'ic+sink' and next(x for x in bal if x['n'] == 'Sparrow S')['waits'] == '' and sp.count('ic') == 1 and sp.count('sink') == 1 and sp.count('rad') == 2, json.dumps(sp))
    check('every starter has zero yard errors and nothing on an upgrade cell', all(x['errors'] == 0 and not x['onRes'] for x in m), json.dumps([x for x in m if x['errors'] or x['onRes']]))
    # switches in a duel: Shrike (has a sink) vs a far-off tug
    r = pg.evaluate("""()=>{ setDesign(centred(classDesign(1))); startDuel('tug'); setSpeed(0); const me=D.me; D.them.pos={x:1e5,y:1e5};
      const step=n=>{ for(let i=0;i<n;i++){ reactorTick(me); switchTick(me); me.st=shipStats(me); fireAll(me,D.them,[]); heatTick(me);} };
      const out={}; renderHud(); out.sysShown=!document.getElementById('d-sys').hidden;
      document.getElementById('d-sys').click(); const pn=document.getElementById('d-syspanel'); out.panelOpen=!pn.hidden; out.rows=[...pn.querySelectorAll('[data-t]')].map(b=>b.dataset.t);
      const g=me.parts.find(q=>q.t==='lgun').g; me.lock=1; D.them.pos={x:me.pos.x+60,y:me.pos.y};
      pn.querySelector('[data-t="lgun"]').click(); out.gunReady=me.parts.filter(q=>q.t==='lgun').every(q=>SWITCH.ready(q));
      const a0=me.ammo; me.actT=0; me.battery=50; fireGroup(g); out.firedOff=me.ammo!==a0; out.flash=document.getElementById('d-g'+g)?.dataset.flash||'';
      pn.querySelector('[data-t="lgun"]').click(); out.label=pn.querySelector('[data-t="lgun"] b').textContent; step(1); renderHud(); out.label1=pn.querySelector('[data-t="lgun"] b').textContent;
      me.actT=0; me.battery=50; D.clock=(D.clock||0)+5; fireGroup(g); out.firedOn=me.ammo!==a0; out.flash2=document.getElementById('d-g'+g)?.dataset.flash||''; out.batt=me.battery; out.cd=me.parts.filter(q=>q.t==='lgun').map(q=>q.cd);
      // a full sink destroyed mid-fight dumps its heat into the ship
      const si=me.parts.findIndex(q=>q.t==='sink'); me.parts[si].sinkHeat=40; me.heat=10; me.st=shipStats(me); const h0=me.heat; renderHud(); out.heatLabel=document.querySelector('#d-heat b').textContent;
      destroyPart(me, si, D.them, null, []); me.st=shipStats(me); heatTick(me); out.dumped=me.heat-h0;
      ${END} return out; }""".replace('${END}', END))
    check('Systems button shows and opens the panel', r['sysShown'] and r['panelOpen'], json.dumps(r['rows']))
    check('panel lists the Shrike blocks', 'lgun' in r['rows'], json.dumps(r['rows']))
    check('guns off: Offline at once, no shot', not r['gunReady'] and not r['firedOff'] and r['flash'] == 'Offline', json.dumps(r))
    check('guns back on: starting, Ready after 1 s, fire again', r['label'].startswith('starting') and r['label1'] == 'on' and r['firedOn'], r['label'] + ' -> ' + r['label1'] + ' ' + json.dumps({k: r.get(k) for k in ['flash2', 'batt', 'cd']}))
    gi = pg.evaluate("""()=>{ setDesign(centred(classDesign(0))); startDuel('tug'); setSpeed(0); const me=D.me; renderHud(); document.getElementById('d-sys').click();
      const pn=document.getElementById('d-syspanel'); me.battery=0; me.parts.filter(q=>q.t==='solar').forEach(q=>{ q.alive=false; }); me.st=shipStats(me);
      pn.querySelector('[data-t="gen"]').click(); const a=me.parts.filter(q=>q.t==='gen').every(SWITCH.isOn);
      me.battery=30; pn.querySelector('[data-t="gen"]').click(); const b=!me.parts.some(q=>q.t==='gen' && SWITCH.isOn(q)); pn.hidden=true; ${END} return [a,b]; }""".replace('${END}', END))
    check('generator interlock: stays on with no other power; switches off with battery charge', gi[0] and gi[1], json.dumps(gi))
    check('heat bar shows the sink fill (Dec 3: just the amount, so it fits a phone)', 'sink 40' in r['heatLabel'], r['heatLabel'])
    check('destroyed sink dumps its 40 heat into the ship (less one second of cooling)', 30 < r['dumped'] <= 40, str(r['dumped']))
    # shields: off drops the shield and its draw, on spools back over 2 s with no free refill
    s = pg.evaluate("""()=>{ setDesign(FIXTURES.warship.f()); startDuel('tug'); setSpeed(0); const me=D.me; D.them.pos={x:1e5,y:1e5};
      const step=n=>{ for(let i=0;i<n;i++){ switchTick(me); me.st=shipStats(me); fireAll(me,D.them,[]); heatTick(me); me.shield=Math.min(me.shield, me.st.shieldMax);} };
      step(1); const o={max0:me.st.shieldMax, idle0:me.st.idle};
      SWITCH.set(me.parts.filter(q=>q.t==='shield'||q.t==='shieldL'), false); step(1); o.max1=me.st.shieldMax; o.idle1=me.st.idle; o.shield1=me.shield;
      step(2); o.idle2=me.st.idle;
      SWITCH.set(me.parts.filter(q=>q.t==='shield'||q.t==='shieldL'), true); step(2); o.maxMid=me.st.shieldMax; o.shieldMid=me.shield; step(2); o.max3=me.st.shieldMax; o.shield3=me.shield;
      ${END} return o; }""".replace('${END}', END))
    check('shields off: no shield, draw falls once spooled down', s['max1'] == 0 and s['shield1'] == 0 and s['idle2'] < s['idle0'], json.dumps(s))
    check('shields on: back after the spool, no free refill', s['maxMid'] == 0 and s['max3'] == s['max0'] and s['shield3'] < s['max0'], json.dumps(s))
    # phone: the panel fits on screen
    ph = b.new_page(viewport={'width': 740, 'height': 360}, has_touch=True); ph.route('**/fonts.googleapis.com/**', lambda r: r.abort())
    ph.on('pageerror', lambda e: errs.append(str(e)))
    ph.goto('file://' + os.path.join(ROOT, 'index.html')); ph.wait_for_timeout(400)
    f = ph.evaluate("""()=>{ setDesign(centred(classDesign(1))); startDuel('tug'); setSpeed(0); renderHud(); const bt=document.getElementById('d-sys'); const br=bt.getBoundingClientRect(); bt.click();
      const r=document.getElementById('d-syspanel').getBoundingClientRect(); const o={btn:br.width>0&&br.bottom<=innerHeight, l:r.left, r:r.right, t:r.top, b:r.bottom, w:innerWidth, h:innerHeight}; ${END} return o; }""".replace('${END}', END))
    check('phone: Systems button on screen and the panel fits', f['btn'] and f['l'] >= 0 and f['r'] <= f['w'] and f['t'] >= 0 and f['b'] <= f['h'], json.dumps(f))
    check('no page errors', not errs, str(errs[:3]))
    b.close()
print('PASS' if ok else 'FAIL')
