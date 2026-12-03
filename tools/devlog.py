#!/usr/bin/env python3
"""Build the dev log (reported bugs and fixes) from docs/devlog.md.

Writes devlog.html at the repo root (served by GitHub Pages next to the game) and
out-testers/DRIFT-devlog.txt (plain text for the Drive folder DRIFT-testers; out-testers is git-ignored).
Run:  python3 tools/devlog.py
"""
import os, re, sys, html, json
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SRC = os.path.join(ROOT, 'docs', 'devlog.md')
STATUSES = ['Fixed', 'Open', 'Watching', 'Not a bug']
FIELDS = ['Status', 'Reported by', 'Area', 'Problem', 'Fix']
GAME = 'https://7178543-collab.github.io/drift/'
PAGE = GAME + 'devlog.html'


def parse(text):
    entries, cur = [], None
    for ln in text.splitlines():
        m = re.match(r'^## (\d{4}-\d{2}-\d{2}) · (.+)$', ln)
        if m:
            cur = {'date': m.group(1), 'title': m.group(2).strip()}; entries.append(cur); continue
        m = re.match(r'^- ([A-Za-z ]+): (.+)$', ln)
        if cur is not None and m and m.group(1) in FIELDS:
            cur[m.group(1)] = m.group(2).strip()
    bad = []
    for e in entries:
        miss = [f for f in FIELDS if f not in e]
        if miss: bad.append(f"{e['date']} {e['title']}: missing {', '.join(miss)}")
        elif e['Status'] not in STATUSES: bad.append(f"{e['date']} {e['title']}: status '{e['Status']}' not one of {STATUSES}")
    if bad: sys.exit('devlog.md problems:\n  ' + '\n  '.join(bad))
    entries.sort(key=lambda e: e['date'], reverse=True)   # stable: keeps file order within a day
    return entries


def cap(s):
    return s[:1].upper() + s[1:]


def nice_date(d):
    y, m, dd = d.split('-'); return ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'][int(m) - 1] + ' ' + str(int(dd)) + ', ' + y


def linkify(s):
    s = html.escape(s)
    return re.sub(r'(https://[^\s)<]+)', r'<a href="\1">\1</a>', s)


