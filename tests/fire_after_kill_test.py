# Taylor Dec 3 (Duel vs Shrike, enemy a wreck): "once the one enemy is dead the weapons stop working".
# Aimed shots spent ammo and heat but never left the gun once the target was dead.
import os, json
from playwright.sync_api import sync_playwright
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
ok = True
def check(name, cond, info=''):
    global ok; ok &= bool(cond); print(('OK  ' if cond else 'BAD ') + name, info)
with sync_playwright() as p:
    b = p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox'])
    pg = b.new_page(viewport={'width': 1280, 'height': 800}); errs = []
    pg.on('pageerror', lambda e: errs.append(str(e))); pg.route('**/*google*/**', lambda r: r.abort())
    pg.goto('file://' + os.path.join(ROOT, 'index.html')); pg.wait_for_timeout(400)
    r = pg.evaluate("""()=>{ setDesign(centred(FIXTURES.scout.f())); startDuel('needle'); setSpeed(0);
        const me=D.me, tg=D.them; me.orders.helm='pilot'; tg.pos={x:me.pos.x+120,y:me.pos.y}; tg.vel={x:0,y:0}; tg.dead=true;
        const g=me.parts.find(p=>WEAPON_ORDER.includes(p.t)).g; me.battery=1e4; me.actT=0; me.ammo=500;
        const a0=me.ammo, n0=D.shots.length, m0=(D.msl||[]).length;
        fireGroup(g,{x:me.pos.x+100,y:me.pos.y});   /* ahead: the nose gun can see it (Dec 3 line of fire) */ for(let i=0;i<40;i++){ D.clock+=0.05; stepVolley(); }
        const out={g, spent:a0-me.ammo, shots:D.shots.length-n0+(D.msl||[]).length-m0}; D.over={kind:'draw'}; return out; }""")
    check('an aimed group still fires after the enemy is dead', r['shots'] > 0, json.dumps(r))
    check('every round paid for leaves the gun', r['spent'] > 0 and r['shots'] >= 1, json.dumps(r))
    # Taylor Dec 3: G1 went to x0 and he didn't notice; the heat and ammo numbers were cut off on his phone
    pg.set_viewport_size({'width': 900, 'height': 415})
    r = pg.evaluate("""()=>{ setDesign(centred(classDesign(1))); startDuel('raider'); setSpeed(0); D.me.heat=317; D.me.ammo=32;
        D.me.parts.filter(q=>q.g===1&&WEAPON[q.t]).forEach(q=>q.alive=false); renderHud(); renderOrders();
        const cut=[...document.querySelectorAll('.card.me .mbar')].filter(e=>!e.hidden).map(e=>e.querySelector('b')).filter(b=>b.scrollWidth>b.clientWidth+1).map(b=>b.textContent);
        const g1=dEl('d-g1'), heat=dEl('d-heat'); const o={cut, g1:g1.textContent, lost:g1.classList.contains('lost'), hot:heat.classList.contains('hot'), anim:getComputedStyle(heat.querySelector('.tr')).animationName};
        D.over={kind:'draw'}; return o; }""")
    check('no readout on your ship card is cut off on a phone', not r['cut'], json.dumps(r))
    check('a group with every gun gone says so and greys out', r['lost'] and 'lost' in r['g1'], json.dumps(r))
    check('running hot: the Heat row pulses', r['hot'] and r['anim'] == 'heatPulse', json.dumps(r))
    check('no page errors', not errs, str(errs[:3]))
    b.close()
print('PASS' if ok else 'FAIL')
