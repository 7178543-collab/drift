// ======================= RPG: crew levels, XP, skill picks, respec (direction.md section 17)
// Pure rules: plain data in, plain data out. No DOM, no canvas, no camera. All numbers come from TUNING.rpg.
// State shape (JSON-safe, saves as is):  { pilot:{xp,picks:[]}, gunner:{xp,picks:[]}, engineer:{xp,picks:[]}, shareCarry:0 }
// Every effect is written in "benefit" direction: + is better for the player, - is a trade-off. Positive effects on one
// stat are capped (TUNING.rpg.bonusCap, base bonus included); trade-offs are always kept in full.
const RPG = (() => {
  const T = () => TUNING.rpg;
  const TREES = ['pilot', 'gunner', 'engineer'];
  // ---- node table: tree > branch > rank (1 or 2) > two alternatives, each {id, n, fx:{stat:fraction}} ----
  const N = (id, n, fx) => ({ id, n, fx });
  const BRANCHES = {
    gunner: {
      ballistics: { n: 'Ballistics (cannon and rapid fire)', 1: [N('tight_volley', 'Tight Volley', { 'cannon.spreadTight': 0.10, 'cannon.reload': -0.08 }), N('open_choke', 'Open Choke', { 'cannon.traverse': 0.10, 'cannon.spreadTight': -0.12 })], 2: [N('heavy_loads', 'Heavy Loads', { 'cannon.damage': 0.16, 'cannon.heatEff': -0.14 }), N('quick_cycle', 'Quick Cycle', { 'cannon.reload': 0.17, 'cannon.damage': -0.12 })] },
      missiles: { n: 'Missiles and torpedoes', 1: [N('fast_launch', 'Fast Launch', { 'msl.speed': 0.10, 'msl.lifetime': -0.10 }), N('long_burn', 'Long Burn', { 'msl.lifetime': 0.10, 'msl.speed': -0.08 })], 2: [N('hot_pursuit', 'Hot Pursuit', { 'msl.turn': 0.16, 'torp.speed': 0.16, 'msl.heatEff': -0.14 }), N('ordnance_crew', 'Ordnance Crew', { 'msl.reload': 0.18, 'msl.damage': -0.13 })] },
      lasers: { n: 'Energy and lasers', 1: [N('close_focus', 'Close Focus', { 'laser.beamNarrow': 0.10, 'laser.farSpan': -0.10 }), N('long_focus', 'Long Focus', { 'laser.farSpan': 0.10, 'laser.beamNarrow': -0.10 })], 2: [N('high_output', 'High Output', { 'laser.dps': 0.17, 'laser.energyEff': -0.16 }), N('heat_shunt', 'Heat Shunt', { 'laser.heatEff': 0.18, 'laser.dps': -0.12 })] },
      rail: { n: 'Railguns', 1: [N('stable_charge', 'Stable Charge', { 'rail.energyEff': 0.09, 'rail.heatEff': -0.10 }), N('fine_gimbal', 'Fine Gimbal', { 'rail.gimbal': 0.10, 'rail.reload': -0.09 })], 2: [N('full_charge', 'Full Charge', { 'rail.damage': 0.18, 'rail.reload': -0.15 }), N('rapid_charge', 'Rapid Charge', { 'rail.reload': 0.17, 'rail.damage': -0.13 })] }
    },
    engineer: {
      power: { n: 'Power and heat', 1: [N('fast_governor', 'Fast Governor', { 'power.rampUp': 0.10, 'power.fuelEff': -0.08 }), N('economy_governor', 'Economy Governor', { 'power.fuelEff': 0.09, 'power.rampUp': -0.10 })], 2: [N('radiator_bank', 'Radiator Bank', { cooling: 0.17, 'power.battHeatEff': -0.12 }), N('cool_bus', 'Cool Bus', { 'power.battHeatEff': 0.18, cooling: -0.12 })] },
      repair: { n: 'Repair', 1: [N('rapid_patch', 'Rapid Patch', { 'repair.rate': 0.10, 'repair.energyEff': -0.10 }), N('careful_patch', 'Careful Patch', { 'repair.energyEff': 0.10, 'repair.rate': -0.09 })], 2: [N('field_patch', 'Field Patch', { 'repair.rateThreat': 0.18, 'repair.energyEffThreat': -0.15 }), N('overhaul', 'Overhaul', { 'repair.energyEffCalm': 0.18, 'repair.rateCalm': -0.12 })] },
      shields: { n: 'Shields', 1: [N('fast_recovery', 'Fast Recovery', { 'shield.recharge': 0.10, 'shield.energyEff': -0.10 }), N('low_draw_recovery', 'Low-Draw Recovery', { 'shield.energyEff': 0.10, 'shield.recharge': -0.09 })], 2: [N('strong_field', 'Strong Field', { 'shield.capacity': 0.16, 'shield.emissionEff': -0.13 }), N('quiet_field', 'Quiet Field', { 'shield.emissionEff': 0.17, 'shield.capacity': -0.12 })] }
    },
    pilot: {
      flying: { n: 'Flying', 1: [N('brake_timing', 'Brake Timing', { 'fly.brake': 0.10, 'fly.brakePowerEff': -0.10 }), N('fine_rotation', 'Fine Rotation', { 'fly.turn': 0.10, 'fly.turnPowerEff': -0.10 })], 2: [N('quick_translation', 'Quick Translation', { 'fly.strafe': 0.17, 'fly.strafePowerEff': -0.14 }), N('efficient_cruise', 'Efficient Cruise', { 'fly.cruisePowerEff': 0.16, 'fly.cruiseThrust': -0.12 })] },
      command: { n: 'Command', 1: [N('clear_orders', 'Clear Orders', { 'cmd.delayEff': 0.10, 'cmd.linkPowerEff': -0.10 }), N('steady_link', 'Steady Link', { 'cmd.linkPowerEff': 0.10, 'cmd.delayEff': -0.10 })], 2: [N('wide_formation', 'Wide Formation', { 'cmd.range': 0.17, 'cmd.linkPowerEff': -0.14 }), N('tight_tasking', 'Tight Tasking', { 'cmd.bandwidthEff': 0.18, 'cmd.range': -0.12 })] }
    }
  };
  const NODE = {};   // id -> { tree, branch, rank, node }
  for (const tr of TREES) for (const [br, b] of Object.entries(BRANCHES[tr] || {})) for (const rk of [1, 2]) for (const nd of b[rk]) NODE[nd.id] = { tree: tr, branch: br, rank: rk, node: nd };

  // Skills whose effects the game really applies. A rank opens only when EVERY option in it is live, so nobody is forced into a
  // single pick (ChatGPT review, 2026-12-01). Add an id here when its effect is wired in play.
  const LIVE = new Set(['fast_launch', 'long_burn']);
  const rankOpen = (tree, branch, rank) => BRANCHES[tree][branch][rank].every(nd => LIVE.has(nd.id));
  // ---- XP and levels ----
  const xpFor = L => { const k = Math.max(0, Math.min(T().maxLevel, L) - 1); return T().xpLinear * k + T().xpQuadratic * k * k; };
  const levelOf = xp => { let L = 1; while (L < T().maxLevel && xp >= xpFor(L + 1)) L++; return L; };
  const fresh = () => ({ pilot: { xp: 0, picks: [] }, gunner: { xp: 0, picks: [] }, engineer: { xp: 0, picks: [] }, shareCarry: 0 });
  const level = (st, tree) => levelOf(st[tree].xp);
  // Direct XP is paid once at the server event. Gunner and engineer awards also feed the pilot 40% (integer maths in hundredths, the
  // remainder carries, so ten awards of 1 pay the same as one award of 10). Pilot share comes only from award events, never
  // from tree totals, so respec, refund and regain cannot change it.
  function award(st, tree, xp) {
    xp = Math.floor(xp); if (!(xp > 0) || !st[tree]) return 0;
    st[tree].xp += xp;
    if (tree !== 'pilot') {
      const num = Math.round(T().pilotShare * 100);   // 40 -> 40/100 = 2/5
      const tot = (st.shareCarry || 0) + xp * num;   // hundredths of an XP
      const whole = Math.floor(tot / 100); st.shareCarry = tot - whole * 100; st.pilot.xp += whole;
    }
    return xp;
  }
  // ---- skill points and picks ----
  const pointsEarned = (st, tree) => T().pointLevels.filter(l => l <= level(st, tree)).length;
  const pointsSpent = (st, tree) => st[tree].picks.reduce((a, id) => a + (NODE[id].rank === 1 ? T().rankICost : T().rankIICost), 0);
  const pointsFree = (st, tree) => pointsEarned(st, tree) - pointsSpent(st, tree);
  function canPick(st, id) {
    const e = NODE[id]; if (!e) return 'unknown skill';
    const t = st[e.tree], L = level(st, e.tree);
    if (!rankOpen(e.tree, e.branch, e.rank)) return 'not available yet';
    if (t.picks.includes(id)) return 'already picked';
    if (t.picks.some(p => NODE[p].branch === e.branch && NODE[p].rank === e.rank)) return 'this rank is already chosen in that branch';
    if (e.rank === 1 && L < T().rankILevel) return 'needs level ' + T().rankILevel;
    if (e.rank === 2) { if (L < T().rankIILevel) return 'needs level ' + T().rankIILevel; if (!t.picks.some(p => NODE[p].branch === e.branch && NODE[p].rank === 1)) return 'needs a Rank I pick in that branch first'; }
    if (pointsFree(st, e.tree) < (e.rank === 1 ? T().rankICost : T().rankIICost)) return 'not enough skill points';
    return '';
  }
  function pick(st, id) { const why = canPick(st, id); if (why) return why; st[NODE[id].tree].picks.push(id); return ''; }
  // Respec removes 33% of the tree's own current XP (rounded down) and clears its picks. Points come back from the new level.
  function respec(st, tree) { const t = st[tree], cost = Math.floor(t.xp * T().respecFraction); t.xp -= cost; t.picks = []; return cost; }
  const respecCost = (st, tree) => Math.floor(st[tree].xp * T().respecFraction);
  // ---- bonuses ----
  function base(st) {   // automatic per-level bonuses, as { stat: fraction }
    const o = {};
    for (const tr of TREES) for (const [stat, per] of Object.entries(T().baseBonusPerLevel[tr])) o[stat] = (o[stat] || 0) + per * (level(st, tr) - 1);
    return o;
  }
  // One stat's bonus (+ better): positives (base and picks) capped together, trade-offs added in full. A scope like 'cannon'
  // is added to the plain stat name: bonus(st, 'reload', 'cannon') = capped(base reload + picks on cannon.reload) + penalties.
  function bonus(st, stat, scope) {
    const keys = scope ? [stat, scope + '.' + stat] : [stat];
    let pos = 0, neg = 0; const b = base(st);
    for (const k of keys) if (b[k]) pos += b[k];
    for (const tr of TREES) for (const id of st[tr].picks) for (const [k, v] of Object.entries(NODE[id].node.fx)) if (keys.includes(k)) { if (v > 0) pos += v; else neg += v; }
    return Math.min(T().bonusCap, pos) + neg;
  }
  const mult = (st, stat, scope) => 1 + bonus(st, stat, scope);
  function commandCaps(st) { const L = level(st, 'pilot'); let r = T().commandCaps[0]; for (const row of T().commandCaps) if (row.level <= L) r = row; return r; }
  return { TREES, BRANCHES, NODE, LIVE, rankOpen, xpFor, levelOf, level, fresh, award, pointsEarned, pointsSpent, pointsFree, canPick, pick, respec, respecCost, base, bonus, mult, commandCaps };
})();
