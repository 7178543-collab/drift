# Starter shuttle fuel and refill review

December 2, 2026 · [DRIFT main at ade8b41](https://github.com/7178543-collab/drift/tree/ade8b41dc54538289f588f07ec8df0f010b88716)

**Keep two 100-unit tanks on each starter, the 0.01 scrap/unit refill, the 1 scrap minimum, and the free reserve of 50.** The most fuel used on a completed local run was 27.4 units in the common protocol and 36.6 in a longer salvage check. Full tanks give roughly 33 minutes on a single generator and 17 on Swift’s two. Swift’s fuel use is twice as fast as the other starters, so the optional extra tanks are useful for a longer survey or a second objective.

## What a local sortie used

Five paired Sandbox seeds per row. Each fit launched with full tanks and used the stock flight, combat and recovery code. All five armed variants disabled the Raider in five of five runs. The stock Mole is unarmed. Its retreat uses the live Raider encounter, and its supported recovery gives it an escort in the test harness. Shrike and stock Swift have no cargo hold, so their route ends at the home approach with no salvage. Swift with Survey lockers also has Extended fuel because its upgrades stack.

| Fit and route | Returned or escaped | Time and fuel used on completed runs | Fuel left on completed runs | Local salvage result |
| --- | --- | --- | --- | --- |
| Sparrow S, fight and try a cut by hand | 3/5 reached home | 131–139 s, 13.1–13.9 fuel | 186.1–186.9 / 200 | All five hit the 60 s salvage approach limit. See longer check below. |
| Shrike, fight and fly home | 4/5 reached home | 50–106 s, 5.0–10.6 fuel | 189.4–195.0 / 200 | No hold |
| Mole, immediate retreat | 5/5 escaped alive | 82–83 s, 8.1–8.2 fuel | 191.8–191.9 / 200 | Escape only |
| Mole, escorted Raider recovery | 5/5 banked at home | 81–161 s, 8.1–16.1 fuel | 183.9–191.9 / 200 | Salvager beams handled the tow and cut in each scripted recovery |
| Mule, fight and recover | 5/5 reached home | 103–152 s, 10.3–15.2 fuel | 184.8–189.7 / 200 | 4/5 banked a part, 1 returned empty |
| Swift, fight and fly home | 3/5 reached home | 64–85 s, 12.8–17.0 fuel | 183.0–187.2 / 200 | No hold |
| Swift with Survey lockers, fight and recover | 4/5 reached home | 102–137 s, 20.4–27.4 fuel | 372.6–379.6 / 400 | 3/5 banked a part, 1 returned empty |

Launch-to-first-fire used about 0.5–0.6 units for the armed single-generator fits and 1.0–1.2 for Swift. The armed fight segment used 3.5–5.5 and 8.2–11.4 respectively. On completed routes, running generators during cutting and the flight home accounted for the rest. The escorted Mole burned 2.6 before its scripted clear, 0.4–6.0 during the dedicated salvage approach, and 5.1–10.4 on the way home, where its beam could still tow and cut. These are sequential fuel intervals, even if salvage continues during the return.

A longer first-cut check let Sparrow stay with the wreck past the common 60 s cutoff. Two of five seeds banked a pod after **150 s / 15.0 fuel** and **366 s / 36.6 fuel**. The other three hit the 480 s cutoff waiting to match the wreck. This shows how a slower hand-salvage approach can dominate consumption over the fight itself. In the common protocol, six runs hit 480 s while still flying home. Those single-generator runs burned 48 and Swift runs 96. No run ran dry or lost a tank. Treat these as navigation or rendezvous limits of the test setup. Fuel figures for completed routes are conditional on completion.

### Full-output reserve and tank loss

| Fit | Full tank endurance | Time on the free 50 | Time left when the 10% warning trips |
| --- | ---: | ---: | ---: |
| Sparrow S, Shrike, Mole and Mule at 0.1/s | About 33 min 20 s | 8 min 20 s | About 3 min 20 s |
| Swift, two tanks at 0.2/s | About 16 min 40 s | 4 min 10 s | About 1 min 40 s |
| Swift, Extended fuel at 0.2/s | About 33 min 20 s | 4 min 10 s | About 3 min 20 s |

Separate live depletion tests reached zero on tick 2,001 for Sparrow S and Swift with Extended fuel, and 1,001 for stock Swift. The warning fired once at tick 1,801, 1,801 and 901 respectively, with one tick of floating-point rounding at the thresholds. Output fell to zero at empty fuel. A fully switched-off generator had zero fuel draw. Cruise, combat and salvage burn the same amount per second at a given spool level. Load-dependent burn and warp fuel are outside this build.

One surviving 100-unit tank can sustain 16 min 40 s at 0.1/s or 8 min 20 s at 0.2/s if full. Loss uses a shared reservoir capped by surviving capacity. Removing a tank with about 199 fuel left clamped it to 100. Removing it with 80 left left 80. Two tanks give a real damage reserve. I would keep both even on the freighter. Tell Swift pilots to plan the return when leaving with the free reserve, particularly if they expect to loiter or get delayed.

## Store price and proposal

At 0.01 scrap per unit, filling 200 from empty costs 2 scrap, and filling 400 costs 4. Every successful route in the sample would cost **1 scrap** to top back up from its returned level. That minimum is the main early-game cost. It is the price of a one-unit touch-up as well as a refill of 100 units. One scrap is an entire basic survey contract payout. It was smaller than the tested liquidation value of a recovered part on Mule (15–20 scrap) or upgraded Swift (5–20). Banking is inventory, and those scrap totals require actually selling a part. Shrike and stock Swift have no such recovery income, and an escape yields no payout. Players can keep unused fuel and buy a larger refill when needed. The emergency reserve also keeps an empty ship flyable without scrap.

Keep the following values as the first balance baseline. Revisit pricing and reserves once longer routes use fuel and there is data on refills and failed returns.

```js
// TUNING.fuel
{
  enabled: true,
  resupply: {
    pricePerUnitScrap: 0.01,
    minChargeScrap: 1,
    emergencyUnits: 50,
  },
}

// Stock PARTS values
tank.fuelcap = 100
gen.fuel = 0.1
nuke.fuel = 0.02
```

## Test method

Ran the shipped JavaScript in Node with a minimal DOM shim. Loaded centred Examples in a fresh profile per seed (481, 1093, 1723, 2311, 3187). Used real 50 ms flight and weapon steps and the one-second combat tick. Spawn, aim, damage, ship power, cutting and banking were live. Armed ships used internal AI aim. In the escort fixture, the harness cleared the Raider at tick 25 so Mole could recover the wreck. The common protocol starts home after the first cut or 60 seconds of trying, or immediately if the hold is absent. The harness selected the native home steering branch when the pilot would turn back, while preserving the real cargo and station banking state. The longer Sparrow check used a manual home input after the first cut and no salvage cutoff. Both protocols stopped at 480 seconds. Measured fuel debits inside `fuelTick()` separately from tank-capacity loss. The emergency reserve, pricing, spool and warnings were tested locally against the live functions. Network sessions and browser layout were outside the run.
