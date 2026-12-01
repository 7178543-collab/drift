# Locked fire flies real rounds (computer leads the target): close in it lands like a good hand shot, far out wobble spreads it.
import os, json
from playwright.sync_api import sync_playwright
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
with sync_playwright() as p:
    b = p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox']); pg = b.new_page(); errs = []
    pg.on('pageerror', lambda e: errs.append(str(e))); pg.route('**/fonts.googleapis.com/**', lambda r: r.abort())
    pg.goto('file://' + os.path.join(ROOT, 'index.html')); pg.wait_for_timeout(500)
    r = pg.evaluate("""()=>{ setDesign(centred(FIXTURES.scout.f())); startDuel('tug'); setSpeed(0); const me=D.me, tg=D.them, gp=me.parts.find(q=>q.t==='lgun'); me.lock=1; const out={};
      for (const d of [40,250]) { tg.pos={x:me.pos.x+d,y:me.pos.y}; tg.vel={x:0,y:15}; me.vel={x:0,y:0}; let h=0;
        for(let k=0;k<200;k++){ tg.parts.forEach(q=>{q.hp=q.max||q.hp;q.alive=true}); shoot(me,tg,gp,'lgun',d,15,[],true); if(D.shots[D.shots.length-1].hit) h++; } out[d]=h/200; }
      D.over={kind:'draw'}; return out; }""")
    ok = r['40'] >= 0.9 and 0.05 < r['250'] < 0.6 and not errs
    print(json.dumps(r), errs[:2]); b.close()
print('PASS' if ok else 'FAIL')
