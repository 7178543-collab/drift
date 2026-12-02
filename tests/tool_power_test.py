# Tools cost power while they work (Taylor Dec 2: yes, after ChatGPT's starter review found PARTS.work was never charged).
# Salvagers draw PARTS.salv.work each while cutting (or beaming the wreck); mining lasers PARTS.miner.work each while mining.
# Browned out, tools stop until the battery recovers. The Mole's Mining kit brings two solar panels to pay for the lasers.
import os, json
from playwright.sync_api import sync_playwright
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
ok = True
def check(name, cond, info=''):
    global ok; ok &= bool(cond); print(('OK  ' if cond else 'BAD ') + name, info)
JS = """(mode)=>{ const mole=CLASS_SHIPS.findIndex(c=>c.n==='Mole'); let d=classDesign(mole, mode==='stock'||mode==='idle'?0:1);
  if (mode==='nosolar') d={...d, parts:d.parts.filter(a=>a[0]!=='solar')};
  setDesign(centred(d)); startDuel('waspnest'); setSpeed(0);
  const me=D.me, w=D.them; me.orders.helm='pilot'; w.dead=true; w.vel={x:0,y:0}; me.vel={x:0,y:0}; me.throttle=0; me.rcsFire=0;
  if (mode==='stock') me.pos={x:w.pos.x-w.radius-4,y:w.pos.y}; else me.pos={x:w.pos.x+600,y:w.pos.y};
  if (mode!=='stock' && mode!=='idle') D.rocks=[{x:me.pos.x+me.radius+4,y:me.pos.y,r:3,left:1e4,rich:1,type:Object.keys(ORE)[0],pts:[1,1,1,1,1,1],rot:0}];
  const lg=log; let said=0; log=(m,c)=>{ if(/power for the tools/.test(m)) said++; return lg(m,c); };
  const o={gen:me.st.gen, store:me.st.store, bat:[], draw:[], ore:0, hold:0, low:1e9, stalled:0};
  for(let i=0;i<120;i++){ me.vel={x:0,y:0}; const ore0=D.salv?oreTons(D.salv.ore||{}):0; combatTick(); if(!D.salv) continue;
    o.bat.push(Math.round(me.battery)); o.draw.push(me.toolDraw||0); o.low=Math.min(o.low,me.battery);
    if (mode!=='stock' && mode!=='idle' && oreTons(D.salv.ore||{})===ore0 && D.salv.used < D.salv.cap-0.1) o.stalled++; }
  o.ore=D.salv?+oreTons(D.salv.ore||{}).toFixed(1):0; o.hold=D.salv?D.salv.hold.length:0; o.solar=me.parts.filter(p=>p.alive&&p.t==='solar').length;
  o.bat=o.bat.filter((_,i)=>i%10===0); o.maxDraw=Math.max(...o.draw); o.log=said; log=lg; D.over={kind:'draw'}; document.getElementById('duel').hidden=true; return o; }"""
with sync_playwright() as p:
    b = p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox'])
    pg = b.new_page(viewport={'width': 1280, 'height': 800}); errs = []
    pg.on('pageerror', lambda e: errs.append(str(e))); pg.route('**/fonts.googleapis.com/**', lambda r: r.abort())
    pg.goto('file://' + os.path.join(ROOT, 'index.html')); pg.evaluate("localStorage.clear()"); pg.reload(); pg.wait_for_timeout(400)
    r = {m: pg.evaluate(JS, m) for m in ['idle', 'stock', 'kit', 'nosolar']}
    for m, v in r.items(): print(m, json.dumps({k: v[k] for k in v if k != 'draw'}))
    w = pg.evaluate("[PARTS.salv.work, PARTS.miner.work]")
    check('idle by a wreck it is not cutting: tools draw nothing, battery stays full', r['idle']['maxDraw'] == 0 and r['idle']['low'] >= r['idle']['store'] - 1e-6, json.dumps(r['idle']['bat']))
    check('stock Mole cutting a wreck: two salvagers draw their listed power, battery dips, parts still come in',
          r['stock']['maxDraw'] == 2 * w[0] and r['stock']['low'] < r['stock']['store'] and r['stock']['hold'] > 0, json.dumps([r['stock']['maxDraw'], r['stock']['low'], r['stock']['hold']]))
    check('Mining kit adds 2 solar panels and more generation', r['kit']['solar'] == 2 and r['kit']['gen'] > r['stock']['gen'], str([r['stock']['gen'], r['kit']['gen']]))
    check('Mining kit: lasers draw their listed power and keep mining for 120 s', r['kit']['maxDraw'] == 2 * w[1] and r['kit']['ore'] > 20, json.dumps([r['kit']['maxDraw'], r['kit']['ore'], r['kit']['stalled'], r['kit']['bat']]))
    check('without the solar pair the lasers run the battery dry, stall, say so once, and still never go below 0',
          r['nosolar']['stalled'] > r['kit']['stalled'] and r['nosolar']['log'] == 1 and r['nosolar']['low'] >= 0 and r['nosolar']['ore'] < r['kit']['ore'], json.dumps([r['nosolar']['stalled'], r['nosolar']['log'], r['nosolar']['low'], r['nosolar']['ore']]))
    check('no page errors', not errs, str(errs[:3]))
    b.close()
print('PASS' if ok else 'FAIL')
