"""Shared pirate: two Chrome players at Cinder (danger 2, a Shrike). One runs it, the other sees the same one,
hits from both count, it chases whoever is closer, the host hands over when they stop flying, a kill sticks.
Run: python3 tests/coop_test.py"""
import os, random, subprocess, sys, tempfile, json
from playwright.sync_api import sync_playwright

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); os.chdir(ROOT)
port = 22000 + random.randrange(1000)
save = os.path.join(tempfile.mkdtemp(), 'p.json')
srv = subprocess.Popen(['node', 'server/server.js'], env={**os.environ, 'PORT': str(port), 'SAVE': save, 'FREE_WARP': '1', 'START_PLACE': 'cinder_ore_1'}, stdout=subprocess.PIPE, text=True)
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
        for name in ('Host', 'Guest'):
            pg = b.new_context(viewport={'width': 1100, 'height': 700}).new_page()
            pg.on('pageerror', lambda e, n=name: errs.append(n + ': ' + str(e)))
            pg.route('**/*google*/**', lambda r: r.abort())
            pg.goto(f'http://localhost:{port}/')
            pg.evaluate("localStorage.removeItem('drift.net.hold'); setDesign(centred(classDesign(5)))")
            pg.click('#net-btn'); pg.fill('#net-name', name); pg.click('#net-go')
            pg.wait_for_function("() => NET.state().room")
            pages.append(pg)
        A, B = pages
        for pg in pages:
            pg.click('#net-fly'); pg.wait_for_function("() => D && D.net && !document.getElementById('duel').hidden")
        ok(A.evaluate("D.coop && D.coop.host") is True and B.evaluate("D.coop && D.coop.host") is False, 'first to fly runs the pirate, the second follows it')
        ok(A.evaluate("D.them.name") == B.evaluate("D.them.name") == 'Pirate Shrike', 'same pirate for both: ' + B.evaluate("D.them.name"))
        B.wait_for_function("() => D.coop.st", timeout=5000)
        A.wait_for_timeout(1500)
        pa, pb = A.evaluate("[D.them.pos.x, D.them.pos.y]"), B.evaluate("[D.them.pos.x, D.them.pos.y]")
        ok(abs(pa[0] - pb[0]) < 15 and abs(pa[1] - pb[1]) < 15, f'pirate in the same spot on both screens: {pa} vs {pb}')
        # the guest's hits reach the host
        i = B.evaluate("""() => { const w = D.them, i = w.parts.findIndex(p => p.alive && !HELM.isHelm(p.t) && p.t !== 'blk'); w.shield = 0; w.parts[i].hp = 0; destroyPart(w, i, D.me, 'lgun', []); return i; }""")
        A.wait_for_function(f"() => !D.them.parts[{i}].alive", timeout=3000)
        ok(True, f'guest destroys part {i}: gone on the host too')
        j = A.evaluate("""() => { const w = D.them, j = w.parts.findIndex((p, k) => p.alive && !HELM.isHelm(p.t) && p.t !== 'blk'); w.parts[j].hp = 0; destroyPart(w, j, D.me, 'lgun', []); return j; }""")
        B.wait_for_function(f"() => !D.them.parts[{j}].alive", timeout=3000)
        ok(True, f'host destroys part {j}: gone on the guest too')
        # shots in one game are drawn in the other
        A.evaluate("D.shots.push({ wt: 'lgun', from: { x: 1, y: 2 }, to: { x: 300, y: 2 }, hit: 'hull', side: 0, t0: D.clock, dur: 0.5, destroyed: [] })")
        B.wait_for_function("() => D.shots.some(s => s.net && s.side === 2 && s.to.x === 300)", timeout=3000)
        ok(True, 'host’s shot shows on the guest’s screen, in friend colours')
        # it chases whoever is closer
        gid = B.evaluate("NET.state().me.id")
        A.evaluate("() => { D.me.pos = { x: D.them.pos.x - 900, y: D.them.pos.y }; D.me.vel = {x:0,y:0}; }")
        B.evaluate("() => { D.me.pos = { x: D.them.pos.x - 60, y: D.them.pos.y }; D.me.vel = {x:0,y:0}; }")
        A.wait_for_function(f"() => D.coop.tgId === '{gid}'", timeout=4000)
        B.wait_for_function(f"() => D.coop.tgId === '{gid}'", timeout=4000)
        ok(B.evaluate("coopMayFire(D.them)") and not A.evaluate("coopMayFire(D.them)"), 'pirate targets the closer guest: it fires from the guest’s game only')
        A.wait_for_timeout(3000)
        ok(not errs, 'no page errors while it chases the guest ' + str(errs[:3]))
        # host stops flying: the guest takes over
        A.evaluate("endDuel('fled', 'test leaves')")
        B.wait_for_function("() => D.coop.host === true", timeout=4000)
        ok(True, 'host left: the guest now runs the pirate')
        x0 = B.evaluate("D.them.pos.x"); B.wait_for_timeout(1500)
        ok(B.evaluate("D.them.pos.x") != x0, 'pirate keeps flying under its new host')
        # kill it: it stays dead for the next pilot
        B.evaluate("""() => { const w = D.them, h = w.parts.findIndex(p => HELM.isHelm(p.t)); w.parts[h].hp = 0; destroyPart(w, h, D.me, 'lgun', []); }""")
        B.wait_for_function("() => D.salv", timeout=4000)
        ok(True, 'the kill starts salvage')
        B.wait_for_timeout(500)
        A.evaluate("document.getElementById('duel').hidden = true; NET.open()")
        A.click('#net-fly'); A.wait_for_function("() => D && D.net && !document.getElementById('duel').hidden && D.oppKey === '_place' && D.T >= 0 && D.net.place === 'cinder_ore_1'")
        r = A.evaluate("({ dead: D.them.dead, name: D.them.name, coop: !!D.coop })")
        ok(r['dead'] and 'wreck' in r['name'] and not r['coop'], 'next pilot finds the wreck: ' + json.dumps(r))
        B.screenshot(path='tests/shots/coop_guest.png')
        ok(not errs, 'no page errors ' + str(errs[:3]))
        b.close()
finally:
    srv.kill()
print('PASS' if not bad else 'FAIL'); sys.exit(1 if bad else 0)
