"""Duel between players (Taylor Dec 4: "go duel"): two Chrome players in the same place. One challenges, the other
accepts; both fly, each sees the other's ship move, hits land both ways, destroying the other's cockpit wins,
nothing is lost (rounds, scrap, crew), and Back to Online returns to the panel. A second duel: leaving loses.
Run: python3 tests/pvp_test.py"""
import os, random, subprocess, sys, tempfile, json
from playwright.sync_api import sync_playwright

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); os.chdir(ROOT)
port = 23000 + random.randrange(1000)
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
        for name in ('Ann', 'Bob'):
            pg = b.new_context(viewport={'width': 1100, 'height': 700}).new_page()
            pg.on('pageerror', lambda e, n=name: errs.append(n + ': ' + str(e)))
            pg.route('**/*google*/**', lambda r: r.abort())
            pg.goto(f'http://localhost:{port}/')
            pg.evaluate("setDesign(centred(classDesign(5)))")
            pg.click('#net-btn'); pg.fill('#net-name', name); pg.click('#net-go')
            pg.wait_for_function("() => NET.state().room")
            pages.append(pg)
        A, B = pages
        A.evaluate("NET.close(); NET.open()"); A.wait_for_selector('#net-who [data-duel]', timeout=5000)
        ok(True, 'Bob shows in Ann’s Online panel with a Duel button')
        A.click('#net-who [data-duel]')
        B.wait_for_selector('#net-duel-yes', timeout=5000)
        ok('challenges you' in B.inner_text('#net-ask'), 'Bob is asked: ' + B.inner_text('#net-ask').split('\n')[0])
        B.click('#net-duel-yes')
        for pg in pages: pg.wait_for_function("() => D && D.pvp && !document.getElementById('duel').hidden", timeout=5000)
        ok(True, 'both are flying the duel')
        r = A.evaluate("({ me: D.me.pos.x, them: D.them.pos.x, remote: !!D.them.remote, net: !!D.net, n: D.them.parts.length })")
        rb = B.evaluate("({ me: D.me.pos.x, them: D.them.pos.x, n: D.me.parts.length })")
        ok(r['me'] < 0 < r['them'] and rb['me'] > 0 > rb['them'] and r['remote'] and not r['net'], 'challenger starts on the left, the other on the right: ' + json.dumps([r, rb]))
        ok(r['n'] == rb['n'], f'their ship has the same parts on both screens ({r["n"]})')
        # Bob moves: Ann sees it
        B.evaluate("() => { D.me.pos = { x: 120, y: 80 }; D.me.vel = { x: 0, y: 0 }; }")
        A.wait_for_function("() => Math.abs(D.them.pos.x - 120) < 10 && Math.abs(D.them.pos.y - 80) < 10", timeout=4000)
        ok(True, 'Bob’s ship moves on Ann’s screen')
        # Ann breaks a part on Bob's ship: gone in Bob's game
        i = A.evaluate("""() => { const w = D.them, i = w.parts.findIndex(p => p.alive && !HELM.isHelm(p.t) && p.t !== 'blk'); w.shield = 0; w.parts[i].hp = 0; destroyPart(w, i, D.me, 'lgun', []); return i; }""")
        B.wait_for_function(f"() => !D.me.parts[{i}].alive", timeout=3000)
        ok(True, f'Ann destroys part {i} on Bob’s ship: gone in Bob’s game')
        # Bob hits Ann
        j = B.evaluate("""() => { const w = D.them, j = w.parts.findIndex(p => p.alive && !HELM.isHelm(p.t) && p.t !== 'blk'); w.parts[j].hp = 1; return j; }""")
        A.wait_for_function(f"() => D.me.parts[{j}].hp <= 1", timeout=3000)
        ok(True, f'Bob damages part {j} on Ann’s ship: it shows in Ann’s game')
        # Ann's shots are drawn on Bob's screen as enemy fire
        A.evaluate("D.shots.push({ wt: 'lgun', from: { x: 1, y: 2 }, to: { x: 333, y: 2 }, hit: 'hull', side: 0, t0: D.clock, dur: 0.5, destroyed: [] })")
        B.wait_for_function("() => D.shots.some(s => s.net && s.side === 1 && s.to.x === 333)", timeout=3000)
        ok(True, 'Ann’s shot shows on Bob’s screen as enemy fire')
        ammo = A.evaluate("D.me.ammo")
        scrap0 = A.evaluate("scrap()")
        # Ann destroys Bob's cockpit: Ann wins, Bob loses
        A.evaluate("""() => { const w = D.them, h = w.parts.findIndex(p => HELM.isHelm(p.t)); w.parts[h].hp = 0; destroyPart(w, h, D.me, 'lgun', []); }""")
        A.wait_for_function("() => D.over && D.over.kind === 'won'", timeout=4000)
        B.wait_for_function("() => D.over && D.over.kind === 'lost'", timeout=4000)
        ok(True, 'Ann wins, Bob loses: ' + A.evaluate("D.over.why") + ' / ' + B.evaluate("D.over.why"))
        A.wait_for_selector('#d-result:not([hidden])', timeout=4000)
        B.wait_for_selector('#d-result:not([hidden])', timeout=4000)
        ta, tb = [pg.evaluate("document.getElementById('d-res-title').textContent") for pg in (A, B)]
        ok(ta == 'You win the duel' and tb == 'You lost the duel', f'result screens: {ta} / {tb}')
        ok('Ann wins the duel' in B.evaluate("D.over.why"), 'Bob is told who won: ' + B.evaluate("D.over.why"))
        ok(not A.is_visible('#d-res-again'), 'no Rematch button: a new duel is a new challenge')
        ok(A.evaluate("scrap()") == scrap0 and A.evaluate("D.xp") is None, 'no scrap or XP from a duel')
        A.click('#d-res-yard')
        A.wait_for_function("() => document.getElementById('duel').hidden && document.querySelector('#net-who')", timeout=3000)
        ok(A.is_visible('#net-who'), 'Back to Online opens the Online panel')
        # second duel: Bob challenges, Ann accepts, Bob leaves: Ann wins
        B.click('#d-res-yard')
        B.wait_for_selector('#net-who [data-duel]', timeout=5000); B.click('#net-who [data-duel]')
        A.wait_for_selector('#net-duel-yes', timeout=5000); A.click('#net-duel-yes')
        for pg in pages: pg.wait_for_function("() => D && D.pvp && !D.over && !document.getElementById('duel').hidden", timeout=5000)
        ok(B.evaluate("D.me.pos.x") < 0, 'the new challenger starts on the left')
        B.click('#d-back')
        A.wait_for_function("() => D.over && D.over.kind === 'won'", timeout=4000)
        ok('left the duel' in A.evaluate("D.over.why"), 'Bob leaves: Ann wins: ' + A.evaluate("D.over.why"))
        ok(B.evaluate("D.over && D.over.kind") == 'lost', 'leaving counts as a loss for Bob')
        A.screenshot(path='tests/shots/pvp_win.png')
        ok(not errs, 'no page errors ' + str(errs[:3]))
        b.close()
finally:
    srv.kill()
print('PASS' if not bad else 'FAIL'); sys.exit(1 if bad else 0)
