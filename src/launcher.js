// ======================= LAUNCHER: the start screen (Taylor Dec 1: solo mode and online mode, plus ChatGPT's tester launcher idea)
// Shown when DRIFT opens. Solo = everything on this device, no server, no Online button. Online = the same game plus the Online
// button, and it opens the server panel straight away. Help, patch notes and feedback live here too. Automated browsers skip it
// (navigator.webdriver) unless the page is opened with ?menu=1. "Skip" remembers your mode and goes straight to the shipyard.
// Static files only: nothing here is cached by the service worker beyond the normal network-first copy, and no game or login traffic goes through it.
const LAUNCHER = (() => {
  const KEY = 'drift.launcher.v1';
  const mem = (() => { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch (_) { return {}; } })();
  const keep = () => { try { localStorage.setItem(KEY, JSON.stringify(mem)); } catch (_) {} };
  const PATCH = [   // newest first; one line each; add a line when something players will notice ships
    ['Dec 13', 'Tutorial: the highlight stays on Remove until both old parts are off, and after a missile refit it points at the missile fire button.'],
    ['Dec 12', 'Help (v1.4) covers the new auto-brake: it starts on, how to turn it off, and what to check if your ship will not coast or will not stop.'],
    ['Dec 10', 'Tutorial: letting go of the stick now stops you near the rock, the cards no longer cover the buttons, and after banking one button takes you to the shipyard. Auto-brake is on for new players and after the tutorial; turn it off with the Flight button while flying. With auto-brake on, ships that used to slide off after a turn now come to a stop.'],
    ['Dec 8', 'Help (v1.3), Online: what to do when the private game page will not load because Tailscale is off or signed out.'],
    ['Dec 5', 'Online is private now: install Tailscale, join Taylor\'s network, then open the https address he sends you. Help (v1.2) covers My ships, ship codes, duels, picking targets and the new Autopilot guns switch.'],
    ['Dec 4', 'iPhone held sideways: no more blank bars down the sides; the game fills the screen and keeps its buttons clear of the notch.'],
    ['Dec 4', 'Phones held sideways: the shipyard\'s top row swipes sideways, and Launch and Details always stay on screen.'],
    ['Dec 4', 'Install as an app from a DRIFT server: open its https address in Chrome, then ⋮ menu, Add to Home screen, Install. It opens full screen.'],
    ['Dec 4', 'Online duels: press Duel next to a pilot in the Online panel. If they accept, it is your shipyard ship against theirs, last ship flying wins. Nothing is lost.'],
    ['Dec 4', 'Shipyard: a ship that is only short on power (or fuel tanks, or warp) can launch: Launch asks "Test flight anyway?". Dec 3 promised this but it never worked.'],
    ['Dec 4', 'Pick your target: tap any enemy (right-click on PC) to lock that one instead of the nearest.'],
    ['Dec 4', 'Online: type or paste a web address for the server (like a Tailscale or Cloudflare link, with or without https://) and it connects securely.'],
    ['Dec 4', 'Systems panel: Close button, and Esc closes it.'],
    ['Dec 4', 'Autopilot: your fire buttons and LOCK stay. Orders > Autopilot guns: Crew fires all lets the crew shoot while it flies.'],
    ['Dec 4', 'Autopilot no longer races a target up past 500 m/s.'],
    ['Dec 4', 'Your ship flies exactly as the shipyard shows it: no more hidden radiators added at launch (they could block your guns).'],
    ['Dec 4', 'Thrusters in the pod are no longer called useless: they push the pod once you eject.'],
    ['Dec 4', 'Help updated for today: tutorial, heat, heat-seekers and flares, Ship tester.'],
    ['Dec 4', 'My ships: Copy ship code and Load ship code, to share a ship in any chat.'],
    ['Dec 4', 'Shipyard: My ships menu. Save ships by name, load them, update them, delete them.'],
    ['Dec 4', 'Bullets and missiles grow when you zoom in instead of staying tiny.'],
    ['Dec 4', 'PC: the Systems button on your ship card opens again (switch shields and systems on or off there).'],
    ['Dec 4', 'Guns: while you aim a group, its barrels turn toward your aim circle instead of the enemy.'],
    ['Dec 4', 'Aiming: the aim circle says why a group won\'t fire there (guns can\'t see it, out of range, no weapons in that group), and the log explains it too.'],
    ['Dec 4', 'Shipyard: tap an empty pod cell to put the picked part (the cockpit too) in the pod. Hull block shows a block under the mouse. Empty hull blocks now count in the balance; new Details row: Weight, top / bottom.'],
    ['Dec 4', 'Flight: the arrow home no longer hides under the tutorial card; after salvaging, the camera follows you again when you fly off; on PC the fire buttons sit right above LOCK.'],
    ['Dec 4', 'New: Ship tester (Launch list). A walled area round the race track with three sleeping Raiders in the far corners that wake when you hit them, a Reset button, and Auto test: your ship fights a ladder of ships on autopilot and times two laps. Costs nothing.'],
    ['Dec 4', 'New: Heat-seeker rack (Weapons): fire with no lock, the missile chases the hottest enemy in front of you. New Flare launcher (Defence): fires decoys by itself when a heat-seeker closes on you, 3 per flight.'],
    ['Dec 4', 'Guns: Save updates the gun you loaded; new Save as new button keeps it and adds another. Make as many custom guns as you like; each one is its own part under Weapons.'],
    ['Dec 4', 'Heat: generators now only make heat (and burn fuel) for the power you use. New HEAT box in the shipyard shows what your ship sheds. New parts: Huge radiator (4x4) and Heat pump (cools from inside, uses power). Heat sinks soak up bursts; they don\'t shed heat.'],
    ['Dec 4', 'Help is up to date (the Wren, ammo racks, pod and warp, Bug button). Bug reports no longer include your Online sign-in or anything else outside the game.'],
    ['Dec 4', 'New tutorial (Start here on this screen): a card and a glowing ring take you through one trip in the Wren: fly out, mine, fight a Raider, salvage it, fly home and bank, then change your fit and fly again. Skip any step; lose and that step starts again. Phones: the shipyard top bar fits again.'],
    ['Dec 4', 'Bug button (🐞, in the shipyard and in flight): one tap sends Taylor a screenshot, your saves and the game state through your share menu. Want to add a message? Use Feedback; "Send game info" attaches the same report.'],
    ['Dec 4', 'The Wren now does every job: two guns, two mining lasers, two salvagers and four cargo holds, with the new pod (cockpit, battery, small generator). Make it yours in the shipyard: swap the miners for guns, or two holds for missile racks.'],
    ['Dec 3', 'New pod: a 3x2 frame with 6 slots. Put the new 1x2 cockpit (all three crew) in it and anything you like in the other 4. Every pod has a 24 battery, corner thrusters and a warp drive built in. Aboard, the ship can warp out on it (slow to charge, speed capped and guns off while it does). After ejecting, Warp home replaces Jump home.'],
    ['Dec 3', 'New part: Small generator (1x1), about a quarter of the big one, burns fuel. Shipyard: New ship and Centre buttons, parts turn to fit as you place them (plus a Turn button), Power gain / Power use (tap for the parts behind them), and Test flight anyway when the only problems are power or heat.'],
    ['Dec 3', 'One starter ship: the Wren. Two guns, salvage, cargo, its own cooling, every part free in Career, room for spare batteries or missiles. The other ships are shelved under Older ships in the shipyard menu.'],
    ['Dec 3', 'Line of fire: guns only fire where their line to the target clears your own ship (no more shooting through or behind yourself); only the guns that bear fire ("No line" when none can). Missiles launch straight out of their open side, then home.'],
    ['Dec 3', 'Race track: pick "Race track · Laguna Seca" at the bottom of the opponent list. An 11-turn time trial with the Corkscrew; laps count through every gate; Autopilot drives the racing line.'],
    ['Dec 3', 'New ship: Hornet (shuttle, Examples menu). Sixteen missile racks and two shields; the strongest small attack ship so far.'],
    ['Dec 3', 'Ammo racks hold twice as much: 200/800/1600 rounds. The camera keeps up with your ship at any speed. Aimed guns keep firing after the enemy is a wreck. Heat, Ammo and Fuel each get their own line so the numbers fit; Heat pulses red when you run hot; a group whose guns are all shot off says "guns lost".'],
    ['Dec 3', 'Ships: Kestrel C, Magpie, Bison, Tern, Heron, Mallet, Albatross and the Mole now carry ammo racks (as many rounds as before, but in racks you can refill). The shipyard Examples list shows the 14 ships built for the current rules; the rest are under Older ships.'],
    ['Dec 3', 'Escape pod away from a station: a rescue beacon brings a tug in 2 minutes (stay alive), or tap Jump to jump home on 8 pod charge (30 s, thrusters off, a hit breaks it).'],
    ['Dec 3', 'Shipyard: build areas can be even or odd, length and width. Tap "6 wide" (or "10 long") beside Mirror to switch. An odd width has a centre row: Mirror copies around it, and a single gun or drive placed on it sits dead centre.'],
    ['Dec 3', 'Escape pod: the pod battery now runs the pod thrusters instead of going flat in 12 seconds. Sitting still is free; when it runs out you can still turn but only drift. A Pod battery module adds 30 charge.'],
    ['Dec 3', 'Tractor: a wreck in the beam swings round to your nose slowly instead of whipping across, and the beam lets go when your hold is full. New Tractor button beside Hold switches it off and on. Turning on the spot no longer makes the ship drift.'],
    ['Dec 3', 'Phones: Lock, Autopilot, X-ray, the Auto switches and other buttons now answer a tap even while your other thumb is on the stick, or if the tap slides a little. Autopilot leads the bottom bar so it is never cut off; bottom buttons are a bit bigger.'],
    ['Dec 2', 'Weapon groups have an Auto switch: with a lock, that group fires on its own while you fire or aim the others by hand. Light gun fires a near-steady stream. Thrusters push twice as hard, grip has a strength slider (Flight button), lock range 15% longer. Compact flight screen on short phones.'],
    ['Dec 2', 'New "Start here: first flight" on this screen: a ready fighter, one easy enemy, and how to shoot. iPhone: the page no longer zooms when you pinch or double-tap.'],
    ['Dec 2', 'Every fight opens with a "To shoot" hint, and the group buttons now read "Fire G1". The Mole and the Gopher now carry a pair of light guns: every ship can fight back.'],
    ['Dec 2', 'Fuel now runs down while your generators run. Watch the Fuel bar; refill at the Store (free top-up if you\'re broke).'],
    ['Dec 2', 'Mule and Swift rebuilt around cooling too: no more meltdown from one lost radiator, and both can brake. All five starter shuttles now run fuel generators.'],
    ['Dec 2', 'Salvagers and mining lasers now use power while they work. The Mole\'s Mining kit brings two solar panels to run its lasers.'],
    ['Dec 2', 'Ammo racks hold 100/400/800 rounds and keep what you don\'t fire; refill at the Store (free top-up when you\'re broke). Sparrow S, Shrike and Mole rebuilt around cooling: they run far cooler and survive losing a radiator.'],
    ['Dec 2', 'Systems panel: switch guns, shields, sensors and more on and off; each takes its own time to start. Heat sinks soak up bursts of heat.'],
    ['Dec 1', 'Ammo racks (small / medium / large). Every gun, missile, bomb and rail now needs rounds; racks weigh less when empty.'],
    ['Dec 1', 'New shuttles: Merlin (attack), Starling (general), Gopher (miner). The Examples menu shows the ships that fit your bay.'],
    ['Dec 1', 'Autopilot is one tap on, one tap off, with a separate mode button.'],
    ['Dec 1', 'Heat is on: radiators, internal coolers, reactor switch. Help page has the wiki and flight school.'],
    ['Nov 30', 'Pods, crew RPG, restward contracts board, first quest.']
  ];
  const css = `
.lc-back { position: fixed; inset: 0; z-index: 300; background: radial-gradient(ellipse at 50% 30%, #17243a 0%, #0a0f18 70%); display: none; padding: 12px; overflow: auto; }
.lc-back.on { display: flex; }
.lc-box { margin: auto; width: min(460px, 100%); display: flex; flex-direction: column; gap: 10px; text-align: center; }
.lc-box h1 { margin: 0; font-size: 44px; letter-spacing: 0.3em; text-indent: 0.3em; color: #ffb547; font-weight: 700; }
.lc-box .lc-sub { color: var(--dim, #8592a8); font-size: 14px; margin-bottom: 6px; }
.lc-mode { display: flex; flex-direction: column; gap: 2px; align-items: stretch; padding: 14px 12px; border-radius: 12px; border: 1px solid var(--line, #26354e); background: #131d2d; color: #e6e9ee; font: inherit; cursor: pointer; text-align: left; }
.lc-mode b { font-size: 20px; } .lc-mode span { font-size: 13px; color: var(--dim, #8592a8); }
.lc-mode.solo:hover, .lc-mode.solo:focus-visible { border-color: #5fd39a; } .lc-mode.online:hover, .lc-mode.online:focus-visible { border-color: #6ab0ff; }
.lc-mode:disabled { opacity: 0.5; cursor: default; }
.lc-mode.last { box-shadow: 0 0 0 1px #ffb547 inset; }
.lc-row { display: flex; gap: 8px; flex-wrap: wrap; justify-content: center; }
.lc-row .btn { flex: 1; min-width: 96px; }
.lc-row a.btn { color: inherit; text-decoration: none; display: flex; align-items: center; justify-content: center; }
.lc-notes { text-align: left; background: #0d1420; border: 1px solid var(--line, #26354e); border-radius: 10px; padding: 8px 10px; font-size: 13px; max-height: 40vh; overflow: auto; display: none; }
.lc-notes.on { display: block; } .lc-notes p { margin: 0 0 6px; } .lc-notes i { color: #ffb547; font-style: normal; margin-right: 6px; }
.lc-first { text-align: left; background: #12261c; border: 1px solid #5fd39a; border-radius: 12px; padding: 12px 14px; display: flex; flex-direction: column; gap: 8px; }
.lc-first h2 { margin: 0; font-size: 20px; color: #5fd39a; } .lc-first ol { margin: 0; padding-left: 20px; font-size: 15px; line-height: 1.45; } .lc-first p { margin: 0; font-size: 13px; color: var(--dim, #8592a8); }
.lc-first .btn.go { font-size: 18px; min-height: 52px; background: #1f6b45; border-color: #5fd39a; color: #fff; font-weight: 700; }
.lc-foot { font-size: 12px; color: var(--dim, #8592a8); display: flex; gap: 10px; justify-content: center; align-items: center; flex-wrap: wrap; }
.lc-foot label { display: flex; gap: 6px; align-items: center; }
body.solo #net-btn { display: none !important; }`;
  // Online only works when a server is serving this page (or you open it with ?online=1). A downloaded copy is solo only.
  const onlineOK = () => /[?&]online=1\b/.test(location.search) || (/^https?:$/.test(location.protocol) && !/claude|github\.io/.test(location.host));
  let back = null;
  function setMode(m) { mem.mode = m; keep(); document.body.classList.toggle('solo', m === 'solo' || !onlineOK()); }
  function build() {
    const st = document.createElement('style'); st.textContent = css; document.head.appendChild(st);
    back = document.createElement('div'); back.className = 'lc-back'; back.id = 'launcher';
    const last = mem.mode;
    back.innerHTML = `<div class="lc-box" role="dialog" aria-label="DRIFT start">
  <h1>DRIFT</h1><div class="lc-sub">Build the ship. Fly the ship. · build ${typeof DRIFT_BUILD !== 'undefined' ? DRIFT_BUILD : ''}</div>
  <button class="lc-mode solo first${mem.flown ? '' : ' last'}" id="lc-first" type="button"><b>Start here: the tutorial</b><span>Build, fly, mine, fight, salvage, bank and refit, one step at a time. About 10 minutes.</span></button>
  <div class="lc-first" id="lc-firstcard" hidden><h2>The tutorial</h2>
    <ol><li>Your ship is the <b>Wren</b>, an all-round starter. It's loaded for you.</li>
    <li>One short trip: fly out, mine some ore, fight off a <b>Raider</b>, salvage its wreck, fly home and bank it. ${touch() ? 'Hold the phone sideways.' : ''}</li>
    <li>Then change your fit (more guns, or missiles) and fly again. A card tells you each step; every step can be skipped.</li></ol>
    <button class="btn go" id="lc-fly" type="button">Start the tutorial</button>
    <p>Afterwards you're in the shipyard: change parts, try other ships from the Examples menu, or tap Help for flight school.</p></div>
  <button class="lc-mode solo${last === 'solo' && mem.flown ? ' last' : ''}" id="lc-solo" type="button"><b>Solo</b><span>Play on this device. No server, no account. Your ships and progress stay here.</span></button>
  <button class="lc-mode online${last === 'online' ? ' last' : ''}" id="lc-online" type="button"${onlineOK() ? '' : ' disabled'}><b>Online</b><span>${onlineOK() ? 'Play with friends on a DRIFT server: shared world, contracts, co-op. Opens the server panel.' : 'Not open yet. Servers start soon. This copy plays solo.'}</span></button>
  <div class="lc-row"><a class="btn" id="lc-help" href="help.html?build=${typeof DRIFT_BUILD !== 'undefined' ? DRIFT_BUILD : ''}" target="_blank" rel="noopener">Help &amp; wiki</a><button class="btn" id="lc-notes-btn" type="button">What's new</button><button class="btn" id="lc-fb" type="button">Send feedback</button><a class="btn" id="lc-survey" href="https://7178543-collab.github.io/drift/survey.html" target="_blank" rel="noopener">2-min survey</a><a class="btn" id="lc-devlog" href="https://7178543-collab.github.io/drift/devlog.html" target="_blank" rel="noopener">Bugs &amp; fixes</a></div>
  <div class="lc-notes" id="lc-notes">${PATCH.map(p => '<p><i>' + p[0] + '</i>' + p[1] + '</p>').join('')}</div>
  <div class="lc-foot"><label><input type="checkbox" id="lc-skip"${mem.skip ? ' checked' : ''}> Skip this screen next time</label><span>Bring it back: Menu button, or Feedback, then Main menu</span></div>
</div>`;
    document.body.appendChild(back);
    const go = m => { mem.skip = back.querySelector('#lc-skip').checked; setMode(m); close(); if (m === 'online' && typeof NET !== 'undefined') NET.open(); };
    back.querySelector('#lc-solo').addEventListener('click', () => go('solo'));
    back.querySelector('#lc-first').addEventListener('click', () => { const c = back.querySelector('#lc-firstcard'); c.hidden = !c.hidden; if (!c.hidden) c.scrollIntoView({ block: 'nearest' }); });
    back.querySelector('#lc-fly').addEventListener('click', () => { mem.flown = true; go('solo'); if (typeof TUT !== 'undefined') { close(); TUT.start(); } else firstFlight(); });
    back.querySelector('#lc-online').addEventListener('click', () => go('online'));
    back.querySelector('#lc-notes-btn').addEventListener('click', () => back.querySelector('#lc-notes').classList.toggle('on'));
    back.querySelector('#lc-fb').addEventListener('click', () => { if (typeof FEEDBACK !== 'undefined') FEEDBACK.open(); });
    back.querySelector('#lc-skip').addEventListener('change', e => { mem.skip = e.target.checked; keep(); });
  }
  const touch = () => { try { return matchMedia('(pointer: coarse)').matches; } catch (_) { return false; } };
  // First flight (testers, Dec 2: "didn't know where to start"): load the starter (the Wren since Dec 3) and go straight into the Raider fight.
  function firstFlight() {
    try { const i = Math.max(0, CLASS_SHIPS.findIndex(c => c.n === 'Wren')); setDesign(centred(classDesign(i))); } catch (_) {}
    openLaunch(); const b = document.querySelector('#d-pick-list [data-opp="raider"]'); if (b) b.click();
  }
  function open() { if (!back) build(); back.classList.add('on'); }
  function close() { if (back) back.classList.remove('on'); }
  // iPhone Safari ignores "no zoom" in the viewport tag and zooms the whole page on a pinch or a quick double tap (testers, Dec 2).
  // The game has its own pinch zoom on the map, so stop the page-level one: WebKit's gesture events, and two-finger moves outside the canvases.
  ['gesturestart', 'gesturechange', 'gestureend'].forEach(t => document.addEventListener(t, e => e.preventDefault(), { passive: false }));
  document.addEventListener('touchmove', e => { if (e.touches.length > 1 && !(e.target.closest && e.target.closest('canvas'))) e.preventDefault(); }, { passive: false });
  addEventListener('DOMContentLoaded', () => {
    document.body.classList.toggle('solo', mem.mode === 'solo' || !onlineOK());
    const bar = document.getElementById('launch');
    if (bar && !matchMedia('(max-width: 900px)').matches) {   // phones: the bar is full, so the Feedback box has a Main menu button instead. A Menu button beside Launch so the start screen can come back
      const b = document.createElement('button'); b.className = 'btn'; b.id = 'menu-btn'; b.type = 'button'; b.textContent = 'Menu'; b.title = 'Start screen: Solo or Online';
      bar.parentNode.insertBefore(b, bar.parentNode.firstChild); b.addEventListener('click', open);
    }
    const forced = /[?&]menu=1\b/.test(location.search), auto = navigator.webdriver;
    if (forced || (!auto && !(mem.skip && mem.mode))) open();
    else if (mem.skip && mem.mode === 'online' && onlineOK() && !auto && typeof NET !== 'undefined') NET.open();
  });
  return { open, close, firstFlight, mode: () => mem.mode || 'solo' };
})();
