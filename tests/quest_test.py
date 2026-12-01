"""First quest, A Way Out, end to end: the server's rules (quest_test.mjs), then one Chrome pilot walks all 7 steps
on a real server with no FREE_WARP: take the Sparrow, stop at the tender, cut the battery + tank, bank them,
build the warp drive, fit it, warp to Nearfield Iron. Run: python3 tests/quest_test.py"""
import os, random, subprocess, sys, tempfile, json
from playwright.sync_api import sync_playwright

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); os.chdir(ROOT)
r = subprocess.run(['node', 'tests/quest_test.mjs'], capture_output=True, text=True, timeout=120)
print(r.stdout.strip())
if r.returncode: sys.exit(1)

port = 22000 + random.randrange(1000)
save = os.path.join(tempfile.mkdtemp(), 'p.json')
srv = subprocess.Popen(['node', 'server/server.js'], env={**os.environ, 'PORT': str(port), 'SAVE': save, 'TIME_SCALE': '0.05'}, stdout=subprocess.PIPE, text=True)
srv.stdout.readline()
bad = 0
def ok(c, m):
    global bad
    print(('OK  ' if c else 'BAD ') + m)
    if not c: bad += 1
STEP = "n => () => NET.state().quest && NET.state().quest.step === n"
def at(pg, n, ms=5000): pg.wait_for_function(f"() => NET.state().quest && NET.state().quest.step === {n}", timeout=ms)
try:
    with sync_playwright() as p:
        b = p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox'])
        for vp, tag in (({'width': 1280, 'height': 800}, 'pc'), ({'width': 844, 'height': 390}, 'phone')):
            errs = []
            pg = b.new_context(viewport=vp).new_page()
            pg.on('pageerror', lambda e: errs.append(str(e)))
            pg.route('**/*google*/**', lambda r: r.abort())
            pg.goto(f'http://localhost:{port}/')
            pg.evaluate("localStorage.clear(); setDesign(centred(classDesign(0)))")
            pg.click('#net-btn'); pg.fill('#net-name', 'Q' + tag); pg.click('#net-go')
            at(pg, 1)
            ok('A Way Out' in pg.inner_text('#net-quest') and 'step 2 of 7' in pg.inner_text('#net-quest'), f'{tag}: quest box on step 2: ' + pg.inner_text('#net-quest').replace('\n', ' | ')[:160])
            ok(pg.is_disabled('button[data-warp="rest_nearfield_iron"]'), f'{tag}: no warp yet')
            pg.click('#net-fly'); pg.wait_for_function("() => D && D.net && !document.getElementById('duel').hidden")
            # fly to the tender and stop alongside: the 10/s position reports finish step 2
            pg.evaluate("() => { const me = D.me, w = D.them; setSpeed(0); me.pos = { x: w.pos.x - w.radius - 3, y: w.pos.y }; me.vel = {x: 0, y: 0}; }")
            at(pg, 2)
            ok(any('Cut its battery' in l for l in pg.evaluate("D.log.map(l => l.text)")), f'{tag}: flight log shows the next step')
            pg.evaluate("""() => { const me = D.me, w = D.them; combatTick();
              for (let i = 0; i < 60; i++) { me.vel = {x: 0, y: 0}; w.vel = {x: 0, y: 0}; me.pos = { x: w.pos.x - w.radius - 3, y: w.pos.y }; combatTick(); } }""")
            at(pg, 3)
            pg.evaluate("() => { D.me.pos = { ...D.home }; combatTick(); }")
            at(pg, 4)
            q = pg.evaluate("NET.state().quest")
            ok(q['scrap'] == 7 and q['inv'].get('batt') == 1 and q['inv'].get('tank') == 1, f'{tag}: banked with the workshop: {q["inv"]} scrap {q["scrap"]}')
            pg.wait_for_timeout(2200)   # result screen, back to the yard
            pg.evaluate("() => { const b = document.getElementById('d-back') || [...document.querySelectorAll('#duel button')].find(x => /yard|back/i.test(x.textContent)); b && b.click(); }")
            pg.evaluate("NET.open()")
            pg.click('#net-fab')
            at(pg, 5)
            ok(pg.evaluate("salvStore().warpS") == 1, f'{tag}: the built drive is in the local store too')
            ok('Fit the warp drive' in pg.inner_text('#net-quest'), f'{tag}: fit hint shown')
            pg.screenshot(path=f'tests/shots/quest_{tag}.png')
            pg.evaluate("NET.close()")
            fit = pg.evaluate("""() => { const occ = occupancy(), H = HULLS[state.hull];
              for (let y = 0; y < H.h; y++) for (let x = 0; x < H.w; x++) if (fits('warpS', x, y, occ, 0)) {
                state.parts.push({ t: 'warpS', x, y, o: 0 }); render(); const s = analyse(); return { mass: s.mass, cap: s.cap }; } return null; }""")
            ok(fit and fit['cap'] == 250 and fit['mass'] <= 250, f'{tag}: fitted: {fit}')
            pg.evaluate("NET.open()")
            at(pg, 6)
            pg.wait_for_function("() => !document.querySelector('button[data-warp=\"rest_nearfield_iron\"]').disabled")
            pg.click('button[data-warp="rest_nearfield_iron"]')
            pg.wait_for_function("() => NET.state().room && NET.state().room.place === 'rest_nearfield_iron'", timeout=8000)
            ok(pg.evaluate("NET.state().quest.done") and 'first warp' in pg.inner_text('#net-msg'), f'{tag}: quest done on arrival: ' + pg.inner_text('#net-msg'))
            ok(pg.is_hidden('#net-quest'), f'{tag}: quest box gone after the quest')
            ok(not errs, f'{tag}: no page errors {errs[:3]}')
        b.close()
finally:
    srv.kill()
print('PASS' if not bad else 'FAIL'); sys.exit(1 if bad else 0)
