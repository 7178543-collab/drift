# Launcher (Taylor Dec 1): start screen with Solo and Online, Help, what's new, skip. Automated browsers skip it unless ?menu=1.
import os, json
from playwright.sync_api import sync_playwright
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
ok = True
def check(name, cond, info=''):
    global ok; ok &= bool(cond); print(('OK  ' if cond else 'BAD ') + name, info)
with sync_playwright() as p:
    b = p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox'])
    pg = b.new_page(viewport={'width': 1280, 'height': 800}); errs = []
    pg.on('pageerror', lambda e: errs.append(str(e))); pg.route('**/fonts.googleapis.com/**', lambda r: r.abort())
    url = 'file://' + os.path.join(ROOT, 'index.html')
    pg.goto(url); pg.evaluate("localStorage.clear()"); pg.reload(); pg.wait_for_timeout(300)
    check('automation skips the launcher', not pg.evaluate("document.getElementById('launcher')&&document.getElementById('launcher').classList.contains('on')"))
    pg.goto(url + '?menu=1'); pg.wait_for_timeout(300)
    check('a downloaded copy (file://) has Online switched off', pg.evaluate("document.getElementById('lc-online').disabled"))
    pg.goto(url + '?menu=1&online=1'); pg.wait_for_timeout(300)
    check('?menu=1 shows it with Solo and Online', pg.is_visible('#lc-solo') and pg.is_visible('#lc-online'))
    check('Help link and What is new', pg.get_attribute('#lc-help', 'href').startswith('help.html') and pg.is_visible('#lc-notes-btn'))
    pg.click('#lc-notes-btn'); check('patch notes open', pg.is_visible('#lc-notes'))
    pg.click('#lc-solo'); pg.wait_for_timeout(200)
    check('Solo closes it, hides the Online button, remembers', not pg.is_visible('#launcher') and not pg.is_visible('#net-btn') and pg.evaluate("LAUNCHER.mode()") == 'solo')
    pg.click('#menu-btn'); pg.wait_for_timeout(100); check('Menu button brings it back', pg.is_visible('#lc-solo'))
    pg.click('#lc-online'); pg.wait_for_timeout(300)
    check('Online shows the Online button and opens the server panel', pg.is_visible('#net-btn') and pg.evaluate("document.querySelector('.net-back').classList.contains('on')") and pg.evaluate("LAUNCHER.mode()") == 'online')
    pg.evaluate("NET.close()")
    pg.goto(url + '?menu=1'); pg.wait_for_timeout(200); pg.check('#lc-skip'); pg.click('#lc-solo')
    pg.reload(); pg.wait_for_timeout(300)
    check('skip + saved mode: solo, no Online button', pg.evaluate("LAUNCHER.mode()") == 'solo' and not pg.is_visible('#net-btn'))
    # phone: no Menu button in the bar; Main menu lives in the Feedback box
    pg.set_viewport_size({'width': 844, 'height': 390}); pg.goto(url); pg.wait_for_timeout(300)
    check('phone bar has no Menu button', pg.query_selector('#menu-btn') is None)
    pg.evaluate("FEEDBACK.open()"); pg.click('#fb-menu'); pg.wait_for_timeout(100); check('Feedback box Main menu opens the launcher', pg.is_visible('#lc-solo'))
    check('no page errors', not errs, str(errs)); b.close()
print('PASS' if ok else 'FAIL')
