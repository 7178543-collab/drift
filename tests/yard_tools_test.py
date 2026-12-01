# Taylor 2026-11-30 PC list: Edit button on a fitted part, Move, Undo, Frame gone from the tray, "Blocks filled" readout.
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
    tapPart = """(t)=>{ const i=state.parts.findIndex(q=>q.t===t); sel.clear(); sel.add(i); render(); return i; }"""
    check('readout says Blocks filled, not a slot cap', pg.evaluate("document.body.innerText.includes('Blocks filled') && !document.body.innerText.includes('Slots used')"))
    check('Frame is gone from the parts tray', pg.evaluate("!document.querySelector('[data-part=\"frame\"]')"))
    check('old designs with frames still load', pg.evaluate("setDesign({hull:'corvette',parts:[['helmS',5,3],['frame',7,3]]}); const r=state.parts.some(q=>q.t==='frame'); setDesign(centred(classDesign(0))); r"))
    # Edit: light gun opens the gun yard loaded with the stock light gun; drive opens the module yard on Drive
    pg.evaluate(tapPart, 'lgun'); pg.wait_for_timeout(100)
    check('light gun popup has an Edit button', pg.locator('#pinfo [data-pi="edit"]').count() == 1)
    pg.click('#pinfo [data-pi="edit"]'); pg.wait_for_timeout(300)
    check('Edit opens the gun yard', pg.evaluate("!document.getElementById('gy-sheet').hidden"))
    pg.keyboard.press('Escape'); pg.wait_for_timeout(100)
    pg.evaluate(tapPart, 'drive'); pg.wait_for_timeout(100)
    pg.click('#pinfo [data-pi="edit"]'); pg.wait_for_timeout(300)
    check('Edit on a drive opens the module yard on Drive', pg.evaluate("!document.getElementById('my-sheet').hidden && document.getElementById('my-kind').value==='drive'"))
    pg.keyboard.press('Escape'); pg.wait_for_timeout(100)
    pg.evaluate(tapPart, 'cargo'); pg.wait_for_timeout(100)
    check('cargo hold has no Edit (no designer for it)', pg.locator('#pinfo [data-pi="edit"]').count() == 0)
    # Move: pick up the cargo pair, place it elsewhere, undo restores it
    pg.evaluate("setDesign(centred(classDesign(5))); undoStack.length=0; render()")   # Kestrel C: salvagers and spare blocks
    before = pg.evaluate("encode()")
    n0 = pg.evaluate("state.parts.filter(q=>q.t==='salv').length")
    pg.evaluate(tapPart, 'salv'); pg.click('#pinfo [data-pi="move"]'); pg.wait_for_timeout(100)
    r = pg.evaluate("({n:state.parts.filter(q=>q.t==='salv').length, sel:selected})")
    check('Move picks up the part and its mirror twin', r['n'] == n0 - 2 and r['sel'] == 'salv', json.dumps(r))
    # tap an empty block with a free mirror spot
    spot = pg.evaluate("""()=>{ const occ=occupancy(), H=HULLS[state.hull]; for(const k of Object.keys(state.blocks)){ const [x,y]=k.split(',').map(Number); const m=mirrorOf('salv',x,y,0); if(occ[y][x]===-1 && m.y!==y && fits('salv',m.x,m.y,occ,0)) return [x,y]; } }""")
    box = pg.locator('#grid').bounding_box(); cp = pg.evaluate("cellPx")
    pg.mouse.click(box['x'] + (spot[0] + 0.5) * cp, box['y'] + (spot[1] + 0.5) * cp); pg.wait_for_timeout(150)
    check('tapping puts the pair down in the new spot', pg.evaluate("state.parts.filter(q=>q.t==='salv').length") == n0 and pg.evaluate("(s)=>state.parts.some(q=>q.t==='salv'&&q.x===s[0]&&q.y===s[1])", spot), str(spot))
    pg.click('#undo'); pg.wait_for_timeout(100); pg.click('#undo'); pg.wait_for_timeout(100)
    check('two undos put it back where it was', pg.evaluate("encode()") == before)
    pg.evaluate("state.parts.pop(); render();"); pg.keyboard.press('Control+z'); pg.wait_for_timeout(100)
    check('Ctrl+Z undoes a change', pg.evaluate("encode()") == before)
    # the helm keeps its crew when moved
    pg.evaluate("setDesign(centred(classDesign(5))); const h=state.parts.find(q=>HELM.isHelm(q.t)); h.mods=['batt','armour',null,null]; render();")
    pg.evaluate(tapPart, 'helmM'); pg.click('#pinfo [data-pi="move"]')
    pg.evaluate("()=>{ const occ=occupancy(); for(const k of Object.keys(state.blocks)){ const [x,y]=k.split(',').map(Number); if(fits('helmM',x,y,occ,0)){ state.parts.push(HELM.fit(Object.assign({t:'helmM',x,y}, moving))); moving=null; render(); return; } } }")
    check('a moved helm keeps its mods', pg.evaluate("JSON.stringify(state.parts.find(q=>HELM.isHelm(q.t)).mods).includes('armour')"))
    check('no page errors', not errs, str(errs[:3]))
    b.close()
print('PASS' if ok else 'FAIL')
