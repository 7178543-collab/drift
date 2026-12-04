// ======================= FEEDBACK: build number + "send feedback" sheet
// DRIFT_BUILD is stamped by tools/build.py each build. Testers tap Feedback, type a note,
// and the phone's share sheet sends it (text, WhatsApp, email...) with the build number,
// device, any recent errors and, if ticked, their current ship and gun designs.
const DRIFT_BUILD = 'dev';

const FEEDBACK = (() => {
  const errors = [], errorsAll = [];   // errors: the last 5 (feedback text); errorsAll: the last 30 with stacks (bug reports)
  const keep = (m, stack) => { errors.push(String(m).slice(0, 200)); if (errors.length > 5) errors.shift(); errorsAll.push({ t: new Date().toISOString(), m: String(m).slice(0, 400), stack: stack ? String(stack).slice(0, 1500) : '' }); if (errorsAll.length > 30) errorsAll.shift(); };
  addEventListener('error', e => keep((e.message || 'error') + (e.filename ? ' @' + e.filename.split('/').pop() + ':' + e.lineno : ''), e.error && e.error.stack));
  addEventListener('unhandledrejection', e => keep('promise: ' + (e.reason && e.reason.message || e.reason), e.reason && e.reason.stack));
  const consoleTail = [];   // console errors and warnings, for bug reports
  ['error', 'warn'].forEach(k => { const f = console[k]; console[k] = function (...a) { try { consoleTail.push(k + ': ' + a.map(x => x && x.stack ? x.stack : typeof x === 'object' ? (() => { try { return JSON.stringify(x); } catch (_) { return String(x); } })() : String(x)).join(' ').slice(0, 600)); if (consoleTail.length > 40) consoleTail.shift(); } catch (_) {} return f.apply(this, a); }; });

  const css = `
.fb-tag { font-family: var(--mono, monospace); font-size: 10px; color: var(--dim, #8592a8); letter-spacing: 0; text-transform: none; margin-left: 6px; }
.fb-back { position: fixed; inset: 0; background: rgba(5,8,14,0.75); z-index: 200; display: none; align-items: center; justify-content: center; padding: 10px; }
.fb-back.on { display: flex; }
.fb-box { background: var(--panel, #131d2d); border: 1px solid var(--line, #26354e); border-radius: 12px; width: min(560px, 100%); max-height: 100%; overflow: auto; padding: 12px; display: flex; flex-direction: column; gap: 8px; color: var(--ink, #dde5f0); font-family: var(--sans, sans-serif); }
.fb-box h2 { margin: 0; font-size: 16px; }
.fb-box textarea { width: 100%; box-sizing: border-box; min-height: 90px; background: var(--bg, #0d1420); color: inherit; border: 1px solid var(--line, #26354e); border-radius: 8px; padding: 8px; font: inherit; resize: vertical; }
.fb-box .fb-row { display: flex; gap: 8px; align-items: center; flex-wrap: wrap; }
.fb-box .fb-row .spacer { flex: 1; }
.fb-box small { color: var(--dim, #8592a8); }
.fb-box label { display: flex; gap: 6px; align-items: center; font-size: 14px; }
.fb-msg { color: var(--good, #5fd39a); font-size: 14px; min-height: 1em; }
.bug-sheet { position: fixed; left: 50%; bottom: 14px; transform: translateX(-50%); z-index: 210; display: none; align-items: center; gap: 8px; flex-wrap: wrap; justify-content: center;
  max-width: calc(100vw - 24px); background: var(--panel, #131d2d); border: 1px solid var(--warn, #ffb547); border-radius: 12px; padding: 8px 10px; color: var(--ink, #dde5f0); font: 14px var(--sans, sans-serif); box-shadow: 0 6px 24px rgba(0,0,0,0.5); }
.bug-sheet.on { display: flex; }
.bug-sheet .btn[hidden] { display: none; }
.bug-btn { white-space: nowrap; }
@media (max-width: 900px) { .bug-btn .bug-word { display: none; } }   /* phones: the top bar is full, the bug alone says it */`;

  // ---------- bug report (Taylor, Dec 4: "a bug report that takes full game state and saves and a screenshot. One button for the player")
  // One tap: screenshot + every save + the live game (shipyard design, flight state, log, errors) in one file that opens in any
  // browser, sent through the share menu. Claude unpacks it with tools/bugreport.py.
  const H2C = 'https://cdnjs.cloudflare.com/ajax/libs/html2canvas/1.4.1/html2canvas.min.js';
  let h2c = null;
  const loadH2C = () => h2c || (h2c = new Promise((ok, no) => {
    if (window.html2canvas) return ok(window.html2canvas);
    const s = document.createElement('script'); s.src = H2C; s.onload = () => window.html2canvas ? ok(window.html2canvas) : no(new Error('html2canvas missing'));
    s.onerror = () => { h2c = null; no(new Error('offline')); }; document.head.appendChild(s); setTimeout(() => no(new Error('slow')), 6000);
  }));
  const skipEl = el => el.classList && (el.classList.contains('fb-back') || el.classList.contains('bug-sheet'));
  function canvasShot() {   // offline: paste every visible canvas where it sits on screen (the flight view and the ship grid are canvases)
    const W = innerWidth, Hh = innerHeight, c = document.createElement('canvas'); c.width = W; c.height = Hh;
    const g = c.getContext('2d'); g.fillStyle = getComputedStyle(document.body).backgroundColor || '#0a0f18'; g.fillRect(0, 0, W, Hh);
    document.querySelectorAll('canvas').forEach(cv => { const r = cv.getBoundingClientRect(); if (r.width < 2 || r.height < 2 || r.bottom < 0 || r.top > Hh || !cv.width) return; try { g.drawImage(cv, r.left, r.top, r.width, r.height); } catch (_) {} });
    return c;
  }
  async function screenshot() {
    let c = null, how = 'page';
    try { const f = await loadH2C(); c = await Promise.race([f(document.body, { backgroundColor: null, scale: 1, logging: false, useCORS: true, x: scrollX, y: scrollY, width: innerWidth, height: innerHeight, windowWidth: innerWidth, windowHeight: innerHeight, ignoreElements: skipEl }), new Promise((_, no) => setTimeout(() => no(new Error('slow')), 8000))]); }
    catch (_) { c = null; }
    if (!c) { how = 'canvases only'; try { c = canvasShot(); } catch (_) { return { how: 'none', url: '' }; } }
    let url = ''; try { url = c.toDataURL('image/jpeg', 0.82); } catch (_) {}
    return { how, url, w: c.width, h: c.height };
  }
  function snap(v, depth = 0, seen = new WeakSet()) {   // a JSON-safe copy of live game objects: no loops, no DOM, no functions, long lists cut
    if (v === null || typeof v !== 'object') return typeof v === 'function' ? undefined : typeof v === 'number' && !isFinite(v) ? String(v) : v;
    if (typeof Node !== 'undefined' && v instanceof Node) return '[' + (v.id ? '#' + v.id : v.nodeName) + ']';
    if (ArrayBuffer.isView(v)) return '[' + v.constructor.name + ' x' + v.length + ']';
    if (seen.has(v)) return '[ref' + (v.name ? ' ' + v.name : v.t ? ' ' + v.t : '') + ']';
    if (depth > 7) return '[deep]';
    seen.add(v);
    if (v instanceof Map) v = Object.fromEntries(v); else if (v instanceof Set) v = [...v];
    if (Array.isArray(v)) { const out = v.slice(0, 400).map(x => snap(x, depth + 1, seen)); if (v.length > 400) out.push('[+' + (v.length - 400) + ' more]'); return out; }
    const out = {}; let n = 0;
    for (const k in v) { if (++n > 300) { out['…'] = 'more keys cut'; break; } if (k === 'frames' || k === 'trail' || k === 'fx' || k === 'grid' || k === 'sprites' || k === 'img') { out[k] = Array.isArray(v[k]) ? '[' + v[k].length + ' cut]' : '[cut]'; continue; } let x; try { x = v[k]; } catch (_) { continue; } const s = snap(x, depth + 1, seen); if (s !== undefined) out[k] = s; }
    return out;
  }
  function gameState() {
    const g = {};
    try { if (typeof state !== 'undefined') g.shipyard = snap(state); } catch (e) { g.shipyard = 'error: ' + e.message; }
    try { if (typeof analyse === 'function') { const a = analyse(); g.checks = { issues: a.issues, gain: a.gen, store: a.store, mass: a.mass, cargo: a.cargo, pGain: a.pGain, pUse: a.pUse }; } } catch (e) { g.checks = 'error: ' + e.message; }
    try { if (typeof D !== 'undefined' && D) { g.flight = snap(D); g.flightLog = (D.log || []).slice(-80).map(l => 'T' + l.t + ' ' + l.text); } } catch (e) { g.flight = 'error: ' + e.message; }
    try { const el = document.getElementById('duel'); g.inFlight = !!(el && !el.hidden); } catch (_) {}
    return g;
  }
  // Privacy (Phill, Dec 3): a report never carries sign-in data. Only the game's own saves (drift.*) go in, and any field
  // whose name looks like a credential (the Online token, passwords, sessions, keys) is replaced, in saves and in the game state.
  const SECRET = /token|passw|secret|session|auth|cookie|apikey|api_key|credential/i;
  const REMOVED = '[removed]';
  function scrub(v, depth) {
    if (depth > 12 || v === null || typeof v !== 'object') return v;
    if (Array.isArray(v)) return v.map(x => scrub(x, depth + 1));
    const out = {}; for (const k in v) out[k] = SECRET.test(k) ? REMOVED : scrub(v[k], depth + 1); return out;
  }
  function saves() {
    const o = {};
    try { for (let i = 0; i < localStorage.length; i++) {
      const k = localStorage.key(i); if (!/^drift[.\-_]/.test(k) || SECRET.test(k)) continue;   // other sites' or tools' storage stays out
      const raw = localStorage.getItem(k); let v = raw;
      try { const j = JSON.parse(raw); if (j && typeof j === 'object') v = JSON.stringify(scrub(j, 0)); } catch (_) {}
      o[k] = v;
    } } catch (_) {}
    return o;
  }
  function meta(note) {
    return { build: DRIFT_BUILD, time: new Date().toISOString(), note: note || '', screen: where(), url: location.origin + location.pathname,
      device: innerWidth + '×' + innerHeight + ' @' + (devicePixelRatio || 1), ua: navigator.userAgent,
      app: matchMedia('(display-mode: fullscreen), (display-mode: standalone)').matches ? 'installed' : 'browser' };
  }
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  async function makeReport(note, shotUrl) {
    const shot = shotUrl ? shotUrl : await screenshot(), m = meta(note), data = { v: 1, meta: m, errors: errorsAll.slice(), console: consoleTail.slice(), game: scrub(gameState(), 0), saves: saves(), shot: { how: shot.how, w: shot.w, h: shot.h } };
    const json = JSON.stringify(data).replace(/</g, '\\u003c');
    const g = data.game, log = g.flightLog || [], iss = g.checks && Array.isArray(g.checks.issues) ? g.checks.issues.map(x => x[0] + ': ' + x[1]) : [];
    const html = '<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>DRIFT bug ' + esc(m.build) + ' ' + esc(m.time.slice(0, 16)) + '</title>'
      + '<style>body{background:#0b111b;color:#dde5f0;font:14px/1.45 system-ui,sans-serif;margin:0;padding:16px;max-width:1100px}h1{font-size:18px;margin:0 0 4px}h2{font-size:14px;margin:18px 0 6px;color:#ffb547}img{max-width:100%;border:1px solid #26354e;border-radius:8px}pre{white-space:pre-wrap;word-break:break-word;background:#131d2d;padding:8px;border-radius:8px;font:12px/1.4 ui-monospace,monospace}small{color:#8592a8}</style></head><body>'
      + '<h1>DRIFT bug report</h1><small>Build ' + esc(m.build) + ' · ' + esc(m.time) + ' · ' + esc(m.screen) + ' · ' + esc(m.device) + ' · ' + esc(m.app) + '</small>'
      + (m.note ? '<h2>Note</h2><pre>' + esc(m.note) + '</pre>' : '')
      + (shot.url ? '<h2>Screen</h2><img alt="Screenshot" src="' + shot.url + '">' : '<h2>Screen</h2><p><small>No screenshot.</small></p>')
      + '<h2>Errors</h2><pre>' + (data.errors.length || data.console.length ? esc(data.errors.map(e => e.m + (e.stack ? '\n' + e.stack : '')).concat(data.console).join('\n\n')) : 'none') + '</pre>'
      + (log.length ? '<h2>Flight log (last ' + log.length + ')</h2><pre>' + esc(log.join('\n')) + '</pre>' : '')
      + (iss.length ? '<h2>Shipyard checks</h2><pre>' + esc(iss.join('\n')) + '</pre>' : '')
      + '<h2>Saves</h2><small>' + Object.keys(data.saves).length + ' saved items and the full game state are inside this file, for Claude (tools/bugreport.py).</small>'
      + '<script type="application/json" id="drift-bug">' + json + '<\/script></body></html>';
    const stamp = m.time.slice(0, 19).replace(/[:T]/g, '-'), name = 'DRIFT-bug-' + stamp;
    const files = [new File([html], name + '.html', { type: 'text/html' })];
    if (shot.url) { try { const b = await (await fetch(shot.url)).blob(); files.unshift(new File([b], name + '.jpg', { type: 'image/jpeg' })); } catch (_) {} }
    return { files, name, data, shotUrl: shot };
  }
  function download(f) { const a = document.createElement('a'); a.href = URL.createObjectURL(f); a.download = f.name; document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 4000); }
  async function shareFiles(files, text) {   // true: sent; 'cancel': they backed out; false: no share menu here (or it needs a fresh tap)
    if (navigator.share && navigator.canShare) {
      for (const set of [files, files.filter(f => f.type === 'text/html')]) {
        if (!set.length || !navigator.canShare({ files: set })) continue;
        try { await navigator.share({ files: set, title: 'DRIFT bug report', text }); return true; }
        catch (e) { if (e && e.name === 'AbortError') return 'cancel'; if (e && e.name === 'NotAllowedError') return false; }
      }
    }
    return false;
  }
  let sheet = null;
  function bugSheet(msg, rep) {   // shown while the report is made, and if the share menu needs one more tap
    if (!sheet) {
      sheet = document.createElement('div'); sheet.className = 'bug-sheet'; sheet.setAttribute('role', 'status');
      sheet.innerHTML = '<span class="bug-msg"></span><button class="btn primary" type="button" data-k="send">Send</button><button class="btn" type="button" data-k="save">Save file</button><button class="btn" type="button" data-k="x">Close</button>';
      document.body.appendChild(sheet);
      sheet.addEventListener('click', async e => { const k = e.target.dataset && e.target.dataset.k, r = sheet.rep; if (!k) return;
        if (k === 'x') return hideSheet();
        if (k === 'save' && r) { r.files.forEach(download); return bugSheet('Saved to your downloads. Send ' + r.name + '.html to Taylor.', r); }
        if (k === 'send' && r) { const ok = await shareFiles(r.files, 'DRIFT bug report, build ' + DRIFT_BUILD); if (ok === true) { bugSheet('Sent. Thanks!'); setTimeout(hideSheet, 1500); } else if (ok === false) { r.files.forEach(download); bugSheet('No share menu here, so it was saved to your downloads. Send ' + r.name + '.html to Taylor.', r); } } });
    }
    sheet.rep = rep || null; sheet.querySelector('.bug-msg').textContent = msg;
    sheet.querySelectorAll('button[data-k="send"],button[data-k="save"]').forEach(b => { b.hidden = !rep; });
    sheet.classList.add('on');
  }
  function hideSheet() { if (sheet) sheet.classList.remove('on'); }
  let busy = false;
  async function bug() {
    if (busy) return; busy = true;
    try {
      const rep = await makeReport('');
      bugSheet('Bug report ready: a screenshot, your saves and the game state.', rep);
      const ok = await shareFiles(rep.files, 'DRIFT bug report, build ' + DRIFT_BUILD);   // most phones allow this straight away; if not, the Send button does it
      if (ok === true) { bugSheet('Sent. Thanks!'); setTimeout(hideSheet, 1500); }
    } catch (e) { bugSheet('Could not make the report: ' + (e && e.message || e)); }
    finally { busy = false; }
  }
  function bugButton(where, before, small) {
    if (!where) return;
    const b = document.createElement('button'); b.className = 'btn bug-btn'; b.type = 'button'; b.innerHTML = small ? '🐞' : '🐞<span class="bug-word"> Bug</span>'; b.setAttribute('aria-label', 'Bug report');
    b.title = 'Report a bug: sends a screenshot, your saves and the game state to Taylor. Add a message with Feedback.'; b.setAttribute('aria-label', 'Report a bug');
    b.addEventListener('click', bug); where.insertBefore(b, before || null); return b;
  }

  let styled = false;   // Dec 4: the styles used to load only when the Feedback box first opened, so the top-bar tag and Bug button went unstyled
  function styles() { if (styled) return; styled = true; const st = document.createElement('style'); st.textContent = css; document.head.appendChild(st); }
  let back = null;
  function build() {
    styles();
    back = document.createElement('div'); back.className = 'fb-back';
    back.innerHTML = `<div class="fb-box" role="dialog" aria-label="Send feedback">
  <h2>Feedback</h2>
  <small>What happened, what felt good or bad? Your note goes out through your phone's share menu, so send it to Taylor however you usually message him.</small>
  <textarea id="fb-text" placeholder="e.g. the railgun melted way too fast, or the Guns screen buttons are too small"></textarea>
  <label><input type="checkbox" id="fb-att" checked> Send game info: a screenshot, my saves and the game state</label>
  <div class="fb-msg" id="fb-msg" aria-live="polite"></div>
  <div class="fb-row"><small>Build ${DRIFT_BUILD} · <a href="help.html?build=${DRIFT_BUILD}" target="_blank" rel="noopener" style="color:#7fd1ff">Help &amp; wiki</a></small><span class="spacer"></span>
    <button class="btn" id="fb-menu" type="button">Main menu</button>
    <button class="btn" id="fb-cancel" type="button">Cancel</button>
    <button class="btn primary" id="fb-send" type="button">Send</button></div>
</div>`;
    document.body.appendChild(back);
    back.querySelector('#fb-menu').addEventListener('click', () => { close(); if (typeof LAUNCHER !== 'undefined') LAUNCHER.open(); });
    back.addEventListener('click', e => { if (e.target === back) close(); });
    back.querySelector('#fb-cancel').addEventListener('click', close);
    back.querySelector('#fb-send').addEventListener('click', send);
  }

  function where() {
    const open = [...document.querySelectorAll('[role="dialog"]')].filter(d => d !== (back && back.firstElementChild) && d.getClientRects().length > 0).map(d => d.getAttribute('aria-label'));
    return open.length ? open.join(', ') : 'shipyard';
  }

  function report() {
    const note = back.querySelector('#fb-text').value.trim() || '(no note)';
    const lines = ['DRIFT feedback', note, '', '--',
      'build ' + DRIFT_BUILD, 'screen ' + where(),
      'device ' + innerWidth + '×' + innerHeight + ' · ' + navigator.userAgent.replace(/\s*\([^)]*\)\s*/, ' ').slice(0, 120),
      'app ' + (matchMedia('(display-mode: fullscreen), (display-mode: standalone)').matches ? 'installed' : 'browser')];
    if (errors.length) lines.push('errors:', ...errors.map(e => '  ' + e));
    return lines.join('\n');
  }

  async function send() {
    const text = report(), msg = back.querySelector('#fb-msg');
    if (back.querySelector('#fb-att').checked) {   // the note travels inside the bug report file, plus as the message text
      msg.textContent = 'Making the report…';
      let rep; try { const first = await pending; rep = await makeReport(back.querySelector('#fb-text').value.trim(), first && first.shotUrl); } catch (e) { rep = null; }
      if (rep) {
        const ok = await shareFiles(rep.files, text);
        if (ok === true) { msg.textContent = 'Sent. Thanks!'; setTimeout(close, 900); return; }
        if (ok === 'cancel') { msg.textContent = ''; return; }
        rep.files.forEach(download); msg.textContent = 'Saved to your downloads (' + rep.name + '.html). Send it to Taylor with your note.';
        try { await navigator.clipboard.writeText(text); msg.textContent += ' Your note is copied too.'; } catch (_) {}
        return;
      }
    }
    if (navigator.share) {
      try { await navigator.share({ title: 'DRIFT feedback', text }); msg.textContent = 'Sent. Thanks!'; setTimeout(close, 900); return; }
      catch (e) { if (e && e.name === 'AbortError') return; }
    }
    try { await navigator.clipboard.writeText(text); msg.textContent = 'Copied. Paste it into a message to Taylor.'; }
    catch (_) { msg.textContent = 'Could not share or copy here. Select the text below and copy it.'; back.querySelector('#fb-text').value = text; }
  }

  let pending = null;   // the screenshot is taken as Feedback opens, so it shows the game, not this box
  function open() { pending = makeReport('').catch(() => null); if (!back) build(); back.querySelector('#fb-msg').textContent = ''; back.classList.add('on'); back.querySelector('#fb-text').focus(); }
  function close() { if (back) back.classList.remove('on'); }

  function button(where, before) {
    if (!where) return;
    const b = document.createElement('button'); b.className = 'btn'; b.type = 'button'; b.textContent = 'Feedback';
    b.addEventListener('click', open);
    where.insertBefore(b, before || null);
  }
  // Help opens help.html (ChatGPT's Testbench: wiki, flight school, flowcharts, ship inspector, tests, bug desk) in a new tab, with this build filled in.
  function helpButton(where, before) {
    if (!where) return;
    const b = document.createElement('button'); b.className = 'btn'; b.type = 'button'; b.id = 'help-btn'; b.textContent = 'Help'; b.title = 'Wiki, flight school, troubleshooting';
    b.addEventListener('click', () => { window.open('help.html?build=' + encodeURIComponent(DRIFT_BUILD), '_blank', 'noopener'); });
    where.insertBefore(b, before || null);
  }
  // Heat is on for everyone. ?heat=0 turns it off for this browser (kept in localStorage), ?heat=1 turns it back on.
  try { const m = /[?&]heat=([01])/.exec(location.search); if (m) localStorage.setItem('drift.heat', m[1]); if (localStorage.getItem('drift.heat') === '0') TUNING.heat.enabled = false; } catch (_) {}
  function init() {
    styles();
    const top = document.querySelector('header.top');
    if (top) {
      if (!matchMedia('(max-width: 900px)').matches) helpButton(top, document.getElementById('launch'));   // phones: the Help link lives in the Feedback box, the bar is full
      button(top, document.getElementById('launch'));
      bugButton(top, document.getElementById('launch'));
      const brand = top.querySelector('.brand');
      if (brand) { const t = document.createElement('small'); t.className = 'fb-tag'; t.textContent = DRIFT_BUILD; brand.appendChild(t); }
    }
    const dBar = document.getElementById('d-full'); if (dBar) bugButton(dBar.parentNode, dBar, true);   // flight: next to full screen
  }
  if (document.readyState === 'loading') addEventListener('DOMContentLoaded', init); else init();
  return { open, close, report, button, errors, bug, makeReport };
})();
