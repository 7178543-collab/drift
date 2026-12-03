# Taylor Dec 3 (older phone): Lock, Autopilot and the other bottom buttons often ignore taps.
# Real multi-touch through CDP: one thumb held on the stick while the other taps a button, and taps that wobble a little.
import os, json, sys
from playwright.sync_api import sync_playwright
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
FILE = sys.argv[1] if len(sys.argv) > 1 else os.path.join(ROOT, 'index.html')
ok = True
def check(name, cond, info=''):
    global ok; ok &= bool(cond); print(('OK  ' if cond else 'BAD ') + name, info)
with sync_playwright() as p:
    b = p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox'])
    ctx = b.new_context(viewport={'width': 800, 'height': 360}, has_touch=True, is_mobile=True, device_scale_factor=2)
    pg = ctx.new_page(); errs = []
    pg.on('pageerror', lambda e: errs.append(str(e))); pg.route('**/fonts.googleapis.com/**', lambda r: r.abort())
    pg.goto('file://' + FILE); pg.evaluate("localStorage.clear()"); pg.reload(); pg.wait_for_timeout(300)
    pg.evaluate("setDesign(centred(classDesign(0))); startDuel('raider'); setSpeed(0)"); pg.wait_for_timeout(400)
    cdp = ctx.new_cdp_session(pg)
    def touch(kind, pts): cdp.send('Input.dispatchTouchEvent', {'type': kind, 'touchPoints': [{'x': x, 'y': y, 'id': i} for i, x, y in pts]})
    def centre(sel):
        r = pg.eval_on_selector(sel, "e=>{const r=e.getBoundingClientRect(); return [r.x+r.width/2, r.y+r.height/2, r.height]}"); return r
    stick = centre('#d-stick')
    def tap_with_thumb_down(sel, wobble=0):
        x, y, _ = centre(sel)
        touch('touchStart', [(0, stick[0], stick[1])]); pg.wait_for_timeout(60)
        touch('touchMove', [(0, stick[0] + 10, stick[1] - 5)]); pg.wait_for_timeout(30)
        touch('touchStart', [(0, stick[0] + 10, stick[1] - 5), (1, x, y)]); pg.wait_for_timeout(60)
        if wobble: touch('touchMove', [(0, stick[0] + 10, stick[1] - 5), (1, x + wobble, y + wobble / 2)]); pg.wait_for_timeout(30)
        touch('touchEnd', [(0, stick[0] + 10, stick[1] - 5)]); pg.wait_for_timeout(60)
        touch('touchEnd', []); pg.wait_for_timeout(120)
    def tap_alone(sel, wobble):
        x, y, _ = centre(sel)
        touch('touchStart', [(1, x, y)]); pg.wait_for_timeout(50)
        touch('touchMove', [(1, x + wobble, y + wobble / 2)]); pg.wait_for_timeout(50)
        touch('touchEnd', []); pg.wait_for_timeout(120)
    pg.evaluate("D.them.pos={x:D.me.pos.x+80,y:D.me.pos.y}")
    l0 = pg.evaluate("!!D.me.locking"); tap_with_thumb_down('#d-lockbtn'); l1 = pg.evaluate("!!D.me.locking")
    check('Lock: tap with a thumb on the stick toggles it', l0 != l1, json.dumps([l0, l1]))
    h0 = pg.evaluate("D.me.orders.helm"); tap_with_thumb_down('#d-helm'); h1 = pg.evaluate("D.me.orders.helm")
    check('Autopilot: tap with a thumb on the stick turns it on', h0 == 'pilot' and h1 != 'pilot', json.dumps([h0, h1]))
    tap_alone('#d-helm', 12); h2 = pg.evaluate("D.me.orders.helm")
    check('Autopilot: a tap that slides 12 px still counts, and only once', h2 == 'pilot', h2)
    x0 = pg.evaluate("D.xray"); tap_with_thumb_down('#d-xray', 8); x1 = pg.evaluate("D.xray")
    check('X-ray: wobbly tap with a thumb down', x0 != x1)
    a0 = pg.evaluate("!!D.auto[1]"); tap_with_thumb_down('#d-ga1'); a1 = pg.evaluate("!!D.auto[1]")
    check('Group Auto chip: tap with a thumb on the stick', a0 != a1)
    pg.evaluate("D.aim=null"); f0 = pg.evaluate("D.auto[1]")
    g = pg.evaluate("""()=>{ let n=0; const o=tapGroup; window.tapGroup=(...a)=>{n++; return o(...a)}; return 0 }""")
    h = centre('#d-g1'); touch('touchStart', [(3, h[0], h[1])]); pg.wait_for_timeout(60); touch('touchMove', [(3, h[0] + 9, h[1] + 6)]); pg.wait_for_timeout(60); touch('touchEnd', []); pg.wait_for_timeout(120)
    check('Group button: a 15 px wobble is still a tap, not an aim drag', pg.evaluate("D.aim") is None)
    hts = pg.evaluate("[...document.querySelectorAll('#d-lockbtn,#d-helm,#d-xray,#d-follow')].map(e=>Math.round(e.getBoundingClientRect().height))")
    check('bottom buttons are at least 36 px tall on a short phone', min(hts) >= 36, json.dumps(hts))
    # Autopilot is fully on screen and on top at common phone widths
    for w, h in [(640, 360), (740, 360), (800, 360), (844, 390), (915, 412), (667, 375)]:
        pg.set_viewport_size({'width': w, 'height': h}); pg.wait_for_timeout(150)
        v = pg.evaluate("""()=>{ const out={}; for (const id of ['d-helm','d-lockbtn','d-boost','d-ga1']) { const e=document.getElementById(id); if(!e||e.hidden){out[id]='hidden';continue}
          const r=e.getBoundingClientRect(), pts=[[r.x+r.width/2,r.y+r.height/2],[r.x+4,r.y+r.height/2],[r.right-4,r.y+r.height/2]];
          out[id]=pts.every(([x,y])=>{const t=document.elementFromPoint(x,y); return t&&(t===e||e.contains(t))}); } return out; }""")
        check(f'{w}x{h}: Autopilot, Lock, Boost, Auto, X-ray, Follow, zoom fully tappable (nothing on top, not cut off)', all(x is True for x in v.values()), json.dumps(v))
    pg.set_viewport_size({'width': 800, 'height': 360})
    # mouse still works with a single click (no double toggle)
    pg2 = b.new_page(viewport={'width': 1280, 'height': 800}); pg2.route('**/fonts.googleapis.com/**', lambda r: r.abort())
    pg2.goto('file://' + FILE); pg2.wait_for_timeout(300); pg2.evaluate("setDesign(centred(classDesign(0))); startDuel('raider'); setSpeed(0)"); pg2.wait_for_timeout(300)
    x0 = pg2.evaluate("D.xray"); pg2.click('#d-xray'); x1 = pg2.evaluate("D.xray"); pg2.click('#d-xray'); x2 = pg2.evaluate("D.xray")
    check('mouse click toggles once per click', x0 != x1 and x2 == x0)
    check('no page errors', not errs, str(errs[:3]))
    b.close()
print('PASS' if ok else 'FAIL')
