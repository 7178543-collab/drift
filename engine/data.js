// Salvage Space: every tunable number lives here. Rules code reads this; it never hard-codes balance.
// Units: 1 block = 10 m. Time in seconds. Sim runs at TUNING.tickRate.

export const TUNING = {
  tickRate: 30,
  block: 10,                       // metres per grid square
  tierScale: [1, 2, 3, 9, 10],     // t1..t5 power curve (Taylor: "1, 2, 3 then 9, 10")
  // flight
  assistBrake: 0.6,                // fraction of max thrust the auto-brake may use
  speedLimit: 600,                 // m/s flight-assist cap (warp ignores it)
  angDamp: 0.9,                    // gyro hold strength when no turn input (0..1)
  // heat
  heatPerBlock: 40,                // heat capacity per block
  hullCooling: 0.02,               // heat/s each exposed block sheds on its own
  overheatSlow: 0.5,               // weapon rate & thrust multiplier when over 100% heat
  // shields
  shieldBaseDist: 2,               // blocks from hull
  shieldRestDelay: 4,              // s with no hits before a broken shield recharges
  // damage matrix: attacker kind -> target class multiplier
  dmgMult: {
    kinetic: { shield: 0.5, armor: 1.25, other: 1 },
    laser:   { shield: 2.0, armor: 0.5,  other: 1 },
    missile: { shield: 1.0, armor: 1.0,  other: 1 },
    blast:   { shield: 0.0, armor: 0.75, other: 1 },
  },
  // warp
  warpChargeMax: 100,
  warpHitDrain: 0.5,               // charge lost per point of hull damage taken
  warpAccel: 900,                  // m/s^2 while warping
  warpBrake: 1500,
  warpCut: 20000,                  // m from centre where warp drops out (system edge)
  // projectiles
  projectileCap: 3000,
  missileTurn: 3.0,                // rad/s
  pdChance: 0.25,                  // chance per point-defence shot to kill a missile
  // fuel & ammo
  fuelPerThrust: 0.0000003,         // fuel units per newton-second
  // AI
  aiEngage: 800,                   // m: desired fighting distance for the simple AI
};

// Part catalogue. size [w,h] in blocks (w along ship's nose axis). hp per part at t1.
// mass in tonnes. Most modules weigh about the same (Taylor 6.12) so layouts balance.
// cls: damage class for the dmgMult table. cat: builder tab.
export const PARTS = {
  hull:      { name: 'Hull',            cat: 'Hull',    size: [1,1], hp: 20,  mass: 1,  cls: 'other' },
  armorL:    { name: 'Light armour',    cat: 'Hull',    size: [1,1], hp: 80,  mass: 2,  cls: 'armor' },
  armorH:    { name: 'Heavy armour',    cat: 'Hull',    size: [1,1], hp: 200, mass: 6,  cls: 'armor' },
  pod:       { name: 'Pod (1-3 crew)',  cat: 'Core',    size: [1,1], hp: 60,  mass: 4,  cls: 'other', pod: true },
  podL:      { name: 'Pod (1-5 crew)',  cat: 'Core',    size: [2,2], hp: 160, mass: 12, cls: 'other', pod: true },
  reactor:   { name: 'Reactor',         cat: 'Power',   size: [1,1], hp: 50,  mass: 4,  cls: 'other', power: 30, heat: 3 },
  generator: { name: 'Generator',       cat: 'Power',   size: [1,1], hp: 50,  mass: 4,  cls: 'other', power: 25, heat: 4, fuelUse: 0.02 },
  solar:     { name: 'Solar panel',     cat: 'Power',   size: [1,1], hp: 15,  mass: 4,  cls: 'other', power: 4, needsOpen: true },
  battery:   { name: 'Battery',         cat: 'Power',   size: [1,1], hp: 25,  mass: 4,  cls: 'other', store: 400, rate: 60 },
  radP:      { name: 'Radiator',        cat: 'Heat',    size: [1,1], hp: 30,  mass: 4,  cls: 'other', cool: 6 },
  radA:      { name: 'Powered radiator',cat: 'Heat',    size: [1,1], hp: 30,  mass: 4,  cls: 'other', cool: 14, draw: 6 },
  thruster:  { name: 'Thruster',        cat: 'Engines', size: [1,1], hp: 40,  mass: 4,  cls: 'other', thrust: 300000 },
  drive:     { name: 'Main drive',      cat: 'Engines', size: [1,1], hp: 60,  mass: 4,  cls: 'other', thrust: 1100000, heat: 2, mainDrive: true },
  gyro:      { name: 'Gyro',            cat: 'Engines', size: [1,1], hp: 40,  mass: 4,  cls: 'other', torque: 3e7 },
  fuel:      { name: 'Fuel tank',       cat: 'Supply',  size: [1,1], hp: 15,  mass: 4,  cls: 'other', fuelCap: 100 },
  ammo:      { name: 'Ammo rack',       cat: 'Supply',  size: [1,1], hp: 25,  mass: 4,  cls: 'other', ammoCap: 400 },
  shield:    { name: 'Shield 1x1',      cat: 'Defence', size: [1,1], hp: 40,  mass: 4,  cls: 'other', shieldHp: 150, regen: 12, draw: 8 },
  shieldL:   { name: 'Shield 2x2',      cat: 'Defence', size: [2,2], hp: 140, mass: 16, cls: 'other', shieldHp: 700, regen: 45, draw: 28 },
  warp:      { name: 'Warp drive',      cat: 'Utility', size: [1,1], hp: 50,  mass: 4,  cls: 'other', warpRate: 10, draw: 10 },
  antiwarp:  { name: 'Warp blocker',    cat: 'Utility', size: [1,1], hp: 50,  mass: 4,  cls: 'other', antiWarp: 3, range: 2500, draw: 12 },
  gunL:      { name: 'Light gun',       cat: 'Weapons', size: [1,1], hp: 40,  mass: 4,  cls: 'other', weapon: 'gunL' },
  gunH:      { name: 'Heavy gun',       cat: 'Weapons', size: [1,1], hp: 60,  mass: 4,  cls: 'other', weapon: 'gunH' },
  gunF:      { name: 'Fixed cannon',    cat: 'Weapons', size: [1,1], hp: 60,  mass: 4,  cls: 'other', weapon: 'gunF' },
  rail:      { name: 'Spinal railgun',  cat: 'Weapons', size: [3,1], hp: 150, mass: 12, cls: 'other', weapon: 'rail' },
  laser:     { name: 'Laser',           cat: 'Weapons', size: [1,1], hp: 40,  mass: 4,  cls: 'other', weapon: 'laser' },
  missile:   { name: 'Missile rack',    cat: 'Weapons', size: [1,1], hp: 40,  mass: 4,  cls: 'other', weapon: 'missile' },
  pd:        { name: 'Point defence',   cat: 'Weapons', size: [1,1], hp: 30,  mass: 4,  cls: 'other', weapon: 'pd' },
};

