"""iPhone held sideways (Taylor Dec 4: "why does it still have bars at the side?"): the page draws edge to edge
(viewport-fit=cover) and keeps buttons out of the notch with the safe-area insets. Chrome has no notch, so the test fakes
one by setting --sal/--sar (which stand in for env(safe-area-inset-*)). Run: python3 tests/notch_test.py"""
import os, json
from playwright.sync_api import sync_playwright
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
ok = True
def check(name, cond, info=''):
    global ok; ok &= bool(cond); print(('OK  ' if cond else 'BAD ') + name, info)
INSET = 47
INSIDE = """sel => { const W = innerWidth, L = %d, out = []; document.querySelectorAll(sel).forEach(e => { const r = e.getBoundingClientRect(); if (r.width && r.height && (r.left < L - 1 || r.right > W - L + 1) && getComputedStyle(e).visibility !== 'hidden') out.push((e.id || e.className || e.tagName) + ':' + Math.round(r.left) + '-' + Math.round(r.right)); }); return out.slice(0, 8); }""" % INSET
with sync_playwright() as p:
    b = p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox'])
    ctx = b.new_context(**p.devices['iPhone 15 landscape']); pg = ctx.new_page(); errs = []
    pg.on('pageerror', lambda e: errs.append(str(e))); pg.route('**/*google*/**', lambda r: r.abort())
    pg.goto('file://' + os.path.join(ROOT, 'index.html')); pg.evaluate("localStorage.clear(); localStorage.setItem('drift.launcher.skip','solo')"); pg.reload(); pg.wait_for_timeout(800)
    check('viewport-fit=cover', 'viewport-fit=cover' in pg.get_attribute('meta[name=viewport]', 'content'))
    pg.add_style_tag(content=f':root {{ --sal: {INSET}px !important; --sar: {INSET}px !important; }}'); pg.wait_for_timeout(300)
    r = pg.evaluate(INSIDE, '.top > select:first-of-type, .status > :first-child, .tray, .tools .seg, #launch, #open-details')
    check('shipyard: every button clear of the notch on both sides', not r, json.dumps(r))
    r = pg.evaluate("()=>{ const t = document.querySelector('.top').getBoundingClientRect(); return [t.left, Math.round(t.right), innerWidth]; }")
    check('shipyard: the top bar background still runs edge to edge', r[0] == 0 and r[1] == r[2], json.dumps(r))
    pg.screenshot(path=os.path.join(ROOT, 'tests/shots/notch_yard.png'))
    pg.evaluate("startDuel('raider'); setSpeed(0)"); pg.wait_for_timeout(500)
    r = pg.evaluate(INSIDE, '#d-mini, .stickbox, #d-back, #d-fire, #d-g1, #d-lock')
    check('flight: the edge controls are clear of the notch', not r, json.dumps(r))
    shot = os.path.join(ROOT, 'tests/shots/notch_flight.png'); pg.screenshot(path=shot)
    from PIL import Image
    px = Image.open(shot).convert('RGB').getpixel((10, 200))
    check('flight: the notch strip is space-coloured, not the shipyard', max(px) < 30, str(px))
    check('no page errors', not errs, str(errs[:3]))
    b.close()
print('PASS' if ok else 'FAIL')
