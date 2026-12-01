"""Online panel: two Chrome players on a local server. Run: python3 tests/online_test.py"""
import os, random, subprocess, sys, tempfile, time
from playwright.sync_api import sync_playwright

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); os.chdir(ROOT)
port = 20000 + random.randrange(1000)
save = os.path.join(tempfile.mkdtemp(), 'p.json')
srv = subprocess.Popen(['node', 'server/server.js'], env={**os.environ, 'PORT': str(port), 'SAVE': save, 'TIME_SCALE': '0.05', 'FREE_WARP': '1'}, stdout=subprocess.PIPE, text=True)
srv.stdout.readline()
bad = 0
def ok(c, m):
    global bad
    if not c: bad += 1; print('BAD', m)

FIT_WARP = """() => {   // Sparrow S + one warpS in the first free cell
  setDesign(centred(classDesign(0)));
  const occ = occupancy(), H = HULLS[state.hull];
  for (let y = 0; y < H.h; y++) for (let x = 0; x < H.w; x++) if (fits('warpS', x, y, occ, 0)) {
    state.parts.push({ t: 'warpS', x, y, o: 0 }); render(); const s = analyse();
    return { mass: s.mass, cap: s.cap, errors: s.errors }; }
  return null; }"""
try:
    with sync_playwright() as p:
        b = p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox'])
        pages = []
        for name in ('Taylor', 'Friend'):
            pg = b.new_context(viewport={'width': 1280, 'height': 800}).new_page()
            pg.route('**/*google*/**', lambda r: r.abort())
            pg.goto(f'http://localhost:{port}/')
            pg.click('#net-btn')
            ok(pg.input_value('#net-server') == f'localhost:{port}', 'server address prefilled from the page host')
            pg.fill('#net-name', name); pg.click('#net-go')
            pg.wait_for_function("() => NET.state().room")
            pages.append(pg)
        a, f = pages
        ok('Taylor’s Rest' in a.inner_text('#net-where'), 'starts at Taylor’s Rest: ' + a.inner_text('#net-where'))
        a.wait_for_function("() => /Friend/.test(document.querySelector('#net-who').textContent)")
        ok(a.is_disabled('button[data-warp="rest_nearfield_iron"]'), 'Warp disabled without a warp drive')
        fit = a.evaluate(FIT_WARP)
        ok(fit and fit['cap'] == 250 and fit['mass'] <= 250 and fit['errors'] == 0, f'Sparrow S + warpS fits: {fit}')
        a.click('#net-close'); a.click('#net-btn')       # reopen: picks up the new ship
        ok(a.is_enabled('button[data-warp="rest_nearfield_iron"]'), 'Warp enabled with a warp drive')
        a.click('button[data-warp="rest_nearfield_iron"]')
        a.wait_for_function("() => NET.state().travel")
        ok('Warping to Nearfield Iron' in a.inner_text('#net-where'), 'shows warp countdown')
        f.wait_for_function("() => !/Taylor/.test(document.querySelector('#net-who').textContent)")
        a.wait_for_function("() => NET.state().room && NET.state().room.place === 'rest_nearfield_iron'", timeout=5000)
        ok('Arrived' in a.inner_text('#net-msg') and 'Nearfield' in a.inner_text('#net-where'), 'arrived at Nearfield Iron (FREE_WARP; quest_test walks the quest): ' + a.inner_text('#net-msg'))
        a.fill('#net-say', 'hello'); a.click('#net-send')
        a.wait_for_function("() => /hello/.test(document.querySelector('#net-chat').textContent)")
        a.screenshot(path='tests/shots/online.png')
        # phone size: panel fits
        f.set_viewport_size({'width': 740, 'height': 360})
        box = f.query_selector('.net-box').bounding_box()
        ok(box['height'] <= 360 and box['width'] <= 740, f'panel fits a phone: {box}')
        f.screenshot(path='tests/shots/online_phone.png')
        b.close()
finally:
    srv.kill()
print('online ok' if not bad else f'online: {bad} BAD'); sys.exit(1 if bad else 0)
