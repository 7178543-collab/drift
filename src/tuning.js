// ======================= TUNING: the one table of tunable numbers (AGENTS.md standing rule)
// Plain data only: no DOM, no canvas, no camera. Rule code reads from here; it does not type numbers of its own.
// Source: ChatGPT proposals chatgpt/proposals/tuning-proposal.txt and rpg-tables.txt, approved by Taylor 2026-12-01.
// Units: distances are tiles (1 tile = 4 m), time in seconds, power in energy/s, heat in heat units, damage in part HP.
const TUNING = (() => {
  const ammo = {   // Taylor, Dec 1: every weapon that shoots something needs something to shoot. Racks hold any mix of rounds, up to a limit.
    unitMass: 0.03,                 // tonnes per round-unit; a full rack weighs more than an empty one
    emergencyPerWeapon: 100,        // old designs with guns and no rack get this much per weapon in the pod, massless, so they still shoot
    cost: { lgun: 1, hgun: 3, missile: 2, hmsl: 2, spinal: 4, bomb: 3 },  // units used per volley / shot
    // chatgpt/proposals/ammo-review.md, Taylor approved Dec 2: 100 units per occupied cell; bigger racks are tougher
    // Taylor Dec 3: "Let's double the amount of ammo in the ammo rack" (was 100/400/800)
    rack: { ammoS: { capacity: 200, hp: 20 }, ammoM: { capacity: 800, hp: 40 }, ammoL: { capacity: 1600, hp: 60 } },
    // Career and Online keep your rounds between flights; refill at the station. Sandbox starts every flight full.
    resupply: { pricePerRoundScrap: 0.01, minChargeScrap: 1, emergencyRounds: 50 }   // emergencyRounds: free top-up to this many when you can't afford the minimum charge
  };
  // Fuel (Taylor Dec 2: yes; docs/direction.md: fuel burn is linear with power). Generators and reactors burn their listed
  // PARTS fuel a second, scaled by how far they are spooled up; switched off they burn nothing. Out of fuel = no output.
  // Your ship only for now (NPC ships are fuelled by their owners). Kept per ship like ammo; refill at the Store.
  const fuel = { enabled: true, resupply: { pricePerUnitScrap: 0.01, minChargeScrap: 1, emergencyUnits: 50 } };
  const heat = {
    enabled: true,    // Heat is ON (Taylor, Dec 1). ?heat=0 turns it off in one browser for comparing.
    radiatorRateByCells: { 1: 3.0, 4: 14.0, 16: 64.0 },        // heat shed per second at full exposure and full efficiency
    internalRateByCells: { 1: 0.5, 4: 2.0 },                    // internal coolers: placeholder numbers (Taylor Dec 1: far weaker than a radiator, but safe inside the hull). ChatGPT to size.
    radiatorExposure: [0.0, 0.33, 0.66, 1.0],                  // by open sides (0 to 3+)
    batteryHeatPerEnergyByCells: { 1: 0.04, 4: 0.025, 16: 0.015 },
    batteryCapacityPerCell: 40.0,
    fuelRampUpPerSecond: 0.50, fuelRampDownPerSecond: 1.00,    // fractions of rated output per second
    stockFuelEnergyRate: 6.0, stockNuclearEnergyRate: 25.0, nuclearSpoolSeconds: 10.0, nuclearShutdownSeconds: 3.0, nuclearUnusedEnergyToHeat: 1.0,
    heatPerFuelEnergy: 0.50, heatPerPropulsionEnergy: 0.25,
    lightVolleyHeat: 3.4809414831, heavyShotHeat: 23.68096735, railShotHeat: 21.0,
    warning: 180.0, meltdown: 360.0, efficiencyAtMeltdown: 0.50, meltdownHpPerSecond: 4.0,
    // Heat sinks (chatgpt/proposals/power-cooling-trial.md, Taylor approved Dec 2): soak new surplus up to `fill` per second, give it back
    // through spare cooling at `release` per second once the ship itself is cold. By cells: 1 = sink (1x1), 4 = sinkL (2x2).
    sinkByCells: { 1: { cap: 60, fill: 8, release: 2 }, 4: { cap: 180, fill: 20, release: 6 } },
    // Heat pump (Taylor Dec 4, "powered heat dissipation, like liquid cooling"): pumps heat out from anywhere in the hull while it has power.
    // cool = heat/s shed, draw = power/s it uses while switched on (switch it off in Systems to save power). By cells: 4 = pump (2x2).
    pumpByCells: { 4: { cool: 12, draw: 6 } },
    // Taylor Dec 4 (Carson: 4 big generators cooked his ship while +53 power went unused): fuel generators only burn fuel and make heat
    // for the power the ship actually uses or stores. Spare capacity is free until you fire or boost. false = the old flat-out generators.
    fuelFollowsDemand: true
  };
  // Block on/off switches (Taylor Dec 1: "on and off for all blocks, different on/off times by strategic advantage"; ChatGPT's table, approved Dec 2).
  // up / down: seconds to spool up to Ready and back to Off (0 = instant). start: power drawn per second while spooling either way.
  // A block works only when Ready; switching off stops it at once. Electrical draw turns into heat at heatPerEnergy (1 power/s -> 0.1 heat/s).
  // The reactor keeps its own switch (heat.nuclearSpoolSeconds / nuclearShutdownSeconds). Not switchable yet: drives, thrusters, warp, batteries, forge, hangar.
  const switches = {
    heatPerEnergy: 0.1,
    blocks: {
      gen:     { up: 2, down: 1, start: 0 },   // output ramps with the spool instead
      genS:    { up: 2, down: 1, start: 0 },   // the 1x1 small generator, same switch
      shield:  { up: 2, down: 1, start: 3 }, shieldL: { up: 3, down: 1, start: 9 },
      drones:  { up: 3, down: 1, start: 2 }, rbeam:   { up: 2, down: 1, start: 1 },
      pd:      { up: 1, down: 0, start: 1 },
      radar:   { up: 1, down: 0, start: 1 }, scanner: { up: 2, down: 1, start: 1 }, jammer: { up: 2, down: 1, start: 1 },
      lgun:    { up: 1, down: 0, start: 1 }, missile: { up: 2, down: 0, start: 1 }, hmsl: { up: 2, down: 0, start: 1 },
      hgun:    { up: 3, down: 1, start: 3 }, spinal:  { up: 4, down: 1, start: 4 }, bomb: { up: 3, down: 1, start: 2 },
      miner:   { up: 2, down: 1, start: 1 }, salv:    { up: 2, down: 1, start: 1 },
      pump:    { up: 2, down: 1, start: 1 }
    }
  };
  // Per weapon: [reach, idealRange, nearSpan, farSpan, referenceWidth, widthExponent]. Spans give 20% damage at point blank, 0 at reach.
  const rangeProfiles = {
    lgun:    { reach: 360, ideal: 140, near: 175,   far: 220, width: 1.0, widthExp: 0.00 },
    hgun:    { reach: 560, ideal: 220, near: 275,   far: 340, width: 1.0, widthExp: 0.00 },
    missile: { reach: 600, ideal: 240, near: 300,   far: 360, width: 2.0, widthExp: 0.60 },
    hmsl:    { reach: 600, ideal: 240, near: 300,   far: 360, width: 2.0, widthExp: 0.60 },
    spinal:  { reach: 600, ideal: 260, near: 325,   far: 340, width: 1.0, widthExp: 0.00 },
    bomb:    { reach: 320, ideal: 140, near: 175,   far: 180, width: 4.5, widthExp: 0.75 },
    laser:   { reach: 300, ideal: 120, near: 150,   far: 180, width: 0.5, widthExp: 0.65 },   // not built yet
    torpedo: { reach: 360, ideal: 170, near: 212.5, far: 190, width: 4.5, widthExp: 0.75 }    // not built yet
  };
  const sensors = {
    strength: { cockpit: 3.75, sensors: 5.625, firectl: 6.875, scanner: 8.125 },
    maxErrorTiles: { cockpit: 24, sensors: 20, firectl: 16, scanner: 12 },
    contactRangeMultiplier: 2.0, signatureTestHullTiles: 32,
    lockRange: { cockpit: 138, sensors: 207, firectl: 253, scanner: 299 },   // Taylor Dec 2: 15% longer (was 120 / 180 / 220 / 260)
    lockRangeFraction: 1 / 3, widthRatioLimits: [0.5, 2.0]
  };
  // Flying and shooting feel (Taylor Dec 2, after tester Carson: ships drift "like a balloon in the wind"; "go A").
  const flight = {
    rcsForceMul: 2.0,      // thruster blocks push twice as hard as before: starters slide-correct at ~11 m/s² instead of ~5.4 (grip can't beat real thrust)
    autoBrakeDefault: 100, // auto-brake slider for a player who has never set it, in % (Taylor Dec 10: keep it on)
    gripDefault: 1.0,      // grip slider default: share of the side thrust that grip may use to kill sideways slide (0 = off, 1 = all of it)
    driveForceMul: 1.0,    // main drive push (acceleration) on top of the parts' own thrust; every ship, AI too
    cruiseSpeedMul: 1.0,   // the flight computer's cruise speed (there is no hard speed cap)
    spinCapMul: 1.0,       // the fastest a pilot lets the ship spin (base 2.6 rad/s at crew skill 5)
    weight: 1.0,           // every ship's mass in flight, AI too (Taylor Dec 4, test knob for Carson's "feels heavy"): 0.5 = half as heavy, twice the push per tonne, turns twice as fast
    turnHold: 1.0          // with grip on and no thrust asked: share of full thrust the computer may use to cancel the push a turn makes (0 = off; Taylor Dec 3)
  };
  // Ship tester (Taylor Dec 4): a walled test area round the race track with Raiders asleep in the far corners, plus Auto test.
  const tester = {
    margin: 700,       // tiles of open space between the race track and the walls
    fightSecs: 300,    // Auto test: a fight that runs this long is a draw
    startGap: 500,     // Auto test: tiles between you and each ladder ship at the start
    crewSkill: 5,      // Auto test: your ship flies with an even crew of this skill, so results compare across ships
    laps: 2, lapSecs: 400   // Auto test: timed laps on the track, and the most time they may take
  };
  // Salvage tractor beam (Taylor Dec 3: it whipped the wreck across when he turned)
  const salvage = { beamSwing: 0.25 };   // rad/s: how fast the held wreck swings round to your nose when you turn
  // Taylor Dec 3 (option 2): the escape pod's battery runs its little thrusters. Air (300 s) is how long you live; the battery is how much you can steer.
  // The gyro is free, so a flat pod can still turn, it just can't push. Each Pod battery mod adds HELM batt.store (30).
  // 0.4: autopilot gets home on 2-3 of the base 12; 12 charge = 30 s of one thruster flat out.
  // Taylor Dec 3 pod rework: "Empty pod should have 24 battery, 4 smaller thrusters at each corner that fire in two directions and a warp drive"
  const pod = { store: 24, thrusterDraw: 0.4,   // store: built-in charge of the pod frame (only once ejected); thrusterDraw: charge per second per pod thruster at full
    // Taylor Dec 3 ("1 for sure. Maybe 2 as well"): away from a station a rescue beacon calls a tug; or jump home on the pod battery.
    rescueTime: 120, rescueFee: 10,   // seconds until the tug arrives (air lasts 300); scrap it charges, if you have it
    jumpCharge: 30, jumpCost: 8,   // the ejected pod's warp home: seconds to charge (its thrusters are off meanwhile), battery it uses
    hitSetback: 5,   // Taylor Dec 3: a hit sets the warp charge back this many seconds (it used to break it)
    // the pod's warp used by the whole ship (pod aboard): slow, so a real warp module is worth having
    shipWarpCharge: 60, shipWarpCost: 40, chargeSpeedCap: 40 };   // seconds to charge, battery it uses, m/s top speed while charging (weapons are off too)
  // Race track (Taylor Dec 3: "Build a race track. I like laguna seca"). scale: times life size; width in tiles (1 tile = 4 m).
  // driver*: the race autopilot. Grip/brake: share of the ship's side and reverse thrust it plans on; look: seconds of track ahead it aims at.
  const race = { scale: 1.5, width: 32, driverGrip: 0.8, driverBrake: 0.8, driverLook: 0.5 };
  const weapons = {
    burstSpread: 0.95      // a burst's rounds spread over this share of the reload (was 0.6): the light gun becomes a near-steady stream, same rounds a second
  };
  // Crew progression (direction.md section 17). XP to reach level L from 1 is 250(L-1) + 90(L-1)^2.
  const rpg = {
    maxLevel: 30, xpLinear: 250, xpQuadratic: 90,
    pilotShare: 0.40,                                   // of credited gunner and engineer direct XP
    pointLevels: [5, 10, 15, 20, 25, 30],               // one skill point at each, per tree
    rankILevel: 5, rankICost: 1, rankIILevel: 15, rankIICost: 2,
    bonusCap: 0.25,                                     // positive bonus cap per stat, skills and base combined
    respecFraction: 0.33,                               // of the tree's current XP, rounded down
    baseBonusPerLevel: {                                // per level above 1
      pilot:    { 'fly.turn': 0.0020, 'fly.brake': 0.0020 },
      gunner:   { aim: 0.0020, reload: 0.0015 },
      engineer: { cooling: 0.0020 }
    },
    commandCaps: [                                      // at pilot level: owned drones, wing ships incl. player, stored hangar ships
      { level: 1, drones: 0, wing: 1, hangar: 2 }, { level: 5, drones: 1, wing: 1, hangar: 2 },
      { level: 10, drones: 1, wing: 2, hangar: 3 }, { level: 15, drones: 2, wing: 3, hangar: 4 },
      { level: 20, drones: 2, wing: 4, hangar: 5 }, { level: 25, drones: 3, wing: 4, hangar: 6 },
      { level: 30, drones: 4, wing: 4, hangar: 8 }
    ],
    xpAwards: {                                         // [tree, xp, max per instance]
      flightSegment: ['pilot', 100, 1], warpLeg: ['pilot', 120, 1], dockTurnIn: ['pilot', 120, 1], commandObjective: ['pilot', 160, 1],
      combatBlock: ['gunner', 300, 2], encounterResolution: ['gunner', 200, 1],
      systemsBlock: ['engineer', 150, 2], supportMilestone: ['engineer', 150, 2]
    }
  };
  // Taylor Dec 3: "I want a 1*1 generator in general. Right now it's just solar." A small fuel generator, about a quarter of the big one.
  const smallGen = { gen: 1.5, fuel: 0.025, mass: 5 };   // power per tick, fuel per tick, tonnes (the 2x2 Fuel generator: 6, 0.1, 15)
  // Heat-seeking missile + flares (Taylor Dec 4; Carson: "missiles that track heat, so if you get out-manoeuvred you get hurt for it").
  // Fire and forget: no lock. Its seeker chases the hottest thing in front of it. A ship's heat signature = heat made per second x sigPerHeatRate
  // + heat it holds. It notices a ship within seekBase + seekPerSig x signature tiles (up to seekMax), so a cold ship can slip it.
  // Flares (the Flare launcher part): popped automatically when a heat-seeker homes on you within flarePopRange; each burns at flareHeat for
  // flareLife seconds and drifts away, pulling seekers onto it. flarePer flares per launcher each flight (refilled at the station).
  const seeker = { seekBase: 80, seekPerSig: 1.4, seekMax: 450, cone: 1.0, sigPerHeatRate: 6, decoyedAt: 3,
    flarePer: 3, flareHeat: 400, flareLife: 4, flareCooldown: 1.5, flarePopRange: 160 };
  // Bullet look (Taylor Dec 4: zooming in made bullets look smaller). Sizes in tiles, so they grow with the zoom;
  // the old fixed pixel sizes stay as the minimum when zoomed out.
  // Autopilot (Taylor Dec 4: Follow vs the Raider ran both ships up to ~700 m/s). matchK: share of the target's velocity
  // the autopilot adds to its own chase. 1 = match them fully (the runaway), 0 = ignore how they move.
  const autopilot = { matchK: 0.5 };
  const tracers = { gunLen: 1.5, gunW: 0.25, hgunLen: 2.5, hgunW: 0.5, missile: 0.5 };
  return { ammo, fuel, tester, flight, race, weapons, salvage, pod, heat, switches, rangeProfiles, sensors, rpg, smallGen, seeker, tracers, autopilot };
})();
