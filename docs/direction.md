# DRIFT: design direction (agreed 2026-11-29)

These decisions came out of design talks between Taylor and Claude. They change the core of the game and take priority over older notes.

## 1. Everything is built from components
- The devs make only the **core components**. Every weapon, module and ship is built by players from those components, and variety comes from how they're combined.
- There's no "small gun" or "big gun". There are **three sizes of weapon-design grid** (working guess: 4×4, 8×8, 16×16; still to be decided).
  - **Railgun:** one long barrel, one heavy slug in the magazine, lots of capacitors.
  - **Gatling:** 50 short barrels with small rounds.
  - **Missile:** tube, motor, warhead and guidance, each sized however the player likes.
- Damage, range, rate of fire and heat are **never typed in**. They're calculated from the components through physics laws. For example, shell damage comes from shell mass and speed, and speed comes from barrel length plus propellant or coils.
- A finished design is **compiled once into a stat block**, and combat only reads that block. Nothing is simulated per barrel.
- Players get **stock blueprints** (today's light gun, heavy gun and railgun) so nobody has to design anything before their first fight.
- Designs are **secret**. Enemies learn your stats by scanning or by taking hits. Blueprints can be sold, but selling one reveals the design.

## 2. Size is the balance currency, bottom up
- Volume sets mass, slots and power. **Surface area sets cooling.**
- Big parts are more efficient for their volume but run hot, turn slowly and are easy to hit. Small parts cool well and dodge well but hit weakly.
- Balancing happens once, on about 15 core components. Everything built from them inherits it.
- Laws to write down before anything is built: damage, heat, cooling, power, mass, and **recoil**. Recoil pushes your own ship, which ties weapons into the thrusters.
  - **Decided (Taylor, 2026-11-30):** no recoil in play ("I don't think most space games have recoil"). The law still gives each round's momentum for reference; the duel has it switched off (RECOIL_ON).

## 3. AI modules: followers and drones
- To control anything remotely you need a **transmitter on the controlling ship and a receiver on the drone**. Jammers can cut the link, and the relay can be targeted.
- Control is limited by **bandwidth, not drone count**. Bigger drones cost more bandwidth. This keeps people from running huge AFK fleets.
- Drones follow **set orders**: follow, guard, mine, attack my target, return. Each also has a lost-signal setting: hold, come home, or self-destruct. Players don't program them.
- Drones are built in the same shipyard on very small hulls. A comms or drone-operator crew station is possible.

## 4. Random events and AFK play
- **Threats scale with zone risk.**
  - Low-risk zones: **scavengers** who steal cargo one item at a time.
  - High-risk zones: **pirates** who will kill a ship left unattended.
- **Active play is worth more than AFK.** Rewards need someone at the controls, for example a drifting hull full of refined ore that floats away in about 60 s and needs a tractor or hitch to recover.
- Fairness rules:
  - A warning comes before any danger (contact on scanner, then 30–60 s).
  - **Decided (Taylor, 2026-11-29):** an eligibility check every 15 minutes of deployed play, with a 75% chance of an event, so about one event every 20 minutes. Only one event can be active at a time, and missed events don't queue up.
  - Nothing deadly happens in safe space.
  - Escape pods protect crew.
- Every event is **one row in a table**: trigger, zone risk, chance, response window, what counts as a response, reward or loss. Adding an event means adding a row, not code.
- **Still to decide:** how much AFK play earns compared with active play (for example half, or close to nothing).

## Build order
1. Write the laws and the component list on paper, and get Taylor to agree them.
2. Change the part data so the current light gun, heavy gun and railgun become compiled stock designs. They should play exactly the same as before; this proves the pipeline.
3. Build the weapon designer at three sizes and test railgun against Gatling in the duel.
4. Apply the same approach to drives, reactors and other modules.
5. Then drones and the event table.
6. A full architecture rebuild (server plus client) happens when multiplayer starts, not before.

The current prototype is **refactored, not restarted**. The shipyard grid, flight, crew, rendering and tests all carry over.
- 2026-11-30 (Taylor): painting cells is tedious on a phone. Gun and module design is done with sliders by default; cell painting is an Advanced option.
- 2026-11-30 (Taylor): block hulls. A ship is hull blocks in any shape; parts sit on blocks; empty blocks are hull. No slot budget; the yard size only bounds the build area. Mirror placing is on by default. One-way thrusters at 24.75 vs 22 all ways: approved.
