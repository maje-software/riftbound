// Rivers and bridges: their course, what is water, and the way across. Same on every map. Drawn by render/rivers.js.
import { chasmRoute } from './chasms.js';
import { passRoute } from './scarps.js';
import { far } from '../core/constants.js';

const SPACING = 30; // distance between two points of a river or road
// A smooth line through the given points, as evenly spaced points with the direction (dx, dy) at each.
export function smoothLine(through) {
  const dense = [];
  for (let i = 0; i < through.length - 1; i++) {
    const p0 = through[Math.max(0, i - 1)],
      p1 = through[i],
      p2 = through[i + 1],
      p3 = through[Math.min(through.length - 1, i + 2)];
    for (let k = 0; k < 40; k++) {
      const t = k / 40,
        at = (n) =>
          0.5 *
          (2 * p1[n] +
            (p2[n] - p0[n]) * t +
            (2 * p0[n] - 5 * p1[n] + 4 * p2[n] - p3[n]) * t * t +
            (3 * p1[n] - p0[n] - 3 * p2[n] + p3[n]) * t * t * t);
      dense.push([at(0), at(1)]);
    }
  }
  dense.push(through[through.length - 1]);
  const line = [{ x: dense[0][0], y: dense[0][1] }];
  for (const [x, y] of dense) {
    let last = line[line.length - 1],
      d = Math.hypot(x - last.x, y - last.y);
    while (d >= SPACING) {
      last = { x: last.x + ((x - last.x) / d) * SPACING, y: last.y + ((y - last.y) / d) * SPACING };
      line.push(last);
      d = Math.hypot(x - last.x, y - last.y);
    }
  }
  line.forEach((p, i) => {
    const a = line[Math.max(0, i - 1)],
      b = line[Math.min(line.length - 1, i + 1)],
      d = Math.hypot(b.x - a.x, b.y - a.y) || 1;
    p.dx = (b.x - a.x) / d;
    p.dy = (b.y - a.y) / d;
  });
  return line;
}
// `w` is half the width of the water. `bridges` are places near which a bridge crosses.
export const rivers = [
  {
    name: 'The Rimeflow', // Abyss, Drowned Hollow and, as lava, the Cinder Sea and Ashfall Vale down to the southern sea
    w: 96,
    course: [
      [6300, -80],
      [6250, 500],
      [6420, 1100],
      [6280, 1800],
      [6180, 2500],
      [6320, 3200],
      [6500, 3900],
      [6420, 4650],
      [6180, 5480],
      [5800, 6300],
      [5900, 7200],
      [6120, 8200],
      [5950, 9700],
      [5773, 10681],
      [6120, 11778],
      [5831, 12875],
      [6004, 14145],
    ],
    bridges: [
      [6400, 950],
      [6180, 2450],
      [6420, 4700],
      [5950, 6000],
      [5980, 7600],
    ],
    later: [[5947, 11258]], // bridge 13: the Southern Road, from Ashfall Vale to Cairnmoor
  },
  {
    name: 'The Hearthwater', // from the plains past the city into the Rimeflow
    w: 78,
    course: [
      [-80, 4140],
      [390, 4170],
      [800, 4250],
      [1200, 4270],
      [1700, 4200],
      [2200, 4330],
      [2800, 4620],
      [3500, 4800],
      [4200, 5100],
      [4900, 5360],
      [5600, 5450],
      [6180, 5480],
    ],
    bridges: [
      [1000, 4265],
      [2500, 4470],
      [3850, 4940],
      [5250, 5410],
    ],
  },
  {
    tidal: true, // the sea reaches up its course (world/sound.js)
    name: 'The Pale Run', // between the Pale Exile and the Luminous Mycelium, then through Thornglade
    w: 100,
    course: [
      [12900, -80],
      [12780, 700],
      [12860, 1600],
      [12900, 2600],
      [12760, 3500],
      [12700, 4400],
      [12880, 5300],
      [12620, 6600],
      [12820, 8000],
      [12650, 9700],
      [12413, 10623],
      [12817, 11662],
      [12470, 12759],
      [12701, 14145],
    ],
    bridges: [
      [12800, 900, 378],
      [12790, 3350],
      [12850, 5300],
      [12790, 7800, 456],
    ],
    later: [[12805, 11720]], // bridge 14: the Southern Road, from Thornglade to the Crooked Claw
  },
];
for (const r of rivers) for (const p of [...r.course, ...r.bridges, ...(r.later || [])]) [p[0], p[1]] = [far(p[0]), far(p[1])];
// Every bridge: its middle, the direction you walk over it (ax, ay), half its length and half its width. Roads name a bridge
// by its place in this list (world/city.js), so the bridges of the Southern Reaches (`later`) come after all the others.
export const bridges = [];
// arcade: half the length of the three wide ones that take the coast road across the tidal channel.
function span(river, [x, y, arcade]) {
  const p = river.points.reduce((a, b) => (Math.hypot(b.x - x, b.y - y) < Math.hypot(a.x - x, a.y - y) ? b : a));
  const size = arcade ? { long: arcade, wide: 74 } : { long: river.w * 1.15 + 48, wide: 56 };
  bridges.push({ x: p.x, y: p.y, ax: -p.dy, ay: p.dx, ...size, tidal: !!river.tidal });
}
for (const river of rivers) {
  river.points = smoothLine(river.course);
  // The water swells and narrows a little on its way.
  river.points.forEach((p, i) => (p.w = river.w * (1 + 0.09 * Math.sin(i * 0.31) + 0.06 * Math.sin(i * 0.13 + 2))));
  for (const at of river.bridges) span(river, at);
}
for (const river of rivers) for (const at of river.later || []) span(river, at);
// Footbridges on the long stretches between highways. Append them so the road spans retain their IDs.
for (const [river, x, y, arcade] of [
  [0, 6470, 3850],
  [0, 5940, 9060],
  [0, 5850, 10420],
  [0, 5840, 12540],
  [1, 1730, 4210],
  [1, 3130, 4710],
  [1, 4630, 5270],
  [2, 12900, 2350],
  [2, 12700, 4370],
  [2, 12620, 6520],
  [2, 12650, 9570, 365],
])
  span(rivers[river], [far(x), far(y), arcade]);
