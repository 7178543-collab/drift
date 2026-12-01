"""Server tests: the Node four-player run, then a real Chrome page talking to the server.
Run: python3 tests/server_test.py
"""
import os, random, subprocess, sys, tempfile, time, json
from playwright.sync_api import sync_playwright

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
os.chdir(ROOT)

r = subprocess.run(['node', 'tests/server_test.mjs'], capture_output=True, text=True, timeout=120)
print(r.stdout.strip())
if r.returncode:
    sys.exit(1)

# Chrome: page served by the server, browser WebSocket, warp with a drive.
port = 19000 + random.randrange(1000)
save = os.path.join(tempfile.mkdtemp(), 'p.json')
srv = subprocess.Popen(['node', 'server/server.js'], env={**os.environ, 'PORT': str(port), 'SAVE': save, 'TIME_SCALE': '0.02', 'FREE_WARP': '1'},
                       stdout=subprocess.PIPE, text=True)
srv.stdout.readline()
bad = 0
try:
    with sync_playwright() as p:
        b = p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox'])
        pg = b.new_page()
        pg.route('**/*google*/**', lambda r: r.abort())
        pg.goto(f'http://localhost:{port}/')
        title = pg.title()
        if 'DRIFT' not in title.upper():
            bad += 1; print('BAD server did not serve the game page:', title)
        out = pg.evaluate("""() => new Promise(done => {
          const ws = new WebSocket('ws://' + location.host + '/ws'), log = [];
          ws.onopen = () => ws.send(JSON.stringify({t:'hello', name:'Chrome'}));
          ws.onmessage = e => { const m = JSON.parse(e.data); log.push(m.t + ':' + (m.place || m.to || m.err || ''));
            if (m.t === 'room' && m.place === 'rest_station') {
              ws.send(JSON.stringify({t:'ship', name:'Sparrow S', mass:159, warpCap:250}));
              ws.send(JSON.stringify({t:'warp', to:'rest_quiet_copper'}));
            }
            if (m.t === 'room' && m.place === 'rest_quiet_copper') { ws.close(); done(log); } };
          setTimeout(() => done(log), 5000); })""")
        if out[-1] != 'room:rest_quiet_copper':
            bad += 1; print('BAD chrome warp:', out)
        b.close()
finally:
    srv.kill()
print('chrome ok' if not bad else f'chrome: {bad} BAD')
sys.exit(1 if bad else 0)
