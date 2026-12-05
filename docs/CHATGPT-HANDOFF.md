# Salvage Space: handoff for ChatGPT

You're building one half of a bake-off. Claude is building the same first slice of the same game as a **web game** (plain JavaScript, canvas). You build it in **Godot 4** (GDScript or C#, your choice; say which). Taylor will run both on his phone and his PC and compare.

**What's being tested is performance, not controls.** Can a mid-range phone run the big battles this game needs? Both builds have the same controls: phone touch and PC mouse/keyboard, treated as equal. Don't spend effort making yours play better. Make it run, and measure it honestly.

Taylor is not a programmer. Give him exact steps to build and run it on an Android phone and on a PC, and keep them short.

---

## 1. Scope for this round (only this)

1. **Rules engine:** headless game rules with no drawing, usable by the game, the tester and later a server.
2. **Stress test:** the shared scenario in section 4, with an on-screen performance readout. **This is the most important deliverable.**
3. **Ship builder:** a first cut (section 5).
4. **Test area:** fly a ship you built in a walled box, with optional enemy spawns (section 6).
5. **Automated tests:** for the rules engine at least. Every change keeps them passing.

Not in scope: maps, story, crew, cargo, salvage, economy, online. They're listed in section 7 so your data model doesn't paint itself into a corner.

---

## 2. Core rules to implement now

**World**
- 2D top-down, grid-based ships.
- Real time, no pause.
- Fixed simulation tick: **30 Hz**. Rendering is separate.

**Ships are blocks**
- Each part occupies 1×1 or larger grid squares and has its own health.
- Hull squares fill in automatically under and between parts. Empty hull is very light and weak.
- Destroying a part also destroys the hull square under it.
- **The hitbox is the grid squares.** The drawn outline is a skin over them: corners rounded a few pixels. Barrels and flames are decoration and can't be hit.
- **Hull splitting:** if a section is no longer connected to the rest, it breaks off as a separate drifting wreck. Example: the base square of a 1×5 spar is destroyed, so the other 4 break off. The piece containing the pod stays "the ship".
- **Ships never die.** A ship is *disabled* when it can't fight (no working weapons) and can't flee (no working thrust).

**Movement**
- Close to Newtonian.
- A ship moves as **one rigid body**: mass and centre of mass come from its blocks, and parts are just data until hit or drawn.
- Thrusters push the way they face and need a **clear lane**: blocked thrusters don't work. Main drives need open space behind them.
- **Off-centre thrust** makes the ship turn. Gyros provide turning torque and counter it, so weak gyros mean the ship pulls to one side.
- A basic flight assist (auto-brake, speed limit) for everyone. Parts can strengthen it later.

**Power**
- Four sources:
  - generators: follow demand;
  - solar: small and constant;
  - batteries: store energy;
  - reactors: large and steady.
- When demand exceeds supply, systems shut down in a **player-set priority order**.

**Heat**
- Weapons and engines make heat.
- Only two cooling parts: **passive radiators** and **powered radiators**.
- A radiator's efficiency depends on how many sides are exposed to space:
  - inside the ship (no sides open): ×1;
  - 1 side open: ×1⅓;
  - 2 sides open: ×1⅔;
  - 3 sides open: ×2.
- Overheating degrades performance.

**Fuel and ammo**
- Fuel is consumed by thrust; you can run out.
- Ammo is real: guns hold a little, ammo racks hold more, and you can run dry. Lasers use power and heat instead of ammo.

