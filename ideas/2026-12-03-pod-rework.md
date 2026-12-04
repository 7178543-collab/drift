# Pod rework and a 1×1 generator: proposal (2026-12-03)

Taylor, going through his screenshots (a ship with four Pod battery mods, 1 problem, power flying -8): "Let's rework the pod. The pod will be just the 2*3 rectangle with 6 empty slots. Any part can go in the pod. We will make one cockpit block that is 1*2. That way I can make any style of pod."

Not built yet. Nothing pushed until Taylor says so.

## Decided (Taylor, Dec 3)
- **Pod**: one size for now, a 3 long × 2 tall frame with 6 empty slots. Everything in it ejects with it. Turn it (2 × 3) for an odd-width bay.
- **Cockpit**: a new 1 × 2 block that holds all three crew (pilot, gunner, engineer). It must sit inside the pod ("cockpit out of pod would be kinda silly"). Turn it (2 × 1) for an odd-width bay so it sits on the centre row.
- **Any part can go in the pod's other 4 slots**: guns, batteries, thrusters, tanks, the new generator, and so on. That's how you make different styles of pod.
- **Goes away**: the 1 × 1 cockpit ("it's an odd number") and the pod modules (Pod battery, sensors, gyro, fire control, pod thrusters, booster) as separate things.
- **New 1 × 1 fuel generator**, a general part you can put anywhere, the pod included. It burns from the tank like the big generator, makes about a quarter of its power and gives off a little heat. Its numbers go in `TUNING`.
- **Pod thrusters built in**: the pod frame has directional thrusters at all four corners, part of the pod itself. They don't take a slot.
- **What an empty pod frame has built in** (Taylor): a 24 battery; 4 smaller thrusters, one at each corner, each firing in two directions; and a warp drive. The thrusters and the battery only work once the pod is ejected. The warp can be used by the whole ship while the pod is aboard.
- **The pod's warp** (Taylor): jumps anywhere in the system, but takes long enough to charge that you want a real warp module on your ship.
- **The pod is part of the ship until it's destroyed or ejected** (Taylor). Aboard, its warp runs on the ship's power like any other part. Ejected, it runs on its own 24 battery. After ejecting, the pod's warp is the way home: it replaces today's Jump home button.
- **Warp modules**: jump further, maybe system to system without using gates. They're power hungry. While charging the warp: capped speed and no weapons. You can still be shot: a hit doesn't reset the warp timer, it ticks it back.
- **Ejecting**: every pod ejects with auto brake off and grip on.
- **After ejecting, make the options and the goal clear** (Taylor: "My options weren't clear. Or what I should do."). No combat helm modes in the pod (Follow, Strafe, Circle). One line saying what to do (get to Taylor's Rest before the air runs out), and plain buttons: fly home on autopilot, jump home (with its battery cost), or fly it yourself.
- **Ships**: from now on each ship is built one at a time, with Taylor.

## To work out when we build it
- Older saved designs with the current pod and its modules: convert them (pod frame + cockpit + the nearest normal parts), or mark them as older.
- The medium and large helms on corvettes and frigates: replace them with the same pod for now.
- What happens to the pod's own thrusters and air once it's ejected: they come from the parts in it.
