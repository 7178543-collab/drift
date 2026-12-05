// ======================= NET: four-player server connection (server/server.js)
// "Online" in the shipyard bar opens this panel. It signs in, shows where you are,
// who's in the room, the system map with Warp buttons, Jump at a gate, and room chat.
// Your shipyard design is sent as your ship (mass + warp capacity) before each warp.
const NET = (() => {
  const KEY = 'drift.net.v1';
  let ask = null, wantFly = null, questDone = false, quest = null, ws = null, me = null, room = null, travel = null, tick = null, back = null, board = null;
  // what to do for each step of the first quest (the server keeps the real state; see server.js)
  const HINT = ['Take the Wren out of the bay.',
    'Fly here, then stop alongside the dead tender, 0.7 km out.',
    'Cut its battery and fuel tank loose into your hold.',
    'Bring both back to the hangar mouth to bank them.',
    'Build your warp drive: battery + fuel tank + 7 scrap.',
    'Fit the warp drive in an empty square in the shipyard, then open Online again.',
    'Warp to Nearfield Iron.'];
  const mem = (() => { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch (_) { return {}; } })();
  const keep = () => { try { localStorage.setItem(KEY, JSON.stringify(mem)); } catch (_) {} };
  const esc = s => String(s == null ? '' : s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const defaultServer = () => mem.server || (/^https?:$/.test(location.protocol) && !/claude/.test(location.host) ? location.host : '');

  const css = `
.net-back { position: fixed; inset: 0; background: rgba(5,8,14,0.75); z-index: 190; display: none; align-items: center; justify-content: center; padding: 10px; }
.net-back.on { display: flex; }
.net-box { background: var(--panel, #131d2d); border: 1px solid var(--line, #26354e); border-radius: 12px; width: min(620px, 100%); max-height: 100%; overflow: auto; padding: 12px; display: flex; flex-direction: column; gap: 8px; color: var(--ink, #dde5f0); font-family: var(--sans, sans-serif); }
.net-box h2 { margin: 0; font-size: 16px; }
.net-box small, .net-dim { color: var(--dim, #8592a8); }
.net-row { display: flex; gap: 8px; align-items: center; flex-wrap: wrap; }
.net-row .spacer { flex: 1; }
.net-box input { background: var(--bg, #0d1420); color: inherit; border: 1px solid var(--line, #26354e); border-radius: 8px; padding: 6px 8px; font: inherit; min-width: 0; flex: 1; }
.net-places { display: flex; flex-direction: column; gap: 4px; }
.net-place { display: flex; gap: 8px; align-items: center; padding: 4px 6px; border: 1px solid var(--line, #26354e); border-radius: 8px; font-size: 14px; }
.net-place.here { border-color: var(--good, #5fd39a); }
.net-place b { flex: 1; font-weight: 600; }
.net-place .btn { padding: 2px 10px; }
.net-chat { background: var(--bg, #0d1420); border-radius: 8px; padding: 6px 8px; font-size: 13px; max-height: 120px; overflow: auto; min-height: 2em; }
.net-msg { min-height: 1em; font-size: 14px; color: var(--warn, #ffcf5a); }
.net-quest { border: 1px solid var(--line, #26354e); border-left: 3px solid var(--warn, #ffcf5a); border-radius: 8px; padding: 6px 8px; font-size: 14px; display: flex; flex-direction: column; gap: 4px; }
.net-quest q { font-style: italic; quotes: none; white-space: pre-line; }
.net-quest .do { font-weight: 600; }
.net-board { border: 1px solid var(--line, #26354e); border-radius: 8px; padding: 6px 8px; font-size: 14px; display: flex; flex-direction: column; gap: 4px; }
.net-job { display: flex; gap: 8px; align-items: center; border-top: 1px solid #1c2636; padding-top: 4px; }
.net-job > div { flex: 1; min-width: 0; }
.net-job.on { border-left: 3px solid #5fb0ff; padding-left: 6px; }
.net-who-p { display: inline-flex; gap: 4px; align-items: center; margin-right: 8px; }
.net-who-p .btn { padding: 0 8px; min-height: 28px; font-size: 12px; }`;

  function build() {
    const st = document.createElement('style'); st.textContent = css; document.head.appendChild(st);
    back = document.createElement('div'); back.className = 'net-back';
    back.innerHTML = `<div class="net-box" role="dialog" aria-label="Online">
  <div class="net-row"><h2>Online</h2><span class="spacer"></span><small id="net-state">offline</small></div>
  <div id="net-login" class="net-row">
    <input id="net-server" placeholder="server address, e.g. 192.168.1.20:8787" aria-label="Server address">
    <input id="net-name" placeholder="pilot name" aria-label="Pilot name" maxlength="20">
    <button class="btn primary" id="net-go" type="button">Connect</button>
  </div>
  <div class="net-msg" id="net-msg" aria-live="polite"></div>
  <div id="net-world" hidden>
    <div class="net-row"><b id="net-where"></b><span class="spacer"></span><span id="net-ship" class="net-dim"></span><button class="btn launch" id="net-fly" type="button" hidden>Fly here</button></div>
    <small id="net-who"></small>
    <div class="net-quest" id="net-ask" hidden></div>
    <div class="net-quest" id="net-quest" hidden></div>
    <div class="net-board" id="net-board" hidden></div>
    <div class="net-places" id="net-places"></div>
    <div class="net-chat" id="net-chat"></div>
    <div class="net-row"><input id="net-say" placeholder="say something to this room" maxlength="200"><button class="btn" id="net-send" type="button">Send</button></div>
  </div>
  <div class="net-row"><span class="spacer"></span><button class="btn" id="net-off" type="button" hidden>Sign out</button><button class="btn" id="net-close" type="button">Close</button></div>
</div>`;
    document.body.appendChild(back);
    const q = s => back.querySelector(s);
    q('#net-server').value = defaultServer();
    q('#net-name').value = mem.name || '';
    back.addEventListener('click', e => { if (e.target === back) close(); });
    q('#net-close').addEventListener('click', close);
    q('#net-go').addEventListener('click', connect);
    q('#net-off').addEventListener('click', () => { delete mem.token; keep(); if (ws) ws.close(); });
    q('#net-send').addEventListener('click', say);
    q('#net-fly').addEventListener('click', fly);
    q('#net-who').addEventListener('click', e => { const b = e.target.closest('[data-duel]'); if (!b) return; sendShip(); send({ t: 'challenge', to: b.dataset.duel }); msg('Challenge sent to ' + b.dataset.name + '. Waiting for them to accept…', true); });
    q('#net-ask').addEventListener('click', e => {
      if (!ask) return;
      if (e.target.closest('#net-duel-yes')) { sendShip(); send({ t: 'duelyes', from: ask.from }); msg('Starting the duel…', true); }
      else if (e.target.closest('#net-duel-no')) send({ t: 'duelno', from: ask.from });
      else return;
      ask = null; render();
    });
    q('#net-quest').addEventListener('click', e => { if (e.target.closest('#net-fab')) send({ t: 'fabricate', recipe: 'tutorial_warpS' }); });
    q('#net-board').addEventListener('click', e => {
      const a = e.target.closest('[data-accept]'), t = e.target.closest('[data-turnin]'), x = e.target.closest('[data-abandon]');
      if (a) send({ t: 'accept', id: a.dataset.accept }); else if (t) send({ t: 'turnin', id: t.dataset.turnin }); else if (x) send({ t: 'abandon' });
    });
    q('#net-say').addEventListener('keydown', e => { if (e.key === 'Enter') say(); });
    q('#net-places').addEventListener('click', e => {
      const b = e.target.closest('button[data-warp], button[data-gate]'); if (!b) return;
      sendShip();
      if (b.dataset.gate) send({ t: 'gate' }); else send({ t: 'warp', to: b.dataset.warp });
    });
  }
  const q = s => back.querySelector(s);
  const msg = (t, good) => { const m = q('#net-msg'); m.textContent = t || ''; m.style.color = good ? 'var(--good, #5fd39a)' : ''; };
  function open() { if (!back) build(); back.classList.add('on'); if (me) sendShip(); render(); }   // the shipyard may have changed: tell the server
  function close() { back.classList.remove('on'); }
  function send(o) { if (ws && ws.readyState === 1) ws.send(JSON.stringify(o)); }

  function shipNow() {                    // the shipyard design, as the server needs it
    try {
      const s = analyse(), ready = s.cap > 0 && s.canCarry && s.chargeTicks !== Infinity && s.fuelcap > 0;
      const sel = document.getElementById('preset'), nm = sel && sel.selectedIndex >= 0 && sel.value ? sel.options[sel.selectedIndex].text : 'Custom ship';
      return { name: nm, mass: Math.round(s.mass * 10) / 10, warpCap: ready ? s.cap : 0, design: { hull: state.hull, odd: state.odd || undefined, parts: state.parts, blocks: blockList() } };
    } catch (_) { return { name: 'Ship', mass: 100, warpCap: 0 }; }
  }
  function sendShip() { send({ t: 'ship', ...shipNow() }); }

  function connect() {
    const typed = q('#net-server').value.trim(), said = (typed.match(/^(\w+):\/\//) || [])[1];
    const host = typed.replace(/^\w+:\/\//, '').replace(/\/.*$/, '');
    const name = q('#net-name').value.trim() || 'Pilot';
    if (!host) return msg('Type the server address Taylor gave you.');
    mem.server = host; mem.name = name; keep();
    if (ws) ws.close();
    // wss when asked for (https:// or wss://), when this page is https, or for a public name with no port (Taylor Dec 4: Tailscale Funnel
    // and Cloudflare links only answer https on 443, so "pcname.xxx.ts.net" typed into the http page at home used to fail with ws)
    const local = /^(localhost|127\.|192\.168\.|10\.|100\.|172\.(1[6-9]|2\d|3[01])\.)/.test(host) || /\.local(:|$)/.test(host);
    const proto = said ? (/^(https|wss)$/i.test(said) ? 'wss' : 'ws') : !local && (location.protocol === 'https:' || !/:\d+$/.test(host)) ? 'wss' : 'ws';
    msg('Connecting…', true);
    try { ws = new WebSocket(proto + '://' + host + '/ws'); } catch (e) { return msg('Bad address.'); }
    ws.onopen = () => send(mem.token ? { t: 'hello', token: mem.token } : { t: 'hello', name });
    ws.onmessage = e => onMsg(JSON.parse(e.data));
    ws.onclose = () => { ws = null; me = null; room = null; travel = null; render(); };
    ws.onerror = () => msg('Can’t reach ' + host + '.');
  }

  function onMsg(m) {
    if (m.t === 'welcome') { me = m; mem.token = m.token; keep(); msg(''); sendShip(); }
    else if (m.t === 'room') { room = m; room.players = m.players || []; travel = null; msg((questDone ? 'Quest complete: your first warp. ' : '') + 'Arrived: ' + m.name, true); questDone = false; }
    else if (m.t === 'join' && room) { room.players.push(m.player); flying() && netPeer(m.player); }
    else if (m.t === 'leave' && room) { room.players = room.players.filter(p => p.id !== m.id); flying() && netLeave(m.id); }
    else if (m.t === 'enc') {
      if (wantFly !== m.place || !room || room.place !== m.place) return;
      wantFly = null;
      if (!startPlace(room, m, me.id)) { send({ t: 'fly', on: false }); open(); msg('Can’t fly this ship here: see the shipyard message.'); }
      return;
    }
    else if (m.t === 'host') { if (flying()) coopHost(m.id); return; }
    else if (m.t === 'pstate') { if (flying()) coopState(m); return; }
    else if (m.t === 'fx') { if (flying()) netShotsIn(m); return; }
    else if (m.t === 'phit') { if (flying()) coopHit(m); return; }
    else if (m.t === 'pos') { if (flying()) netPos(m); return; }
    else if (m.t === 'ship' && room) { const p = room.players.find(x => x.id === m.id); if (p) { p.ship = m.ship; p.design = m.design; } if (flying()) { netLeave(m.id); netPeer({ id: m.id, name: m.name, design: m.design, pos: m.pos }); } }
    else if (m.t === 'travel') { travel = { ...m, until: Date.now() + m.seconds * 1000 }; msg(''); }
    else if (m.t === 'quest') {
      if (quest && !quest.done && m.done) questDone = true;
      const moved = quest && m.step > quest.step;
      quest = m;
      if (moved && typeof D !== 'undefined' && D && D.net && typeof log === 'function') log(m.done ? 'Quest complete: ' + m.title + '.' : 'Quest: ' + HINT[m.step], 'good');
    }
    else if (m.t === 'contracts') { board = m; }
    else if (m.t === 'paid') { msg('Contract paid: ' + m.scrap + ' scrap.', true); if (typeof D !== 'undefined' && D && D.net && typeof log === 'function') log('Contract paid: ' + m.scrap + ' scrap.', 'good'); }
    else if (m.t === 'built') {           // the drive is yours: career shipyard counts it as owned
      try { setOwned(m.part, (salvStore()[m.part] || 0) + 1); } catch (_) {}
      msg('Built: small warp drive. Fit it in the shipyard.', true);
    }
    else if (m.t === 'duelask') { ask = { from: m.from, name: m.name, ship: m.ship, at: Date.now() }; open(); }
    else if (m.t === 'duelno') msg(m.name + ' declined the duel.');
    else if (m.t === 'duelgo') {
      ask = null; close();
      if (typeof startPvp !== 'function' || !startPvp(m)) { send({ t: 'dend', why: 'couldn’t launch' }); open(); msg('Couldn’t launch your ship for the duel: see the shipyard message.'); }
      return;
    }
    else if (m.t === 'dstate') { if (typeof pvpState === 'function') pvpState(m); return; }
    else if (m.t === 'dhit') { if (typeof pvpHit === 'function') pvpHit(m); return; }
    else if (m.t === 'dfx') { if (typeof pvpFx === 'function') pvpFx(m); return; }
    else if (m.t === 'dover') { if (typeof pvpOver === 'function') pvpOver(m); return; }
    else if (m.t === 'chat') { const c = q('#net-chat'); c.insertAdjacentHTML('beforeend', '<div><b>' + esc(m.name) + ':</b> ' + esc(m.text) + '</div>'); c.scrollTop = 1e9; }
    else if (m.t === 'err') { msg(m.err); if (/signed in elsewhere|server full/.test(m.err) && ws) ws.close(); }
    render();
  }
  const flying = () => typeof D !== 'undefined' && D && D.net && room && D.net.place === room.place && !document.getElementById('duel').hidden;
  function fly() {
    if (!room || travel) return;
    sendShip(); close(); wantFly = room.place;
    send({ t: 'fly', on: true });         // the server answers with the place's shared encounter (enc)
  }
  function say() { const i = q('#net-say'); if (i.value.trim()) send({ t: 'chat', text: i.value.trim() }); i.value = ''; }

  function render() {
    if (!back) return;
    const on = !!me;
    q('#net-state').textContent = on ? 'signed in as ' + me.name : ws ? 'connecting' : 'offline';
    q('#net-login').hidden = on; q('#net-off').hidden = !on; q('#net-world').hidden = !on || (!room && !travel);
    renderQuest(); renderBoard(); renderAsk();
    clearInterval(tick); tick = null;
    if (!on) return;
    const s = shipNow();
    q('#net-ship').textContent = s.name + ' · ' + s.mass + ' t · ' + (s.warpCap ? 'warp ' + s.warpCap + ' t' + (s.mass > s.warpCap ? ' (too heavy)' : '') : 'no warp');
    q('#net-fly').hidden = true;
    if (travel) {
      const left = Math.max(0, (travel.until - Date.now()) / 1000);
      q('#net-where').textContent = (travel.kind === 'gate' ? 'Jumping to ' : 'Warping to ') + travel.name + ' · ' + left.toFixed(0) + ' s';
      q('#net-who').textContent = ''; q('#net-places').innerHTML = '';
      tick = setInterval(render, 500);
      return;
    }
    if (!room) return;
    q('#net-where').textContent = room.name + ' · ' + room.system.name + (room.system.danger ? ' · danger ' + room.system.danger : ' · safe');
    q('#net-fly').hidden = false;
    q('#net-who').innerHTML = room.players.length ? 'Here: ' + room.players.map(p => '<span class="net-who-p">' + esc(p.name + (p.ship ? ' (' + p.ship + ')' : '')) + (p.design ? ' <button class="btn" type="button" data-duel="' + esc(p.id) + '" data-name="' + esc(p.name) + '" title="Challenge to a duel: one on one, nothing lost">Duel</button>' : '') + '</span>').join('') : 'Nobody else here.';
    const kinds = { station: 'Station', ore: 'Ore', wreck: 'Wreck', ruin: 'Ruin', gate: 'Gate', anomaly: 'Anomaly' };
    q('#net-places').innerHTML = room.system.places.map(p => {
      const here = p.id === room.place;
      const btn = here ? (p.kind === 'gate' ? `<button class="btn primary" type="button" data-gate="1">Jump to ${esc(p.to)}</button>` : '<small>you are here</small>')
        : `<button class="btn" type="button" data-warp="${esc(p.id)}"${s.warpCap && s.mass <= s.warpCap ? '' : ' disabled title="Fit a warp drive that can carry this ship"'}>Warp</button>`;
      return `<div class="net-place${here ? ' here' : ''}"><small>${kinds[p.kind] || p.kind}</small><b>${esc(p.name)}</b>${btn}</div>`;
    }).join('');
  }

  function renderAsk() {   // someone challenged you: accept or decline (30 s, as the server allows)
    const el = q('#net-ask');
    if (ask && Date.now() - ask.at > 30000) ask = null;
    el.hidden = !ask || !me;
    if (el.hidden) return;
    el.innerHTML = '<div class="do">' + esc(ask.name) + (ask.ship ? ' (' + esc(ask.ship) + ')' : '') + ' challenges you to a duel.</div><small>One on one, your shipyard ship against theirs. Nothing is lost: no parts, cargo, rounds or crew.</small>'
      + '<div class="net-row"><button class="btn launch" id="net-duel-yes" type="button">Accept</button><button class="btn" id="net-duel-no" type="button">Decline</button></div>';
  }

  // Restward contracts board (server: contracts). Taken at the Rest; one at a time; each pays scrap once, then cools down.
  function renderBoard() {
    const el = q('#net-board');
    if (!me || !board || !board.open || (quest && !quest.done)) { el.hidden = true; return; }
    el.hidden = false;
    const nm = t => ({ batt: 'battery', tank: 'fuel tank' }[t] || t), atRest = room && room.place === 'rest_station', mins = s => s >= 60 ? Math.ceil(s / 60) + ' min' : s + ' s';
    el.innerHTML = '<small>Contracts · Taylor’s Rest · ' + board.scrap + ' scrap' + (atRest ? '' : ' · take jobs at the Rest') + '</small>' + board.list.map(j => {
      const what = j.kind === 'warp_arrival' ? 'Warp to ' + j.placeName : j.kind === 'salvage_and_bank' ? 'Cut a ' + nm(j.parts[0].t) + ' at ' + j.placeName + ', bank it at the Rest' : 'Hand a banked ' + nm(j.parts[0].t) + ' to the workshop';
      const act = j.active ? (j.kind === 'deliver_banked_parts' ? '<button class="btn primary" type="button" data-turnin="' + esc(j.id) + '"' + (atRest ? '' : ' disabled') + '>Hand over</button> ' : '') + '<button class="btn" type="button" data-abandon="1">Drop</button>'
        : j.cooldown ? '<small>ready in ' + mins(j.cooldown) + '</small>' : '<button class="btn" type="button" data-accept="' + esc(j.id) + '"' + (atRest && !board.active ? '' : ' disabled') + '>Take</button>';
      return '<div class="net-job' + (j.active ? ' on' : '') + '"><div><b>' + esc(j.giver) + '</b> · ' + esc(what) + ' · ' + j.reward + ' scrap<br><small>' + esc(j.text) + '</small></div>' + act + '</div>';
    }).join('');
  }

  function renderQuest() {
    const el = q('#net-quest');
    if (!me || !quest || quest.done) { el.hidden = true; return; }
    el.hidden = false;
    const k = quest.step, cut = quest.cut || {}, inv = quest.inv || {};
    let extra = '';
    if (k === 2) extra = ' (' + ['batt', 'tank'].map(t => (t === 'batt' ? 'battery ' : 'fuel tank ') + (cut[t] ? '✓' : '—')).join(', ') + ')';
    if (k === 4) extra = ` <button class="btn primary" id="net-fab" type="button"${room && room.place === 'rest_station' ? '' : ' disabled'}>Build warp drive</button>`;
    el.innerHTML = `<small>${esc(quest.title)} · step ${k + 1} of ${quest.of} · ${esc(quest.giver)}</small><q>${esc(quest.text)}</q>`
      + `<div class="do">${esc(HINT[k] || '')}${extra}</div>`
      + `<small>Workshop: ${quest.scrap} scrap${Object.entries(inv).filter(([, n]) => n > 0).map(([t, n]) => ' · ' + esc(t) + ' ×' + n).join('')}</small>`;
  }

  addEventListener('DOMContentLoaded', () => {
    const launch = document.getElementById('launch');
    if (!launch) return;
    const b = document.createElement('button');
    b.className = 'btn'; b.id = 'net-btn'; b.type = 'button'; b.textContent = 'Online';
    b.title = 'Play with friends on a DRIFT server';
    launch.parentNode.insertBefore(b, launch);
    b.addEventListener('click', open);
  });
  return { open, close, sendPos: o => send({ t: 'pos', ...o }), coop: o => send(o), flyAgain: () => { open(); if (room && !travel) fly(); }, flyOff: () => send({ t: 'fly', on: false }), report: o => send(o), duel: o => send(o), state: () => ({ me, room, travel, quest }) };
})();