export const tidalSpans = bridges.filter((b) => b.tidal); // those over the Narrows (world/sound.js)
// The two ends of a bridge, `beyond` further out on land.
export function bridgeEnds(b, beyond = 0) {
  return [-1, 1].map((s) => ({ x: b.x + b.ax * s * (b.long + beyond), y: b.y + b.ay * s * (b.long + beyond) }));
}
export function onBridge(x, y, r = 0, among = bridges) {
  return among.some((b) => {
    const dx = x - b.x,
      dy = y - b.y;
    return Math.abs(dx * b.ax + dy * b.ay) <= b.long && Math.abs(dy * b.ax - dx * b.ay) <= b.wide - r;
  });
}

// A click beyond the opposite bank should take a bridge already within reach.
// Leave short clicks into the water alone so a swimmer can still approach a bank.
export function bridgeApproach(from, to) {
  for (const b of bridges) {
    const dx = from.x - b.x,
      dy = from.y - b.y;
    if (Math.abs(dx) > b.long + 290 || Math.abs(dy) > b.long + 290) continue;
    const cross = Math.abs(dy * b.ax - dx * b.ay);
    if (cross > b.wide + 160) continue;
    const target = (to.x - b.x) * b.ax + (to.y - b.y) * b.ay;
    const direction = Math.sign(target);
    const along = direction * (dx * b.ax + dy * b.ay);
    if (Math.abs(target) < b.long + 24 || along < -b.long - 165 || along >= b.long) continue;
    const approach = cross > b.wide - from.r - 5;
    if (approach && along >= 0) continue;
    const d = (approach ? -1 : 1) * direction * (b.long + 20);
    return { x: b.x + d * b.ax, y: b.y + d * b.ay };
  }
  return to;
}

// Lookup grid, so asking "is this water?" costs almost nothing away from the rivers.
const CELL = 256,
  REACH = 64, // the largest r inWater() answers correctly
  grid = new Map(),
  cellKey = (x, y) => Math.floor(y / CELL) * 1024 + Math.floor(x / CELL);
for (const river of rivers)
  for (const p of river.points) {
    const far = p.w + REACH,
      keys = new Set();
    for (const sx of [-far, 0, far]) for (const sy of [-far, 0, far]) keys.add(cellKey(p.x + sx, p.y + sy));
    for (const key of keys) {
      if (!grid.has(key)) grid.set(key, []);
      grid.get(key).push(p);
    }
  }
// Would something of size r at (x, y) stand in water? Bridges are dry.
export function inWater(x, y, r = 0) {
  const near = grid.get(cellKey(x, y));
  if (!near) return false;
  for (const p of near) {
    const dx = x - p.x,
      dy = y - p.y,
      rr = p.w + r;
    if (dx * dx + dy * dy < rr * rr) return !onBridge(x, y, r);
  }
  return false;
}
function waterBetween(a, b) {
  const steps = Math.ceil(Math.hypot(b.x - a.x, b.y - a.y) / 40);
  for (let i = 1; i < steps; i++) if (inWater(a.x + ((b.x - a.x) * i) / steps, a.y + ((b.y - a.y) * i) / steps)) return true;
  return false;
}
// Where to walk to reach `to`: straight there, or over the best bridge when a river is in the way.
export function wayTo(from, to) {
  // A fracture can cut the approach to a bridge as well as the direct path.
  if (!waterBetween(from, to)) return passRoute(from, chasmRoute(from, to));
  const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y),
    detour = (b) => dist(from, b) + dist(b, to),
    best = bridges.reduce((a, b) => (detour(b) < detour(a) ? b : a)),
    [near, far] = bridgeEnds(best, 20).sort((a, b) => dist(b, to) - dist(a, to));
  return passRoute(from, chasmRoute(from, waterBetween(from, far) ? near : far));
}
