// Surveyed daylight shafts, magic ropes and the two-way sequence of basalt stepping stones.
import { terrainHash, segmentHitsCircle } from '../core/math.js';

// The last field selects a continuous bridge. Other cuts have a broken causeway.
export const greatCuts = [
  ['forest', [17580, 6780, 1440, 950, 0], 'The Stag Leap'],
  ['cinder', [23760, 33420, 2310, 1480, 0], 'The Broken Anvil'],
  ['glass', [53640, 25860, 1280, 740, 1], 'The Nightspan'],
  ['pale', [40590, 20840, 1840, 1160, 1], 'White Silence'], // south of the Matriarch's den and its quest sites
  ['glass', [58980, 10800, 1260, 770, 0], 'Prism Stair'],
  ['shadow', [24180, 22440, 1470, 1220, 1], 'Hanging Lanterns'],
];
const names = new Map([
  ['8150/21220', 'Briarfall Crossing'],
  ['23630/9700', 'Wildwood Leap'],
  ['8020/11650', 'Rootway'],
  ['62230/37570', 'Clawhook'],
  ['62230/32340', 'Sunken Mirror'],
  ['27710/11400', 'Crow Stair'],
  ['21740/37140', 'Cinderfall'],
  ['11610/24270', 'Charcoal Run'],
  ['4890/28470', 'Red Gorge'],
  ['41970/3810', 'Frostbridge'],
  ['2050/3720', 'Bloodglass'],
  ['10280/5880', 'The Red Well'],
  ['56840/24480', 'Sunshard'],
  ['5920/15650', 'Threshers’ Reach'],
  ['37770/36190', 'Starbough'],
  ['49310/38250', 'Moonhook'],
  ['50520/19900', 'The Bloom'],
  ['22640/40130', 'Tollstone'],
  ['32090/32730', 'Widowspan'],
  ['62300/26630', 'Last Watch'],
  ['8790/40230', 'The Drift'],
]);
// Remnant shelves form a winding trail between the banks, with narrower side
// branches. Each coordinate is measured along the real north/south section.
function carveShelves(c, bank, layout) {
  const side = layout === 2 ? -1 : 1;
  const point = ([u, f]) => {
    const x = c.x + c.rx * u * side;
    const n = bank(c, x, -1),
      s = bank(c, x, 1);
    return [x, f === 1 ? s + 66 : f === 0 ? n - 66 : n + (s - n) * f];
  };
  const turn = layout === 3 ? 0.32 : 0.42;
  const stem = layout === 1 ? 0.24 : 0.32;
  const fork = layout === 3 ? 0.63 : 0.55;
  const path =
    layout === 3
      ? [
          [0.48, 1],
          [0.48, 0.68],
          [0.19, 0.68],
          [0.19, stem],
          [-0.18, stem],
          [-0.18, fork],
          [-0.5, fork],
          [-0.5, 0.25],
          [-0.32, 0.25],
          [-0.32, 0],
        ]
      : [
          [0.45, 1],
          [0.45, 0.68],
          [0.19, 0.68],
          [0.19, stem],
          [-0.12, stem],
          [-0.12, fork],
          [-turn, fork],
          [-turn, 0],
        ];
  const branches = [
    [
      [0.45, 0.68],
      [0.67, 0.68],
      [0.67, 0.42],
    ],
    [
      [0.19, stem],
      [0.4, stem],
      [0.4, 0.42],
      [0.55, 0.42],
    ],
    [
      [-0.32, fork],
      [-0.32, 0.79],
      [-0.61, 0.79],
    ],
    [
      [-turn, 0.29],
      [-0.68, 0.29],
      [-0.68, 0.53],
    ],
  ];
  if (layout === 2)
    branches[1] = [
      [0.19, stem],
      [0.36, 0.15],
      [0.57, 0.16],
    ];
  if (layout === 3)
    branches[3] = [
      [-0.5, 0.25],
      [-0.68, 0.25],
      [-0.68, 0.5],
    ];
  c.shelves = [path, ...branches].map((raw, i) => {
    const ends = raw.map(point);
    const line = [ends[0]];
    for (let j = 1; j < ends.length; j++) {
      const [x, y] = ends[j - 1],
        [u, v] = ends[j];
      const length = Math.hypot(x - u, y - v);
      // A slight crook in the bank gives the trail a different profile in each
      // hollow. Its vertices belong to collision, overhead view and atlas alike.
      if (length > 105) {
        const bend = (terrainHash(j, i, c.seed) - 0.5) * 0.23;
        line.push([(x + u) / 2 + (v - y) * bend, (y + v) / 2 - (u - x) * bend]);
      }
      line.push(ends[j]);
    }
    return { line, r: i ? 39 : 49 };
  });
}
// Round trails use the same widths, turns and branch ends as the painted cap.
export function onShelf(c, x, y, r = 0) {
  if (!c.shelves) return false;
  for (const shelf of c.shelves) {
    if (shelf.r < r) continue;
    for (let i = 1; i < shelf.line.length; i++) {
      const [a, b] = shelf.line[i - 1],
        [u, v] = shelf.line[i];
      if (segmentHitsCircle(a, b, u, v, x, y, shelf.r - r)) return true;
    }
  }
  return false;
}
export const descents = [];
export function surveyCut(c, bank, great) {
  const name = great || names.get(`${c.x}/${c.y}`);
  if (!name) return;
  const x = c.x - (c.bridge || great ? 220 : 0);
  // The approach stands behind the highest part of a jagged lip, clear of the deck.
  const south = Math.max(...[-44, -22, 0, 22, 44].map((dx) => bank(c, x + dx, 1)));
  const m = {
    x,
    y: south + 58,
    name,
    rx: c.rx,
    ry: c.ry,
    cx: c.x,
    cy: c.y,
    target: { x, y: bank(c, x, 1) * 0.64 + bank(c, x, -1) * 0.36 },
  };
  // The rope hangs a short leap out from the lip.
  m.target.y = Math.max(m.target.y, bank(c, x, 1) - 112);
  descents.push(m);
  c.launch = m;
  if (c.maze) carveShelves(c, bank, c.maze);
  if (!great || c.bridge) return;
  // Two staggered spurs end on either side of the open mid-channel.
  function spur(side) {
    const edge = side * Math.max(...[-60, -30, 0, 30, 60].map((dx) => side * bank(c, c.x + dx, side)));
    const stones = [{ x: c.x, y: edge + side * 74, r: 56, shore: true }];
    const mid = (bank(c, c.x, -1) + bank(c, c.x, 1)) / 2;
    const reach = Math.abs(edge - mid);
    const count = Math.max(2, Math.round((reach - 26) / 157));
    for (let i = 0; i < count; i++) {
      const f = i / (count - 1);
      const drift = Math.sin(f * Math.PI) * (Math.sin(f * 5) * 98 * side + 24 * (terrainHash(i, c.seed, 3) - 0.5));
      const x = c.x + drift;
      const lip = side * Math.min(...[-60, -30, 0, 30, 60].map((dx) => side * bank(c, x + dx, side)));
      const gap = (bank(c, x, -1) + bank(c, x, 1)) / 2;
      stones.push({ x, y: (1 - f) * (lip - side * 92) + f * (gap + side * 105), r: 50 + terrainHash(i, c.seed, 4) * 8 });
    }
    return stones;
  }
  c.steps = [...spur(-1), ...spur(1).reverse()];
  // Real landings on alternating sides leave the central rune stones aligned.
  c.shelves = [];
  for (let i = 2; i < c.steps.length - 2; i += 3) {
    const p = c.steps[i],
      side = i % 2 ? 1 : -1;
    const len = 137 + terrainHash(i, c.seed, 14) * 67;
    c.shelves.push({
      r: 60,
      line: [
        [p.x, p.y],
        [p.x + side * 85, p.y - 14],
        [p.x + side * len, p.y + 7],
      ],
    });
  }
}
export const onStone = (p, x, y, r = 0) => (x - p.x) ** 2 + (y - p.y) ** 2 <= Math.max(0, p.r - r) ** 2 && p.r >= r;
export function jumpPad(c, x, y) {
  const m = c.launch;
  if (!m) return;
  if (Math.abs(m.x - x) < 51 && Math.abs(m.y - y) < 60) return { dive: m.target };
  if (c.steps) {
    const i = c.steps.findIndex((p) => onStone(p, x, y));
    if (i >= 0) return { path: c.steps, i };
  }
}

// Shared by the slope field and the translucent roof. A rim is fixed in the
// surface frame, regardless of the Y band used to address the lower floor.
export const skylights = [];
export const apronDistance = (o, x, y) =>
  Math.hypot(Math.max(0, Math.abs(x - o.x) - o.rx), Math.max(0, Math.abs(y - o.y) - o.ry));
export const shelfHeight = 138;