// Weapon bases at t1, all sliders centred. dps is the anchor: sliders move the shape, not the total.
// turret: rotates; fixed weapons fire along the part's facing only.
export const WEAPONS = {
  gunL:    { kind: 'kinetic', turret: true,  dps: 24,  range: 900,  speed: 900,  rate: 6,   heatPerShot: 0.5, ammoPerShot: 1, spread: 0.02 },
  gunH:    { kind: 'kinetic', turret: true,  dps: 40,  range: 1200, speed: 800,  rate: 1.5, heatPerShot: 3,   ammoPerShot: 2, spread: 0.01 },
  gunF:    { kind: 'kinetic', turret: false, dps: 60,  range: 1300, speed: 1000, rate: 1.5, heatPerShot: 3,   ammoPerShot: 2, spread: 0.005 },
  rail:    { kind: 'kinetic', turret: false, dps: 110, range: 2500, speed: 3000, rate: 0.3, heatPerShot: 30,  ammoPerShot: 5, spread: 0.001 },
  laser:   { kind: 'laser',   turret: true,  dps: 30,  range: 800,  focus: 400,  rate: 0,   heatPerSec: 6,    powerPerSec: 8 },
  missile: { kind: 'missile', turret: true,  dps: 35,  range: 2000, speed: 350,  rate: 0.5, heatPerShot: 2,   ammoPerShot: 5, blast: 3 },
  pd:      { kind: 'pd',      turret: true,  dps: 0,   range: 400,  rate: 4,     heatPerShot: 0.3, powerPerShot: 1 },
};

// Sliders: each trades two stats; value -1..+1, 0 = centred.
export const SLIDERS = {
  weapon: [
    { key: 'rangeDmg', label: ['Damage', 'Range'] },
    { key: 'heatRate', label: ['Cool', 'Fast fire'] },
    { key: 'burstAcc', label: ['Accurate', 'Big burst'] },
  ],
  laser: [
    { key: 'rangeDmg', label: ['Damage', 'Range'] },
    { key: 'focus', label: ['Close focus', 'Far focus'] },
  ],
  shield: [{ key: 'distHp', label: ['Strong, close', 'Wide, thin'] }],
};

export const CATEGORIES = ['Hull', 'Core', 'Power', 'Heat', 'Engines', 'Supply', 'Defence', 'Weapons', 'Utility'];
