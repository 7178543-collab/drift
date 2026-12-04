"""Install as app from Taylor's server (Taylor Dec 4: "This app cannot be installed"): the server serves the manifest
and icons, and Chrome reports no installability errors. Run: python3 tests/install_test.py"""
import os, random, subprocess, sys, tempfile
from playwright.sync_api import sync_playwright
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); os.chdir(ROOT)
port = 24000 + random.randrange(1000)
srv = subprocess.Popen(['node', 'server/server.js'], env={**os.environ, 'PORT': str(port), 'SAVE': os.path.join(tempfile.mkdtemp(), 'p.json')}, stdout=subprocess.PIPE, text=True)
srv.stdout.readline()
bad = 0
def ok(c, m):
    global bad
    print(('OK  ' if c else 'BAD ') + m)
    if not c: bad += 1
try:
    with sync_playwright() as p:
        b = p.chromium.launch_persistent_context(tempfile.mkdtemp(), executable_path='/usr/bin/google-chrome', args=['--no-sandbox'])   # not incognito: Chrome won't install from one
        pg = b.new_page(); pg.route('**/*google*/**', lambda r: r.abort())
        for u, t in (('/app/manifest.webmanifest', 'application/manifest+json'), ('/app/icon-192.png', 'image/png'), ('/app/icon-512.png', 'image/png'), ('/index.html', 'text/html')):
            r = pg.request.get(f'http://localhost:{port}{u}')
            ok(r.status == 200 and r.headers['content-type'].startswith(t), f'{u}: {r.status} {r.headers.get("content-type")}')
        ok(pg.request.get(f'http://localhost:{port}/server/server.js').status == 404, 'other files stay private')
        pg.goto(f'http://localhost:{port}/'); pg.wait_for_timeout(1500)
        cdp = pg.context.new_cdp_session(pg)
        errs = cdp.send('Page.getInstallabilityErrors')['installabilityErrors']
        ok(not errs, 'Chrome can install it: ' + str([e['errorId'] for e in errs]))
        b.close()
finally:
    srv.kill()
print('PASS' if not bad else 'FAIL'); sys.exit(1 if bad else 0)
