// ======================= SWITCHES: on/off for blocks, each with its own spool times (TUNING.switches)
// Pure rules, no DOM. A switchable part carries p.on (default true) and p.lvl (0..1, default 1 = Ready).
// Ready = on and fully spooled; only a Ready block works. Switching off stops the block at once and it spools down to Off.
// While spooling either way the block draws `start` power per second. If the ship is short of power, spooling up pauses.
const SWITCH = (() => {
  const T = () => TUNING.switches;
  const spec = t => T().blocks[t] || null;
  const can = t => !!spec(t);
  const isOn = p => p.on !== false;
  const level = p => p.lvl == null ? 1 : p.lvl;
  const ready = p => !spec(p.t) || (isOn(p) && level(p) >= 1);
  const spooling = p => { if (!spec(p.t)) return false; const l = level(p); return isOn(p) ? l < 1 : l > 0; };
  function step(p, dt, powered) {
    const s = spec(p.t); if (!s) return; const l = level(p);
    if (isOn(p)) { if (l < 1 && powered) p.lvl = s.up > 0 ? Math.min(1, l + dt / s.up) : 1; }
    else p.lvl = s.down > 0 ? Math.max(0, l - dt / s.down) : 0;
  }
  const spoolDraw = p => spooling(p) ? spec(p.t).start : 0;          // power per second
  const heatOfDraw = energy => energy * T().heatPerEnergy;            // heat per second
  // one label for a group of parts of one type: 'on', 'off', 'starting 40%', 'stopping', or 'mixed'
  function state(parts) {
    if (!parts.length) return 'none';
    const on = parts.filter(isOn).length, rd = parts.filter(ready).length;
    if (on && on < parts.length) return 'mixed';
    if (on) return rd === parts.length ? 'on' : 'starting ' + Math.round(100 * Math.min(...parts.map(level))) + '%';
    return parts.some(p => level(p) > 0) ? 'stopping' : 'off';
  }
  function set(parts, on) { parts.forEach(p => { p.on = !!on; if (p.lvl == null) p.lvl = 1; const s = spec(p.t); if (!on && s && !(s.down > 0)) p.lvl = 0; }); }   // instant-off blocks drop now, so off-then-on still pays the spool
  return { spec, can, isOn, level, ready, spooling, step, spoolDraw, heatOfDraw, state, set };
})();
