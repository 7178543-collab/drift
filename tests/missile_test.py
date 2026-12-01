# Homing missiles: real objects in flight that home, burn out, and can be outrun.
import os, json
from playwright.sync_api import sync_playwright
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
ok = True
def check(name, cond, info=''):
    global ok; ok &= bool(cond); print(('OK  ' if cond else 'BAD ') + name, info)
SETUP = """const setup=(tx,ty,vx,vy)=>{ setDesign(centred(FIXTURES.scout.f())); startDuel('needle'); setSpeed(0);
  const me=D.me, tg=D.them; tg.orders.helm='auto'; tg.shield=0; tg.pos={x:me.pos.x+tx,y:me.pos.y+ty}; tg.vel={x:vx,y:vy};
  const p={...me.parts.find(q=>WEAPON_ORDER.includes(q.t)), t:'missile'}; return {me,tg,p}; };
const fly=(tg,secs)=>{ const hp0=tg.st.hp+tg.shield, d0=tg.parts.reduce((a,q)=>a+q.hp,0); for(let i=0;i<secs*20;i++){ tg.pos.x+=tg.vel.x*0.05; tg.pos.y+=tg.vel.y*0.05; stepMissiles(0.05); }
  return {hit: tg.parts.reduce((a,q)=>a+q.hp,0) < d0 - 1e-6, left: D.msl.length}; };"""
with sync_playwright() as p:
    b = p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox'])
    pg = b.new_page(viewport={'width': 1280, 'height': 800}); errs = []
    pg.on('pageerror', lambda e: errs.append(str(e))); pg.route('**/fonts.googleapis.com/**', lambda r: r.abort())
    pg.goto('file://' + os.path.join(ROOT, 'index.html')); pg.wait_for_timeout(400)
    r = pg.evaluate("()=>{" + SETUP + """
      const out={};
      let s=setup(200,0,0,0); launchMissile(s.me,s.tg,s.p,null); out.inFlight=D.msl.length===1 && D.msl[0].tgt===s.tg; out.sitting=fly(s.tg,6);
      s=setup(200,0,0,40); launchMissile(s.me,s.tg,s.p,null); out.crossing=fly(s.tg,6);
      s=setup(150,0,160,0); launchMissile(s.me,s.tg,s.p,null); out.outrun=fly(s.tg,8);
      s=setup(250,0,0,0); launchMissile(s.me,s.tg,s.p,{x:s.tg.pos.x-40,y:s.tg.pos.y+30}); out.seeker=fly(s.tg,6);
      s=setup(250,0,0,0); launchMissile(s.me,s.tg,s.p,{x:s.me.pos.x-200,y:s.me.pos.y}); out.wild=fly(s.tg,8);
      D.over={kind:'draw'}; return out; }""")
    check('locked missile is a real object homing on the target', r['inFlight'])
    check('hits a sitting target', r['sitting']['hit'] and r['sitting']['left'] == 0, json.dumps(r['sitting']))
    check('homes onto a crossing target', r['crossing']['hit'], json.dumps(r['crossing']))
    check('a target running faster than it burns it out', not r['outrun']['hit'] and r['outrun']['left'] == 0, json.dumps(r['outrun']))
    check('hand-aimed near them: seeker picks them up', r['seeker']['hit'], json.dumps(r['seeker']))
    check('hand-aimed away: never finds them, burns out', not r['wild']['hit'] and r['wild']['left'] == 0, json.dumps(r['wild']))
    # a real duel runs with missiles flying and no errors
    pg.evaluate("()=>{ setDesign(centred(FIXTURES.warship.f())); startDuel('needle'); setSpeed(4); }")
    pg.wait_for_timeout(6000)
    check('duel runs clean', not errs, str(errs[:3]))
    b.close()
print('PASS' if ok else 'FAIL')
