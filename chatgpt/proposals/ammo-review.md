# DRIFT ammo balance review

December 2, 2026 · [Main at `c022ad7`](https://github.com/7178543-collab/drift/tree/c022ad70c7af7c1082d6d43363e3105e9e794f0f)

Merlin’s 200 units last 85 seconds of continuous fire in the stock fit. That is a useful starting point for an attack shuttle. Starling takes 399 seconds to spend the same load through a single light gun. I would trial one small rack on Starling, keep both on Merlin, and retain the ammo charge for light guns. The old rackless fits get 171–199 seconds of fire from free, massless emergency ammo. That fallback gives designers little reason to fit a first magazine.

## Live stock endurance

Seconds are from launch, with the first eligible shot at tick 1. **Last / dry** means last accepted ammo-consuming volley / first otherwise eligible fire attempt denied for insufficient ammo. The first denial can share a tick with the last shot or come on a later reload. It can occur before the light guns spend the last unit. Every armed fit reached zero in this test.

| Bay | Stock fit | Ammo-using weapons | Starting units | Last / dry (s) | Peak heat |
| --- | --- | --- | ---: | ---: | ---: |
| Shuttle | Sparrow S | 2 light | 200 emergency | 199 / 201 | 102 |
| Shuttle | Shrike | 4 light | 400 emergency | 199 / 201 | 14 |
| Shuttle | Mole | None | 0 | — | — |
| Shuttle | Mule | 2 light | 200 emergency | 199 / 201 | 7 |
| Shuttle | Swift | 2 light | 200 emergency | 199 / 201 | 7 |
| Shuttle | Merlin | 2 light, 2 missile | 200 (2 small) | 85 / 85 | 46 |
| Shuttle | Starling | 1 light | 200 (2 small) | 399 / 401 | 3 |
| Shuttle | Gopher | None (2 mining lasers) | 0 | — | — |
| Corvette | Kestrel C | 4 light, 2 missile | 600 emergency | 179 / 181 | 14 |
| Corvette | Peregrine | 6 light, 4 missile | 1,000 emergency | 175 / 177 | 24 |
| Corvette | Magpie | 2 light | 200 emergency | 199 / 201 | 7 |
| Corvette | Bison | 2 light | 200 emergency | 199 / 201 | 7 |
| Corvette | Tern | 2 light | 200 emergency | 199 / 201 | 7 |
| Frigate | Heron | 4 light, 2 missile | 600 emergency | 179 / 181 | 14 |
| Frigate | Mallet | 6 light, 2 missile | 800 emergency | 184 / 185 | 21 |
| Frigate | Prospector | 2 light, 2 missile | 400 emergency | 171 / 172 | 306 |
| Frigate | Atlas | 2 light, 2 missile | 400 emergency | 171 / 172 | 306 |
| Frigate | Albatross | 2 light, 2 missile | 400 emergency | 171 / 172 | 340 |

**Method.** Ran the shipped `index.html` scripts with a minimal DOM shim in Node. Loaded each stock `classDesign(i)` through `setDesign(centred(...))` and `startDuel('tug')`, with clean storage, stock power, a full starting battery and full ammo. Paused animation, placed a stationary practice target 100 tiles directly ahead and gave it a shield large enough to absorb every shot. Suppressed counterfire, movement and projectile follow-through. Set full lock and used the internal AI firing path so each eligible weapon tried to fire as soon as it reloaded. Called the actual one-second `combatTick()`, recorded successful `takeAmmo()` calls and observed `dry`. Heat ran at its default setting. One `?heat=0` equivalent run per fit gave the same ammo timing for every ship. These are time-on-target firing measurements. Maneuvering, hits to either ship, pilot pacing and travel can change sortie endurance.

No fit missed a volley for power in these conditions. Prospector and Atlas crossed the 180 heat threshold at 119 s, and Albatross crossed it at 91 s. Their heat reduced generation and thrust, but batteries and available generation sustained firing until dry. Those results have little margin for added movement or damage. I would keep their cooling and ammo decisions separate. None of the stock fits carried a heavy gun, rail or bomb, so their costs below are provisional.

## What fits the roles

- **Shuttle.** Merlin can sustain almost a minute and a half of full fire. Keep its two small racks for the first combat trial. One small rack on Starling would bring it to 199 s at current cadence and save 5 t fully loaded. That still covers prolonged defensive fire while making room for its general-purpose equipment. Mole and Gopher need zero combat ammo. Sparrow S, Mule and Swift can each reach 99 s on one small rack. Two small racks would give Shrike’s four lights the same 99 s. Test these installations against the actual yard layout before changing a fit.
- **Corvette.** The light-only fits are already at 199 s. One small rack gives those utility roles 99 s of defense, while one proposed medium rack gives Kestrel C 119 s. Peregrine can trial one medium and one small for roughly 88 s, or two mediums if its escort role warrants roughly 140 s. Keeping the current 1,000-unit reserve establishes a useful comparison, with fitting space and mass as the real cost.
- **Frigate.** Mixed stock fits have 171–184 s. One proposed medium preserves the current 171 s for Prospector, Atlas and Albatross. Heron could trial a medium at 119 s. A proposed large preserves Mallet’s 184 s, while two mediums trade one big target for distributed capacity. These are capacity targets to try, with physical placements and cooling still to be checked.

## Proposed `TUNING.ammo`

The values under `rack` and `resupply` are proposed additions. Integration would need to wire `PARTS` rack capacity and HP to the table, and use the resupply values at the station. The existing dimensions and empty masses remain the basis for these figures.

```js
const ammo = {
  unitMass: 0.03,
  emergencyPerWeapon: 100,
  rack: {
    ammoS: { capacity: 100, hp: 20 },
    ammoM: { capacity: 400, hp: 40 },
    ammoL: { capacity: 800, hp: 60 },
  },
  cost: {
    lgun: 1,
    hgun: 3,
    missile: 2,
    spinal: 4,
    bomb: 3,
  },
  resupply: {
    pricePerRoundScrap: 0.01,
    minChargeScrap: 1,
  },
};
```

| Rack | Footprint | Empty mass | Live units / HP | Proposed units / HP | Full mass, proposed |
| --- | --- | ---: | ---: | ---: | ---: |
| Small | 1×1 | 2 t | 100 / 20 | 100 / 20 | 5 t |
| Medium | 2×2 | 6 t | 500 / 20 | 400 / 40 | 18 t |
| Large | 4×2 | 12 t | 1,300 / 20 | 800 / 60 | 36 t |

The proposal gives all three sizes 100 units per occupied cell and keeps the dry-mass incentive for larger racks. Extra HP reflects how much endurance can disappear from a single module failure. Multiple smaller racks still distribute the capacity and are easier to place. Preserve the current clamp on rack loss so extra HP does not also grant extra ammunition after a hit.

Keep the current costs as a starting set. A light gun spends one **round-unit per module burst**, regardless of the ten simulated projectiles in that burst. Two lights in a group spend two units. A free light gun would give some stock fits unlimited fire and remove the main resupply choice for defensive ships. Energy-only tools such as mining lasers can stay on power. Validate heavy guns, rails and bombs on dedicated test fits before revisiting their costs.

## Station refill

- **Sandbox.** Keep full ammo on fresh test flights.
- **Career and Online.** Start a newly issued stock ship with its initial load once. Persist remaining rounds per ship across sorties and sessions. Docking at a stocked station enables a `Refill ammo` action for the currently fitted surviving capacity. No auto-refill on undock, swapping ships or rejoining.
- **Price.** Quote the number of units added and charge whole scrap on confirmation. A positive purchase costs `max(minChargeScrap, ceil(unitsAdded * pricePerRoundScrap))`. A full refill at zero ammo is 1 scrap for a proposed small rack, 4 for a medium, 8 for a large, or 2 for stock Merlin. At full capacity the action is a no-op. If scrap is limited, let the player buy as many rounds as their budget covers. A station transaction should apply the ammo change and debit together once, including on an Online retry.
- **Older fits.** Keep the current emergency reserve as a compatibility measure until the armed stock line has rack space checked and the starter path can refit. Persist and cap that reserve too. At a station, use the same posted price to refill it during the transition. Review lowering the fallback only after rack-equipped examples and legacy migration are in place. A lost last rack must never create a fresh emergency reserve.

Approval requested for the rack table, station price and persistence policy. Any stock fit changes can be tested as a follow-up after those numbers are chosen.
