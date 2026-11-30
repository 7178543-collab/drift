# DRIFT shell balance review — draft 3.4 proposal

**Verdict:** light shells being faster is intentional; near-free high-charge shells are not a useful trade-off. The current law 9 charges for moving the slug, but ignores the charge that largely determines muzzle energy. At fixed powder and barrel, reducing slug mass lowers E and momentum but increases speed, range (until capped), and the chance of reaching the penetration threshold; it also lowers the electrical bill. A tiny slug does not retain high momentum, and the penalty in E is real, but the current power law rewards reducing mass too strongly. Do not change the projectile equations or starter recipes.

## Smallest proposed correction (Taylor approval required)

For each chemical round, retain the existing loader cost and add a powder-linked floor:

```
old = floor(2 + 1.2*m + 0.5)
floor_charge = floor(2 + 3.4*q + 0.5)
proposed = max(old, floor_charge)
volley_power = N * proposed
```

`m` is slug kg, `q` is actual propellant kg, not calibre maximum. 3.4 is a game tuning coefficient in MJ/kg, not physical propellant energy. The floor is calibrated to the existing stock heavy cannon's 8.17 kg charge (30 MJ/shot); it leaves its electrical draw unchanged. It also leaves the stock light gun's law cost of 8 unchanged. The floor prevents a high-charge light projectile from bypassing the electrical cost while retaining the incentive for low-charge, low-mass rounds. It is not extra heat: the compatibility electrical budget and chemical heat model remain separate. One new tunable coefficient, no new round field, no cadence or ammo changes. Rail and fire-control laws remain unchanged.

| Unchanged recipe | Nominal kinetic DPS | Old power/volley | Proposed | Old dmg/MJ | Proposed dmg/MJ | Range (tiles) |
|---|---:|---:|---:|---:|---:|---:|
| Buzzsaw | 32.45 | 24 | 36 | 2.704 | 1.803 | 260.0 |
| Twin 2 | 57.10 | 40 | 64 | 4.283 | 2.677 | 267.2 |
| Thumper | 71.38 | 74 | 103 | 3.858 | 2.772 | 243.9 |
| Flak 3 (kinetic only) | 16.83 | 36 | 36 | 0.935 | 0.935 | 132.4 |
| Lance (AP) | 57.22 | 32 | 103 | 7.153 | 2.222 | 390.6 |
| Stock heavy (law) | 30.00 | 30 | 30 | 3.000 | 3.000 | 220.2 |
| Stock light (law) | 4.00 | 8 | 8 | 1.000 | 1.000 | 140.1 |

Computed directly from current `src/gunyard.js` STARTER recipes, `LAWS.L`, and law 9. The brief lists Thumper at 76 power; the actual 60 kg recipe evaluates to 74. Stock duel light gun was separately tuned to 6 DPS, so its current gameplay damage is not the law's 4 DPS. Flak blast and all hit chance/armour/heat/crew effects are excluded. Power efficiency here is kinetic damage per nominal electrical MJ, not total chemical plus electrical energy.

**Trade-off:** at the same charge, a heavier slug now gets more delivered energy and momentum for the same electrical cost until its loader cost exceeds the floor; lighter slugs still have speed/range and mass/volume advantages. Lance becomes substantially more expensive: test battery fit and rate of fire before approval. Twin 2 retains higher DPS from two barrels but no longer gets a better damage/power ratio than the stock heavy law. There is no reason to also change the Gatling cycle before testing the electrical floor, recoil and future ammo constraints together.

**Integration caution:** the duel currently uses a compatibility power budget and no live ammunition feed. Ensure one volley charges once (N rounds), no rounding of average per-tick costs creates energy, and eventual ammo feed supports N rounds per cycle. This is a proposal only; draft 3.4 active gun law and existing regression outputs remain unchanged until Taylor approves the coefficient. No starter recipe changes.
