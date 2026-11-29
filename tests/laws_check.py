"""Paper check for docs/laws.md (draft 3: calibre rounds).

1. Compiles the stock blueprints with the laws and compares them with today's
   hand-typed numbers (PARTS in index.html, WEAPON in src/duel.js).
2. Probes for exploits.
3. Optimises the smallest gun per calibre to see how damage per tile scales with size.
Run: python3 tests/laws_check.py
"""
import math

# ---- units ---------------------------------------------------------------
TILE_M = 4.0          # hull tile = 4 m = 4x4 design cells of 1 m
DMG_MJ = 0.1          # 1 damage point = 0.1 MJ delivered

# ---- core components: mass in tonnes per cell -----------------------------
C = {
    'barrel': 0.30, 'rail': 1.00, 'breech': 0.50, 'mag': 0.35, 'cap': 0.40,
    'ring': 0.30, 'fc': 0.25, 'rad': 0.15, 'frame': 0.25,
    'tube': 0.35, 'motor': 0.40, 'warhead': 0.50, 'seeker': 0.50,
}
CAP_MJ, CAP_RATE = 2.0, 0.5   # capacitor: stores 2 MJ, recharges 0.5 MJ/s
RAD_COOL = 0.5                # radiator fin, MJ/s
EDGE_COOL = 0.10              # MJ/s per cell of the design's outer edge

# ---- the laws --------------------------------------------------------------
PROP_MJ_PER_KG = 4.0          # chemical propellant
CHEM_EFF_MAX = 0.40           # best share of propellant energy a slug can keep (real guns: ~30-40%)
def chem_eff(L):              # longer barrel keeps more, diminishing returns
    return CHEM_EFF_MAX * L / (L + 3.0)
RAIL_EFF = 0.30               # capacitor energy -> slug energy
RAIL_MJ_PER_M = 1.5           # most energy one rail metre can push
GAS_SHARE = 1/3               # the powder gas has to be pushed down the barrel too: slug keeps m/(m + charge/3)
PEN_SPEED = 800.0             # m/s: at or above this a slug carries on through parts
PEN_NS_PER_HP = 100.0         # momentum used up per hp of part passed through
FC_HORIZON = 1.0              # s of predicted flight = range
RANGE_CAP = 400.0             # tiles, sensor limit
# calibre law: a round's size grows with calibre (bore, in cells) cubed
CHARGE_PER_B3 = 1.1           # kg of propellant a calibre-b round holds: 1.1 * b^3
SLUG_PER_B3 = 10.0            # kg of slug: up to 10 * b^3
MOUNT_FRAME_PER_B2 = 4        # frame cells the mount needs: 4 * b^2 (holds the firing load)
RING_T_PER_CELL = 4.0         # a turret needs 1 ring cell per 4 t it carries
HEAT_CAP = 1.0                # MJ per tonne = rated heat (h = 1)
MELT_AT = 2.0
MAG_M3_PER_CELL = 0.02        # magazine cell volume for rounds; refills 1 round per tick from cargo
SLUG_T_PER_M3 = 8.0           # dense metal slug
POWDER_T_PER_M3 = 1.0         # propellant in its case, air gaps included
CASE_PER_CHARGE = 0.5         # casing mass per kg of propellant (cannon rounds only)
HOLD_M3 = 20.0                # one cargo hold
WARHEAD_DMG, MOTOR_RANGE = 6.0, 240.0
# round types: (damage x, penetration budget x)
ROUND = {'slug': (1.0, 1.0), 'ap': (0.75, 2.0)}
HE_COUPLING = 0.10            # share of HE filler energy (4.2 MJ/kg) that reaches parts; filler <= 30% of the shell


def mass(parts):
    return sum(C[k] * n for k, n in parts.items())


