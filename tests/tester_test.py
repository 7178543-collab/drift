"""Ship tester (Taylor Dec 4): walled area round the race track, 1 + 2 Raiders asleep in the far corners until hit,
Reset, and Auto test (ladder fights on autopilot, then timed laps). Run: python3 tests/tester_test.py"""
import os, json
from playwright.sync_api import sync_playwright
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SHOTS = os.path.join(ROOT, 'tests', 'shots'); os.makedirs(SHOTS, exist_ok=True)
ok = True
def check(name, cond, info=''):
    global ok; ok &= bool(cond); print(('OK  ' if cond else 'BAD ') + name, info)
with sync_playwright() as p:
    b = p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox'])
    for name, vp, touch in [('pc', {'width': 1280, 'height': 800}, False), ('phone', {'width': 844, 'height': 390}, True)]:
        ctx = b.new_context(viewport=vp, has_touch=touch, is_mobile=touch); pg = ctx.new_page(); errs = []
        pg.on('pageerror', lambda e: errs.append(str(e))); pg.route('**/fonts.googleapis.com/**', lambda r: r.abort())
        pg.goto('file://' + os.path.join(ROOT, 'index.html')); pg.evaluate("localStorage.clear()"); pg.reload(); pg.wait_for_timeout(500)
        print('--', name)
        pg.evaluate("setDesign(centred(classDesign(CLASS_SHIPS.findIndex(c=>c.n==='Wren'))))")
        pg.click('#launch'); pg.wait_for_timeout(300)
        check('the Launch list offers the Ship tester', pg.locator('#d-pick-list [data-opp="tester"]').count() == 1)
        pg.click('#d-pick-list [data-opp="tester"]'); pg.wait_for_timeout(500)
        r = pg.evaluate("""()=>{ const b = TESTER.area(), me = D.me, foes = D.ships.filter(s => s.side === 1);
            const near = Math.min(...foes.map(f => Math.hypot(f.pos.x - me.pos.x, f.pos.y - me.pos.y)));
            return { test: !!D.test, n: foes.length, asleep: foes.every(f => f.asleep), g1: foes.filter(f => f.group === 1).length, g2: foes.filter(f => f.group === 2).length,
              corners: foes.every(f => f.pos.x > b.x1 - 300), left: me.pos.x < b.x0 + 200, near: Math.round(near), lockR: Math.round(me.st.lockR), race: !!D.race,
              btns: getComputedStyle(document.getElementById('d-treset')).display !== 'none' && getComputedStyle(document.getElementById('d-tauto')).display !== 'none', title: document.getElementById('d-title').textContent }; }""")
        check('area: you on the left, 1 + 2 Raiders asleep in the far corners, well out of lock range, track on', r['test'] and r['n'] == 3 and r['asleep'] and r['g1'] == 1 and r['g2'] == 2 and r['corners'] and r['left'] and r['near'] > r['lockR'] * 2 and r['race'] and r['btns'], json.dumps(r))
        pg.wait_for_timeout(800); pg.screenshot(path=f'{SHOTS}/tester_{name}_1area.png')
        # sleeping Raiders stay put and don't shoot
        r = pg.evaluate("()=>{ setSpeed(0); const f = D.ships.filter(s => s.side === 1), p0 = f.map(s => ({...s.pos})); for (let i = 0; i < 5; i++) { for (let k = 0; k < 30; k++) D.ships.forEach(sh => steer(sh, 1/30)); combatTick(); } return f.every((s, i) => Math.hypot(s.pos.x - p0[i].x, s.pos.y - p0[i].y) < 0.01) && f.every(s => s.asleep); }")
        check('sleeping Raiders stay in their corners', r)
        # walls
        r = pg.evaluate("()=>{ const b = TESTER.area(), me = D.me; me.pos = { x: b.x0 - 50, y: b.y1 + 50 }; me.vel = { x: -20, y: 20 }; TESTER.frame(1/30); return { x: me.pos.x === b.x0, y: me.pos.y === b.y1, vx: me.vel.x, vy: me.vel.y }; }")
        check('the walls stop you', r['x'] and r['y'] and r['vx'] == 0 and r['vy'] == 0, json.dumps(r))
        # hit one of the pair: that group wakes, the single stays asleep
        r = pg.evaluate("""()=>{ const g2 = D.ships.find(s => s.side === 1 && s.group === 2); const part = g2.parts.find(q => q.alive && q.hp > 2); part.hp -= 1; if (g2.shield) g2.shield = 0; combatTick();
            const f = D.ships.filter(s => s.side === 1); return { g2: f.filter(s => s.group === 2).map(s => s.asleep), g1: f.filter(s => s.group === 1).map(s => s.asleep), log: D.log.slice(-2).map(l => l.t || l.text || l[0] || '') }; }""")
        check('hitting one of the pair wakes both; the single sleeps on', r['g2'] == [False, False] and r['g1'] == [True], json.dumps(r)[:300])
        r = pg.evaluate("()=>{ const f = D.ships.filter(s => s.side === 1 && !s.asleep); const p0 = f.map(s => ({...s.pos})); for (let k = 0; k < 60; k++) D.ships.forEach(sh => steer(sh, 1/30)); return f.some((s, i) => Math.hypot(s.pos.x - p0[i].x, s.pos.y - p0[i].y) > 1); }")
        check('awake Raiders move', r)
        # the target is the nearest live enemy, and ships[1]
        r = pg.evaluate("()=>{ const me = D.me, b = TESTER.area(); me.lock = 0; me.locking = false; me.pos = { x: b.x1 - 300, y: b.y0 + 300 }; combatTick(); const g1 = D.ships.find(s => s.side === 1 && s.group === 1); return D.them === g1 && D.ships[1] === g1; }")
        check('LOCK goes to the nearest Raider', r)
        # reset
        pg.click('#d-treset'); pg.wait_for_timeout(200)
        r = pg.evaluate("()=>({ asleep: D.ships.filter(s => s.side === 1).every(s => s.asleep), n: D.ships.length, left: D.me.pos.x < TESTER.area().x0 + 200 })")
        check('Reset puts everything back', r['asleep'] and r['n'] == 4 and r['left'], json.dumps(r))
        # career untouched: no XP from the tester
        if name == 'pc':
            pg.click('#d-tauto'); pg.wait_for_function("document.getElementById('tst-over') && !TESTER.running() && document.querySelectorAll('#tst-rows .row').length >= 3", timeout=240000)
            r = pg.evaluate("()=>({ rows: [...document.querySelectorAll('#tst-rows .row')].map(e => e.innerText.replace(/\\n/g, ' | ')), st: document.getElementById('tst-st').textContent, text: document.getElementById('tst-over').dataset.text })")
            check('Auto test: a row per ladder fight plus the track', len(r['rows']) == 3 and 'vs Raider' in r['rows'][0] and 'vs Mirror' in r['rows'][1] and r['rows'][2].startswith('Track'), json.dumps(r)[:600])
            check('Auto test: the Wren beats the Raider and sets a lap time', 'Won' in r['rows'][0] and 'Best lap' in r['rows'][2], json.dumps(r['rows']))
            pg.screenshot(path=f'{SHOTS}/tester_{name}_2auto.png')
            pg.click('#tst-back'); pg.wait_for_timeout(300)
            check('Back returns to a fresh test area', pg.evaluate("!!D.test && !D.test.auto && !document.getElementById('duel').hidden && document.getElementById('tst-over').hidden"))
        # a normal fight afterwards has no tester buttons
        pg.click('#d-back'); pg.wait_for_timeout(200); pg.click('#launch'); pg.wait_for_timeout(300); pg.click('#d-pick-list [data-opp="raider"]'); pg.wait_for_timeout(300)
        check('a normal fight: no tester buttons, no D.test', pg.evaluate("!D.test && getComputedStyle(document.getElementById('d-treset')).display === 'none'"))
        check('no page errors', not errs, str(errs[:3]))
        ctx.close()
    b.close()
print('PASS' if ok else 'FAIL')
