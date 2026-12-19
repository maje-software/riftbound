// Charted headlands in world coordinates. A closed spline lets the coast double back
// on itself, with fjords behind spits and narrow straits between neighbouring capes.
import { OVERWORLD_WIDTH as width, world } from '../core/constants.js';
import { hash2, terrainNoise } from '../core/math.js';
const mainland = [
  // The salt marsh and frost coast. Leave a skerry on each side of the frozen river.
  [330, 4040],
  [440, 3140],
  [1000, 2930],
  [1560, 2440],
  [950, 1980],
  [470, 2440],
  [220, 1610],
  [1260, 1100],
  [3430, 1160],
  [4210, 380],
  [5620, 420],
  [6900, 850],
  [8030, 590],
  [8490, 1250],
  [7400, 1870],
  [7370, 2550],
  [8070, 2320],
  [8650, 2690],
  [9120, 1770],
  [9800, 630],
  [10510, 110],
  [11350, 360],
  [11540, 1030],
  [12450, 1100],
  [13300, 1550],
  [13300, 2060],
  [11570, 2520],
  [12500, 3540],
  [13350, 2940],
  [13800, 1810],
  // Split by a sheltered bight behind the Gloamspine.
  [14010, 900],
  [14650, 430],
  [16380, 200],
  [17260, 700],
  [18750, 1040],
  [19680, 650],
  [19860, 230],
  [20950, 320],
  [22240, 860],
  [22490, 1800],
  [23040, 2050],
  [22770, 3900],
  [23530, 5170],
  [23380, 3260],
  [24640, 3800],
  [25610, 3330],
  [26180, 2110],
  [27240, 1950],
  [26790, 1300],
  [25670, 980],
  [25050, 1190],
  [25260, 470],
  [26970, 360],
  [28180, 1030],
  // The far eastern shelf: a hooked cape and an indented sound.
  [29100, 1040],
  [30200, 110],
  [31550, 410],
  [32340, 1280],
  [33200, 1170],
  [33840, 370],
  [34060, 1410],
  [35500, 1100],
  [36460, 1400],
  [36650, 2400],
  [35550, 2610],
  [34980, 2230],
  [33130, 2210],
  [31580, 3490],
  [30940, 5570],
  [32130, 4110],
  [32630, 5400],
  [33580, 4120],
  [33940, 4720],
  [35160, 3300],
  [35880, 3740],
  [35710, 4560],
  [34600, 5190],
  [35140, 5900],
  [36500, 6350],
  [36030, 7140],
  [36740, 8280],
  [36170, 9280],
  [35040, 9020],
  [33780, 9150],
  [32100, 8610],
  [31540, 9220],
  [30550, 8860],
  [30440, 10310],
  [31610, 9680],
  [32030, 10620],
  [33880, 10180],
  [33980, 11260],
  [34660, 11870],
  [35810, 11170],
  [36260, 11440],
  [35830, 12670],
  [34660, 12220],
  [34420, 12870],
  [35550, 13870],
  [35400, 14750],
  [36570, 15250],
  [36500, 16960],
  [35680, 17230],
  [34400, 16530],
  [33790, 17350],
  [33820, 16000],
  [34230, 15250],
  [33120, 13700],
  [32350, 14540],
  [32510, 15780],
  [31900, 17200],
  [30500, 18000],
  // Meridian's southern deltas, then the inlet behind the Crooked Claw.
  [31000, 16800],
  [29940, 16020],
  [28600, 16000],
  [28000, 15400],
  [29600, 15000],
  [29820, 13840],
  [28250, 14060],
  [27300, 13140],
  [26910, 14620],
  [26880, 15480],
  [26700, 17010],
  [25410, 17540],
  [24100, 16430],
  [22920, 17440],
  [23680, 18150],
  [26420, 18150],
  [26980, 19620],
  [26060, 18650],
  [25000, 19820],
  [24730, 20760],
  [25540, 21550],
  [24700, 21900],
  [23490, 21370],
  [22780, 22250],
  [23300, 23050],
  [22570, 23780],
  [21050, 23420],
  [20080, 23940],
  [19020, 23420],
  [18240, 21870],
  [17620, 22730],
  [17520, 23890],
  [15780, 23860],
  // Stonewater Bay bends inland beyond two unequal arms.
  [14520, 22810],
  [15120, 21820],
  [16650, 21270],
  [16440, 20460],
  [15410, 20790],
  [14470, 20230],
  [13720, 21750],
  [14020, 23560],
  [12900, 23700],
  [11640, 24150],
  [9890, 23990],
  [9630, 22890],
  [10230, 22490],
  [9410, 21940],
  [8490, 22460],
  [8130, 23730],
  [6900, 24090],
  [5940, 23540],
  [5120, 23980],
  [4210, 23400],
  [5020, 23110],
  [5490, 21620],
  [5480, 19540],
  [6200, 18810],
  [6140, 17760],
  [4950, 18140],
  [4170, 17790],
  [4880, 16760],
  [4450, 15430],
  [3640, 16600],
  [2880, 16570],
  [2420, 15130],
  [2090, 16210],
  [1290, 16420],
  [320, 15820],
  [390, 14430],
  [1670, 13770],
  [3200, 13800],
  [1980, 13450],
  [1460, 13000],
  [2070, 11910],
  [1240, 12460],
  [960, 11600],
  [1700, 10960],
  [1120, 10540],
  [300, 9650],
  [140, 8280],
  [560, 7060],
  [1140, 6430],
  [290, 5360],
  [620, 4640],
];
// Gullrest's ferry lands on the northern lee.
export const gullrest = [
  [1110, 19820],
  [1750, 19190],
  [2440, 19150],
  [2830, 18520],
  [3440, 18340],
  [4230, 18840],
  [4120, 19350],
  [4870, 19720],
  [5170, 20500],
  [4780, 21160],
  [3960, 21010],
  [3730, 21560],
  [4160, 22480],
  [3510, 22090],
  [2860, 21320],
  [2090, 20960],
  [1450, 21840],
  [620, 20940],
  [750, 20340],
];
// Uniform cubic B-splines stay in the control polygon near narrow peninsulas.
// Displace each point along its normal at three wavelengths for ledges, coves and shingle.
export function shoreline(knots, rough = 1) {
  const out = [],
    n = knots.length;

  for (let i = 0; i < n; i++) {
    const a = knots[(i + n - 1) % n],
      b = knots[i],
      c = knots[(i + 1) % n],
      d = knots[(i + 2) % n];
    const count = Math.max(4, Math.ceil(Math.hypot(c[0] - b[0], c[1] - b[1]) / 48));
    for (let j = 0; j < count; j++) {
      const t = j / count,
        v = 1 - t;
      const sample = (k) =>
        (a[k] * v ** 3 + b[k] * (4 - 6 * t * t + 3 * t ** 3) + c[k] * (4 - 6 * v * v + 3 * v ** 3) + d[k] * t ** 3) / 6;
      out.push([sample(0), sample(1)]);
    }
  }
  return out.map(([x, y], i) => {
    const p = out[(i + out.length - 1) % out.length],
      q = out[(i + 1) % out.length];
    const dx = q[0] - p[0],
      dy = q[1] - p[1],
      norm = Math.hypot(dx, dy) || 1;

    const exposure = terrainNoise(x, y, 1300, 277) + 0.1;
    const f =
      rough *
      exposure *
      (380 * (terrainNoise(x, y, 312, 48) - 0.5) + 145 * (terrainNoise(x, y, 120, 99) - 0.5) + (hash2(i, 82) - 0.5) * 58);
    return [x + (dy * f) / norm, y - (dx * f) / norm];
  });
}

