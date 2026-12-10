# Taylor Dec 3: "Tractor is weird. It felt like it was pushing my ship. And once my cargo was full how do I turn it off".
# The beam never pushed the ship: turning on the spot built up drift (fixed with turn-hold), and the wreck whipped round
# to the nose (now swings at TUNING.salvage.beamSwing). A full hold lets the wreck go, and the Tractor button toggles the beam.
import os, json
from playwright.sync_api import sync_playwright
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
ok = True
def check(name, cond, info=''):
    global ok; ok &= bool(cond); print(('OK  ' if cond else 'BAD ') + name, info)
STEP = "const step=s=>{ for(let t=0;t<s;t+=0.05){ D.ships.forEach(q=>steer(q,0.05)); separate(); stepProj(0.05); stepMissiles(0.05); D.clock+=0.05; stepVolley(); D.acc+=0.05; while(D.acc>=TICK&&!D.over){D.acc-=TICK;combatTick();} } };"
IDLE = "D.input.turn=0; D.input.thrust=0; D.input.strafe=0; D.input.dir=null; D.input.boost=false;"
SPIN = "([k,hold])=>{ " + STEP + " TUNING.flight.turnHold=hold; setDesign(centred(classDesign(k))); startDuel('tug'); setSpeed(0); const me=D.me; D.them.pos={x:me.pos.x+9000,y:me.pos.y}; me.orders.helm='pilot'; me.vel={x:0,y:0}; me.omega=0; me.head=0; " + IDLE + """
  step(2); D.input.turn=1; step(3); D.input.turn=0; step(2); const v=Math.hypot(me.vel.x,me.vel.y); D.over={kind:'draw'}; return +v.toFixed(2); }"""
SALVSET = STEP + """ setDesign(centred(classDesign(5))); startDuel('tug'); setSpeed(0); const me=D.me, w=D.them;
  destroyPart(w, w.parts.findIndex(q=>HELM.isHelm(q.t)), me, null, []); step(0.2); me.orders.helm='pilot'; me.vel={x:0,y:0}; me.omega=0; me.head=0; """ + IDLE + """
  w.pos={x:me.pos.x+me.radius+w.radius+40, y:me.pos.y}; w.vel={x:0,y:0}; """
