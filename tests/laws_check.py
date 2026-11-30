"""DRIFT draft 3.4 reference and regression checker. Run with plain python3.

All coordinates, energies and rates are parameters of the fictional DRIFT game.
Placed layouts are dictionaries mapping (x, y) design cells to component names.
"""
from collections import deque
import math

TILE_M = 4.0
DMG_MJ = 0.1
C = {
    'barrel': .30, 'rail': 1.00, 'breech': .50, 'mag': .35, 'cap': .40,
    'ring': .30, 'fc': .25, 'rad': .15, 'frame': .25,
    'tube': .35, 'motor': .40, 'warhead': .50, 'seeker': .50,
}
GUN_PARTS = set(C) - {'tube', 'motor', 'warhead', 'seeker'}
NEIGHBOURS = ((1, 0), (-1, 0), (0, 1), (0, -1))
CAP_MJ, CAP_RATE = 2.0, .5
RAD_COOL, EDGE_COOL = .5, .10
PROP_MJ_PER_KG, CHEM_EFF_MAX, GAS_SHARE = 4.0, .40, 1 / 3
RAIL_EFF, RAIL_MJ_PER_M, RAIL_ACCEL = .30, 1.5, 32_000.
RAIL_MIN_SLUG, SLUG_PER_B3, CHARGE_PER_B3 = .25, 10.0, 1.1
PEN_SPEED, PEN_NS_PER_HP, FC_HORIZON, RANGE_CAP = 800., 100., 1., 400.
MOUNT_FRAME_PER_B2, RING_T_PER_CELL = 4, 4.
MAG_M3_PER_CELL, SLUG_T_PER_M3, POWDER_T_PER_M3 = .02, 8., 1.
CASE_PER_CHARGE, HOLD_M3 = .5, 20.
HE_COUPLING = .10
WARHEAD_DMG, MOTOR_RANGE = 6., 240.
ACCURACY_CAP, CONTROL_POWER = .98, .25
ROUND = {'slug': (1., 1.), 'ap': (.75, 2.)}
LIMITS = (16, 144, 512)


def require(condition, message):
    if not condition:
        raise ValueError(message)


def mass(parts):
    return sum(C[k] * n for k, n in parts.items())


def chem_eff(length):
    return CHEM_EFF_MAX * length / (length + 3)


def adjacent(cell):
    x, y = cell
    return ((x + dx, y + dy) for dx, dy in NEIGHBOURS)


def bounds(cells):
    xs, ys = zip(*cells)
    return min(xs), max(xs), min(ys), max(ys)


def connected(cells):
    first = next(iter(cells))
    visited, queue = {first}, deque([first])
    while queue:
        for point in adjacent(queue.popleft()):
            if point in cells and point not in visited:
                visited.add(point)
                queue.append(point)
    return len(visited) == len(cells)


def exterior_edges(cells):
    """Count occupied faces incident to outside air, excluding sealed voids."""
    xmin, xmax, ymin, ymax = bounds(cells)
    border = xmin - 1, ymin - 1
    visited, queue = {border}, deque([border])
    count = 0
    while queue:
        for point in adjacent(queue.popleft()):
            if point in cells:
                count += 1
            elif (xmin - 1 <= point[0] <= xmax + 1
                  and ymin - 1 <= point[1] <= ymax + 1 and point not in visited):
                visited.add(point)
                queue.append(point)
    return count


def saturated_accuracy(base, cells, gain):
    return ACCURACY_CAP - (ACCURACY_CAP - base) / (1 + gain * cells)


def turret_inertia(cells):
    rings = [point for point, part in cells.items() if part == 'ring']
    cx = sum(x for x, _ in rings) / len(rings)
    cy = sum(y for _, y in rings) / len(rings)
    return sum(C[part] * ((x - cx) ** 2 + (y - cy) ** 2 + 1 / 6)
               for (x, y), part in cells.items())


def round_size(kind, slug, charge):
    if kind == 'rail':
        return slug, slug / SLUG_T_PER_M3 / 1000
    # Packed powder and its case together take one litre per kg of powder.
    return (slug + charge * (1 + CASE_PER_CHARGE),
            slug / SLUG_T_PER_M3 / 1000 + charge / POWDER_T_PER_M3 / 1000)


def rail_tick(phase, stored, bank, bank_rate, ship_power, control_power, cargo_ready):
    """Advance one game tick. The return value is (phase, energy, fired)."""
    if phase == 'load':
        return ('charge' if cargo_ready else 'load'), 0., False
    stored += min(bank - stored, bank_rate, max(0., ship_power - control_power))
    if stored >= bank - 1e-9 and ship_power >= control_power:
        return 'load', 0., True
    return 'charge', stored, False


def pack_layout(kind, bore, length, parts, width, height, barrels=1):
    """Deterministic paper-check blueprint. Pilot-facing compiler uses placed cells."""
    right = width - length
    span = barrels * bore + barrels - 1
    top = (height - span) // 2
    if top < 0 or right < (bore if kind == 'chem' else 0):
        raise ValueError('barrel, rail or breech does not fit')
    run = 'barrel' if kind == 'chem' else 'rail'
    cells = {}
    for i in range(barrels):
        y0 = top + i * (bore + 1)
        cells.update({(x, y): run for x in range(right, width) for y in range(y0, y0 + bore)})
        if kind == 'chem':
            cells.update({(x, y): 'breech' for x in range(right - bore, right)
                          for y in range(y0, y0 + bore)})
    free = {(x, y) for x in range(width) for y in range(height)} - cells.keys()
    # No component can block any muzzle (runs end at width). Final compiler
    # checks that the shared equipment joins the individual runs.
    frontier = {point for cell in cells for point in adjacent(cell) if point in free}
    centre_y = top + (span - 1) / 2
    for part in ('ring', 'mag', 'cap', 'fc', 'rad', 'frame'):
        for _ in range(parts.get(part, 0)):
            require(frontier, 'components do not fit the design envelope')
            point = min(frontier, key=lambda p: (abs(p[0] - right) + abs(p[1] - centre_y), p[1], p[0]))
            cells[point] = part
            free.remove(point)
            frontier.remove(point)
            frontier.update(n for n in adjacent(point) if n in free)
    return cells


