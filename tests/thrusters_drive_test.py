# Taylor 2026-12-01: thrusters drive, not only turn. A ship with rear thrusters (they push forward) gets faster than the same ship without.
import os, json
from playwright.sync_api import sync_playwright
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
ok = True
def check(name, cond, info=''):
    global ok; ok &= bool(cond); print(('OK  ' if cond else 'BAD ') + name, info)
JS = """(extra)=>{ setDesign(centred(PRESETS['cls'+CLASS_SHIPS.findIndex(c=>c.n==='Mule')].f()));   // Mule: free rear cells (the Dec 2 Sparrow has none)
  let added=0; const occ=occupancy(); const cells=Object.keys(state.blocks).map(k=>k.split(',').map(Number)).sort((a,b)=>a[0]-b[0]);
  for (const [x,y] of cells) { if (added>=extra) break; if (occ[y][x]!==-1) continue; if (isBlock(x-1,y)) continue; const m=mirrorOf('rcs',x,y,0); if (m.y===y||occ[m.y][m.x]!==-1||!isBlock(m.x,m.y)||isBlock(m.x-1,m.y)) continue; state.parts.push({t:'rcs',x,y,r:0},{t:'rcs',x:m.x,y:m.y,r:0}); occ[y][x]=99; occ[m.y][m.x]=99; added+=2; }
  startDuel('waspnest'); setSpeed(0); D.me.orders.helm='pilot';
  D.input.thrust=1; for(let i=0;i<40;i++){ steer(D.me,0.05); D.clock+=0.05; } D.input.thrust=0;
  return {added, v:Math.hypot(D.me.vel.x,D.me.vel.y), head:D.me.head, lit:D.me.parts.filter(p=>p.t==='rcs'&&p.fireDirs&&p.fireDirs[0]>0.05).length}; }"""
with sync_playwright() as p:
    b = p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox'])
    pg = b.new_page(viewport={'width': 1280, 'height': 800}); errs = []
    pg.on('pageerror', lambda e: errs.append(str(e))); pg.route('**/fonts.googleapis.com/**', lambda r: r.abort())
    pg.goto('file://' + os.path.join(ROOT, 'index.html')); pg.wait_for_timeout(400)
    a = pg.evaluate(JS, 0); c = pg.evaluate(JS, 2)
    check('test ship has the rear thrusters', c['added'] == 2, json.dumps(c))
    check('rear thrusters add forward speed on top of the drives', c['v'] > a['v'] * 1.2, '%.1f vs %.1f' % (c['v'], a['v']))
    check('the ship still flies straight', abs(c['head'] - a['head']) < 0.2, '%.2f vs %.2f' % (c['head'], a['head']))
    check('no page errors', not errs, str(errs[:3]))
    b.close()
print('PASS' if ok else 'FAIL')
