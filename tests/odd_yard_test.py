# Taylor Dec 3: even and odd build areas, length and width ("an even ship like 4*6 or an odd ship like 5*6"; "Both height and width").
# Odd = one row shorter than the (even) bay. Odd width has a true centre row: Mirror copies around it and a part on it mirrors onto itself.
import os, json
from playwright.sync_api import sync_playwright
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
ok = True
def check(name, cond, info=''):
    global ok; ok &= bool(cond); print(('OK  ' if cond else 'BAD ') + name, info)
with sync_playwright() as p:
    b = p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox'])
    pg = b.new_page(viewport={'width': 900, 'height': 415}, has_touch=True, is_mobile=True); errs = []
    pg.on('pageerror', lambda e: errs.append(str(e))); pg.route('**/fonts.googleapis.com/**', lambda r: r.abort())
    pg.goto('file://' + os.path.join(ROOT, 'index.html')); pg.evaluate("localStorage.clear()"); pg.reload(); pg.wait_for_timeout(500)
    tap = """([sx,sy])=>{ const g=document.getElementById('grid'), r=g.getBoundingClientRect(), x=r.left+(sx+0.5)*cellPx, y=r.top+(sy+0.5)*cellPx;
      const ev=t=>g.dispatchEvent(new PointerEvent(t,{bubbles:true,pointerId:9,pointerType:'touch',isPrimary:true,clientX:x,clientY:y,button:0}));
      ev('pointerdown'); ev('pointerup'); }"""
    # a 6-wide stock ship can't go into a 5-wide area: refused, nothing moves
    r = pg.evaluate("()=>{ setDesign(centred(classDesign(5))); const before=encode(); document.getElementById('odd-h').click(); return {odd:state.odd, same:encode()===before, msg:document.getElementById('msg').innerText, label:document.getElementById('odd-h').textContent, base:HULLS[state.hull].h}; }")
    check('a ship too wide for the odd area is refused, and says why', r['odd'] == '' and r['same'] and 'fit' in r['msg'] and r['label'] == str(r['base']) + ' wide', json.dumps(r))
    check('the size buttons show on a phone', pg.is_visible('#odd-w') and pg.is_visible('#odd-h'))

    # empty bay: odd width gives a centre row
    pg.evaluate("()=>{ document.getElementById('clear').click(); mirrorMode=true; }")
    r = pg.evaluate("()=>{ const H=HULLS[state.hull]; document.getElementById('odd-h').click(); return {base:[H.w,H.h], yard:[yard().w,yard().h], label:document.getElementById('odd-h').textContent, odd:state.odd, msg:document.getElementById('msg').innerText}; }")
    check('Width: even -> odd makes the area one row narrower', r['yard'] == [r['base'][0], r['base'][1] - 1] and r['label'] == f"{r['base'][1] - 1} wide" and r['odd'] == 'h' and 'centre row' in r['msg'], json.dumps(r))
    W, Hh = r['yard']; mid = Hh // 2; cx = W // 2
    pg.evaluate("()=>{ document.querySelector('[data-hull]').click(); }")
    pg.evaluate(tap, [cx, mid])
    n1 = pg.evaluate("Object.keys(state.blocks).length")
    pg.evaluate(tap, [cx, mid - 1])
    r = pg.evaluate("([x,m])=>[Object.keys(state.blocks).length, isBlock(x,m-1), isBlock(x,m+1)]", [cx, mid])
    check('Mirror: a block on the centre row is one block; one row up gets its twin one row down', n1 == 1 and r == [3, True, True], json.dumps([n1, r]))
    pg.evaluate(tap, [cx + 1, mid]); pg.evaluate(tap, [cx + 1, mid - 1])
    pg.evaluate("()=>{ document.getElementById('mode-place').click(); selected='armour'; }")
    pg.evaluate(tap, [cx, mid])
    n = pg.evaluate("state.parts.filter(p=>p.t==='armour').map(p=>[p.x,p.y])")
    check('Mirror: a part on the centre row mirrors onto itself (placed once)', n == [[cx, mid]], json.dumps(n))
    pg.evaluate(tap, [cx + 1, mid - 1])
    n = sorted(pg.evaluate("state.parts.filter(p=>p.t==='armour').map(p=>[p.x,p.y])"))
    check('...and a part off it gets its twin across the centre row', n == sorted([[cx, mid], [cx + 1, mid - 1], [cx + 1, mid + 1]]), json.dumps(n))

    # length too, save code, reload
    r = pg.evaluate("()=>{ document.getElementById('odd-w').click(); return {yard:[yard().w,yard().h], odd:state.odd, label:document.getElementById('odd-w').textContent, code:decode(encode()).odd}; }")
    check('Length: even -> odd too (both at once)', r['yard'] == [W - 1, Hh] and r['odd'] == 'hw' and r['label'] == f"{W - 1} long", json.dumps(r))
    check('the save code keeps even/odd', r['code'] == 'hw')
    pg.reload(); pg.wait_for_timeout(500)
    r = pg.evaluate("()=>({odd:state.odd, yard:[yard().w,yard().h], parts:state.parts.length})")
    check('it comes back after a reload', r['odd'] == 'hw' and r['yard'] == [W - 1, Hh] and r['parts'] == 3, json.dumps(r))

    # back to even: area grows back, the ship is re-centred and nothing is lost
    r = pg.evaluate("""()=>{ const n=state.parts.length, nb=Object.keys(state.blocks).length; document.getElementById('odd-h').click(); document.getElementById('odd-w').click(); const H=HULLS[state.hull];
        const inside=state.parts.every(p=>p.x>=0&&p.y>=0&&p.x+PD(p).w<=H.w&&p.y+PD(p).h<=H.h); return {odd:state.odd, yard:[yard().w,yard().h], base:[H.w,H.h], parts:state.parts.length===n, blocks:Object.keys(state.blocks).length===nb, inside}; }""")
    check('back to even: full size again, ship kept and inside', r['odd'] == '' and r['yard'] == r['base'] and r['parts'] and r['blocks'] and r['inside'], json.dumps(r))

    # an odd-width ship flies: a single drive on the centre row pushes straight
    r = pg.evaluate("""()=>{ document.getElementById('clear').click(); document.getElementById('odd-h').click(); const H=yard(), m=(H.h-1)/2;
        for (let x=1;x<8;x++) for (let y=m-1;y<=m+1;y++) state.blocks[bkey(x,y)]=1;
        state.parts.push(HELM.fit({t:'bridge',x:6,y:m}), {t:'drive',x:1,y:m}, {t:'batt',x:3,y:m-1}, {t:'batt',x:3,y:m+1}); aimThrusters(); render();
        const fm=yardFlight(); const s=analyse(); startDuel('tug'); setSpeed(0); const ok=!!D.me && D.me.parts.length>=4; D.over={kind:'draw'}; document.getElementById('duel').hidden=true;
        return {odd:state.odd, off:+(fm.off||0).toFixed(3), drives:fm.drives.filter(q=>q.ok).length, ok, errs:s.issues.filter(i=>i[0]==='e').map(i=>i[1])}; }""")
    check('an odd-width ship with one centre drive launches and its drive pushes through the centre', r['ok'] and r['drives'] == 1 and abs(r['off']) < 0.01, json.dumps(r))
    check('no page errors', not errs, str(errs[:3]))
    b.close()
print('PASS' if ok else 'FAIL')
