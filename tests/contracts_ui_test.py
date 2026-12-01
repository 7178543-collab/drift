"""Restward contracts in the game: the Rest wrecks always hold a tank and a battery, and the board shows and works in the Online panel."""
import os, json, random, subprocess, tempfile
from playwright.sync_api import sync_playwright
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); os.chdir(ROOT)
bad = 0
def ok(c, m, i=''):
    global bad
    print(('OK  ' if c else 'BAD ') + m, i)
    if not c: bad += 1
port = 21000 + random.randrange(900); d = tempfile.mkdtemp(); save = os.path.join(d, 'p.json')
tok = 'dddddddd44444444'
json.dump({tok: {'id': 'dddddddd', 'token': tok, 'name': 'Dee', 'place': 'rest_station', 'travel': None, 'ship': None,
  'quest': {'id': 'first_warp', 'step': 7, 'done': True, 'cut': {}}, 'inv': {'batt': 1}, 'scrap': 5, 'created': 1}}, open(save, 'w'))
srv = subprocess.Popen(['node', 'server/server.js'], env={**os.environ, 'PORT': str(port), 'SAVE': save, 'TIME_SCALE': '0.05', 'FREE_WARP': '1'}, stdout=subprocess.PIPE, text=True)
srv.stdout.readline()
try:
    with sync_playwright() as p:
        b = p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox'])
        pg = b.new_page(viewport={'width': 1280, 'height': 900}); errs = []
        pg.on('pageerror', lambda e: errs.append(str(e))); pg.route('**/*google*/**', lambda r: r.abort())
        pg.goto(f'http://localhost:{port}/'); pg.wait_for_timeout(400)
        r = pg.evaluate("""()=>{ const out={tank:0,batt:0,n:200};
          for(let s=1;s<=200;s++){
            const t=placeEncounter({place:'rest_tender',kind:'wreck',contents:{salvage_tier:1}},{seed:s}).f(); if(t.parts.some(p=>(p.t||p[0])==='tank')) out.tank++;
            const c=placeEncounter({place:'rest_quiet_copper',kind:'ore',contents:{ores:[{type:'copper_ore',richness:3}]}},{seed:s}).f(); if(c.parts.some(p=>(p.t||p[0])==='batt')) out.batt++; }
          return out; }""")
        ok(r['tank'] == 200, 'the Abandoned Tender always has a fuel tank', str(r)); ok(r['batt'] == 200, 'the Quiet Copper miner always has a battery', str(r))
        pg.evaluate("localStorage.setItem('drift.net.v1', JSON.stringify({server:'localhost:%d', name:'Dee', token:'%s'}))" % (port, tok)); pg.reload(); pg.wait_for_timeout(400)
        pg.click('#net-btn'); pg.click('#net-go'); pg.wait_for_selector('#net-board:not([hidden])', timeout=5000)
        ok(pg.locator('#net-board .net-job').count() == 7, 'board shows 7 jobs')
        pg.locator('[data-accept=rest_workshop_battery]').click(); pg.wait_for_selector('[data-turnin=rest_workshop_battery]', timeout=3000)
        ok(pg.locator('.net-job.on').count() == 1 and pg.locator('[data-accept]:not([disabled])').count() == 0, 'one job active, the rest cannot be taken')
        pg.locator('[data-turnin=rest_workshop_battery]').click(); pg.wait_for_function("document.querySelector('#net-board').innerText.includes('13 scrap')", timeout=3000)
        ok(True, 'hand-over paid: scrap 5 -> 13')
        pg.screenshot(path=os.path.join(ROOT, 'tests', 'shots', 'contracts.png'))
        ok(not errs, 'no page errors', str(errs[:3]))
finally:
    srv.kill()
print('PASS' if not bad else 'FAIL')