def compile_layout(cells, kind, slug, charge=0., rnd='slug', ship_power=None):
    require(bool(cells) and set(cells.values()) <= GUN_PARTS, 'invalid components')
    require(kind in ('chem', 'rail') and rnd in ROUND, 'invalid weapon or round type')
    require(math.isfinite(slug) and slug > 0, 'slug must be finite and positive')
    require(math.isfinite(charge) and charge >= 0, 'charge must be finite and nonnegative')
    require(ship_power is None or (math.isfinite(ship_power) and ship_power >= 0),
            'ship power must be finite and nonnegative')
    x0, x1, y0, y1 = bounds(cells)
    w, h = x1 - x0 + 1, y1 - y0 + 1
    # Validate the area before flood-filling the outside.
    require(w * h <= LIMITS[-1], 'design exceeds Large area cap')
    require(connected(cells), 'components must be connected')
    parts = {k: 0 for k in sorted(GUN_PARTS)}
    for part in cells.values():
        parts[part] += 1
    run = 'barrel' if kind == 'chem' else 'rail'
    remaining = {p for p, part in cells.items() if part == run}
    require(bool(remaining), 'missing barrel or rails')
    runs = []
    while remaining:
        first = min(remaining)
        remaining.remove(first)
        band, queue = {first}, deque([first])
        while queue:
            for point in adjacent(queue.popleft()):
                if point in remaining:
                    remaining.remove(point)
                    band.add(point)
                    queue.append(point)
        runs.append(band)
    N = len(runs)
    require(kind != 'rail' or N == 1, 'one rail per railgun')
    b = length = None
    breeches = set()
    for band in runs:
        bx0, bx1, by0, by1 = bounds(band)
        rl, rb = bx1 - bx0 + 1, by1 - by0 + 1
        require(1 <= rb <= 3 and len(band) == rl * rb, 'barrel or rails must form one straight band')
        if b is None:
            b, length = rb, rl
        require((rb, rl) == (b, length), 'all barrels must match')
        require(not any(x > bx1 and by0 <= y <= by1 for x, y in cells), 'muzzle obstructed')
        breeches.update((x, y) for x in range(bx0 - b, bx0) for y in range(by0, by1 + 1))
    require(parts['frame'] >= MOUNT_FRAME_PER_B2 * b * b * N, 'mount too weak')
    require(slug <= SLUG_PER_B3 * b ** 3 + 1e-9, 'slug too big for calibre')
    M = mass(parts)
    turret = parts['ring'] > 0
    if turret:
        require(parts['ring'] >= math.ceil(M / RING_T_PER_CELL), 'turret ring too small')
    control = CONTROL_POWER * parts['fc']
    if kind == 'chem':
        require({p for p, part in cells.items() if part == 'breech'} == breeches and not parts['rail'],
                'cannon needs one aligned breech per barrel and no rails')
        require(charge <= CHARGE_PER_B3 * b ** 3 + 1e-9, 'charge too high for calibre')
        E = charge * PROP_MJ_PER_KG * chem_eff(length) * slug / (slug + charge * GAS_SHARE)
        waste = charge * PROP_MJ_PER_KG - E
        reload = 1 + b
        power = math.floor(2 + 1.2 * slug + .5)
        bank = bank_rate = 0.
    else:
        require(parts['cap'] and not (parts['barrel'] or parts['breech'] or charge),
                'rail needs capacitors and uses a slug-only round')
        require(slug >= RAIL_MIN_SLUG * b ** 3, 'rail slug below calibre minimum')
        bank, bank_rate = parts['cap'] * CAP_MJ, parts['cap'] * CAP_RATE
        speed_limited_energy = slug * RAIL_ACCEL * length / 1e6
        E = min(bank * RAIL_EFF, RAIL_MJ_PER_M * length, speed_limited_energy)
        waste = bank - E
        supply = bank_rate + control if ship_power is None else ship_power
        recharge = min(bank_rate, max(0., supply - control))
        reload = 1 + math.ceil(bank / recharge - 1e-9) if recharge else math.inf
        power = bank
    ammo, volume = round_size(kind, slug, charge)
    require(volume > 0., 'round volume underflow')
    capacity = parts['mag'] * MAG_M3_PER_CELL
    magazine_rounds = math.floor((capacity + 1e-12) / volume)
    require(magazine_rounds >= 1, 'magazine cannot hold one round')
    require(magazine_rounds >= N, 'magazine cannot hold a round for every barrel')
    power *= N
    waste *= N

    v = math.sqrt(2 * E * 1e6 / slug)
    dmul, pmul = ROUND[rnd]
    inertia = turret_inertia(cells) if turret else None
    edges = exterior_edges(cells)
    heat_cap = max(M, waste / 1.8)
    return dict(
        dmg=E / DMG_MJ * dmul, volley=N * E / DMG_MJ * dmul, barrels=N, v=v, pen=v >= PEN_SPEED,
        impulse_round=slug*v, impulse_volley=N*slug*v, dv_100t=N*slug*v/100_000,
        pen_hp=slug * v / PEN_NS_PER_HP * pmul,
        range_tiles=min(RANGE_CAP, v * FC_HORIZON / TILE_M), every=reload, power=power,
        bank=bank, bank_rate=bank_rate, control_power=control, mass=M,
        sig=2 + 2 * math.sqrt(inertia / parts['ring']) if turret else None, inertia=inertia,
        acc=saturated_accuracy(max(.30, .86 - M / 360), parts['fc'], .5) if turret else 1.,
        waste=waste, E=E, heat_per_s=waste / reload, heat_cap=heat_cap,
        cool=EDGE_COOL * edges + RAD_COOL * parts['rad'], edges=edges,
        ammo_kg=ammo, ammo_l=volume * 1000, mag_rounds=magazine_rounds, mag_shots=magazine_rounds // N,
        hold_shots=math.floor(HOLD_M3 / volume), hold_t=HOLD_M3 / volume * ammo / 1000,
        w=w, h=h, bore=b, length=length, parts=parts,
        tile_area=math.ceil(w / 4) * math.ceil(h / 4))


