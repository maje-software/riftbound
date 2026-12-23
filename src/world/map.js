// Hand-placed world: landmarks, NPCs, enemies, rocks, trees, cows, altars and their start positions.
import { fieldHealth } from '../enemies/health.js';
import {
  ABYSS_BORDER,
  DUNGEON_GATE,
  MATRIARCH_DEN,
  NORTH_EXPANSION,
  ORIGINAL_WORLD_H,
  WEST_EXPANSION,
  far,
  keepTree,
  plainsBorder,
  southBorder,
} from '../core/constants.js';
import { rockRng, treeRng } from '../core/seed.js';
import { player } from '../core/state.js';
import { sowWilds } from './copses.js';
import { nearChasm } from './chasms.js';
import { rockFace, nearPath } from './scarps.js';
import { harbourGround } from './harbours.js';
import { arch, ruins, throne } from './umbrage.js';
import { citizens, cityTrader, landClear } from './city.js';

// Up to `trees`, every place is in the numbers of the first map, 4800 wide: setupMap() moves them to where they are today.
export const enemies = [
  { x: 730, y: 550, hp: 42, max: 42, r: 15, speed: 70, kind: 'stalker', hit: 0 },
  { x: 870, y: 1140, hp: 44, max: 44, r: 15, speed: 76, kind: 'prairieProwler', hit: 0, aggroRadius: 360, leashDistance: 560 },
  { x: 1080, y: 1450, hp: 44, max: 44, r: 15, speed: 74, kind: 'prairieProwler', hit: 0, aggroRadius: 360, leashDistance: 560 },
  { x: 1130, y: 370, hp: 55, max: 55, r: 17, speed: 55, kind: 'brute', hit: 0 },
  { x: 1400, y: 1030, hp: 42, max: 42, r: 15, speed: 72, kind: 'stalker', hit: 0 },
  { x: 620, y: 1190, hp: 55, max: 55, r: 17, speed: 55, kind: 'brute', hit: 0 },
  { x: 1640, y: 650, hp: 42, max: 42, r: 15, speed: 75, kind: 'stalker', hit: 0 },
  { x: 1580, y: 250, hp: 38, max: 38, r: 14, speed: 42, kind: 'archer', range: 275, shotCd: 1.6, hit: 0 },
  { x: 1810, y: 470, hp: 48, max: 48, r: 15, speed: 40, kind: 'skeletonArcher', range: 310, shotCd: 1.9, hit: 0 },
  { x: 1920, y: 1110, hp: 68, max: 68, r: 18, speed: 58, kind: 'boneguard', hit: 0 },
  { x: 760, y: 2050, hp: 82, max: 82, r: 19, speed: 48, kind: 'rareBrute', rare: true, hit: 0 },
  { x: 4080, y: 2860, hp: 62, max: 62, r: 16, speed: 62, kind: 'rareStalker', rare: true, hit: 0 },
  {
    x: 1840,
    y: 570,
    hp: 76,
    max: 76,
    r: 17,
    speed: 58,
    kind: 'cityPatrol',
    patrol: [
      { x: 1840, y: 570 },
      { x: 1940, y: 640 },
      { x: 1880, y: 760 },
      { x: 1780, y: 690 },
    ],
    patrolIndex: 0,
    hit: 0,
  },
  { x: 3740, y: 560, hp: 48, max: 48, r: 15, speed: 70, kind: 'stalker', hit: 0 },
  { x: 4010, y: 720, hp: 44, max: 44, r: 14, speed: 42, kind: 'archer', range: 290, shotCd: 1.8, hit: 0 },
  { x: 3810, y: 1850, hp: 72, max: 72, r: 18, speed: 52, kind: 'boneguard', hit: 0 },
  { x: 3970, y: 1740, hp: 48, max: 48, r: 15, speed: 75, kind: 'stalker', hit: 0 },
  { x: 870, y: 2670, hp: 46, max: 46, r: 15, speed: 68, kind: 'stalker', hit: 0 },
  { x: 1030, y: 2590, hp: 42, max: 42, r: 14, speed: 42, kind: 'skeletonArcher', range: 310, shotCd: 1.9, hit: 0 },
  { x: 4360, y: 2440, hp: 70, max: 70, r: 18, speed: 54, kind: 'boneguard', hit: 0 },
  { x: 4200, y: 2300, hp: 50, max: 50, r: 15, speed: 72, kind: 'stalker', hit: 0 },
];
export const structures = [
  // Emberfall: broad eastern city quarter with generous streets and plazas.
  { x: 2020, y: 180, w: 138, h: 96, type: 'house' },
  { x: 2310, y: 190, w: 154, h: 108, type: 'hall' },
  { x: 2630, y: 190, w: 132, h: 96, type: 'house' },
  { x: 1900, y: 440, w: 126, h: 92, type: 'house' },
  { x: 2220, y: 455, w: 150, h: 104, type: 'house' },
  { x: 2550, y: 455, w: 140, h: 100, type: 'house' },
  { x: 2860, y: 440, w: 126, h: 92, type: 'house' },
  { x: 2050, y: 740, w: 150, h: 104, type: 'house' },
  { x: 2390, y: 755, w: 174, h: 118, type: 'hall' },
  { x: 2760, y: 735, w: 142, h: 100, type: 'house' },
  { x: 2200, y: 1010, w: 130, h: 92, type: 'house' },
  { x: 2630, y: 1015, w: 150, h: 104, type: 'house' },
  // The Ashen Keep: large curtain wall, gatehouse and central keep.
  { x: 2380, y: 1390, w: 1120, h: 34, type: 'wall' },
  { x: 2380, y: 1390, w: 34, h: 1010, type: 'wall' },
  { x: 3466, y: 1390, w: 34, h: 1010, type: 'wall' },
  { x: 2380, y: 2366, w: 410, h: 34, type: 'wall' },
  { x: 3100, y: 2366, w: 400, h: 34, type: 'wall' },
  { x: 2790, y: 1590, w: 280, h: 220, type: 'keep' },
  { x: 2790, y: 2366, w: 310, h: 34, type: 'gate' },
];
export let buildingSolids;
export const npcs = [];
export const obstacles = [];
function rock(x, y, r) {
  obstacles.push({ x, y, r, type: 'rock' });
}
export const cows = [
  { x: 190, y: 340, phase: 0 },
  { x: 430, y: 520, phase: 1.4 },
  { x: 760, y: 330, phase: 2.5 },
  { x: 1040, y: 720, phase: 3.3 },
  { x: 360, y: 1120, phase: 4.1 },
  { x: 690, y: 1510, phase: 5.2 },
  { x: 1120, y: 1780, phase: 2.1 },
  { x: 180, y: 1960, phase: 0.8 },
].map((c, i) => ({
  ...c,
  homeX: c.x,
  homeY: c.y,
  goalX: c.x,
  goalY: c.y,
  roamTimer: 1 + (i % 4) * 0.7,
  speed: 18 + (i % 3) * 5,
}));
export const trees = [];
// How large a tree stands, from the radius of its trunk: its drawing, its shadow and how much it takes to fell it.
export const treeScale = (t) => 0.6 + t.r / 38;
// Takes the trees that the test picks out of the list, in one pass, and collects them. Their collision goes separately, with
// forgetTrees() in world/collision.js: whatever is placed in between still keeps clear of them.
export function fellTrees(test, gone = new Set()) {
  let kept = 0;
  for (const t of trees) {
    if (test(t)) gone.add(t);
    else trees[kept++] = t;
  }
  trees.length = kept;
  return gone;
}
// The record of a creature at its post. extra and ai take the place of the usual numbers.
export const mobAt = (kind, x, y, hp, extra, ai) => ({
  kind,
  x,
  y,
  homeX: x,
  homeY: y,
  hp: fieldHealth(hp),
  max: fieldHealth(hp),
  r: 18,
  speed: 80,
  hit: 0,
  slow: 0,
  respawn: 0,
  respawnDelay: 90,
  homePatrolIndex: 0,
  ai: {
    baseHp: hp,
    state: 'idle',
    returnX: null,
    returnY: null,
    aggroRadius: 340,
    leashDistance: 480,
    combatSpeed: 1.2,
    returnSpeed: 1.55,
    ...ai,
  },
  ...extra,
});
// The weak beasts around the places where a hero begins.
export const easyMob = (kind, x, y) =>
  mobAt(kind, x, y, 37, { r: 14, speed: 74, respawnDelay: 27 }, { aggroRadius: 185, leashDistance: 340, combatSpeed: 1.32 });
