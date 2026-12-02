# Career economy: starter parts free; others need a banked copy or scrap; scrapping pays; lost parts leave the store.
import os, json
from playwright.sync_api import sync_playwright
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
ok = True
def check(name, cond, info=''):
    global ok; ok &= bool(cond); print(('OK  ' if cond else 'BAD ') + name, info)
with sync_playwright() as p:
    b = p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox'])
    pg = b.new_page(viewport={'width': 1280, 'height': 800}); errs = []
    pg.add_init_script("try{localStorage.setItem('drift.heat','0')}catch(e){}")   # these check stock layouts and mass; heat has its own test (heat_sim_test)
    pg.on('pageerror', lambda e: errs.append(str(e))); pg.route('**/fonts.googleapis.com/**', lambda r: r.abort())
    pg.goto('file://' + os.path.join(ROOT, 'index.html')); pg.wait_for_timeout(400)
    r = pg.evaluate("""()=>{ const out={}; ['drift.salvage','drift.scrap','drift.career'].forEach(k=>localStorage.removeItem(k));
      out.defaultSandbox=!career(); setDesign(centred(FIXTURES.warship.f())); out.sandboxShort=careerShort(state.parts).length;
      career(true); setDesign(centred(FIXTURES.scout.f())); out.scoutOk=careerShort(state.parts).length===0;
      setDesign(centred(FIXTURES.warship.f())); out.warShort=careerShort(state.parts).length>0;
      startDuel('needle'); out.blocked=document.getElementById('duel').hidden && /parts missing/.test(document.getElementById('msg').innerHTML);
      out.buyBroke=buyPart('hgun'); salvBank(['hgun','hgun']); out.own=ownedOf('hgun'); out.scrapOk=scrapPart('hgun'); out.scrap=scrap(); out.own2=ownedOf('hgun');
      out.price=partPrice('hgun'); scrap(100); out.buyOk=buyPart('hgun'); out.own3=ownedOf('hgun'); out.scrapAfter=scrap();
      // a fight in career: a destroyed heavy gun leaves the store, a surviving one stays
      setDesign(centred(FIXTURES.scout.f())); state.parts.push({t:'hgun',x:0,y:0}); state.parts.push({t:'hgun',x:0,y:0});
      startDuel('needle'); out.started=!!D && !D.over && D.career; const hg=D.me.parts.filter(q=>q.t==='hgun'); hg[0].alive=false; D.them.dead=true;
      endDuel('won','test'); out.lost=D.lostParts; out.ownAfterWin=ownedOf('hgun');
      startDuel('needle'); endDuel('lost','test'); out.ownAfterLoss=ownedOf('hgun');
      career(false); return out; }""")
    check('sandbox is the default and builds anything', r['defaultSandbox'])
    check('career: the starter scout needs nothing', r['scoutOk'])
    check('career: a warship needs parts, and the fight is blocked', r['warShort'] and r['blocked'])
    check('no scrap: cannot buy', not r['buyBroke'])
    check('scrapping a banked part pays its scrap value', r['scrapOk'] and r['own2'] == r['own'] - 1 and r['scrap'] == 40, json.dumps(r))
    check('scrap buys a part at its price', r['buyOk'] and r['own3'] == r['own2'] + 1 and r['scrapAfter'] == 140 - r['price'])
    check('career fight starts with the parts owned', r['started'])
    check('a destroyed part leaves the store; survivors stay', r['lost'] == ['hgun'] and r['ownAfterWin'] == 1, json.dumps(r['lost']) + ' ' + str(r['ownAfterWin']))
    check('losing the ship loses its parts', r['ownAfterLoss'] == 0, str(r['ownAfterLoss']))
    # UI: the store panel and the mode switch
    pg.evaluate("localStorage.setItem('drift.salvage', JSON.stringify({hgun:1})); localStorage.setItem('drift.scrap','5'); render();")
    t = pg.inner_text('#store')
    check('store panel lists parts, scrap and the mode', 'Heavy gun ×1' in t and 'Scrap: 5' in t and 'Sandbox' in t, t[:200])
    pg.evaluate("document.querySelector('[data-scrap=hgun]').click()")
    check('scrap button works', pg.evaluate("scrap()") == 45 and pg.evaluate("ownedOf('hgun')") == 0)
    pg.evaluate("document.getElementById('career-toggle').click()")
    check('mode switch works', pg.evaluate("career()") and 'Career' in pg.inner_text('#store'))
    pg.evaluate("localStorage.removeItem('drift.career')")
    check('no page errors', not errs, str(errs[:3]))
    b.close()
print('PASS' if ok else 'FAIL')
