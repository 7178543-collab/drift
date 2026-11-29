"""Paper check for docs/laws.md.

Compiles the stock blueprints with the proposed laws and compares the result
with today's hand-typed numbers (PARTS in index.html, WEAPON in src/duel.js).
Run: python3 tests/laws_check.py
"""
import math

# ---- units ---------------------------------------------------------------
CELL_M = 1.0          # design-grid cell = 1 m (a hull tile is 4 m = 4x4 cells)
TILE_M = 4.0
DMG_MJ = 0.1          # 1 damage point = 0.1 MJ delivered
POWER_MJ = 1.0        # 1 power unit = 1 MJ

# ---- core components: mass in tonnes per cell -----------------------------
C = {
    'barrel':  dict(m=0.30),
    'rail':    dict(m=1.00),
    'breech':  dict(m=0.50),
    'mag':     dict(m=0.35),               # magazine cell, ammo included
    'cap':     dict(m=0.40, mj=2.0, rate=0.5),   # stores 2 MJ, charges 0.5 MJ/s
    'ring':    dict(m=0.30),               # traverse drive; none = fixed mount
    'fc':      dict(m=0.25),               # fire control
    'rad':     dict(m=0.15, cool=0.5),     # radiator fin, MJ/s
    'frame':   dict(m=0.25),               # mount structure / filler
    'tube':    dict(m=0.35),
    'motor':   dict(m=0.40),
    'warhead': dict(m=0.50),
    'seeker':  dict(m=0.50),
}

PROP_MJ_PER_KG = 4.0      # chemical propellant energy
RAIL_EFF = 0.30           # capacitor energy -> slug energy
PEN_SPEED = 800.0         # m/s: at or above this a slug carries on through parts
FC_HORIZON = 1.0          # s of predicted flight = effective range
EDGE_COOL = 0.10          # MJ/s shed per cell of the design's outer edge
HEAT_CAP = 1.0            # MJ of heat per tonne = the weapon's rated heat (h = 1)
MELT_AT = 2.0             # h at which the weapon melts down
MAG_KG_PER_CELL = 100.0   # rounds a magazine cell holds
CARGO_T_PER_M3 = 2.0      # packed ammo in a cargo hold
MAG_REFILL_KG_S = 20.0    # magazine refill from cargo, per weapon
CHEM_VMAX = 1000.0      # m/s: propellant gas can't push a slug faster
CHARGE_PER_BREECH = 0.40  # kg of charge each breech cell can hold
RANGE_CAP = 400.0       # tiles: fire-control / sensor limit on any weapon
PEN_NS_PER_HP = 100.0   # N*s of slug momentum used up per hp of part it passes through
WARHEAD_DMG = 6.0         # damage per warhead cell
MOTOR_RANGE = 240.0       # m of powered flight per motor cell


def chem_eff(L):
    """Share of propellant energy the slug keeps; longer barrel keeps more."""
    return L / (L + 3.0)


def mass(parts):
    return sum(C[k]['m'] * n for k, n in parts.items())


def edge(w, h):
    return 2 * (w + h)


