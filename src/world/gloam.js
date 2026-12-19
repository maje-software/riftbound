// The two long arms of the Gloamspine. One set of foot positions drives map relief, scenery, walking and flying.
export const passes = [
  { name: 'Rookfall Pass', x: 11810, y: 8050, a: -0.43 },
  { name: 'Veilspire Cut', x: 16575, y: 8380, a: -1.36 },
];
export const basin = { x: 14400, y: 13500 },
  rx = 2130,
  ry = 1940;
export function border(a) {
  const south = Math.max(0, Math.sin(a));
  return 1 + 0.055 * Math.cos(5 * a) + 0.03 * Math.sin(8 * a) + 0.4 * south * south;
}
function basinPoint(a) {
  const r = border(a);
  return [basin.x + rx * r * Math.cos(a), basin.y + ry * r * Math.sin(a)];
}
// The west branch hugs the road to the arena, then turns back under Veilspire's western wall.
// A short saddle north of the Arena links the cape to the inland chain.
const north = [
  [11655, 7720],
  [11505, 7280],
  [11560, 6830],
  [11625, 6350],
  [11810, 5880],
  [12120, 5590],
  [12800, 5480],
  [13460, 5160],
  [13900, 4950],
  [14165, 4580],
  [14190, 3870],
  [13910, 3180],
  [13970, 2560],
  [14580, 2130],
  [15100, 1870],
  [15600, 1400],
  [15950, 1350],
  [16480, 1730],
  [16780, 2080],
  [17060, 2650],
  [16950, 3140],
  [16210, 3470],
  [15930, 3630],
  [15460, 3720],
  [15060, 4070],
  [14960, 4550],
  [15120, 5140],
  [15520, 6040],
  [15320, 6470],
  [15160, 6930],
  [15250, 7590],
  [15740, 7910],
  [16205, 8265],
];
// The sides of the endgame basin ARE the southern mountains. Only its northern lip needs an inner wall.
const south = [
  [16945, 8490],
  [17400, 8830],
  [17970, 9410],
  [18350, 9990],
  [18500, 10440],
  [18220, 10850],
  [17490, 11190],
  [16990, 11510],
  [16760, 12050],
  [16610, 12730],
  ...Array.from({ length: 37 }, (_, i) => basinPoint((i * Math.PI) / 36)),
  [12150, 12930],
  [12400, 12300],
  [12710, 11960],
  [12870, 11530],
  [12660, 10870],
  [12200, 10500],
  [11940, 10010],
  [11760, 9630],
  [11710, 9100],
  [11960, 8380],
];
const lip = [-1, 1].map((d) =>
  Array.from({ length: 19 }, (_, i) => basinPoint(-Math.PI / 2 + d * (0.145 + ((Math.PI / 2 - 0.145) * i) / 18))),
);
function trace(anchors, phase, inner = false) {
  const points = [];
  for (let i = 1; i < anchors.length; i++) {
    const [x, y] = anchors[i - 1],
      [u, v] = anchors[i],
      d = Math.hypot(u - x, v - y),
      n = Math.ceil(d / 135);
    for (let k = 0; k < n; k++) {
      const t = k / n,
        seed = (phase + points.length * 0.618033989) % 1,
        bend = Math.sin(Math.PI * t) * Math.cos(seed * 10) * (inner ? 12 : 68);
      points.push({
        x: x + (u - x) * t - (bend * (v - y)) / d,
        y: y + (v - y) * t + (bend * (u - x)) / d,
        seed,
        r: inner ? 94 : 109 + seed * 42,
        inner,
      });
    }
  }
  const [x, y] = anchors.at(-1);
  points.push({ x, y, seed: phase, r: inner ? 94 : 113, inner });
  return points;
}
export const spines = [trace(north, 0.31), trace(south, 0.68), trace(lip[0], 0.55, true), trace(lip[1], 0.85, true)];
export const crags = spines.flat().sort((a, b) => a.y - b.y);
const cells = new Map(),
  size = 480;
