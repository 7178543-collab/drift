"""Two thumbs: left stick moves (screen or car style, grip on/off), right thumb aims; a dragged aim
fires every reload while held; lock only locks, a tap fires; eject sits in the top bar; PC: hold a number key + mouse to aim.
Run: python3 tests/stick_test.py"""
import os, json
from playwright.sync_api import sync_playwright
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SHOTS = os.path.join(ROOT, 'tests', 'shots'); os.makedirs(SHOTS, exist_ok=True)
ok = True
def check(name, cond, info=''):
    global ok
    ok &= bool(cond); print(('OK  ' if cond else 'BAD ') + name, info)
STEP = "const step=s=>{ for(let i=0;i<Math.round(s*20);i++){ D.ships.forEach(x=>steer(x,0.05)); stepVolley(); stepHeld(); D.clock+=0.05; if(i%20===19){ D.T++; combatTick(); } } };"
with sync_playwright() as p:
    b = p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox'])
    ctx = b.new_context(viewport={'width': 844, 'height': 390}, has_touch=True, is_mobile=True); pg = ctx.new_page(); errs = []
    pg.on('pageerror', lambda e: errs.append(str(e))); pg.route('**/fonts.googleapis.com/**', lambda r: r.abort())
    pg.goto('file://' + os.path.join(ROOT, 'index.html')); pg.wait_for_timeout(400)
    pg.evaluate("localStorage.removeItem('drift.stick'); localStorage.removeItem('drift.assist')"); pg.reload(); pg.wait_for_timeout(300)
    pg.evaluate('setDesign(centred(classDesign(5)))'); pg.click('#launch'); pg.wait_for_timeout(300); pg.locator('#d-pick-list button').first.click(); pg.wait_for_timeout(300)
    check('stick on screen, helm buttons gone', pg.evaluate("dEl('d-stick').offsetParent!==null && !dEl('d-left') && !dEl('d-fwd')"))
    check('eject sits clear of the screen edges', pg.evaluate("(()=>{const r=dEl('d-eject').getBoundingClientRect(); return r.top>60 && r.right<innerWidth-50 && r.bottom<innerHeight-60;})()"))
    # screen stick: push up the screen -> ship turns to face up (-y) and moves that way
    r = pg.evaluate("()=>{ setSpeed(0); " + STEP + """ const me=D.me; D.them.pos={x:3000,y:0}; me.head=0; me.vel={x:0,y:0}; me.omega=0;
        D.input.dir={a:-Math.PI/2, m:1}; step(12); D.input.dir=null;
        return {head:+angNorm(me.head).toFixed(2), vy:+me.vel.y.toFixed(1), vx:+me.vel.x.toFixed(1)}; }""")
    check('screen stick: ship faces where you push and goes there', abs(r['head'] + 1.57) < 0.3 and r['vy'] < -3 and abs(r['vx']) < abs(r['vy']) * 0.5, json.dumps(r))
    # pushing against your motion brakes
    r = pg.evaluate("()=>{ " + STEP + """ const me=D.me; me.head=0; me.omega=0; me.vel={x:20,y:0}; D.input.dir={a:Math.PI, m:1}; step(2); const v=Math.hypot(me.vel.x,me.vel.y); D.input.dir=null; return {v:+v.toFixed(1)}; }""")
    check('screen stick against your motion brakes first', r['v'] < 20, json.dumps(r))
    # car stick
    r = pg.evaluate("()=>{ " + STEP + """ const me=D.me; me.head=0; me.omega=0; me.vel={x:0,y:0}; D.input.dir=null; D.input.turn=1; step(1); const h=me.head; D.input.turn=0; D.input.thrust=1; step(3); D.input.thrust=0;
        return {turned:+h.toFixed(2), v:+Math.hypot(me.vel.x,me.vel.y).toFixed(1)}; }""")
    check('car stick: sideways turns, up burns', r['turned'] > 0.2 and r['v'] > 1, json.dumps(r))
    # grip: after a hard turn the slide dies with grip on, lingers with it off
    r = pg.evaluate("()=>{ " + STEP + """ const me=D.me, slide=()=>{ const hx=Math.cos(me.head), hy=Math.sin(me.head); return Math.abs(-me.vel.x*hy+me.vel.y*hx); };
        const run=g=>{ autoBrake=0; ASSIST=g; me.head=Math.PI/2; me.omega=0; me.vel={x:15,y:0}; D.input.turn=0; D.input.thrust=0; D.input.dir=null; step(8); return slide(); };
        const on=run(true), off=run(false); ASSIST=true; return {on:+on.toFixed(2), off:+off.toFixed(2)}; }""")
    check('grip kills sideways slide; grip off lets you drift', r['on'] < 1 and r['off'] > 10, json.dumps(r))
    # mode buttons toggle and persist
    pg.evaluate("dEl('d-flyset').hidden=false"); pg.click('#d-stickmode'); pg.click('#d-assist')
    r = pg.evaluate("({mode:STICK_MODE, assist:ASSIST, label:dEl('d-stickmode').textContent, saved:localStorage.getItem('drift.stick')})")
    check('toggles switch stick style and grip, and remember', r['mode'] == 'car' and r['assist'] is False and r['saved'] == 'car', json.dumps(r))
    pg.evaluate("dEl('d-flyset').hidden=false"); pg.click('#d-stickmode'); pg.click('#d-assist')
    # real stick drag in screen mode sets a direction
    bb = pg.locator('#d-stick').bounding_box(); cx, cy = bb['x'] + bb['width'] / 2, bb['y'] + bb['height'] / 2
    pg.mouse.move(cx, cy); pg.mouse.down(); pg.mouse.move(cx, cy - bb['height'] * 0.45, steps=4); pg.wait_for_timeout(50)
    d = pg.evaluate("D.input.dir && {a:+D.input.dir.a.toFixed(2), m:+D.input.dir.m.toFixed(2)}")
    pg.mouse.up(); pg.wait_for_timeout(50)
    check('dragging the stick up = heading up the screen', d and abs(d['a'] + 1.57) < 0.1 and d['m'] > 0.5, json.dumps(d))
    check('letting go releases it', pg.evaluate("!D.input.dir"))
    # U-turn: moving east, nose west, stick west -> the drives burn, not just thrusters
    r = pg.evaluate("()=>{ " + STEP + """ const me=D.me; me.head=Math.PI; me.omega=0; me.vel={x:20,y:0}; D.input.dir={a:Math.PI, m:1};
        let burn=0; const t0=me.vel.x; for(let i=0;i<20;i++){ step(0.05); if(me.thrMain>0) burn++; } const v1=me.vel.x; step(5); D.input.dir=null;
        return {burn, slowed:+(t0-v1).toFixed(2), vx:+me.vel.x.toFixed(1)}; }""")
    check('U-turn: nose on the stick, the drives burn and haul you back', r['burn'] > 10 and r['vx'] < 0, json.dumps(r))
    # hold-to-fire: a held, moved circle fires every reload; let go and it stops; no lead
    r = pg.evaluate("()=>{ " + STEP + """ const me=D.me, tg=D.them; me.orders.helm='pilot'; me.vel={x:0,y:0}; tg.pos={x:me.pos.x+me.st.lockR+30,y:me.pos.y}; tg.vel={x:0,y:0};
        me.battery=1e4; me.actT=0; me.lock=0; me.locking=false; const g=me.parts.find(p=>WEAPON_ORDER.includes(p.t)).g, s=worldToScreen(tg.pos);
        D.aim={g, id:1, t0:performance.now()-1000, px:0, py:0, moved:50, x:s.x, y:s.y}; const n0=D.shots.length; step(8); const fired=D.shots.length-n0;
        D.aim=null; const n1=D.shots.length; step(4); return {fired, after:D.shots.filter((x,i)=>i>=n1&&x.side===me.side).length}; }""")
    check('holding a group fires there every reload', r['fired'] >= 3, json.dumps(r))
    check('let go and it stops (only a volley already in the air lands)', r['after'] <= 1)
    # Taylor: lock only locks. Locked, nothing fires until you tap a group; a tap fires it
    r = pg.evaluate("()=>{ " + STEP + """ const me=D.me, tg=D.them; me.battery=1e4; me.actT=0; tg.pos={x:me.pos.x+30,y:me.pos.y}; tg.vel={x:0,y:0}; me.head=0;
        const g=me.parts.find(p=>WEAPON_ORDER.includes(p.t)).g; me.locking=true; me.lock=1;
        let n0=D.shots.length; step(6); const idle=D.shots.filter((x,i)=>i>=n0&&x.side===me.side).length;
        n0=D.shots.length; tapGroup(g); step(2); const tapped=D.shots.filter((x,i)=>i>=n0&&x.side===me.side).length;
        return {idle, tapped}; }""")
    check('locked: nothing fires on its own', r['idle'] == 0, json.dumps(r))
    check('locked: tapping the group fires it', r['tapped'] >= 1)
    pg.screenshot(path=f'{SHOTS}/stick_phone.png')
    ctx.close()
    # PC: hold 1, move the mouse, release = pin
    pg = b.new_page(viewport={'width': 1280, 'height': 800}); pg.on('pageerror', lambda e: errs.append(str(e)))
    pg.route('**/fonts.googleapis.com/**', lambda r: r.abort()); pg.goto('file://' + os.path.join(ROOT, 'index.html')); pg.wait_for_timeout(300)
    pg.evaluate('setDesign(centred(classDesign(5)))'); pg.click('#launch'); pg.wait_for_timeout(300); pg.locator('#d-pick-list button').first.click(); pg.wait_for_timeout(300)
    pg.evaluate("setSpeed(0); D.me.orders.helm='pilot'; D.me.battery=1e4; D.me.actT=0; 0")
    g = pg.evaluate("D.me.parts.find(p=>WEAPON_ORDER.includes(p.t)).g")
    pg.evaluate("D.them.pos={x:D.me.pos.x+40,y:D.me.pos.y}; 0")
    n0 = pg.evaluate("D.shots.length")
    pg.mouse.move(700, 300); pg.keyboard.down('Digit%d' % g); pg.wait_for_timeout(50)
    pg.mouse.move(760, 340, steps=5); pg.evaluate("D.clock+=1; stepHeld(); stepVolley(); 0")
    held = pg.evaluate("D.shots.length + D.volley.length") - n0
    pg.keyboard.up('Digit%d' % g); pg.wait_for_timeout(50); pg.evaluate("D.clock+=1; stepVolley(); 0")
    check('PC: holding a number only aims', held == 0, str(held))
    check('PC: letting go of the number fires there', pg.evaluate("D.shots.length") > n0)
    pg.evaluate("D.clock+=5; D.me.actT=0; D.me.parts.forEach(p=>p.cd=0); 0"); n1 = pg.evaluate("D.shots.length")
    pg.keyboard.press('Digit%d' % g); pg.wait_for_timeout(50); pg.evaluate("D.clock+=1; stepVolley(); 0")
    check('PC: a quick tap with no lock fires at the mouse', pg.evaluate("D.shots.length") > n1)
    check('stick hidden on PC', pg.evaluate("dEl('d-stick').offsetParent===null"))
    check('no errors', not errs, str(errs[:3]))
    b.close()
print('PASS' if ok else 'FAIL')
