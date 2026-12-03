# Taylor Dec 3: a dev panel to slide tuning numbers (thruster power etc.) and see them live, instead of asking Claude each time.
import os, json
from playwright.sync_api import sync_playwright
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
ok = True
def check(name, cond, info=''):
    global ok; ok &= bool(cond); print(('OK  ' if cond else 'BAD ') + name, info)
url = 'file://' + os.path.join(ROOT, 'index.html')
with sync_playwright() as p:
    b = p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox'])
    pg = b.new_page(viewport={'width': 1280, 'height': 800}); errs = []
    pg.on('pageerror', lambda e: errs.append(str(e))); pg.route('**/fonts.googleapis.com/**', lambda r: r.abort())
    pg.goto(url); pg.evaluate("localStorage.clear()"); pg.reload(); pg.wait_for_timeout(300)
    check('hidden unless turned on', not pg.is_visible('#dt-tab'))
    pg.goto(url + '?dev=1'); pg.wait_for_timeout(300)
    check('?dev=1 shows the TUNE tab', pg.is_visible('#dt-tab'))
    pg.goto(url); pg.wait_for_timeout(300)
    check('stays on after ?dev=1 (remembered)', pg.is_visible('#dt-tab'))
    # a live fight: thruster power slider changes side thrust on the next tick
    r0 = pg.evaluate("""()=>{ setDesign(centred(classDesign(0))); startDuel('raider'); setSpeed(0); combatTick();
      return { side: D.me.st.fm.caps.port, mul: TUNING.flight.rcsForceMul }; }""")
    pg.click('#dt-tab'); pg.wait_for_timeout(100)
    check('tab opens the panel', pg.is_visible('#dt-panel'))
    sl = '.dt-row[data-p="flight.rcsForceMul"] input[type=range]'
    pg.eval_on_selector(sl, "e=>{ e.value=4; e.dispatchEvent(new Event('input',{bubbles:true})); }")
    r1 = pg.evaluate("()=>{ combatTick(); return { side: D.me.st.fm.caps.port, mul: TUNING.flight.rcsForceMul, saved: localStorage.getItem('drift.devtune.v1'), mod: document.querySelector('.dt-row[data-p=\"flight.rcsForceMul\"]').classList.contains('mod') }; }")
    print(json.dumps([r0, r1]))
    check('thruster slider writes TUNING and the ship pushes harder at once', r1['mul'] == 4 and r1['side'] > r0['side'] * 1.8, f"{r0['side']:.2f} -> {r1['side']:.2f}")
    check('the change is saved and marked', '"flight.rcsForceMul":4' in (r1['saved'] or '') and r1['mod'])
    # typing in the number box: exact values, and keys don't fly the ship
    nb = '#dt-panel .dt-row[data-p="flight.driveForceMul"] input[type=number]'
    pg.fill(nb, '1.5'); pg.wait_for_timeout(50)
    kp = pg.evaluate("()=>{ let hit=false; const h=()=>{hit=true}; document.addEventListener('keydown',h); document.querySelector('#dt-panel input[type=number]').dispatchEvent(new KeyboardEvent('keydown',{key:'w',bubbles:true})); document.removeEventListener('keydown',h); return hit; }")
    check('number box sets an exact value', pg.evaluate("TUNING.flight.driveForceMul") == 1.5)
    check('keys typed in the panel do not reach the game', not kp)
    # drive power really changes acceleration
    acc = pg.evaluate("""()=>{ const run=m=>{ TUNING.flight.driveForceMul=m; const me=D.me; me.pos={x:0,y:0}; me.vel={x:0,y:0}; me.head=0; me.omega=0; D.them.pos={x:1e5,y:1e5};
        me.orders.helm='pilot'; D.input.thrust=1; D.input.turn=0; D.input.strafe=0; D.input.dir=null; for(let i=0;i<10;i++) steer(me,0.05); D.input.thrust=0; return Math.hypot(me.vel.x,me.vel.y); };
      const a=run(1), c=run(2); DEVTUNE.apply('flight.driveForceMul',1.5); return [a,c]; }""")
    check('main drive power doubles the push', acc[1] > acc[0] * 1.6, json.dumps(acc))
    # clamped to the slider range
    pg.evaluate("DEVTUNE.apply('flight.rcsForceMul', 99)"); check('values are clamped to the slider range', pg.evaluate("TUNING.flight.rcsForceMul") == 5)
    pg.evaluate("DEVTUNE.apply('flight.rcsForceMul', 4)")
    txt = pg.evaluate("DEVTUNE.copyText()")
    check('Copy values lists changed numbers with their old defaults', 'TUNING.flight.rcsForceMul = 4' in txt and 'was 2' in txt and 'driveForceMul = 1.5' in txt, txt)
    # reload: overrides come back before the fight reads them
    pg.evaluate("D.over={kind:'draw'}; document.getElementById('duel').hidden=true"); pg.reload(); pg.wait_for_timeout(300)
    check('saved values come back after a reload', pg.evaluate("TUNING.flight.rcsForceMul") == 4 and pg.evaluate("TUNING.flight.driveForceMul") == 1.5)
    pg.click('#dt-tab'); pg.click('#dt-resetall'); pg.wait_for_timeout(50)
    check('Reset all returns to the code defaults and clears storage', pg.evaluate("TUNING.flight.rcsForceMul") == 2 and pg.evaluate("TUNING.flight.driveForceMul") == 1 and pg.evaluate("localStorage.getItem('drift.devtune.v1')") is None)
    # a bad stored value is ignored
    pg.evaluate("localStorage.setItem('drift.devtune.v1', JSON.stringify({'flight.rcsForceMul':'x','nope.path':3,'sensors.lockRange.cockpit':150}))"); pg.reload(); pg.wait_for_timeout(300)
    check('bad stored entries are ignored, good ones applied', pg.evaluate("TUNING.flight.rcsForceMul") == 2 and pg.evaluate("TUNING.sensors.lockRange.cockpit") == 150 and pg.evaluate("LOCK_RANGE.cockpit") == 150)
    pg.evaluate("DEVTUNE.resetAll()")
    # phone landscape: panel fits and scrolls, no sideways page scroll
    ph = b.new_page(viewport={'width': 844, 'height': 390}, has_touch=True, is_mobile=True)
    ph.on('pageerror', lambda e: errs.append(str(e))); ph.route('**/fonts.googleapis.com/**', lambda r: r.abort())
    ph.goto(url + '?dev=1'); ph.wait_for_timeout(300); ph.tap('#dt-tab'); ph.wait_for_timeout(100)
    box = ph.eval_on_selector('#dt-panel', "e=>{const r=e.getBoundingClientRect(); return [r.width,r.height]}")
    foot = ph.is_visible('#dt-copy')
    check('phone landscape: panel fits, footer buttons visible', box[0] <= 360 and box[1] <= 390 and foot, json.dumps(box))
    check('no sideways page scroll', ph.evaluate("document.documentElement.scrollWidth <= innerWidth + 1"))
    ph.goto(url + '?dev=0'); ph.wait_for_timeout(200); check('?dev=0 hides it again', not ph.is_visible('#dt-tab'))
    ph.goto(url + '?menu=1'); ph.wait_for_timeout(300)
    for _ in range(5): ph.tap('.lc-box h1')
    ph.wait_for_timeout(100); on = ph.evaluate("localStorage.getItem('drift.dev')")
    ph.click('#lc-solo'); ph.wait_for_timeout(200)
    check('5 taps on the start-screen title turn it on (for links without ?dev=1)', on == '1' and ph.is_visible('#dt-tab'))
    ph.goto(url + '?menu=1'); ph.wait_for_timeout(300)
    for _ in range(5): ph.tap('.lc-box h1')
    ph.wait_for_timeout(100); check('5 more taps turn it off', ph.evaluate("localStorage.getItem('drift.dev')") == '0' and not ph.is_visible('#dt-tab'))
    check('no page errors', not errs, str(errs[:3]))
    b.close()
print('PASS' if ok else 'FAIL')
