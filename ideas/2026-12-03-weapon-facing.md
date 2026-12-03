# Weapon facing and line of fire: proposal (2026-12-03)

Taylor, after seeing the Hornet: "I thought guns couldn't or shouldn't shoot through or over your own ship. Most of the missiles on the Hornet face the back of another missile. Also now that I think of it all guns shoot all the time no matter what way you're facing." Asked for: "Write it up first."

**Decided (Taylor, Dec 3):** "B. 2 shoot straight. 3 I don't think they should have a cone. 4 only the guns that bear." Built as: a gun fires wherever its straight line to the target clears your own ship, with no arc or cone. Missiles shoot straight out of their open side, then home. Only the guns that bear fire. See HANDOFF for the results.

## How it works today

- **Shipyard check:** a light gun, missile rack or heavy gun passes if any one of its cells has a clear line **up, down or forward**. So a missile rack with another rack in front of it passes, as long as its top or bottom is open. Only the railgun has a facing (turn it with R), and nothing may sit in its line.
- **Firing with a lock (tap the group):** light and heavy guns are turrets that fire at anything within **137° either side of the nose**: everything except a 86° wedge behind you. Missiles have no arc at all: they launch at the target wherever it is.
- **Hold-to-aim shots:** no arc for anything. You can aim straight behind you.
- **Your own hull never blocks a shot.** Rounds and missiles start at the gun and pass through your own ship.
- **Railgun:** already does it properly: it fires only the way it faces, and only if its line is clear.

## What changes if your own hull blocks the shot

I cast a line from every gun and rack on the 15 current ships in every direction (2° steps) and counted the directions where the line leaves the ship without crossing another cell of it.

| Ship | Weapons | Can fire dead ahead | Can fire dead astern | Share of all directions clear | Share of the forward ±60° clear |
|---|---|---|---|---|---|
| Sparrow S | 2 light guns | 2 | 0 | 25% | 74% |
| Shrike | 4 light guns | 2 | 0 | 25% | 43% |
| Mule | 2 light guns | 2 | 0 | 25% | 74% |
| Swift | 2 light guns | 2 | 0 | 25% | 74% |
| Merlin | 2 guns, 2 missiles | 2 | 0 | 25% | 43% |
| Starling | 1 light gun | 1 | 0 | 25% | 74% |
| Mole | 2 light guns | **0** | 0 | 25% | **13%** |
| Kestrel C | 4 guns, 2 missiles | 2 | 0 | 31% | 38% |
| Magpie | 2 light guns | 2 | 0 | 43% | 87% |
| Bison | 2 light guns | 2 | 0 | 43% | 87% |
| Tern | 2 light guns | 2 | 0 | 43% | 87% |
| Heron | 4 guns, 2 missiles | 2 | 0 | 29% | 38% |
| Mallet | 6 guns, 2 missiles | 2 | 2 | 27% | 25% |
| Albatross | 2 guns, 2 missiles | 2 | 0 | 34% | 50% |
| Hornet | 16 missiles | **4** | 0 | 26% | **28%** |

What that means:
- Almost nothing can shoot behind it. Getting on someone's tail becomes a real tactic, the way it is in a dogfight.
- Nose guns are fine. Guns along the sides (Shrike's shoulder guns, Mallet, Heron, Kestrel) mostly shoot sideways.
- The Mole needs its guns moved: today they sit behind other parts.
- The Hornet as built mostly fires sideways. Its stacked flank racks would need to face outward (see option A) or be cut down.

## The options

### A. Fixed facing, and your hull blocks the shot (closest to "guns shouldn't shoot through your ship")
- Every gun and rack has a facing like the railgun: forward by default, R turns it (port, starboard, back).
- It fires only at targets inside a cone around that facing: light guns ±60°, heavy guns ±45°, missiles launch inside ±45° and then home as now. The numbers would go in `TUNING`.
- The shot is also blocked if the line from the muzzle crosses your own ship.
- Hold-to-aim follows the same cone: the circle turns grey outside it, and those guns don't fire.
- The shipyard check becomes "this weapon has a clear line the way it faces", and the yard draws each weapon's cone.
- Ships want guns on more than one side, or have to turn to fight. The AI already turns toward its target.
- Most work of the three: every stock ship's weapon facings get set, and I re-check all of them.

### B. Turrets keep swinging, but only over the open side
- No facing to set. A gun covers the half of the sky its open side looks at: a top-edge gun shoots up and forward, a nose gun shoots forward.
- Your hull blocks the shot as in A.
- Less redesign work, and today's ships mostly keep working.
- The Hornet's flank racks would still fire, but only out to the side, not forward.

### C. Only stop shots passing through your own ship
- Keep today's arcs (137° for guns, none for missiles). Add only the hull block.
- Smallest change. It fixes "shooting through my ship" but not "shoots no matter which way I face".

## Recommendation
**A**, since it's what you described and it makes flying matter. It also fits the race result: the Hornet's weakness is that it can't move, and with fixed facings a ship that can't turn can't aim either.

Missile balance goes with this whichever option you pick. Missiles make no shot heat, cost half the power of a light gun, outrange it (600 against 360) and nothing can shoot them down, so a missile boat wins every duel. Under A or B, missiles that can't launch through the hull already cost the Hornet most of its racks. I'd still add a small heat cost per missile, or let point defence shoot them down, and rerun the bench.

## Questions for Taylor
1. A, B or C?
2. Should missiles also need a facing (A), or should they always launch "up" out of the hull and then turn (a vertical-launch tube)?
3. Cone sizes: are the ones above OK to start? They're tunable.
4. Should hold-to-aim outside every gun's cone fire nothing (strict), or fire only the guns that can bear (what I'd do)?

## Race track result (Dec 3, autopilot, best of 2 laps, 5.3 km)
Merlin 51.9 s · Starling 59.4 · Swift 99.4 · Shrike 99.5 · Sparrow S 102.2 · Bison 102.7 · Magpie 103.2 · Kestrel C 105.1 · Mole 105.5 · Mule 109.0 · Tern 110.3 · Mallet 112.3 · Albatross 114.4 · Heron 117.6 · **Hornet 153.7**.

The Merlin and Starling are twice as fast as the rest. They're the only ships with strong side thrust: 13 and 8 m/s² of grip, where most have 2 to 4. So corners decide the lap, not top speed. The Hornet has the weakest grip of all (1.3) and is the heaviest shuttle.
