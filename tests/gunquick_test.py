# Gun yard sliders: calibre / barrels / length / ammo / aiming / mount build a working gun for you; painting only in Advanced.
import os, json
from playwright.sync_api import sync_playwright
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
ok = True
def check(name, cond, info=''):
    global ok; ok &= bool(cond); print(('OK  ' if cond else 'BAD ') + name, info)
with sync_playwright() as p:
    b = p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox'])
    pg = b.new_page(viewport={'width': 844, 'height': 390}, has_touch=True); errs = []
    pg.on('pageerror', lambda e: errs.append(str(e))); pg.route('**/fonts.googleapis.com/**', lambda r: r.abort())
    pg.goto('file://' + os.path.join(ROOT, 'index.html')); pg.wait_for_timeout(400)
    pg.evaluate("localStorage.removeItem('drift.gun.v1')")
    pg.evaluate("openGuns()"); pg.wait_for_timeout(300)
    check('a fresh yard opens on a working slider gun', '✓' in pg.inner_text('#gy-check') or 'Ready' in pg.inner_text('#gy-check'), pg.inner_text('#gy-check')[:80])
    check('painting tools hidden until Advanced', not pg.is_visible('#gy-pal'))
    pg.locator('#gq-n').fill('3'); pg.locator('#gq-len').fill('14'); pg.wait_for_timeout(100)
    g = pg.evaluate("()=>{const G=GUNS_TEST.state(); return [G.gun.errors, G.gun.spec && G.gun.spec.len, G.cls, G.q.n]}")
    check('moving sliders rebuilds a working gun', not g[0] and g[1] == 14 and g[3] == 3, json.dumps(g))
    r = pg.evaluate("""()=>{const T=GUNS_TEST,G=T.state();let n=0,bad=0;
      for(const type of ['slug','ap','he']) for(const cal of [1,2,3]) for(const nb of [1,2,3,4]) for(const len of [3,6,10,16]) for(const ring of [1,0]) for(const mags of [1,10,30]) {
        G.round.type=type; G.q={cal,n:nb,len,mags,fc:1,ring:!!ring}; const mx=T.qMax(); G.q.n=Math.min(nb,mx.n); G.q.len=Math.min(len,mx.len); T.quickBuild(); n++;
        if(G.gun.errors&&G.gun.errors.length){ bad++; if(!G.qBig) return 'error without the too-big note: '+G.gun.errors[0]; } }
      return [n,bad]}""")
    check('common slider settings all build (or say too big)', isinstance(r, list) and r[1] / r[0] < 0.05, json.dumps(r))
    pg.locator('#gq-cal').fill('1'); pg.locator('#gq-n').fill('2'); pg.locator('#gq-len').fill('8'); pg.wait_for_timeout(50)
    pg.fill('#gy-name', 'Slider twin'); pg.click('#gy-save'); pg.wait_for_timeout(100)
    check('Save puts the slider gun in the shipyard', pg.evaluate("()=>!!Object.values(PARTS).find(d=>d.n==='Slider twin')"))
    pg.click('#gq-adv'); check('Advanced shows the paint tools', pg.is_visible('#gy-pal'))
    check('starter guns still build', pg.evaluate("()=>GUNLIB.STARTER.every(r=>{const g=GUNLIB.buildGun(r);return !LAWS.compileLayout(g.layout,g.round).errors.length})"))
    check('no page errors', not errs, str(errs[:3]))
    b.close()
print('PASS' if ok else 'FAIL')
