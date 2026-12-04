#!/usr/bin/env python3
"""Unpack a DRIFT bug report (DRIFT-bug-*.html from the in-game Bug button or Feedback with game info).

  python3 tools/bugreport.py DRIFT-bug-2026-12-04-10-15-00.html

Prints the summary (build, screen, device, note, errors, flight log tail, shipyard checks) and writes next to the file:
  <name>.jpg          the screenshot
  <name>-saves.json   every localStorage item, exactly as saved (restore them to reproduce)
  <name>-state.json   the live game: shipyard design, checks, flight state
To reproduce: open index.html, then in the console run
  Object.entries(SAVES).forEach(([k, v]) => localStorage.setItem(k, v)); location.reload()
with SAVES = the contents of <name>-saves.json."""
import base64, json, re, sys, os

def main(path):
    h = open(path, encoding='utf-8').read()
    m = re.search(r'<script type="application/json" id="drift-bug">(.*?)</script>', h, re.S)
    if not m: sys.exit('No bug data in ' + path)
    d = json.loads(m.group(1))
    base = path[:-5] if path.endswith('.html') else path
    meta = d.get('meta', {})
    print('DRIFT bug report  build %s  %s' % (meta.get('build'), meta.get('time')))
    print('screen: %s · device %s · %s' % (meta.get('screen'), meta.get('device'), meta.get('app')))
    print('ua: ' + (meta.get('ua') or ''))
    if meta.get('note'): print('\nNOTE: ' + meta['note'])
    errs = d.get('errors') or []
    print('\nERRORS (%d)' % len(errs))
    for e in errs: print('  ' + e.get('m', '') + ('\n    ' + e['stack'].replace('\n', '\n    ') if e.get('stack') else ''))
    for c in d.get('console') or []: print('  console ' + c)
    g = d.get('game') or {}
    print('\nin flight: %s' % g.get('inFlight'))
    log = g.get('flightLog') or []
    if log: print('FLIGHT LOG (last %d)\n  ' % min(20, len(log)) + '\n  '.join(log[-20:]))
    ch = g.get('checks')
    if isinstance(ch, dict): print('SHIPYARD CHECKS\n  ' + '\n  '.join('%s: %s' % (i[0], i[1]) for i in ch.get('issues') or []))
    sh = d.get('shot') or {}
    m2 = re.search(r'src="data:image/jpeg;base64,([^"]+)"', h)
    if m2:
        open(base + '.jpg', 'wb').write(base64.b64decode(m2.group(1)))
        print('\nscreenshot (%s, %sx%s) -> %s.jpg' % (sh.get('how'), sh.get('w'), sh.get('h'), base))
    json.dump(d.get('saves') or {}, open(base + '-saves.json', 'w'), indent=1)
    json.dump(g, open(base + '-state.json', 'w'))
    print('saves (%d) -> %s-saves.json\nstate -> %s-state.json' % (len(d.get('saves') or {}), base, base))

if __name__ == '__main__':
    if len(sys.argv) < 2: sys.exit(__doc__)
    for a in sys.argv[1:]: main(a)
