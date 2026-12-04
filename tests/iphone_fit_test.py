"""Shipyard on phones held sideways (Taylor Dec 4, iPhone: "fits funny"): the page never slides sideways, and Launch and
Details are always on screen and tappable, on small and large phones. Run: python3 tests/iphone_fit_test.py"""
import os, json
from playwright.sync_api import sync_playwright
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
ok = True
def check(name, cond, info=''):
    global ok; ok &= bool(cond); print(('OK  ' if cond else 'BAD ') + name, info)
with sync_playwright() as p:
    b = p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox'])
    for dev in ['iPhone 15 landscape', 'iPhone SE landscape', 'Pixel 7 landscape', 'iPhone 15']:
        ctx = b.new_context(**p.devices[dev]); pg = ctx.new_page(); errs = []
        pg.on('pageerror', lambda e: errs.append(str(e))); pg.route('**/*google*/**', lambda r: r.abort())
        pg.goto('file://' + os.path.join(ROOT, 'index.html')); pg.evaluate("localStorage.clear(); localStorage.setItem('drift.launcher.skip','solo')"); pg.reload(); pg.wait_for_timeout(800)
        r = pg.evaluate("""()=>{ const W = innerWidth, v = id => { const e = document.getElementById(id), q = e.getBoundingClientRect(), t = document.elementFromPoint(q.left + q.width / 2, q.top + q.height / 2); return q.left >= 0 && q.right <= W && (t === e || e.contains(t)); };
            return { W, sw: document.documentElement.scrollWidth, launch: v('launch'), details: v('open-details') }; }""")
        check(dev + ': no sideways page, Launch and Details on screen', r['sw'] <= r['W'] and r['launch'] and r['details'], json.dumps(r))
        check(dev + ': no page errors', not errs, str(errs[:2]))
        ctx.close()
    b.close()
print('PASS' if ok else 'FAIL')
