// ======================= FEEDBACK: build number + "send feedback" sheet
// DRIFT_BUILD is stamped by tools/build.py each build. Testers tap Feedback, type a note,
// and the phone's share sheet sends it (text, WhatsApp, email...) with the build number,
// device, any recent errors and, if ticked, their current ship and gun designs.
const DRIFT_BUILD = 'dev';

const FEEDBACK = (() => {
  const errors = [];
  const keep = m => { errors.push(String(m).slice(0, 200)); if (errors.length > 5) errors.shift(); };
  addEventListener('error', e => keep((e.message || 'error') + (e.filename ? ' @' + e.filename.split('/').pop() + ':' + e.lineno : '')));
  addEventListener('unhandledrejection', e => keep('promise: ' + (e.reason && e.reason.message || e.reason)));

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
.fb-msg { color: var(--good, #5fd39a); font-size: 14px; min-height: 1em; }`;

  let back = null;
  function build() {
    const st = document.createElement('style'); st.textContent = css; document.head.appendChild(st);
    back = document.createElement('div'); back.className = 'fb-back';
    back.innerHTML = `<div class="fb-box" role="dialog" aria-label="Send feedback">
  <h2>Feedback</h2>
  <small>What happened, what felt good or bad? Your note goes out through your phone's share menu, so send it to Taylor however you usually message him.</small>
  <textarea id="fb-text" placeholder="e.g. the railgun melted way too fast, or the Guns screen buttons are too small"></textarea>
  <label><input type="checkbox" id="fb-att" checked> Include my ship and gun designs</label>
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
    const open = [...document.querySelectorAll('[role="dialog"]')].filter(d => d !== back.firstElementChild && d.getClientRects().length > 0).map(d => d.getAttribute('aria-label'));
    return open.length ? open.join(', ') : 'shipyard';
  }

  function report() {
    const note = back.querySelector('#fb-text').value.trim() || '(no note)';
    const lines = ['DRIFT feedback', note, '', '--',
      'build ' + DRIFT_BUILD, 'screen ' + where(),
      'device ' + innerWidth + '×' + innerHeight + ' · ' + navigator.userAgent.replace(/\s*\([^)]*\)\s*/, ' ').slice(0, 120),
      'app ' + (matchMedia('(display-mode: fullscreen), (display-mode: standalone)').matches ? 'installed' : 'browser')];
    if (errors.length) lines.push('errors:', ...errors.map(e => '  ' + e));
    if (back.querySelector('#fb-att').checked) {
      try { const g = localStorage.getItem('drift.gun.v1'); if (g) lines.push('gun: ' + g); } catch (_) {}
      try { const s = localStorage.getItem('drift-shipyard'); if (s) lines.push('ship: ' + s); } catch (_) {}
    }
    return lines.join('\n');
  }

  async function send() {
    const text = report(), msg = back.querySelector('#fb-msg');
    if (navigator.share) {
      try { await navigator.share({ title: 'DRIFT feedback', text }); msg.textContent = 'Sent. Thanks!'; setTimeout(close, 900); return; }
      catch (e) { if (e && e.name === 'AbortError') return; }
    }
    try { await navigator.clipboard.writeText(text); msg.textContent = 'Copied. Paste it into a message to Taylor.'; }
    catch (_) { msg.textContent = 'Could not share or copy here. Select the text below and copy it.'; back.querySelector('#fb-text').value = text; }
  }

  function open() { if (!back) build(); back.querySelector('#fb-msg').textContent = ''; back.classList.add('on'); back.querySelector('#fb-text').focus(); }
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
    const top = document.querySelector('header.top');
    if (top) {
      if (!matchMedia('(max-width: 900px)').matches) helpButton(top, document.getElementById('launch'));   // phones: the Help link lives in the Feedback box, the bar is full
      button(top, document.getElementById('launch'));
      const brand = top.querySelector('.brand');
      if (brand) { const t = document.createElement('small'); t.className = 'fb-tag'; t.textContent = DRIFT_BUILD; brand.appendChild(t); }
    }
  }
  if (document.readyState === 'loading') addEventListener('DOMContentLoaded', init); else init();
  return { open, close, report, button, errors };
})();
