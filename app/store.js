// Hangar + settings persistence. Browser storage can be missing or throw (private mode): never rely on it.
import { STOCK, blankTemplate } from '../engine/stock.js';

const K = { hangar: 'ss.hangar.v1', draft: 'ss.draft.v1', settings: 'ss.settings.v1', current: 'ss.current.v1', tests: 'ss.tests.v1' };
const mem = {};
function get(k) { try { const v = localStorage.getItem(k); return v == null ? mem[k] ?? null : JSON.parse(v); } catch { return mem[k] ?? null; } }
function set(k, v) { mem[k] = v; try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* memory only */ } }

let uid = Date.now() % 1e6;
const newId = () => 's' + (uid++).toString(36) + Math.floor(Math.random() * 1e4).toString(36);

export const store = {
  hangar() {
    let h = get(K.hangar);
    if (!Array.isArray(h) || !h.length) {
      h = [STOCK.starterFighter(), STOCK.raider(), STOCK.stationBrick(), STOCK.dummy()].map(d => ({ ...d, id: newId() }));
      set(K.hangar, h);
    }
    return h;
  },
  saveHangar(h) { set(K.hangar, h); },
  upsert(design) {
    const h = store.hangar();
    if (!design.id) design.id = newId();
    const i = h.findIndex(d => d.id === design.id);
    const copy = JSON.parse(JSON.stringify(design));
    delete copy.stock;
    if (i >= 0) h[i] = copy; else h.unshift(copy);
    set(K.hangar, h);
    return design.id;
  },
  remove(id) { set(K.hangar, store.hangar().filter(d => d.id !== id)); },
  byId(id) { return store.hangar().find(d => d.id === id) || null; },
  newId,
  draft() { return get(K.draft); },
  saveDraft(d) { set(K.draft, d); },
  currentId() { return get(K.current); },
  setCurrent(id) { set(K.current, id); },
  blank() { return { ...blankTemplate(), id: null }; },
  settings() {
    return Object.assign({ ui: 1, stick: 'point', hits: 'markers', vibrate: true, effects: true, dpr: 2, cap: 3000 }, get(K.settings) || {});
  },
  saveSettings(s) { set(K.settings, s); },
  testLog(id) { return (get(K.tests) || {})[id] || []; },
  addTest(id, entry) { const all = get(K.tests) || {}; (all[id] = all[id] || []).unshift(entry); all[id] = all[id].slice(0, 50); set(K.tests, all); },
};
