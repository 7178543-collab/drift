// Weapon/module stats from type + tier + sliders. Pure functions, no state.
import { TUNING, WEAPONS } from './data.js';

const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

export function tierMul(tier) {
  return TUNING.tierScale[clamp((tier | 0) - 1, 0, 4)];
}

// Sliders reshape a weapon but keep damage-per-minute about the same inside a tier.
// rangeDmg: +1 = more range, a little less dps. heatRate: +1 = faster fire, more heat, same dps.
// burstAcc: +1 = bigger bursts, more spread, same dps.
export function weaponStats(type, tier = 1, s = {}) {
  const b = WEAPONS[type];
  if (!b) return null;
  const m = tierMul(tier);
  const rd = clamp(s.rangeDmg || 0, -1, 1);
  const hr = clamp(s.heatRate || 0, -1, 1);
  const ba = clamp(s.burstAcc || 0, -1, 1);
  const st = { type, kind: b.kind, turret: b.turret, tier };
  st.range = b.range * (1 + 0.4 * rd) * (1 + 0.1 * (m - 1) / 9);
  st.dps = b.dps * m * (1 - 0.15 * rd);
  if (b.kind === 'laser') {
    const f = clamp(s.focus || 0, -1, 1);
    st.focus = b.focus * (1 + 0.6 * f);
    st.range = Math.max(st.range, st.focus * 1.6);
    st.heatPerSec = b.heatPerSec * Math.sqrt(m);
    st.powerPerSec = b.powerPerSec * Math.sqrt(m);
    return st;
  }
  st.rate = b.rate * (1 + 0.5 * hr);                 // shots per second (or bursts for burst weapons)
  st.burst = 1 + Math.round(2 * (ba + 1));          // 1..5 shots per trigger
  if (type === 'rail' || type === 'missile' || type === 'pd') st.burst = 1;
  st.spread = (b.spread || 0) * (1 + 1.5 * (ba + 1));
  const shotsPerSec = st.rate * st.burst;
  st.dmg = shotsPerSec > 0 ? st.dps / shotsPerSec : 0;
  // heat per second grows with the fire-rate slider (that's its cost); split evenly over shots
  const heatPerSec = (b.heatPerShot || 0) * b.rate * (1 + 0.6 * hr) * Math.sqrt(m);
  st.heatPerShot = shotsPerSec > 0 ? heatPerSec / shotsPerSec : 0;
  st.ammoPerShot = b.ammoPerShot || 0;
  st.powerPerShot = b.powerPerShot || 0;
  st.speed = b.speed || 0;
  st.blast = b.blast || 0;
  return st;
}

// Shield slider: distHp +1 = shield further out but thinner.
export function shieldShape(s = {}) {
  const v = clamp(s.distHp || 0, -1, 1);
  return { dist: TUNING.shieldBaseDist * (1 + 0.75 * v), hpMul: 1 - 0.4 * v };
}
