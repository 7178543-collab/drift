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
    try { history.replaceState(null, '', '#' + name); } catch { }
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
  buzz(ms) { if (app.settings.vibrate && navigator.vibrate) try { navigator.vibrate(ms); } catch { } },
};
window.SS = app;   // handy for tests and debugging

for (const [k, m] of Object.entries(screens)) m.mount(document.getElementById(k), app);
document.querySelectorAll('#rail button').forEach(b => b.addEventListener('click', () => app.go(b.dataset.go)));
app.applySettings();
const start = (location.hash || '').slice(1);
app.go(screens[start] ? start : 'hangar');
document.addEventListener('contextmenu', e => { if (e.target.tagName === 'CANVAS') e.preventDefault(); });
