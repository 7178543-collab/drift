#!/usr/bin/env python3
"""Build help.html (the in-game Help page) from ChatGPT's Testbench (currently v1.0).

chatgpt/tutorial/ keeps ChatGPT's files exactly as written. This copies the standalone Testbench to help.html and applies
three small fixes (each is asserted, so a changed source fails loudly instead of silently skipping):
  1. "Open game" goes to the game next to it ("./") instead of a GitHub Pages address that may not exist.
  2. The developer-only "Full tutorial draft" download link is removed; the lessons are in Flight school already.
  3. The "Game build" box fills itself from ?build=... (the Help button in the game passes its build stamp).
Run from anywhere:  python3 tools/help.py
"""
import os
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
src = open(os.path.join(ROOT, 'chatgpt', 'tutorial', 'DRIFT-Testbench-v1.0.html'), encoding='utf-8').read()

def swap(s, a, b):
    assert s.count(a) == 1, 'expected exactly one: ' + a[:60]
    return s.replace(a, b)

src = swap(src, '<a href="https://7178543-collab.github.io/drift/" target="_blank" rel="noopener">Open game ↗</a>', '<a href="./" target="_blank" rel="noopener">Open game ↗</a>')
src = swap(src, '<p><a href="player-tutorial.md" download>Full tutorial / developer implementation draft</a>', '<p>')
pre = ("<script>(function(){try{var b=new URLSearchParams(location.search).get('build');if(!b)return;"
       "var go=function(){var e=document.getElementById('build');if(e&&!e.value){e.value=b;e.dispatchEvent(new Event('input',{bubbles:true}));e.dispatchEvent(new Event('change',{bubbles:true}));}};"
       "go();addEventListener('load',go);setTimeout(go,300);}catch(_){}})();</script></body></html>")
src = swap(src, '</script></body></html>', '</script>' + pre)
open(os.path.join(ROOT, 'help.html'), 'w', encoding='utf-8').write(src)
print('built help.html,', len(src), 'bytes')