def compile_gun(bp, rnd='slug', ship_power=None, barrels=1):
    """Compile a placed blueprint or pack a conventional count-based fixture."""
    kind, parts, b = bp['kind'], bp['parts'], bp['bore']
    require(type(barrels) is int and barrels >= 1, 'invalid barrel count')
    require(kind != 'rail' or barrels == 1, 'one rail per railgun')
    cells = bp.get('cells')
    if cells is None:
        require(type(b) is int and 1 <= b <= 3, 'invalid blueprint calibre')
        w, h = bp['w'], bp['h']
        require(type(w) is int and type(h) is int and w >= 1 and h >= 1 and w * h <= LIMITS[-1],
                'invalid design envelope')
        require(set(parts) <= GUN_PARTS and all(type(n) is int and n >= 0 for n in parts.values()),
                'invalid component counts')
        run = 'barrel' if kind == 'chem' else 'rail'
        length, remainder = divmod(parts.get(run, 0), b * barrels)
        require(length and not remainder, 'component counts do not form a straight run')
        require(parts.get('breech', 0) == (b * b * barrels if kind == 'chem' else 0)
                and not parts.get('barrel' if kind == 'rail' else 'rail', 0), 'wrong breech or run')
        require(sum(parts.values()) <= w * h, 'too many cells')
        cells = pack_layout(kind, b, length, parts, w, h, barrels)
    result = compile_layout(cells, kind, bp['slug_kg'], bp.get('charge_kg', 0.), rnd, ship_power)
    require(result['barrels'] == barrels, 'barrel count does not match layout')
    return result


def compile_missile(bp):
    p = bp['parts']
    require(all(type(n) is int and n >= 0 for n in p.values()), 'invalid component counts')
    require(0 < sum(p.values()) <= bp['w'] * bp['h'] <= LIMITS[-1], 'missile component area invalid')
    seekers = p['seeker']
    require(seekers >= 1, 'guidance needs a seeker')
    rnd = p['warhead'] + p['motor'] + seekers
    return dict(dmg=WARHEAD_DMG * p['warhead'], range_tiles=MOTOR_RANGE * p['motor'] / TILE_M,
                every=math.ceil(1 + rnd / 4), power=rnd + 1, mass=mass(p),
                guidance_power=CONTROL_POWER * seekers,
                acc=saturated_accuracy(.8, seekers, 1.25), sig=14 / seekers)


def shot_heat(s, heat):
    h = heat / s['heat_cap']
    output = 1 - .5 * min(1., max(0., h - 1))
    new_heat = heat + s['waste'] + s['E'] * s.get('barrels', 1) * (1 - output)
    return new_heat, output, new_heat >= 2 * s['heat_cap']


def overdrive(s, seconds=300):
    """Return (first rated-heat crossing, instant meltdown, shots fired)."""
    if not math.isfinite(s['every']):
        return None, None, 0
    heat = 0.
    first_rated = None
    shots = 0
    first_shot = s['every'] if s['bank'] else 0
    for t in range(first_shot, seconds, s['every']):
        heat, _, melted = shot_heat(s, heat)
        shots += 1
        if first_rated is None and heat >= s['heat_cap']:
            first_rated = t
        if melted:
            return first_rated, t, shots
        heat = max(0., heat - s['cool'] * s['every'])
    return first_rated, None, shots


STOCK = {
    'lgun': dict(name='Light gun', kind='chem', w=4, h=4, bore=1, slug_kg=5.1, charge_kg=1.1 * .973,
                 parts=dict(barrel=3, breech=1, mag=2, ring=1, rad=1, frame=5)),
    'hgun': dict(name='Heavy gun', kind='chem', w=12, h=12, bore=2, slug_kg=23.2, charge_kg=8.17,
                 parts=dict(barrel=20, breech=4, mag=40, ring=10, rad=7, frame=55)),
    'spinal': dict(name='Spinal railgun', kind='rail', w=32, h=8, bore=1, slug_kg=9.73,
                   parts=dict(rail=32, cap=15, mag=8, frame=197)),
}
MISSILE = dict(name='Missile rack', w=4, h=4, parts=dict(tube=4, warhead=3, motor=4, seeker=1, frame=4))


def smallest_gun(b, length, slug_kg=None):
    """Try a packed, sustained-fire turret for this length and round."""
    charge = CHARGE_PER_B3 * b ** 3
    slug = SLUG_PER_B3 * b ** 3 if slug_kg is None else slug_kg
    _, volume = round_size('chem', slug, charge)
    minimum_mag = math.ceil(volume / MAG_M3_PER_CELL - 1e-12)
    parts = dict(barrel=b * length, breech=b * b, mag=minimum_mag,
                 frame=MOUNT_FRAME_PER_B2 * b * b, ring=1, rad=0)
    w = length + b
    for rad in range(LIMITS[-1]):
        parts['rad'] = rad
        while parts['ring'] < math.ceil(mass(parts) / RING_T_PER_CELL):
            parts['ring'] += 1
        h = max(b, math.ceil(sum(parts.values()) / w))
        if w * h > LIMITS[-1]:
            break
        bp = dict(kind='chem', w=w, h=h, bore=b, slug_kg=slug, charge_kg=charge, parts=parts)
        s = compile_gun(bp)
        if s['heat_per_s'] <= s['cool'] and s['waste'] < 2 * s['heat_cap']:
            return s, s['tile_area'], dict(parts), (s['w'], s['h'])
    raise ValueError('no sustained-fire candidate fits the Large class')


