// The two long arms of the Gloamspine. One set of foot positions drives map relief, scenery, walking and flying.
export const passes = [
  { name: 'Rookfall Pass', x: 23620, y: 16100, a: -0.43 },
  { name: 'Lumenfall Cut', x: 33150, y: 16760, a: -1.36 },
];
// The Nightgate in the basin's northern lip: its middle, half the width of its wall and half its opening (world/umbrage.js).
export const arch = { x: 28800, y: 23120 },
  ARCH_WALL = 225,
  ARCH_OPENING = 132;
export const basin = { x: 28800, y: 27000 },
  rx = 4260,
  ry = 3880;
export function border(a) {
  const south = Math.max(0, Math.sin(a));
  return 1 + 0.055 * Math.cos(5 * a) + 0.03 * Math.sin(8 * a) + 0.4 * south * south;
}
function basinPoint(a) {
  const r = border(a);
  return [basin.x + rx * r * Math.cos(a), basin.y + ry * r * Math.sin(a)];
}
// The west branch hugs the road to the arena, then turns back under Lumenfall's western wall.
// A short saddle north of the Arena links the cape to the inland chain.
const north = [
  [23465, 15770],
  [23310, 15440],
  [23010, 14560],
  [23120, 13660],
  [23250, 12700],
  [23620, 11760],
  [24240, 11180],
  [25600, 10960],
  [26920, 10320],
  [27800, 9900],
  [28330, 9160],
  [28380, 7740],
  [27820, 6360],
  [27940, 5120],
  [29160, 4260],
  [30200, 3740],
  [31200, 2800],
  [31900, 2700],
  [32960, 3460],
  [33560, 4160],
  [34120, 5300],
  [33900, 6280],
  [32420, 6940],
  [31860, 7260],
  [30920, 7440],
  [30120, 8140],
  [29920, 9100],
  [30240, 10280],
  [31040, 12080],
  [30640, 12940],
  [30320, 13860],
  [30500, 15180],
  [31480, 15820],
  [32410, 16530],
  [32780, 16645],
];
// The sides of the endgame basin ARE the southern mountains. Only its northern lip needs an inner wall.
const south = [
  [33520, 16870],
  [33890, 16980],
  [34800, 17660],
  [35940, 18820],
  [36700, 19980],
  [37000, 20880],
  [36440, 21700],
  [34980, 22380],
  [33980, 23020],
  [33520, 24100],
  [33220, 25460],
  ...Array.from({ length: 37 }, (_, i) => basinPoint((i * Math.PI) / 36)),
  [24300, 25860],
  [24800, 24600],
  [25420, 23920],
  [25740, 23060],
  [25320, 21740],
  [24400, 21000],
  [23880, 20020],
  [23520, 19260],
  [23420, 18200],
  [23920, 16760],
  [23770, 16430],
];
const lip = [-1, 1].map((d) =>
  Array.from({ length: 19 }, (_, i) => basinPoint(-Math.PI / 2 + d * (0.0725 + ((Math.PI / 2 - 0.0725) * i) / 18))),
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

// Southwest of Nightgate, join the two walls at the mouth of the old blind trail.
// Run the saddle down its length so there are no trapped pockets behind it.
const westSaddle = [
  [25464, 23912],
  [25790, 23935],
  [25608, 24002],
  [25168, 24456],
  [25026, 24650],
  [24903, 24952],
  [24742, 25156],
  [24718, 25292],
  [24500, 25840],
  [24528, 26072],
];
export const spines = [
  trace(north, 0.31),
  trace(south, 0.68),
  trace(lip[0], 0.55, true),
  trace(lip[1], 0.85, true),
  trace(westSaddle, 0.43, true).map((p) => ({ ...p, r: 136 })),
  // Seal the narrow pocket east of the main ridge, leaving the two named passes open.
  trace(
    [
      [32828, 25704],
      [33077, 25727],
      [32978, 25864],
      [33035, 26038],
      [33116, 26204],
      [33151, 26390],
    ],
    0.16,
    true,
  ).map((p) => ({ ...p, r: 138 })),
];
export const crags = spines.flat().sort((a, b) => a.y - b.y);
const cells = new Map(),
  size = 480;
// A spatial index avoids scanning the full range on every probe, including monster steering.
for (const p of crags) {
  const key = Math.floor(p.x / size) + 256 * Math.floor(p.y / size);
  if (!cells.has(key)) cells.set(key, []);
  cells.get(key).push(p);
}
export function onSpine(x, y, r = 16) {
  if (x < 22400 - r || x > 37800 + r || y < 2000 - r || y > 33800 + r) return false;
  const d = r + 155;
  for (let j = Math.floor((y - d) / size); j <= Math.floor((y + d) / size); j++)
    for (let i = Math.floor((x - d) / size); i <= Math.floor((x + d) / size); i++) {
      const q = cells.get(i + j * 256);
      if (q) for (const p of q) if ((x - p.x) ** 2 + (y - p.y) ** 2 < (p.r + r) ** 2) return true;
    }
  return false;
}

// The map's dotted bearing should bend at the mountain passes. A small visibility graph is sufficient:
// these are landmarks, not step-by-step instructions for every riverbank or village.
const stations = [
  ...passes,
  ...[
    [22440, 16280],
    [24640, 16340],
    [26160, 18900],
    [26300, 14360],
    [29200, 17760],
    [31160, 19500],
    [32040, 17860],
    [33640, 15160],
    [37520, 17280],
    [31800, 13920],
    [32960, 8660],
    [23800, 22560],
    [21980, 12760],
    [24800, 9480],
    [27240, 6840],
    [31000, 5200],
    [29100, 8540],
    [29020, 11200],
    [26500, 2980],
    [30940, 1720],
    [35460, 4000],
    [38320, 21220],
    [34900, 24780],
    [33220, 30740],
    [30400, 33860],
    [26400, 32860],
    [22900, 27480],
    [arch.x, arch.y - 1320],
    [arch.x, arch.y + 1110],
    [28800, 27200],
    [29560, 29500],
    [31220, 26200],
    [26060, 27160],
  ].map(([x, y]) => ({ x, y })),
];
const distance = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
function visible(a, b, locked) {
  const count = Math.ceil(distance(a, b) / 42);
  for (let j = 1; j < count; j++) {
    const x = a.x + ((b.x - a.x) * j) / count,
      y = a.y + ((b.y - a.y) * j) / count;
    if (onSpine(x, y, 24)) return false;
    const dx = Math.abs(x - arch.x);
    if (dx < ARCH_WALL + 45 && Math.abs(y - arch.y) < 168 && (locked || dx > ARCH_OPENING - 29)) return false;
  }
  return true;
}
const inside = ({ x, y }) => {
  const a = (x - basin.x) / rx,
    b = (y - basin.y) / ry;
  return Math.hypot(a, b) < border(Math.atan2(b, a));
};
const graphs = [[], []]; // how far each station is from the others in sight, found when a search reaches it
const SERVES = 700; // how far a found route is followed before the whole range is searched again
let last; // the route in use: its goal, where it was found (start) and where it was last looked at (at)
export function spineRoute(from, goal, locked) {
  const home = inside(from);
  if (last && last.locked === locked && last.home === home && last.end.x === goal.x && last.end.y === goal.y) {
    const { path } = last;
    if (distance(last.at, from) < 70) return path;
    if (path.length && distance(last.start, from) < SERVES && visible(from, path[0], locked)) {
      // Leave out a bend as soon as what follows it is in sight.
      while (path.length > 1 && visible(from, path[1], locked)) path.shift();
      last.at = { ...from };
      return path;
    }
  }
  let to = goal;
  // A sealed Nightgate is the useful destination if the objective is still locked behind it.
  if (locked && inside(to) !== home) to = { x: arch.x, y: arch.y + (home ? 340 : -360) };
  const path = [to];
  last = { locked, home, start: { ...from }, at: { ...from }, end: { ...goal }, path };
  if (visible(from, to, locked)) return path;
  const graph = graphs[Number(locked)];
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
    const reach = (graph[i] ??= stations.map((b) => (visible(p, b, locked) ? distance(p, b) : Infinity)));
    for (let j = 0; j < stations.length; j++)
      if (cost + reach[j] < scores[j]) {
        scores[j] = cost + reach[j];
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
