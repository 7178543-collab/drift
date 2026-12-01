# Taylor 2026-11-30 list 12: a drive can face any direction. Facing back it brakes; sideways it slides and steers.
import os, json
from playwright.sync_api import sync_playwright
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
ok = True
def check(name, cond, info=''):
    global ok; ok &= bool(cond); print(('OK  ' if cond else 'BAD ') + name, info)
with sync_playwright() as p:
    b = p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox'])
    pg = b.new_page(viewport={'width': 1280, 'height': 800}); errs = []
    pg.on('pageerror', lambda e: errs.append(str(e))); pg.route('**/fonts.googleapis.com/**', lambda r: r.abort())
    pg.goto('file://' + os.path.join(ROOT, 'index.html')); pg.wait_for_timeout(400)
    # a bare test hull: helm, a forward drive, a reverse drive at the nose, no thrusters
    r = pg.evaluate("""()=>{ const base=[['helmS',4,3],['drive',3,3],['drive',3,4],['tank',6,3],['batt',6,4]];
        setDesign({hull:'corvette',parts:base}); const a=analyse();
        setDesign({hull:'corvette',parts:base.concat([['drive',7,3,0,null,null,2],['drive',7,4,0,null,null,2]])}); const b=analyse();
        const enc=encode(); setDesign(decode(enc)); const kept=state.parts.filter(q=>q.t==='drive'&&q.o===2).length;
        return {backBefore:+a.fm.caps.back.toFixed(1), backAfter:+b.fm.caps.back.toFixed(1), fwdBefore:+a.fm.caps.fwd.toFixed(1), fwdAfter:+b.fm.caps.fwd.toFixed(1), speedBefore:a.speed, speedAfter:b.speed, kept}; }""")
    check('drives turned to face back give braking thrust', r['backBefore'] == 0 and r['backAfter'] > 5, json.dumps(r))
    check('they don\'t add to forward speed', r['fwdAfter'] <= r['fwdBefore'] + 0.1)
    check('the facing survives the save code', r['kept'] == 2)
    r = pg.evaluate("""()=>{ setDesign({hull:'corvette',parts:[['helmS',4,3],['drive',3,3],['drive',3,4],['tank',6,3],['batt',6,4],['drive',7,2,0,null,null,3],['drive',7,5,0,null,null,1],['drive',2,2,0,null,null,1],['drive',2,5,0,null,null,3]]}); const a=analyse(); return {port:+a.fm.caps.port.toFixed(1), stbd:+a.fm.caps.stbd.toFixed(1), cw:+a.fm.caps.turnCw.toFixed(2), ccw:+a.fm.caps.turnCcw.toFixed(2)}; }""")
    check('sideways drives slide the ship and turn it both ways', r['port'] > 2 and r['stbd'] > 2 and r['cw'] > 0.05 and r['ccw'] > 0.05, json.dumps(r))
    # in flight: hand helm, burn forward, let go with auto-brake on: the reverse drives stop the ship
    r = pg.evaluate("""()=>{ setDesign({hull:'corvette',parts:[['helmS',4,3],['drive',3,3],['drive',3,4],['tank',6,3],['batt',6,4],['drive',7,3,0,null,null,2],['drive',7,4,0,null,null,2]]});
        startDuel('tug'); setSpeed(0); const me=D.me; me.orders.helm='pilot'; D.them.pos={x:me.pos.x+3000,y:me.pos.y}; me.vel={x:20,y:0};
        D.input.thrust=0; autoBrake=1; for(let t=0;t<8;t+=0.05) steer(me,0.05); const v=Math.hypot(me.vel.x,me.vel.y); const burned=me.parts.filter(q=>q.t==='drive'&&q.o===2).some(q=>q.fire>0.02)||v<1;
        D.over={kind:'draw'}; document.getElementById('duel').hidden=true; return {v:+v.toFixed(2), burned}; }""")
    check('in flight, the reverse drives brake the ship to a stop', r['v'] < 2, json.dumps(r))
    check('drives can be rotated in the shipyard', pg.evaluate("!FIXED_FACING.has('drive')"))
    check('a reverse drive with open space ahead raises no exhaust error', pg.evaluate("setDesign({hull:'corvette',parts:[['helmS',4,3],['drive',3,3],['drive',3,4],['tank',6,3],['batt',6,4],['drive',7,3,0,null,null,2],['drive',7,4,0,null,null,2]]}); !analyse().issues.some(q=>/exhaust/.test(q[1]))"))
    check('no page errors', not errs, str(errs[:3]))
    b.close()
print('PASS' if ok else 'FAIL')
