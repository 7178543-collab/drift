# Minimap + radar + layout: the minimap draws, radar widens it, and on phone and PC nothing important is off screen or overlapping.
import os, json
from playwright.sync_api import sync_playwright
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
ok = True
def check(name, cond, info=''):
    global ok; ok &= bool(cond); print(('OK  ' if cond else 'BAD ') + name, info)
with sync_playwright() as p:
    b = p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox'])
    for label, (w, h, m) in {'PC': (1366, 768, False), 'phone': (844, 390, True)}.items():
        ctx = b.new_context(viewport={'width': w, 'height': h}, is_mobile=m, has_touch=m); pg = ctx.new_page(); errs = []
        pg.on('pageerror', lambda e: errs.append(str(e))); pg.route('**/fonts.googleapis.com/**', lambda r: r.abort())
        pg.goto('file://' + os.path.join(ROOT, 'index.html')); pg.evaluate("localStorage.clear()"); pg.reload(); pg.wait_for_timeout(400)
        top = pg.evaluate("(()=>{ const on = id => { const e = document.getElementById(id); if (!e.offsetParent) return true; const r = e.getBoundingClientRect(); return r.left >= 0 && r.right <= innerWidth + 1; }; return [document.documentElement.scrollWidth <= innerWidth + 1, on('launch') && on('open-details')]; })()")   # Dec 4: the bar may scroll; Launch and Details are pinned
        check(label + ': shipyard top bar fits, Launch on screen', all(top), str(top))
        pg.evaluate("startDuel('raider')"); pg.wait_for_timeout(800)
        r = pg.evaluate("""(()=>{ const c=document.getElementById('d-mini'), x=c.getContext('2d').getImageData(0,0,c.width,c.height).data; let n=0; for(let i=3;i<x.length;i+=4) if(x[i]) n++;
          const R0=miniRange(D.me); D.me.parts.push({t:'radar',x:0,y:0,alive:true}); const R1=miniRange(D.me); D.me.parts.pop();
          const box=e=>e.getBoundingClientRect(), mini=box(c), them=box(document.querySelector('.card.them')), me=box(document.querySelector('.card.me')), gauge=box(document.getElementById('d-gauge'));
          const onscreen=[...document.querySelectorAll('#d-eject:not([hidden]), #d-lockbtn, #d-boost, #d-helm, #d-flysetb')].every(e=>{const b=box(e); return b.right<=innerWidth+1&&b.bottom<=innerHeight+1&&b.left>=-1&&b.top>=-1;});
          const over=(a,b)=>a.left<b.right&&b.left<a.right&&a.top<b.bottom&&b.top<a.bottom;
          return {drawn:n>50, R0, R1, below: mini.top>=them.bottom-1 || mini.right<=them.left+1, onscreen, gaugeClear: !over(gauge, me)}; })()""")
        check(label + ': minimap draws', r['drawn'])
        check(label + ': a radar part widens it', r['R1'] > r['R0'], json.dumps(r))
        check(label + ': minimap sits under or beside the contact card (beside on short landscape phones)', r['below'])
        check(label + ': key buttons on screen', r['onscreen'])
        check(label + ': speed gauge clear of the YOU card', r['gaugeClear'])
        # Taylor 2026-12-01: the camera follows your ship from the start, big enough to read; the enemy may be off-screen (minimap shows it)
        sh = pg.evaluate("(()=>{const r=space().getBoundingClientRect(), a=worldToScreen(D.me.pos), me=document.querySelector('.card.me').getBoundingClientRect(); return {follow: D.cam.mode==='me', centred: Math.abs(a.x-(r.left+r.width/2))<40 && Math.abs(a.y-(r.top+r.height/2))<40, clear: a.x>me.right, ppt: D.cam.ppt};})()")
        check(label + ': starts following your ship, centred and readable', sh['follow'] and sh['centred'] and sh['clear'] and sh['ppt'] >= 1.5, json.dumps(sh))
        pg.click('#d-flysetb'); check(label + ': Flight button opens the sliders', pg.evaluate("!document.getElementById('d-flyset').hidden && document.getElementById('d-ab').offsetParent!==null"))
        check(label + ': no page errors', not errs, str(errs[:3]))
        ctx.close()
    b.close()
print('PASS' if ok else 'FAIL')
