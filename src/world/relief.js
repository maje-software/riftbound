// Coast samples and mountain footprints are shared by walking, map painting, and the field renderer.
import { OVERWORLD_WIDTH as W, world } from '../core/constants.js';
import { buildShore, shoal, shoreline, gullrest } from './continent.js';
import { hash2 } from '../core/math.js';
import { isTrial } from './elevation.js';

// Activate after seed placement so no ordinary quest, enemy or chest is ever placed on a raised surface.
// This district does not generate a waypoint or change the parent biome's stats and discovery progress.
const skybreak = { id: 'skybreak', name: 'Skybreak Isle' };
export let skybreakReady = false;
export function openSkybreak() {
  skybreakReady = true;
}
const H = world.h;
export const reach = { id: 'reach', name: 'Moonglass Reach', x: 10520, y: 7410, rx: 2130, ry: 1490, color: '#baacf8' };
// level: how strong the creatures of a district are (1 = a new hero's first fights), over the biome's own strength.
// home: the race whose homeland it is (world/homelands.js puts its camp, its elder and its ferry there).
export const districts = [
  reach,
  { id: 'salt', name: 'Saltwind Strand', x: 1320, y: 4020, rx: 1230, ry: 860, color: '#68e2e6' },
  { id: 'fen', name: 'Briarfall', x: 6220, y: 5930, rx: 1550, ry: 1060, color: '#ffab46' },
  // The homelands' camps (world/homelands.js), each the heart of its own region of the Southern Reaches (world/regions.js).
  { id: 'glade', name: 'The Thorn Circle', x: 21300, y: 20260, rx: 1450, ry: 1050, color: '#9fe07a', level: 1, home: 'sylvan' },
  { id: 'cairn', name: 'Wintercairn', x: 15100, y: 18750, rx: 1450, ry: 1050, color: '#c9c3b4', level: 1, home: 'stonekin' },
  { id: 'ashfall', name: 'Smokehollow', x: 8120, y: 20400, rx: 1400, ry: 1050, color: '#ff9468', level: 1, home: 'dreadborn' },
  {
    id: 'isle',
    name: 'Gullrest Landing',
    x: 3200,
    y: 19700,
    rx: 2300,
    ry: 1700,
    color: '#7fe6d9',
    level: 1,
    home: 'tidekin',
    camp: [3250, 19150],
  },
  {
    id: 'claw',
    name: 'Foxholt',
    x: 27700,
    y: 22200,
    rx: 1500,
    ry: 900,
    color: '#ffb35c',
    level: 1,
    home: 'vulpin',
    camp: [27650, 22250],
  },
];
// Land out in the sea: Gullrest Isle in the south-west, and the Crooked Claw, a peninsula that winds out of Thornglade into
// the south-eastern sea. Each is a closed outline of [x, y] points; ground: how its land is painted (render/homelands.js).
// atSea() treats them as dry land.
export const isles = [];
// A strip along a winding spine: [x, y, half width] per joint, rounded at the tip.
function spine(joints) {
  const left = [],
    right = [];
  for (let i = 0; i < joints.length; i++) {
    const [x, y, w] = joints[i],
      [px, py] = joints[Math.max(0, i - 1)],
      [nx, ny] = joints[Math.min(joints.length - 1, i + 1)],
      a = Math.atan2(ny - py, nx - px) + Math.PI / 2,
      wob = w * (1 + 0.12 * Math.sin(i * 2.3));
    left.push([x + Math.cos(a) * wob, y + Math.sin(a) * wob]);
    right.push([x - Math.cos(a) * w, y - Math.sin(a) * w]);
  }
  const [tx, ty, tw] = joints[joints.length - 1],
    [bx, by] = joints[joints.length - 2],
    a = Math.atan2(ty - by, tx - bx),
    tip = [];
  for (let k = 1; k < 8; k++) {
    const u = a + Math.PI / 2 - (k / 8) * Math.PI;
    tip.push([tx + Math.cos(u) * tw, ty + Math.sin(u) * tw]);
  }
  return [...left, ...tip, ...right.reverse()];
}
function buildIsles() {
  isles.length = 0;
  isles.push({ id: 'isle', ground: 'isle', pts: shoreline(gullrest, 0.64).filter((_, i) => i % 2 === 0) });
  // The Crooked Claw: a long finger of autumn woods that leaves Thornglade's coast, bends twice and ends in a curled tip
  // around a lagoon.
  isles.push({
    id: 'claw',
    ground: 'claw',
    pts: shoreline(
      spine([
        [24150, 20350, 560],
        [24950, 20500, 380],
        [25900, 21180, 510],
        [26800, 21850, 430],
        [27700, 22250, 900],
        [28700, 22000, 380],
        [29400, 21100, 470],
        [29600, 19900, 410],
        [30300, 18950, 520],
        [31400, 18750, 610],
        [32800, 19200, 500],
        [32700, 20500, 310],
        [31900, 21800, 460],
        [31000, 21100, 245],
      ]),
      0.46,
    ).filter((_, i) => i % 3 === 0),
  });
  for (const o of isles) indexIsle(o);
}
function indexIsle(o) {
  o.x0 = Math.min(...o.pts.map((q) => q[0]));
  o.x1 = Math.max(...o.pts.map((q) => q[0]));
  o.y0 = Math.min(...o.pts.map((q) => q[1]));
  o.y1 = Math.max(...o.pts.map((q) => q[1]));
}
// Landable by air. Add these last so mandatory quest items and walking
// destinations are never placed on an outlying rock instead of the mainland.
export function addSkerries() {
  const rocks = [
    [1440, 590, 247, 'ice'],
    [2090, 490, 109, 'ice'],
    [23390, 1260, 256, 'ice'],
    [24280, 2380, 440, 'ice'],
    [25240, 1780, 209, 'ice'],
    [33810, 3210, 344, 'slate'],
    [33070, 2830, 142, 'slate'],
    [33200, 9550, 211, 'slate'],
    [35500, 10260, 399, 'slate'],
    [36290, 10000, 181, 'slate'],
    [36100, 13300, 262, 'slate'],
    [27700, 15300, 187, 'gold'],
    [27200, 17300, 311, 'gold'],
    [28460, 17500, 198, 'gold'],
    [28000, 18900, 272, 'gold'],
    [23890, 23200, 240, 'gold'],
    [1600, 18000, 327, 'sand'],
    [820, 17340, 186, 'sand'],
    [1220, 22800, 611, 'sand'],
    [2310, 23000, 227, 'sand'],
    [2780, 23430, 112, 'sand'],
  ];
  for (const [id, [x, y, r, ground]] of rocks.entries()) {
    const pts = [];
    for (let j = 0; j < 27; j++) {
      const a = (j * Math.PI * 2) / 27,
        m = r * (0.96 + 0.15 * Math.cos(3 * a + id) + 0.09 * Math.sin(7 * a + id * 0.7) + 0.085 * hash2(j, id));
      pts.push([x + Math.cos(a) * m, y + (Math.sin(a) * 0.73 + Math.cos(a) * 0.31 * Math.sin(id)) * m]);
    }
    if (pts.some(([px, py]) => !mainSea(px, py, -80) || onIsle(px, py, -80))) continue;
    const rock = { id: 'skerry' + id, ground, x, y, r, pts, skerry: true };
    indexIsle(rock);
    isles.push(rock);
  }
}
// Whether (x, y) is on one of the isles, at least r inside its shore (r < 0: up to -r outside it).
export function onIsle(x, y, r = 0) {
  for (const o of isles) {
    if (x < o.x0 - 400 || x > o.x1 + 400 || y < o.y0 - 400 || y > o.y1 + 400) continue;
    if (!inside(o.pts, x, y)) {
      if (r < 0 && shoreDistance(o.pts, x, y) <= -r) return o;
      continue;
    }
    if (r <= 0 || shoreDistance(o.pts, x, y) >= r) return o;
  }
  return null;
}
function shoreDistance(pts, x, y) {
  let best = Infinity;
  for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
    const [ax, ay] = pts[j],
      [bx, by] = pts[i],
      dx = bx - ax,
      dy = by - ay,
      u = Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy || 1)));
    best = Math.min(best, Math.hypot(ax + dx * u - x, ay + dy * u - y));
  }
  return best;
}
export const belfryGate = { x: 1120, y: 3890 };
export function districtAt(x, y) {
  if (skybreakReady && isTrial(x, y)) return skybreak;
  for (const o of districts) {
    if (o.camp && isles.some((i) => i.id === o.id)) {
      // An isle's district is the isle itself, beach and shallows included.
      if (Math.abs(x - o.x) < 2 * o.rx && Math.abs(y - o.y) < 2 * o.ry && onIsle(x, y, -90)?.id === o.id) return o;
      continue;
    }
    if (Math.abs(x - o.x) < 1.15 * o.rx && Math.abs(y - o.y) < 1.15 * o.ry) {
      const a = Math.atan2(y - o.y, x - o.x);
      if (o === reach) {
        // A crescent of moor around the inlet on the north side.
        const v = (x - o.x) / o.rx,
          u = (y - o.y) / o.ry;
        if (
          Math.hypot(v, u + 0.19 * Math.cos(4 * v)) < 0.91 + 0.1 * Math.sin(5 * a) + 0.05 * Math.cos(9 * a) &&
          Math.hypot(v + 0.19, u + 1.11) > 0.48
        )
          return o;
        continue;
      }
      if (Math.hypot((x - o.x) / o.rx, (y - o.y) / o.ry) < 1 + 0.09 * Math.sin(a * 5) + 0.06 * Math.sin(a * 8)) return o;
    }
  }
}
// How far the sea may reach into the map from any edge (deep gulfs included; the south-western and south-eastern seas reach
// all the way up to the old continent's coast).
export const SEA_REACH = 13600;
export const peaks = [],
  coastline = [],
  edges = [];
