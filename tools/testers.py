#!/usr/bin/env python3
"""Make the solo tester package (DRIFT.html + help.html + README + DRIFT-devlog.txt) in ./out-testers/ (not committed). Upload the files to the Drive folder DRIFT-testers."""
import os, re, shutil
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); out = os.path.join(ROOT, 'out-testers'); os.makedirs(out, exist_ok=True)
shutil.copy(os.path.join(ROOT, 'index.html'), os.path.join(out, 'DRIFT.html')); shutil.copy(os.path.join(ROOT, 'help.html'), os.path.join(out, 'help.html'))
build = re.search(r"DRIFT_BUILD = '([0-9.]+)'", open(os.path.join(ROOT, 'index.html')).read()).group(1)
shutil.copy(os.path.join(ROOT, 'docs', 'README-testers.txt'), os.path.join(out, 'README-testers.txt'))
t = open(os.path.join(out, 'README-testers.txt')).read().replace('build 0000.0000', 'build ' + build); open(os.path.join(out, 'README-testers.txt'), 'w').write(t)
print('built', out, build)
import subprocess, sys; subprocess.run([sys.executable, os.path.join(ROOT, 'tools', 'devlog.py')], check=True)   # devlog.html + out-testers/DRIFT-devlog.txt
