# Taylor Dec 3 (option B): guns can't shoot through or over your own ship; no cone; only the guns that bear fire;
# missiles shoot straight out of their open side, then home.
import os, json
from playwright.sync_api import sync_playwright
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
ok = True
def check(name, cond, info=''):
    global ok; ok &= bool(cond); print(('OK  ' if cond else 'BAD ') + name, info)
with sync_playwright() as p:
    b = p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox'])
    pg = b.new_page(viewport={'width': 1280, 'height': 800}); errs = []
    pg.on('pageerror', lambda e: errs.append(str(e))); pg.route('**/*google*/**', lambda r: r.abort())
    pg.goto('file://' + os.path.join(ROOT, 'index.html')); pg.wait_for_timeout(400)
    # Shrike: two nose guns, two shoulder guns with a thruster in front of each
    SHOT = """(where)=>{ const i=CLASS_SHIPS.findIndex(c=>c.n==='Shrike'); setDesign(centred(classDesign(i))); startDuel('raider'); setSpeed(0);
        const me=D.me, tg=D.them; me.orders.helm='pilot'; me.head=0; me.vel={x:0,y:0}; tg.vel={x:0,y:0};
        const at={ahead:[120,0], behind:[-120,0], up:[0,-120]}[where.at]; tg.pos={x:me.pos.x+at[0], y:me.pos.y+at[1]};
        me.lock=1; me.battery=1e4; me.actT=0; me.parts.forEach(q=>q.cd=0); const g=me.parts.find(q=>q.t==='lgun').g, n0=D.volley.length;
        if (where.aim) fireGroup(g,{x:tg.pos.x,y:tg.pos.y}); else fireGroup(g);
        const fired=D.volley.slice(n0).filter(v=>v.sh===me).map(v=>[v.p.x,v.p.y]), flash=dEl('d-g'+g).dataset.flash||'';
        D.over={kind:'draw'}; return {fired:fired.length, flash, guns:me.parts.filter(q=>q.t==='lgun'&&q.g===g).length}; }"""
    r = pg.evaluate(SHOT, {'at': 'ahead'}); check('target dead ahead: the 2 nose guns fire, the shoulder guns are blocked by their thrusters', r['fired'] == 2, json.dumps(r))
    r = pg.evaluate(SHOT, {'at': 'behind'}); check('target dead astern: no gun can bear, the button says No line', r['fired'] == 0 and r['flash'] == 'No line', json.dumps(r))
    r = pg.evaluate(SHOT, {'at': 'up'}); check('target off the side: only the gun on that side fires', r['fired'] == 1, json.dumps(r))
    r = pg.evaluate(SHOT, {'at': 'behind', 'aim': True}); check('hold-to-aim behind you: nothing fires', r['fired'] == 0 and r['flash'] == 'No line', json.dumps(r))
    r = pg.evaluate(SHOT, {'at': 'up', 'aim': True}); check('hold-to-aim off the side: only the guns that bear fire', r['fired'] == 1, json.dumps(r))
    # missiles: a Hornet flank rack launches straight out of its open side (up), not through the rack in front of it
    r = pg.evaluate("""()=>{ const i=CLASS_SHIPS.findIndex(c=>c.n==='Hornet'); setDesign(centred(classDesign(i))); startDuel('raider'); setSpeed(0);
        const me=D.me, tg=D.them; me.head=0.3; tg.pos={x:me.pos.x+200*Math.cos(0.3), y:me.pos.y+200*Math.sin(0.3)};
        const top=me.parts.filter(q=>q.t==='missile').sort((a,b)=>a.y-b.y||a.x-b.x)[1], nose=me.parts.filter(q=>q.t==='missile').sort((a,b)=>b.x-a.x)[0];
        launchMissile(me,tg,top,null); const hTop=D.msl.at(-1).h; launchMissile(me,tg,nose,null); const hNose=D.msl.at(-1).h;
        D.over={kind:'draw'}; return {top:+angNorm(hTop-(me.head-Math.PI/2)).toFixed(3), nose:+angNorm(hNose-me.head).toFixed(3)}; }""")
    check('a flank missile leaves straight up out of the hull', abs(r['top']) < 0.01, json.dumps(r))
    check('a nose missile leaves straight ahead', abs(r['nose']) < 0.01, json.dumps(r))
    # a shot's line clears the ship once the part in the way is destroyed
    r = pg.evaluate("""()=>{ const i=CLASS_SHIPS.findIndex(c=>c.n==='Shrike'); setDesign(centred(classDesign(i))); startDuel('raider'); const me=D.me; me.head=0;
        const sh=me.parts.find(q=>q.t==='lgun'&&q.x<Math.max(...me.parts.filter(z=>z.t==='lgun').map(z=>z.x))), ahead={x:me.pos.x+120,y:me.pos.y};
        const before=canBear(me,sh,ahead.x,ahead.y); const front=me.grid[sh.y][sh.x+1]; me.parts[front].alive=false; rebuildGrid(me); const after=canBear(me,sh,ahead.x,ahead.y);
        D.over={kind:'draw'}; return {before, after, blocker:me.parts[front].t}; }""")
    check('shoot the thruster off in front of a gun and that gun can fire ahead again', not r['before'] and r['after'], json.dumps(r))
    # the shipyard: a gun boxed in on every side fails; one open side passes
    r = pg.evaluate("""()=>{ setDesign(centred(FIXTURES.scout.f())); const g=state.parts.find(q=>q.t==='lgun'); const a=analyse().issues.filter(x=>/clear line/.test(x[1])).length; return {issues:a}; }""")
    check('a starter gun on the edge passes the shipyard check', r['issues'] == 0, json.dumps(r))
    check('no page errors', not errs, str(errs[:3]))
    b.close()
print('PASS' if ok else 'FAIL')
