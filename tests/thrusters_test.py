"""Batch 2: real thrusters. Stock ships can turn, brake and slide both ways with centred engines;
the shipyard aims, rotates, flags and saves thrusters; the duel's flight computer uses them;
losing a drive makes full thrust twist the ship (held by thrusters, or spinning with none).
Run: python3 tests/thrusters_test.py"""
import os, json
from playwright.sync_api import sync_playwright
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SHOTS = os.path.join(ROOT, 'tests', 'shots'); os.makedirs(SHOTS, exist_ok=True)
ok = True
def check(name, cond, info=''):
    global ok
    ok &= bool(cond); print(('OK  ' if cond else 'BAD ') + name, info)
with sync_playwright() as p:
    b = p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox'])
    pg = b.new_page(viewport={'width': 1280, 'height': 800}); errs = []
    pg.on('pageerror', lambda e: errs.append(str(e))); pg.route('**/fonts.googleapis.com/**', lambda r: r.abort())
    pg.goto('file://' + os.path.join(ROOT, 'index.html')); pg.wait_for_timeout(400)
    # 1. stock ships
    st = pg.evaluate("""()=>Object.entries(PRESETS).filter(([k])=>k!=='empty').map(([k,pr])=>{ setDesign(pr.f()); const s=analyse(), c=s.fm.caps;
        return {k, errors:s.errors, off:+s.fm.off.toFixed(2), turnCw:+c.turnCw.toFixed(2), turnCcw:+c.turnCcw.toFixed(2), back:+c.back.toFixed(1), port:+c.port.toFixed(1), stbd:+c.stbd.toFixed(1), blocked:state.parts.filter(p=>p.t==='rcs'&&!s.fm.thr.some(q=>q.p===p&&q.ok)).length}})""")
    for s in st:
        big = s['k'] == 'warship'   # the capital ship is meant to be slow: train, not scooter
        tmin, amin = (0.03, 1.5) if big else (0.4, 5)
        check('stock ' + s['k'] + ' flies', s['errors'] == 0 and s['turnCw'] > tmin and s['turnCcw'] > tmin and s['back'] > amin and s['port'] > amin and s['stbd'] > amin and not s['blocked'], json.dumps(s))
    # 2. shipyard: auto-aim, tap to rotate, save/load, off-centre error
    r = pg.evaluate("""()=>{ setDesign({hull:'corvette',parts:[['bridge',5,3],['frame',6,3],['frame',4,3]]});
        state.parts.push({t:'rcs',x:5,y:2}); aimThrusters(); const p=state.parts[3], r0=p.r;
        const code=encode(); const back=decode(code).parts.find(q=>q.t==='rcs');
        setDesign({hull:'corvette',parts:[['bridge',5,3],['frame',6,3],['frame',4,3],['frame',5,4],['frame',5,5],['drive',4,5]]});
        const s=analyse(); return {r0, saved:back.r, offErr:s.issues.some(i=>i[0]==='e'&&/off centre/.test(i[1]))}; }""")
    check('new thruster points away from the open side (pushes starboard)', r['r0'] == 1, json.dumps(r))
    check('direction survives save/load', r['saved'] == r['r0'])
    check('off-centre drive is an error', r['offErr'])
    # omni thrusters: each pushes away from every open side, blocked sides do nothing
    r = pg.evaluate("""()=>{ setDesign({hull:'corvette',parts:[['bridge',5,3],['frame',6,3],['frame',4,3]]});
        state.parts.push({t:'rcs',x:8,y:8}); const lone=yardFlight().thr.filter(q=>q.p===state.parts[3]&&q.ok).length;
        setDesign({hull:'corvette',parts:[['bridge',5,3],['frame',6,3],['frame',4,3]]});
        state.parts.push({t:'rcs',x:5,y:2}); const top=yardFlight().thr.filter(q=>q.p===state.parts[3]&&q.ok).map(q=>FLIGHT.DIR_NAME[q.r]);
        state.parts.push({t:'frame',x:5,y:1},{t:'frame',x:4,y:2},{t:'frame',x:6,y:2}); const s=analyse();
        return {lone, top, boxed:s.issues.some(i=>/boxed in/.test(i[1]))}; }""")
    check('a free-standing thruster pushes all four ways', r['lone'] == 4, json.dumps(r))
    check('a thruster on the hull loses the blocked side', len(r['top']) == 3 and 'starboard' in r['top'] and 'port' not in r['top'])
    check('a boxed-in thruster is flagged', r['boxed'])
    r = pg.evaluate("""()=>{ setDesign({hull:'corvette',parts:[['bridge',5,3],['frame',6,3],['frame',4,3]]}); state.parts.push({t:'rcs',x:9,y:9});
        const fm=yardFlight(); fm.u.fill(0); FLIGHT.allocate(fm, 100, 100, 0, 60); let sum=0; fm.act.forEach((q,i)=>{ if(q.p===state.parts[3]) sum+=fm.u[i]; }); return sum; }""")
    check('diagonal push splits one thruster\'s thrust', r <= 1 + 1e-9, str(r))
    pg.select_option('#preset', 'needle'); pg.wait_for_timeout(200)
    box = pg.locator('#grid').bounding_box(); cell = pg.evaluate('cellPx')
    tx, ty = pg.evaluate("(()=>{const p=state.parts.find(q=>q.t==='rcs'); return [p.x,p.y]})()")
    def tap():
        bx = pg.locator('#grid').bounding_box(); c2 = pg.evaluate('cellPx')
        pg.mouse.click(bx['x'] + (tx + 0.5) * c2, bx['y'] + (ty + 0.5) * c2); pg.wait_for_timeout(150)
    n0 = pg.evaluate("state.parts.length"); tap()
    check('tapping a thruster no longer turns or removes it', pg.evaluate("state.parts.length") == n0)
    pg.wait_for_timeout(150); pg.screenshot(path=f'{SHOTS}/thrusters_yard.png')
    # 3. duel flight: pilot turns, slides, brakes; engine loss twists
    pg.click('#launch'); pg.wait_for_timeout(300); pg.locator('#d-pick-list button').first.click(); pg.wait_for_timeout(300)
    f = pg.evaluate("""()=>{ setSpeed(0); const me=D.me, step=s=>{for(let i=0;i<Math.round(s*20);i++) steer(me,0.05);}, I=D.input, r={};
        const reset=()=>{me.vel.x=me.vel.y=0; me.omega=0; me.head=0; I.turn=I.thrust=I.strafe=0;};
        reset(); I.turn=1; step(1.5); r.turnR=me.head; reset(); I.turn=-1; step(1.5); r.turnL=me.head;
        reset(); I.turn=1; step(1); I.turn=0; step(3); r.spinStops=Math.abs(me.omega)<0.05;
        reset(); I.strafe=1; step(2); const vs=me.vel.y; r.slideR=vs>0.5; r.slideStraight=Math.abs(me.head)<0.15;
        reset(); I.thrust=1; step(4); const v0=Math.hypot(me.vel.x,me.vel.y); I.thrust=-1; step(3); r.brakes=Math.hypot(me.vel.x,me.vel.y)<v0*0.7;
        r.straightUnderThrust=Math.abs(me.head)<0.15;
        // lose the top drive: thrust goes off centre
        reset(); const drv=me.parts.filter(p=>p.alive&&p.t==='drive').sort((a,b)=>a.y-b.y); drv[0].alive=false; drv[1].alive=false; rebuildGrid(me); me.st=shipStats(me);
        r.off=+me.st.fm.off.toFixed(2); I.thrust=1; step(4); r.headHeld=+me.head.toFixed(3);
        // no thrusters at all: the drives do everything
        me.parts.forEach(p=>{ if(p.t==='rcs') p.alive=false; if(p.t==='drive') p.alive=true; }); rebuildGrid(me); me.st=shipStats(me);
        reset(); I.thrust=1; I.turn=1; step(2); r.tankTurn=+me.head.toFixed(2);
        reset(); drv[0].alive=false; rebuildGrid(me); me.st=shipStats(me); I.thrust=1; step(4); r.headNoRcs=+me.head.toFixed(2); r.fwdNoRcs=+(me.vel.x*M_PER_TILE).toFixed(1);
        I.thrust=0; return r; }""")
    check('pilot turns both ways', f['turnR'] > 0.5 and f['turnL'] < -0.5, json.dumps(f))
    check('letting go stops the spin', f['spinStops'])
    check('slides sideways without turning', f['slideR'] and f['slideStraight'])
    check('brakes on thrusters, flies straight under thrust', f['brakes'] and f['straightUnderThrust'])
    check('drive loss puts thrust off centre', abs(f['off']) > 0.5)
    check('thrusters hold it nearly straight', abs(f['headHeld']) < 0.3)
    check('no thrusters: the computer eases off the other drive and flies straight', abs(f['headNoRcs']) < 0.3 and f['fwdNoRcs'] > 5, json.dumps({k: f[k] for k in ('headNoRcs', 'fwdNoRcs', 'tankTurn')}))
    check('no thrusters: off-centre drives still steer (tank turn)', abs(f['tankTurn']) > 0.15)
    # 4. HUD buttons follow capabilities (phone)
    ctx = b.new_context(viewport={'width': 844, 'height': 390}, has_touch=True, is_mobile=True); ph = ctx.new_page()
    ph.on('pageerror', lambda e: errs.append(str(e))); ph.route('**/fonts.googleapis.com/**', lambda r: r.abort())
    ph.goto('file://' + os.path.join(ROOT, 'index.html')); ph.wait_for_timeout(300)
    ph.select_option('#preset', 'waspnest'); ph.wait_for_timeout(100)
    ph.click('#launch'); ph.wait_for_timeout(300); ph.locator('#d-pick-list button').first.click(); ph.wait_for_timeout(1200)
    vis = ph.evaluate("['d-left','d-right','d-fwd','d-rev','d-sl','d-sr'].map(i=>dEl(i).offsetParent!==null)")
    check('phone: all six helm buttons for a full ship', all(vis), str(vis))
    ph.screenshot(path=f'{SHOTS}/thrusters_phone.png')
    ph.evaluate("D.me.parts.forEach(p=>{ if(p.t==='rcs') p.alive=false }); rebuildGrid(D.me); D.me.st=shipStats(D.me); renderHelm()")
    vis2 = ph.evaluate("['d-left','d-right','d-fwd','d-rev','d-sl','d-sr'].map(i=>dEl(i).offsetParent!==null)")
    check('phone: every thruster lost: forward and drive steering left, no brake or slide', vis2[2] and not vis2[3] and not vis2[4] and not vis2[5], str(vis2))
    # 5. AI duels still finish
    res = []
    for opp in ['needle', 'waspnest', 'bomber', 'tug']:
        r = pg.evaluate("""(opp)=>{ startDuel(opp); setSpeed(0); D.me.orders.helm='auto'; let t=0, maxw=0;
            while(!D.over && t<300){ D.ships.forEach(s=>steer(s,0.05)); separate(); stepProj(0.05); stepVolley(); D.acc+=0.05; while(D.acc>=TICK&&!D.over){D.acc-=TICK;combatTick();} t+=0.05; maxw=Math.max(maxw,...D.ships.map(s=>Math.abs(s.omega||0))); }
            return {opp, t:Math.round(t), over:!!D.over, maxw:+maxw.toFixed(2)}; }""", opp)
        res.append(r)
    check('AI duels finish', all(r['over'] for r in res), json.dumps(res))
    check('no errors', not errs, str(errs[:3]))
    b.close()
print('PASS' if ok else 'FAIL')
