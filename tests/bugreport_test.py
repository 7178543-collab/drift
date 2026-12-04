# Taylor Dec 4: "a bug report that takes full game state and saves and a screenshot. One button for the player.
# If they want to leave a message they can use feedback and have an option to send info."
# 1. The Bug button is in the shipyard bar and in flight.
# 2. One tap makes a report: screenshot, every save, the shipyard design and checks, the flight state and log, errors.
# 3. With no share menu (desktop, this test) the sheet offers Save file, which downloads the .html report and the .jpg.
# 4. Feedback with "Send game info" ticked puts the note in the report file.
# 5. tools/bugreport.py unpacks the file.
import os, json, subprocess, tempfile
from playwright.sync_api import sync_playwright
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
ok = True
def check(name, cond, info=''):
    global ok; ok &= bool(cond); print(('OK  ' if cond else 'BAD ') + name, info)
tmp = tempfile.mkdtemp()
with sync_playwright() as p:
    b = p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox'])
    pg = b.new_page(viewport={'width': 900, 'height': 500}, accept_downloads=True); errs = []; dls = []
    pg.on('download', lambda d: dls.append(d.suggested_filename))
    pg.on('pageerror', lambda e: errs.append(str(e))); pg.route('**/fonts.googleapis.com/**', lambda r: r.abort())
    pg.goto('file://' + os.path.join(ROOT, 'index.html')); pg.evaluate("localStorage.clear()"); pg.reload(); pg.wait_for_timeout(600)
    pg.evaluate("localStorage.setItem('drift.test.save', 'hello'); try { LAUNCHER.close(); } catch (_) {}")
    check('Bug button in the shipyard bar', pg.locator('header.top .bug-btn').count() == 1)
    check('Bug button in flight', pg.locator('.hud-top .bug-btn').count() == 1)
    # one tap in the shipyard
    pg.locator('header.top .bug-btn').click()
    pg.wait_for_selector('.bug-sheet.on button[data-k="save"]:not([hidden])', timeout=20000)
    check('sheet says the report is ready', 'ready' in pg.inner_text('.bug-sheet'), pg.inner_text('.bug-sheet'))
    pg.locator('.bug-sheet button[data-k="save"]').click(); pg.wait_for_timeout(1500)
    check('Save file downloads the report page and the screenshot', any(n.endswith('.html') for n in dls) and any(n.endswith('.jpg') for n in dls), str(dls))
    # the report itself
    r = pg.evaluate("""async () => { const rep = await FEEDBACK.makeReport('');
        return { files: rep.files.map(f => f.name + ' ' + f.type + ' ' + f.size), keys: Object.keys(rep.data), saves: rep.data.saves, shot: rep.data.shot,
          yard: !!(rep.data.game.shipyard && rep.data.game.shipyard.parts), checks: !!rep.data.game.checks, html: await rep.files.find(f => f.type === 'text/html').text() }; }""")
    check('report has a screenshot and a page', any('.jpg' in f for f in r['files']) and any('.html' in f for f in r['files']), json.dumps(r['files']))
    check('screenshot has the screen size', r['shot']['w'] > 400 and r['shot']['h'] > 200, json.dumps(r['shot']))
    check('report carries every save', r['saves'].get('drift.test.save') == 'hello' and 'drift-shipyard' in r['saves'], str(list(r['saves'])[:8]))
    check('report carries the shipyard design and checks', r['yard'] and r['checks'])
    # privacy (Phill, Dec 3): no sign-in data in a report. Synthetic values only, never real credentials.
    q = pg.evaluate("""async () => {
        localStorage.setItem('drift.net.v1', JSON.stringify({ name: 'Tester', server: 'example.invalid:8080', token: 'SYNTH-TOKEN-111' }));
        localStorage.setItem('drift.authToken', 'SYNTH-TOKEN-222'); localStorage.setItem('otherapp.data', 'SYNTH-OTHER-333');
        window.__probe = { nested: { sessionId: 'SYNTH-TOKEN-444', keep: 'fine' } }; if (typeof D !== 'undefined' && D) D.probeAuth = { password: 'SYNTH-TOKEN-555' };
        const rep = await FEEDBACK.makeReport(''), html = await rep.files.find(f => f.type === 'text/html').text();
        localStorage.removeItem('drift.net.v1'); localStorage.removeItem('drift.authToken'); localStorage.removeItem('otherapp.data');
        return { leak: /SYNTH-(TOKEN|OTHER)/.test(html + JSON.stringify(rep.data)), net: rep.data.saves['drift.net.v1'], other: 'otherapp.data' in rep.data.saves }; }""")
    check('report leaves out sign-in data and other storage (synthetic token redacted, name kept)', not q['leak'] and not q['other'] and 'Tester' in (q['net'] or '') and '[removed]' in (q['net'] or ''), json.dumps(q))
    path = os.path.join(tmp, 'yard.html'); open(path, 'w').write(r['html'])
    check('the page shows the screenshot', '<img alt="Screenshot" src="data:image/jpeg' in r['html'])
    # flight: errors, flight state, log
    pg.evaluate("startDuel('tug'); setSpeed(0); for (let i = 0; i < 40; i++) combatTick(); setTimeout(() => { throw new Error('test boom'); }, 0);")
    pg.wait_for_timeout(300)
    r = pg.evaluate("""async () => { const rep = await FEEDBACK.makeReport(''); const g = rep.data.game;
        return { inFlight: g.inFlight, ships: g.flight && g.flight.ships && g.flight.ships.length, log: (g.flightLog || []).length, errs: rep.data.errors.map(e => e.m),
          html: await rep.files.find(f => f.type === 'text/html').text(), size: rep.files.reduce((a, f) => a + f.size, 0) }; }""")
    check('flight report has the ships, log and the error', r['inFlight'] and r['ships'] == 2 and r['log'] > 0 and any('test boom' in e for e in r['errs']), json.dumps({k: r[k] for k in ['inFlight', 'ships', 'log', 'errs', 'size']}))
    check('report stays small enough to send (< 8 MB)', r['size'] < 8e6, str(r['size']))
    fpath = os.path.join(tmp, 'flight.html'); open(fpath, 'w').write(r['html'])
    # Feedback with game info ticked: the note rides in the file
    pg.evaluate("D.over = D.over || {kind:'draw'}; document.getElementById('duel').hidden = true;")
    pg.evaluate("FEEDBACK.open()"); pg.fill('#fb-text', 'the miners did nothing'); pg.wait_for_timeout(300)
    check('Feedback has the send-info option, ticked', pg.is_checked('#fb-att'))
    n0 = len(dls); pg.click('#fb-send'); pg.wait_for_function("document.getElementById('fb-msg').textContent.includes('Saved')", timeout=20000)
    check('Feedback saves the report when there is no share menu', len(dls) > n0 and 'Saved' in pg.inner_text('#fb-msg'), pg.inner_text('#fb-msg'))
    h = pg.evaluate("async () => (await FEEDBACK.makeReport('the miners did nothing')).files.find(f => f.type === 'text/html').text()")
    check('the note is in the report', 'the miners did nothing' in h)
    check('no page errors but the test one', all('test boom' in e for e in errs), str(errs[:3]))
    b.close()
# unpack with the tool
out = subprocess.run(['python3', os.path.join(ROOT, 'tools', 'bugreport.py'), fpath], capture_output=True, text=True)
check('tools/bugreport.py reads the report', out.returncode == 0 and 'test boom' in out.stdout and os.path.exists(fpath[:-5] + '-saves.json'), out.stdout[-400:] + out.stderr[-400:])
check('tools/bugreport.py writes the screenshot', os.path.exists(fpath[:-5] + '.jpg'))
print('PASS' if ok else 'FAIL')