// The plains in the west: numbers of the map with the western strip (render/ground.js moves the plants south itself).
export const plainsPlants = [];
const plainsCows = [
  { x: 210, y: 380, phase: 0.2 },
  { x: 480, y: 720, phase: 1.1 },
  { x: 830, y: 460, phase: 2.4 },
  { x: 1120, y: 980, phase: 3.2 },
  { x: 330, y: 1510, phase: 4.3 },
  { x: 760, y: 2140, phase: 5.1 },
  { x: 1260, y: 2860, phase: 2.8 },
  { x: 390, y: 3220, phase: 1.8 },
  { x: 620, y: 1120, phase: 5.7 },
  { x: 1040, y: 1900, phase: 1.9 },
  { x: 180, y: 2570, phase: 3.8 },
];
const plainsProwlers = [
  [980, 1320],
  [1260, 2460],
  [430, 2650],
];
// In the numbers of the map with both strips added, before stretchMap().
const demonSpawns = [
  [1850, 260, 'demon'],
  [2250, 790, 'demon'],
  [2780, 390, 'demonArcher'],
  [3240, 880, 'demon'],
  [3710, 260, 'demon'],
  [4100, 700, 'demonArcher'],
  [4620, 360, 'demon'],
  [5050, 850, 'demon'],
  [5520, 260, 'demonArcher'],
  [5900, 720, 'demon'],
  [1450, 780, 'demon'],
  [3500, 560, 'demonArcher'],
];
// From here on, today's numbers.
export let respawnPoint;
export let startingBloodAltar;
export const sealSite = { x: 18700, y: 12940 };
export let merchant;
export let traders;
export const arena = { x: far(7750), y: far(2550), r: 535, state: 'idle', wave: 0, best: 0, wait: 0, run: 0 };
// Close enough to the ring of the Black Death to count as fighting in it.
export const inRing = (p) => Math.hypot(p.x - arena.x, p.y - arena.y) <= arena.r + 50;

