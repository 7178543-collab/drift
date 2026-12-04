# Phill (ChatGPT) review, Dec 3: "Add a release check that catches mismatches in starter name and rack sizes."
# The starter in the game, the rules page (docs/rules.md, the current-build page) and the ammo rack sizes in TUNING must agree.
# help.html (ChatGPT's Testbench) is checked too, but only warns: Claude doesn't edit it; a mismatch goes to ChatGPT in HANDOFF.md.
import os, re, json
from playwright.sync_api import sync_playwright
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
ok = True
def check(name, cond, info=''):
    global ok; ok &= bool(cond); print(('OK  ' if cond else 'BAD ') + name, info)
def warn(name, cond, info=''):
    print(('OK  ' if cond else 'WARN ') + name, info)
with sync_playwright() as p:
    b = p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox'])
    pg = b.new_page(); pg.route('**/fonts.googleapis.com/**', lambda r: r.abort())
    pg.goto('file://' + os.path.join(ROOT, 'index.html')); pg.evaluate("localStorage.clear()"); pg.reload(); pg.wait_for_timeout(500)
    g = pg.evaluate("""()=>({ starter: [...CURRENT][0], current: [...CURRENT], racks: Object.fromEntries(Object.entries(TUNING.ammo.rack).map(([k,v])=>[k,v.capacity])),
        pod: TUNING.pod, build: DRIFT_BUILD })""")
    b.close()
print('game:', json.dumps(g))
check('one current ship', len(g['current']) == 1, str(g['current']))
starter, R = g['starter'], g['racks']
rules = open(os.path.join(ROOT, 'docs', 'rules.md'), encoding='utf-8').read()
check('rules page names the starter', ('starter is the ' + starter) in rules)
m = re.search(r'small 1x1 (\d+) rounds.*?medium 2x2 (\d+) rounds.*?large 4x2 (\d+) rounds', rules)
check('rules page rack sizes match TUNING', m and [int(x) for x in m.groups()] == [R['ammoS'], R['ammoM'], R['ammoL']], str(m and m.groups()) + ' vs ' + str(R))
check('rules page pod warp numbers match TUNING', (str(g['pod']['shipWarpCost']) + ' battery, ' + str(g['pod']['shipWarpCharge']) + ' s') in rules and ('a ' + str(g['pod']['store']) + ' battery') in rules)
launcher = open(os.path.join(ROOT, 'src', 'launcher.js'), encoding='utf-8').read()
check('launcher first-flight text names the starter', 'the <b>' + starter + '</b>' in launcher or 'the ' + starter + '.' in launcher, starter)
helpp = open(os.path.join(ROOT, 'help.html'), encoding='utf-8').read()
warn('Help mentions the starter (' + starter + ')', starter in helpp)
nums = set(int(x) for x in re.findall(r'(\d+)\s*rounds', helpp))
warn('Help rack sizes match TUNING (' + '/'.join(str(R[k]) for k in ['ammoS', 'ammoM', 'ammoL']) + ')', {R['ammoS'], R['ammoM'], R['ammoL']} <= nums, 'Help says: ' + str(sorted(nums)))
print('PASS' if ok else 'FAIL')
