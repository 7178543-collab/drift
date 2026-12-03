# Taylor Dec 3: a page of reported bugs and fixes (dev log), on GitHub Pages and Drive. Built by tools/devlog.py from docs/devlog.md.
import os, json, subprocess, sys
from playwright.sync_api import sync_playwright
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
ok = True
def check(name, cond, info=''):
    global ok; ok &= bool(cond); print(('OK  ' if cond else 'BAD ') + name, info)
r = subprocess.run([sys.executable, os.path.join(ROOT, 'tools', 'devlog.py')], capture_output=True, text=True)
check('devlog.py builds from docs/devlog.md', r.returncode == 0, r.stdout + r.stderr)
txt = open(os.path.join(ROOT, 'out-testers', 'DRIFT-devlog.txt'), encoding='utf-8').read()
check('Drive text copy has the link and entries', 'devlog.html' in txt and '[FIXED]' in txt)
with sync_playwright() as p:
    b = p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox']); errs = []
    for w, h in [(390, 844), (844, 390), (1280, 800)]:
        pg = b.new_page(viewport={'width': w, 'height': h}); pg.on('pageerror', lambda e: errs.append(str(e)))
        pg.goto('file://' + os.path.join(ROOT, 'devlog.html')); pg.wait_for_timeout(200)
        check(f'{w}x{h}: no sideways scroll', pg.evaluate("document.documentElement.scrollWidth <= innerWidth + 1"))
        if w == 390:
            n = pg.evaluate("document.querySelectorAll('.e:not([hidden])').length")
            pg.click('button[data-f="open"]'); no = pg.evaluate("[...document.querySelectorAll('.e:not([hidden]) .pill')].map(e=>e.textContent)")
            pg.click('button[data-f="fixed"]'); nf = pg.evaluate("[...document.querySelectorAll('.e:not([hidden]) .pill')].map(e=>e.textContent)")
            pg.click('button[data-f="all"]'); pg.fill('#q', 'iphone'); nq = pg.evaluate("document.querySelectorAll('.e:not([hidden])').length")
            pg.fill('#q', 'zzzz'); none = pg.is_visible('#none')
            check('All shows every entry; Open and Fixed filter by status', n > 20 and no and all(x in ('Open', 'Watching') for x in no) and nf and all(x == 'Fixed' for x in nf), json.dumps([n, len(no), len(nf)]))
            check('search narrows the list and says when nothing matches', 0 < nq < n and none, str(nq))
        pg.close()
    g = b.new_page(viewport={'width': 1280, 'height': 800}); g.route('**/fonts.googleapis.com/**', lambda r: r.abort())
    g.goto('file://' + os.path.join(ROOT, 'index.html') + '?menu=1'); g.wait_for_timeout(300)
    check('start screen links to Bugs & fixes', g.is_visible('#lc-devlog') and g.get_attribute('#lc-devlog', 'href').endswith('/devlog.html'))
    check('no page errors', not errs, str(errs[:3]))
    b.close()
print('PASS' if ok else 'FAIL')