// The snow mountain (drawn by render/mountain.js). Solid outline: boxes stacked from the foot to the peak.
export const mountain = { name: 'MOUNT HOARFROST', x: far(11500), y: far(2600), w: 1900, h: 1370 };
// What blocks at Mount Hoarfrost follows the outline of its picture (render/mountain.js, at 1900 x 1370): bands 46 high
// from its foot up, each from the picture's west edge to its east edge there, 12 inside it (measured on the plate).
// Seven boxes in even steps stood here before: bare snow blocked at both lower corners, as far as 400 from the rock, and
// one walked across the painted flanks. debug.walls shows them over the picture.
// prettier-ignore
const HOARFROST = [
  [-574, 394], [-576, 502], [-784, 628], [-786, 738], [-786, 754], [-842, 722], [-842, 710], [-854, 734], [-872, 750], [-842, 752],
  [-816, 758], [-758, 822], [-714, 794], [-680, 726], [-658, 690], [-544, 666], [-490, 606], [-392, 534], [-342, 520], [-312, 488],
  [-274, 320], [-246, 290], [-190, 268], [-168, 232], [-150, 176], [-130, 114], [-118, 44], [-102, -44],
];
export const mountainSolids = HOARFROST.map(([west, east], i) => ({
  x: mountain.x + west,
  y: mountain.y - 22 - 46 * (i + 1),
  w: east - west,
  h: 47,
}));
// The Matriarch's cave at the north rim of her den (drawn by encounters/matriarch.draw.js).
export const caveSolid = { x: MATRIARCH_DEN.x - 180, y: MATRIARCH_DEN.y - MATRIARCH_DEN.r - 130, w: 360, h: 115 };
// Trees and stones around the dungeon entrance [dx, dy, size]: always the same, leaving the south side open.
const gateTrees = [
    [-330, -60, 27],
    [-285, -190, 24],
    [-190, -275, 28],
    [-70, -330, 23],
    [75, -325, 27],
    [195, -270, 24],
    [290, -185, 28],
    [335, -55, 25],
    [-385, 85, 22],
    [390, 90, 23],
    [-410, -190, 26],
    [405, -205, 25],
  ],
  gateStones = [
    [-235, -90, 24],
    [240, -85, 22],
    [-150, -205, 19],
    [155, -200, 21],
    [-300, 60, 17],
    [305, 65, 18],
    [-250, 190, 14],
    [255, 195, 15],
  ];
