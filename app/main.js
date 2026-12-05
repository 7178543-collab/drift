// App shell: side rail navigation, settings, toast. Each screen module exports { mount(el, app), show(), hide() }.
import { store } from './store.js';
import * as hangar from './hangar.js';
import * as builder from './builder.js';
import * as fly from './fly.js';
import * as stress from './stress.js';
import * as settings from './settings.js';

const screens = { hangar, builder, test: fly, stress, settings };
const app = {
  settings: store.settings(),
  current: null,
  go(name, arg) {
    for (const [k, m] of Object.entries(screens)) {
      const el = document.getElementById(k);
      const on = k === name;
      if (!on && el.classList.contains('on')) m.hide && m.hide();
      el.classList.toggle('on', on);
    }
    document.querySelectorAll('#rail button').forEach(b => b.classList.toggle('on', b.dataset.go === name));
    app.screen = name;
    screens[name].show && screens[name].show(arg);
    // 'settings' is kept out of the address (some hosts reserve that name)
    try { history.replaceState(null, '', name === 'settings' ? location.pathname + location.search : '#' + name); } catch { }
  },
  toast(msg, ms = 1800) {
    const t = document.getElementById('toast');
    t.textContent = msg; t.classList.add('on');
    clearTimeout(app._tt); app._tt = setTimeout(() => t.classList.remove('on'), ms);
  },
  applySettings() {
    document.documentElement.style.setProperty('--ui', app.settings.ui);
    store.saveSettings(app.settings);
  },
  // In-page dialog (browser prompt/confirm are blocked inside some web views).
  // ask(msg, { input: 'text'|'area'|null, value, ok }) -> Promise<string | true | null>
  ask(msg, o = {}) {
    return new Promise(res => {
      const d = document.createElement('div'); d.className = 'dlg';
      const field = o.input === 'area' ? '<textarea id="dlg-in"></textarea>' : o.input ? '<input id="dlg-in" style="width:100%">' : '';
      d.innerHTML = `<div class="box"><div class="msg"></div>${field}<div class="row" style="justify-content:flex-end;margin-top:10px">
        <button data-k="no">Cancel</button><button data-k="ok" class="${o.danger ? 'danger' : 'primary'}"></button></div></div>`;
      d.querySelector('.msg').textContent = msg;
      d.querySelector('[data-k=ok]').textContent = o.ok || 'OK';
      const inp = d.querySelector('#dlg-in');
      if (inp) { inp.value = o.value || ''; if (o.readonly) inp.readOnly = true; }
      const done = v => { d.remove(); res(v); };
      d.querySelector('[data-k=no]').onclick = () => done(null);
      d.querySelector('[data-k=ok]').onclick = () => done(inp ? inp.value : true);
      d.onkeydown = e => { if (e.key === 'Escape') done(null); if (e.key === 'Enter' && o.input !== 'area') d.querySelector('[data-k=ok]').click(); };
      document.body.appendChild(d);
      if (inp) { inp.focus(); inp.select(); }
    });
  },
  buzz(ms) { if (app.settings.vibrate && navigator.vibrate) try { navigator.vibrate(ms); } catch { } },
};
window.SS = app;   // handy for tests and debugging

for (const [k, m] of Object.entries(screens)) m.mount(document.getElementById(k), app);
document.querySelectorAll('#rail button').forEach(b => b.addEventListener('click', () => app.go(b.dataset.go)));
app.applySettings();
const start = (location.hash || '').slice(1);
app.go(screens[start] ? start : 'hangar');
document.addEventListener('contextmenu', e => { if (e.target.tagName === 'CANVAS') e.preventDefault(); });