def best_by_calibre():
    winners = {}
    for b in (1, 2, 3):
        candidates = []
        for length in range(2, 40):
            try:
                candidates.append(smallest_gun(b, length))
            except ValueError as exc:
                if 'no sustained-fire' not in str(exc):
                    raise
        winners[b] = max(candidates, key=lambda row: row[0]['dmg'] / row[0]['every'] / row[1])
    return winners


def expect(condition, message):
    if not condition:
        raise AssertionError(message)


def rejects(fn, message):
    try:
        fn()
    except ValueError as exc:
        expect(message in str(exc), f'wrong rejection: {exc}')
        return
    raise AssertionError(f'expected rejection: {message}')


def medium_multi_fixtures():
    """Same Medium design envelope and length; full loads; shared 12-cell magazine."""
    cases = {}
    for name, b, N, rad in (('Gatling', 1, 6, 7), ('Cannon', 3, 1, 35)):
        parts = dict(barrel=N*b*6, breech=N*b*b, mag=12,
                     frame=4*b*b*N, ring=1, rad=rad)
        while parts['ring'] < math.ceil(mass(parts) / RING_T_PER_CELL):
            parts['ring'] += 1
        bp = dict(kind='chem', w=13, h=11, bore=b, slug_kg=10*b**3,
                  charge_kg=1.1*b**3, parts=parts)
        cases[name] = bp, N
    return cases


def check_multiple_barrels():
    cases = medium_multi_fixtures()
    results = {name: compile_gun(bp, barrels=N) for name, (bp, N) in cases.items()}
    g, c = results['Gatling'], results['Cannon']
    expect(g['barrels'] == 6 and c['barrels'] == 1, 'barrel inference')
    for name, s in results.items():
        bp, N = cases[name]
        base = compile_gun(dict(kind='chem', w=13, h=11, bore=bp['bore'],
                           slug_kg=bp['slug_kg'], charge_kg=bp['charge_kg'],
                           parts=dict(barrel=bp['bore']*6, breech=bp['bore']**2,
                                      mag=12, frame=4*bp['bore']**2)))
        for field in ('dmg', 'E', 'v', 'every', 'range_tiles', 'pen_hp'):
            expect(math.isclose(s[field], base[field]), f'{name}: per-round {field}')
        for field in ('power', 'waste', 'heat_per_s'):
            expect(math.isclose(s[field], base[field]*N), f'{name}: volley {field}')
        expect(math.isclose(s['volley'], s['dmg']*N) and s['mag_shots'] == s['mag_rounds']//N,
               'volley damage or magazine')
        expect(math.isclose(s['heat_cap'], max(s['mass'], s['waste']/1.8)), 'volley heat cap')
        expect(s['w'] <= 13 and s['h'] <= 11 and s['w']*s['h'] <= 144, 'Medium envelope')
        expect(s['cool'] >= s['heat_per_s'], 'comparison must be thermally sustainable')
        expect(not shot_heat(s, 0.)[2], 'cold volley must survive')
        expect(math.isclose(shot_heat(s, 1.5*s['heat_cap'])[0],
                            1.5*s['heat_cap']+s['waste']+.25*s['E']*N), 'hot volley heat')
    # Six full-load cal-1 rounds fit in one 20 L cell, so test shortage
    # with a higher count in a direct layout, or cal-2 with one cell.
    small = dict(kind='chem', w=12, h=12, bore=2, slug_kg=80, charge_kg=8.8,
                 parts=dict(barrel=12, breech=8, mag=1, frame=32))
    rejects(lambda: compile_gun(small, barrels=2), 'magazine cannot hold a round for every barrel')
    bp, N = cases['Gatling']
    rejects(lambda: compile_gun(dict(bp, parts=dict(bp['parts'], frame=23)), barrels=N), 'mount too weak')
    rejects(lambda: compile_gun(STOCK['spinal'], barrels=2), 'one rail per railgun')
    # Direct layout checks: separated runs, matching lengths and own breeches.
    cells = pack_layout('chem', 1, 6, bp['parts'], 13, 11, N)
    expect(compile_layout(cells, 'chem', 10, 1.1)['barrels'] == N, 'placed run inference')
    bad = dict(cells); del bad[(12, 0)]
    rejects(lambda: compile_layout(bad, 'chem', 10, 1.1), 'all barrels must match')
    bad = dict(cells); bad[(12, 0)] = 'frame'
    rejects(lambda: compile_layout(bad, 'chem', 10, 1.1), 'muzzle obstructed')
    bad = dict(cells); bad[(6, 0)] = 'frame'
    rejects(lambda: compile_layout(bad, 'chem', 10, 1.1), 'aligned breech')
    print('OK  multiple barrels, shared magazine, frame, breeches, heat and per-round laws')
    print('Medium multi-barrel comparison (draft 3.3):')
    for name, s in results.items():
        dps = s['volley']/s['every']
        print(f"  {name}: {s['barrels']}x cal {s['bore']}, {s['length']} m, {s['w']}x{s['h']}, "
              f"{s['mass']:.2f} t, {s['tile_area']} tiles, {s['dmg']:.3f} dmg/round, "
              f"{s['volley']:.3f} volley / {s['every']} s, {s['power']} power/volley, "
              f"{s['heat_per_s']:.3f}/{s['cool']:.3f} MJ/s heat/cool, "
              f"{s['mag_rounds']} rounds / {s['mag_shots']} volleys, "
              f"DPS {dps:.3f}, {dps/s['mass']:.3f}/t, {dps/s['tile_area']:.3f}/tile")
    for name, s in results.items():
        print(f"  {name} recoil: {s['impulse_round']:.3f} N s/round, "
              f"{s['impulse_volley']:.3f} N s/volley, {s['dv_100t']:.6f} m/s per volley on 100 t")
    return results