**Weapons** (all have tiers t1-t5 and trade-off sliders; see 2a)
- Light/heavy guns (kinetic): fixed or turret.
- Spinal railgun: fixed, forward only.
- Missiles and seekers: explode with a blast radius.
- **Lasers** have three values: damage per tick, heat, and a focus distance. Damage falls off away from the focus point. A "scraper" laser is high damage at very close range.
- Point defence (shoots missiles).
- Bombs and mines, EMP/disabler: data stubs this round are fine.
- **Fixed vs turret:** fixed guns fire forward only and hit harder or cost less. Turrets rotate but are weaker or heavier.
- **Line of fire:** a gun can't fire through its own ship. Compute each gun's firing arc from the hull around it.
- **Rock-paper-scissors:**
  - lasers: strong vs shields, weak vs armour;
  - kinetic: weak vs shields, strong vs armour;
  - missiles: the blast goes through shields.
- **Weapon groups:** each group is Auto or Manual, with its own lock target. Example: machine guns on auto at the nearest threat, main guns locked on the target you pick.

**Armour**
- Two kinds:
  - light: low weight, low health;
  - heavy: high health, high weight.
- Position matters: a shot hits the first block in its path.

**Shields**
- Shield modules project **one shield shaped like the ship's outline**, pushed out 2 blocks (the base distance).
- **One HP pool.** All bullets, missiles and lasers stop at the shield line.
- **Area damage:** the missile bursts at the shield line, and the blast circle damages any blocks inside it, with fall-off.
- Your own shots pass out freely.
- Nothing is ever inside a shield: no ramming or docking inside.
- **Recharge:** constant, at a rate per second. Example: 100 HP with +10/s recharge, under 9 dmg/s, never drops below 91. At 0 the shield is **broken** and needs a period with no hits before it starts recharging.
- Slider: distance vs HP. Module size (1×1 vs 2×2) sets HP. More modules mean more HP. Tier gives faster recharge with less power and heat.

**Warp** (stub the module and its charge maths, no map travel needed)
- Charge rate = drive rate − anti-warp rate. Example: drive 10 vs anti-warp 3 charges at 7 a tick; drive 10 vs anti-warp 11 goes down.
- Weapon hits on the hull tick the charge down. Hits on shields don't.
- Once charged, the ship speeds up hard in the direction it faces. Switching it off decelerates hard.

### 2a. Tiers and sliders (all modules)
- Every module type has tiers t1-t5 and 2-3 sliders. Each slider trades two stats against each other:
  - weapons: Range ↔ Damage, Heat ↔ Rate of fire, Burst size ↔ Accuracy;
  - shields: Distance ↔ HP;
  - tractor: Range ↔ Strength.
- **Within a tier, damage per minute stays about the same whatever the sliders say.** Higher tiers are better overall.
- Tier power curve: t1, t2, t3 rise steadily, then t4-t5 jump (roughly 1, 2, 3, then 9, 10).
- Keep all module types about the same weight, to help balance ships.
- Put all numbers in one data file (JSON or a resource), not in code. They'll be tuned later.

---

## 3. Performance architecture (required, so the comparison is fair)

- One rigid body per ship. **Don't** make each block its own physics body.
- Draw each ship once into a cached texture or image. Redraw it only when a block changes.
- Far-off ships use simplified simulation and drawing.
- Projectiles are the real load. Use pooling and a spatial grid for hit tests, and set a global projectile cap (make it a setting, and report it).
- Hit detection goes to the ship first (bounding box), then grid squares along the shot's path.
- Simulation at a fixed 30 Hz, independent of frame rate.

---

## 4. The stress test (identical in both builds)

**Ships**
- **50 ships**, 25 per side, starting about 3,000 m apart. One block = 10 m.
- Each ship is a **"station brick"** of about **300 blocks**, roughly 20 × 15. Each one has:
  - 2 reactors, 4 batteries, 6 radiators (outer edge);
  - 2 shield modules (2×2);
  - 8 thrusters plus 2 main drives;
  - 4 gyros;
  - **16 weapons**: 6 light-gun turrets, 4 heavy-gun turrets, 4 lasers, 2 missile racks;
  - 2 point-defence guns;
  - an outer ring of heavy armour, and hull for the rest.
- Use a **fixed random seed** so every run is the same.