// Within the curtain wall of the Ashen Keep.
const inKeep = (x, y) =>
  structures.some((b) => b.type === 'keep' && Math.abs(x - b.x - 140) < 590 && Math.abs(y - b.y - 305) < 620);
// Trees placed at random sometimes stood almost on one spot, their crowns piled into one: two trunks must be at least
// TREE_GAP × (their scales added) apart. The earlier one stays.
// Runs before the dungeon gate's own trees are planted, which stand close together on purpose.
const TREE_GAP = 37;
function spaceTrees() {
  const cell = 256,
    grid = new Map();
  const kept = trees.filter((t) => {
    const cx = Math.floor(t.x / cell),
      cy = Math.floor(t.y / cell);
    for (let i = cx - 1; i <= cx + 1; i++)
      for (let j = cy - 1; j <= cy + 1; j++)
        for (const o of grid.get(i * 65536 + j) || [])
          if (Math.hypot(o.x - t.x, o.y - t.y) < TREE_GAP * (treeScale(o) + treeScale(t))) return false;
    const k = cx * 65536 + cy;
    if (!grid.has(k)) grid.set(k, []);
    grid.get(k).push(t);
    return true;
  });
  trees.splice(0, trees.length, ...kept);
}
function setupGateGrounds() {
  const { x, y, clear } = DUNGEON_GATE;
  for (const list of [trees, obstacles])
    for (let i = list.length - 1; i >= 0; i--) if (Math.hypot(list[i].x - x, list[i].y - y) < clear) list.splice(i, 1);
  for (const [dx, dy, r] of gateTrees) trees.push({ x: x + dx, y: y + dy, r });
  for (const [dx, dy, r] of gateStones) rock(x + dx, y + dy, r);
}

// Place the original settlements on today's map: distances grow, but whatever is built as one piece stays in one piece.
function stretchMap() {
  const keep = { x: 4440, y: 3095 },
    town = { x: 3950, y: 1810 },
    move = (o, from = o) => {
      const dx = far(from.x) - from.x,
        dy = far(from.y) - from.y;
      for (const [kx, ky] of [
        ['x', 'y'],
        ['homeX', 'homeY'],
        ['goalX', 'goalY'],
      ])
        if (Number.isFinite(o[kx])) {
          o[kx] += dx;
          o[ky] += dy;
        }
      for (const p of o.patrol || []) {
        p.x += dx;
        p.y += dy;
      }
    };
  for (const b of structures) move(b, ['wall', 'keep', 'gate'].includes(b.type) ? keep : town);
  for (const o of [player, ...enemies, ...obstacles, ...cows, ...trees]) move(o, { x: o.x, y: o.y });
  // More herds of cows for the wider plains.
  for (const c of [...cows])
    for (const k of [1, 2, 3, 4]) {
      const x = 200 + ((c.x * 1.9 + k * 913) % (plainsBorder - 300)),
        y = ABYSS_BORDER + 400 + ((c.y * 2.3 + k * 1777) % (southBorder - ABYSS_BORDER - 900));
      if (!landClear(x, y, 40) || nearChasm(x, y, 180)) continue;
      cows.push({ ...c, ai: { ...c.ai }, x, y, homeX: x, homeY: y, goalX: x, goalY: y, phase: c.phase + k });
    }
}