# Draft 3.4 propulsion/power proposal. Units and compatibility field names
# deliberately match PARTS in index.html. These are game calibration values.
COMPONENT_MASS = {
    'drive_core': .75, 'drive_nozzle': .50, 'drive_frame': .50,
    'rcs_core': .25, 'rcs_port': .125, 'rcs_frame': .125,
    'gen_core': .25, 'gen_service': .25, 'gen_frame': .1875,
    'nuke_core': 1., 'nuke_shell': .75, 'nuke_exchanger': .375,
    'solar_cell': .125, 'battery_cell': .375, 'battery_bus': .125,
    'tank_cell': .25, 'tank_shell': .25,
    'rad': .15, 'frame': .25,
}
COMPONENT_TYPES = {
    'drive': ('drive_core', 'drive_nozzle', 'drive_frame'),
    'rcs': ('rcs_core', 'rcs_port', 'rcs_frame'),
    'gen': ('gen_core', 'gen_service', 'gen_frame'),
    'nuke': ('nuke_core', 'nuke_shell', 'nuke_exchanger'),
    'solar': ('solar_cell',),
    'batt': ('battery_cell', 'battery_bus'),
    'tank': ('tank_cell', 'tank_shell'),
}
COMPONENT_CLASSES = {'S': 16, 'M': 144, 'L': 512}
DIRS = {'left': (-1, 0), 'right': (1, 0), 'up': (0, -1), 'down': (0, 1)}


def open_faces(cells, cell_type):
    """Count ports with an unobstructed straight exhaust ray out of the module.

    Unlike heat exchange, a bent channel is not a valid exhaust. Ship-level
    blockage is checked separately when placed, not here.
    """
    xmin, xmax, ymin, ymax = bounds(cells)
    result = dict.fromkeys(DIRS, 0)
    for (x, y), t in cells.items():
        if t != cell_type:
            continue
        for direction, (dx, dy) in DIRS.items():
            u, v = x+dx, y+dy
            while xmin <= u <= xmax and ymin <= v <= ymax and (u, v) not in cells:
                u, v = u+dx, v+dy
            if not (xmin <= u <= xmax and ymin <= v <= ymax):
                result[direction] += 1
    return result


def ship_footprint(w, h):
    """Match the live custom-part rule: each dimension >1 is even."""
    a, b = math.ceil(w/4), math.ceil(h/4)
    return (a + int(a > 1 and a % 2 == 1), b + int(b > 1 and b % 2 == 1))


def compile_component(kind, cells, cls=None, open_sides=None, sunlight=1.):
    """Compile an isolated placed 1 m layout; optional ship exposure and light.

    All fields describe the nominal design except available_* and sustained_*.
    No hidden input for thrust, mass, capacity, or power. Never mutate cells.
    open_sides are exhaust directions (opposite the force), relative to the
    design. None means preview with all sides clear. Solar needs >=1 open side.
    """
    require(kind in COMPONENT_TYPES, 'unknown component kind')
    require(bool(cells), 'empty component')
    require(all(isinstance(p, tuple) and len(p) == 2 and all(type(z) is int for z in p)
                for p in cells), 'invalid cell coordinate')
    require(set(cells.values()) <= set(COMPONENT_TYPES[kind]) | {'rad', 'frame'}, 'invalid component cell')
    xmin, xmax, ymin, ymax = bounds(cells)
    w, h = xmax-xmin+1, ymax-ymin+1
    area = w*h
    require(cls is None or cls in COMPONENT_CLASSES, 'unknown component class')
    require(area <= COMPONENT_CLASSES[cls or 'L'], 'component exceeds class area cap')
    require(connected(cells), 'component must be connected')
    sides = set(DIRS) if open_sides is None else set(open_sides)
    require(sides <= set(DIRS), 'invalid open side')
    require(math.isfinite(sunlight) and 0 <= sunlight <= 1, 'sunlight must be 0..1')
    n = {t: list(cells.values()).count(t) for t in COMPONENT_MASS}
    require(all(n[t] > 0 for t in COMPONENT_TYPES[kind]), 'missing functional cell type')
    mass_t = sum(n[t]*m for t, m in COMPONENT_MASS.items())
    edges = exterior_edges(cells)
    cool = EDGE_COOL*edges + RAD_COOL*n['rad'] + .6*n['nuke_exchanger']
    thrust = rcs = burn = gen = fuel = store = fuelcap = heat = 0.
    directional = dict.fromkeys(DIRS, 0.)
    if kind == 'drive':
        faces = open_faces(cells, 'drive_nozzle')
        thrust = min(7.5*n['drive_core'], 15*faces['left'], 15*n['drive_frame'])
        require(thrust > 0, 'drive needs clear rear exhaust')
        directional['left'] = thrust
        burn = thrust/60
        heat = .25*burn
    elif kind == 'rcs':
        faces = open_faces(cells, 'rcs_port')
        directional = {d: min(2.75*n['rcs_core'], 22*faces[d], 5.5*n['rcs_frame']) for d in DIRS}
        rcs = max(directional.values())
        require(rcs > 0, 'thruster needs clear exhaust')
        burn = .5*rcs/22
        heat = .25*burn
    elif kind == 'gen':
        gen = 6*min(n['gen_core']/32, n['gen_service']/16, n['gen_frame']/16)
        fuel = .1*(gen/6)
        heat = .5*gen
    elif kind == 'nuke':
        gen = 25*min(n['nuke_core']/32, n['nuke_shell']/16, n['nuke_exchanger']/16)
        fuel = .02*(gen/25)
        heat = .5*gen
    elif kind == 'solar':
        gen = n['solar_cell']/16
        heat = .25*gen
    elif kind == 'batt':
        store = 40*min(n['battery_cell']/12, n['battery_bus']/4)
    elif kind == 'tank':
        fuelcap = 100*min(n['tank_cell']/12, n['tank_shell']/4)
    # No invented propellant draw for the electrical drives. Fuel remains
    # the existing abstract resource; store is MJ, not power per tick.
    fraction = min(1., cool/heat) if heat else 1.
    available = {d: (v if d in sides else 0.) for d, v in directional.items()}
    available_gen = gen * (sunlight if sides else 0.) if kind == 'solar' else gen
    # Solar heat scales with illumination. Other output/consumption scale
    # together at steady load; no burst thermal dynamics are assumed.
    actual_heat = heat*(available_gen/gen) if kind == 'solar' else heat
    if kind == 'solar':
        fraction = min(1., cool/actual_heat) if actual_heat else 1.
    fw, fh = ship_footprint(w, h)
    return dict(kind=kind, cls=next(k for k, limit in COMPONENT_CLASSES.items() if area <= limit),
                w=w, h=h, area=area, footprint=(fw, fh), tiles=fw*fh, mass=mass_t,
                counts={t: count for t, count in n.items() if count}, thrust=thrust, rcs=rcs,
                burn=burn, gen=gen, fuel=fuel, store=store, fuelcap=fuelcap,
                explodes=(kind == 'nuke'), outer_edge_only=(kind == 'solar'),
                edges=edges, cool=cool, heat_per_s=heat, sustained_fraction=fraction,
                exhaust=directional, available_exhaust=available,
                sustained_exhaust={d: v*fraction for d,v in available.items()},
                available_gen=available_gen, sustained_gen=available_gen*fraction,
                sustained_fuel=fuel*fraction,
                placement_ok=(bool(sides) if kind == 'solar' else
                              any(available.values()) if kind in ('drive','rcs') else True))


