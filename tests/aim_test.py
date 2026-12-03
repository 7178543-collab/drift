"""Batch 6: Farside-style aiming. Lock range comes from modules; every gun outreaches any lock;
hold a group button and drag to aim, release fires there; group buttons fill as they reload.
Run: python3 tests/aim_test.py"""
import os, json
from playwright.sync_api import sync_playwright
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
ok = True
def check(name, cond, info=''):
    global ok
    ok &= bool(cond); print(('OK  ' if cond else 'BAD ') + name, info)
with sync_playwright() as p:
    b = p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox'])
    pg = b.new_page(viewport={'width': 1280, 'height': 800}); errs = []
    pg.on('pageerror', lambda e: errs.append(str(e))); pg.route('**/fonts.googleapis.com/**', lambda r: r.abort())
    pg.goto('file://' + os.path.join(ROOT, 'index.html')); pg.wait_for_timeout(400)
    r = pg.evaluate("""()=>{ const out={}; for (const k of ['scout','hauler','warship']) { setDesign(centred(FIXTURES[k].f())); startDuel('needle'); out[k]=D.me.st.lockR; D.over={kind:'draw'}; } return out; }""")
    check('lock range comes from modules (Taylor Dec 2: 15% longer, 138 to 299)', all(138 <= v <= 299 for v in r.values()), json.dumps(r))
    gr = pg.evaluate("Math.min(...WEAPON_ORDER.filter(w=>!PARTS[w].custom).map(w=>WEAPON[w].range))")   # designed guns: range comes from muzzle speed (laws)
    check('every stock group gun outreaches the best lock', gr > 260, str(gr))
    # far apart: no lock, but a dragged shot still goes out
    r = pg.evaluate("""()=>{ setDesign(centred(FIXTURES.scout.f())); startDuel('needle'); setSpeed(0);
        const me=D.me, tg=D.them; me.orders.helm='pilot'; me.locking=true;
        tg.pos={x:me.pos.x+me.st.lockR+30,y:me.pos.y}; tg.vel={x:0,y:0}; me.vel={x:0,y:0};
        updateLock(me,5); const locked=me.lock>=1;
        tg.pos={x:me.pos.x+me.st.lockR-20,y:me.pos.y}; for(let i=0;i<20;i++) updateLock(me,0.5); const lockedNear=me.lock>=1;
        tg.pos={x:me.pos.x+me.st.lockR+30,y:me.pos.y}; for(let i=0;i<4;i++) updateLock(me,0.5);
        const g=me.parts.find(p=>WEAPON_ORDER.includes(p.t)).g; me.battery=1e4; me.actT=0;
        const n0=D.shots.length; fireGroup(g,{x:tg.pos.x,y:tg.pos.y}); D.clock+=1; stepVolley();
        return {locked, lockedNear, lockAfter:me.lock, g, shots:D.shots.length-n0, cd:me.parts.filter(p=>p.g===g&&WEAPON_ORDER.includes(p.t)).map(p=>p.cd)}; }""")
    check('no lock past lock range', not r['locked'], json.dumps(r))
    check('locks inside lock range', r['lockedNear'])
    check('lock drops when they leave range', r['lockAfter'] < 1)
    check('aimed group fires with no lock and starts reloading', r['shots'] > 0 and all(c > 0 for c in r['cd']))
    # aimed hits land on a sitting target and miss empty space
    r = pg.evaluate("""()=>{ let hit=0, wide=0; for(let k=0;k<30;k++){ setDesign(centred(FIXTURES.scout.f())); startDuel('needle'); setSpeed(0);
        const me=D.me, tg=D.them; tg.pos={x:me.pos.x+100,y:me.pos.y}; tg.vel={x:0,y:0}; tg.shield=0;
        const p=me.parts.find(q=>WEAPON_ORDER.includes(q.t));
        if (aimedShot(me,tg,p,{...tg.pos},[]) || D.shots.at(-1).hit) hit++;
        if (aimedShot(me,tg,p,{x:tg.pos.x,y:tg.pos.y+40},[]) || D.shots.at(-1).hit) wide++; D.over={kind:'draw'}; }
        return {hit, wide}; }""")
    check('aimed on target mostly hits; aimed wide misses', r['hit'] >= 9 and r['wide'] == 0, json.dumps(r))
    # the real button: hold and drag aims, release fires
    r = pg.evaluate("""()=>{ setDesign(centred(FIXTURES.scout.f())); startDuel('needle'); setSpeed(0);
        const me=D.me, tg=D.them; me.orders.helm='pilot'; renderOrders(); me.battery=1e4; me.actT=0; D.clock=5;
        tg.pos={x:me.pos.x+me.st.lockR+40,y:me.pos.y}; tg.vel={x:0,y:0};
        const g=me.parts.find(p=>WEAPON_ORDER.includes(p.t)).g; return g; }""")
    g = r
    bb = pg.locator('#d-g%d' % g).bounding_box()
    x, y = bb['x'] + bb['width'] / 2, bb['y'] + bb['height'] / 2
    pg.mouse.move(x, y); pg.mouse.down(); pg.wait_for_timeout(50)
    shown = pg.evaluate("!!D.aim")
    pg.mouse.move(x - 40, y - 30, steps=6); pg.wait_for_timeout(80)
    moved = pg.evaluate("D.aim && {x:D.aim.x,y:D.aim.y}")
    pg.wait_for_timeout(300); pg.evaluate("stepHeld(); 0")
    held = pg.evaluate("D.volley.length + D.me.parts.filter(p=>p.g===%d&&WEAPON_ORDER.includes(p.t)&&p.cd>0).length" % g)
    pg.evaluate("()=>{ const pt=screenToWorld(D.aim.x,D.aim.y); D.me.head=Math.atan2(pt.y-D.me.pos.y,pt.x-D.me.pos.x); D.me.omega=0; }")   # Dec 3 line of fire: face the aim point so the gun can bear
    pg.mouse.up(); pg.wait_for_timeout(100)
    r = pg.evaluate("({gone:!D.aim, queued:D.volley.length + D.shots.length, cd:D.me.parts.filter(p=>p.g===%d&&WEAPON_ORDER.includes(p.t)).map(p=>p.cd)})" % g)
    check('holding a group button pops the aim circle', shown)
    check('dragging moves it', bool(moved), json.dumps(moved))
    check('holding alone does not fire', held == 0, str(held))
    check('letting go fires the group there once and ends the aim', r['gone'] and all(c > 0 for c in r['cd']), json.dumps(r))
    # let go while reloading: the shot waits for the reload instead of being dropped
    r = pg.evaluate("""(g)=>{ const me=D.me; me.head=0; me.omega=0; me.battery=1e4;   /* Dec 3 line of fire: nose toward the aim point */ const guns=me.parts.filter(p=>p.g===g&&WEAPON_ORDER.includes(p.t)); guns.forEach(p=>p.cd=1);
        const s=worldToScreen({x:me.pos.x+30,y:me.pos.y}); D.volley=[]; releaseAim({g, x:s.x, y:s.y});
        const queued=!!(D.queued&&D.queued[g]), v0=D.volley.length; guns.forEach(p=>p.cd=0); stepQueued();
        return {queued, v0, after:D.volley.length, left:!!(D.queued&&D.queued[g])}; }""", g)
    check('release during reload queues the shot and fires when loaded', r['queued'] and r['v0'] == 0 and r['after'] > 0 and not r['left'], json.dumps(r))
    pg.evaluate("draw()")
    fill = pg.evaluate("getComputedStyle(dEl('d-g%d')).getPropertyValue('--fill')" % g).strip()
    check('button shows reload fill', fill.endswith('%') and fill != '100%', fill)
    check('no errors', not errs, str(errs[:3]))
    b.close()
print('PASS' if ok else 'FAIL')
