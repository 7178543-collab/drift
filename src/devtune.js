// ======================= DEVTUNE: Taylor's live tuning panel (Dec 3: "adjust or slide and have it automatically update")
// Sliders over chosen TUNING numbers. A change writes straight into TUNING, so the next tick of the game uses it: no reload.
// Turn it on once with ?dev=1 (remembered on this device; ?dev=0 hides it again), or tap the big DRIFT title on the start
// screen 5 times quickly (same switch, for links that can't carry ?dev=1, like the prototype page). Overrides are saved per device in
// localStorage drift.devtune.v1 and applied at load, so a test keeps its numbers between sessions. They only change this
// browser: the code defaults in src/tuning.js stay as they are until Claude commits new ones. "Copy values" gives the
// changed numbers as text to paste to Claude. Every ship uses the same numbers, so AI ships change with yours.
// Drawing/input only: this panel holds no rules, it just edits the tuning table (AGENTS.md standing rule).
const DEVTUNE = (() => {
  const KEY = 'drift.devtune.v1', ON_KEY = 'drift.dev';
  // [path, label, min, max, step, hint]
  const GROUPS = [
    ['Flight', [
      ['flight.rcsForceMul', 'Thruster power', 0.25, 5, 0.05, 'Side/brake/turn thrusters. 2 = today\'s live value.'],
      ['flight.driveForceMul', 'Main drive power', 0.25, 4, 0.05, 'Forward acceleration from the drives.'],
      ['flight.cruiseSpeedMul', 'Cruise speed', 0.25, 4, 0.05, 'Speed the flight computer cruises at. No hard cap.'],,
      ['flight.weight', 'Ship weight', 0.25, 2, 0.05, 'Every ship\'s weight in flight, enemies too. 0.5 = half as heavy: twice the push and turn. The shipyard still shows real tonnes.'],
      ['autopilot.matchK','Autopilot matches their speed',0,1,0.05,'Share of the target\'s speed the autopilot adds to its chase. 1 = full match (ran away past 500 m/s), 0 = ignores how they move.'],
      ['flight.turnHold', 'Turn-hold (grip on)', 0, 1, 0.05, 'How hard the computer cancels the push a turn makes. 0 = off (old behaviour).']
    ]],
    ['Salvage & pod', [
      ['salvage.beamSwing', 'Tractor swing speed', 0.05, 2, 0.05, 'How fast a held wreck swings round to your nose (rad/s).'],
      ['pod.thrusterDraw', 'Pod thruster drain', 0, 2, 0.05, 'Pod battery used per second per pod thruster at full. 0 = free.'],
      ['pod.store', 'Pod base battery', 0, 60, 1, 'Charge a pod has with no Pod battery mod.'],
      ['pod.rescueTime', 'Rescue tug time', 10, 300, 5, 'Seconds until the tug picks up your pod away from a station (air lasts 300).'],
      ['pod.jumpCost', 'Pod jump cost', 0, 40, 1, 'Pod battery the emergency jump home uses.'],
      ['pod.jumpCharge', 'Pod jump charge time', 5, 120, 5, 'Seconds the jump charges, thrusters off.']
    ]],
    ['Weapons', [
      ['weapons.burstSpread', 'Light gun burst spread', 0.05, 1, 0.05, 'Share of the reload a burst spreads over. 1 = steady stream.']
    ]],
    ['Lock range (tiles)', [
      ['sensors.lockRange.cockpit', 'Cockpit', 40, 600, 1, ''],
      ['sensors.lockRange.sensors', 'Sensors', 40, 600, 1, ''],
      ['sensors.lockRange.firectl', 'Fire control', 40, 600, 1, ''],
      ['sensors.lockRange.scanner', 'Scanner', 40, 800, 1, '']
    ]],
    ['Heat', [
      ['heat.warning', 'Warning at', 50, 600, 5, 'Heat where power and thrust start to fall.'],
      ['heat.meltdown', 'Meltdown at', 100, 1200, 10, ''],
      ['heat.heatPerFuelEnergy', 'Heat per fuel power', 0, 2, 0.05, ''],
      ['heat.lightVolleyHeat', 'Light gun volley heat', 0, 20, 0.1, ''],
      ['heat.heavyShotHeat', 'Heavy gun shot heat', 0, 60, 0.5, '']
    ]],
    ['Store prices (scrap)', [
      ['ammo.resupply.pricePerRoundScrap', 'Per round', 0, 0.1, 0.001, ''],
      ['fuel.resupply.pricePerUnitScrap', 'Per fuel unit', 0, 0.1, 0.001, '']
    ]]
  ];
  const ALL = GROUPS.flatMap(g => g[1]);
  const get = path => path.split('.').reduce((o, k) => o && o[k], TUNING);
  const set = (path, v) => { const ks = path.split('.'), last = ks.pop(), o = ks.reduce((o, k) => o[k], TUNING); o[last] = v; };
  const DEFAULTS = {}; ALL.forEach(([p]) => { DEFAULTS[p] = get(p); });
  const load = () => { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch (_) { return {}; } };
  const save = o => { try { if (Object.keys(o).length) localStorage.setItem(KEY, JSON.stringify(o)); else localStorage.removeItem(KEY); } catch (_) {} };
  let over = load();
  // apply saved overrides now, before any fight starts (only known paths, only numbers)
  Object.keys(over).forEach(p => { if (p in DEFAULTS && typeof over[p] === 'number' && isFinite(over[p])) set(p, over[p]); else delete over[p]; });

  const enabled = () => {
    try { const m = /[?&]dev=([01])/.exec(location.search); if (m) localStorage.setItem(ON_KEY, m[1]); return localStorage.getItem(ON_KEY) === '1'; }
    catch (_) { return /[?&]dev=1/.test(location.search); }
  };
  const fmt = (v, step) => { const d = step >= 1 ? 0 : Math.min(4, Math.ceil(-Math.log10(step))); return (+v).toFixed(d); };
  const changed = () => ALL.filter(([p]) => p in over);
  const copyText = () => {
    const c = changed();
    if (!c.length) return 'DRIFT dev tune: no changes (all code defaults).';
    return 'DRIFT dev tune (build ' + (typeof DRIFT_BUILD !== 'undefined' ? DRIFT_BUILD : '?') + '), please make these the defaults:\n'
      + c.map(([p, l]) => 'TUNING.' + p + ' = ' + over[p] + '   (' + l + ', was ' + DEFAULTS[p] + ')').join('\n');
  };

  const css = `
#dt-tab { position: fixed; left: 0; top: 46%; z-index: 260; writing-mode: vertical-rl; transform: rotate(180deg); padding: 10px 5px; border: 1px solid #ffb547; border-left: 0; border-radius: 0 8px 8px 0; background: #2a1d08e6; color: #ffb547; font: 600 12px/1 system-ui, sans-serif; letter-spacing: 0.08em; cursor: pointer; }
#dt-tab.mod::after { content: ' •'; color: #ff6b6b; }
#dt-panel { position: fixed; top: 0; bottom: 0; left: 0; z-index: 261; width: min(360px, 92vw); background: #0d1420f2; border-right: 1px solid #ffb547; color: #e6e9ee; font: 13px/1.3 system-ui, sans-serif; display: none; flex-direction: column; }
#dt-panel.on { display: flex; }
#dt-panel header { display: flex; gap: 6px; align-items: center; padding: 8px 10px; border-bottom: 1px solid #26354e; }
#dt-panel header b { flex: 1; color: #ffb547; font-size: 14px; }
#dt-panel button { font: inherit; padding: 6px 9px; border-radius: 7px; border: 1px solid #26354e; background: #131d2d; color: #e6e9ee; cursor: pointer; }
#dt-panel button:active { background: #1d2a40; }
#dt-body { overflow: auto; padding: 4px 10px 12px; flex: 1; -webkit-overflow-scrolling: touch; }
#dt-body h3 { margin: 12px 0 4px; font-size: 12px; text-transform: uppercase; letter-spacing: 0.08em; color: #8592a8; }
.dt-row { padding: 5px 0 7px; border-bottom: 1px solid #1a2436; }
.dt-row .dt-top { display: flex; align-items: center; gap: 6px; }
.dt-row label { flex: 1; } .dt-row.mod label { color: #ffb547; }
.dt-row input[type=number] { width: 74px; padding: 4px; border-radius: 6px; border: 1px solid #26354e; background: #0a0f18; color: inherit; font: inherit; text-align: right; }
.dt-row .dt-reset { padding: 3px 7px; visibility: hidden; } .dt-row.mod .dt-reset { visibility: visible; }
.dt-row input[type=range] { width: 100%; margin: 6px 0 0; height: 26px; accent-color: #ffb547; touch-action: pan-x; }
.dt-row small { display: block; color: #8592a8; font-size: 11px; }
#dt-foot { padding: 8px 10px; border-top: 1px solid #26354e; display: flex; gap: 6px; flex-wrap: wrap; }
#dt-foot button { flex: 1; }
#dt-out { width: 100%; height: 90px; display: none; background: #0a0f18; color: #e6e9ee; border: 1px solid #26354e; border-radius: 6px; font: 11px/1.3 ui-monospace, monospace; }
#dt-out.on { display: block; }
#dt-msg { width: 100%; color: #5fd39a; font-size: 12px; min-height: 1em; }
`;
  let panel, tab;
  const rowHtml = ([p, l, mn, mx, st, hint]) => `<div class="dt-row" data-p="${p}"><div class="dt-top"><label for="dt-n-${p}">${l}</label>`
    + `<input type="number" id="dt-n-${p}" step="${st}" min="${mn}" max="${mx}"><button class="dt-reset" title="Back to the code default">↺</button></div>`
    + `<input type="range" min="${mn}" max="${mx}" step="${st}" aria-label="${l}">${hint ? '<small>' + hint + ' Default ' + fmt(DEFAULTS[p], st) + '.</small>' : '<small>Default ' + fmt(DEFAULTS[p], st) + '.</small>'}</div>`;
  const refresh = () => {
    if (!panel) return;
    ALL.forEach(([p, , , , st]) => {
      const row = panel.querySelector(`.dt-row[data-p="${p}"]`), v = get(p);
      row.querySelector('input[type=range]').value = v;
      const n = row.querySelector('input[type=number]'); if (document.activeElement !== n) n.value = fmt(v, st);
      row.classList.toggle('mod', p in over);
    });
    tab.classList.toggle('mod', changed().length > 0);
    panel.querySelector('#dt-count').textContent = changed().length ? changed().length + ' changed' : 'all defaults';
  };
  const apply = (p, v) => {
    const def = ALL.find(r => r[0] === p); if (!def || !isFinite(v)) return;
    v = Math.max(def[2], Math.min(def[3], v)); v = +(+v).toFixed(6);
    set(p, v); if (Math.abs(v - DEFAULTS[p]) < 1e-9) delete over[p]; else over[p] = v;
    save(over); refresh();
  };
  const reset = p => { set(p, DEFAULTS[p]); delete over[p]; save(over); refresh(); };
  const resetAll = () => { Object.keys(over).forEach(p => set(p, DEFAULTS[p])); over = {}; save(over); refresh(); };
  const msg = t => { const m = panel.querySelector('#dt-msg'); m.textContent = t; clearTimeout(msg.t); msg.t = setTimeout(() => { m.textContent = ''; }, 3000); };

  function build() {
    const st = document.createElement('style'); st.textContent = css; document.head.appendChild(st);
    tab = document.createElement('button'); tab.id = 'dt-tab'; tab.textContent = 'TUNE'; document.body.appendChild(tab);
    panel = document.createElement('div'); panel.id = 'dt-panel';
    panel.innerHTML = `<header><b>Dev tuning</b><span id="dt-count" style="color:#8592a8"></span><button id="dt-close" aria-label="Close">✕</button></header>`
      + `<div id="dt-body"><small style="color:#8592a8;display:block;margin-top:6px">Changes apply at once, even mid-flight, to every ship (AI too). Saved on this device only. Use Copy values to send them to Claude.</small>`
      + GROUPS.map(([g, rows]) => '<h3>' + g + '</h3>' + rows.map(rowHtml).join('')).join('') + '</div>'
      + `<div id="dt-foot"><button id="dt-copy">Copy values</button><button id="dt-resetall">Reset all</button><textarea id="dt-out" readonly></textarea><div id="dt-msg"></div></div>`;
    document.body.appendChild(panel);
    // keys typed in the panel must not fly the ship
    ['keydown', 'keyup'].forEach(ev => panel.addEventListener(ev, e => e.stopPropagation()));
    panel.addEventListener('input', e => {
      const row = e.target.closest('.dt-row'); if (!row) return;
      if (e.target.type === 'range') apply(row.dataset.p, +e.target.value);
      else if (e.target.type === 'number' && e.target.value !== '' && isFinite(+e.target.value)) apply(row.dataset.p, +e.target.value);
    });
    panel.addEventListener('change', e => { if (e.target.type === 'number') refresh(); });
    panel.addEventListener('click', e => {
      const r = e.target.closest('.dt-reset'); if (r) { reset(r.closest('.dt-row').dataset.p); return; }
      if (e.target.id === 'dt-close') close();
      if (e.target.id === 'dt-resetall') { resetAll(); msg('Back to the code defaults.'); }
      if (e.target.id === 'dt-copy') {
        const t = copyText(), out = panel.querySelector('#dt-out'); out.value = t; out.classList.add('on');
        const done = () => msg('Copied. Paste it to Claude to make these the defaults.');
        try { navigator.clipboard.writeText(t).then(done, () => { out.select(); msg('Select the text above and copy it.'); }); }
        catch (_) { out.select(); msg('Select the text above and copy it.'); }
      }
    });
    tab.addEventListener('click', () => (panel.classList.contains('on') ? close() : open()));
    refresh();
  }
  const open = () => { if (!panel) build(); panel.classList.add('on'); tab.style.display = 'none'; refresh(); };
  const close = () => { if (!panel) return; panel.classList.remove('on'); tab.style.display = ''; };
  const setOn = on => {
    try { localStorage.setItem(ON_KEY, on ? '1' : '0'); } catch (_) {}
    if (on) { if (!tab) build(); tab.style.display = ''; } else if (tab) { close(); tab.style.display = 'none'; }
  };
  let taps = [];   // 5 quick taps on the start screen's DRIFT title switches the panel on or off
  document.addEventListener('click', e => {
    if (!e.target.closest || !e.target.closest('.lc-box h1')) return;
    const now = Date.now(); taps = taps.filter(t => now - t < 3000); taps.push(now);
    if (taps.length >= 5) { taps = []; const on = !(tab && tab.style.display !== 'none'); setOn(on);
      const sub = document.querySelector('.lc-sub'); if (sub) { const was = sub.textContent; sub.textContent = on ? 'Dev tuning on: TUNE tab on the left edge' : 'Dev tuning off'; setTimeout(() => { sub.textContent = was; }, 2500); } }
  });
  function init() { if (enabled() && !tab) build(); }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
  return { GROUPS, DEFAULTS, overrides: () => ({ ...over }), apply, reset, resetAll, copyText, open, close, enabled, setOn };
})();
