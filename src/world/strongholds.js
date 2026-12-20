// Highcrown and Lumenfall: the plan of the two faction cities (walls, streets, buildings, curiosities) and what is solid.
// How they look: render/strongholds.js. Who lives there: quests/people.js. Who guards them: enemies/guards.js.
import { curtain, insideWard, wardPlots } from './wards.js';
import { FACTIONS } from './front.js';

// Only the old square mirrors Highcrown. The districts beyond use separate ground plans.
// [kind, x, front edge y, width, height, sign]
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
export const GATE_HALF = 92,
  WALL_UP = 74;

export const strongholds = ['sun', 'moon'].map((side) => {
  const { x, y, name } = FACTIONS[side].hold,
    m = side === 'sun' ? 1 : -1,
    { walls, towers, gates } = curtain(side, x, y);
  const buildings = PLOTS.map(([kind, bx, by, w, h, sign]) => ({ kind, x: x + bx * m, y: y + by, w, h, sign })),
    sights = SIGHTS.map(([kind, sx, sy, r]) => ({ kind, x: x + sx * m, y: y + sy, r }));
  if (side === 'moon') {
    // The western bastion fits into a narrow notch in the Gloamspine.
    for (let i = buildings.length - 1; i >= 0; i--) if (buildings[i].x < x - 835) buildings.splice(i, 1);
    for (let i = sights.length - 1; i >= 0; i--) if (sights[i].x < x - 850) sights.splice(i, 1);
  }
  buildings.push(...wardPlots(side, x, y));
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
    gates,
    // A place given as in PLOTS, on the map.
    at: (px, py) => ({ x: x + px * m, y: y + py }),
  };
});
export const strongholdOf = (side) => strongholds[side === 'sun' ? 0 : 1];
export const strongholdAt = (x, y, pad = 0) => strongholds.find((s) => insideWard(s.side, x - s.x, y - s.y, pad));
// What you bump into. Buildings are as deep as they are drawn high, so nobody stands behind a roof.
export const strongholdSolids = strongholds.flatMap((s) => [
  ...s.buildings.map((b) => ({ x: b.x - b.w / 2, y: b.y - b.h + 8, w: b.w, h: b.h - 4 })),
  ...s.walls.flatMap((w) => [0, WALL_UP / 2, WALL_UP - 8].map((up) => ({ ...w, y: w.y - up, y2: w.y2 - up }))),
  ...s.towers.map((t) => ({ x: t.x - 34, y: t.y - 66, w: 68, h: 82 })),
  ...s.sights.filter((o) => o.r).map(({ x, y, r }) => ({ x, y, r })),
]);
