"""Places come alive (no server needed: startPlace with room objects from world.json).
Pirates by danger, wrecks by tier, any station banks, the hold rides between places, death loses it.
Run: python3 tests/places_test.py"""
import os, json
from playwright.sync_api import sync_playwright
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
W = json.load(open(os.path.join(ROOT, 'server/data/world.json')))
P = {p['id']: dict(p, system=s['name']) for s in W['systems'] for p in s['places']}
room = lambda pid: {'place': pid, 'name': P[pid]['name'], 'kind': P[pid]['kind'], 'contents': P[pid]['contents'], 'players': []}
bad = 0
def ok(c, m):
    global bad
    print(('OK  ' if c else 'BAD ') + m)
    if not c: bad += 1
pick = lambda kind, pir: next(k for k, v in P.items() if v['kind'] == kind and v['contents'].get('pirates', 0) == pir)
with sync_playwright() as p:
    b = p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox'])
    pg = b.new_page(viewport={'width': 1280, 'height': 800}); errs = []
    pg.on('pageerror', lambda e: errs.append(str(e))); pg.route('**/*google*/**', lambda r: r.abort())
    pg.goto('file://' + os.path.join(ROOT, 'index.html')); pg.wait_for_timeout(300)
    pg.evaluate("localStorage.removeItem('drift.salvage'); localStorage.removeItem('drift.net.hold'); setDesign(centred(classDesign(5)))")
    fly = lambda pid: pg.evaluate("r => { const ok = startPlace(r); setSpeed(0); return { ok, them: D.them.name, dead: D.them.dead, home: !!D.home, station: !D.noStation, n: D.them.parts.filter(p => p.alive).length, log: D.log.map(l => l.text).join(' | ') }; }", room(pid))
    for pir in range(1, 6):
        pid = next((k for k, v in P.items() if v['contents'].get('pirates', 0) == pir), None)
        if not pid: continue
        r = fly(pid)
        ok(r['ok'] and not r['dead'] and r['them'].startswith('Pirate') and not r['home'], f'danger {pir} at {pid}: live {r["them"]}')
    t1 = fly(next(k for k, v in P.items() if v['kind'] == 'wreck' and v['contents'].get('pirates') == 0))
    ok(t1['dead'], 'quiet wreck: a dead hulk to cut: ' + t1['them'] + ' parts ' + str(t1['n']))
    st = fly('ledger_station_1')
    ok(st['home'] and st['station'], 'Ledger station is a home with a station drawn')
    rs = fly('rest_station')
    ok(rs['them'] == 'Dead tender' and rs['home'], 'Rest keeps the quest tender')
    # cut at a wreck, leave: hold kept aboard; fly a station: hangar banks it
    r = pg.evaluate("""r => { startPlace(r); setSpeed(0); const me = D.me, w = D.them; combatTick();
      for (let i = 0; i < 80; i++) { me.vel = {x:0,y:0}; w.vel = {x:0,y:0}; me.pos = { x: w.pos.x - w.radius - 3, y: w.pos.y }; combatTick(); }
      const cut = D.salv.hold.slice(); leaveSalvage(); return { cut, aboard: netHold(), why: D.over.why }; }""", room('rest_tender'))
    ok(r['cut'] and r['aboard'] == r['cut'], 'leaving keeps the hold aboard: ' + r['why'])
    r = pg.evaluate("""r => { startPlace(r); setSpeed(0); const used = D.salv ? D.salv.used : null; combatTick(); const used2 = D.salv.used;
      D.me.pos = { ...D.home }; D.me.vel = {x:0,y:0}; combatTick(); return { over: D.over && D.over.kind, why: D.over && D.over.why, store: salvStore(), aboard: netHold(), used2 }; }""", room('ledger_station_1'))
    ok(r['over'] == 'won' and not r['aboard'] and sum(r['store'].values()) >= len(rs) and 'Ledger' in r['why'], 'Ledger hangar banks it: ' + str(r['why']))
    ok(r['used2'] > 0, 'carried cargo takes hold room: ' + str(r['used2']))
    # death loses carried cargo
    r = pg.evaluate("""r => { netHold(['lgun']); startPlace(r); setSpeed(0); D.me.dead = true; combatTick(); return { why: D.over && D.over.why, aboard: netHold() }; }""", room(pick('ore', 1)))
    ok(r['aboard'] == [] and 'went with the ship' in (r['why'] or ''), 'death loses the carried cargo: ' + str(r['why']))
    # mining: Magpie at Nearfield Iron, park by a rock, fill some ore, leave, sell at a station
    r = pg.evaluate("""r => { localStorage.removeItem('drift.net.hold'); localStorage.removeItem('drift.net.ore'); setDesign(centred(classDesign(7)));
      startPlace(r); setSpeed(0); const me = D.me, out = { rocks: D.rocks.length, types: [...new Set(D.rocks.map(k => k.type))] }; combatTick();
      const R = D.rocks.find(k => k.type === 'iron_ore') || D.rocks[0], left0 = R.left;
      // rocks and the wreck are placed at random: keep the others clear of the parking spot so we mine R and only R
      const P = { x: R.x - R.r - me.radius - 5, y: R.y }; D.rocks.forEach(k => { if (k !== R && Math.hypot(k.x - P.x, k.y - P.y) - k.r - me.radius < MINE.reach + 20) k.y += (k.y >= R.y ? 1 : -1) * 400; });
      if (D.them) D.them.pos = { x: P.x - 3000, y: P.y }; me.vel = {x: 20, y: 0}; me.pos = { x: R.x - R.r - me.radius - 5, y: R.y }; combatTick(); out.fastNoMine = !D.salv.ore || !oreTons(D.salv.ore);
      for (let i = 0; i < 20; i++) { me.vel = {x:0,y:0}; me.pos = { x: R.x - R.r - me.radius - 5, y: R.y }; combatTick(); }
      out.ore = oreTons(D.salv.ore); out.taken = left0 - R.left; out.used = D.salv.used; out.mining = !!D.mining;
      leaveSalvage(); out.aboard = oreTons(netOre()); out.why = D.over.why; return out; }""", room('rest_nearfield_iron'))
    ok(r['rocks'] >= 4 and 'iron_ore' in r['types'], 'Nearfield Iron has iron rocks: ' + json.dumps(r['types']) + ' x' + str(r['rocks']))
    ok(r['fastNoMine'], 'too fast: no mining')
    ok(r['ore'] > 5 and abs(r['ore'] - r['taken']) < 0.01 and r['used'] >= r['ore'], f"mining fills the hold: {r['ore']:.1f} t")
    ok(r['aboard'] == r['ore'] and 'iron ore' in r['why'], 'leaving keeps the ore aboard: ' + r['why'])
    r = pg.evaluate("""r => { const s0 = scrap(); startPlace(r); setSpeed(0); combatTick(); D.me.pos = { ...D.home }; D.me.vel = {x:0,y:0}; combatTick();
      return { gain: scrap() - s0, why: D.over && D.over.why, left: oreTons(netOre()) }; }""", room('ledger_station_1'))
    ok(r['gain'] > 5 and r['left'] == 0 and 'Sold' in (r['why'] or ''), f"a station buys the ore: +{r['gain']} scrap · {r['why']}")
    pg.evaluate("""r => { startPlace(r); D.cam.ppt = 2; D.cam.x = D.rocks[0].x; D.cam.y = D.rocks[0].y; draw(); }""", room('bedrock_ore_2'))
    pg.screenshot(path=os.path.join(ROOT, 'tests/shots/places_ore.png'))
    # a pirate actually fights: run a few seconds at speed
    r = pg.evaluate("""r => { localStorage.removeItem('drift.net.hold'); startPlace(r); setSpeed(1); return true; }""", room(pick('ore', 1)))
    pg.wait_for_timeout(6000)
    r = pg.evaluate("() => ({ d: Math.hypot(D.me.pos.x - D.them.pos.x, D.me.pos.y - D.them.pos.y), T: D.T, shots: D.log.length })")
    ok(r['d'] < 520, f'pirate closes in: {r}')
    pg.screenshot(path=os.path.join(ROOT, 'tests/shots/places_pirate.png'))
    ok(not errs, 'no page errors ' + str(errs[:3]))
    b.close()
print('PASS' if not bad else 'FAIL')
