"""Batch 4: starter ships. Slot caps about 50% of the grid; Scout, Hauler and Warship are spaceworthy and
fly at their size; a fresh game opens on the Scout; repair drones patch damage; large shields count.
Run: python3 tests/starters_test.py"""
import os, json
from playwright.sync_api import sync_playwright
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
ok = True
def check(name, cond, info=''):
    global ok
    ok &= bool(cond); print(('OK  ' if cond else 'BAD ') + name, info)
with sync_playwright() as p:
    b = p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox'])
    pg = b.new_page(viewport={'width': 1280, 'height': 800}); errs = []
    pg.on('pageerror', lambda e: errs.append(str(e))); pg.route('**/fonts.googleapis.com/**', lambda r: r.abort())
    pg.goto('file://' + os.path.join(ROOT, 'index.html')); pg.wait_for_timeout(400)
    pg.evaluate("localStorage.clear()"); pg.reload(); pg.wait_for_timeout(400)
    check('fresh game opens on the Wren (Dec 3)', pg.evaluate("Object.keys(state.blocks).length===heatFit(classDesign(CLASS_SHIPS.findIndex(c=>c.n==='Wren'))).blocks.length && state.parts.some(p=>p.t==='pod')"))
    caps = pg.evaluate("Object.entries(HULLS).filter(([k])=>!['bay','space'].includes(k)).map(([,h])=>+(h.slots/(h.w*h.h)).toFixed(2))")
    check('slot caps are 45-55% of the grid', all(0.45 <= c <= 0.55 for c in caps), str(caps))
    st = pg.evaluate("""()=>['scout','hauler','warship'].map(k=>{ setDesign(centred(FIXTURES[k].f())); const s=analyse(), c=s.fm.caps;
        return {k, hull:state.hull, errors:s.errors, used:s.used, slots:s.slots, turn:+c.turn.toFixed(2), acc:+c.driveAcc.toFixed(1), off:+s.fm.off.toFixed(2)}; })""")
    for s in st: check(s['k'] + ' is spaceworthy and centred', s['errors'] == 0 and abs(s['off']) < 0.5, json.dumps(s))
    t = {s['k']: s for s in st}
    check('scooter → truck → train: each turns slower than the last', t['scout']['turn'] > t['hauler']['turn'] > t['warship']['turn'])
    # block hulls: room to grow = lay a mirrored pair of blocks on the flank and fit a gun pair there, nothing removed
    g = pg.evaluate("""()=>{ setDesign(centred(FIXTURES.scout.f())); mirrorMode=true; const H=HULLS[state.hull], n=state.parts.length;
      for (let x=H.w-1;x>=0;x--) for (let y=0;y<H.h/2-1;y++) if(!isBlock(x,y) && (isBlock(x,y+1)||isBlock(x-1,y))) { paintBlocks(new Set([bkey(x,y)]), true); selected='lgun';
        if (fits('lgun',x,y,occupancy(),0)) { state.parts.push({t:'lgun',x,y}); placeTwin('lgun',x,y,0); render(); return [state.parts.length-n, analyse().errors]; } }
      return null }""")
    check('Scout can grow: a mirrored block pair takes a gun pair, nothing removed', g and g[0] == 2 and g[1] == 0, json.dumps(g))
    r = pg.evaluate("""()=>{ setDesign(FIXTURES.warship.f()); startDuel('scout'); setSpeed(0);
        const me=D.me, sh=me.st.shieldMax, p=me.parts.find(q=>q.t==='armour'); p.hp=p.max/4; const h0=p.hp; combatTick();
        return {shield:sh, drones:me.st.drones, healed:p.hp-h0}; }""")
    check('large shields count', r['shield'] >= 8 * 200, json.dumps(r))
    check('repair drones patch damage', r['drones'] == 4 and r['healed'] > 0)
    odd = pg.evaluate("[...Object.entries(HULLS).filter(([k,h])=>h.h%2).map(([k])=>k), ...Object.entries(PARTS).filter(([k,d])=>k!=='pod'&&k!=='cabin'&&(d.w>1||d.h>1)&&(d.w%2||d.h%2)).map(([k])=>k)]")
    check('hulls are even height; parts bigger than 1x1 are even (the pod 3x2 and cockpit 1x2 turn to fit odd bays)', not odd, str(odd))
    check('no errors', not errs, str(errs[:3]))
    b.close()
print('PASS' if ok else 'FAIL')