// Signed distance on a 36-unit grid. The same samples drive collision, beach outlines
// and the chart. A lookup stays constant-time even in a deeply folded estuary.
const step = 36,
  cols = Math.ceil(width / step) + 1,
  rows = Math.ceil(world.h / step) + 1;
let depth;
export function shoal(x, y) {
  if (!depth) return 1e6;
  if (x <= 0 || y <= 0 || x >= width || y >= world.h) return -1e6;
  const a = x / step,
    b = y / step,
    i = Math.floor(a),
    j = Math.floor(b),
    k = i + j * cols,
    u = a - i,
    v = b - j;
  return (depth[k] * (1 - u) + depth[k + 1] * u) * (1 - v) + (depth[k + cols] * (1 - u) + depth[k + cols + 1] * u) * v;
}
function distances(points) {
  depth = new Float32Array(cols * rows);
  const cuts = Array.from({ length: rows }, () => []);
  for (let i = 0; i < points.length; i++) {
    const [ax, ay] = points[i],
      [bx, by] = points[(i + 1) % points.length];
    for (let j = Math.ceil(Math.min(ay, by) / step); j * step < Math.max(ay, by); j++) {
      if (cuts[j]) cuts[j].push(ax + ((j * step - ay) * (bx - ax)) / (by - ay));
    }
  }
  for (let j = 0; j < rows; j++) {
    const row = cuts[j].sort((a, b) => a - b);
    for (let i = 0; i + 1 < row.length; i += 2)
      depth.fill(1, j * cols + Math.max(0, Math.ceil(row[i] / step)), j * cols + Math.min(cols, Math.ceil(row[i + 1] / step)));
  }
  // A pair of chamfer passes measures distance inward and outward from the waterline.
  const dist = new Float32Array(depth.length).fill(1e5),
    diag = Math.SQRT2 * step;
  for (let j = 1; j < rows; j++)
    for (let i = 1, k = j * cols + 1; i < cols; i++, k++) {
      if (depth[k] !== depth[k - 1]) dist[k] = dist[k - 1] = step / 2;
      if (depth[k] !== depth[k - cols]) dist[k] = dist[k - cols] = step / 2;
    }
  for (let j = 1; j < rows; j++)
    for (let i = 1, k = j * cols + 1; i < cols - 1; i++, k++)
      dist[k] = Math.min(
        dist[k],
        dist[k - 1] + step,
        dist[k - cols] + step,
        dist[k - cols - 1] + diag,
        dist[k - cols + 1] + diag,
      );
  for (let j = rows - 2; j > 0; j--)
    for (let i = cols - 2, k = (j + 1) * cols - 2; i > 0; i--, k--)
      dist[k] = Math.min(
        dist[k],
        dist[k + 1] + step,
        dist[k + cols] + step,
        dist[k + cols + 1] + diag,
        dist[k + cols - 1] + diag,
      );
  for (let i = 0; i < dist.length; i++) depth[i] = dist[i] * (depth[i] ? 1 : -1);
}
function shelter(x, y, r) {
  // A soft union around a protected place avoids straight ramps at roads and keeps.
  const width = 220,
    radius = r + width;
  for (let j = Math.max(1, Math.floor((y - radius) / step)); j < rows - 1 && j * step < y + radius; j++)
    for (let i = Math.max(1, Math.floor((x - radius) / step)); i < cols - 1 && i * step < x + radius; i++) {
      const k = j * cols + i,
        d = r - Math.hypot(i * step - x, j * step - y),
        a = depth[k];
      const smooth = Math.max(0, 1 - Math.abs(d - a) / width);
      depth[k] = Math.max(a, d) + smooth * smooth * width * 0.25;
    }
}
function protect(keep, points) {
  for (const p of keep) {
    if (p.coast === false) continue;
    const x = p.x,
      y = p.y,
      r = (p.margin || 180) + 35,
      under = shoal(x, y);
    if (under > r + 250) continue;
    // Only a seeded site outside the designed outline needs a neck of land.
    if (under < 0) {
      let best = Infinity,
        bx = x,
        by = y;
      for (const [px, py] of points) {
        const d = (px - x) ** 2 + (py - y) ** 2;
        if (d < best) {
          best = d;
          bx = px;
          by = py;
        }
      }
      const n = Math.ceil(Math.sqrt(best) / 120);
      for (let k = 1; k <= n; k++) shelter(x + ((bx - x) * k) / n, y + ((by - y) * k) / n, r + 40);
    }
    shelter(x, y, r);
  }
}
// Trace zero crossings once for both renderers. Each edge has a stable integer id.
function trace() {
  const graph = new Map();
  function link(a, b) {
    if (!graph.has(a)) graph.set(a, []);
    graph.get(a).push(b);
    if (!graph.has(b)) graph.set(b, []);
    graph.get(b).push(a);
  }
  for (let j = 0; j < rows - 1; j++)
    for (let i = 0, k = j * cols; i < cols - 1; i++, k++) {
      const a = depth[k] > 0,
        b = depth[k + 1] > 0,
        c = depth[k + 1 + cols] > 0,
        d = depth[k + cols] > 0;
      if (a === b && a === c && a === d) continue;
      const top = 2 * k,
        left = top + 1,
        right = left + 2,
        bottom = top + cols * 2;
      if (a === c && b === d) {
        link(top, right);
        link(left, bottom);
        continue;
      }
      const hit = [];
      if (a !== b) hit.push(top);
      if (b !== c) hit.push(right);
      if (c !== d) hit.push(bottom);
      if (d !== a) hit.push(left);
      link(hit[0], hit[1]);
    }
  const loops = [];
  for (const root of graph.keys()) {
    let id = root;
    const pts = [];
    while (graph.has(id)) {
      const k = id >> 1,
        dy = id & 1,
        dx = 1 - dy,
        a = depth[k],
        b = depth[k + dx + dy * cols],
        v = a / (a - b);
      pts.push([((k % cols) + v * dx) * step, (Math.floor(k / cols) + v * dy) * step]);
      const pair = graph.get(id);
      graph.delete(id);
      id = graph.has(pair[0]) ? pair[0] : pair[1];
    }
    if (pts.length > 2) loops.push(pts);
  }
  return loops;
}
export function buildShore(keep, edges, loops) {
  const path = shoreline(mainland);
  distances(path);
  protect(keep, path);
  // Round the last grid corner while retaining the small shore notches.
  const field = depth.slice();
  for (let j = 1; j < rows - 1; j++)
    for (let i = 1, k = j * cols + 1; i < cols - 1; i++, k++)
      depth[k] = (4 * field[k] + field[k + 1] + field[k - 1] + field[k + cols] + field[k - cols]) / 8;
  loops.push(...trace());
  // Retain the four outer soundings exposed to the debug tools.
  for (let j = 0; j < 4; j++) {
    const length = j < 2 ? width : world.h,
      limit = j < 2 ? world.h : width,
      samples = [];
    for (let t = 0; t <= length + 55; t += 55) {
      const q = Math.min(t, length);
      let d = 0;
      while (d < limit && shoal(j < 2 ? q : j === 2 ? d : width - d, j < 2 ? (j === 0 ? d : world.h - d) : q) < 0) d += step;
      samples.push(d);
    }
    edges.push(samples);
  }
}
