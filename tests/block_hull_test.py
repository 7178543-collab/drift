# Block hulls: the hull is blocks in any shape; parts sit on blocks; empty blocks are hull tiles in combat.
import os, json
from playwright.sync_api import sync_playwright
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
ok = True
def check(name, cond, info=''):
    global ok; ok &= bool(cond); print(('OK  ' if cond else 'BAD ') + name, info)
with sync_playwright() as p:
    b = p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox'])
    pg = b.new_page(viewport={'width': 900, 'height': 415}, has_touch=True, is_mobile=True, device_scale_factor=2); errs = []
    pg.add_init_script("try{localStorage.setItem('drift.heat','0')}catch(e){}")   # these check stock layouts and mass; heat has its own test (heat_sim_test)
    pg.on('pageerror', lambda e: errs.append(str(e))); pg.route('**/fonts.googleapis.com/**', lambda r: r.abort())
    pg.goto('file://' + os.path.join(ROOT, 'index.html')); pg.wait_for_timeout(500)
    tap = """([sx,sy,dx])=>{ const g=document.getElementById('grid'), r=g.getBoundingClientRect(), x=r.left+(sx+0.5)*cellPx, y=r.top+(sy+0.5)*cellPx;
      const ev=(t,ex)=>g.dispatchEvent(new PointerEvent(t,{bubbles:true,pointerId:9,pointerType:'touch',isPrimary:true,clientX:x+ex,clientY:y,button:0}));
      ev('pointerdown',0); if(dx) ev('pointermove',dx*cellPx); ev('pointerup',dx*cellPx); }"""
    r = pg.evaluate("""()=>{ setDesign(centred(FIXTURES.scout.f())); const s=analyse();
      return {blocks:s.blocks, used:s.used, mass:s.mass, issues:s.issues.filter(i=>i[0]==='e').map(i=>i[1])} }""")
    check('an old ship converts: hull = the cells under its parts', r['blocks'] == r['used'] and not r['issues'], json.dumps(r))
    m0 = r['mass']
    POD_EMPTY = "(()=>{ const f=state.parts.find(p=>p.t==='pod'); return f ? 6-state.parts.filter(q=>HELM.inside(f,q)).reduce((a,q)=>a+PD(q).w*PD(q).h,0) : 0; })()"   # Dec 3: the pod's empty slots are bare hull tiles in a fight
    d = pg.evaluate("()=>{ const e=" + POD_EMPTY + "; startDuel('tug'); setSpeed(0); const n=D.me.parts.length, blk=D.me.parts.filter(p=>p.t==='blk').length; D.over={kind:'draw'}; document.getElementById('duel').hidden=true; return [n,blk,state.parts.length,e] }")
    check('converted ship flies exactly as before (no extra tiles but the empty pod slots)', d[1] == d[3] and d[0] == d[2] + d[3], json.dumps(d))
    # hull mode: lay a block (mirror on: twin too), then a part on it
    pg.evaluate("()=>{ mirrorMode=true; document.querySelector('[data-hull]').click(); }")
    H = pg.evaluate("HULLS[state.hull].h")
    free = pg.evaluate("()=>{ const occ=occupancy(),H=HULLS[state.hull]; for(let x=H.w-1;x>=0;x--) for(let y=0;y<H.h/2-1;y++) if(!isBlock(x,y)&&!isBlock(x,y+1)&&(isBlock(x-1,y)||isBlock(x,y+1)||isBlock(x-1,y+1))) return [x,y]; return null }")
    x, y = free
    pg.evaluate(tap, [x, y, 0])
    bl = pg.evaluate("([x,y,h])=>[isBlock(x,y), isBlock(x,h-1-y), analyse().mass]", [x, y, H])
    check('Hull mode: a tap lays a block and its mirror twin', bl[0] and bl[1], json.dumps(bl))
    check('each empty block adds 2 t', abs(bl[2] - (m0 + 4)) < 1e-9, str([m0, bl[2]]))
    pg.evaluate("()=>{ document.getElementById('mode-place').click(); selected='armour'; mirrorMode=false; }")
    n0 = pg.evaluate("state.parts.length")
    gap = pg.evaluate("()=>{ const H=HULLS[state.hull]; for(let y=0;y<H.h;y++) for(let x=0;x<H.w;x++) if(!isBlock(x,y)) return [x,y]; }")
    pg.evaluate(tap, [gap[0], gap[1], 0])
    check('a part can’t go off the hull, and says why', pg.evaluate("state.parts.length") == n0 and 'No hull' in pg.inner_text('#msg'), pg.inner_text('#msg')[:60])
    pg.evaluate(tap, [x, y, 0])
    check('a part goes on a block', pg.evaluate("state.parts.length") == n0 + 1)
    d = pg.evaluate("()=>{ const e=" + POD_EMPTY + "; startDuel('tug'); setSpeed(0); const r=[D.me.parts.filter(p=>p.t==='blk').length - e, D.me.parts.some(p=>p.t==='armour')]; D.over={kind:'draw'}; document.getElementById('duel').hidden=true; return r }")
    check('in combat the empty twin block is a hull tile', d[0] == 1 and d[1], json.dumps(d))
    # loose block, save code round trip, exhaust blocked by a block
    pg.evaluate("()=>{ state.blocks[bkey(0,0)]=1; render(); }")
    check('a loose block is flagged', any('not joined' in i[1] for i in pg.evaluate("analyse().issues")))
    rt = pg.evaluate("()=>{ const n=Object.keys(state.blocks).length, d=decode(encode()); return [n, d.blocks.length] }")
    check('save code keeps the blocks', rt[0] == rt[1], json.dumps(rt))
    ex = pg.evaluate("""()=>{ setDesign(centred(FIXTURES.scout.f())); const t0=yardFlight().T||analyse().thrust; const dr=state.parts.find(p=>roleOf(p.t)==='drive');
      state.blocks[bkey(dr.x-1,dr.y)]=1; const fm=yardFlight(); return [dr.x, fm.drives.filter(q=>q.p===dr&&q.ok).length, FLIGHT.model(state.parts, ()=>true, yardMass).drives.filter(q=>q.p===dr&&q.ok).length] }""")
    check('a block right behind a drive blocks its exhaust', ex[1] < ex[2] or ex[0] == 0, json.dumps(ex))
    pg.evaluate("()=>{ document.querySelector('[data-hull]').click(); }")
    check('Hull block chip shows as on', pg.evaluate("document.querySelector('.group.on [data-hull]').getAttribute('aria-pressed')") == 'true')
    check('no page errors', not errs, str(errs[:3]))
    b.close()
print('PASS' if ok else 'FAIL')