def build_html(es):
    counts = {s: sum(e['Status'] == s for e in es) for s in STATUSES}
    cards = []
    for e in es:
        st = e['Status']; cls = st.lower().replace(' ', '-')
        cards.append(f'''<article class="e" data-s="{cls}" data-q="{html.escape((e['title'] + ' ' + e['Area'] + ' ' + e['Reported by'] + ' ' + e['Problem'] + ' ' + e['Fix']).lower())}">
  <div class="meta"><span class="pill {cls}">{html.escape(st)}</span><time datetime="{e['date']}">{nice_date(e['date'])}</time><span class="area">{html.escape(e['Area'])}</span></div>
  <h2>{html.escape(e['title'])}</h2>
  <p class="who">Reported by {html.escape(e['Reported by'])}</p>
  <dl><dt>What happened</dt><dd>{linkify(cap(e['Problem']))}</dd><dt>{'What we did' if st != 'Watching' and st != 'Open' else 'Where it stands'}</dt><dd>{linkify(cap(e['Fix']))}</dd></dl>
</article>''')
    open_n = counts['Open'] + counts['Watching']
    return f'''<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>DRIFT Dev Log</title>
<meta name="description" content="Bugs DRIFT testers reported, and what we did about each one.">
<style>
:root {{ --bg: #0a0f18; --card: #131d2d; --line: #26354e; --ink: #e6e9ee; --dim: #8592a8; --acc: #ffb547; --ok: #5fd39a; --warn: #ffcf5a; --bad: #ff6b6b; --info: #6ab0ff; }}
@media (prefers-color-scheme: light) {{ :root:not([data-theme="dark"]) {{ --bg: #f4f6fa; --card: #ffffff; --line: #cfd7e4; --ink: #1a2230; --dim: #5a6578; --acc: #b86b00; --ok: #1f8a57; --warn: #9a6a00; --bad: #c0392b; --info: #2b6cb0; }} }}
:root[data-theme="light"] {{ --bg: #f4f6fa; --card: #ffffff; --line: #cfd7e4; --ink: #1a2230; --dim: #5a6578; --acc: #b86b00; --ok: #1f8a57; --warn: #9a6a00; --bad: #c0392b; --info: #2b6cb0; }}
* {{ box-sizing: border-box; }}
body {{ margin: 0; background: var(--bg); color: var(--ink); font: 16px/1.5 system-ui, -apple-system, "Segoe UI", Roboto, sans-serif; -webkit-text-size-adjust: 100%; }}
main {{ max-width: 720px; margin: 0 auto; padding: 20px 16px 60px; }}
h1 {{ margin: 0 0 2px; font-size: 28px; letter-spacing: 0.08em; color: var(--acc); }}
.sub {{ color: var(--dim); margin: 0 0 14px; }}
.sum {{ display: flex; gap: 8px; flex-wrap: wrap; margin: 0 0 12px; }}
.sum b {{ font-variant-numeric: tabular-nums; }}
.box {{ background: var(--card); border: 1px solid var(--line); border-radius: 12px; padding: 12px 14px; margin: 0 0 14px; font-size: 15px; }}
.box p {{ margin: 0; }}
.tools {{ display: flex; gap: 8px; flex-wrap: wrap; margin: 0 0 14px; position: sticky; top: 0; background: var(--bg); padding: 8px 0; z-index: 1; }}
.tools button {{ font: inherit; font-size: 14px; font-weight: 600; min-height: 40px; padding: 0 14px; border-radius: 20px; border: 1px solid var(--line); background: var(--card); color: var(--ink); cursor: pointer; }}
.tools button[aria-pressed="true"] {{ border-color: var(--acc); color: var(--acc); }}
.tools input {{ flex: 1 1 160px; min-width: 0; font: inherit; font-size: 16px; min-height: 40px; padding: 0 12px; border-radius: 20px; border: 1px solid var(--line); background: var(--card); color: var(--ink); }}
.e {{ background: var(--card); border: 1px solid var(--line); border-radius: 12px; padding: 12px 14px; margin: 0 0 10px; }}
.e h2 {{ margin: 6px 0 2px; font-size: 18px; line-height: 1.3; }}
.meta {{ display: flex; gap: 8px; align-items: center; flex-wrap: wrap; font-size: 13px; color: var(--dim); }}
.pill {{ font-weight: 700; font-size: 12px; padding: 2px 9px; border-radius: 10px; border: 1px solid currentColor; }}
.pill.fixed {{ color: var(--ok); }} .pill.open {{ color: var(--bad); }} .pill.watching {{ color: var(--warn); }} .pill.not-a-bug {{ color: var(--info); }}
.area {{ border-left: 1px solid var(--line); padding-left: 8px; }}
.who {{ margin: 0 0 6px; color: var(--dim); font-size: 14px; }}
dl {{ margin: 0; }} dt {{ font-size: 12px; font-weight: 700; text-transform: uppercase; letter-spacing: 0.06em; color: var(--dim); margin-top: 6px; }}
dd {{ margin: 2px 0 0; }}
.none {{ color: var(--dim); text-align: center; display: none; }}
a {{ color: var(--acc); overflow-wrap: anywhere; }}
footer {{ color: var(--dim); font-size: 13px; text-align: center; margin-top: 20px; }}
</style>
</head>
<body>
<main>
  <h1>DRIFT dev log</h1>
  <p class="sub">Bugs you reported, and what we did about each one. Newest first.</p>
  <div class="sum"><span><b>{len(es)}</b> reports</span>·<span><b>{counts['Fixed']}</b> fixed</span>·<span><b>{open_n}</b> still open or being watched</span></div>
  <div class="box"><p><b>Found something?</b> Tap <b>Feedback</b> in the game (it sends your build number with it) or tell Taylor. <a href="./">Play DRIFT</a> · <a href="survey.html">2-minute survey</a></p></div>
  <div class="tools" role="toolbar" aria-label="Filter">
    <button type="button" data-f="all" aria-pressed="true">All</button>
    <button type="button" data-f="open" aria-pressed="false">Open ({open_n})</button>
    <button type="button" data-f="fixed" aria-pressed="false">Fixed ({counts['Fixed']})</button>
    <input type="search" id="q" placeholder="Search: iPhone, lock, heat…" aria-label="Search">
  </div>
  <div id="list">
{chr(10).join(cards)}
  </div>
  <p class="none" id="none">Nothing matches.</p>
  <footer>Updated {nice_date(es[0]['date'])} · made from docs/devlog.md in the DRIFT repo</footer>
</main>
<script>
(() => {{
  const btns = [...document.querySelectorAll('.tools button')], q = document.getElementById('q'), es = [...document.querySelectorAll('.e')];
  let f = 'all';
  try {{ const m = /[?&]show=(open|fixed)/.exec(location.search); if (m) f = m[1]; }} catch (_) {{}}
  const run = () => {{
    const t = q.value.trim().toLowerCase(); let n = 0;
    es.forEach(e => {{ const s = e.dataset.s, okF = f === 'all' || (f === 'open' ? (s === 'open' || s === 'watching') : s === f), okQ = !t || e.dataset.q.includes(t);
      e.hidden = !(okF && okQ); if (!e.hidden) n++; }});
    btns.forEach(b => b.setAttribute('aria-pressed', b.dataset.f === f));
    document.getElementById('none').style.display = n ? 'none' : 'block';
  }};
  btns.forEach(b => b.addEventListener('click', () => {{ f = b.dataset.f; run(); }}));
  q.addEventListener('input', run); run();
}})();
</script>
</body>
</html>
'''


def build_txt(es):
    counts = {s: sum(e['Status'] == s for e in es) for s in STATUSES}
    out = ['DRIFT DEV LOG: reported bugs and fixes', f'Updated {nice_date(es[0]["date"])}  ·  {len(es)} reports, {counts["Fixed"]} fixed, {counts["Open"] + counts["Watching"]} open or watched', '',
           'Nicer version with search: ' + PAGE, 'Play: ' + GAME, 'Found something? Tap Feedback in the game, or tell Taylor.', '', '=' * 60]
    for e in es:
        out += ['', f"[{e['Status'].upper()}]  {nice_date(e['date'])}  ·  {e['Area']}", e['title'], f"Reported by: {e['Reported by']}",
                'What happened: ' + cap(e['Problem']), ('What we did: ' if e['Status'] in ('Fixed', 'Not a bug') else 'Where it stands: ') + cap(e['Fix']), '-' * 60]
    return '\n'.join(out) + '\n'


if __name__ == '__main__':
    es = parse(open(SRC, encoding='utf-8').read())
    open(os.path.join(ROOT, 'devlog.html'), 'w', encoding='utf-8').write(build_html(es))
    od = os.path.join(ROOT, 'out-testers'); os.makedirs(od, exist_ok=True)
    open(os.path.join(od, 'DRIFT-devlog.txt'), 'w', encoding='utf-8').write(build_txt(es))
    print(f'devlog: {len(es)} entries -> devlog.html, out-testers/DRIFT-devlog.txt')
