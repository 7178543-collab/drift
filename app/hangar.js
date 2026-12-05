// Hangar: named ships as cards, share codes, stock ships (Taylor 4.11, 4.12).
import { store } from './store.js';
import { analyze, encodeDesign, decodeDesign } from '../engine/ship.js';
import { STOCK } from '../engine/stock.js';
import { shipImage } from './render.js';

let el, app;
export function mount(e, a) { el = e; app = a; }

function preview(cv, d) {
  const L = analyze(d);
  const r = cv.getBoundingClientRect();
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  cv.width = Math.max(10, r.width * dpr); cv.height = Math.max(10, r.height * dpr);
  const g = cv.getContext('2d');
  if (!L.cells.size) return;
  const { minX, minY, maxX, maxY } = L.bounds;
  const px = Math.max(2, Math.min(14, Math.floor(Math.min((cv.width - 10) / (maxX - minX + 1), (cv.height - 10) / (maxY - minY + 1)))));
  const img = shipImage(L, L.parts, px);
  g.drawImage(img.canvas, (cv.width - img.canvas.width) / 2, (cv.height - img.canvas.height) / 2);
}

export function show() {
  const h = store.hangar();
  const cur = store.currentId();
  el.innerHTML = `<div class="scroll">
    <div class="row" style="margin-bottom:12px"><h2 style="margin:0;flex:1">Hangar</h2>
      <button class="primary" id="hg-new">New ship</button>
      <button id="hg-import">Paste ship code</button>
      <button id="hg-stock">Add stock ships</button></div>
    <div class="cards">${h.map(d => `<div class="card ${d.id === cur ? 'sel' : ''}" data-id="${d.id}">
      <canvas></canvas><div class="nm">${esc(d.name)}</div>
      <div class="dim" style="font-size:.8em">${d.parts.length} parts</div>
      <div class="btns"><button data-a="edit" class="primary">Build</button><button data-a="fly">Fly</button><button data-a="dup">Copy</button>
      <button data-a="code">Code</button><button data-a="ren">Rename</button><button data-a="del" class="danger">Delete</button></div></div>`).join('')}</div>
    <p class="dim" style="margin-top:14px;max-width:620px">Your ships are saved on this device. Use Code to copy a share code, and Paste ship code to bring one in. Station brick is the stress-test ship; Target dummy is for the test area.</p>
  </div>`;
  el.querySelectorAll('.card').forEach(c => {
    const d = h.find(x => x.id === c.dataset.id);
    requestAnimationFrame(() => preview(c.querySelector('canvas'), d));
    c.querySelectorAll('button').forEach(b => b.onclick = () => act(b.dataset.a, d));
  });
  el.querySelector('#hg-new').onclick = () => { const d = store.blank(); d.name = 'New ship ' + (h.length + 1); d.id = store.upsert(d); store.setCurrent(d.id); app.go('builder', d.id); };
  el.querySelector('#hg-import').onclick = async () => {
    const code = await app.ask('Paste a ship code (starts with SS1:)', { input: 'area', ok: 'Add ship' });
    if (!code) return;
    try { const d = decodeDesign(code); d.id = null; store.upsert(d); app.toast('Added ' + d.name); show(); }
    catch (e) { app.toast(e.message || 'That code did not work'); }
  };
  el.querySelector('#hg-stock').onclick = () => {
    for (const f of [STOCK.starterFighter, STOCK.raider, STOCK.stationBrick, STOCK.dummy]) store.upsert({ ...f(), id: null });
    app.toast('Stock ships added'); show();
  };
}

function act(a, d) {
  if (a === 'edit') { store.setCurrent(d.id); app.go('builder', d.id); }
  else if (a === 'fly') { store.setCurrent(d.id); app.go('test', d.id); }
  else if (a === 'dup') { const c = JSON.parse(JSON.stringify(d)); c.id = null; c.name = d.name + ' copy'; store.upsert(c); show(); }
  else if (a === 'code') {
    const code = encodeDesign(d);
    copyText(code).then(ok => { if (ok) app.toast('Ship code copied'); else app.ask('Copy this ship code:', { input: 'area', value: code, readonly: true, ok: 'Done' }); });
  }
  else if (a === 'ren') app.ask('Ship name', { input: 'text', value: d.name, ok: 'Rename' }).then(n => { if (n) { d.name = n.slice(0, 40); store.upsert(d); show(); } });
  else if (a === 'del') app.ask('Delete ' + d.name + '?', { ok: 'Delete', danger: true }).then(ok => { if (ok) { store.remove(d.id); show(); } });
}

export async function copyText(t) {
  try { await navigator.clipboard.writeText(t); return true; } catch { return false; }
}
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
export function hide() { }