def compile_gun(bp):
    p, w, h = bp['parts'], bp['w'], bp['h']
    assert sum(p.values()) <= w * h, bp['name'] + ': too many cells'
    m_slug = bp['slug_kg']
    if bp['kind'] == 'chem':
        L = p['barrel'] // bp['bore']
        assert bp['charge_kg'] <= CHARGE_PER_BREECH * p['breech'], bp['name'] + ': charge too big for breech'
        E = bp['charge_kg'] * PROP_MJ_PER_KG * chem_eff(L)
        waste = bp['charge_kg'] * PROP_MJ_PER_KG - E
        reload = math.ceil(1 + m_slug / 12.0)
        power = round(2 + 1.2 * m_slug)          # loader + cycling; stand-in until ammo exists
    else:  # rail
        L = p['rail']
        e_cap = p['cap'] * C['cap']['mj']
        E = min(e_cap * RAIL_EFF, 1.5 * L)       # each rail metre can push at most 1.5 MJ
        waste = e_cap - E
        reload = math.ceil(e_cap / (p['cap'] * C['cap']['rate']))
        power = round(e_cap / POWER_MJ)
    v = math.sqrt(2 * E * 1e6 / m_slug)
    if bp['kind'] == 'chem' and v > CHEM_VMAX:
        v = CHEM_VMAX; E = 0.5 * m_slug * v * v / 1e6
    M = mass(p)
    turret = p.get('ring', 0) > 0
    cool = EDGE_COOL * edge(w, h) + C['rad']['cool'] * p.get('rad', 0)
    return dict(
        dmg=E / DMG_MJ, v=v, pen=v >= PEN_SPEED, range_tiles=min(RANGE_CAP, v * FC_HORIZON / TILE_M),
        every=reload, power=power, mass=M,
        sig=1.45 * M + 2 if turret else None, acc=0.86 - M / 360 + 0.05 * p.get('fc', 0) if turret else 1.0,
        heat_per_s=waste / reload, cool=cool, heat_cap=HEAT_CAP * M,
        pen_hp=m_slug * v / PEN_NS_PER_HP, waste=waste, E=E,
        ammo_kg=m_slug + (bp.get('charge_kg', 0) if bp['kind'] == 'chem' else 0),
        mag_shots=int(p.get('mag', 0) * MAG_KG_PER_CELL // (m_slug + (bp.get('charge_kg', 0) if bp['kind'] == 'chem' else 0))))


def overdrive(s, seconds=300):
    """Fire on every reload and never stop. Above rated heat (h > 1) the weapon
    loses output linearly (100% at h=1, 50% at h=2) and the lost share turns into
    extra heat. Melts at h = MELT_AT. Returns (time to h=1, time to meltdown, shots fired)."""
    heat, t, shots, t1 = 0.0, 0.0, 0, None
    cap = s['heat_cap']
    while t < seconds:
        h = heat / cap
        if h >= MELT_AT:
            return t1, t, shots
        if t1 is None and h >= 1:
            t1 = t
        loss = max(0.0, min(0.5, 0.5 * (h - 1)))
        heat += s['waste'] + s['E'] * loss
        shots += 1
        for _ in range(s['every']):
            heat = max(0.0, heat - s['cool']); t += 1
    return t1, None, shots


def compile_missile(bp):
    p = bp['parts']
    rnd = p['warhead'] + p['motor'] + p['seeker']
    return dict(dmg=WARHEAD_DMG * p['warhead'], range_tiles=MOTOR_RANGE * p['motor'] / TILE_M,
                every=math.ceil(1 + rnd / 4), power=rnd + 1, mass=mass(p),
                acc=0.8 + 0.1 * p['seeker'], sig=14 / p['seeker'])


# ---- stock blueprints ----------------------------------------------------
STOCK = {
    'lgun': dict(name='Light gun', kind='chem', w=4, h=4, bore=1, slug_kg=5.1, charge_kg=0.35,
                 parts=dict(barrel=4, breech=1, mag=4, ring=2, frame=1)),
    'hgun': dict(name='Heavy gun', kind='chem', w=12, h=12, bore=2, slug_kg=23.2, charge_kg=2.925,
                 parts=dict(barrel=20, breech=8, mag=40, ring=10, frame=52)),
    'spinal': dict(name='Spinal railgun', kind='rail', w=32, h=8, bore=1, slug_kg=9.73,
                   parts=dict(rail=32, cap=15, mag=8, frame=197)),
}
MISSILE = dict(name='Missile rack', w=4, h=4, parts=dict(tube=4, warhead=3, motor=4, seeker=1, frame=4))

# today's numbers: dmg per shot, reload ticks, power per shot, range tiles, mass, acc, sig
NOW = {
    'lgun':   dict(dmg=8, every=2, power=8, range_tiles=140, mass=4, acc=0.85, sig=8, pen=False),
    'hgun':   dict(dmg=90, every=3, power=30, range_tiles=220, mass=40, acc=0.75, sig=60, pen=True),
    'spinal': dict(dmg=90, every=4, power=30, range_tiles=340, mass=90, acc=1.0, sig=None, pen=True),
    'missile': dict(dmg=18, every=3, power=9, range_tiles=240, mass=6, acc=0.9, sig=14),
}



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
        if 'pen_hp' in s:
            print(f'  momentum pen budget {s["pen_hp"]:.0f} hp of parts (damage runs out first if this is above dmg)')
        if 'heat_per_s' in s:
            print(f'  heat {s["heat_per_s"]:.2f} MJ/s vs cooling {s["cool"]:.2f} MJ/s, buffer {s["heat_cap"]:.0f} MJ, v {s["v"]:.0f} m/s')
            print(f'  ammo {s["ammo_kg"]:.2f} kg/shot, magazine {s["mag_shots"]} shots, {CARGO_T_PER_M3 * 1000 / s["ammo_kg"]:.0f} shots per m3 of cargo')
            print(f'  overdrive (fire nonstop 300 s): {overdrive(s)}')
    # Gatling stress test: 16x16 grid, lots of short barrels
    g = dict(name='Gatling', kind='chem', w=16, h=16, bore=1, slug_kg=0.5, charge_kg=0.05,
             parts=dict(barrel=100, breech=25, mag=60, ring=10, frame=61))
    s = compile_gun(g)
    barrels = 25
    # exploit probes
    hot = dict(STOCK['lgun'], name='Hot light gun (2 breech cells)', charge_kg=0.8, parts=dict(barrel=4, breech=2, mag=4, ring=2, frame=1))
    maxed = dict(STOCK['lgun'], name='Maxed stock light gun', charge_kg=0.4)
    lite = dict(STOCK['lgun'], name='Light-slug light gun', slug_kg=0.5)
    tiny = dict(STOCK['spinal'], name='Needle-slug rail', slug_kg=1.0)
    hotrail = dict(STOCK['spinal'], name='Overloaded rail (30 caps)', parts=dict(rail=32, cap=30, mag=8, frame=182))
    for bp in (maxed, hot, lite, tiny, hotrail):
        r = compile_gun(bp)
        print(f'{bp["name"]}: {r["dmg"]:.1f} dmg, v {r["v"]:.0f}, range {r["range_tiles"]:.0f} tiles, mass {r["mass"]:.2f} t, sig {r["sig"] or 0:.1f}, pen {fmt(r["pen"])} (stops after {r["pen_hp"]:.0f} hp of parts), heat {r["heat_per_s"]:.2f}/{r["cool"]:.2f}, ammo {r["ammo_kg"]:.2f} kg/shot, overdrive {overdrive(r)}')
    print(f'\nGatling probe (25 barrels x 4 m, 0.5 kg rounds): {s["dmg"]:.1f} dmg/round, v {s["v"]:.0f} m/s, '
          f'{barrels} rounds every {s["every"]} s, heat {s["heat_per_s"] * barrels:.2f} MJ/s vs cool {s["cool"]:.2f}')
