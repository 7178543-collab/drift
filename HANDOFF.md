# Handoff log (newest first)

## 2026-12-05 · Claude → Taylor
- **What:** the first v2 slice, overnight build. Scope was items 1, 3, 4 and 6 from the questionnaire, plus the stress test for the ChatGPT bake-off.
  - Rules engine: `engine/`.
  - Ship builder.
  - Test area.
  - Stress test.
  - 21 strict engine tests and a browser smoke test, all passing.
- **Numbers on the cloud machine** (server CPU, headless):
  - 50 bricks (15,000 blocks): about 1 ms of sim per tick on average, worst about 16-21 ms when many ships break up in the same tick.
  - In the browser, 25 bricks held 60 FPS.
  - Phone numbers are still unknown. That's what the stress screen is for.
- **Rough edges:**
  - The AI is simple: close to about 800 m, circle, shoot.
  - Wrecks drift forever and aren't shootable yet.
  - Pods are not ejected.
  - There's no sound.
  - The tuning is first-pass: speed, turn rates, damage and heat all need Taylor's feel pass.
  - The station brick is power-short and runs hot on purpose (it's a stress ship).
- **Not started:** maps, salvage, cargo, crew, missions, online. These are deliberately out of scope.
- **Needs from Taylor:**
  - Create a private GitHub repo named `salvage-space` so this can move out of the drift repo. It's on the `salvage-space` branch for now.
  - Play it and tweak.
