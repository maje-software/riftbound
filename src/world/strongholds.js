// Dawnhold and Veilspire: the plan of the two faction cities (walls, streets, buildings, curiosities) and what is solid.
// How they look: render/strongholds.js. Who lives there: quests/people.js. Who guards them: enemies/guards.js.
import { FACTIONS, HOLD_R } from './front.js';

// Everything is written down once, for Dawnhold, relative to the middle of the plaza. Veilspire is its mirror image with its
// own buildings on the same plots. [kind, x, front edge y, width, height, sign]
const PLOTS = [
  ['keep', -70, -400, 400, 360],
  ['temple', -560, -330, 250, 270],
  ['library', -440, -78, 190, 160, 'LIBRARY'],
  ['barracks', -790, -82, 250, 150, 'BARRACKS'],
  ['house', -337, -845, 130, 125],
  ['townhouse', -190, -905, 120, 150],
  ['house', -30, -890, 130, 130],
  ['towerhouse', 120, -870, 110, 160],
  ['tower', 265, -760, 90, 190],
  ['house', -520, -740, 130, 125],
  ['townhouse', -660, -640, 125, 150],
  ['tower', -786, -440, 90, 190],
  ['smithy', 395, -80, 160, 140, 'FORGE'],
  ['stables', 620, -80, 240, 140, 'STABLES'],
  ['house', 820, -84, 130, 122],
  ['house', 965, -90, 100, 112],
  ['house', 590, -310, 120, 120],
  ['manor', 735, -330, 150, 140],
  ['hall', 890, -250, 150, 150, 'GUILDHALL'],
  ['house', 790, -480, 120, 116],
  ['stall', 270, 175, 108, 70],
  ['stall', 410, 175, 108, 70],
  ['stall', 550, 175, 108, 70],
  ['stall', 270, 330, 108, 70],
  ['stall', 410, 330, 108, 70],
  ['stall', 550, 330, 108, 70],
  ['bank', 740, 250, 200, 160, 'COUNTING HOUSE'],
  ['towerhouse', 900, 400, 110, 160],
  ['house', 745, 450, 130, 124],
  ['house', 800, 610, 120, 116],
  ['townhouse', 640, 690, 130, 150],
  ['house', 500, 850, 130, 124],
  ['granary', 330, 900, 140, 120],
  ['tavern', 200, 620, 230, 180, 'TAVERN'],
  ['house', 170, 880, 120, 116],
  ['alchemist', -240, 264, 150, 140, 'ELIXIRS'],
  ['house', -180, 450, 130, 122],
  ['house', -900, 240, 120, 118],
  ['house', -760, 250, 130, 122],
  ['townhouse', -905, 430, 125, 150],
  ['barracks', -720, 560, 210, 140, 'ARMOURY'],
  ['house', -585, 720, 130, 122],
  ['towerhouse', -445, 850, 110, 160],
  ['house', -300, 915, 130, 124],
  ['windmill', -140, 870, 100, 170],
];
// Things without a door: [kind, x, y, radius that is solid].
const SIGHTS = [
  ['statue', -150, -170, 34],
  ['fountain', 150, 215 - 360, 46],
  ['well', -620, 160, 22],
  ['pond', -340, 600, 92],
  ['ring', -480, 290, 0], // the sparring ring
  ['graves', -850, -330, 0],
  ['garden', 380, -580, 0],
  ['paddock', 930, 150, 0],
  ['gallows', -905, 60, 0],
  ['wagon', 420, 480, 26],
  ['crates', 640, 320, 20],
  ['tree', -205, 600, 12],
  ['tree', -430, 700, 12],
  ['tree', -240, 740, 12],
  ['tree', 320, -640, 12],
  ['tree', 430, -556, 12],
  ['tree', 400, -660, 12],
  ['tree', -400, -560, 12],
  ['tree', 520, 590, 12],
];
const GATE_ANGLES = [0, Math.PI / 2, Math.PI, -Math.PI / 4];
export const GATE_HALF = 92,
  WALL_UP = 74;

export const strongholds = ['sun', 'moon'].map((side) => {
  const { x, y, name } = FACTIONS[side].hold,
    m = side === 'sun' ? 1 : -1,
    angles = GATE_ANGLES.map((a) => (m === 1 ? a : Math.PI - a)).map((a) => Math.atan2(Math.sin(a), Math.cos(a))),
    order = [...angles].sort((a, b) => a - b),
    gap = Math.asin(GATE_HALF / HOLD_R) + 0.018,
    walls = [],
    towers = [];
  order.forEach((a, k) => {
    const from = a + gap,
      to = (k === order.length - 1 ? order[0] + Math.PI * 2 : order[k + 1]) - gap,
      n = Math.max(4, Math.round((to - from) / 0.1)),
      point = (i) => ({
        x: x + Math.cos(from + ((to - from) * i) / n) * HOLD_R,
        y: y + Math.sin(from + ((to - from) * i) / n) * HOLD_R,
      });
    for (let i = 0; i < n; i++) walls.push({ ...point(i), x2: point(i + 1).x, y2: point(i + 1).y, r: 16 });
    towers.push({ ...point(0), gate: true }, { ...point(n), gate: true });
    for (let i = 5; i < n - 3; i += 5) towers.push(point(i));
  });
  const buildings = PLOTS.map(([kind, bx, by, w, h, sign]) => ({ kind, x: x + bx * m, y: y + by, w, h, sign })),
    sights = SIGHTS.map(([kind, sx, sy, r]) => ({ kind, x: x + sx * m, y: y + sy, r }));
  return {
    side,
    name,
    x,
    y,
    m,
    walls,
    towers,
    buildings,
    sights,
    gates: angles.map((a) => ({ a, x: x + Math.cos(a) * HOLD_R, y: y + Math.sin(a) * HOLD_R })),
    // A place given as in PLOTS, on the map.
    at: (px, py) => ({ x: x + px * m, y: y + py }),
  };
});
export const strongholdOf = (side) => strongholds[side === 'sun' ? 0 : 1];
export const strongholdAt = (x, y, pad = 0) => strongholds.find((s) => Math.hypot(x - s.x, y - s.y) < HOLD_R + pad);
// What you bump into. Buildings are as deep as they are drawn high, so nobody stands behind a roof.
export const strongholdSolids = strongholds.flatMap((s) => [
  ...s.buildings.map((b) => ({ x: b.x - b.w / 2, y: b.y - b.h + 8, w: b.w, h: b.h - 4 })),
  ...s.walls.flatMap((w) => [0, WALL_UP / 2, WALL_UP - 8].map((up) => ({ ...w, y: w.y - up, y2: w.y2 - up }))),
  ...s.towers.map((t) => ({ x: t.x - 34, y: t.y - 66, w: 68, h: 82 })),
  ...s.sights.filter((o) => o.r).map(({ x, y, r }) => ({ x, y, r })),
]);