const mountains = [
  [
    [1950, 1600],
    [3300, 1960],
    [4700, 1800],
    [5840, 2380],
    [7900, 2200],
    [9400, 2700],
  ],
  [
    [1740, 6110],
    [3000, 5800],
    [3610, 5100],
    [4380, 4920],
    [4550, 4350],
  ],
  [
    [4480, 7300],
    [5400, 6720],
    [7300, 6990],
    [7820, 6020],
    [9000, 5370],
  ],
  [
    [8810, 1380],
    [10100, 1980],
    [10050, 3880],
    [9600, 5080],
  ],
  [
    [1380, 12980],
    [2920, 11500],
    [4420, 10990],
    [5300, 10590],
    [7140, 10900],
  ],
  [
    [3950, 14330],
    [6640, 14700],
    [8020, 15100],
    [9410, 14320],
  ],
  [
    [12190, 990],
    [14950, 1620],
    [15420, 3010],
    [17690, 3430],
    [18320, 4960],
  ],
  [
    [12440, 5900],
    [13800, 6220],
    [14700, 7420],
    [14100, 8750],
  ],
  [
    [16400, 9200],
    [17260, 10340],
    [17860, 11860],
    [19610, 12720],
    [21050, 12900],
  ],
  [
    [12790, 11960],
    [13340, 13700],
    [15600, 14300],
    [16820, 14990],
  ],
  [
    [17950, 6400],
    [18210, 7300],
    [17400, 8590],
  ],
  [
    [19860, 3100],
    [21040, 3810],
    [21460, 6450],
    [20200, 6860],
  ],
  [
    [24420, 1850],
    [25420, 4450],
    [27520, 5230],
    [27970, 7130],
  ],
  [
    [24100, 8990],
    [25830, 8590],
    [27060, 9910],
    [26850, 11560],
    [24720, 13420],
    [24240, 14980],
  ],
  [
    [29560, 2180],
    [31050, 3560],
    [32800, 4210],
    [33380, 6090],
  ],
  [
    [30620, 8290],
    [29930, 10430],
    [31520, 11700],
    [32240, 13840],
  ],
  [
    [33220, 9460],
    [34110, 9250],
    [35140, 8060],
    [35600, 7390],
  ],
  // The Southern Reaches: the Smoking Teeth over Ashfall Vale, the tors of Cairnmoor, the Greywall between the moor and
  // Thornglade (the Southern Road goes through its gap), and the Hollow Hills in Thornglade's north-east.
  [
    [6900, 21800],
    [7800, 22350],
    [8800, 21950],
  ],
  [
    [7300, 17400],
    [8300, 17050],
    [9300, 17350],
  ],
  [
    [12700, 17900],
    [13500, 17450],
    [14300, 17750],
  ],
  [
    [16300, 21300],
    [17000, 20650],
    [17600, 21350],
  ],
  [
    [12400, 22000],
    [13300, 22550],
  ],
  [
    [18350, 17100],
    [18050, 18500],
  ],
  [
    [18100, 20700],
    [18450, 22200],
  ],
  [
    [23100, 17500],
    [23900, 18300],
  ],
];
export function atSea(x, y, r = 0) {
  if (!edges.length || x > W || y > H) return false;
  return mainSea(x, y, r) && !onIsle(x, y, r) && !(skybreakReady && isTrial(x, y, -r));
}
// The ocean outside the mainland, before adding islands.
export function mainSea(x, y, r = 0) {
  if (!edges.length || x > W || y > H) return false;
  return shoal(x, y) < r;
}
// The outline a mountain is drawn with (render/wilds.js crag(), at PEAK_DRAWN × r around its foot), in units of that size.
// v: the peak's seed, which moves its top. Nothing may stand inside it: onPeak() tells.
export const PEAK_DRAWN = 1.1;
export function peakOutline(v) {
  const apex = (v - 0.5) * 0.53,
    top = -1.26 - v * 0.31;
  return [
    [-1.19, 0.33],
    [-0.74, -0.76],
    [apex, top - 0.04],
    [0.61, -0.98],
    [1.21, 0.46],
    [0.37, 0.99],
    [-0.48, 0.9],
  ];
}
const PEAK_CELL = 512;
let peakGrid = null; // cell -> peaks whose drawn outline reaches into it (built on first use, after buildRelief)
function inside(poly, x, y) {
  let hit = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const [xi, yi] = poly[i],
      [xj, yj] = poly[j];
    if (yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) hit = !hit;
  }
  return hit;
}
// Whether (x, y) lies on a drawn mountain; pad widens every outline by that many world units.
export function onPeak(x, y, pad = 0) {
  if (!peakGrid) {
    peakGrid = new Map();
    for (const p of peaks) {
      const R = p.r * PEAK_DRAWN,
        poly = peakOutline(p.seed);
      p.drawn = poly;
      for (let cx = Math.floor((p.x - 1.3 * R) / PEAK_CELL); cx <= Math.floor((p.x + 1.3 * R) / PEAK_CELL); cx++)
        for (let cy = Math.floor((p.y - 1.7 * R) / PEAK_CELL); cy <= Math.floor((p.y + 1.1 * R) / PEAK_CELL); cy++) {
          const k = cx * 4096 + cy;
          if (!peakGrid.has(k)) peakGrid.set(k, []);
          peakGrid.get(k).push(p);
        }
    }
  }
  const near = peakGrid.get(Math.floor(x / PEAK_CELL) * 4096 + Math.floor(y / PEAK_CELL));
  if (!near) return false;
  for (const p of near) {
    const R = p.r * PEAK_DRAWN + pad;
    if (inside(p.drawn, (x - p.x) / R, (y - p.y) / R)) return true;
  }
  return false;
}
export function buildRelief(keep, clear, wall) {
  skybreakReady = false;
  peaks.length = edges.length = coastline.length = 0;
  buildIsles();
  // What stands on an isle needs no protection from the sea: the isle is dry land wherever the coast runs.
  keep = keep.filter((o) => o.coast === false || !onIsle(o.x, o.y));
  peakGrid = null;
  buildShore(keep, edges, coastline);
  for (const [idx, line] of mountains.entries())
    for (let i = 1; i < line.length; i++) {
      const [x1, y1] = line[i - 1],
        [x2, y2] = line[i],
        n = Math.ceil(Math.hypot(x2 - x1, y2 - y1) / 154);
      for (let m = 0; m < n; m++) {
        const seed = hash2(idx * 981 + i, m + 17),
          r = 105 + seed * 64;
        const x = x1 + ((x2 - x1) * m) / n + 65 * Math.sin(m * 0.9),
          y = y1 + ((y2 - y1) * m) / n + 67 * Math.sin(m * 1.45);
        if (
          atSea(x, y, r + 420) || // a walkable strip of shore between the mountains and the sea
          !clear(x, y, r) ||
          onIsle(x, y, -(r + 300)) ||
          districts.some((d) => d.home && Math.hypot((x - d.x) / (d.rx + r), (y - d.y) / (d.ry + r)) < 0.75) ||
          keep.some((p) => Math.abs(p.x - x) < r + (p.margin || 145) && Math.abs(p.y - y) < r + (p.margin || 145))
        )
          continue;
        peaks.push({ x, y, r, seed });
        wall({ x: x - 2, y, x2: x + 2, y2: y, r });
      }
    }
  peaks.sort((a, b) => a.y - b.y);
}
