# Cargo hold panel during salvage: see what you carry, drop what you don't want to free room.
import os, json
from playwright.sync_api import sync_playwright
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
ok = True
def check(name, cond, info=''):
    global ok; ok &= bool(cond); print(('OK  ' if cond else 'BAD ') + name, info)
with sync_playwright() as p:
    b = p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox'])
    pg = b.new_page(viewport={'width': 844, 'height': 390}, device_scale_factor=2, has_touch=True); errs = []
    pg.on('pageerror', lambda e: errs.append(str(e))); pg.route('**/fonts.googleapis.com/**', lambda r: r.abort())
    pg.goto('file://' + os.path.join(ROOT, 'index.html')); pg.wait_for_timeout(400)
    r = pg.evaluate("""()=>{ localStorage.removeItem('drift.salvage'); setDesign(centred(FIXTURES.hauler.f())); startDuel('waspnest'); setSpeed(0);
      const me=D.me, w=D.them; const out={hiddenBefore:document.getElementById('d-hold').hidden};
      me.orders.helm='pilot'; w.dead=true; w.vel={x:0,y:0}; me.vel={x:0,y:0}; me.pos={x:w.pos.x-w.radius-4,y:w.pos.y};
      for(let i=0;i<40;i++) combatTick();
      out.shown=!document.getElementById('d-hold').hidden; out.label=document.getElementById('d-hold').textContent; out.hold=D.salv.hold.slice(); out.used=D.salv.used; return out; }""")
    check('Hold button appears in salvage with used/cap', r['hiddenBefore'] and r['shown'] and r['label'].startswith('Hold ') and str(r['used']) in r['label'], json.dumps(r))
    pg.click('#d-hold'); pg.wait_for_timeout(150)
    txt = pg.inner_text('#d-holdp')
    check('panel lists what you carry', 'CARGO HOLD' in txt and pg.locator('#d-holdp [data-drop]').count() > 0, txt[:200])
    pg.screenshot(path='/tmp/hold.png')
    t = pg.get_attribute('#d-holdp [data-drop]', 'data-drop')
    before = pg.evaluate("({n:D.salv.hold.length, used:D.salv.used})")
    pg.click('#d-holdp [data-drop]'); pg.wait_for_timeout(100)
    after = pg.evaluate("({n:D.salv.hold.length, used:D.salv.used, label:document.getElementById('d-hold').textContent})")
    check('Drop throws one overboard and frees its room', after['n'] == before['n'] - 1 and after['used'] < before['used'] and str(after['used']) in after['label'], json.dumps([t, before, after]))
    pg.evaluate("D.me.pos={...D.home}; combatTick();")
    st = pg.evaluate("salvStore()")
    check('the dropped part is not banked', sum(st.values()) == after['n'], json.dumps(st))
    check('Hold button hides after the fight', pg.evaluate("document.getElementById('d-hold').hidden && document.getElementById('d-holdp').hidden"))
    check('no page errors', not errs, str(errs[:3]))
    b.close()
print('PASS' if ok else 'FAIL')