# Each character is a 1 m cell; literal stock fixtures are layouts, not stats.
# Eight rows of eight cells for generator/reactor; four of four for the rest.
STOCK_COMPONENT_ROWS = {
    'drive': ('NCCF',)*4,
    'rcs': ('FPCF', 'CCCP', 'PCCC', 'FCPF'),
    'gen': ('SSSSSSSS',)*2 + ('CCCCCCCC',)*4 + ('FFFFFFFF',)*2,
    'nuke': ('SSSSSSSS',)*2 + ('CCCCCCCC',)*4 + ('XXXXXXXX',)*2,
    'solar': ('PPPP',)*4,
    'batt': ('BBBB',)*3 + ('UUUU',),
    'tank': ('TTTT',)*3 + ('SSSS',),
}
STOCK_COMPONENT_KEY = {
    'drive': {'N':'drive_nozzle','C':'drive_core','F':'drive_frame'},
    'rcs': {'P':'rcs_port','C':'rcs_core','F':'rcs_frame'},
    'gen': {'S':'gen_service','C':'gen_core','F':'gen_frame'},
    'nuke': {'S':'nuke_shell','C':'nuke_core','X':'nuke_exchanger'},
    'solar': {'P':'solar_cell'}, 'batt': {'B':'battery_cell','U':'battery_bus'},
    'tank': {'T':'tank_cell','S':'tank_shell'},
}


def stock_component(kind):
    return {(x,y): STOCK_COMPONENT_KEY[kind][c] for y,row in enumerate(STOCK_COMPONENT_ROWS[kind])
            for x,c in enumerate(row)}


