# Salvage loop: win, park by the wreck, parts go into the hold, fly home to bank them. Leaving or dying loses the hold.
import os, json
from playwright.sync_api import sync_playwright
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
ok = True
def check(name, cond, info=''):
    global ok; ok &= bool(cond); print(('OK  ' if cond else 'BAD ') + name, info)
SETUP = """const win=(k)=>{ localStorage.removeItem('drift.salvage'); setDesign(centred(PRESETS[k].f())); startDuel('waspnest'); setSpeed(0);
  const me=D.me, w=D.them; me.orders.helm='pilot'; w.dead=true; w.vel={x:0,y:0}; me.vel={x:0,y:0}; me.pos={x:w.pos.x-w.radius-4,y:w.pos.y}; return {me,w}; };"""
with sync_playwright() as p:
    b = p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox'])
    pg = b.new_page(viewport={'width': 1280, 'height': 800}); errs = []
    pg.on('pageerror', lambda e: errs.append(str(e))); pg.route('**/fonts.googleapis.com/**', lambda r: r.abort())
    pg.goto('file://' + os.path.join(ROOT, 'index.html')); pg.wait_for_timeout(400)
    r = pg.evaluate("()=>{" + SETUP + """
      const out={}; let s=win('hauler'); combatTick();
      out.phase=!!D.salv && !D.over; out.cap=D.salv.cap; out.leaveShown=!document.getElementById('d-leave').hidden;
      const alive0=s.w.parts.filter(p=>p.alive).length;
      for(let i=0;i<40;i++) combatTick();
      out.hold=D.salv.hold.length; out.used=D.salv.used; out.taken=alive0-s.w.parts.filter(p=>p.alive).length; out.firstIsWeapon=!!WEAPON[D.salv.hold[0]];
      s.me.pos={x:s.w.pos.x+400,y:s.w.pos.y}; const h0=D.salv.hold.length; for(let i=0;i<5;i++) combatTick(); out.farPaused=D.salv.hold.length===h0;
      s.me.pos={...D.home}; combatTick(); out.over=D.over&&D.over.kind; out.store=salvStore(); out.banked=Object.values(out.store).reduce((a,b)=>a+b,0);
      s=win('hauler'); combatTick(); for(let i=0;i<20;i++) combatTick(); const had=D.salv.hold.length; localStorage.removeItem('drift.salvage'); leaveSalvage(); out.leftHad=had; out.leftStore=Object.keys(salvStore()).length;
      s=win('hauler'); combatTick(); for(let i=0;i<20;i++) combatTick(); s.me.vel={x:30,y:0}; const h1=D.salv.hold.length; for(let i=0;i<5;i++){ s.me.pos={x:s.w.pos.x-s.w.radius-4,y:s.w.pos.y}; combatTick(); } out.fastPaused=D.salv.hold.length===h1; D.over={kind:'draw'};
      s=win('needle'); combatTick(); out.noHoldCap=D.salv.cap; for(let i=0;i<10;i++) combatTick(); out.noHoldTaken=D.salv.hold.length; D.over={kind:'draw'};
      return out; }""")
    check('a win starts salvage instead of ending the fight', r['phase'] and r['leaveShown'], json.dumps({k: r[k] for k in ('phase','cap','leaveShown')}))
    check('parked alongside: parts go into the hold, weapons first', r['hold'] > 0 and r['taken'] == r['hold'] and r['firstIsWeapon'] and r['used'] <= r['cap'], json.dumps({k: r[k] for k in ('hold','used','taken','firstIsWeapon')}))
    check('too far: salvage pauses', r['farPaused'])
    check('too fast: salvage pauses', r['fastPaused'])
    check('home banks the hold and ends with a win', r['over'] == 'won' and r['banked'] == r['hold'], json.dumps(r['store']))
    check('leave loses the unbanked hold', r['leftHad'] > 0 and r['leftStore'] == 0)
    check('no cargo hold: nothing carried', r['noHoldCap'] == 0 and r['noHoldTaken'] == 0)
    pg.evaluate("localStorage.setItem('drift.salvage', JSON.stringify({lgun:2})); document.getElementById('d-back').click(); setDesign(centred(PRESETS.scout.f()));")
    pg.wait_for_timeout(200)
    check('shipyard shows the salvage store', 'Light gun ×2' in pg.inner_text('#stats') or 'gun ×2' in pg.inner_text('#stats'), pg.inner_text('#stats')[-120:])
    check('no page errors', not errs, str(errs[:3]))
    b.close()
print('PASS' if ok else 'FAIL')
