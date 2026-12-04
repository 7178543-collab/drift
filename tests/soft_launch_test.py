"""Test flight anyway (Dec 3 promise, Taylor Dec 4: "cant launch ship"): when the only problems are performance ones (power short
while flying, no fuel tank, warp), Launch asks "Test flight anyway?" and flies on OK; Cancel stays in the yard. A ship with a hard
problem (no cockpit) still can't launch. Run: python3 tests/soft_launch_test.py"""
import os, json
from playwright.sync_api import sync_playwright
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
ok = True
def check(name, cond, info=''):
    global ok; ok &= bool(cond); print(('OK  ' if cond else 'BAD ') + name, info)
with sync_playwright() as p:
    b = p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox'])
    pg = b.new_page(viewport={'width': 1280, 'height': 800}); errs = []; dialogs = []
    pg.on('pageerror', lambda e: errs.append(str(e))); pg.route('**/fonts.googleapis.com/**', lambda r: r.abort())
    pg.goto('file://' + os.path.join(ROOT, 'index.html')); pg.evaluate("localStorage.clear()"); pg.reload(); pg.wait_for_timeout(500)
    # the Wren with its generators taken out: power runs short just flying (a soft problem)
    r = pg.evaluate("""()=>{ setDesign(centred(classDesign(CLASS_SHIPS.findIndex(c=>c.n==='Wren')))); state.parts = state.parts.filter(p => p.t !== 'gen' && p.t !== 'genS');
        const s = analyse(); return { errors: s.errors, hard: s.hard, msgs: s.issues.filter(i => i[0] === 'e').map(i => i[1]) }; }""")
    check('a power-short Wren has only soft problems', r['errors'] >= 1 and r['hard'] == 0, json.dumps(r))
    pg.once('dialog', lambda d: (dialogs.append(d.message), d.dismiss()))
    pg.click('#launch'); pg.wait_for_timeout(300)
    check('Launch asks "Test flight anyway?"; Cancel stays in the yard', dialogs and 'Test flight anyway?' in dialogs[-1] and pg.evaluate("document.getElementById('duel').hidden"), json.dumps(dialogs))
    pg.once('dialog', lambda d: (dialogs.append(d.message), d.accept()))
    pg.click('#launch'); pg.wait_for_timeout(300)
    check('OK opens the Launch list', not pg.evaluate("document.getElementById('duel').hidden") and pg.locator('#d-pick-list .opp').count() > 3)
    pg.click('#d-pick-list [data-opp="raider"]'); pg.wait_for_timeout(500)
    check('and the ship flies', pg.evaluate("!!D && !!D.me && !D.over && D.them && D.them.name !== D.me.name"))
    pg.evaluate("document.getElementById('duel').hidden = true; D.over = { kind: 'draw' }")
    # a hard problem: no cockpit at all
    r = pg.evaluate("""()=>{ setDesign(centred(classDesign(CLASS_SHIPS.findIndex(c=>c.n==='Wren')))); state.parts = state.parts.filter(p => !['pod','cabin','helmM','helmL'].includes(p.t)); const s = analyse(); return { errors: s.errors, hard: s.hard }; }""")
    n = len(dialogs); pg.click('#launch'); pg.wait_for_timeout(300)
    check('a hard problem still blocks Launch with no question', r['hard'] >= 1 and len(dialogs) == n and pg.evaluate("document.getElementById('duel').hidden"), json.dumps(r))
    check('no page errors', not errs, str(errs[:3]))
    b.close()
print('PASS' if ok else 'FAIL')