// Keep a generous apron around encounters and homes. The same clearings apply to
// trunks, loose stones and camp equipment. Roads and landmarks are checked separately.
const clearings = [
  { ...DUNGEON_GATE, r: DUNGEON_GATE.clear },
  { ...MATRIARCH_DEN, r: MATRIARCH_DEN.r + 270 },
  { ...arena, r: arena.r + 200 },
  { ...arch, r: 680 },
  { ...throne, r: 1200 },
  ...ruins.map((p) => ({ ...p, r: 300 })),
  { ...sealSite, r: 560 },
  { x: far(11400), y: far(3540), r: 690 },
  ...[
    [14150, 3200],
    [16800, 5350],
    [4250, 7600],
  ].map(([x, y]) => ({ x: far(x), y: far(y), r: 720 })),
];
export function wildGround(x, y, pad) {
  if (nearChasm(x, y, pad) || rockFace(x, y, pad) || nearPath(x, y, pad) || harbourGround(x, y, pad)) return false;
  if (Math.abs(x - mountain.x) < mountain.w * 0.54 + pad && y > mountain.y - mountain.h - pad && y < mountain.y + pad + 250)
    return false;
  return !clearings.some((p) => Math.abs(x - p.x) < p.r + pad && Math.hypot(x - p.x, y - p.y) < p.r + pad);
}
// ---- The steps of setupMap(), in the order in which the map grew ----------------------------------------------------------------
function wakeFirstMobs() {
  for (const e of enemies) {
    Object.assign(e, { homeX: e.x, homeY: e.y, respawn: 0, respawnDelay: e.rare ? 45 : 9, homePatrolIndex: e.patrolIndex || 0 });
    e.max = e.hp = fieldHealth(e.max);
    e.ai = {
      state: 'idle',
      returnX: null,
      returnY: null,
      aggroRadius: e.aggroRadius || 430,
      leashDistance: e.leashDistance || 620,
      combatSpeed: 1.35,
      returnSpeed: 1.55,
    };
  }
}
// Filters a list in place: other modules hold on to it.
function keepOnly(list, test) {
  let kept = 0;
  list.forEach((o, i) => {
    if (test(o, i)) list[kept++] = o;
  });
  list.length = kept;
}
function scatterRocks() {
  for (let i = 0; i < 1560; i++) {
    const x = 80 + rockRng() * (4800 - 160),
      y = 70 + rockRng() * (ORIGINAL_WORLD_H - 140);
    if (
      Math.hypot(x - 280, y - 810) > 170 &&
      Math.hypot(x - 1080, y - 810) > 120 &&
      Math.hypot(x - 1830, y - 800) > 150 &&
      !(x > 1800 && x < 3050 && y > 100 && y < 1200) &&
      !(x > 2450 && x < 3050 && y > 1400 && y < 1880)
    )
      rock(x, y, 10 + rockRng() * 19);
  }
  keepOnly(obstacles, (_, i) => i % 2 === 0); // thinned by exactly half; twice as many are drawn from the seeded stream
}
function scatterTrees() {
  for (let i = 0; i < 2280; i++) {
    const x = 40 + treeRng() * (4800 - 80),
      y = 40 + treeRng() * (ORIGINAL_WORLD_H - 80);
    if (
      Math.hypot(x - 280, y - 810) > 150 &&
      Math.hypot(x - 1080, y - 810) > 120 &&
      Math.hypot(x - 560, y - 330) > 110 &&
      Math.hypot(x - 1510, y - 420) > 110 &&
      Math.hypot(x - 1710, y - 1220) > 120 &&
      !(x > 1800 && x < 3050 && y > 100 && y < 1200) &&
      !(x > 2300 && x < 3550 && y > 1300 && y < 2500) &&
      Math.hypot(x - 3910, y - 620) > 130 &&
      Math.hypot(x - 4250, y - 3200) > 130
    )
      trees.push({ x, y, r: 15 + treeRng() * 13 });
  }
}
// Moves everything placed so far, when the map grows by a strip on its west or its north side.
function growBy(axis, strip) {
  const keys = axis === 'x' ? ['x', 'homeX', 'goalX'] : ['y', 'homeY', 'goalY'];
  for (const o of [player, ...enemies, ...structures, ...obstacles, ...cows, ...trees]) {
    for (const key of keys) if (Number.isFinite(o[key])) o[key] += strip;
    for (const point of o.patrol || []) point[axis] += strip;
  }
}
function settlePlains() {
  plainsCows.forEach(({ x, y, phase }, i) =>
    cows.push({
      x,
      y,
      phase,
      homeX: x,
      homeY: y,
      goalX: x,
      goalY: y,
      roamTimer: 0.5 + (i % 5) * 0.8,
      speed: 19 + (i % 4) * 4,
    }),
  );
  for (const cow of cows) {
    Object.assign(cow, {
      r: 13,
      hp: 38,
      max: 38,
      respawn: 0,
      respawnDelay: 18,
      roamRadius: 120,
      facing: 0,
      hit: 0,
      interactPulse: 0,
    });
    cow.ai = { state: 'neutral', returnX: null, returnY: null, aggroRadius: 0, leashDistance: 300, combatSpeed: 1.15 };
  }
  for (const [x, y] of plainsProwlers)
    enemies.push(
      mobAt(
        'prairieProwler',
        x,
        y,
        52,
        { r: 16, speed: 78, respawnDelay: 9 },
        { aggroRadius: 380, leashDistance: 590, combatSpeed: 1.42 },
      ),
    );
  for (let i = 0; i < 1560; i++) {
    const x = 35 + ((i * 137) % far(1410)),
      y = 35 + ((i * 251) % far(3530));
    plainsPlants.push({ x, y, type: i % 5, scale: 0.65 + ((i * 17) % 45) / 100, phase: (i % 11) * 0.4 });
  }
}
function settleAbyss() {
  for (const [x, y, kind] of demonSpawns) {
    const looks = kind === 'demonArcher' ? { r: 18, speed: 47, range: 340, shotCd: 1.4 } : { r: 21, speed: 66, shotCd: 0 };
    enemies.push(
      mobAt(
        kind,
        x,
        y,
        kind === 'demonArcher' ? 78 : 105,
        { ...looks, respawnDelay: 14 },
        { aggroRadius: 470, leashDistance: 700, combatSpeed: 1.38 },
      ),
    );
  }
}
// The clearing where one wakes, with its trader, and the first blood altar.
function settleStart() {
  // Both god sites lie outside the Emberwatch district.
  respawnPoint = { x: player.x, y: player.y };
  startingBloodAltar = { x: 15680, y: 7580 };
  merchant = { x: player.x - 125, y: player.y + 75 };
  traders = [{ ...merchant, name: 'VESPER' }, cityTrader];
  for (const [site, noTrees, noRocks] of [
    [merchant, 110, 65],
    [startingBloodAltar, 155, 62],
  ]) {
    fellTrees((t) => Math.hypot(t.x - site.x, t.y - site.y) < noTrees);
    keepOnly(obstacles, (o) => Math.hypot(o.x - site.x, o.y - site.y) >= noRocks);
  }
  clearings.push({ ...respawnPoint, r: 560 }, { ...startingBloodAltar, r: 430 });
}
// Takes away what the wilds have grown over everything that was built.
function thinWilds() {
  const residents = [...enemies, ...cows];
  keepOnly(trees, keepTree);
  keepOnly(
    trees,
    (t) =>
      wildGround(t.x, t.y, 111) &&
      landClear(t.x, t.y, 32, true) &&
      !inKeep(t.x, t.y) &&
      !residents.some((a) => Math.abs(t.x - a.x) < 70 && Math.abs(t.y - a.y) < 80),
  );
  spaceTrees();
  keepOnly(obstacles, (o) => wildGround(o.x, o.y, o.r + 22) && landClear(o.x, o.y, o.r + 4));
}
// Runs once at startup, called by main.js. The map has grown three times since its first creatures were placed: by a strip in the
// west, by one in the north, and then everything moved apart (stretchMap). Each list is written in the numbers of its own time, so
// the order of these steps is fixed. Rocks and trees also draw from two seeded streams on the way: one more or fewer would
// change the world of every saved game. So add nothing here: new things are placed in today's numbers by a module of their own,
// which runs after this one.
export function setupMap() {
  wakeFirstMobs();
  buildingSolids = structures.filter((b) => b.type === 'wall'); // the monuments hover: only the keep's walls are solid
  scatterRocks();
  scatterTrees();
  growBy('x', WEST_EXPANSION);
  settlePlains();
  growBy('y', NORTH_EXPANSION);
  settleAbyss();
  stretchMap();
  settleStart();
  sowWilds(trees, rock);
  thinWilds();
  setupGateGrounds();
  // From the back to the front. world/breakables.js numbers what can be broken in this order, and saves hold the numbers.
  for (const t of trees) t.scale = treeScale(t);
  trees.sort((a, b) => a.y - b.y);
  npcs.push(...citizens);
}
