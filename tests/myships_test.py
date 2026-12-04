"""Named ship saves in the shipyard (Taylor Dec 4: "How do I save a ship").
My ships menu: Save as new, Save over the loaded ship, load, delete; survives a reload; the header fits on a phone.
Run: python3 tests/myships_test.py"""
import os, json
from playwright.sync_api import sync_playwright
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SHOTS = os.path.join(ROOT, 'tests', 'shots'); os.makedirs(SHOTS, exist_ok=True)
ok = True
def check(name, cond, info=''):
    global ok; ok &= bool(cond); print(('OK  ' if cond else 'BAD ') + name, info)
with sync_playwright() as p:
    b = p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox'])
    for name, vp, touch in [('pc', {'width': 1280, 'height': 800}, False), ('phone', {'width': 390, 'height': 844}, True)]:
        ctx = b.new_context(viewport=vp, has_touch=touch, is_mobile=touch); pg = ctx.new_page(); errs = []
        pg.on('pageerror', lambda e: errs.append(str(e))); pg.route('**/fonts.googleapis.com/**', lambda r: r.abort())
        answers = []
        pg.on('dialog', lambda d: d.accept(answers.pop(0)) if d.type == 'prompt' and answers else d.accept())
        pg.goto('file://' + os.path.join(ROOT, 'index.html')); pg.evaluate("localStorage.clear()"); pg.reload(); pg.wait_for_timeout(500)
        print('--', name)
        check('My ships menu is there', pg.locator('#myships').is_visible())
        answers.append('Taylor One')
        pg.select_option('#myships', '__new'); pg.wait_for_timeout(200)
        r = pg.evaluate("()=>({ l: JSON.parse(localStorage.getItem('drift.ships')), cur: localStorage.getItem('drift.ships.cur'), code: encode() })")
        check('Save as new stores the ship under its name', len(r['l']) == 1 and r['l'][0]['n'] == 'Taylor One' and r['l'][0]['code'] == r['code'] and r['cur'] == r['l'][0]['id'], json.dumps(r)[:200])
        first = r['code']; id1 = r['l'][0]['id']
        # change the ship, then save as a second ship (same name gets a number)
        pg.evaluate("()=>{ clearHull(); }")
        pg.evaluate("setDesign(centred(classDesign(0)))")
        answers.append('Taylor One')
        pg.select_option('#myships', '__new'); pg.wait_for_timeout(200)
        r = pg.evaluate("()=>JSON.parse(localStorage.getItem('drift.ships')).map(x => x.n)")
        check('a taken name gets a number', r == ['Taylor One', 'Taylor One 2'], json.dumps(r))
        second = pg.evaluate("encode()")
        check('the two ships differ', second != first)
        # load the first (current is saved, so no question)
        pg.select_option('#myships', id1); pg.wait_for_timeout(200)
        check('loading puts the first ship back on the grid', pg.evaluate("encode()") == first and pg.evaluate("localStorage.getItem('drift.ships.cur')") == id1)
        # change it and Save over it
        pg.evaluate("()=>{ state.parts.pop(); render(); }"); changed = pg.evaluate("encode()")
        pg.evaluate("fillMyShips()")
        check('the menu shows (changed)', '(changed)' in pg.evaluate("document.querySelector('#myships option').textContent"))
        pg.select_option('#myships', '__save'); pg.wait_for_timeout(200)
        r = pg.evaluate("()=>JSON.parse(localStorage.getItem('drift.ships'))")
        check('Save writes over the loaded ship only', r[0]['code'] == changed and r[1]['code'] == second and len(r) == 2)
        # survives a reload
        pg.reload(); pg.wait_for_timeout(500)
        r = pg.evaluate("()=>({ n: myShips().length, label: document.querySelector('#myships option').textContent, grid: encode() })")
        check('saves survive a reload, and the menu names the loaded ship', r['n'] == 2 and 'Taylor One' in r['label'] and r['grid'] == changed, json.dumps(r)[:200])
        # loading an example detaches it, so Save can't overwrite a saved ship with the example
        pg.evaluate("()=>{ const s = document.getElementById('preset'); fillPresets(); s.value = s.options[1].value; s.dispatchEvent(new Event('change')); }")
        check('an example ship is not tied to a saved ship', pg.evaluate("!localStorage.getItem('drift.ships.cur') && ![...document.querySelectorAll('#myships option')].some(o => o.value === '__save')"))
        # delete
        pg.select_option('#myships', id1); pg.wait_for_timeout(200)
        pg.select_option('#myships', '__del'); pg.wait_for_timeout(200)
        check('Delete removes it', pg.evaluate("myShips().map(x => x.n).join()") == 'Taylor One 2')
        # ship code: copy gives a DRIFT1 code, pasting it (with chat text round it) loads that ship
        r = pg.evaluate("""()=>{ const a = encode(); const c = copyShipCode(); setDesign(centred(classDesign(0))); const b = encode();
            const ok = loadShipCode('here it is: ' + c + ' thanks'); const bad = loadShipCode('hello'); return { same: c === a, ok, back: encode() === a, changed: a !== b, bad }; }""")
        check('Copy ship code / Load ship code round trip', r['same'] and r['ok'] and r['back'] and r['changed'] and not r['bad'], json.dumps(r))
        # header fits
        r = pg.evaluate("()=>({ sw: document.documentElement.scrollWidth, w: innerWidth, r: Math.round(document.getElementById('myships').getBoundingClientRect().right) })")
        check('header fits the screen', r['sw'] <= r['w'] and r['r'] <= r['w'], json.dumps(r))
        pg.screenshot(path=f'{SHOTS}/myships_{name}.png')
        check('no page errors', not errs, str(errs[:3]))
        ctx.close()
    b.close()
print('PASS' if ok else 'FAIL')
