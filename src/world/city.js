// Hearthmere, the friendly city: walls, houses, people, the roads around it, and what must stay clear of all that.
import { provinces, provinceAt } from './provinces.js';
import { port } from './tide.js';
import { curtain, insideWard, wardPlots } from './wards.js';
import { MAW_GATE, far } from '../core/constants.js';
import { WANDERERS } from '../quests/cast/wanderers.js';
import { FRONT_ROAD, SIDE_ROADS, frontClear } from './front.js';
import { bridgeEnds, bridges, inWater, smoothLine } from './rivers.js';

export const CITY = { name: 'HEARTHMERE', x: far(1000), y: far(5060), r: 1420 };
const { x: CX, y: CY, r: CR } = CITY;
// Inside the walls: enemies lose interest, and wounds heal.
export function inCity(x, y, pad = 0) {
  return insideWard('home', x - CX, y - CY, 30 + pad);
}

// Houses and market stalls: x, y is the middle of the front edge; everything drawn is solid.
const place = ([x, y, w, h, kind, roof]) => ({ x: CX + x, y: CY + y, w, h, kind, roof });
export const buildings = [
  [-330, -190, 150, 130, 'house', 0],
  [-180, -300, 140, 125, 'house', 1],
  [-178, -110, 130, 110, 'house', 2],
  [-445, -72, 120, 108, 'house', 1],
  [185, -300, 150, 130, 'house', 2],
  [345, -200, 160, 135, 'house', 0],
  [182, -110, 125, 110, 'house', 1],
  [448, -75, 120, 105, 'house', 2],
  [-180, 190, 140, 120, 'house', 0],
  [-355, 230, 160, 140, 'house', 2],
  [-190, 350, 150, 125, 'house', 1],
  [-332, 365, 120, 115, 'house', 0],
  [300, 362, 190, 150, 'inn', 3],
  [446, 190, 120, 112, 'house', 1],
  [165, 140, 100, 66, 'stall', 0],
  [300, 140, 100, 66, 'stall', 1],
].map(place);
// The outer ring, between the old houses and the wall: Hearthmere's grander buildings (render/townhouses.js). A place is
// left empty where it would touch a person, a street through a gate, or a building already there.
const GRAND_SIZES = {
  townhouse: [130, 170],
  towerhouse: [100, 175],
  chapel: [190, 190],
  granary: [160, 130],
  manor: [230, 170],
  windmill: [110, 190],
};
// prettier-ignore
const RING = ['townhouse', 'granary', 'towerhouse', 'townhouse', 'manor', 'townhouse', 'chapel', 'towerhouse', 'townhouse', 'towerhouse', 'windmill', 'townhouse', 'granary', 'townhouse', 'towerhouse', 'manor'];
RING.forEach((kind, i) => {
  const quarter = Math.floor(i / 4),
    a = ((quarter * 90 + [22, 38, 53, 68][i % 4]) * Math.PI) / 180,
    north = Math.sin(a) < 0,
    [w, h] = GRAND_SIZES[kind],
    r = north ? 575 - h * 0.25 : 660 - (Math.abs(Math.cos(a)) > 0.9 ? 40 : 0),
    x = CX + Math.cos(a) * r,
    y = CY + Math.sin(a) * r + (north ? 0 : -20);
  const clashes =
    buildings.some((b) => Math.abs(b.x - x) < (b.w + w) / 2 + 14 && b.y - b.h < y + 14 && y - h < b.y + 14) ||
    WANDERERS.some((p) => Math.hypot(p.x - x, p.y - y + h / 3) < Math.max(w, h) / 2 + 60) ||
    Math.abs(x - CX) < w / 2 + 70 ||
    Math.abs(y - CY) < 70 ||
    (y - h < CY && y + 30 > CY);
  if (!clashes) buildings.push({ x, y, w, h, kind, roof: i % 4 });
});
export const fountain = { x: CX, y: CY, r: 50 };

export const GATE_WIDTH = 100,
  WALL_HEIGHT = 44;
export const { gates, walls: cityWalls, towers: gateTowers } = curtain('home', CX, CY);
buildings.push(...wardPlots('home', CX, CY));
// What you bump into. The walls and towers are as deep as they are drawn high.
export const citySolids = [
  ...buildings.map((b) => ({ x: b.x - b.w / 2, y: b.y - b.h + 8, w: b.w, h: b.h - 4 })),
  ...cityWalls.flatMap((w) => [0, WALL_HEIGHT / 2, WALL_HEIGHT - 8].map((up) => ({ ...w, y: w.y - up, y2: w.y2 - up }))),
  ...gateTowers.map((t) => ({ x: t.x - 30, y: t.y - 74, w: 60, h: 88 })),
  fountain,
];

