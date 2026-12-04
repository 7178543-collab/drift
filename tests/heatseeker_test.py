"""Heat-seeking missile + automatic flares (Taylor Dec 4, Carson's idea).
1. The heat-seeker rack and flare launcher exist; the rack fires with no lock.
2. A heat missile chases a hot ship from far off, but a cold one only up close.
3. A ship with a flare launcher pops a flare by itself when a heat-seeker closes, and the missile goes for the flare.
Run: python3 tests/heatseeker_test.py"""
import os, json
from playwright.sync_api import sync_playwright
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
ok = True
def check(name, cond, info=''):
    global ok; ok &= bool(cond); print(('OK  ' if cond else 'BAD ') + name, info)
SETUP = """setDesign(centred(classDesign(CLASS_SHIPS.findIndex(c=>c.n==='Wren')))); startDuel('tug'); setSpeed(0);
  const me = D.me, them = D.them; me.pos = { x: 0, y: 0 }; me.vel = { x: 0, y: 0 }; me.head = 0; them.vel = { x: 0, y: 0 }; D.msl = []; D.flares = [];
  const shoot = () => { const m = { side: me.side, owner: me, x: 0, y: 0, h: 0, aim: { x: 300, y: 0 }, tgt: null, heat: true, speed: MSL.speed, fuel: 20, dmg: 1, W: WEAPON.hmsl, wt: 'hmsl', trail: [], g: 3 }; D.msl.push(m); return m; };
  const done = () => { D.over = D.over || { kind: 'draw' }; document.getElementById('duel').hidden = true; };"""
with sync_playwright() as p:
    b = p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox'])
    pg = b.new_page(viewport={'width': 1280, 'height': 800}); errs = []
    pg.on('pageerror', lambda e: errs.append(str(e))); pg.route('**/fonts.googleapis.com/**', lambda r: r.abort())
    pg.goto('file://' + os.path.join(ROOT, 'index.html')); pg.evaluate("localStorage.clear()"); pg.reload(); pg.wait_for_timeout(500)
    r = pg.evaluate("""()=>({ rack: PARTS.hmsl && PARTS.hmsl.k === 'weap' && WEAPON.hmsl.heat === true, flare: PARTS.flare && PARTS.flare.k === 'def',
        order: WEAPON_ORDER.includes('hmsl'), grp: DEF_GRP.hmsl === 3, sw: SWITCH.can('hmsl') })""")
    check('Heat-seeker rack and Flare launcher exist', all(r.values()), json.dumps(r))
    # hot vs cold at the same distance (seeker reach: 80 + 1.4 x signature)
    r = pg.evaluate("""()=>{ """ + SETUP + """
        them.pos = { x: 250, y: 0 }; them.heat = 0; them.heatRate = 0; const a = shoot(); heatSeek(a); const cold = a.tgt === them;
        them.heat = 150; them.heatRate = 10; const b2 = shoot(); heatSeek(b2); const hot = b2.tgt === them;
        them.pos = { x: 0, y: 250 }; const c = shoot(); heatSeek(c); const behind = c.tgt === them;   // out of its cone
        done(); return { cold, hot, behind }; }""")
    check('a cold ship 250 tiles off is not seen; a hot one is; one off to the side is not', not r['cold'] and r['hot'] and not r['behind'], json.dumps(r))
    # fire and forget: a heat-only group fires with no lock
    r = pg.evaluate("""()=>{ """ + SETUP + """
        me.parts.push({ t: 'hmsl', x: 6, y: 0, alive: true, hp: 20, g: 5, cd: 0 }); me.st = shipStats(me); me.battery = me.st.store; me.lock = 0; me.actT = 0;
        me.ammo = me.ammo || {}; them.pos = { x: 260, y: 0 }; them.heat = 200; them.heatRate = 12;
        for (let i = 0; i < 40; i++) combatTick();   // let switches warm up
        D.msl = []; D.volley = []; me.parts.forEach(q => { if (q.t === 'hmsl') q.cd = 0; }); me.actT = 0; me.lock = 0; fireGroup(5); stepVolley(); for (let i = 0; i < 4; i++) { stepMissiles(0.1); D.clock += 0.1; }
        const m = D.msl.find(q => q.heat); const out = { fired: !!m, chasing: !!(m && m.tgt === them), lock: me.lock || 0 }; done(); return out; }""")
    check('heat-seeker group fires with no lock and picks up the hot enemy', r['fired'] and r['chasing'] and r['lock'] < 1, json.dumps(r))
    # flares
    r = pg.evaluate("""()=>{ """ + SETUP + """
        them.parts.push({ t: 'flare', x: -6, y: 0, alive: true, hp: 10 }); them.flares = null; them.flareCd = 0;
        them.pos = { x: 200, y: 0 }; them.heat = 60; them.heatRate = 5; const m = shoot(); m.x = 80; m.y = 0;
        let popped = 0, onFlare = false, decoyed = false;
        for (let i = 0; i < 60 && !m.dead; i++) { them.heat = 60; them.heatRate = 5; stepMissiles(0.1); D.clock += 0.1;
            popped = Math.max(popped, D.flares.length); if (m.tgt && m.tgt.flare) onFlare = true; }
        decoyed = m.dead && them.parts.every(q => q.alive !== false) ;
        const out = { popped, left: them.flares, onFlare, decoyed, missileDead: !!m.dead }; done(); return out; }""")
    check('the flare launcher pops a flare by itself and the missile goes for it', r['popped'] >= 1 and r['left'] == 2 and r['onFlare'] and r['decoyed'], json.dumps(r))
    # no launcher: no flares
    r = pg.evaluate("""()=>{ """ + SETUP + """
        them.parts = them.parts.filter(q => q.t !== 'flare'); them.flares = null; them.pos = { x: 200, y: 0 }; them.heat = 60; them.heatRate = 5; const m = shoot(); m.x = 80;
        for (let i = 0; i < 10; i++) { stepMissiles(0.1); D.clock += 0.1; } const out = { flares: D.flares.length, tgt: m.tgt === them || !!m.dead }; done(); return out; }""")
    check('no launcher, no flares: the missile stays on the ship', r['flares'] == 0 and r['tgt'], json.dumps(r))
    check('no page errors', not errs, str(errs[:3]))
    b.close()
print('PASS' if ok else 'FAIL')