def compile_gun(bp, rnd='slug'):
    p, w, h, b = bp['parts'], bp['w'], bp['h'], bp['bore']
    assert sum(p.values()) <= w * h, bp['name'] + ': too many cells'
    m_slug = bp['slug_kg']
    assert m_slug <= SLUG_PER_B3 * b ** 3 + 1e-9, bp['name'] + ': slug too big for calibre'
    if bp['kind'] == 'chem':
        L = p['barrel'] // b
        assert p['breech'] >= b * b, bp['name'] + ': breech must be bore x bore'
        assert bp['charge_kg'] <= CHARGE_PER_B3 * b ** 3 + 1e-9, bp['name'] + ': charge too big for calibre'
        c = bp['charge_kg']
        E = c * PROP_MJ_PER_KG * chem_eff(L) * m_slug / (m_slug + c * GAS_SHARE)
        v = math.sqrt(2 * E * 1e6 / m_slug)
        waste = bp['charge_kg'] * PROP_MJ_PER_KG - E
        reload = 1 + b                                   # loader handles one calibre size per tick
        power = round(2 + 1.2 * m_slug)                  # today's numbers; becomes ~1 (loader) once ammo is in
        ammo = m_slug + c * (1 + CASE_PER_CHARGE)
        vol = m_slug / SLUG_T_PER_M3 / 1000 + c / POWDER_T_PER_M3 / 1000
    else:
        L = p['rail']
        e_cap = p['cap'] * CAP_MJ
        E = min(e_cap * RAIL_EFF, RAIL_MJ_PER_M * L)
        v = math.sqrt(2 * E * 1e6 / m_slug)
        waste = e_cap - E
        reload = math.ceil(e_cap / (p['cap'] * CAP_RATE))
        power = round(e_cap)
        ammo = m_slug
        vol = m_slug / SLUG_T_PER_M3 / 1000
    assert p.get('frame', 0) >= MOUNT_FRAME_PER_B2 * b * b, bp['name'] + ': mount too weak'
    M = mass(p)
    turret = p.get('ring', 0) > 0
    if turret:
        assert p['ring'] >= math.ceil(M / RING_T_PER_CELL), bp['name'] + ': not enough ring for its mass'
    dmul, pmul = ROUND[rnd]
    return dict(
        dmg=E / DMG_MJ * dmul, v=v, pen=v >= PEN_SPEED, pen_hp=m_slug * v / PEN_NS_PER_HP * pmul,
        range_tiles=min(RANGE_CAP, v * FC_HORIZON / TILE_M), every=reload, power=power, mass=M,
        sig=1.45 * M + 2 if turret else None,
        acc=0.86 - M / 360 + 0.05 * p.get('fc', 0) if turret else 1.0,
        waste=waste, E=E, heat_per_s=waste / reload, heat_cap=M,
        cool=EDGE_COOL * 2 * (w + h) + RAD_COOL * p.get('rad', 0),
        ammo_kg=ammo, ammo_l=vol * 1000, mag_shots=int(p.get('mag', 0) * MAG_M3_PER_CELL / vol),
        hold_shots=int(HOLD_M3 / vol), hold_t=HOLD_M3 / vol * ammo / 1000)


def compile_missile(bp):
    p = bp['parts']
    rnd = p['warhead'] + p['motor'] + p['seeker']
    return dict(dmg=WARHEAD_DMG * p['warhead'], range_tiles=MOTOR_RANGE * p['motor'] / TILE_M,
                every=math.ceil(1 + rnd / 4), power=rnd + 1, mass=mass(p),
                acc=0.8 + 0.1 * p['seeker'], sig=14 / p['seeker'])


def overdrive(s, seconds=300):
    """Fire on every reload, never stop. Above rated heat, output falls (100% at h=1,
    50% at h=2) and the lost share turns into heat. Melts at h=2.
    Returns (s to h=1, s to meltdown, shots)."""
    heat, t, shots, t1 = 0.0, 0, 0, None
    while t < seconds:
        h = heat / s['heat_cap']
        if h >= MELT_AT:
            return t1, t, shots
        if t1 is None and h >= 1:
            t1 = t
        heat += s['waste'] + s['E'] * max(0.0, min(0.5, 0.5 * (h - 1)))
        shots += 1
        for _ in range(s['every']):
            heat = max(0.0, heat - s['cool']); t += 1
    return t1, None, shots


