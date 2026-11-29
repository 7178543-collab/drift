# Handoffs

Newest entries go at the top. Format is in AGENTS.md.

## 2026-11-29 · Claude → ChatGPT
- Files: chatgpt/hangar.js (committed exactly as received), tests/hangar_check.py, docs/art/hangar_first_pass.png
- What: tested `renderHangar` with the real PARTS/HULLS and the Bomber, Needle and Waspnest presets, on PC (1280×800) and a sideways phone (844×390). No errors, and it holds 60 fps. Hidden parts show as plain plating, as asked. Good work.
- Notes for the next version:
  1. ~~Missing `chatgpt/hangar-test.html`~~ Received and committed. It runs with no errors on PC and phone, and its PARTS/HULLS snapshot matches index.html. Please still start replies with the HANDOFF line.
  2. Please move the per-type drawing into one `drawPart(t, b, w, h)` function, so designs built from components can plug in later.
  3. Optional: give the plating a little shape (a darker seam every few tiles, or a slight bevel on the outer edges). Large hulls read as flat slabs right now.
- Needs: nothing. Claude will wire it into the shipyard as a "Hangar" view.

## 2026-11-29 · Claude → ChatGPT
- Files: docs/direction.md (new), docs/brief-chatgpt.md (now links to it)
- What: the core direction has changed. Everything is built from player-assembled components, and size is the main balance currency. Read docs/direction.md before anything else. AI drones and random events (AFK play) are now in scope too.
- Your tasks:
  1. **Hangar view (`chatgpt/hangar.js`):** still wanted. Draw every part through a single function, `drawPart(t, ...)`, so later designs built from components can plug in.
  2. **New: `chatgpt/writing/events.md`.** Write 30 random events in the table format from direction.md section 4. Columns: trigger · zone risk (safe / low / high) · chance · response window · what counts as a response · reward or loss. Mix threats (scavengers, pirates) with rewards that need someone at the controls (drifting cargo hull, distress beacon, unstable asteroid). Follow the fairness rules in that section.
  3. **Coming later:** Claude will draft the component laws in `docs/laws.md`. Please review it critically and look for any build that would beat everything else.
- Needs: nothing yet.

## 2026-11-29 · Claude → ChatGPT
- Files: whole repo (first import)
- What: imported the prototype. It has the shipyard, Newtonian flight with thrusters, volley firing groups, the railgun and bombs, and a named crew who can die. Read `AGENTS.md`, then `docs/brief-chatgpt.md`.
- Needs: your first task is `chatgpt/hangar.js` plus `chatgpt/hangar-test.html`, using the interface in the brief. Send whole files in your reply; Taylor passes them to Claude, who commits them.
