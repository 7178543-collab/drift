# Taylor Dec 3: "Shelf all ships and start with one general ship as a good starter ship. Not lacking in anything, just leaving the player wanting more."
# Dec 4: the Wren does every job (fight, mine, salvage, carry); upgrades are swaps in the shipyard (miners -> guns, two holds -> missile racks).
# The Examples menu offers only the Wren; every other ship waits under Older ships. New players and First Flight get the Wren.
import os, json
from playwright.sync_api import sync_playwright
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
W = json.load(open(os.path.join(ROOT, 'server/data/world.json')))
P = {p['id']: p for s in W['systems'] for p in s['places']}
room = lambda pid: {'place': pid, 'name': P[pid]['name'], 'kind': P[pid]['kind'], 'contents': P[pid]['contents'], 'players': []}
ok = True
def check(name, cond, info=''):
    global ok; ok &= bool(cond); print(('OK  ' if cond else 'BAD ') + name, info)
with sync_playwright() as p:
    b = p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox'])
    pg = b.new_page(viewport={'width': 1280, 'height': 800}); errs = []
    pg.on('pageerror', lambda e: errs.append(str(e))); pg.route('**/*google*/**', lambda r: r.abort())
    pg.goto('file://' + os.path.join(ROOT, 'index.html')); pg.evaluate("localStorage.clear()"); pg.reload(); pg.wait_for_timeout(500)
    check('the one current ship is the Wren', pg.evaluate("[...CURRENT].join()") == 'Wren')
    check('a fresh game opens on the Wren', pg.evaluate("state.parts.filter(q=>q.t==='lgun').length===2 && state.parts.some(q=>q.t==='salv') && state.hull==='shuttle'"))
    r = pg.evaluate("""()=>{ const i=CLASS_SHIPS.findIndex(c=>c.n==='Wren'); const d=classDesign(i); setDesign(centred(d)); const a=analyse(), has=t=>state.parts.some(q=>q.t===t);
        return {added:d.parts.length-CLASS_SHIPS[i].parts.length, issues:a.issues.filter(x=>x[0]!=='ok'&&x[0]!=='i').map(x=>x[0]+': '+x[1].slice(0,70)), career:careerShort(state.parts).map(s=>s.t),
          kit:['lgun','ammoS','gen','batt','tank','rad','ic','sink','drive','rcs','salv','cargo','pod','miner','genS'].filter(t=>!has(t))}; }""")
    check('Wren passes the shipyard check with no warnings and needs no added cooling', not r['issues'] and r['added'] == 0, json.dumps(r))
    check('nothing missing: guns, ammo, power, fuel, cooling, thrust, mining, salvage, cargo, pod', not r['kit'], json.dumps(r['kit']))
    check('every Wren part is free in Career', not r['career'], json.dumps(r['career']))
    r = pg.evaluate("""()=>{ const i=CLASS_SHIPS.findIndex(c=>c.n==='Wren'), T=q=>Array.isArray(q)?q[0]:q.t, X=q=>Array.isArray(q)?q[1]:q.x, Y=q=>Array.isArray(q)?q[2]:q.y;
        const swap=(from,to,cells)=>{ const d=classDesign(i); d.parts=d.parts.map(q=>T(q)===from&&(!cells||cells.some(c=>c[0]===X(q)&&c[1]===Y(q)))?(Array.isArray(q)?[to,X(q),Y(q)]:{...q,t:to}):q); setDesign(centred(d));
          const a=analyse(); return {n:state.parts.filter(q=>q.t===to).length, bad:a.issues.filter(x=>x[0]==='e'||x[0]==='w').map(x=>x[1].slice(0,60))}; };
        return {guns:swap('miner','lgun'), missiles:swap('cargo','missile',[[4,1],[4,4]])}; }""")
    check('swap the miners for guns: 4 guns, no warnings', r['guns']['n'] == 4 and not r['guns']['bad'], json.dumps(r['guns']))
    check('swap two holds for missile racks: 2 racks, no warnings', r['missiles']['n'] == 2 and not r['missiles']['bad'], json.dumps(r['missiles']))
    r = pg.evaluate("()=>{ const all=[]; for (const h of ['shuttle','corvette','frigate']) { state.hull=h; fillPresets(); all.push(...[...document.getElementById('preset').options].map(o=>o.textContent)); } return all; }")
    names = [o.split(' · ')[0] for o in r if ' · ' in o]
    check('Examples menu lists only the Wren and offers the shelved ships', names == ['Wren'] and sum('Older ships' in o for o in r) == 3, json.dumps(r)[:300])
    r = pg.evaluate("()=>{ showOlder=true; state.hull='shuttle'; fillPresets(); const n=[...document.getElementById('preset').options].filter(o=>o.textContent.includes(' · ')).length; showOlder=false; fillPresets(); return n; }")
    check('the shelved ships are still there under Older ships', r >= 9, str(r))
    r = pg.evaluate("()=>{ const i=CLASS_SHIPS.findIndex(c=>c.n==='Wren'); return RACE.bench(classDesign(i),1,200); }")
    check('the Wren laps the race track on autopilot', len(r['laps']) == 1 and r['laps'][0] < 90, json.dumps(r))
    r = pg.evaluate("""r => { localStorage.removeItem('drift.net.hold'); localStorage.removeItem('drift.net.ore'); setDesign(centred(classDesign(CLASS_SHIPS.findIndex(c=>c.n==='Wren'))));
        startPlace(r); setSpeed(0); const me = D.me; combatTick(); const R = D.rocks.find(k => k.type === 'iron_ore') || D.rocks[0], left0 = R.left;
        const P = { x: R.x - R.r - me.radius - 5, y: R.y }; D.rocks.forEach(k => { if (k !== R && Math.hypot(k.x - P.x, k.y - P.y) - k.r - me.radius < MINE.reach + 20) k.y += (k.y >= R.y ? 1 : -1) * 400; });
        if (D.them) D.them.pos = { x: P.x - 3000, y: P.y };
        for (let i = 0; i < 20; i++) { me.vel = {x:0,y:0}; me.pos = { ...P }; combatTick(); }
        const out = { ore: oreTons(D.salv.ore), cap: D.salv.cap }; D.over = D.over || {kind:'draw'}; document.getElementById('duel').hidden = true; return out; }""", room('rest_nearfield_iron'))
    check('the Wren mines: parked by a rock, ore fills the hold', r['ore'] > 5 and r['cap'] >= 80, json.dumps(r))
    check('no page errors', not errs, str(errs[:3]))
    b.close()
print('PASS' if ok else 'FAIL')