# ---- stock blueprints ----------------------------------------------------
STOCK = {
    'lgun': dict(name='Light gun', kind='chem', w=4, h=4, bore=1, slug_kg=5.1, charge_kg=0.928,
                 parts=dict(barrel=4, breech=1, mag=2, ring=2, frame=4)),
    'hgun': dict(name='Heavy gun', kind='chem', w=12, h=12, bore=2, slug_kg=23.2, charge_kg=8.17,
                 parts=dict(barrel=20, breech=4, mag=40, ring=10, rad=7, frame=55)),
    'spinal': dict(name='Spinal railgun', kind='rail', w=32, h=8, bore=1, slug_kg=9.73,
                   parts=dict(rail=32, cap=15, mag=8, frame=197)),
}
MISSILE = dict(name='Missile rack', w=4, h=4, parts=dict(tube=4, warhead=3, motor=4, seeker=1, frame=4))
NOW = {
    'lgun':   dict(dmg=8, every=2, power=8, range_tiles=140, mass=4, acc=0.85, sig=8, pen=False),
    'hgun':   dict(dmg=90, every=3, power=30, range_tiles=220, mass=40, acc=0.75, sig=60, pen=True),
    'spinal': dict(dmg=90, every=4, power=30, range_tiles=340, mass=90, acc=1.0, sig=None, pen=True),
    'missile': dict(dmg=18, every=3, power=9, range_tiles=240, mass=6, acc=0.9, sig=14),
}


def smallest_gun(b, L, slug_kg=None):
    """Leanest full-power turret of calibre b with an L-cell barrel: max charge, the lightest
    slug the gas limit allows, one magazine, the mount frame, enough ring, and enough
    radiators to stay under rated heat when firing nonstop."""
    charge = CHARGE_PER_B3 * b ** 3
    slug = SLUG_PER_B3 * b ** 3 if slug_kg is None else slug_kg
    parts = dict(barrel=b * L, breech=b * b, mag=1,
                 frame=MOUNT_FRAME_PER_B2 * b * b, ring=1, rad=0)
    for _ in range(200):
        for _ in range(5):
            parts['ring'] = max(1, math.ceil(mass(parts) / RING_T_PER_CELL))
        cells = sum(parts.values())
        length = L + b                                   # barrel plus breech, nose to tail
        w = max(b, math.ceil(cells / length))
        bp = dict(name=f'cal {b}', kind='chem', w=length, h=w, bore=b, slug_kg=slug, charge_kg=charge, parts=dict(parts))
        s = compile_gun(bp)
        if s['heat_per_s'] <= s['cool']:
            tiles = math.ceil(length / 4) * math.ceil(w / 4)
            return s, tiles, parts, (length, w)
        parts['rad'] += 1
    raise RuntimeError('no cooling fix')


def fmt(x):
    if x is None:
        return '-'
    if isinstance(x, bool):
        return 'yes' if x else 'no'
    return f'{x:.2f}' if isinstance(x, float) else str(x)


