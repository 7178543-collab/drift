// Settings screen: UI scale, stick style, hit display, vibration, effects, render resolution.
let el, app;

export function mount(e, a) { el = e; app = a; }
export function show() {
  const s = app.settings;
  el.innerHTML = `<div class="scroll"><h2>Settings</h2>
  <div class="row" style="margin:10px 0"><span style="width:150px">Text and button size</span>
    <input id="st-ui" type="range" min="0.8" max="1.5" step="0.05" value="${s.ui}"><span id="st-uiv">${Math.round(s.ui * 100)}%</span></div>
  <div class="row" style="margin:10px 0"><span style="width:150px">Phone stick</span>
    <button data-k="stick" data-v="point" class="${s.stick === 'point' ? 'on' : ''}">Point where to go</button>
    <button data-k="stick" data-v="tank" class="${s.stick === 'tank' ? 'on' : ''}">Turn the ship</button></div>
  <div class="row" style="margin:10px 0"><span style="width:150px">Hits on screen</span>
    <button data-k="hits" data-v="markers" class="${s.hits === 'markers' ? 'on' : ''}">Markers</button>
    <button data-k="hits" data-v="none" class="${s.hits === 'none' ? 'on' : ''}">Off</button></div>
  <div class="row" style="margin:10px 0"><span style="width:150px">Vibration</span>
    <button data-k="vibrate" data-v="1" class="${s.vibrate ? 'on' : ''}">On</button><button data-k="vibrate" data-v="0" class="${!s.vibrate ? 'on' : ''}">Off</button></div>
  <div class="row" style="margin:10px 0"><span style="width:150px">Render sharpness</span>
    ${[1, 1.5, 2, 3].map(v => `<button data-k="dpr" data-v="${v}" class="${s.dpr == v ? 'on' : ''}">${v}x</button>`).join('')}
    <span class="dim">lower = faster on phones</span></div>
  <p class="dim" style="max-width:520px">Sound effects aren't in this build yet. Keys on PC: W/S thrust, A/D turn, Q/E slide, Shift boost, mouse aims, hold 1/2/3 to fire a manual group, T locks the target under the mouse, R warp, M power mode.</p>
  </div>`;
  el.querySelector('#st-ui').oninput = e => { s.ui = +e.target.value; el.querySelector('#st-uiv').textContent = Math.round(s.ui * 100) + '%'; app.applySettings(); };
  el.querySelectorAll('button[data-k]').forEach(b => b.onclick = () => {
    const k = b.dataset.k, v = b.dataset.v;
    s[k] = k === 'vibrate' ? v === '1' : k === 'dpr' ? +v : v;
    app.applySettings(); show();
  });
}
export function hide() { }
