# Gunner XP payout: fight a Raider on autopilot, XP is paid, saved, level shows; the tug (no guns) pays nothing.
import os, json
from playwright.sync_api import sync_playwright
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
ok = True
def check(name, cond, info=''):
    global ok; ok &= bool(cond); print(('OK  ' if cond else 'BAD ') + name, info)
RUN = """(opp)=>{ setDesign(centred(classDesign(5,0))); startDuel(opp); setSpeed(0); D.me.orders.helm='auto'; let t=0;
  while(!D.over && !D.them.dead && !D.me.dead && t<600){ D.ships.forEach(s=>steer(s,0.05)); separate(); stepProj(0.05); stepMissiles(0.05); D.clock+=0.05; stepVolley(); D.acc+=0.05; while(D.acc>=TICK&&!D.over){D.acc-=TICK;combatTick();} t+=0.05; }
  if(D.them.dead&&!D.over) combatTick();
  const r={won:!!D.them.dead, dealt:Math.round(D.me.dealt), xp:D.xp, rpg:JSON.parse(localStorage.getItem('drift.rpg')||'null'), log:D.log.filter(l=>/XP/.test(l.t||l.msg||l.text||JSON.stringify(l))).length};
  D.over=D.over||{kind:'draw'}; document.getElementById('duel').hidden=true; return r; }"""
with sync_playwright() as p:
    b = p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox'])
    pg = b.new_page(viewport={'width': 1280, 'height': 800}); errs = []
    pg.on('pageerror', lambda e: errs.append(str(e))); pg.route('**/fonts.googleapis.com/**', lambda r: r.abort())
    pg.goto('file://' + os.path.join(ROOT, 'index.html')); pg.evaluate("localStorage.clear()"); pg.reload(); pg.wait_for_timeout(500)
    check('no XP before any fight', pg.evaluate("RPG.level(rpgState(),'gunner')===1 && rpgState().gunner.xp===0"))
    r = pg.evaluate(RUN, 'tug')
    check('tug (no guns) pays nothing', r['xp']['gunner'] == 0 and (r['rpg'] is None or r['rpg']['gunner']['xp'] == 0), json.dumps(r['xp']))
    r = pg.evaluate(RUN, 'raider')
    check('win over a Raider is paid', r['won'] and r['xp']['gunner'] >= 200, json.dumps(r['xp']))
    check('block XP is a multiple of 300 plus 200 for the win, at most 2 blocks', r['xp']['gunner'] in (200, 500, 800), str(r['xp']['gunner']))
    check('pilot gets 40% of it', abs(r['xp']['pilot'] - r['xp']['gunner'] * 0.4) <= 1, str(r['xp']['pilot']))
    check('saved to localStorage', r['rpg'] and r['rpg']['gunner']['xp'] == r['xp']['gunner'], json.dumps(r['rpg'])[:120])
    pg.reload(); pg.wait_for_timeout(400)
    check('survives a reload', pg.evaluate("rpgState().gunner.xp") == r['xp']['gunner'])
    check('no page errors', not errs, str(errs[:3]))
    b.close()
print('PASS' if ok else 'FAIL')
