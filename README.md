# Salvage Space (working name)

This is DRIFT v2, first slice: the rules engine, ship builder, test area, stress test and strict tests. It's plain JavaScript with no installs and no build step. It runs in any modern browser, on phone or PC.

## Run it
The game uses JavaScript modules, so it has to be served over http. Opening `index.html` straight from disk won't work. Pick either command:

```
npx serve .              # or:
python3 -m http.server   # then open http://localhost:8000
```

## Screens
- **Hangar:** your ships as cards. Build, Fly, Copy, share Code, Rename, Delete.
- **Build:** the 40×40 bay.
  - Pick a part from the list, then tap squares, or drag a part in.
  - Select mode: tap a part to rotate it, delete it, set its tier, group or sliders.
  - Also: Mirror, Undo/Redo, Problems (red) and Stats.
  - Every change saves to this device.
- **Fly:** a walled test area. The menu (☰) spawns a target dummy or any hangar ship as an enemy.
  - Phone: left half of the screen is the stick, plus group chips (Auto/Hold), FIRE, Lock (or tap an enemy), Warp, and Mode (Combat/Cruise/Charge/Silent).
  - PC: W/S thrust, A/D turn, Q/E slide, Shift boost, mouse aims, hold 1/2/3 or left-click to fire held groups, T locks, R warp, M mode.
- **Stress:** the bake-off scenario. 10, 25 or 50 station bricks (20×15, 300 blocks each), half per side, seed 42.
  - Runs for 3 minutes, or until one side is out.
  - Shows FPS (now, average, 1% low), sim ms, draw ms and counts. Copy the results at the end.
- **Settings:** text/button size, stick style, hit markers, vibration, render sharpness (lower is faster on phones).

## Tests
```
npm test          # engine rules, node only, no installs
npm run test:ui   # browser smoke test (needs Playwright; it skips itself if missing)
```

## Layout
- `engine/` holds the rules. It has no DOM, so the tester and a future server can share it.
  - `data.js` is the one tuning table.
  - `ship.js` analyses a layout.
  - `sim.js` is the world.
  - `weapons.js` holds the slider maths.
  - `stock.js` has the stock ships.
- `app/` holds the screens and drawing. It reads the engine and never decides rules.
- `tests/` holds the strict tests.
- `docs/` has `DESIGN.md` (rules summary) and `CHATGPT-HANDOFF.md` (the bake-off brief).
