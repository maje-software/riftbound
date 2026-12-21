// Coast samples and mountain footprints are shared by walking, map painting, and the field renderer.
import { regionAt } from './regions.js';
import {onBridge} from './rivers.js';
import { nearChasm } from './chasms.js';
import { OVERWORLD_WIDTH as W, world } from '../core/constants.js';
import { buildShore, shoal, shoreline, gullrest } from './continent.js';
import { hash2 } from '../core/math.js';
import { nearPath, rockFace } from './scarps.js';
import { isTrial } from './elevation.js';
import { planRanges } from './ridgePlan.js';
import { FACE_ROCK } from './ridgeProfiles.js';

// Activate after seed placement so no ordinary quest, enemy or chest is ever placed on a raised surface.
// This district does not generate a waypoint or change the parent biome's stats and discovery progress.
const skybreak = { id: 'skybreak', name: 'Skybreak Isle' };
export let skybreakReady = false;
export function openSkybreak() {
  skybreakReady = true;
}
const H = world.h;
export const reach = { id: 'reach', name: 'Moonglass Reach', x: 21040, y: 14820, rx: 4260, ry: 2980, color: '#baacf8' };
// level: how strong the creatures of a district are (1 = a new hero's first fights), over the biome's own strength.
// home: a starting race or a neutral settlement. Both get a camp and elder in world/homelands.js.
export const districts = [
  reach,
  { id: 'salt', name: 'Saltwind Strand', x: 2640, y: 8040, rx: 2460, ry: 1720, color: '#68e2e6' },
  { id: 'fen', name: 'Briarfall', x: 12440, y: 11860, rx: 3100, ry: 2120, color: '#ffab46' },
  // The homelands' camps (world/homelands.js), each the heart of its own region of the Southern Reaches (world/regions.js).
  { id: 'glade', name: 'The Thorn Circle', x: 42600, y: 40520, rx: 2900, ry: 2100, color: '#9fe07a', level: 1, home: 'sylvan' },
  { id: 'cairn', name: 'Wintercairn', x: 30200, y: 37500, rx: 2900, ry: 2100, color: '#c9c3b4', level: 1, home: 'stonekin' },
  { id: 'ashfall', name: 'Smokehollow', x: 16240, y: 40800, rx: 2800, ry: 2100, color: '#ff9468', level: 1, home: 'dreadborn' },
  {
    id: 'isle',
    name: 'Gullrest Landing',
    x: 6400,
    y: 39400,
    rx: 4600,
    ry: 3400,
    color: '#7fe6d9',
    level: 1,
    home: 'tidekin',
    camp: [6500, 38300],
  },
  {
    id: 'claw',
    name: 'Foxholt',
    x: 55400,
    y: 44400,
    rx: 3000,
    ry: 1800,
    color: '#ffb35c',
    level: 1,
    home: 'neutral',
    camp: [55300, 44500],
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
        [48300, 40700, 1120],
        [49900, 41000, 760],
        [51800, 42360, 1020],
        [53600, 43700, 860],
        [55400, 44500, 1800],
        [57400, 44000, 760],
        [58800, 42200, 940],
        [59200, 39800, 820],
        [60600, 37900, 1040],
        [62800, 37500, 1220],
        [65600, 38400, 1000],
        [65400, 41000, 620],
        [63800, 43600, 920],
        [62000, 42200, 490],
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
    [2880, 1180, 494, 'ice'],
    [4180, 980, 218, 'ice'],
    [48600, 1060, 505, 'ice'],
    [48560, 4760, 880, 'ice'],
    [50480, 3560, 418, 'ice'],
    [67620, 6420, 688, 'slate'],
    [66140, 5660, 284, 'slate'],
    [66400, 19100, 422, 'slate'],
    [71000, 20520, 798, 'slate'],
    [72580, 20000, 362, 'slate'],
    [72200, 26600, 524, 'slate'],
    [55400, 30600, 374, 'gold'],
    [54400, 34600, 622, 'gold'],
    [56920, 35000, 396, 'gold'],
    [56000, 37800, 544, 'gold'],
    [47780, 46400, 480, 'gold'],
    [3200, 36000, 654, 'sand'],
    [1640, 34680, 372, 'sand'],
    [2440, 45600, 1222, 'sand'],
    [4620, 46000, 454, 'sand'],
    [5560, 46860, 224, 'sand'],
    [43660,5370,410,'ice'],[42960,5890,255,'ice'],[45080,4850,315,'ice'],[45900,5300,215,'slate'],
    [43260,13350,261,'ice'],[45490,16600,282,'slate'],[43060,21100,328,'ice'],
    [43660,28580,515,'slate'],[45210,30650,396,'gold'],[45770,30580,188,'gold'],
    [43030,35700,305,'sand'],[44790,36520,540,'sand'],[45350,36100,187,'sand'],[44200,47900,281,'gold'],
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
export const belfryGate = { x: 2240, y: 7780 };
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
export const SEA_REACH = 27200;
// Also keep neighbours in trail order for the field renderer. The atlas uses the original sorted feet.
export const peakRuns = [];
export const peaks = [],
  coastline = [],
  edges = [];
const mountains = [
  [
    [3900, 3200],
    [6600, 3920],
    [9400, 3600],
    [11680, 4760],
    [15800, 4400],
    [18800, 5400],
  ],
  [
    [3480, 12220],
    [6000, 11600],
    [7220, 10200],
    [8760, 9840],
    [9100, 8700],
  ],
  [
    [8960, 14600],
    [10800, 13440],
    [14600, 13980],
    [15640, 12040],
    [18000, 10740],
  ],
  [
    [17620, 2760],
    [20200, 3960],
    [20100, 7760],
    [19200, 10160],
  ],
  [
    [2760, 25960],
    [5840, 23000],
    [8840, 21980],
    [10600, 21180],
    [14280, 21800],
  ],
  [
    [7900, 28660],
    [13280, 29400],
    [16040, 30200],
    [18820, 28640],
  ],
  [
    [24380, 1980],
    [29900, 3240],
    [30840, 6020],
    [35380, 6860],
    [36640, 9920],
  ],
  [
    [24880, 11800],
    [27600, 12440],
    [29400, 14840],
    [28200, 17500],
  ],
  [
    [32800, 18400],
    [34520, 20680],
    [35720, 23720],
    [39220, 25440],
    [42100, 25800],
  ],
  [
    [25580, 23920],
    [26680, 27400],
    [31200, 28600],
    [33640, 29980],
  ],
  [
    [35900, 12800],
    [36420, 14600],
    [34800, 17180],
  ],
  [
    [39720, 6200],
    [42080, 7620],
    [42920, 12900],
    [40400, 13720],
  ],
  [
    [48840, 3700],
    [50840, 8900],
    [55040, 10460],
    [55940, 14260],
  ],
  [
    [48200, 17980],
    [51660, 17180],
    [54120, 19820],
    [53700, 23120],
    [49440, 26840],
    [48480, 29960],
  ],
  [
    [59120, 4360],
    [62100, 7120],
    [65600, 8420],
    [66760, 12180],
  ],
  [
    [61240, 16580],
    [59860, 20860],
    [63040, 23400],
    [64480, 27680],
  ],
  [
    [66440, 18920],
    [68220, 18500],
    [70280, 16120],
    [71200, 14780],
  ],
  // The Southern Reaches: the Smoking Teeth over Ashfall Vale, the tors of Cairnmoor, the Greywall between the moor and
  // Thornglade (the Southern Road goes through its gap), and the Hollow Hills in Thornglade's north-east.
  [
    [13800, 43600],
    [15600, 44700],
    [17600, 43900],
  ],
  [
    [14600, 34800],
    [16600, 34100],
    [18600, 34700],
  ],
  [
    [25400, 35800],
    [27000, 34900],
    [28600, 35500],
  ],
  [
    [32600, 42600],
    [34000, 41300],
    [35200, 42700],
  ],
  [
    [24800, 44000],
    [26600, 45100],
  ],
  [
    [36700, 34200],
    [36100, 37000],
  ],
  [
    [36200, 41400],
    [36900, 44400],
  ],
  [
    [46200, 35000],
    [47800, 36600],
  ],
  // Shorter spur ranges leave broad saddles between the old watershed and the plains.
  [
    [5380, 9600],
    [5720, 10400],
    [6500, 10980],
  ],
  [
    [9830, 14370],
    [10760, 15190],
    [12280, 15450],
  ],
  [
    [14100, 8700],
    [16050, 10200],
    [17250, 10600],
  ],
  [
    [12800, 19940],
    [14540, 19400],
    [15240, 18100],
  ],
  [
    [18220, 24850],
    [17330, 25900],
    [17740, 27150],
  ],
  [
    [22470, 28600],
    [21730, 29940],
    [19810, 31020],
  ],
  // The western ice cap and the escarpment around the mycelium basin.
  [
    [37670, 5530],
    [36310, 6590],
    [35680, 8280],
  ],
  [
    [37800, 15850],
    [39000, 14560],
    [40250, 12810],
  ],
  [
    [42030, 19450],
    [41930, 21900],
    [42500, 22710],
  ],
  [
    [38800, 31030],
    [37140, 29380],
    [37000, 27800],
  ],
  [
    [47100, 9590],
    [47740, 10300],
    [48440, 11970],
  ],
  [
    [50200, 13560],
    [50300, 14500],
    [51500, 15100],
  ],
  [
    [49020, 21700],
    [47410, 23170],
    [46680, 25250],
  ],
  [
    [51240, 26980],
    [51910, 27900],
    [51170, 29520],
  ],
  // Faults and crumbling spires of the east and south.
  [
    [55630, 7820],
    [56620, 6340],
    [58420, 5500],
  ],
  [
    [58190, 15320],
    [57440, 16210],
    [55450, 16350],
  ],
  [
    [57500, 20140],
    [57910, 21890],
    [59630, 23220],
  ],
  [
    [68550, 12450],
    [68200, 13400],
    [67600, 14020],
  ],
  [
    [70600, 24100],
    [68640, 22440],
    [67210, 22420],
  ],
  [
    [65460, 25680],
    [66960, 25400],
    [67960, 26420],
  ],
  [
    [13310, 39820],
    [14620, 39170],
    [14790, 38100],
  ],
  [
    [18350, 37610],
    [18470, 39890],
    [20400, 41900],
  ],
  [
    [14250, 46350],
    [15510, 45810],
    [16740, 45980],
  ],
  [
    [24800, 39510],
    [25240, 40650],
    [26430, 41300],
  ],
  [
    [34420, 45950],
    [33330, 44560],
    [32370, 44300],
  ],
  [
    [38800, 37500],
    [39910, 35960],
    [41700, 35430],
  ],
  [
    [38960, 42900],
    [40640, 44100],
    [41110, 45810],
  ],
  [
    [43620, 44370],
    [45240, 42840],
    [47640, 42080],
  ],
];
export function atSea(x, y, r = 0) {
  if (!edges.length || x > W || y > H) return false;
  return mainSea(x, y, r) && !(x>40000 && x<48000 && onBridge(x,y,r)) && !onIsle(x, y, r) && !(skybreakReady && isTrial(x, y, -r));
}
// The ocean outside the mainland, before adding islands.
export function mainSea(x, y, r = 0) {
  if (!edges.length || x > W || y > H) return false;
  return shoal(x, y) < r;
}
// Clearance around each mountain foot. This stays independent of decorative ridges and snow caps.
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
  const reach = Math.max(0, pad * 1.7);
  for (let i = Math.floor((x - reach) / PEAK_CELL); i <= Math.floor((x + reach) / PEAK_CELL); i++)
    for (let j = Math.floor((y - reach) / PEAK_CELL); j <= Math.floor((y + reach) / PEAK_CELL); j++) {
      const near = peakGrid.get(i * 4096 + j);
      if (!near) continue;
      for (const p of near) {
        const R = p.r * PEAK_DRAWN + pad;
        if (inside(p.drawn, (x - p.x) / R, (y - p.y) / R)) return true;
      }
    }
  return false;
}
// ---- What blocks under a range, for walking and for shots, spells and reach (combat/altitude.js): the rock of its pictures.
// Every foot has a circle, but a circle blocks only where the picture of its face stands on it (the outline of each
// picture: world/ridgeProfiles.js). The whole circles blocked before, and between two faces of a run that goes north the
// ground between the pictures was a wall: one saw the way through and could not take it. Where two wide faces meet, the
// rock painted between them (the joints of render/ridgeDepth.js) blocks as a circle of its own, so a range stays closed.
// Mount Hoarfrost blocks with its boxes (handed over by world/passes.js).
const ROCK_CELL = 256;
let rockGrid = null; // cell -> feet and joints that reach into it (built on first use, after buildRelief)
let massifs = [],
  massifBounds = null;
const faceOf = new Map(); // foot -> the face whose picture stands on it
export const peakJoints = [];
// Whether a face's rock stands at (x, y) of its foot's circle. r: the size of whoever asks, who is stopped at the rock's edge.
export function footBlocks(foot, x, y, r = 0) {
  const site = faceOf.get(foot),
    rock = site && FACE_ROCK[site.face];
  if (!rock) return true; // a joint, or a face without a picture
  if (r) {
    const d = Math.hypot(foot.x - x, foot.y - y),
      k = Math.min(1, r / Math.max(d, 1));
    x += (foot.x - x) * k;
    y += (foot.y - y) * k;
  }
  const u = ((x - site.x) / site.w) * (site.flip ? -1 : 1) + 0.5,
    i = Math.floor(u * rock[0].length);
  if (i < 0 || i >= rock[0].length) return false;
  const v = 100 + ((y - site.y - site.toe - site.slope * (x - site.x)) * 100) / site.h;
  if (v <= rock[0][i] + 2 || v >= rock[1][i]) return false;
  // The upper part of the rock is height, not ground: a peak points up, and one walks behind it (and is seen through
  // it there). Only the lower 55 % of each column stands on the ground and blocks, and all of it from where one
  // would be drawn in front of the picture (its place in the depth order is site.y).
  return v > rock[0][i] + (rock[1][i] - rock[0][i]) * 0.45 || y > site.y - 12;
}
export function rockAt(x, y) {
  if (!rockGrid) {
    rockGrid = new Map();
    for (const p of [...peaks, ...peakJoints])
      for (let cx = Math.floor((p.x - p.r) / ROCK_CELL); cx <= Math.floor((p.x + p.r) / ROCK_CELL); cx++)
        for (let cy = Math.floor((p.y - p.r) / ROCK_CELL); cy <= Math.floor((p.y + p.r) / ROCK_CELL); cy++) {
          const k = cx * 4096 + cy;
          if (!rockGrid.has(k)) rockGrid.set(k, []);
          rockGrid.get(k).push(p);
        }
  }
  const near = rockGrid.get(Math.floor(x / ROCK_CELL) * 4096 + Math.floor(y / ROCK_CELL));
  if (near) for (const p of near) if ((x - p.x) ** 2 + (y - p.y) ** 2 < p.r * p.r && footBlocks(p, x, y)) return true;
  const m = massifBounds;
  if (m && x > m.x && x < m.x2 && y > m.y && y < m.y2)
    for (const b of massifs) if (x > b.x && x < b.x + b.w && y > b.y && y < b.y + b.h) return true;
  return false;
}
export function buildRelief(keep, clear, wall, alone = []) {
  skybreakReady = false;
  peakRuns.length = peaks.length = edges.length = coastline.length = 0;
  buildIsles();
  // What stands on an isle needs no protection from the sea: the isle is dry land wherever the coast runs.
  keep = keep.filter((o) => o.coast === false || !onIsle(o.x, o.y));
  peakGrid = rockGrid = null;
  massifs = alone;
  massifBounds = alone.length
    ? {
        x: Math.min(...alone.map((b) => b.x)),
        y: Math.min(...alone.map((b) => b.y)),
        x2: Math.max(...alone.map((b) => b.x + b.w)),
        y2: Math.max(...alone.map((b) => b.y + b.h)),
      }
    : null;
  buildShore(keep, edges, coastline);
  for (const [idx, line] of mountains.entries()) {
    let run;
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
          regionAt(x,y).id==='abyss' || // Keep the Crimson-Frost shelf open on the atlas and in collision.
          atSea(x, y, r + 420) || // a walkable strip of shore between the mountains and the sea
          !clear(x, y, r) ||
          nearChasm(x, y, r + 113) ||
          nearPath(x, y, r + 65) ||
          rockFace(x, y, r + 150) ||
          onIsle(x, y, -(r + 300)) ||
          districts.some((d) => d.home && Math.hypot((x - d.x) / (d.rx + r), (y - d.y) / (d.ry + r)) < 0.75) ||
          keep.some((p) => Math.abs(p.x - x) < r + (p.margin || 145) && Math.abs(p.y - y) < r + (p.margin || 145))
        ) {
          run = undefined; // A road, river, or gate cut through the range here.
          continue;
        }
        const foot = { x, y, r, seed },
          last = run?.at(-1);
        if (!last || Math.hypot(x - last.x, y - last.y) > r + last.r) {
          run = [];
          peakRuns.push(run);
        }
        run.push(foot);
        peaks.push(foot);
        wall({ x: x - 2, y, x2: x + 2, y2: y, r, foot });
      }
    }
  }
  peaks.sort((a, b) => a.y - b.y);
}
// Which picture stands on each foot, and the rock between two wide faces (the same plan and joints as the renderer's).
// Called once the regions' borders are their final, winding ones (enableBorders(), world/passes.js): a face's rock goes
// by its region, and planned over the straight borders of world building, the feet near a border blocked by the
// outline of another picture than the one drawn there (east of Rimeglass: ice horns' rock under mossy spires).
export function planFaces(wall) {
  faceOf.clear();
  peakJoints.length = 0;
  for (const site of planRanges(peakRuns)) for (const foot of site.feet) faceOf.set(foot, site);
  for (const run of peakRuns)
    for (let i = 1; i < run.length; i++) {
      const a = run[i - 1],
        b = run[i];
      if (faceOf.get(a) === faceOf.get(b) || faceOf.get(a).w <= 550 || faceOf.get(b).w <= 550) continue;
      const dx = b.x - a.x,
        dy = b.y - a.y,
        k = a.r / (a.r + b.r) - (0.1 * dy) / Math.max(Math.hypot(dx, dy), 1),
        joint = { x: a.x + dx * k, y: a.y + dy * k, r: Math.min(a.r, b.r) * 0.6 };
      peakJoints.push(joint);
      wall({ x: joint.x - 2, y: joint.y, x2: joint.x + 2, y2: joint.y, r: joint.r });
    }
  rockGrid = null;
}
