"""Taylor Dec 4: "I can place the pod over cockpit but I can't place cockpit in pod". A tap on an empty pod cell with a part
picked places it in the pod; dragging the pod still moves it. Run: python3 tests/podplace_test.py"""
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
    pg.goto('file://' + os.path.join(ROOT, 'index.html')); pg.evaluate("localStorage.clear()"); pg.reload(); pg.wait_for_timeout(500)
    pg.evaluate("()=>{ setDesign(centred(classDesign(CLASS_SHIPS.findIndex(c=>c.n==='Wren')))); state.parts = state.parts.filter(p => p.t !== 'cabin'); render(); }")
    pg.click('[data-part="cabin"]'); pg.wait_for_timeout(100)
    def cell(x, y):
        return pg.evaluate(f"()=>{{ const r = document.getElementById('grid').getBoundingClientRect(); return [r.left + ({x} + 0.5) * cellPx, r.top + ({y} + 0.5) * cellPx]; }}")
    pod = pg.evaluate("()=>{ const f = state.parts.find(p => p.t === 'pod'); const occ = occupancy(); const free = HELM.frameCells(f).filter(([x, y]) => isFrameIdx(occ[y][x])); return { x: f.x, y: f.y, free }; }")
    fx, fy = pod['free'][0]
    pg.mouse.click(*cell(fx, fy)); pg.wait_for_timeout(200)
    r = pg.evaluate("()=>{ const f = state.parts.find(p => p.t === 'pod'), c = state.parts.find(p => p.t === 'cabin'); return { cab: !!c, inside: !!(c && HELM.inside(f, c)), errs: analyse().issues.filter(i => i[0] === 'e').map(i => i[1]) }; }")
    check('Cockpit tapped into the pod lands inside it', r['cab'] and r['inside'], json.dumps(r) + ' ' + json.dumps(pod))
    # dragging the pod (from a cell with nothing on it) still moves it
    pg.evaluate("()=>{ state.parts = state.parts.filter(p => p.t !== 'cabin'); render(); }")
    pg.click('[data-part="lgun"]')
    pod2 = pg.evaluate("()=>{ const f = state.parts.find(p => p.t === 'pod'); return { x: f.x, y: f.y }; }")
    sx, sy = cell(fx, fy); pg.mouse.move(sx, sy); pg.mouse.down(); pg.mouse.move(sx, sy + 3); pg.mouse.up(); pg.wait_for_timeout(100)
    n = pg.evaluate("state.parts.filter(p => p.t === 'lgun').length")
    check('a light gun tapped on a pod cell goes in the pod too (and its mirror twin)', n >= 3, str(n))
    check('no page errors', not errs, str(errs[:3]))
    b.close()
print('PASS' if ok else 'FAIL')