**The fight**
- Simple AI: close to about 800 m, then circle and fire.
- Every weapon group on Auto at the nearest enemy.
- Run for **3 minutes**, or until one side is disabled.

**On-screen readout, always visible**
- FPS: current, average, and 1% low.
- Simulation time per tick (ms).
- Draw time per frame (ms).
- Ship count, block count, live projectile count, projectile cap.

**At the end**
- A summary screen with all of the above, the device model, and screen resolution.
- A button to copy it as text, so Taylor can paste both results side by side.

**Presets:** 10, 25 and 50 ships, so Taylor can find where the phone gives up.

---

## 5. Ship builder (first cut)

**Placing and editing**
- Grid area with a size limit (pretend the bay is 40 × 40).
- **Two modes only: Build and Select.**
- Place a part by dragging it from the list, or by tapping a part and then tapping the grid.
- Tapping a placed part opens a small pop-up: rotate, delete, and the part's sliders.
- Mirror toggle (left/right). Undo/redo.
- Hull fills in automatically.

**Part list**
- Category tabs, a search box, and a recent/favourites row.

**Problems**
- Marked **red on the grid**: blocked thruster, boxed-in drive, gun with no line of fire, negative power, no pod.
- Plus a warning count you can tap to see the list.
- **Warn only.** Never block saving or flying. Invalid placement (overlap, floating) is allowed and marked.

**Gun arcs** are drawn as faint coloured fans while building.

**Stats** are hidden until asked: a button opens a stats sheet (mass, thrust, turn rate, power balance, heat balance, shield HP, damage per second).

**Hangar**
- Save as named ships, with auto-saved drafts.
- A share code to copy and paste.

---

## 6. Test area

- A rectangular arena with clear walls.
- Fly any hangar ship.
- **No enemies by default.** A button spawns enemies (pick a ship from the hangar), plus a stationary target dummy.
- Everything is free here: nothing is used up or kept.

**Controls** (same as Claude's build)
- **Phone:** a near-invisible stick on the left (shows only when touched). Fire button and weapon-group buttons on the right. A tiny status strip of thin bars at the top-left for hull, power, heat and shield. Keep the top and bottom edges clear: the phone is held sideways and is only 2-3 inches tall.
- **PC:**
  - W/A/S/D to fly, Q/E to slide, Shift to boost;
  - 1/2/3 fire groups, T to lock;
  - mouse to aim;
  - all keys rebindable.

**Look**
- Clean vector: flat shapes, crisp lines.
- Near-black background. See-through, minimal panels with thin lines and one accent colour (blue #5aa9e6).
- Minimal effects. Sound effects only, all behind settings toggles.

---

## 7. Coming later (don't build; just don't block)

- **World:** five star systems t1-t5 joined by gates; large open maps.
- **Solo:** t1-3, offline. **Online:** t4 PvE, t5 PvP.
- **Salvage instead of mining:** a salvage module with a tractor beam. Cut parts out (slow) or scrap them (fast).
- **Diablo-style cargo:** the cargo blocks' layout is the inventory shape. A 2×2 module takes a 2×2 space. Fuel, ammo and scrap stack.
- **Money and materials:** credits, plus tiered scrap → Recycler → tiered parts.
- **Crew:** Pilot, Gunner, Engineer, Salvager. Small skill trees. Pods hold 1-3 or 1-5 crew. The pod sits in a bay and never auto-ejects.
- **Drone module:** AI flies your other ships. Power cost scales with the blocks controlled. Orders: Follow, Help, Defend.
- **Builder module:** projects a build area outside the ship.

---

## 8. What to hand back

1. The project, with steps to run it on PC and to install it on an Android phone (APK). Add web export too if it's easy.
2. Stress-test results from your own machine, if you can run it, using the copy-as-text format.
3. A short list of what works, what's rough, and what you'd do next.
4. Any rule above you couldn't implement as written, and what you did instead.