def check_components():
    expected = {
        'drive': dict(footprint=(1,1), mass=10, thrust=60, burn=1),
        'rcs': dict(footprint=(1,1), mass=3, rcs=22, burn=.5),
        'gen': dict(footprint=(2,2), mass=15, gen=6, fuel=.1),
        'nuke': dict(footprint=(2,2), mass=50, gen=25, fuel=.02, explodes=True),
        'solar': dict(footprint=(1,1), mass=2, gen=1, outer_edge_only=True),
        'batt': dict(footprint=(1,1), mass=5, store=40),
        'tank': dict(footprint=(1,1), mass=4, fuelcap=100),
    }
    for kind, fields in expected.items():
        s = compile_component(kind, stock_component(kind))
        for k,v in fields.items():
            expect(s[k] == v, f'{kind}: stock {k} expected {v}, got {s[k]}')
        expect(s['sustained_fraction'] == 1, f'{kind}: stock must sustain rated output')
        print(f"  {kind:5} {s['footprint'][0]}x{s['footprint'][1]}  {s['mass']:g} t; "
              f"thrust {s['thrust']:g}, rcs {s['rcs']:g}, burn {s['burn']:g}, "
              f"gen {s['gen']:g}, fuel/tick {s['fuel']:g}, store {s['store']:g}, "
              f"fuelcap {s['fuelcap']:g}, heat/cool {s['heat_per_s']:g}/{s['cool']:g}")
    d = stock_component('drive')
    expect(compile_component('drive', d)['exhaust']['left'] == 60, 'main drive direction')
    expect(not compile_component('drive', d, open_sides={'right'})['placement_ok'], 'blocked drive')
    r = stock_component('rcs')
    expect(set(compile_component('rcs', r)['exhaust'].values()) == {22}, 'omni thruster stock')
    expect(compile_component('rcs', r, open_sides={'up'})['available_exhaust'] ==
           {'left':0.,'right':0.,'up':22.,'down':0.}, 'blocked thruster side')
    solar = stock_component('solar')
    expect(compile_component('solar', solar, sunlight=.25)['available_gen'] == .25, 'solar illumination')
    expect(not compile_component('solar', solar, open_sides=[])['placement_ok'], 'interior solar')
    rejects(lambda: compile_component('solar', solar, cls='S', sunlight=1.1), 'sunlight')
    rejects(lambda: compile_component('solar', {(0,0):'nuke_core'}), 'invalid component cell')
    rejects(lambda: compile_component('gen', stock_component('gen'), cls='S'), 'class area')
    rejects(lambda: compile_component('drive', {(0,0):'drive_core'}), 'missing functional')
    rejects(lambda: compile_component('solar', {(0,0):'solar_cell',(2,0):'solar_cell'}), 'connected')
    rejects(lambda: compile_component('solar', {(x,0):'solar_cell' for x in range(513)}), 'class area')
    rejects(lambda: compile_component('drive', {(0,0):'drive_frame',(1,0):'drive_nozzle',(2,0):'drive_core'}), 'rear exhaust')
    # Double generators along x, more mass and power but less perimeter per cell.
    g = stock_component('gen')
    gg = dict(g); gg.update({(x+8,y):t for (x,y),t in g.items()})
    s = compile_component('gen', gg, cls='M')
    expect(s['mass'] == 30 and s['gen'] == 12 and s['fuel'] == .2, 'scaling')
    expect(s['sustained_fraction'] < 1 and s['sustained_gen'] < 12, 'heat tradeoff')
    gg[(0,8)] = 'rad'; gg[(1,8)] = 'rad'; gg[(2,8)] = 'rad'
    s2 = compile_component('gen', gg, cls='M')
    expect(s2['cool'] > s['cool'] and s2['mass'] > s['mass'] and s2['gen'] == s['gen'], 'radiator tradeoff')
    expect(ship_footprint(9,5)==(4,2) and ship_footprint(1,5)==(1,2), 'even ship footprints')
    print('OK  all seven stock calibrations, geometry, blocked ports, thermal scaling and limits')


def proposed_chem_power(slug, charge, barrels=1):
    """Task A candidate only. Never called by the active weapon compiler."""
    return barrels*max(math.floor(2+1.2*slug+.5), math.floor(2+3.4*charge+.5))


def check_shell_proposal():
    expect(proposed_chem_power(23.2, 8.17) == 30, 'stock heavy compatibility')
    expect(proposed_chem_power(5.1, 1.1*.973) == 8, 'stock light compatibility')
    expect(proposed_chem_power(15,8.8,2) == 64 and proposed_chem_power(25,29.7)==103, 'shell floor')
    expect(proposed_chem_power(10,0) == 14, 'old loader cost retained')
    print('OK  candidate charge floor checks (inactive pending approval)')


