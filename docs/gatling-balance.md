# DRIFT — Gatling vs cannon, draft 3.3

Comparison uses the same 13×11 Medium envelope, 6 m barrel length, maximum legal loads, 12 magazine cells (240 L), minimum ring for dry mass, and enough radiators for sustained baseline cooling. Actual bounding boxes differ. Both layouts passed Python and the current JavaScript compileLayout.

| Metric | 6×cal-1 Gatling | 1×cal-3 cannon |
| --- | ---: | ---: |
| Damage/round | 11.318 | 305.595 |
| Damage/volley | 67.910 | 305.595 |
| Cycle | 2 s | 4 s |
| Power/volley | 84 | 326 |
| Nominal DPS | 33.955 | 76.399 |
| DPS/dry tonne | 1.251 | 2.485 |
| DPS/hull tile | 3.773 | 6.367 |
| Heat/cooling (MJ/s) | 9.805/9.900 | 22.060/22.300 |
| Dry mass / hull tiles | 27.15 t / 9 | 30.75 t / 12 |
| Magazine rounds/volleys | 102/17 | 3/3 |
| Full-magazine firing duration (nominal) | 34 s | 12 s |
| Average shot power/s | 42 | 81.5 |

Verdict: the large cannon wins raw DPS (2.25×), DPS/t (1.98×) and DPS/tile (1.69×); the Gatling has roughly 44% of its DPS but uses 44% of its baseline heat and 52% of its average shot power. It carries many more volleys at the same magazine volume, attacks more frequently, and splits damage across rounds (potentially wasting less damage against small targets). It is not equal in damage efficiency, but there are meaningful trade-offs; actual hit patterns and armour make this more than a DPS contest.

One candidate tuning number for Taylor's approval, only if playtesting still shows the Gatling underperforming: test a multi-barrel-only chemical cycle discount of **1 tick** (minimum one tick), leaving all single-barrel constants unchanged. For the six-barrel fixture that doubles nominal DPS to 67.91, but also doubles heat/s and power/s and requires six rounds/s. The original layout cannot sustain that heat without redesign; do not apply this blindly. No tuning has been implemented.

Integration blocker: the existing one-round-per-tick cargo refill cannot support three rounds/s for this Gatling even at the original cadence. Verify whether the real feeder actually loads N rounds per cycle; otherwise the nominal DPS is a magazine-limited burst. Verify per-round hits, ammo deduction, and loss-of-output heat across the whole volley. This is a compiler/checker comparison, not a duel test; HE remains the existing paper example in the Python checker.