if __name__ == '__main__':
    keys = ['dmg', 'every', 'power', 'range_tiles', 'mass', 'acc', 'sig', 'pen']
    out = {k: compile_gun(bp) for k, bp in STOCK.items()}
    out['missile'] = compile_missile(MISSILE)
    for k, s in out.items():
        print(f'\n{k}')
        for f in keys:
            if f not in NOW[k]:
                continue
            a, b = s.get(f), NOW[k][f]
            delta = '' if a is None or b is None or isinstance(a, bool) or b == 0 else f'{(a - b) / b * 100:+.0f}%'
            print(f'  {f:12} compiled {fmt(a):>7}   now {fmt(b):>7}  {delta}')
        if 'heat_per_s' in s:
            print(f'  heat {s["heat_per_s"]:.2f} MJ/s vs cooling {s["cool"]:.2f}, rated {s["heat_cap"]:.0f} MJ, '
                  f'v {s["v"]:.0f} m/s, pen budget {s["pen_hp"]:.0f} hp, overdrive {overdrive(s)}')
            print(f'  round {s["ammo_kg"]:.1f} kg / {s["ammo_l"]:.2f} L, magazine {s["mag_shots"]} shots, '
                  f'20 m3 hold = {s["hold_shots"]} shots weighing {s["hold_t"]:.0f} t')

    print('\nRound types on the stock heavy gun:')
    for r in ROUND:
        s = compile_gun(STOCK['hgun'], r)
        print(f'  {r:5} {s["dmg"]:.0f} dmg, pen budget {s["pen_hp"]:.0f} hp')
    he_fill = 0.3 * STOCK['hgun']['slug_kg']
    print(f'  he    {compile_gun(STOCK["hgun"])["dmg"]:.0f} kinetic (no pen) + {he_fill * 4.2 * HE_COUPLING / DMG_MJ:.0f} blast over ~1 tile')

    print('\nExploit probes:')
    probes = [
        dict(STOCK['lgun'], name='Light gun, 2 breech cells, extra charge', charge_kg=1.75, parts=dict(barrel=4, breech=2, mag=2, ring=2, frame=4)),
        dict(STOCK['lgun'], name='Light gun, max calibre-1 charge', charge_kg=1.1),
        dict(STOCK['lgun'], name='Light gun, 0.3 kg needle slug', slug_kg=0.3, charge_kg=1.1),
        dict(STOCK['spinal'], name='Needle-slug rail', slug_kg=1.0),
        dict(STOCK['spinal'], name='Overloaded rail (30 caps)', parts=dict(rail=32, cap=30, mag=8, frame=182)),
    ]
    for bp in probes:
        try:
            r = compile_gun(bp)
            print(f'  {bp["name"]}: {r["dmg"]:.1f} dmg, v {r["v"]:.0f}, range {r["range_tiles"]:.0f}, pen {r["pen_hp"]:.0f} hp, '
                  f'heat {r["heat_per_s"]:.2f}/{r["cool"]:.2f}, overdrive {overdrive(r)}')
        except AssertionError as e:
            print(f'  {bp["name"]}: REFUSED ({e})')

    rail_r = compile_gun(STOCK['spinal']); can_r = compile_gun(STOCK['hgun'])
    print(f'\nAmmo: rail round {rail_r["ammo_kg"]:.1f} kg / {rail_r["ammo_l"]:.2f} L for 90 dmg; '
          f'heavy-gun round {can_r["ammo_kg"]:.1f} kg / {can_r["ammo_l"]:.2f} L for 90 dmg')

    print('\nSlug choice on a calibre-2, 14 m barrel (max charge): heavy = damage, light = speed and range')
    for m in (80, 40, 20, 10, 5):
        s, tiles, parts, box = smallest_gun(2, 14, m)
        print(f'  slug {m:>3} kg: {s["dmg"]:.0f} dmg, v {s["v"]:.0f} m/s, range {s["range_tiles"]:.0f} tiles, pen {fmt(s["pen"])} ({s["pen_hp"]:.0f} hp)')

    print('\nSize scaling: leanest full-power turret per calibre (best barrel length):')
    for b in (1, 2, 3):
        best = None
        for L in range(2, 40):
            s, tiles, parts, box = smallest_gun(b, L)
            if box[0] * box[1] > 512:                    # Large class cap
                continue
            dpt = s['dmg'] / s['every'] / tiles
            if best is None or dpt > best[0]:
                best = (dpt, L, s, tiles, parts, box)
        dpt, L, s, tiles, parts, box = best
        print(f'  calibre {b}: barrel {L} m, {box[0]}x{box[1]} cells = {tiles} tiles, {s["mass"]:.1f} t, '
              f'{s["dmg"]:.0f} dmg every {s["every"]} s = {dpt:.1f} dmg/s per tile, '
              f'range {s["range_tiles"]:.0f}, radiators {parts["rad"]}, heat {s["heat_per_s"]:.1f}/{s["cool"]:.1f}, sig {s["sig"]:.0f}')
