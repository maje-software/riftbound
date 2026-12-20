// The playable floor plans. The same room, passage and side chapel shapes drive the scene, navigation and chart.
import { OVERWORLD_WIDTH as W } from '../core/constants.js';
const rows = {
  belfry: [
    [0, -176, -853, 303, 'The Gilded Choir', 'ring'],
    [0, 303, 742, 252, 'Sexton’s Rest'],
    [1, -180, 804, 343, 'The Coral Psalter', 'ring'],
    [1, 246, -750, 266, 'Broken Organ'],
    [2, 200, -836, 309, 'Saint’s Refrain', 'ring'],
    [2, -234, 733, 289, 'Chapel of Glass'],
  ],
  warren: [
    [0, 323, 590, 231, 'The Wick Nursery', 'free'],
    [0, -262, -573, 240, 'Wax Orchard'],
    [1, -233, -588, 225, 'Dusksilk’s Loom', 'free'],
    [1, 230, 582, 225, 'The Starwell'],
    [2, -318, 603, 221, 'The Last Chrysalis', 'free'],
    [2, 234, -561, 247, 'Kestrel’s Nest'],
  ],
  mine: [
    [0, 757, -583, 265, 'North Dynamo', 'switch'],
    [0, 757, 563, 268, 'South Dynamo', 'switch'],
    [0, -471, -537, 258, 'Pressure Regulator', 'vent'],
    [0, -479, 545, 252, 'Charge Depot'],
    [1, 506, 541, 252, 'Steam Condenser', 'vent'],
    [1, -440, -575, 249, 'Firebox'],
    [1, 490, -541, 245, 'Orla’s Atelier'],
    [1, -482, 572, 248, 'Pendulum Pit'],
  ],
};
export const rooms = {
  belfry: [
    ['The Ferry Steps', 1125, 13300, 525],
    ['The Split Chime', 2325, 13300, 543],
    ['The Sunken Nave', 3545, 13300, 574],
  ],
  warren: [
    ['The Wick Cellar', 1125, 15650, 512],
    ['The Moth Gallery', 2310, 15650, 536],
    ['The Kestrel’s Orrery', 3520, 15650, 575],
  ],
  mine: [
    ['The Shear', 1200, 914, 562],
    ['The Escapement', 3300, 914, 628],
  ],
};
export const wings = {},
  passages = {};
for (const [key, spec] of Object.entries(rows)) {
  const floors = (rooms[key] = rooms[key].map(([name, x, y, r], i) => ({ name, x: W + x, y, r, i })));
  wings[key] = spec.map(([i, dx, dy, r, name, use = 'rest'], k) => ({
    x: floors[i].x + dx,
    y: floors[i].y + dy,
    name,
    r,
    i,
    k,
    use,
  }));
  passages[key] = [];
  function link(a, b, r) {
    const dx = b.x - a.x,
      dy = b.y - a.y;
    passages[key].push({ a, b, i: b.i, r, dx, dy, len: Math.hypot(dx, dy), angle: Math.atan2(dy, dx) });
  }
  for (let i = 1; i < floors.length; i++) link(floors[i - 1], floors[i], key === 'mine' ? 115 : 105);
  for (const b of wings[key]) link(floors[b.i], b, key === 'mine' ? 87 : key === 'warren' ? 84 : 102);
}

export function closed(key, stage, x, y, r = 0) {
  for (const a of rooms[key]) if (a.i <= stage && Math.hypot(x - a.x, y - a.y) < a.r - r) return false;
  for (const b of wings[key]) if (b.i <= stage && Math.hypot(x - b.x, y - b.y) < b.r - r) return false;
  for (const { a, i, dx, dy, len, r: width } of passages[key]) {
    if (i > stage) continue;
    const u = x - a.x,
      v = y - a.y,
      d = (dx * u + dy * v) / len;
    if (d > 0 && d < len && Math.abs(dx * v - dy * u) < len * (width - r)) return false;
  }
  return true;
}
export const activated = (wing, run) =>
  wing.use === 'switch' ? !!(run.power & (1 << wing.k)) : !!(run.recovered & (1 << wing.k));
export const openTo = (key, run) => (key === 'mine' ? +(run.power === 3) : run.stage);
