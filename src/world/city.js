// Hearthmere, the friendly city: walls, houses, people, the roads around it, and what must stay clear of all that.
import { MAW_GATE, far } from '../core/constants.js';
import { WANDERERS } from '../quests/cast/wanderers.js';
import { FRONT_ROAD, SIDE_ROADS, frontClear } from './front.js';
import { bridgeEnds, bridges, inWater, smoothLine } from './rivers.js';

export const CITY = { name: 'HEARTHMERE', x: far(1000), y: far(5060), r: 780 };
const { x: CX, y: CY, r: CR } = CITY;
// Inside the walls: enemies lose interest, and wounds heal.
export function inCity(x, y, pad = 0) {
  return Math.hypot(x - CX, y - CY) < CR + 30 + pad;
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

// The round wall with a gate in each direction. Each piece runs from (x, y) to (x2, y2).
export const GATE_WIDTH = 82, // half the opening
  WALL_HEIGHT = 44;
export const gates = [0, 1, 2, 3].map((k) => {
  const a = (k * Math.PI) / 2;
  return { x: CX + Math.round(Math.cos(a)) * CR, y: CY + Math.round(Math.sin(a)) * CR, a };
});
export const cityWalls = [];
export const gateTowers = [];
for (let k = 0; k < 4; k++) {
  const gap = Math.asin(GATE_WIDTH / CR) + 0.03,
    from = (k * Math.PI) / 2 + gap,
    to = ((k + 1) * Math.PI) / 2 - gap,
    point = (i) => {
      const a = from + ((to - from) * i) / 10;
      return { x: CX + Math.cos(a) * CR, y: CY + Math.sin(a) * CR };
    };
  for (let i = 0; i < 10; i++) cityWalls.push({ ...point(i), x2: point(i + 1).x, y2: point(i + 1).y, r: 13 });
  gateTowers.push(point(0), point(10));
}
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
  [-62, -CR - 28, 'Guard Linn', 'Gate Guard', 'Nothing with claws gets past these gates. Rest easy.', '#3c5f86', true],
  [CR + 55, 62, 'Guard Yrsa', 'Gate Guard', 'The east road leads over the bridge to the Verdant Covenant.', '#3c5f86', true],
  [62, CR + 40, 'Guard Tobin', 'Gate Guard', 'South lies the Cinder Sea. The river itself burns down there.', '#3c5f86', true],
  [-CR - 55, 62, 'Guard Maren', 'Gate Guard', 'Only cows out west. Good cows, though.', '#3c5f86', true],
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
const ring = (a) => [CX + Math.cos(a) * (CR + 150), CY + Math.sin(a) * (CR + 150)];
export const roads = [
  // Start clearing, over the Hearthwater to the north gate, the square and the south gate, down to the Cinder Sea.
  [
    ...at([1770, 2030], [1660, 2500], [1500, 3050], [1260, 3600], [1040, 3950], 5),
    [CX, CY - CR],
    [CX, CY - 150],
    [CX, CY + 150],
    [CX, CY + CR],
    ...at([1120, 6250], [1700, 6900], [2600, 7350], [3720, 7640]),
  ],
  // West gate, the square, the east gate, the Ashen Keep, the dungeon entrance and the Shadow Wastes.
  [
    [CX - CR - 150, CY],
    [CX - 150, CY],
    [CX + 150, CY],
    [CX + CR, CY],
    ...at([2000, 5010], [2330, 4800], 6, [2800, 4080], [3600, 3850]),
    [far(4440) + 5, far(3095) + 585],
    ...at([4780, 4100], [4880, 4700], [5200, 5010], [5650, 5010], 2, [6850, 4600], [7080, 3700], [7100, 2700]),
  ],
  // Around the city, outside the walls.
  [0, 0.4, 0.8, 1.2, Math.PI / 2, 1.94, 2.34, 2.74, Math.PI].map(ring),
  // Emberfall to the Black Death Arena.
  at([3880, 1810], [4500, 2200], [5400, 2420], 1, [6750, 2520], [7080, 2560]),
  // Past the furnace into the southern Wastes; from the Pale Exile to the Lantern Cathedral.
  at([4780, 7640], [5400, 7640], 4, [6700, 7560], [7400, 7500]),
  at([11200, 3560], [12100, 3500], 10, [13200, 3280], [13640, 3230]),
  // Past the Cathedral and the Mirror of Noon to the gates of the Deathless March.
  at([14500, 3300], [15400, 3500], [16300, 4100], [17200, 4300], [18100, 4200], [18900, 4350]),
  // The Southern Road (today's coordinates): from the end of Hearthmere's southern road down into Ashfall Vale, then east past
  // every camp of the Southern Reaches, over the Rimeflow and the Pale Run, and out along the Crooked Claw to Foxholt.
  [
    [6443, 13233],
    [6520, 14000],
    [6480, 14700],
    [6650, 15700],
    [7050, 16700],
    [7650, 17950],
    [8500, 18700],
    [9400, 19050],
    13,
    [11200, 19700],
    [12600, 19750],
    [13800, 19400],
    [14650, 18950],
    [15700, 19150],
    [16800, 19450],
    [17700, 19550],
    [18300, 19600],
    [19400, 19150],
    [20650, 18800],
    [21500, 19350],
    14,
    [23300, 20450],
    [24150, 20400],
    [24950, 20500],
    [25900, 21000],
    [26750, 21650],
    [27250, 21900],
  ],
  // Dawnhold's south gate down to the Southern Road.
  [
    [8700, 11850],
    [8600, 12900],
    [8250, 14300],
    [7800, 15900],
    [7650, 17950],
  ],
  // Down from Hearthmere's southern road to the ferry over the sound to Gullrest Isle.
  [
    [1940, 10826],
    [2150, 11500],
    [2300, 12250],
    [2650, 13100],
    [3250, 13850],
    [3260, 14700],
  ],
  // South off the eastern road, through the Luminous Mycelium into the Shattered Meridian.
  [
    [26674, 6062],
    [26450, 7800],
    [26800, 9600],
    [27900, 11100],
    [29300, 11800],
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
    // Straight over the bridge: out on land, the near end, the far end, out on land.
    const near = (a, b) => Math.hypot(a.x - px, a.y - py) - Math.hypot(b.x - px, b.y - py),
      [a, d] = bridgeEnds(bridges[stop], 75).sort(near),
      [b, c] = bridgeEnds(bridges[stop], -20).sort(near);
    for (const e of [a, b, c, d]) through.push([e.x, e.y]);
  }
  return { w: 42, points: smoothLine(through) };
});
export const frontRoad = roads[roads.length - 1 - SIDE_ROADS.length];
// Lanterns along the roads near the city, on alternating sides.
export const roadLanterns = roads
  .slice(0, 3)
  .flatMap((road) =>
    road.points
      .filter((p, i) => i % 11 === 5)
      .map((p, i) => ({ x: p.x - p.dy * (i % 2 ? 56 : -56), y: p.y + p.dx * (i % 2 ? 56 : -56) })),
  )
  .filter((p) => Math.hypot(p.x - CX, p.y - CY) < 2000 && !inCity(p.x, p.y, 70) && !inWater(p.x, p.y, 20));

// Is a place free of rivers, bridges, roads and the city? Trees and chests ask this; `tall` things also keep away
// just south of the city and the bridges, where they would stand in front of them.
export function landClear(x, y, pad = 30, tall = false) {
  if (Math.hypot(x - CX, y - CY - (tall && y > CY ? 190 : 0)) < CR + 60 + pad) return false;
  if (inWater(x, y, Math.min(64, pad)) || !frontClear(x, y, pad)) return false;
  for (const b of bridges) if (Math.hypot(x - b.x, y - b.y - (tall && y > b.y ? 90 : 0)) < b.long + pad) return false;
  if (Math.hypot(x - MAW_GATE.x, y - MAW_GATE.y) < 260 + pad) return false;
  for (const p of WANDERERS) if (Math.hypot(x - p.x, y - p.y - (tall ? 60 : 0)) < (tall ? 130 : 56) + pad) return false;
  for (const road of roads)
    for (const p of road.points) {
      const dx = x - p.x,
        dy = y - p.y,
        rr = road.w + pad;
      if (dx * dx + dy * dy < rr * rr) return false;
    }
  return true;
}
