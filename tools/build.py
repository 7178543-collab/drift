#!/usr/bin/env python3
"""Splice src/duel.{js,html,css} into index.html (the single-file playable build).

index.html holds the shipyard; the combat screen lives in src/ and is pasted into
three marked regions. chatgpt/hangar.js is pasted verbatim into its own <script>;
src/tuning.js + src/rpg.js + src/helm.js + src/flight.js + src/laws.js + src/gunyard.js + src/feedback.js + src/devtune.js go in another;
feedback.js gets the build stamp (Toronto MMDD.HHMM).
Run from anywhere:  python3 tools/build.py
"""
import os, re, subprocess, sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
p = lambda *a: os.path.join(ROOT, *a)

h = open(p('index.html'), encoding='utf-8').read()
js = open(p('src', 'duel.js'), encoding='utf-8').read().rstrip() + '\n' + open(p('src', 'race.js'), encoding='utf-8').read() + '\n' + open(p('src', 'tutorial.js'), encoding='utf-8').read() + '\n' + open(p('src', 'tester.js'), encoding='utf-8').read()   # the race track shares the duel script
dh = open(p('src', 'duel.html'), encoding='utf-8').read()
css = open(p('src', 'duel.css'), encoding='utf-8').read()

# JS: from the DUEL marker to the end of that <script>
s = h.index('// ======================= DUEL'); e = h.index('</script>', s)
h = h[:s] + js.rstrip() + '\n' + h[e:]
# HTML: the <section class="duel"> block
s = h.index('<section class="duel"'); e = h.index('</section>', s) + len('</section>')
h = h[:s] + dh.strip() + h[e:]
# CSS: from the duel marker to </style>
s = h.index('/* ---------- Launch button + duel screen ---------- */'); e = h.index('</style>', s)
h = h[:s] + css.rstrip() + '\n' + h[e:]

# Hangar: chatgpt/hangar.js pasted verbatim into its own <script>, just before the duel script
hg = open(p('chatgpt', 'hangar.js'), encoding='utf-8').read()
HM = '// ======================= HANGAR: generated from chatgpt/hangar.js by tools/build.py, do not edit here'
if HM in h:
    s = h.index(HM); e = h.index('</script>', s)
    h = h[:s] + HM + '\n' + hg.rstrip() + '\n' + h[e:]
else:
    s = h.index('<script>\n// ======================= DUEL')
    h = h[:s] + '<script>\n' + HM + '\n' + hg.rstrip() + '\n</script>\n' + h[s:]

# Laws + gun designer: src/laws.js and src/gunyard.js in their own <script>, just before the hangar one
from datetime import datetime
from zoneinfo import ZoneInfo
stamp = datetime.now(ZoneInfo('America/Toronto')).strftime('%m%d.%H%M')
fb = open(p('src', 'feedback.js'), encoding='utf-8').read().replace("const DRIFT_BUILD = 'dev';", f"const DRIFT_BUILD = '{stamp}';")
rg = (open(p('src', 'tuning.js'), encoding='utf-8').read().rstrip() + '\n' + open(p('src', 'rpg.js'), encoding='utf-8').read().rstrip() + '\n' + open(p('src', 'heat.js'), encoding='utf-8').read().rstrip() + '\n' + open(p('src', 'switches.js'), encoding='utf-8').read().rstrip() + '\n' + open(p('src', 'helm.js'), encoding='utf-8').read().rstrip() + '\n' + open(p('src', 'flight.js'), encoding='utf-8').read().rstrip() + '\n' + open(p('src', 'laws.js'), encoding='utf-8').read().rstrip() + '\n' + open(p('src', 'gunyard.js'), encoding='utf-8').read().rstrip() + '\n' + open(p('src', 'modyard.js'), encoding='utf-8').read().rstrip()
      + '\n' + fb.rstrip() + '\n' + open(p('src', 'net.js'), encoding='utf-8').read().rstrip() + '\n' + open(p('src', 'launcher.js'), encoding='utf-8').read().rstrip()
      + '\n' + open(p('src', 'devtune.js'), encoding='utf-8').read().rstrip())
RM = '// ======================= RANGE+LAWS: generated from src/laws.js and src/gunyard.js by tools/build.py, do not edit here'
if RM in h:
    s = h.index(RM); e = h.index('</script>', s)
    h = h[:s] + RM + '\n' + rg + '\n' + h[e:]
else:
    s = h.index('<script>\n' + HM)
    h = h[:s] + '<script>\n' + RM + '\n' + rg + '\n</script>\n' + h[s:]

open(p('index.html'), 'w', encoding='utf-8').write(h)

# syntax-check every inline script
bad = 0
for i, m in enumerate(re.findall(r'<script>(.*?)</script>', h, re.S)):
    tmp = f'/tmp/drift_check_{i}.js'
    open(tmp, 'w').write(m)
    r = subprocess.run(['node', '--check', tmp], capture_output=True, text=True)
    if r.returncode:
        bad += 1; print(r.stderr)
print('built index.html,', 'scripts OK' if not bad else f'{bad} script(s) FAILED')
sys.exit(1 if bad else 0)
