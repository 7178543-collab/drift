# Choose what to cut: tap a part on the wreck and it is cut next; tap again to unpick; too big for the hold is refused.
import os, json
from playwright.sync_api import sync_playwright
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
ok = True
def check(name, cond, info=''):
    global ok; ok &= bool(cond); print(('OK  ' if cond else 'BAD ') + name, info)
with sync_playwright() as p:
    b = p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox'])
    pg = b.new_page(viewport={'width': 844, 'height': 390}, device_scale_factor=2); errs = []
    pg.on('pageerror', lambda e: errs.append(str(e))); pg.route('**/fonts.googleapis.com/**', lambda r: r.abort())
    pg.goto('file://' + os.path.join(ROOT, 'index.html')); pg.wait_for_timeout(400)
    r = pg.evaluate("""()=>{ localStorage.removeItem('drift.salvage'); setDesign(centred(FIXTURES.hauler.f())); startDuel('waspnest'); setSpeed(0);
      const me=D.me, w=D.them; me.orders.helm='pilot'; w.dead=true; w.vel={x:0,y:0}; me.vel={x:0,y:0}; me.pos={x:w.pos.x-w.radius-4,y:w.pos.y}; combatTick();
      D.cam.x=w.pos.x; D.cam.y=w.pos.y; D.cam.ppt=8; const out={};
      const at = p => { const d=PD(p), m=localToWorld(w,p.x+d.w/2,p.y+d.h/2); return worldToScreen(m); };
      const tgt = w.parts.find(p=>p.alive && !WEAPON[p.t] && PD(p).w*PD(p).h===1 && p.t!=='armour') || w.parts.find(p=>p.alive && !WEAPON[p.t]);
      out.tgt=tgt.t; let s=at(tgt); handleTap(s.x,s.y); out.picked=D.salv.pick===tgt; out.lockAfterTap=!!D.me.locking;
      for(let i=0;i<30 && tgt.alive;i++) combatTick();
      out.cutFirst=D.salv.hold[0]===tgt.t && !tgt.alive;
      const t2 = w.parts.find(p=>p.alive); s=at(t2); handleTap(s.x,s.y); out.p2=D.salv.pick===t2; handleTap(s.x,s.y); out.unpicked=D.salv.pick===null;
      D.salv.used=D.salv.cap; const t3=w.parts.find(p=>p.alive); s=at(t3); handleTap(s.x,s.y); out.fullRefused=D.salv.pick!==t3; out.log=[...document.querySelectorAll('#d-log li')].map(l=>l.textContent).slice(-2);
      D.over={kind:'draw'}; return out; }""")
    print(json.dumps(r))
    check('tapping a wreck part picks it (no lock toggled)', r['picked'] and not r['lockAfterTap'], r['tgt'])
    check('the picked part is cut next, before weapons', r['cutFirst'])
    check('tap again unpicks', r['p2'] and r['unpicked'])
    check('a part too big for the free hold is refused', r['fullRefused'] and any('won’t fit' in l for l in r['log']), json.dumps(r['log']))
    check('no page errors', not errs, str(errs[:3]))
    b.close()
print('PASS' if ok else 'FAIL')
