# Taylor Dec 3: "How many good ships do we have... ships that work with the current rules" -> "1 and 2":
# the Examples menu shows the ships that work with the current rules (CURRENT); the station-bay ships drawn before ammo racks get racks.
import os, json
from playwright.sync_api import sync_playwright
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
ok = True
RACKED = ['Mole', 'Kestrel C', 'Magpie', 'Bison', 'Tern', 'Heron', 'Mallet', 'Albatross']
def check(name, cond, info=''):
    global ok; ok &= bool(cond); print(('OK  ' if cond else 'BAD ') + name, info)
with sync_playwright() as p:
    b = p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox'])
    pg = b.new_page(viewport={'width': 1280, 'height': 800}); errs = []
    pg.on('pageerror', lambda e: errs.append(str(e))); pg.route('**/*google*/**', lambda r: r.abort())
    pg.goto('file://' + os.path.join(ROOT, 'index.html')); pg.evaluate("localStorage.clear()"); pg.reload(); pg.wait_for_timeout(500)
    r = pg.evaluate("""()=>[...CURRENT].map(n=>{ const i=CLASS_SHIPS.findIndex(c=>c.n===n); if(i<0) return {n, missing:true}; setDesign(centred(classDesign(i))); const a=analyse();
        const weap=state.parts.filter(q=>TUNING.ammo.cost[q.t]).length, cap=state.parts.reduce((s,q)=>s+(PARTS[q.t].ammo||0),0);
        return {n, issues:a.issues.filter(x=>x[0]!=='ok'&&x[0]!=='i').map(x=>x[0]+': '+x[1].slice(0,60)), weap, cap, need:weap*TUNING.ammo.emergencyPerWeapon}; })""")
    check('there are 15 current ships (Hornet added Dec 3)', len(r) == 15, str([x['n'] for x in r]))
    bad = [x for x in r if x.get('missing') or x['issues']]
    check('every current ship passes the shipyard check with no warnings', not bad, json.dumps(bad)[:400])
    short = [x for x in r if x['n'] in RACKED and x.get('cap', 0) < x.get('need', 0)]   # Shrike and Merlin were designed with 200 rounds for 4 guns on purpose
    check('the 8 ships given racks today hold at least their old emergency magazine', not short, json.dumps(short)[:300])
    r = pg.evaluate("()=>{ const all=[]; for (const h of ['shuttle','corvette','frigate']) { state.hull=h; fillPresets(); all.push(...[...document.getElementById('preset').options].map(o=>o.textContent)); } return all; }")
    names = [o.split(' · ')[0] for o in r if ' · ' in o]
    check('Examples menu lists only current ships, and offers the older ones', names and all(pg.evaluate("n=>CURRENT.has(n)", n) for n in names) and any('Older ships' in o for o in r), json.dumps(r)[:300])
    check('Gopher, Peregrine, Prospector and Atlas wait under Older ships', not any(n in names for n in ['Gopher', 'Peregrine', 'Prospector', 'Atlas']))
    r = pg.evaluate("()=>{ const i=CLASS_SHIPS.findIndex(c=>c.n==='Mole'); const d=classDesign(i,1); setDesign(centred(d)); return analyse().issues.filter(x=>x[0]==='e'||x[0]==='w').map(x=>x[1].slice(0,60)); }")
    check('the Mole with its Mining kit still fits (racks never take upgrade cells)', not r, json.dumps(r))
    check('no page errors', not errs, str(errs[:3]))
    b.close()
print('PASS' if ok else 'FAIL')