def run_checks():
    stock = {k: compile_gun(bp) for k, bp in STOCK.items()}
    rail = stock['spinal']
    rejects(lambda: compile_gun(dict(STOCK['spinal'], slug_kg=.001)), 'below calibre minimum')
    light_rail = compile_gun(dict(STOCK['spinal'], slug_kg=.25))
    expect(light_rail['v'] <= math.sqrt(2 * RAIL_ACCEL * 32) + 1e-9
           and light_rail['range_tiles'] < RANGE_CAP and light_rail['waste'] > rail['waste'],
           'rail velocity ceiling or waste energy')
    print(f"OK  rail .001 kg rejected; .25 kg reaches {light_rail['range_tiles']:.1f} tiles, "
          f"waste {light_rail['waste']:.2f} MJ")

    square = {(x, y) for x in range(3) for y in range(3)}
    expect(exterior_edges(square) == 12 and exterior_edges(square - {(1, 1)}) == 12
           and exterior_edges(square - {(0, 1), (1, 1)}) == 16, 'exterior edge count')
    expect(exterior_edges({(0, 0), (2, 2)}) == 8, 'empty envelope earned cooling')
    print('OK  cooling counts exposed faces and excludes sealed voids')

    ammo, vol = round_size('chem', 270, 29.7)
    expect(math.isclose(ammo, 314.55) and math.isclose(vol * 1000, 63.45), 'casing accounting')
    rejects(lambda: compile_gun(dict(STOCK['hgun'], parts=dict(STOCK['hgun']['parts'], mag=0))),
            'magazine cannot hold one round')
    big = dict(kind='chem', w=16, h=8, bore=3, slug_kg=270, charge_kg=29.7,
               parts=dict(barrel=39, breech=9, mag=3, frame=36, ring=9, rad=28))
    rejects(lambda: compile_gun(big), 'magazine cannot hold one round')
    winners = best_by_calibre()
    heavy, tiles, parts, box = winners[3]
    expect(parts['mag'] == 4 and heavy['mag_shots'] >= 1, 'calibre-3 optimum cannot load')
    print('OK  casing included; three magazine cells rejected for a 63.45 L round')

    phase, stored, fired = rail_tick('load', 0., rail['bank'], rail['bank_rate'], 0., 0., False)
    expect(phase == 'load' and not fired, 'empty rail chamber advanced')
    phase, stored, fired = rail_tick('load', 0., rail['bank'], rail['bank_rate'], 7.5, 0., True)
    expect((phase, stored, fired) == ('charge', 0., False), 'round loaded and charged in same tick')
    power = (7.5, 0., 3.75, 7.5, 7.5, 3.75)
    for i, supply in enumerate(power):
        phase, stored, fired = rail_tick(phase, stored, rail['bank'], rail['bank_rate'], supply, 0., False)
        expect(fired == (i == len(power) - 1), 'rail fired early or failed to fire')
    expect(phase == 'load' and stored == 0. and rail['mag_shots'] > 1, 'chamber did not reset')
    expect(rail['every'] == 5 and compile_gun(STOCK['spinal'], ship_power=3.75)['every'] == 9
           and math.isinf(compile_gun(STOCK['spinal'], ship_power=0)['every']), 'rail charge budget')
    print('OK  rail loads once, pauses without power, and fires before loading again')

    model = dict(heat_cap=4., waste=5., E=2., cool=1., every=2, bank=0.)
    expect(shot_heat(model, 3.) == (8., 1., True), 'immediate melt at threshold')
    expect(shot_heat(model, 6.) == (11.5, .75, True), 'hot shot output timing')
    expect(overdrive(model) == (0, 2, 2), 'cooling between shots or melt timing')
    for s in stock.values():
        expect(not shot_heat(s, 0.)[2], 'a legal cold gun melted on the first shot')
    tiny = compile_gun(dict(kind='chem', w=4, h=3, bore=1, slug_kg=.3, charge_kg=1.1,
                            parts=dict(barrel=3, breech=1, mag=1, frame=4)))
    expect(not shot_heat(tiny, 0.)[2], 'legal cold light cannon could not fire once')
    short_rail = compile_gun(dict(kind='rail', w=6, h=3, bore=1, slug_kg=.25,
                                  parts=dict(rail=1, cap=12, mag=1, frame=4)))
    expect(short_rail['heat_cap'] > short_rail['mass'] and not shot_heat(short_rail, 0.)[2],
           'minimum heat capacity')
    print('OK  cool, fire, heat, then immediate meltdown; cold-shot floor enforced')

    controlled = dict(STOCK['hgun'], parts=dict(STOCK['hgun']['parts'], fc=4, frame=51))
    controlled = compile_gun(controlled)
    more_seekers = dict(MISSILE, parts=dict(MISSILE['parts'], seeker=3, frame=2))
    expect(stock['hgun']['acc'] < controlled['acc'] < ACCURACY_CAP
           and controlled['control_power'] == 1., 'fire-control saturation or power')
    expect(compile_missile(MISSILE)['acc'] < compile_missile(more_seekers)['acc'] < ACCURACY_CAP
           and compile_missile(more_seekers)['guidance_power'] == .75, 'seeker saturation or power')
    rejects(lambda: compile_missile(dict(MISSILE, parts=more_seekers['parts'], w=3)),
            'area invalid')
    print('OK  fire control and seekers have diminishing returns, area and power costs')

    near = {(0, 0): 'ring', (-1, 0): 'frame', (1, 0): 'cap', (2, 0): 'rad'}
    far = dict(near)
    far[(1, 0)], far[(2, 0)] = far[(2, 0)], far[(1, 0)]
    expect(turret_inertia(far) > turret_inertia(near) and rail['sig'] is None, 'angular tracking')
    print('OK  moving mass away from the ring raises inertia; fixed mount has no turret tracking')
    multi = check_multiple_barrels()
    for s in [*stock.values(), *multi.values()]:
        expect(math.isclose(s['impulse_volley'], s['impulse_round']*s['barrels']), 'recoil per volley')
        expect(math.isclose(s['dv_100t'], s['impulse_volley']/100_000), 'recoil units')
    expect(math.isclose(stock['hgun']['impulse_round'], STOCK['hgun']['slug_kg']*stock['hgun']['v']), 'slug momentum')
    print('OK  round and volley momentum; tonnes converted to kg')
    check_shell_proposal()
    print('\nPropulsion/power stock calibration (draft 3.4 proposal):')
    check_components()

    print('\nStock checks (draft 3.4; single-barrel ballistic laws unchanged):')
    for name, s in [*stock.items(), ('missile', compile_missile(MISSILE))]:
        print(f"  {name}: {s['dmg']:.1f} dmg / {s['every']} s, range {s['range_tiles']:.0f} tiles, "
              f"{s['mass']:.2f} t, acc {s['acc']:.3f}, sig {s['sig']}")
        if 'heat_per_s' in s:
            print(f"    {s['heat_per_s']:.2f}/{s['cool']:.2f} MJ/s, {s['ammo_kg']:.2f} kg / "
                  f"{s['ammo_l']:.2f} L, buffer {s['mag_shots']}, push {overdrive(s)}")
            print(f"    recoil {s['impulse_round']:.3f} N s/round, {s['impulse_volley']:.3f} N s/volley, "
                  f"{s['dv_100t']:.6f} m/s per volley on 100 t")
    print('\nBest sustained-fire packed turret by calibre:')
    for b, (s, tiles, parts, box) in winners.items():
        print(f"  {b}: {s['length']} m, {box[0]}x{box[1]} ({tiles} tiles), {s['mass']:.2f} t, "
              f"{s['dmg']:.1f} / {s['every']} s, {s['dmg']/s['every']/tiles:.2f} dmg/s/tile, "
              f"{s['range_tiles']:.0f} tiles, mag {parts['mag']} cells, {parts['rad']} rads, "
              f"heat {s['heat_per_s']:.2f}/{s['cool']:.2f}, sig {s['sig']:.2f}")
    he_fill = .3 * STOCK['hgun']['slug_kg']
    print(f"\nUnchanged paper HE example: {stock['hgun']['dmg']:.0f} kinetic + "
          f"{he_fill * 4.2 * HE_COUPLING / DMG_MJ:.0f} blast over ~1 tile")


if __name__ == '__main__':
    try:
        run_checks()
    except (AssertionError, ValueError) as exc:
        print(f'FAIL: {exc}')
        raise SystemExit(1)
    print('PASS')
