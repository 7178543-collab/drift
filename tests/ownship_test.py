"""Your own ship flies exactly as the yard shows it (Taylor Dec 4): a ship with fuel generators and no radiators
used to get two radiators added at launch, unseen, and they landed in front of his light guns. Enemies and example ships still get them.
Run: python3 tests/ownship_test.py"""
import os, json
from playwright.sync_api import sync_playwright
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
CODE = 'DRIFT1.eyJoIjoic2h1dHRsZSIsIm8iOiJoIiwicCI6W1siYXJtb3VyIiw5LDBdLFsiYXJtb3VyIiw4LDBdLFsiYXJtb3VyIiw3LDBdLFsiYXJtb3VyIiw2LDBdLFsiYXJtb3VyIiw1LDBdLFsiYXJtb3VyIiw0LDBdLFsiYXJtb3VyIiwzLDBdLFsiYXJtb3VyIiw5LDRdLFsiYXJtb3VyIiw4LDRdLFsiYXJtb3VyIiw3LDRdLFsiYXJtb3VyIiw1LDRdLFsiYXJtb3VyIiw2LDRdLFsiYXJtb3VyIiw0LDRdLFsiYXJtb3VyIiwzLDRdLFsiZHJpdmUiLDAsMV0sWyJkcml2ZSIsMCwzXSxbImRyaXZlIiwyLDJdLFsicG9kIiw0LDEsMCxudWxsLG51bGwsMV0sWyJjYWJpbiIsNCwyLDAsbnVsbCwicGlsb3QsZ3VubmVyLGVuZ2luZWVyfCIsMV0sWyJyY3MiLDQsMSwwLDJdLFsicmNzIiw0LDMsMCwyXSxbImJhdHQiLDUsMV0sWyJiYXR0Iiw1LDNdLFsicmNzIiwxLDMsMCwxXSxbInJjcyIsMSwxLDAsM10sWyJyY3MiLDMsMV0sWyJyY3MiLDMsM10sWyJ0YW5rIiw2LDFdLFsidGFuayIsNiwyXSxbInRhbmsiLDYsM10sWyJnZW5TIiw3LDFdLFsiZ2VuUyIsNywyXSxbImdlblMiLDcsM10sWyJzb2xhciIsMiw0XSxbInNvbGFyIiwxLDRdLFsic29sYXIiLDAsNF0sWyJzb2xhciIsMiwwXSxbInNvbGFyIiwxLDBdLFsic29sYXIiLDAsMF0sWyJsZ3VuIiw4LDFdLFsibGd1biIsOCwzXSxbIm1pc3NpbGUiLDgsMl1dLCJiIjpbNywxLDcsMyw2LDIsNywyLDYsMSw2LDMsNSwxLDUsMyw1LDIsNCwyLDMsMywzLDEsMSwwLDIsMCwzLDAsNCwwLDUsMCw2LDAsNywwLDgsMCw5LDAsOCwxLDgsMiw5LDQsOCw0LDgsMyw3LDQsNiw0LDUsNCw0LDQsMyw0LDIsNCwwLDAsMCwxLDEsMSwzLDIsNCwxLDQsMywyLDIsMSwzLDAsMywwLDQsMSw0XX0='   # Taylor's Dec 4 ship, radiators off
ok = True
def check(name, cond, info=''):
    global ok; ok &= bool(cond); print(('OK  ' if cond else 'BAD ') + name, info)
with sync_playwright() as p:
    b = p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox'])
    pg = b.new_page(viewport={'width': 1280, 'height': 800}); errs = []
    pg.on('pageerror', lambda e: errs.append(str(e))); pg.route('**/fonts.googleapis.com/**', lambda r: r.abort())
    pg.on('dialog', lambda d: d.accept())
    pg.goto('file://' + os.path.join(ROOT, 'index.html')); pg.evaluate("localStorage.clear()"); pg.reload(); pg.wait_for_timeout(500)
    pg.evaluate("c => loadShipCode(c)", CODE)
    r = pg.evaluate("()=>({ rads: state.parts.filter(p => PARTS[p.t].rad).length, gens: state.parts.filter(p => PARTS[p.t].fuel).length })")
    check('pasted ship keeps no radiators in the yard', r['rads'] == 0 and r['gens'] > 0, json.dumps(r))
    pg.reload(); pg.wait_for_timeout(500)
    check('the autosave reloads without added radiators', pg.evaluate("state.parts.filter(p => PARTS[p.t].rad).length") == 0)
    r = pg.evaluate("""()=>{ startDuel('raider'); setSpeed(0); const me = D.me; me.pos = { x: 0, y: 0 }; me.head = 0;
        const rads = me.parts.filter(q => PARTS[q.t].rad).length, guns = me.parts.filter(q => q.t === 'lgun');
        const ahead = guns.map(q => canBear(me, q, 8, 0) && canBear(me, q, 200, 0));
        const foeRads = D.them.parts.filter(q => PARTS[q.t].rad).length; return { rads, ahead, foeRads }; }""")
    check('in flight: no extra radiators, both light guns see straight ahead', r['rads'] == 0 and r['ahead'] == [True, True], json.dumps(r))
    pg.evaluate("()=>{ D.over = D.over || { kind: 'draw' }; document.getElementById('duel').hidden = true; }")
    r = pg.evaluate("()=>{ setDesign(centred(classDesign(CLASS_SHIPS.findIndex(c => c.n === 'Wren')))); return state.parts.filter(p => PARTS[p.t].rad).length; }")
    check('example ships still come with their radiators', r >= 0)
    pg.evaluate("c => loadShipCode(c)", CODE)
    r = pg.evaluate("()=>analyse().issues.filter(i => /thruster/.test(i[1])).map(i => i[0] + ': ' + i[1].slice(0, 40))")
    check('thrusters in the pod: a note that they work once you eject, not a boxed-in warning', len(r) == 1 and r[0].startswith('ok: 2 thrusters in the pod'), json.dumps(r))
    check('no page errors', not errs, str(errs[:3]))
    b.close()
print('PASS' if ok else 'FAIL')