with sync_playwright() as p:
    b = p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox'])
    pg = b.new_page(viewport={'width': 1280, 'height': 800}); errs = []
    pg.on('pageerror', lambda e: errs.append(str(e))); pg.route('**/fonts.googleapis.com/**', lambda r: r.abort())
    pg.goto('file://' + os.path.join(ROOT, 'index.html')); pg.evaluate("localStorage.clear()"); pg.reload(); pg.wait_for_timeout(400)

    # Auto-brake is on by default since Dec 10. With it on, turning on the spot must not leave a drift either.
    v = {k: pg.evaluate(SPIN, [k, 1]) for k in (0, 5)}
    check('auto-brake on (the default): spinning on the spot leaves almost no drift', pg.evaluate('autoBrake') == 1 and max(v.values()) < 1, json.dumps(v))
    pg.evaluate("autoBrake = 0")   # the checks below are about coasting, so no braking

    # 1. Turning on the spot leaves the ship where it was (it used to slide off at ~5 m/s).
    v = {f'{k}/{h}': pg.evaluate(SPIN, [k, h]) for k in (0, 5) for h in (1, 0)}
    check('spinning on the spot leaves almost no drift (turn-hold on)', v['0/1'] < 1 and v['5/1'] < 1, json.dumps(v))
    check('...and the test can see the old drift with turn-hold off', v['0/0'] > 2 or v['5/0'] > 2)

    # 2. Coasting with no input keeps your speed: turn-hold holds velocity, it doesn't brake. Turning while coasting
    #    loses the sideways part to grip exactly as it did before turn-hold existed.
    COAST = "(hold)=>{ " + STEP + " TUNING.flight.turnHold=hold; setDesign(centred(classDesign(5))); startDuel('tug'); setSpeed(0); const me=D.me; D.them.pos={x:me.pos.x+9000,y:me.pos.y}; me.orders.helm='pilot'; me.omega=0; me.head=0; " + IDLE + """
        me.vel={x:20,y:0}; step(3); const a=me.vel.x; D.input.turn=1; step(1.5); D.input.turn=0; step(1.5); const b=Math.hypot(me.vel.x,me.vel.y); D.over={kind:'draw'}; return [+a.toFixed(2), +b.toFixed(2)]; }"""
    r, r0 = pg.evaluate(COAST, 1), pg.evaluate(COAST, 0)
    check('coasting straight keeps its speed (turn-hold holds, it does not brake)', abs(r[0] - 20) < 0.5, json.dumps([r, r0]))
    check('turning while coasting keeps about the same speed as before turn-hold', abs(r[1] - r0[1]) < 2)
    # 3. Turning with a wreck in the beam: it swings round at beamSwing, not with the ship.
    r = pg.evaluate("()=>{ " + SALVSET + """ step(8); const held=w.beam; const bear=()=>Math.atan2(w.pos.y-me.pos.y,w.pos.x-me.pos.x);
        const b0=bear(); D.input.turn=1; step(1); D.input.turn=0; const b1=bear(); const turned=Math.abs(angNorm(me.head)); const swung=Math.abs(angNorm(b1-b0));
        let nose=9; for(let i=0;i<24&&w.beam;i++){ step(0.5); nose=Math.min(nose, Math.abs(angNorm(bear()-me.head))); } return {held, turned:+turned.toFixed(2), swung:+swung.toFixed(2), nose:+nose.toFixed(2), still:w.beam}; }""")
    check('a held wreck swings slowly when you turn (not whipped round)', r['held'] and r['turned'] > 0.5 and r['swung'] < 0.25 * 1 + 0.1, json.dumps(r))
    check('...and still comes round to your nose', r['nose'] < 0.3)

    # 4. Full hold: the beam lets go, says so, and the button can't switch it back on. With room, the button toggles it.
    r = pg.evaluate("()=>{ " + SALVSET + """ step(6); const held=w.beam; D.salv.used=D.salv.cap; step(0.5);
        const btn=document.getElementById('d-beam'); const full={beam:w.beam, txt:btn.textContent, shown:!btn.hidden, said:D.log.some(l=>/Hold full/.test(l.text))};
        btn.click(); const after=btn.textContent;
        D.salv.used=0; step(0.3); const on=[btn.textContent, w.beam];
        btn.click(); step(0.3); const off=[btn.textContent, w.beam, btn.getAttribute('aria-pressed'), D.log.some(l=>/Tractor off/.test(l.text))];
        btn.click(); step(0.3); const back=[btn.textContent, w.beam];
        return {held, full, after, on, off, back}; }""")
    check('hold full: the beam lets the wreck go and says why', r['held'] and not r['full']['beam'] and r['full']['said'], json.dumps(r))
    check('the Tractor button shows "hold full" and a tap leaves it off', r['full']['shown'] and r['full']['txt'] == 'Tractor: hold full' and r['after'] == 'Tractor: hold full')
    check('with room the beam grabs again; the button turns it off and on', r['on'] == ['Tractor: on', True] and r['off'][:3] == ['Tractor: off', False, 'false'] and r['off'][3] and r['back'] == ['Tractor: on', True])

    # 5. Ships without a salvager never see the button.
    r = pg.evaluate("()=>{ setDesign(centred(classDesign(0))); state.parts=state.parts.filter(q=>q.t!=='salv'); startDuel('tug'); setSpeed(0); renderHold(); const h=document.getElementById('d-beam').hidden; D.over={kind:'draw'}; return h; }")
    check('no salvager, no Tractor button', r)
    check('no page errors', not errs, str(errs[:3]))
    b.close()
print('PASS' if ok else 'FAIL')