// A spatial index avoids scanning the full range on every probe, including monster steering.
for (const p of crags) {
  const key = Math.floor(p.x / size) + 64 * Math.floor(p.y / size);
  if (!cells.has(key)) cells.set(key, []);
  cells.get(key).push(p);
}
export function onSpine(x, y, r = 16) {
  if (x < 11200 - r || x > 18900 + r || y < 1000 - r || y > 16900 + r) return false;
  const d = r + 155;
  for (let j = Math.floor((y - d) / size); j <= Math.floor((y + d) / size); j++)
    for (let i = Math.floor((x - d) / size); i <= Math.floor((x + d) / size); i++) {
      const q = cells.get(i + j * 64);
      if (q) for (const p of q) if ((x - p.x) ** 2 + (y - p.y) ** 2 < (p.r + r) ** 2) return true;
    }
  return false;
}

// The map's dotted bearing should bend at the mountain passes. A small visibility graph is sufficient:
// these are landmarks, not step-by-step instructions for every riverbank or village.
const stations = [
  ...passes,
  ...[
    [11220, 8140],
    [12320, 8170],
    [13080, 9450],
    [13150, 7180],
    [14600, 8880],
    [15580, 9750],
    [16020, 8930],
    [16820, 7580],
    [18760, 8640],
    [15900, 6960],
    [16480, 4330],
    [11900, 11280],
    [10990, 6380],
    [12400, 4740],
    [13620, 3420],
    [15500, 2600],
    [14550, 4270],
    [14510, 5600],
    [13250, 1490],
    [15470, 860],
    [17730, 2000],
    [19160, 10610],
    [17450, 12390],
    [16610, 15370],
    [15200, 16930],
    [13200, 16430],
    [11450, 13740],
    [14400, 10900],
    [14400, 12115],
    [14400, 13600],
    [14780, 14750],
    [15610, 13100],
    [13030, 13580],
  ].map(([x, y]) => ({ x, y })),
];
const distance = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
function visible(a, b, locked) {
  const count = Math.ceil(distance(a, b) / 42);
  for (let j = 1; j < count; j++) {
    const x = a.x + ((b.x - a.x) * j) / count,
      y = a.y + ((b.y - a.y) * j) / count;
    if (onSpine(x, y, 24)) return false;
    const dx = Math.abs(x - 14400);
    if (dx < 270 && Math.abs(y - 11560) < 168 && (locked || dx > 103)) return false;
  }
  return true;
}
const graphs = [];
let last;
export function spineRoute(from, goal, locked) {
  if (last && last.locked === locked && last.end.x === goal.x && last.end.y === goal.y && distance(last.start, from) < 70)
    return last.path;
  let to = goal;
  // A sealed Nightgate is the useful destination if the objective is still locked behind it.
  const inside = ({ x, y }) => {
    const a = (x - basin.x) / rx,
      b = (y - basin.y) / ry;
    return Math.hypot(a, b) < border(Math.atan2(b, a));
  };
  if (locked && inside(to) !== inside(from)) to = { x: 14400, y: inside(from) ? 11900 : 11200 };
  const path = [to];
  last = { locked, start: { ...from }, end: { ...goal }, path };
  if (visible(from, to, locked)) return path;
  const graph = (graphs[Number(locked)] ??= stations.map((a) =>
    stations.map((b) => (visible(a, b, locked) ? distance(a, b) : Infinity)),
  ));
  const scores = stations.map((p) => (visible(from, p, locked) ? distance(from, p) : Infinity));
  const prev = new Int16Array(stations.length).fill(-1),
    done = new Set();
  let end = -1,
    best = Infinity;
  for (;;) {
    let i = -1,
      cost = best;
    for (let j = 0; j < stations.length; j++)
      if (!done.has(j) && scores[j] < cost) {
        cost = scores[j];
        i = j;
      }
    if (i < 0) break;
    done.add(i);
    const p = stations[i],
      d = distance(p, to);
    if (cost + d < best && visible(p, to, locked)) {
      best = cost + d;
      end = i;
    }
    for (let j = 0; j < stations.length; j++)
      if (cost + graph[i][j] < scores[j]) {
        scores[j] = cost + graph[i][j];
        prev[j] = i;
      }
  }
  if (end === -1) path.length = 0;
  while (end !== -1) {
    path.unshift(stations[end]);
    end = prev[end];
  }
  return path;
}
