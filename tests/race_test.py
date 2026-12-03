# Taylor Dec 3: "Build a race track. I like laguna seca. Test the ships on it."
# The track: an 11-turn loop modelled on Laguna Seca. Laps count through every gate; cutting doesn't; the race has no time limit.
import os, json
from playwright.sync_api import sync_playwright
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
ok = True
def check(name, cond, info=''):
    global ok; ok &= bool(cond); print(('OK  ' if cond else 'BAD ') + name, info)
with sync_playwright() as p:
    b = p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox'])
    pg = b.new_page(viewport={'width': 900, 'height': 415}, has_touch=True, is_mobile=True); errs = []
    pg.on('pageerror', lambda e: errs.append(str(e))); pg.route('**/*google*/**', lambda r: r.abort())
    pg.goto('file://' + os.path.join(ROOT, 'index.html')); pg.evaluate("localStorage.clear()"); pg.reload(); pg.wait_for_timeout(400)
    r = pg.evaluate("()=>{ const t=RACE.track(); return {km:t.L*M_PER_TILE/1000, labels:t.labels.map(l=>l.t), gates:t.gates.length, last:Object.keys(OPPONENTS).at(-1)}; }")
    check('the track is a 4-7 km loop with the Laguna Seca corners', 4 < r['km'] < 7 and 'T8 CORKSCREW' in r['labels'] and 'T2 ANDRETTI' in r['labels'], json.dumps(r))
    check('it is last in the opponent picker (the Raider stays first)', r['last'] == 'race')
    # pick it in the game
    pg.evaluate("()=>{ const i=CLASS_SHIPS.findIndex(c=>c.n==='Merlin'); setDesign(centred(classDesign(i))); openLaunch(); }")
    pg.click('[data-opp="race"]'); pg.wait_for_timeout(300)
    r = pg.evaluate("()=>({race:!!D.race, ships:D.ships.length, title:dEl('d-title').textContent, card:getComputedStyle(document.querySelector('.card.them')).display})")
    check('picking it starts a race: just you, no contact card', r['race'] and r['ships'] == 1 and 'Laguna' in r['title'] and r['card'] == 'none', json.dumps(r))
    # the autopilot drives clean laps
    r = pg.evaluate("()=>{ const i=CLASS_SHIPS.findIndex(c=>c.n==='Merlin'); return RACE.bench(classDesign(i),2,240); }")
    check('autopilot drives the Merlin round two clean laps', len(r['laps']) == 2 and all(o < 1 for o in r['off']) and 30 < r['best'] < 120, json.dumps(r))
    # cutting the track: skip the gates and cross the line -> lap not counted; no time limit
    r = pg.evaluate("""()=>{ const i=CLASS_SHIPS.findIndex(c=>c.n==='Merlin'); setDesign(centred(classDesign(i))); startDuel('race'); const me=D.me, t=RACE.track(), R=D.race;
        const put=k=>{ const p=t.pts[k%t.N]; me.pos={x:p.x,y:p.y}; RACE.frame(1/30); };
        for (let k=t.N-10;k<=t.N+3;k++) put(k);           // over the line: the clock starts
        const started=R.lapT0!=null; D.clock+=20;
        for (let k=t.N-20;k<=t.N+3;k+=1) put(k);          // straight back over the line without going round
        const cut=R.laps.length; D.clock+=30;
        for (let k=3;k<=t.N+3;k+=3) put(k);               // a full lap through every gate
        const full=R.laps.length; D.T=700; combatTick(); const over=D.over;
        return {started, cut, full, gate:R.next, over, log:D.log.slice(-3).map(l=>l.text)}; }""")
    check('the clock starts at the line', r['started'], json.dumps(r))
    check('a lap that skips the gates does not count', r['cut'] == 0 and any('not counted' in l for l in r['log']), json.dumps(r))
    check('a lap through every gate counts', r['full'] == 1, json.dumps(r))
    check('a race has no 10-minute time limit', r['over'] is None, json.dumps(r))
    # leaving a race: the next duel is a normal duel again
    r = pg.evaluate("()=>{ startDuel('raider'); return {race:!!D.race, ships:D.ships.length, racing:dEl('duel').classList.contains('racing')}; }")
    check('the next duel is a normal fight again', not r['race'] and r['ships'] == 2 and not r['racing'], json.dumps(r))
    check('no page errors', not errs, str(errs[:3]))
    b.close()
print('PASS' if ok else 'FAIL')
