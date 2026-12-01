DRIFT TESTBENCH v0.3 — TESTER / DEVELOPER QUICK START
2026-12-01 · Standalone read-only companion

START HERE (no installation, no internet)
The single-file DRIFT-Testbench-v0.3.html includes all manual and tutorial content.
No AI, API calls or AI server are included. The original Testbench is unchanged.
Workspace format remains v2; use Export/Restore to transfer saved results.
1. Extract the entire ZIP to a folder. Open index.html in a desktop browser.
   On Android/iOS, opening local HTML with external JS may be restricted by the
   file viewer. Use the standalone HTML or have the developer host the static
   files separately over HTTPS.
2. Set tester alias, exact game build, platform and mode. Open the field manual
   or use Flight school. Do not use a live career save for destructive testing.
3. Choose Regression tests; record Pass, Fail or Blocked and observations.
4. For a failure use Diagnostics, paste a game export in Ship inspector if
   appropriate, and create a Bug desk report. Review it and share the TXT/JSON.
5. Export CSV before starting a fresh run. Workspace export preserves companion
   data (including any explicitly included confidential code). Browser storage
   can be unavailable on file URLs, and is separate per browser/origin.

OPTIONAL PC BROWSER PROBE — no game code changes
Requires Python and Playwright:
   python3 -m pip install playwright
   python3 -m playwright install chromium
Download/copy the actual game index.html from the DRIFT repo into a separate
folder. Run (from Testbench folder):
   python3 probe.py /path/to/game/index.html --smoke
   python3 probe.py /path/to/game/index.html --seconds 120 --phone
Optional --chromium /usr/bin/chromium uses system Chromium; --screenshot saves
an optional screenshot. The probe launches an offline, fresh temporary browser
profile, never signs in, samples the last 60 seconds of allowlisted runtime
fields, captures page errors/warnings, and writes a JSON capture. No automatic
combat/input. Use the desktop browser yourself. Import the JSON under Evidence
capture. The headless smoke mode only checks startup and expected DOM elements;
it is not an end-to-end playtest. No game source or existing browser profile is
changed. Do not use it for online server debugging; report online symptoms manually.
Screenshots, console strings and notes can contain private information; review
before sharing. No storage tokens, full ship layouts or account data are read by
probe. Game changes can make some runtime fields unavailable.

WHAT IS VERIFIED / LIMITATIONS
- Current guide was based on the JavaScript playable build, not the Godot clone.
  Source: https://github.com/7178543-collab/drift/blob/main/index.html
  Inspector stock dimensions from blob 73e15e6c5a302734422c5e70ad15b6c2cecb6628.
  Flight evidence: src/duel.js blob 51b2527e442e931281fef2dd1b1772ab697e0638
  and HANDOFF.md / docs/direction.md as reviewed 2026-12-01.
- Inspector does not implement the full engine, custom modules, legacy upgrades,
  live fuel, power, detailed thrust, exact bay ownership or balance. Unknown parts
  are flagged. Static checks are advice, not authoritative validation.
- Tester checks must be executed in the game; saved statuses are manual.
- No GitHub push, hosting, server change, game code or save-file modification.
- Module design and weapon design are outside the basic tutorial.
