"""Gun designer Save / Save as new (Taylor Dec 4; Carson asked for more than one custom gun and kept overwriting).
Save updates the gun you loaded; Save as new adds another (a taken name gets a number). Each saved gun is its own shipyard part.
Run: python3 tests/gunsave_test.py"""
import os, json
from playwright.sync_api import sync_playwright
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
ok = True
def check(name, cond, info=''):
    global ok; ok &= bool(cond); print(('OK  ' if cond else 'BAD ') + name, info)
names = "() => ({ lib: JSON.parse(localStorage.getItem('drift.guns') || '[]').map(g => g.name), parts: Object.values(PARTS).filter(p => p.custom).map(p => p.n) })"
with sync_playwright() as p:
    b = p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox'])
    for vp in [{'width': 1280, 'height': 800}, {'width': 844, 'height': 390}]:
        pg = b.new_page(viewport=vp); errs = []; pg.on('pageerror', lambda e: errs.append(str(e)))
        pg.goto('file://' + ROOT + '/index.html'); pg.evaluate("localStorage.clear()"); pg.reload(); pg.wait_for_timeout(500)
        pg.evaluate("try { LAUNCHER.close() } catch (_) {}")
        pg.click('#guns-btn'); pg.wait_for_timeout(300)
        check(str(vp['width']) + ': Save and Save as new are both on screen', pg.locator('#gy-save').is_visible() and pg.locator('#gy-saveas').is_visible())
        pg.fill('#gy-name', 'Fast'); pg.click('#gy-save'); pg.wait_for_timeout(150)
        pg.select_option('#gy-stock', 'rail'); pg.wait_for_timeout(100)
        pg.fill('#gy-name', 'Slow'); pg.click('#gy-saveas'); pg.wait_for_timeout(150)
        pg.click('#gy-save'); pg.wait_for_timeout(150)                     # Save again: updates Slow, no new gun
        pg.click('#gy-saveas'); pg.wait_for_timeout(150)                   # Save as new with a taken name: Slow 2
        r = pg.evaluate(names)
        mine = [n for n in r['lib'] if n in ('Fast', 'Slow', 'Slow 2')]
        check('two different guns saved, Save updates in place, Save as new numbers the name', mine == ['Fast', 'Slow', 'Slow 2'], json.dumps(r['lib']))
        check('each saved gun is its own shipyard part', all(n in r['parts'] for n in ['Fast', 'Slow', 'Slow 2']), json.dumps(r['parts']))
        pg.select_option('#gy-lib', label='Fast') if pg.locator('#gy-lib option', has_text='Fast').count() else None
        pg.wait_for_timeout(100); pg.fill('#gy-name', 'Faster'); pg.click('#gy-save'); pg.wait_for_timeout(150)
        r = pg.evaluate(names)
        check('Save after renaming a loaded gun renames it (no copy)', 'Faster' in r['lib'] and 'Fast' not in r['lib'] and len([n for n in r['lib'] if n.startswith('Slow')]) == 2, json.dumps(r['lib']))
        check('no page errors', not errs, str(errs[:3]))
        pg.close()
    b.close()
print('PASS' if ok else 'FAIL')