export const cityTrader = { x: CX + 165, y: CY + 194, name: 'MARLO' };
export const cityWaypoint = { x: CX - 64, y: CY + 122 };
const person = ([x, y, name, role, line, color, guard]) => ({ x: CX + x, y: CY + y, name, role, line, color, guard });
export const citizens = [
  [-62, -1100 - 28, 'Guard Linn', 'Gate Guard', 'Nothing with claws gets past these gates. Rest easy.', '#3c5f86', true],
  [CR + 55, 62, 'Guard Yrsa', 'Gate Guard', 'The east road leads over the bridge to the Verdant Covenant.', '#3c5f86', true],
  [62, 1550 + 40, 'Guard Tobin', 'Gate Guard', 'South lies the Cinder Sea. The river itself burns down there.', '#3c5f86', true],
  [-1360 - 55, 62, 'Guard Maren', 'Gate Guard', 'Only cows out west. Good cows, though.', '#3c5f86', true],
  [95, -75, 'Mayor Odalys', 'Mayor', 'Welcome to Hearthmere! Stay within our walls and your wounds will mend.', '#8a3f55'],
  [-96, 92, 'Fenna', 'Baker', 'Fresh bread at dawn, gossip all day long.', '#b98a4a'],
  [300, 176, 'Jorun', 'Fishmonger', 'Never swim in the rivers, friend. The bridges are there for a reason.', '#4c8577'],
  [240, 398, 'Innkeeper Brannoc', 'Innkeeper', 'The Lantern and Ladle never closes. Pull up a chair!', '#7d5436'],
  [
    -84,
    300,
    'Old Pim',
    'Storyteller',
    'A mother bear in iron plate, up in the snow... I saw her once. Once was enough.',
    '#6a5a86',
  ],
  [-30, -240, 'Little Wren', 'Child', 'Bet I can run to the bridge and back before you can say Amathis!', '#c96f5a'],
].map(person);

// Roads: lines through points; a number is a bridge to walk over (index in `bridges`).
const at = (...places) => places.map((p) => (Array.isArray(p) ? p.map(far) : p)); // places on the old, smaller map
export const roads = [
  // Start clearing, over the Hearthwater to the north gate, the square and the south gate, down to the Cinder Sea.
  [
    ...at([1770, 2030], [1660, 2500], [1500, 3050], [1260, 3600], [1040, 3950], 5),
    [CX, CY - 1100],
    [CX, CY - 242],
    [CX - 74, CY - 62],
    [CX - 84, CY + 48],
    [CX, CY + 234],
    [CX, CY + 1550],
    ...at([1120, 6250], [1700, 6900], [2600, 7350], [3720, 7640]),
  ],
  // West gate, the square, the east gate, the Ashen Keep, the dungeon entrance and the Shadow Wastes.
  [
    [CX - 1480, CY],
    [CX - 222, CY],
    [CX - 48, CY + 92],
    [CX + 58, CY + 87],
    [CX + 242, CY],
    [CX + CR, CY],
    ...at([2000, 5010], [2330, 4800], 6, [2800, 4080], [3600, 3850]),
    [far(4440) + 5, far(3095) + 585],
    ...at([4780, 4100], [4880, 4700], [5200, 5010], [5650, 5010], 2, [6850, 4600], [7130, 3700], [7420, 3430]),
  ],
  // Around the city, outside the walls.
  [
    [1535, 0],
    [1540, 700],
    [1020, 1340],
    [705, 1610],
    [0, 1730],
    [-775, 1710],
    [-1510, 1090],
    [-1510, 0],
  ].map(([x, y]) => [CX + x, CY + y]),
  // Emberfall to the Black Death Arena.
  at([3880, 1810], [4500, 2200], [5400, 2420], 1, [6750, 2520], [7080, 2560]),
  // Past the furnace into the southern Wastes; from the Pale Exile to the Lantern Cathedral.
  at([4780, 7640], [5400, 7640], 4, [6680, 7560], [6770, 7020]),
  at([11200, 3560], [12100, 3500], 10, [13200, 3280], [13640, 3230]),
  // Past the Cathedral and the Mirror of Noon to the gates of the Deathless March.
  at([14500, 3300], [15400, 3500], [16300, 4100], [17200, 4300], [18100, 4200], [18900, 4350]),
  // The Southern Road (today's coordinates): from the end of Hearthmere's southern road down into Ashfall Vale, then east past
  // every camp of the Southern Reaches, over the Rimeflow and the Pale Run, and out along the Crooked Claw to Foxholt.
  [
    [12886, 26466],
    [13040, 28000],
    [12960, 29400],
    [13300, 31400],
    [14100, 33400],
    [15300, 35900],
    [17000, 37400],
    [18800, 38100],
    13,
    [22400, 39400],
    [25200, 39500],
    [27600, 38800],
    [29300, 37900],
    [31400, 38300],
    [33600, 38900],
    [35400, 39100],
    [36600, 39200],
    [38800, 38300],
    [41300, 37600],
    [43000, 38700],
    14,
    [46600, 40900],
    [48300, 40800],
    [49900, 41000],
    [51800, 42000],
    [53500, 43300],
    [54500, 43800],
  ],
  // Highcrown's south gate down to the Southern Road.
  [
    [15980, 23160],
    [15980, 24150],
    [15980, 26240],
    [15980, 26700],
    [16500, 28600],
    [15600, 31800],
    [15300, 35900],
  ],
  // Down from Hearthmere's southern road to the ferry over the sound to Gullrest Isle.
  [
    [far(1120), far(6250)],
    [4300, 23000],
    [4600, 24500],
    [5300, 26200],
    [6500, 27700],
    [6520, 29400],
    [5900, 30740],
    [6110, 31660],
    [6500, 32610],
  ],
  // South off the eastern road, through the Luminous Mycelium into the Shattered Meridian.
  [
    [53348, 12124],
    [52900, 15600],
    [53600, 19200],
    [55800, 22200],
    [58600, 23600],
  ],
  // Port road: through the customs gate to the fork above Hearthwater.
  [
    [port.x + 172, port.y],
    [port.x + 825, port.y],
    [port.x + 1280, port.y],
    [port.x + 1386, port.y + 128],
    [port.x + 1575, port.y + 357],
    [3960, 10880],
    [4680, 10410],
    [far(1500), far(3050)],
  ],
  // The war front, and how to get there.
  FRONT_ROAD,
  ...SIDE_ROADS,
].map((stops) => {
  const through = [];
  for (const stop of stops) {
    if (Array.isArray(stop)) {
      through.push(stop);
      continue;
    }
    const [px, py] = through[through.length - 1];
    // Long roads need a straight approach. Without the extra point on each bank,
    // a bend several fields away can pull the local spline off the edge of a narrow bridge.
    const near = (a, b) => Math.hypot(a.x - px, a.y - py) - Math.hypot(b.x - px, b.y - py),
      [a, f] = bridgeEnds(bridges[stop], 366).sort(near),
      [b, e] = bridgeEnds(bridges[stop], 108).sort(near),
      [c, d] = bridgeEnds(bridges[stop], -20).sort(near);
    for (const p of [a, b, c, d, e, f]) through.push([p.x, p.y]);
  }
  return { w: 42, points: smoothLine(through) };
});
export const frontRoad = roads[roads.length - 1 - SIDE_ROADS.length];
// Append the turnoffs after resolving the campaign road. They share paving, footfalls and the road index.
for (const { x, y, spur } of provinces) {
  roads.push({ w: 26, points: smoothLine([[spur.x, spur.y], [x, y]]) });
}
// Lanterns along the roads near the city, on alternating sides.
export const roadLanterns = roads
  .slice(0, 3)
  .flatMap((road) =>
    road.points
      .filter((p, i) => i % 11 === 5)
      .map((p, i) => ({ x: p.x - p.dy * (i % 2 ? 56 : -56), y: p.y + p.dx * (i % 2 ? 56 : -56) })),
  )
  .filter((p) => Math.hypot(p.x - CX, p.y - CY) < 2000 && !inCity(p.x, p.y, 70) && !inWater(p.x, p.y, 20));

