// ======================= HELM: helm pods (crew seats + mod slots; the pod is also the escape pod)
// A ship has exactly one helm: a pod (helmS/M/L) or the old one-seat cockpit ('bridge', no pod).
// Crew sit in the pod's seats (these replace the old gunnery and engineering posts). Mods are small
// fittings in the pod's own slots. In a fight the pod can eject and fly as its own little ship.
const HELM = (() => {
  const TYPES = new Set(['bridge', 'helmS', 'helmM', 'helmL']);
  const ROLES = ['pilot', 'gunner', 'engineer'];
  const MODS = {
    gyro:    { n: 'Gyro', d: 'Spins the ship with no thrusters: slow, but it always works. Also steers the pod after you eject.', tq: 90 },
    podrcs:  { n: 'Pod thrusters', d: 'Little thrusters on the pod itself. Only used after you eject: the pod can push any way.', f: 18 },
    batt:    { n: 'Pod battery', d: '+30 battery store, docked or ejected.', store: 30 },
    armour:  { n: 'Pod armour', d: '+50 hit points on the pod. The pod is where the crew are.', hp: 50 },
    sensors: { n: 'Sensors', d: 'Works like a scanner: reads the enemy layout at close range.' },
    firectl: { n: 'Fire control', d: 'Target locks take 20% less time.' },
    booster: { n: 'Eject booster', d: 'Kicks the pod clear at 200 m/s instead of 80 m/s.' }
  };
  const isHelm = t => TYPES.has(t);
  const isPod = t => t === 'helmS' || t === 'helmM' || t === 'helmL';
  // seats default to pilot, gunner, engineer, then a second gunner
  const defaultSeats = n => Array.from({ length: n }, (_, i) => ['pilot', 'gunner', 'engineer', 'gunner'][i] || 'gunner');
  function fit(p) {   // make seats and mods the right length for the part
    const d = PARTS[p.t]; if (!d || !isHelm(p.t)) return p;
    const n = d.seats || 1, m = d.mods || 0;
    const seats = (p.seats || defaultSeats(n)).slice(0, n); while (seats.length < n) seats.push(defaultSeats(n)[seats.length]);
    seats[0] = 'pilot';
    const mods = (p.mods || []).slice(0, m).map(x => MODS[x] ? x : null); while (mods.length < m) mods.push(null);
    p.seats = seats; p.mods = mods; return p;
  }
  const count = (p, mod) => (p && p.mods ? p.mods.filter(x => x === mod).length : 0);
  // compact save form: "pilot,gunner|gyro,batt,,"
  const pack = p => (p.seats || []).join(',') + '|' + (p.mods || []).map(x => x || '').join(',');
  const unpack = (p, s) => { if (typeof s !== 'string') return p; const [a, b] = s.split('|'); p.seats = a ? a.split(',') : undefined; p.mods = b != null ? b.split(',').map(x => x || null) : undefined; return p; };
  return { TYPES, ROLES, MODS, isHelm, isPod, defaultSeats, fit, count, pack, unpack };
})();
// ======================= FACING: a placed part can be turned in quarter steps (p.o: 0-3, clockwise)
// PD(p) is the part's data with its footprint as placed: an odd turn swaps w and h. Use it wherever a
// placed part's shape matters; PARTS[t] is still the unturned template. A turned spinal railgun fires out
// the side it faces (broadsides). Drives and thrusters keep their facing for now.
const PART_TURNED = {};
// a designed module (PARTS[t].role) acts as the stock part it replaces: drive, rcs, solar, tank, nuke, gen, batt
const roleOf = t => (typeof PARTS !== 'undefined' && PARTS[t] && PARTS[t].role) || t;
const FIXED_FACING = { has: t => t === 'rcs' || roleOf(t) === 'rcs' };   // drives turn now (Taylor): facing back they brake, sideways they shove
function PD(p) {
  const d = PARTS[p.t];
  if (!d || !(p.o & 1) || d.w === d.h) return d;
  return PART_TURNED[p.t] || (PART_TURNED[p.t] = Object.assign({}, d, { w: d.h, h: d.w }));
}
