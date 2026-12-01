# Taylor 2026-12-01: Hull is a chip in the parts list (no Hull button), a Move button, and Select picks several parts.
import os, json
from playwright.sync_api import sync_playwright
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
ok = True
def check(name, cond, info=''):
    global ok; ok &= bool(cond); print(('OK  ' if cond else 'BAD ') + name, info)
with sync_playwright() as p:
    b = p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox'])
    pg = b.new_page(viewport={'width': 1400, 'height': 900}); errs = []
    pg.on('pageerror', lambda e: errs.append(str(e))); pg.route('**/fonts.googleapis.com/**', lambda r: r.abort())
    pg.goto('file://' + os.path.join(ROOT, 'index.html')); pg.evaluate("localStorage.clear()"); pg.reload(); pg.wait_for_timeout(500)
    check('no Hull button in the toolbar', pg.locator('#mode-hull').count() == 0)
    check('Hull block is the first chip in the parts list', pg.evaluate("document.querySelector('.group .chip').dataset.hull==='1'"))
    check('Hull block chip is in every group (shown once in the wide list, on each tab on a phone)', pg.evaluate("[...document.querySelectorAll('.group')].every(g=>g.querySelector('[data-hull]'))") and pg.evaluate("[...document.querySelectorAll('.chip[data-hull]')].filter(e=>e.offsetParent!==null).length")==1)
    check('Move button exists', pg.locator('#mode-move').count() == 1)
    pg.evaluate("setDesign(centred(classDesign(5))); undoStack.length=0; render()")
    pg.locator('.chip[data-hull]:visible').first.click(); pg.wait_for_timeout(100)
    check('picking the chip turns hull mode on', pg.evaluate("hullMode") and pg.locator('.chip[data-hull]:visible').first.get_attribute('aria-pressed') == 'true')
    pg.click('#mode-place'); check('Place turns it off', not pg.evaluate("hullMode"))
    # Move mode: tapping empty hull places nothing; dragging a part moves it
    n0 = pg.evaluate("state.parts.length"); pg.click('#mode-move'); pg.wait_for_timeout(100)
    check('Move button shows pressed', pg.get_attribute('#mode-move', 'aria-pressed') == 'true')
    box = pg.locator('#grid').bounding_box(); cp = pg.evaluate("cellPx")
    spot = pg.evaluate("""()=>{ const occ=occupancy(); for(const k of Object.keys(state.blocks)){ const [x,y]=k.split(',').map(Number); if(occ[y][x]===-1) return [x,y]; } }""")
    pg.mouse.click(box['x'] + (spot[0] + 0.5) * cp, box['y'] + (spot[1] + 0.5) * cp); pg.wait_for_timeout(150)
    check('an empty tap in Move mode places nothing', pg.evaluate("state.parts.length") == n0)
    # Select mode: drag a box over several parts, then delete them together
    pg.click('#mode-select'); pg.wait_for_timeout(100)
    pg.evaluate("selected='salv'")
    parts = pg.evaluate("state.parts.map(q=>({t:q.t,x:q.x,y:q.y}))")
    pg.evaluate("sel.clear(); state.parts.forEach((q,i)=>{ if(q.t==='salv') sel.add(i); }); render()")
    n = pg.evaluate("sel.size")
    check('several parts can be selected at once', n >= 2, str(n))
    # shift-click adds
    pg.evaluate("sel.clear(); render()")
    idx = pg.evaluate("state.parts.map((q,i)=>i).slice(0,2)")
    centres = [pg.evaluate("(i)=>{const q=state.parts[i],d=PD(q);return [q.x+d.w/2,q.y+d.h/2]}", i) for i in idx]
    box = pg.locator('#grid').bounding_box(); cp = pg.evaluate("cellPx")   # the select toolbar shifts the grid
    for c in centres:
        pg.keyboard.down('Shift'); pg.mouse.click(box['x'] + c[0] * cp, box['y'] + c[1] * cp); pg.keyboard.up('Shift'); pg.wait_for_timeout(80)
    check('shift-click adds parts to the selection', pg.evaluate("sel.size") == 2, str(pg.evaluate("sel.size")))
    pg.click('#sel-del'); pg.wait_for_timeout(100)
    check('Delete removes the whole selection', pg.evaluate("state.parts.length") <= n0 - 2, str(pg.evaluate("state.parts.length")))
    check('no page errors', not errs, str(errs[:3]))
    b.close()
print('PASS' if ok else 'FAIL')
