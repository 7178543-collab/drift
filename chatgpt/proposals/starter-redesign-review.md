# Sparrow S, Shrike and Mole starter review

December 2, 2026 · [DRIFT main at 68719ba](https://github.com/7178543-collab/drift/tree/68719ba3876120ebe0f74f72e817a90df4ccd695)

**Keep the fuel generator on both Shrike and Mole.** The practical trade-off is real: Shrike can fight a starter Raider with four lights but cannot feed all four indefinitely, and a future industrial power debit will make Mole’s paired tools draw down its battery. The live fits can handle their starter jobs. Keep their layout for now and tune the specific power shortfalls once they matter in play.

## What the three ships offer

Live Shipyard comparisons use the centred Examples path. Sparrow compares against `5177df1`, Shrike and Mole against `de6a8c9`. Accelerations and turn values use the yard’s cold directional figures. Mass includes a full magazine where racks are fitted.

| Fit | Mass, old → new | HP, old → new | Forward, m/s² | Brake, m/s² | Turn, rad/s² | Current role |
| --- | --- | --- | --- | --- | --- | --- |
| Sparrow S | 165 → 177 t | 390 → 425 | 24.76 → 22.03 | 32.04 → 28.51 | 2.68 → 3.01 | Two light guns, 200 rounds, 40 m³ of cargo |
| Shrike | 216 → 179 t | 405 → 425 | 17.95 → 21.76 | 23.23 → 28.16 | 2.35 → 2.70 | Four light guns, 200 rounds, no cargo |
| Mole | 230 → 175 t | 425 → 405 | 16.78 → 21.50 | 0 → 27.82 | 1.02 → 2.89 | Two salvagers, 80 m³ of cargo, no combat weapons |

All three stock fits have zero yard errors and zero drive-line offset. Each has two exposed 1×1 radiator fins, one internal cooler and a small sink. Cold heat rejection is 6.5 heat/s intact and 3.5 heat/s with one radiator gone. The sink holds 60 heat.

- **Sparrow S.** It reads as a compact all-rounder. The roughly 11% drop in straight-line acceleration and braking is acceptable for more hull HP, better turn response, unchanged cargo, and a real protected magazine. Both solar and salvage upgrades fit. Its role text can lead with what a new pilot can do: “Compact starter with two light guns, room for salvage cargo and balanced cooling. Add solar or a salvage kit.” Keep the layout.
- **Shrike.** It reads as a pocket fighter. Four lights, no cargo, two real magazines and better braking give it a distinct role. Keep both battery slots and both rack locations. Describe the four guns as a battery-fed burst bank. The optional extra battery pair is the natural first upgrade. The later missile upgrade fits the yard but should get its own power and ammo test.
- **Mole.** It reads as a local recovery shuttle. The new braking and doubled hold are more valuable for wreck work than the lost 20 HP or the old reactor. Keep the two salvagers and the four holds. It only mines once the Mining kit is fitted. The current Defensive guns upgrade fits but has no physical rack and gets the legacy emergency ammo warning. Treat the gun fit as an alternate role, especially if its reserved cells are needed for an eventual mining power option.

## Shrike’s four lights

Each light gun draws 4 energy when it fires and reloads in 2 s. Four firing together take **16 energy per volley**, or **8 per second** at rated cadence. Cold generation is 6. After 1 idle, a stopped ship has 5/s available; driving and manoeuvring together leave 2/s. Its 80-unit battery covers the difference for a burst.

Using the live combat tick against a fixed, protected target, the first power-denied module fired no volley at **25 s** while parked and **13 s** with both propulsion loads held active. With intact fins the ship fired 170 of the possible 240 module bursts over 120 s at rest and 80 with both propulsion loads; 30 and 120 rounds remained respectively. The bottleneck was power. With one fin lost, 120 s of fixed-range fire while stopped reached 416 heat and crossed meltdown at 93 s. The full propulsion load throttled weapon output through the power budget and peaked at 247 in the separate burn-and-fire trace. Stopping the drives alone while continuing to fire can make the heat problem worse.

Shrike disabled the stock Raider in all six dynamic seeds in 41–61 s, but every run had power-denied fire attempts and five touched zero battery. That makes four guns reasonable for short bursts. Tell players to fire in windows, coast or disengage to recover charge, and stop firing if a fin is lost and heat keeps climbing. I would keep all four guns and the Burst reserves upgrade. If playtesting calls for more sustained output, try the existing battery upgrade first and verify its impact on heat before changing generation.

## Mole’s work endurance

Each test started stationary with full 80-unit batteries and used live work functions and combat ticks for 120 s. The tug was a wreck from the start. The rock field used a fixed in-range stock ore type at richness 1. Active mining used the optional two-laser Mining kit.

| Work test | Result by 120 s | Lowest battery | Peak ship heat |
| --- | --- | ---: | ---: |
| Stock paired salvagers, nearby wreck | Tractor engaged; 8 cut parts filled the 80 m³ hold | 80/80 | 0 |
| Mining kit, rock only | 36 t mined at 0.30 t/s; no wreck in tool range | 80/80 | 0 |
| Paired salvagers plus Mining kit, rock and wreck | Tractor engaged; 7 cut parts plus about 5 t of ore shared the full hold | 80/80 | 0 |

Mole did not run dry in either requested work mode. The live `mineTick`, `tractor` and `salvageTick` paths apply the tools without charging their listed `PARTS.work` values. The dual-work test capped on cargo and therefore is not a sustained combined-load power test. The stationary figure today is limited by ore, wreck and hold capacity. Verify the intended work debit before enlarging the power fit.

If all listed work costs later become continuous, a stopped Mole has about **5 power/s** after idle. Paired salvagers nominally need **6** (80 s of battery support), both lasers **8** (about 27 s), and all four tools **14** (about 9 s). These are estimates from the listed costs, starting full, cold and stopped. Tool scheduling and the eventual work debit can change them.

**Conditional Mining kit option.** If billing tools exposes a shortage, prefer staged work and try a mirrored solar pair before a battery pair. Both candidate pairs were checked in the centred yard with the two mining lasers installed. The legal zero-based template coordinates are **(5,1)** and **(5,4)**, the cells now reserved for Defensive guns. The options are mutually exclusive on the current hull. At rated output, two solar panels bring generation to 8 and available work power to 7 with idle covered. That sustains the paired salvagers and leaves a one-unit deficit for paired mining, but still cannot sustain all four. A mirrored battery pair in the same cells brings storage to 160 and only extends the bursts. Both retained 6.5 heat/s and zero drive offset in the yard. Fit neither until the work debit and intended duty cycle are known.

## Reactor decision

A temporary same-layout 2×2 fuel-generator-to-reactor substitution retained the stock fins, cooler, sink and batteries. In a 120 s cold idle comparison, both reactor variants reached the **360 meltdown threshold at 26 s with both fins**, or **23 s with one removed**. The two fuel-generator fits showed zero idle ship heat under the same conditions. Reactor variants also reached meltdown at 25–31 s with full propulsion demand (and firing for Shrike). Heat then damaged parts, so those peaks are unsuitable for inferring planned cooling capacity. Idle while lining up salvage or recovering from a fight is part of both ships’ role. The proposed changes above work within the fuel-generator fit.
