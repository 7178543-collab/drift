"""Batch 1 flight: four helm buttons, gentle acceleration, no speed cap or drag,
auto-brake slider, brake-then-reverse, speedometer. PC (keys) and phone (buttons).
Run: python3 tests/helm_test.py"""
import os, json
from playwright.sync_api import sync_playwright
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SHOTS = os.path.join(ROOT, 'tests', 'shots'); os.makedirs(SHOTS, exist_ok=True)
PHYS = """() => {
  const me=D.me, sp=()=>Math.hypot(me.vel.x,me.vel.y)*M_PER_TILE, step=s=>{for(let i=0;i<Math.round(s*20);i++) steer(me,0.05);};
  const fwd=()=>(me.vel.x*Math.cos(me.head)+me.vel.y*Math.sin(me.head))*M_PER_TILE;
  autoBrake=0; const M=Math.max(1,me.st.mass), cruise=Math.min(14,me.st.thrust/M*9)*SPD*M_PER_TILE, r={cruise};
  D.input.thrust=1; let t=0; while(sp()<cruise && t<60){step(0.1);t+=0.1;} r.t_cruise=+t.toFixed(1);
  step(5); r.past_cruise=sp()>cruise*1.2;
  D.input.thrust=0; step(1); const v0=sp(); step(5); r.coasts=Math.abs(sp()-v0)<0.01;   // a second to trim out spin and drift, then hands off
  autoBrake=0.5; step(3); r.autobrakes=sp()<v0-1; autoBrake=0;
  me.vel.x=me.vel.y=0; D.input.thrust=1; step(2); D.input.thrust=-1; step(60); r.reverses=fwd()<-5;
  D.input.thrust=0; return r; }"""
ok = True
with sync_playwright() as p:
    b = p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox'])
    for name, vp, touch in [('pc', {'width': 1280, 'height': 800}, False), ('phone', {'width': 844, 'height': 390}, True)]:
        ctx = b.new_context(viewport=vp, has_touch=touch, is_mobile=touch); pg = ctx.new_page(); errs = []
        pg.on('pageerror', lambda e: errs.append(str(e))); pg.route('**/fonts.googleapis.com/**', lambda r: r.abort())
        pg.goto('file://' + os.path.join(ROOT, 'index.html')); pg.wait_for_timeout(400)
        pg.click('#launch'); pg.wait_for_timeout(300); pg.locator('#d-pick-list button').first.click(); pg.wait_for_timeout(300)
        r = {}
        r['buttons'] = all(pg.locator('#' + i).is_visible() for i in ['d-left', 'd-right', 'd-fwd', 'd-rev']) == touch
        r['gauge'] = pg.locator('#d-gauge').is_visible() and pg.locator('#d-ab').is_visible()
        h0 = pg.evaluate('D.me.head')
        if touch:
            bb = pg.locator('#d-right').bounding_box(); pg.mouse.move(bb['x'] + 20, bb['y'] + 20); pg.mouse.down(); pg.wait_for_timeout(600); pg.mouse.up()
            bb = pg.locator('#d-fwd').bounding_box(); pg.mouse.move(bb['x'] + 20, bb['y'] + 20); pg.mouse.down(); pg.wait_for_timeout(1500); pg.mouse.up()
        else:
            pg.keyboard.down('KeyD'); pg.wait_for_timeout(600); pg.keyboard.up('KeyD')
            pg.keyboard.down('KeyW'); pg.wait_for_timeout(1500); pg.keyboard.up('KeyW')
        pg.wait_for_timeout(200)
        r['turned'] = pg.evaluate('D.me.head') - h0 > 0.2
        r['released'] = pg.evaluate('D.input.turn === 0 && D.input.thrust === 0')
        r['spd_shown'] = int(pg.text_content('#d-spd')) > 5
        pg.locator('#d-ab').fill('40'); r['slider'] = pg.evaluate('autoBrake') == 0.4 and pg.text_content('#d-abv') == '40%'
        pg.screenshot(path=f'{SHOTS}/helm_{name}.png')
        pg.reload(); pg.wait_for_timeout(300); r['slider_kept'] = pg.evaluate('autoBrake') == 0.4
        pg.evaluate("localStorage.removeItem('drift.autobrake')")
        pg.click('#launch'); pg.wait_for_timeout(300); pg.locator('#d-pick-list button').first.click(); pg.wait_for_timeout(300)
        pg.evaluate('setSpeed(0)'); phys = pg.evaluate(PHYS); r.update(phys)
        r['errors'] = errs
        good = all(v for k, v in r.items() if k not in ('errors', 'cruise', 't_cruise')) and 5 <= phys['t_cruise'] <= 15 and not errs
        ok &= good; print(name, 'OK' if good else 'BAD', json.dumps(r))
        ctx.close()
    b.close()
print('PASS' if ok else 'FAIL')
