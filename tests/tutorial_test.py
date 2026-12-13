"""Tutorial (Taylor Dec 4): the Wren loop, one card at a time.
Start screen -> yard card -> Launch -> fly -> mine -> Raider (a loss retries the step) -> salvage -> home and bank
-> refit (the swap is detected) -> fly again -> finish with Career on. Screenshots go to tests/shots/tut_*.png.
Run: python3 tests/tutorial_test.py"""
import os, json
from playwright.sync_api import sync_playwright
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SHOTS = os.path.join(ROOT, 'tests', 'shots'); os.makedirs(SHOTS, exist_ok=True)
ok = True
def check(name, cond, info=''):
    global ok; ok &= bool(cond); print(('OK  ' if cond else 'BAD ') + name, info)
STEP = "TUT.step()"
# is the tutorial card on top of this button?
COVERS = "id => { const e = document.querySelector(id), r = e.getBoundingClientRect(); return [[.5,.5],[.15,.2],[.85,.8],[.5,.1],[.5,.9]].some(([x,y]) => { const t = document.elementFromPoint(r.left + r.width * x, r.top + r.height * y); return !!(t && t.closest('.tut-card')); }); }"
# is the ring centred on this button? (centres don't move with the ring's pulse)
RING_ON = "id => { const e = document.querySelector(id), t = document.querySelector('.tut-ring'); if (!e || getComputedStyle(t).display === 'none') return false; const a = t.getBoundingClientRect(), b = e.getBoundingClientRect(); return b.width > 0 && Math.abs(a.left + a.width / 2 - b.left - b.width / 2) < 3 && Math.abs(a.top + a.height / 2 - b.top - b.height / 2) < 3; }"
TICKS = "n => { for (let i = 0; i < n && !D.over; i++) combatTick(); return TUT.step(); }"
with sync_playwright() as p:
    b = p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox'])
    for name, vp, touch in [('pc', {'width': 1280, 'height': 800}, False), ('phone', {'width': 844, 'height': 390}, True), ('small phone', {'width': 667, 'height': 342}, True)]:
        ctx = b.new_context(viewport=vp, has_touch=touch, is_mobile=touch)
        pg = ctx.new_page(); errs = []
        pg.on('pageerror', lambda e: errs.append(str(e)))
        pg.route('**/fonts.googleapis.com/**', lambda r: r.abort())
        pg.goto('file://' + os.path.join(ROOT, 'index.html') + '?menu=1'); pg.evaluate("localStorage.clear()"); pg.reload(); pg.wait_for_timeout(500)
        print('--', name)
        # start screen -> tutorial
        pg.click('#lc-first'); pg.wait_for_timeout(100)
        check('start screen offers the tutorial', 'tutorial' in pg.text_content('#lc-fly').lower())
        pg.click('#lc-fly'); pg.wait_for_timeout(400)
        r = pg.evaluate("""()=>({ step: TUT.step(), card: document.querySelector('.tut-card.on')?.innerText || '', ring: getComputedStyle(document.querySelector('.tut-ring')).display,
            wren: state.parts.filter(q=>q.t==='miner').length===2 && state.parts.filter(q=>q.t==='lgun').length===2, career: career() })""")
        check('yard card: Meet the Wren, ring on Launch', r['step'] == 'ship' and 'Meet the Wren' in r['card'] and r['ring'] == 'block' and r['wren'] and not r['career'], json.dumps(r)[:200])
        pg.screenshot(path=f'{SHOTS}/tut_{name}_1yard.png')
        if touch:   # phones: the card folds to its title while you work on the ship, and opens from the title
            pg.mouse.click(300, 200); pg.wait_for_timeout(100)
            f = pg.evaluate("document.querySelector('.tut-card').classList.contains('min')")
            pg.click('.tut-card .tut-title'); pg.wait_for_timeout(100)
            u = pg.evaluate("!document.querySelector('.tut-card').classList.contains('min')")
            check('phone: the card folds when you touch the ship, and opens from its title', f and u, json.dumps([f, u]))
        # launch -> the trip
        pg.click('#launch'); pg.wait_for_timeout(500)
        r = pg.evaluate("""()=>({ step: TUT.step(), flying: !document.getElementById('duel').hidden, tut: !!D.tut, rocks: D.rocks.length, far: Math.hypot(D.them.pos.x, D.them.pos.y) > 10000, salv: !!D.salv })""")
        check('Launch starts the tutorial trip (rocks, Raider parked off-map, a hold for ore)', r['step'] == 'fly' and r['flying'] and r['tut'] and r['rocks'] == 3 and r['far'] and r['salv'], json.dumps(r))
        pg.wait_for_timeout(600); pg.screenshot(path=f'{SHOTS}/tut_{name}_2fly.png')
        r = pg.evaluate("()=>({ brake: autoBrake, limit: speedLimit, saved: [localStorage.getItem('drift.autobrake'), localStorage.getItem('drift.speedlimit')] })")
        check('a new player has auto-brake on, and a 100 m/s limit on the way to the rock (limit not saved)', r['brake'] == 1 and r['limit'] == 100 and r['saved'][0] == '100' and r['saved'][1] in (None, '0'), json.dumps(r))
        pg.evaluate("setSpeed(0)")
        # fly: put the ship near the rock
        s = pg.evaluate("()=>{ const R = D.rocks[0]; D.me.pos = { x: R.x - 100, y: R.y }; D.me.vel = {x:0,y:0}; combatTick(); return TUT.step(); }")
        check('reaching the rock moves on to mining', s == 'mine', s)
        # mine: park beside the rock and let the lasers cut
        r = pg.evaluate("""()=>{ const R = D.rocks[0], me = D.me, P = { x: R.x - R.r - me.radius - 5, y: R.y };
            let n = 0; for (; n < 2000 && TUT.step() === 'mine'; n++) { me.vel = {x:0,y:0}; me.pos = { ...P }; combatTick(); }
            return { step: TUT.step(), ticks: n, ore: oreTons(D.salv.ore), d: Math.round(Math.hypot(D.them.pos.x - me.pos.x, D.them.pos.y - me.pos.y)) }; }""")
        check('mining fills the hold, then the Raider shows up close by', r['step'] == 'fight' and r['ore'] >= 12 and r['d'] < 600, json.dumps(r))
        pg.evaluate("setSpeed(1)"); pg.wait_for_timeout(500); pg.screenshot(path=f'{SHOTS}/tut_{name}_3fight.png'); pg.evaluate("setSpeed(0)")
        r = pg.evaluate("()=>{ const t = document.querySelector('.tut-ring').getBoundingClientRect(), l = document.getElementById('d-lockbtn').getBoundingClientRect(); return Math.abs(t.left + 6 - l.left) < 3 && Math.abs(t.top + 6 - l.top) < 3; }")
        check('fight: ring on LOCK', r)
        check('fight: full speed again, and the card is clear of Fire G1', pg.evaluate("speedLimit") == 0 and not pg.evaluate(COVERS, '#d-g1'))
        # lose: the step starts again with what you had
        pg.evaluate("()=>{ D.me.dead = true; combatTick(); }")
        r = pg.evaluate("()=>({ over: !!D.over, card: document.querySelector('.tut-card .tut-title').textContent, res: !document.getElementById('d-result')?.hidden })")
        check('losing shows the retry card', r['over'] and 'didn' in r['card'], json.dumps(r))
        pg.wait_for_timeout(2600)
        r = pg.evaluate("()=>({ step: TUT.step(), over: !!D.over, dead: D.me.dead, ore: oreTons(D.salv.ore), d: Math.round(Math.hypot(D.them.pos.x - D.me.pos.x, D.them.pos.y - D.me.pos.y)) })")
        check('…and the fight starts again with the ore you had', r['step'] == 'fight' and not r['over'] and not r['dead'] and r['ore'] >= 12 and r['d'] < 600, json.dumps(r))
        pg.evaluate("setSpeed(0)")
        # skip the fight -> salvage
        s = pg.evaluate("()=>{ TUT.skip(); combatTick(); return TUT.step(); }")
        check('Skip this step: the Raider is a wreck, salvage next', s == 'salvage', s)
        s = pg.evaluate("()=>{ TUT.skip(); combatTick(); return { step: TUT.step(), hold: D.salv.hold.slice() }; }")
        check('Skip salvage: one part in the hold, home next', s['step'] == 'home' and len(s['hold']) >= 1, json.dumps(s))
        # home: bank -> refit card in the yard
        pg.evaluate("()=>{ TUT.skip(); for (let i = 0; i < 30 && !D.over; i++) { D.me.pos = { x: D.home.x, y: D.home.y }; D.me.vel = {x:0,y:0}; combatTick(); } }")
        pg.wait_for_timeout(200)
        r = pg.evaluate("()=>({ over: D.over && D.over.kind, step: TUT.step(), why: D.over && D.over.why })")
        check('home: the trip ends banked (won), refit is next', r['over'] == 'won' and r['step'] == 'refit', json.dumps(r))
        pg.screenshot(path=f'{SHOTS}/tut_{name}_4banked.png')
        pg.wait_for_timeout(2000)
        r = pg.evaluate("()=>({ card: !!document.querySelector('.tut-card.on'), btns: [...document.querySelectorAll('#d-result .row button')].filter(e => e.offsetParent).map(e => [e.textContent, e.getBoundingClientRect().bottom <= innerHeight]) })")
        check('the banked screen is clear of the card, with one button on screen: Go to the shipyard', not r['card'] and r['btns'] == [['Go to the shipyard', True]], json.dumps(r))
        pg.click('#d-res-yard'); pg.wait_for_timeout(900)
        r = pg.evaluate("()=>({ card: document.querySelector('.tut-card.on')?.innerText || '', ring: getComputedStyle(document.querySelector('.tut-ring')).display })")
        check('back in the yard: the refit card', 'Make it yours' in r['card'] and r['ring'] == 'block', json.dumps(r)[:200])
        pg.screenshot(path=f'{SHOTS}/tut_{name}_5refit.png')
        check('refit: the card is clear of Remove and Launch', not pg.evaluate(COVERS, '#mode-remove') and not pg.evaluate(COVERS, '#launch'))
        # Launch is held back until the swap
        pg.click('#launch'); pg.wait_for_timeout(200)
        check('Launch waits for the refit', pg.evaluate("document.getElementById('duel').hidden && TUT.step() === 'refit'"))
        # half a swap (one part of a pair removed): the ring stays on Remove until both are gone
        for part in ('miner', 'cargo'):
            pg.evaluate("t => { const d = centred(classDesign(CLASS_SHIPS.findIndex(c=>c.n==='Wren'))); d.parts.splice(d.parts.findIndex(q => (Array.isArray(q) ? q[0] : q.t) === t), 1); setDesign(d); }", part)
            pg.wait_for_timeout(200)
            check(f'refit: one {part} removed, ring still on Remove', pg.evaluate(RING_ON, '#mode-remove'))
        pg.evaluate("()=>{ const d = centred(classDesign(CLASS_SHIPS.findIndex(c=>c.n==='Wren'))); d.parts = d.parts.filter(q => (Array.isArray(q) ? q[0] : q.t) !== 'miner'); setDesign(d); }"); pg.wait_for_timeout(200)
        check('refit: both mining lasers removed, ring moves to Place', pg.evaluate(RING_ON, '#mode-place'))
        # the swap is detected: missiles in place of two holds
        r = pg.evaluate("""()=>{ const d = centred(classDesign(CLASS_SHIPS.findIndex(c=>c.n==='Wren'))); let k = 0;
            d.parts = d.parts.map(q => { const t = Array.isArray(q) ? q[0] : q.t; if (t === 'cargo' && k < 2) { k++; return Array.isArray(q) ? ['missile', q[1], q[2]] : { ...q, t: 'missile' }; } return q; });
            setDesign(d); return state.parts.filter(q=>q.t==='missile').length; }""")
        pg.wait_for_timeout(300)
        r2 = pg.evaluate(STEP)
        check('the refit is spotted (2 missile racks) and Fly again is next', r == 2 and r2 == 'again', json.dumps([r, r2]))
        pg.click('#launch'); pg.wait_for_timeout(500)
        r = pg.evaluate("()=>({ step: TUT.step(), flying: !document.getElementById('duel').hidden, missiles: D.me.parts.filter(q=>q.t==='missile').length })")
        check('Fly again launches your refit against a Raider', r['step'] == 'again-fly' and r['flying'] and r['missiles'] == 2, json.dumps(r))
        pg.screenshot(path=f'{SHOTS}/tut_{name}_6again.png')
        pg.evaluate("setSpeed(0)")
        g = pg.evaluate("()=>{ D.me.lock = 1; return D.me.parts.find(q => q.t === 'missile').g; }"); pg.wait_for_timeout(300)
        check('Fly again with missiles: once locked, the ring is on the missile fire button', pg.evaluate(RING_ON, f'#d-g{g}'), f'G{g}')
        r = pg.evaluate("()=>{ TUT.skip(); combatTick(); combatTick(); return { active: TUT.active(), career: career(), card: document.querySelector('.tut-card.on')?.innerText || '', saved: localStorage.getItem('drift.tut') }; }")
        check('the kill finishes the tutorial: Career on, nothing saved', not r['active'] and r['career'] and 'complete' in r['card'] and r['saved'] is None, json.dumps(r)[:200])
        pg.evaluate("setSpeed(1)"); pg.wait_for_timeout(2300); pg.screenshot(path=f'{SHOTS}/tut_{name}_7done.png')
        r = pg.evaluate("()=>{ const c = document.querySelector('.tut-card.on'), b = c && c.getBoundingClientRect(); return { brake: autoBrake, saved: localStorage.getItem('drift.autobrake'), says: !!c && /turn it off, tap Flight/.test(c.innerText), onScreen: !!b && b.top >= 0 && b.bottom <= innerHeight }; }")
        check('after the tutorial auto-brake stays on, and the last card (all on screen) says how to turn it off', r['brake'] == 1 and r['saved'] == '100' and r['says'] and r['onScreen'], json.dumps(r))
        check('no page errors', not errs, str(errs[:3]))
        ctx.close()
    # a reload mid-tutorial picks the step back up
    ctx = b.new_context(viewport={'width': 1280, 'height': 800}); pg = ctx.new_page(); errs = []
    pg.on('pageerror', lambda e: errs.append(str(e)))
    pg.goto('file://' + os.path.join(ROOT, 'index.html')); pg.evaluate("localStorage.clear(); localStorage.setItem('drift.tut', JSON.stringify({ i: 3, carry: { ore: 12 }, prevCareer: false }))"); pg.reload(); pg.wait_for_timeout(900)
    r = pg.evaluate("()=>({ step: TUT.step(), card: document.querySelector('.tut-card.on')?.innerText || '' })")
    check('reload mid-trip: the card offers to carry on', r['step'] == 'fight' and 'Launch' in r['card'], json.dumps(r)[:200])
    pg.click('#launch'); pg.wait_for_timeout(500)
    r = pg.evaluate("()=>({ step: TUT.step(), flying: !document.getElementById('duel').hidden, ore: oreTons(D.salv.ore), d: Math.round(Math.hypot(D.them.pos.x - D.me.pos.x, D.them.pos.y - D.me.pos.y)) })")
    check('…and Launch carries on from the fight with the ore', r['step'] == 'fight' and r['flying'] and r['ore'] >= 12 and r['d'] < 600, json.dumps(r))
    pg.evaluate("TUT.quit()")
    check('End tutorial clears it', pg.evaluate("!TUT.active() && localStorage.getItem('drift.tut') === null"))
    pg.evaluate("localStorage.setItem('drift.autobrake', '0')"); pg.reload(); pg.wait_for_timeout(500)
    r = pg.evaluate("()=>{ const a = autoBrake; TUT.start(); TUT.quit(); return [a, autoBrake, localStorage.getItem('drift.autobrake')]; }")
    check('someone who turned auto-brake off keeps it off (also after ending the tutorial early)', r == [0, 0, '0'], json.dumps(r))
    check('no page errors (reload)', not errs, str(errs[:3]))
    b.close()
print('PASS' if ok else 'FAIL')
