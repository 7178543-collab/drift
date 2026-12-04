"""Feedback button + build number: both headers have the button, the report carries
build, screen and recent errors, and Send copies when there is no share menu. (Dec 4: with "Send game info" ticked,
Send makes a bug report file instead; tests/bugreport_test.py covers that, so here the box is unticked.)
Run: python3 tests/feedback_test.py"""
import os, json
from playwright.sync_api import sync_playwright
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SHOTS = os.path.join(ROOT, 'tests', 'shots'); os.makedirs(SHOTS, exist_ok=True)
ok = True
with sync_playwright() as p:
    b = p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox'])
    for name, vp, touch in [('pc', {'width': 1280, 'height': 800}, False), ('phone', {'width': 844, 'height': 390}, True)]:
        ctx = b.new_context(viewport=vp, has_touch=touch, is_mobile=touch)
        ctx.grant_permissions(['clipboard-read', 'clipboard-write'])
        pg = ctx.new_page(); errs = []
        pg.on('pageerror', lambda e: errs.append(str(e)))
        pg.goto('file://' + os.path.join(ROOT, 'index.html')); pg.wait_for_timeout(300)
        pg.evaluate("try { delete Navigator.prototype.share } catch(_){}")
        r = {}
        r['tag'] = pg.evaluate("document.querySelector('header.top .fb-tag')?.textContent")
        r['top_btn'] = pg.locator('header.top button', has_text='Feedback').is_visible()
        pg.screenshot(path=f'{SHOTS}/fb_{name}_header.png')
        # a stray error should land in the report (not counted as a test failure)
        pg.evaluate("setTimeout(() => { throw new Error('probe error') }, 0)"); pg.wait_for_timeout(50)
        pg.click('#guns-btn'); pg.wait_for_timeout(200)
        r['guns_btn'] = pg.locator('#gy-fb').is_visible()
        pg.select_option('#gy-stock', 'rail'); pg.wait_for_timeout(100)
        pg.click('#gy-fb'); pg.wait_for_timeout(100)
        pg.fill('#fb-text', 'railgun melts too fast'); pg.uncheck('#fb-att')
        pg.screenshot(path=f'{SHOTS}/fb_{name}_sheet.png')
        pg.click('#fb-send'); pg.wait_for_timeout(200)
        r['msg'] = pg.text_content('#fb-msg')
        clip = pg.evaluate("navigator.clipboard.readText()")
        r['has'] = {k: (k in clip) for k in ['railgun melts too fast', 'build ', 'Gun designer', 'probe error']}
        errs = [e for e in errs if 'probe error' not in e]
        r['errors'] = errs
        good = r['tag'] and r['tag'] != 'dev' and r['top_btn'] and r['guns_btn'] and 'Copied' in (r['msg'] or '') and all(r['has'].values()) and not errs
        ok &= bool(good)
        print(name, json.dumps(r))
        if name == 'phone': print(clip[:400])
        ctx.close()
    b.close()
print('PASS' if ok else 'FAIL')
