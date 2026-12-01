"""Fly here: two Chrome players fly Taylor's Rest together, see each other move, salvage the tender, bank it.
Run: python3 tests/online_fly_test.py"""
import os, random, subprocess, sys, tempfile, json
from playwright.sync_api import sync_playwright

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); os.chdir(ROOT)
port = 21000 + random.randrange(1000)
save = os.path.join(tempfile.mkdtemp(), 'p.json')
srv = subprocess.Popen(['node', 'server/server.js'], env={**os.environ, 'PORT': str(port), 'SAVE': save}, stdout=subprocess.PIPE, text=True)
srv.stdout.readline()
bad = 0
def ok(c, m):
    global bad
    print(('OK  ' if c else 'BAD ') + m)
    if not c: bad += 1
try:
    with sync_playwright() as p:
        b = p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox'])
        pages, errs = [], []
        for i, name in enumerate(('Taylor', 'Friend')):
            pg = b.new_context(viewport={'width': 1280, 'height': 800}).new_page()
            pg.on('pageerror', lambda e: errs.append(str(e)))
            pg.route('**/*google*/**', lambda r: r.abort())
            pg.goto(f'http://localhost:{port}/')
            pg.evaluate("localStorage.removeItem('drift.salvage'); setDesign(centred(classDesign(%d)))" % (0 if i == 0 else 5))
            pg.click('#net-btn'); pg.fill('#net-name', name); pg.click('#net-go')
            pg.wait_for_function("() => NET.state().room")
            pages.append(pg)
        a, f = pages
        for pg in pages:
            pg.click('#net-fly'); pg.wait_for_function("() => D && D.net && !document.getElementById('duel').hidden")
        ok('Online' in a.inner_text('#d-title') and 'Taylor’s Rest' in a.inner_text('#d-title'), 'flight title: ' + a.inner_text('#d-title'))
        a.wait_for_function("() => netPeers().length === 1", timeout=5000)
        f.wait_for_function("() => netPeers().length === 1", timeout=5000)
        ok(a.evaluate("netPeers()[0].name") == 'Friend' and f.evaluate("netPeers()[0].name") == 'Taylor', 'each sees the other')
        ok(f.evaluate("netPeers()[0].W") == a.evaluate("D.me.W"), "Friend draws Taylor's actual ship")
        # Taylor moves; Friend's copy follows
        a.evaluate("D.me.pos = {x: 60, y: -80}; D.me.vel = {x: 0, y: 0}")
        f.wait_for_function("() => { const s = netPeers()[0]; return Math.hypot(s.pos.x - 60, s.pos.y + 80) < 3; }", timeout=5000)
        ok(True, 'movement shows up on the other screen')
        ok(a.evaluate("D.ships.length") == 2, 'peers are not in the fight (no shooting each other yet)')
        # the tender: salvage battery + tank, bank at the hangar
        r = a.evaluate("""() => { setSpeed(0); const me = D.me, w = D.them; me.orders.helm = 'pilot';
          const out = { dead: w.dead, kinds: w.parts.filter(p => p.alive && p.t !== 'blk').map(p => p.t).sort() };
          combatTick(); out.salv = !!D.salv;
          for (let i = 0; i < 60; i++) { me.vel = {x: 0, y: 0}; w.vel = {x: 0, y: 0}; me.pos = { x: w.pos.x - w.radius - 3, y: w.pos.y }; combatTick(); }
          out.hold = D.salv.hold.slice().sort();
          me.pos = { ...D.home }; combatTick(); out.over = D.over && D.over.kind; out.store = salvStore(); return out; }""")
        ok(r['dead'] and r['kinds'] == ['batt', 'tank'], 'tender carries a battery and a fuel tank: ' + json.dumps(r['kinds']))
        ok('batt' in r['hold'] and 'tank' in r['hold'], 'both cut into the hold: ' + json.dumps(r['hold']))
        ok(r['over'] == 'won' and r['store'].get('batt') and r['store'].get('tank'), 'banked at the hangar: ' + json.dumps(r['store']))
        a.wait_for_timeout(300); a.screenshot(path='tests/shots/online_fly.png')
        f.wait_for_timeout(300); f.screenshot(path='tests/shots/online_fly_friend.png')
        # a normal duel afterwards has no peers and the station
        f.evaluate("document.getElementById('d-back') && document.getElementById('d-back').click()")
        ok(not errs, 'no page errors ' + str(errs[:3]))
        b.close()
finally:
    srv.kill()
print('PASS' if not bad else 'FAIL'); sys.exit(1 if bad else 0)
