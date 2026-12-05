// Stock designs and templates. Plain data, built by small helpers.

const P = (t, x, y, r = 0, extra = {}) => ({ t, x, y, r, tier: 1, s: {}, g: 1, ...extra });

// The stress-test ship (spec shared with ChatGPT's Godot build): ~300 blocks, 20 x 15.
export function stationBrick() {
  const W = 20, H = 15, parts = [], used = new Set();
  const put = (t, x, y, r = 0, extra) => { parts.push(P(t, x, y, r, extra)); used.add(x + ',' + y); };
  // engines
  put('drive', 0, 6, 0); put('drive', 0, 8, 0);
  put('thruster', 0, 3, 0); put('thruster', 0, 11, 0);
  put('thruster', 19, 2, 2); put('thruster', 19, 12, 2);
  put('thruster', 5, 0, 1); put('thruster', 14, 0, 1);
  put('thruster', 5, 14, 3); put('thruster', 14, 14, 3);
  // weapons on the edges so they can see out
  for (const y of [0, 14]) {
    for (const x of [3, 9, 16]) put('gunL', x, y, 0, { g: 1 });
    for (const x of [6, 12]) put('gunH', x, y, 0, { g: 2 });
    put('laser', 18, y, 0, { g: 2 });
    put('pd', 10, y, 0, { g: 3 });
    for (const x of [2, 8, 13]) put('radP', x, y);
  }
  put('laser', 19, 4, 0, { g: 2 }); put('laser', 19, 10, 0, { g: 2 });
  put('missile', 19, 6, 0, { g: 3 }); put('missile', 19, 8, 0, { g: 3 });
  // outer ring of heavy armour wherever free
  for (let x = 0; x < W; x++) for (let y = 0; y < H; y++) {
    const edge = x === 0 || y === 0 || x === W - 1 || y === H - 1;
    if (edge && !used.has(x + ',' + y)) put('armorH', x, y);
  }
  // core (interior squares not listed here fill with hull automatically)
  put('pod', 9, 7);
  put('reactor', 8, 6); put('reactor', 8, 7); put('reactor', 8, 8);
  put('battery', 11, 6); put('battery', 11, 7); put('battery', 11, 8); put('battery', 12, 7);
  put('shieldL', 5, 5); put('shieldL', 5, 8);
  put('gyro', 14, 5); put('gyro', 14, 9); put('gyro', 3, 4); put('gyro', 3, 10);
  put('fuel', 13, 3); put('fuel', 13, 11);
  put('ammo', 6, 3); put('ammo', 6, 11); put('ammo', 10, 3); put('ammo', 10, 11);
  return { name: 'Station brick', parts, stock: true };
}

export function starterFighter() {
  return {
    name: 'Sparrow', stock: true, parts: [
      P('pod', 3, 2), P('reactor', 2, 2), P('battery', 2, 1), P('fuel', 2, 3),
      P('ammo', 3, 1), P('radP', 3, 0), P('radP', 3, 4), P('shield', 3, 3),
      P('gyro', 4, 2), P('gunL', 5, 1, 0, { g: 1 }), P('gunL', 5, 3, 0, { g: 1 }), P('gunF', 5, 2, 0, { g: 2 }),
      P('armorL', 4, 1), P('armorL', 4, 3),
      P('drive', 1, 2, 0), P('thruster', 1, 1, 0), P('thruster', 1, 3, 0),
      P('thruster', 2, 0, 1), P('thruster', 2, 4, 3), P('thruster', 4, 0, 1), P('thruster', 4, 4, 3),
      P('thruster', 5, 0, 2), P('thruster', 5, 4, 2),
    ],
  };
}

export function raider() {
  return {
    name: 'Raider', stock: true, parts: [
      P('pod', 2, 2), P('reactor', 2, 1), P('battery', 2, 3), P('fuel', 1, 1), P('ammo', 1, 3),
      P('gyro', 3, 2), P('gunL', 4, 1, 0, { g: 1 }), P('gunL', 4, 3, 0, { g: 1 }), P('laser', 4, 2, 0, { g: 2 }),
      P('radP', 3, 0), P('radP', 3, 4), P('armorL', 3, 1), P('armorL', 3, 3),
      P('drive', 1, 2, 0), P('thruster', 0, 1, 0), P('thruster', 0, 3, 0),
      P('thruster', 2, 0, 1), P('thruster', 2, 4, 3), P('thruster', 5, 2, 2),
    ],
  };
}

export function dummy() {
  const parts = [P('pod', 2, 2)];
  for (let x = 0; x < 5; x++) for (let y = 0; y < 5; y++) if (!(x === 2 && y === 2)) parts.push(P(x === 0 || y === 0 || x === 4 || y === 4 ? 'armorL' : 'hull', x, y));
  return { name: 'Target dummy', parts, stock: true, dummy: true };
}

export function blankTemplate() {
  return { name: 'New ship', parts: [P('pod', 0, 0)] };
}

export const STOCK = { stationBrick, starterFighter, raider, dummy };
