# Heat in play: starter radiators get fitted, a ship with them stays cool at rest, one without them (all radiators shot off) cooks and derates.
import os, json
from playwright.sync_api import sync_playwright
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
ok = True
def check(name, cond, info=''):
    global ok; ok &= bool(cond); print(('OK  ' if cond else 'BAD ') + name, info)
with sync_playwright() as p:
    b = p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox'])
    pg = b.new_page(viewport={'width': 1280, 'height': 800}); errs = []
    pg.on('pageerror', lambda e: errs.append(str(e))); pg.route('**/fonts.googleapis.com/**', lambda r: r.abort())
    pg.goto('file://' + os.path.join(ROOT, 'index.html')); pg.evaluate("localStorage.clear()"); pg.reload(); pg.wait_for_timeout(500)
    check('heat is on by default', pg.evaluate("TUNING.heat.enabled") is True)
    r = pg.evaluate("""()=>{ const out={}; for (const [k,f] of Object.entries({needle, waspnest})) { const d=f(); const e=heatFit(d); out[k]=e.parts.filter(p=>PARTS[p[0]].rad).map(p=>p.join(':')); const e2=heatFit(e); out[k+'Again']=e2===e; }
      const sp = CLASS_SHIPS.length; out.classes = CLASS_SHIPS.map((c,i)=>{ const d=heatFit(classDesign(i,0)); return d.parts.filter(p=>PARTS[p.t||p[0]].rad).length; }); return out; }""")
    check('needle (nuke) gets two large radiators', len(r['needle']) == 2 and all(x.startswith('radL') for x in r['needle']), str(r['needle']))
    check('fit is idempotent', r['needleAgain'] and r['waspnestAgain'])
    check('every class ship with a fuel generator gets an even number of radiators (mirrored; Swift carries 4)', all(n % 2 == 0 for n in r['classes']), str(r['classes']))
    r = pg.evaluate("""()=>{ setDesign(centred(classDesign(5,0))); startDuel('tug'); setSpeed(0); const me=D.me; const rads=radiatorsOf(me).length; const cool=HEAT.coolingOf(radiatorsOf(me));
      let warm=0; for (let i=0;i<120;i++) { me.throttle=1; me.rcsFire=1; me.st=shipStats(me); heatTick(me); warm=Math.max(warm,me.heat); } me.throttle=0; me.rcsFire=0; me.heat=0;
      me.parts.forEach((p,i)=>{ if(PD(p).rad||PD(p).cool) p.alive=false; }); rebuildGrid(me); const rads2=radiatorsOf(me).length;
      for (let i=0;i<400 && !me.dead;i++) { me.st=shipStats(me); heatTick(me); } const hot=me.heat, eff=shipStats(me).heatEff;
      const out={rads,cool,warm,rads2,hot,eff,hp:me.parts.filter(p=>p.alive).length}; document.getElementById('duel').hidden=true; D.over=D.over||{kind:'draw'}; return out; }""")
    check('class ship 5 has radiators', r['rads'] >= 1 and r['cool'] > 0, json.dumps(r))
    check('flat-out burn with radiators stays below the warning', r['warm'] < 180, str(r['warm']))
    check('without radiators heat climbs past meltdown and derates', r['rads2'] == 0 and r['hot'] >= 360 and r['eff'] <= 0.5001, json.dumps(r))
    r = pg.evaluate("""()=>{ setDesign(centred(classDesign(0,0))); const a=analyse(); const before={cool:a.heatCool, made:a.heatMade, issues:a.issues.map(i=>i[1])};
      state.parts = state.parts.filter(p=>!PARTS[p.t].rad); const b=analyse(); return {before, noRad:b.issues.map(i=>i[1])}; }""")
    check('yard: Sparrow starter fit sheds 6.5 heat/s (2 radiators + internal cooler), no heat warning', abs(r['before']['cool'] - 6.5) < 1e-9 and not any('adiator' in x for x in r['before']['issues']), json.dumps(r['before']))
    check('yard: warns when the radiators are removed (the cooler alone is not enough)', any('adiator' in x for x in r['noRad']), json.dumps(r['noRad'])[:200])
    pg.evaluate("localStorage.clear()"); pg.goto('file://' + os.path.join(ROOT, 'index.html') + '?heat=0'); pg.wait_for_timeout(400)
    check('?heat=0 switches heat off and remembers it', pg.evaluate("TUNING.heat.enabled") is False)
    pg.goto('file://' + os.path.join(ROOT, 'index.html')); pg.wait_for_timeout(300)
    check('stays off without the param', pg.evaluate("TUNING.heat.enabled") is False)
    pg.goto('file://' + os.path.join(ROOT, 'index.html') + '?heat=1'); pg.wait_for_timeout(300)
    check('?heat=1 switches it back on', pg.evaluate("TUNING.heat.enabled") is True)
    check('no page errors', not errs, str(errs[:3]))
    b.close()
print('PASS' if ok else 'FAIL')
