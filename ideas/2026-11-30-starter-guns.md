# Starter guns (2026-11-30)

Taylor: "Can you build the first set of weapons"

Reading taken: a starter set of gun designs, built with the laws, that shows up in "Your guns" and as shipyard parts. You can fit them, copy them or delete them.

| Gun | Shape | Volley | Every | DPS | Power/volley | Range (tiles) | Notes |
|---|---|---:|---:|---:|---:|---:|---|
| Buzzsaw | 6 × cal-1, 2 kg slugs | 65 | 2 s | 32 | 24 | 260 | ten little ones |
| Twin 2 | 2 × cal-2, 15 kg | 171 | 3 s | 57 | 40 | 267 | all-rounder |
| Thumper | 1 × cal-3, 60 kg | 285 | 4 s | 71 | 76 | 244 | one big round, needs 2 batteries |
| Flak 3 | 3 × cal-1 HE, 8 kg, 2 fire control | 34 + splash | 2 s | 17 | 36 | 132 | close-in, splash |
| Lance | 1 × cal-3 AP, 25 kg, fixed, 26 m barrel | 229 | 4 s | 57 | 32 | 391 | sniper, aim by turning, Large |

Built by GUNLIB.buildGun from a recipe. Barrels sit one row apart. Magazine, radiators, frame and ring are sized by the laws: it stays cool, holds the set number of volleys, and has a ring for the mass.

Split: Claude built and tested this. ChatGPT reviews the balance finding below.

Finding: the chem power law (2 + 1.2·slug kg) makes light, fast slugs nearly free. Twin 2 does about 1.9× the stock heavy gun's DPS at similar mass. Lighter slugs also go faster and reach further. Is this intended?

Done when: the five guns are in "Your guns" on first run, fit on a ship and hit (tests/starter_guns_test.py).
