// Charted headlands in world coordinates. A closed spline lets the coast double back
// on itself, with fjords behind spits and narrow straits between neighbouring capes.
import { cutSound } from './sound.js';
import { OVERWORLD_WIDTH as width, world } from '../core/constants.js';
import { hash2, terrainNoise } from '../core/math.js';
const mainland = [
  // The salt marsh and frost coast. Leave a skerry on each side of the frozen river.
  [660, 8080],
  [880, 6280],
  [2000, 5860],
  [3120, 4880],
  [1900, 3960],
  [940, 4880],
  [440, 3220],
  [2520, 2200],
  [4620, 2100],
  [6270, 1980],
  [4930, 1780],
  [5440, 1040],
  [6860, 2320],
  [8420, 760],
  [11240, 840],
  [13800, 1700],
  [16060, 1180],
  [16980, 2500],
  [14800, 3740],
  [14740, 5100],
  [16140, 4640],
  [17300, 5380],
  [18240, 3540],
  [19600, 1260],
  [21020, 220],
  [22700, 720],
  [23080, 2060],
  [24900, 2200],
  [26600, 3100],
  [26600, 4120],
  [23140, 5040],
  [25000, 7080],
  [26700, 5880],
  [27600, 3620],
  // Split by a sheltered bight behind the Gloamspine.
  [28020, 1800],
  [29300, 860],
  [32760, 400],
  [34520, 1400],
  [37500, 2080],
  [39360, 1300],
  [39720, 460],
  [41900, 640],
  [44480, 1720],
  [46210, 1360],
  [47800, 2900],
  [46750, 3350],
  [47900, 5160],
  [46840, 6770],
  [47130, 7930],
  [48000, 6150],
  [49280, 7600],
  [51220, 6660],
  [52360, 4220],
  [54480, 3900],
  [53580, 2600],
  [51340, 1960],
  [50100, 2380],
  [50520, 940],
  [53940, 720],
  [56360, 2060],
  // The far eastern shelf: a hooked cape and an indented sound.
  [58200, 2080],
  [58690, 3350],
  [59760, 2360],
  [59720, 1160],
  [60400, 220],
  [63100, 820],
  [64680, 2560],
  [66400, 2340],
  [67680, 740],
  [68120, 2820],
  [71000, 2200],
  [72920, 2800],
  [73300, 4800],
  [71100, 5220],
  [69960, 4460],
  [66260, 4420],
  [63160, 6980],
  [61880, 11140],
  [64260, 8220],
  [65260, 10800],
  [67160, 8240],
  [67880, 9440],
  [70320, 6600],
  [71760, 7480],
  [71420, 9120],
  [69200, 10380],
  [70280, 11800],
  [73000, 12700],
  [72060, 14280],
  [73480, 16560],
  [72340, 18560],
  [70080, 18040],
  [67560, 18300],
  [64200, 17220],
  [63080, 18440],
  [61100, 17720],
  [60880, 20620],
  [63220, 19360],
  [64060, 21240],
  [67760, 20360],
  [67960, 22520],
  [69320, 23740],
  [71620, 22340],
  [72520, 22880],
  [71660, 25340],
  [69320, 24440],
  [68840, 25740],
  [71100, 27740],
  [70800, 29500],
  [73140, 30500],
  [73000, 33920],
  [71360, 34460],
  [68800, 33060],
  [67580, 34700],
  [67640, 32000],
  [68460, 30500],
  [66240, 27400],
  [64700, 29080],
  [65020, 31560],
  [63800, 34400],
  [61000, 36000],
  // Meridian's southern deltas, then the inlet behind the Crooked Claw.
  [62000, 33600],
  [59880, 32040],
  [57200, 32000],
  [56000, 30800],
  [59200, 30000],
  [59640, 27680],
  [56500, 28120],
  [54600, 26280],
  [53820, 29240],
  [53760, 30960],
  [53400, 34020],
  [50820, 35080],
  [48200, 32860],
  [45840, 34880],
  [47360, 36300],
  [52840, 36300],
  [53960, 39240],
  [52120, 37300],
  [50000, 39640],
  [49460, 41520],
  [51080, 43100],
  [49400, 43800],
  [46980, 42740],
  [45560, 44500],
  [46600, 46100],
  [45140, 47560],
  [42100, 46840],
  [40160, 47880],
  [38040, 46840],
  [36480, 43740],
  [35240, 45460],
  [35040, 47780],
  [31560, 47720],
  // Stonewater Bay bends inland beyond two unequal arms.
  [29040, 45620],
  [30240, 43640],
  [33300, 42540],
  [32880, 40920],
  [30820, 41580],
  [28940, 40460],
  [27440, 43500],
  [28040, 47120],
  [25800, 47400],
  [23280, 48300],
  [19780, 47980],
  [19260, 45780],
  [20460, 44980],
  [18820, 43880],
  [16980, 44920],
  [16260, 47460],
  [13800, 48180],
  [11880, 47080],
  [10240, 47960],
  [8420, 46800],
  [10040, 46220],
  [10980, 43240],
  [10960, 39080],
  [12400, 37620],
  [12280, 35520],
  [9900, 36280],
  [8340, 35580],
  [9760, 33520],
  [8900, 30860],
  [7280, 33200],
  [5760, 33140],
  [4840, 30260],
  [4180, 32420],
  [2580, 32840],
  [640, 31640],
  [780, 28860],
  [3340, 27540],
  [6400, 27600],
  [3960, 26900],
  [2920, 26000],
  [4140, 23820],
  [2480, 24920],
  [1920, 23200],
  [3400, 21920],
  [2240, 21080],
  [600, 19300],
  [280, 16560],
  [1120, 14120],
  [2280, 12860],
  [640, 10740],
  // Saltwind City opens to the west. Keep the entrance wide enough for the packet ship.
  [1010, 10640],
  [1310, 10560],
  [1300, 10080],
  [870, 10015],
  [1240, 9280],
];
// Gullrest's ferry lands on the northern lee.
export const gullrest = [
  [2220, 39640],
  [3500, 38380],
  [4880, 38300],
  [5660, 37040],
  [6880, 36680],
  [8460, 37680],
  [8240, 38700],
  [9740, 39440],
  [10340, 41000],
  [9560, 42320],
  [7920, 42020],
  [7460, 43120],
  [8320, 44960],
  [7020, 44180],
  [5720, 42640],
  [4180, 41920],
  [2900, 43680],
  [1240, 41880],
  [1500, 40680],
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
  cutSound(depth,cols,rows,step,keep);
  // The road and the pier protect nearby dry land. Reopen the tapered shipping channel
  // after that pass, up to the outer end of the fixed waterfront.
  for (let j = Math.floor(9720 / step); j <= Math.ceil(10960 / step); j++) {
    const v = Math.abs(j * step - 10321);
    for (let i = 1; i * step < 1450; i++) {
      const k = i + j * cols,
        x = i * step;
      const inlet = Math.max(x - 1300, v - 235 - 0.2 * (1300 - x));
      depth[k] = Math.min(depth[k], inlet);
    }
  }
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
