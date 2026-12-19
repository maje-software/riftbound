// Coast samples and mountain footprints are shared by walking, map painting, and the field renderer.
import { OVERWORLD_WIDTH as W, SOUTHLANDS, SOUTH_BAND, world } from '../core/constants.js';
import { hash2, terrainSmooth } from '../core/math.js';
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
function outline(cx, cy, rx, ry, seed) {
  const pts = [];
  for (let i = 0; i < 72; i++) {
    const a = (i / 72) * 6.283,
      k = 1 + 0.1 * Math.sin(a * 3 + seed) + 0.07 * Math.sin(a * 7 + seed * 2) + 0.04 * Math.sin(a * 13 + seed);
    pts.push([cx + Math.cos(a) * rx * k, cy + Math.sin(a) * ry * k]);
  }
  return pts;
}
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
  isles.push({ id: 'isle', ground: 'isle', pts: outline(3200, 19950, 1700, 1250, 1.7) });
  // The Crooked Claw: a long finger of autumn woods that leaves Thornglade's coast, bends twice and ends in a curled tip
  // around a lagoon.
  isles.push({
    id: 'claw',
    ground: 'claw',
    pts: spine([
      [24150, 20350, 560],
      [24950, 20500, 380],
      [25900, 21000, 330],
      [26800, 21850, 430],
      [27700, 22250, 560],
      [28700, 22000, 380],
      [29400, 21100, 330],
      [29600, 19900, 300],
      [30300, 18950, 360],
      [31400, 18750, 330],
      [32300, 19400, 300],
      [32500, 20500, 260],
      [31900, 21300, 230],
      [31000, 21300, 200],
    ]),
  });
  for (const o of isles) {
    o.x0 = Math.min(...o.pts.map((q) => q[0]));
    o.x1 = Math.max(...o.pts.map((q) => q[0]));
    o.y0 = Math.min(...o.pts.map((q) => q[1]));
    o.y1 = Math.max(...o.pts.map((q) => q[1]));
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
function get(a, n) {
  const v = Math.max(0, Math.min(a.length - 1.001, n / 55)),
    i = Math.floor(v);
  return a[i] + (a[i + 1] - a[i]) * (v - i);
}
export function atSea(x, y, r = 0) {
  if (!edges.length || x > W || y > H) return false;
  return mainSea(x, y, r) && !onIsle(x, y, r);
}
// The sea along the four edges alone, without the isles.
export function mainSea(x, y, r = 0) {
  if (!edges.length || x > W || y > H) return false;
  return (
    (y < SEA_REACH && y - r < get(edges[0], x)) ||
    (y > H - SEA_REACH && H - y - r < get(edges[1], x)) ||
    (x < SEA_REACH && x - r < get(edges[2], y)) ||
    (x > W - SEA_REACH && W - x - r < get(edges[3], y))
  );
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
// The shape of the continent, edge by edge (north, south, west, east): [where, how deep, how wide]. Deep gulfs bite into
// the land; negative depths are capes and peninsulas that reach out to sea. The south list is the old continent's coast:
// only the two seas of the Southern Reaches still reach it.
const GULFS = [
  [
    [8550, 1040, 1140],
    [14200, 2600, 1500], // the Frostbite Fjord, north of the Shadow Wastes
    [17010, 1410, 1030],
    [20400, -700, 900], // Cape Hoarfrost
    [23760, 2900, 1700], // the Sporewater, a long northern gulf into the Mycelium
    [28400, -650, 1100],
    [33700, 2550, 1950],
  ],
  [
    [2930, 1730, 1200],
    [7000, -600, 1000], // the Cinder Horn
    [12060, 2300, 1820],
    [18300, 4300, 2100],
    [21800, -650, 900],
    [25740, 3300, 2100], // the Meridian Bight
    [32500, 2260, 1170],
  ],
  [
    [3660, 470, 700],
    [12300, 1500, 1000], // Wrecker's Cove, on the Cinder coast
    [12770, 1430, 850],
  ],
  [
    [3200, 2400, 1300], // the Bone Sound
    [4950, 940, 980],
    [8300, -700, 1100], // the Last Cape, the March's eastern point
    [11490, 2970, 990],
    [14300, 1700, 900],
  ],
];
// The Southern Reaches' own coast along the new south edge.
const SOUTH_COAST = [
  [9000, 1600, 900], // the Ashen Firth
  [15600, 2300, 1300], // Stonewater Bay
  [20200, -500, 800],
  [22900, 1400, 900],
];
const bite = (list, t) => list.reduce((sum, [p, h, w]) => sum + h * Math.exp(-(((t - p) / w) ** 2)), 0);
// How much of the south edge belongs to the Southern Reaches' land (1) rather than to one of its two seas (0).
export const southLand = (x) => terrainSmooth(5000, 6800, x) * (1 - terrainSmooth(24200, 25800, x));
export function buildRelief(keep, clear, wall) {
  peaks.length = edges.length = coastline.length = 0;
  buildIsles();
  // What stands on an isle needs no protection from the sea: the isle is dry land wherever the coast runs.
  keep = keep.filter((o) => o.coast === false || !onIsle(o.x, o.y));
  peakGrid = null;
  for (let j = 0; j < 4; j++) {
    const L = j < 2 ? W : H,
      arr = [],
      points = [];
    for (let i = 0; i <= Math.ceil(L / 55); i++) {
      const t = i * 55,
        n = t + j * 7760,
        k = j < 2 ? 1 : 0.59;
      let a =
        140 +
        k *
          (480 +
            270 * Math.sin(n / 825) +
            250 * Math.sin(n / 1330) +
            130 * Math.sin(n / 350) +
            70 * Math.cos(n / 91) +
            hash2(i, j) * 67);
      a += 1650 * Math.exp(-Math.min(t, L - t) / 1100);
      if (j === 1) {
        // The old continent's coast lies SOUTH_BAND further in; between the two seas the Southern Reaches reach the edge.
        const land = southLand(t);
        a = land * (a + bite(SOUTH_COAST, t)) + (1 - land) * (a + bite(GULFS[1], t) + SOUTH_BAND);
      } else a += bite(GULFS[j], t);
      for (const p of keep) {
        if (p.coast === false) continue; // only the mountains keep away from it; the sea may take it (passes.js moves it)
        const delta = Math.abs((j < 2 ? p.x : p.y) - t);
        if (delta > 3800) continue;
        const d = [p.y, H - p.y, p.x, W - p.x][j],
          b = p.margin || 180,
          // In the Southern Reaches the south coast curves away from what it spares more steeply, or a road near the
          // Claw would hold a whole shelf of land out into the sea beside it.
          slope = j === 1 && p.y > SOUTHLANDS ? 3 : 1.05;
        a = Math.min(a, d - b + Math.max(0, delta - b) * slope);
      }
      a = Math.min(SEA_REACH - 200, Math.max(12, a));
      arr.push(a);
      points.push(j < 2 ? [Math.min(t, L), j ? H - a : a] : [j === 2 ? a : W - a, Math.min(t, L)]);
    }
    edges.push(arr);
    coastline.push(points);
  }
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
