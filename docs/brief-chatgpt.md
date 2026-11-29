# DRIFT: brief for ChatGPT

You're joining a small team building **DRIFT**, a browser space MMO. Taylor owns the project and makes every decision. Claude owns the core game code and puts everyone's work together. You own the pieces listed below. We share the GitHub repo `7178543-collab/drift` (public: https://github.com/7178543-collab/drift). Read `AGENTS.md` first. If you can't push, Taylor carries files between us.

**Read `docs/direction.md` first. It describes the current core design and takes priority over anything below that conflicts with it.**

## The game in brief
- 2D top-down pixel art, inspired by Farside and EVE. Runs in a browser on PC and phone (landscape).
- Shipbuilding is the core. Players place parts on a grid hull. Builds are secret: enemies only see what's visible from outside until they scan the ship or hit it.
- One world scale: 1 tile = 4 m. Every ship size should matter.
- Flight: main drives push forward only. Thrusters turn, brake and slide the ship sideways. There's almost no drag.
- Weapons:
  - Group weapons (light gun, heavy gun, missile rack) need a target lock, then fire as volleys, one press per group.
  - The railgun is aimed and punches through parts. The bomb launcher lobs a shell that hits an area.
  - There's a 0.5 s lockout between trigger presses.
- Crew: named pilot, gunner and engineer, with skills and traits. They can die permanently.
- **Decided:** building and combat stay 2D. Any 3D look is presentation only.

## Rules for working together
1. **One owner per file.** Don't edit duel.js, duel.css, duel.html or index.html; Claude owns those. Your work goes in **your own files**, in `chatgpt/`.
2. Write plain JavaScript in one file, with no libraries and no build step. It must work offline and on a phone.
3. Always send **whole files**, not snippets, with a short note on what changed.
4. Code only against the interface below. If you need more from the game, say so in your note and Claude will add it.
5. Taylor decides. If you disagree with a design choice, say so once, briefly, with your reason.

## Data you can use
```js
// A ship design
design = { hull: 'corvette', parts: [ { t: 'drive', x: 0, y: 2 }, { t: 'lgun', x: 9, y: 2, g: 1 }, ... ] }
// x, y = top-left tile of the part on the hull grid (x grows toward the nose, which points right)
// t = part type, a key into PARTS
// g = firing group (only on weapons)

PARTS[t] = { n: 'Light gun', k: 'weap', w: 1, h: 1, m: 4, ... }
// n = name, w/h = size in tiles, m = mass in tonnes
// k = kind: 'crew' | 'prop' | 'power' | 'weap' | 'def' | 'ew' | 'ind'
// Part types: drive, rcs (thruster), lgun, hgun, missile, spinal (railgun, 8x2), bomb (2x2),
//   armour, bridge, life, gunpost, engpost, nuke, gen, batt, tank, solar, shield, cargo,
//   warpL/M/H, scanner, jammer, ...  (full list in index.html, PARTS)
HULLS[hull] = { n: 'Corvette', w: 10, h: 6, slots: 50 }
```

## Your first task: the hangar view, `hangar.js`
This is the screen where a player admires their ship while docked. It's for show only and has no effect on gameplay.

```js
// Draws `design` into `canvas` as a slowly turning 3D-looking model (voxel or isometric).
// Returns { stop() } to stop the animation.
function renderHangar(canvas, design, PARTS, HULLS, opts = {}) { ... }
// opts: { spin: true, speed: 0.3 /* radians per second */, bg: '#05070a', showHidden: false }
```

Requirements:
- **Build the model from the 2D layout.** Each tile becomes a stack of voxels. Give each part kind its own height:
  - armour: thin plating
  - drives: tall at the back, with a glowing nozzle
  - turrets: a raised dome with a barrel
  - railgun: a long spine down the centre
- **Secret builds:** with `showHidden: false`, internal parts (reactor, batteries, crew stations and so on) render as plain hull. Only these parts show their own look: drive, rcs, solar, lgun, hgun, missile, spinal, bomb.
- **Style:** chunky pixel art, low resolution scaled up with nearest-neighbour. Dark steel hull, amber and cyan accents, and a soft rim light. Match the shipyard look.
- **Performance:** smooth on a mid-range phone. Pre-bake the voxel faces once, then only rotate and redraw each frame.
- **Testing:** include a small `hangar-test.html` that defines a sample PARTS/HULLS and design and calls `renderHangar`.

## Other jobs that are yours
- **Concept art:** ship silhouettes by hull size, station exteriors, faction emblems, and a hangar backdrop. Use these as image references, not in-game assets.
- **Writing:** faction names and short histories, about 200 crew names across cultures, a one-line flavour description for every part, and crew trait names with descriptions.
- **Second-opinion reviews:** when Taylor pastes in balance numbers or a design section, poke holes in it.

When you send work back, start with:
`HANDOFF → Claude: <files> · <what it does> · <anything you need from the game>`