// Most candidates in a forest are far away from any road. Index the samples once and
// check only nearby ones, also for large clearance radii used by new mountain ranges.
const roadCells = new Map();
const roadReach = Math.max(...roads.map((r) => r.w));
for (const { points, w } of roads)
  for (const { x, y } of points) {
    const key = (x >> 8) + 1024 * (y >> 8);
    if (!roadCells.has(key)) roadCells.set(key, []);
    roadCells.get(key).push({ x, y, w });
  }
export function onRoad(x, y, pad = 0) {
  const r = roadReach + pad;
  for (let j = (y - r) >> 8; j <= (y + r) >> 8; j++)
    for (let i = (x - r) >> 8; i <= (x + r) >> 8; i++) {
      const near = roadCells.get(i + 1024 * j);
      if (near) for (const p of near) if ((x - p.x) ** 2 + (y - p.y) ** 2 < (p.w + pad) ** 2) return true;
    }
  return false;
}

// Is a place free of rivers, bridges, roads and the city? Trees and chests ask this; `tall` things also keep away
// just south of the city and the bridges, where they would stand in front of them.
export function landClear(x, y, pad = 30, tall = false) {
  if (provinceAt(x, y, pad + (tall ? 80 : 16))) return false;
  if (insideWard('home', x - CX, y - CY - (tall && y > CY ? 190 : 0), 60 + pad)) return false;
  if (inWater(x, y, Math.min(64, pad)) || !frontClear(x, y, pad)) return false;
  for (const b of bridges) if (Math.hypot(x - b.x, y - b.y - (tall && y > b.y ? 90 : 0)) < b.long + pad) return false;
  if (Math.hypot(x - MAW_GATE.x, y - MAW_GATE.y) < 260 + pad) return false;
  for (const p of WANDERERS) if (Math.hypot(x - p.x, y - p.y - (tall ? 60 : 0)) < (tall ? 130 : 56) + pad) return false;
  return !onRoad(x, y, pad);
}
