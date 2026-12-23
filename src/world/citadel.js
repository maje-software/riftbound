// Blackwake. The basin edge, roads, vents and architecture are shared by the atlas, collision and cave art.
import { DEEP } from '../core/constants.js';
import { clamp } from '../core/math.js';

const { abs, cos, sin, hypot, PI } = Math;
export const citadel = { name: 'Blackwake Hold', x: 18360, y: DEEP + 17990 };
// South ramp. Distances are measured from the door, in the same coordinates
// as the ward roads. The transverse road remains open above the first pair.
export const ramp = { head: 288, foot: 752, apron: 816, rim: 61, pylons: [302, 515, 732] };
export const rampWidth = (y) => 158 + 78 * clamp((y - ramp.head) / (ramp.foot - ramp.head), 0, 1);
export const pylonX = (y) => rampWidth(y) + 34; // how far from the middle the buttresses stand
const site = (x, y, name, bit, colour) => ({ x: citadel.x + x, y: citadel.y + y, name, bit, colour });
// way: where each lies, as seen from the hold (for the hints).
export const wards = [
  { ...site(-1610, 210, 'Cinder Kiln', 1, '#ffa143'), way: 'WEST' },
  { ...site(1340, -795, 'The Silent Cage', 2, '#7ae6f8'), way: 'NORTHEAST' },
  { ...site(735, 1490, 'Well of Names', 4, '#e994ff'), way: 'SOUTH' },
];
// The mine roads. mouth: where each comes through the rim of the basin, and how wide it stays free of talus.
export const sideDoors = [
  { ...site(-1210, -1580, 'The Copper Steps'), mouth: [-1790, -2270, 560] },
  { ...site(2140, 1540, 'The Sunless Lake'), mouth: [2270, 1590, 580] },
  { ...site(-2170, -100, 'Gallery of Teeth'), mouth: [-2920, -100, 580] },
];
function basinEdge(a) {
  return 2870 + 155 * sin(3 * a - 0.6) + 161 * cos(5 * a + 0.76) + 61 * sin(12 * a) + 44 * cos(19 * a);
}
export function inBasin(x, y, pad = 0) {
  const dx = x - citadel.x,
    dy = (y - citadel.y) / 0.855;
  if (abs(dx) > 3330 - pad || abs(dy) > 3330 - pad) return false;
  const d = hypot(dx, dy);
  return d < 2445 - pad || d < basinEdge(Math.atan2(dy, dx)) - pad;
}
export function blackwakeAt(x, y) {
  if (!inBasin(x, y)) return null;
  return wards.find((q) => hypot(x - q.x, y - q.y) < 420) || citadel;
}
// Local control points. Every fork has at least one line to a tunnel.
export const ways = [
  [
    [-2280, -100],
    [-2090, 30],
    [-1950, 194],
    [-1610, 210],
    [-1170, 177],
    [-790, 315],
    [-525, 252], // Meet the forecourt above the first pylon, as on the eastern road.
    [0, 218],
    [0, 0],
  ],
  [
    [-1370, -1990],
    [-1190, -1500],
    [-1040, -1230],
    [-963, -740],
    [-1430, -220],
    [-1610, 210],
  ],
  [
    [-1040, -1230],
    [-330, -1188],
    [365, -1434],
    [1080, -1310],
    [1340, -795],
    [1180, -375],
    [938, 100],
    [542, 252],
    [0, 218],
  ],
  [
    [0, 218],
    [0, ramp.apron],
    [38, 874],
    [175, 928],
    [545, 1100],
    [735, 1490],
    [1240, 1450],
    [1710, 1570],
    [2200, 1540],
  ],
  [
    [1340, -795],
    [1820, -245],
    [1970, 200],
    [1700, 858],
    [1710, 1570],
  ],
  [
    [-1610, 210],
    [-1640, 746],
    [-1230, 1210],
    [-825, 1390],
    [-47, 1610],
    [735, 1490],
  ],
];
export const lava = [
  [-708, -283, 173, 379, 0.32],
  [671, -313, 179, 385, -0.23],
  [-155, 1067, 295, 129, 0.61],
  [-995, 710, 96, 193, -0.57],
  [1227, 760, 158, 380, 0.32],
  [-130, -771, 290, 125, -0.12],
  [-1850, -1160, 169, 410, -0.62],
  [200, -1920, 362, 142, 0.28],
  [2004, -1257, 176, 375, -0.47],
  [-2060, 852, 155, 342, 0.45],
].map(([x, y, w, h, a]) => ({ x, y, w, h, a, s: sin(a), c: cos(a) }));
export const watch = [
  [-1080, -530, 0.82],
  [-843, -430, 0.69],
  [1110, 511, 0.72],
  [1575, 902, 0.82],
  [-1864, 761, 0.93],
  [-1644, 1052, 0.61],
  [1773, -457, 0.85],
  [1893, -659, 0.61],
  [-488, 1594, 0.7],
  [69, 1454, 0.85],
  [177, -1287, 0.79],
  [341, -1586, 0.83],
];
export function keepWall(x, y, r, flying) {
  x -= citadel.x;
  y -= citadel.y;
  // A tall castle with a recessed door. The apron and both galleries remain walkable.
  if (abs(x) < 522 + r && y >= -485 - r && y < -50 + r && (abs(x) > 82 - r || y < -103 + r)) return true;
  if (hypot(abs(x) - 160, (y - 59) * 1.95) < 43 + r) return true;
  for (const [tx, ty, s] of watch) if (hypot(x - tx, (y - ty) * 1.72) < 41 * s + r) return true;
  // Flanking towers and their parapets end before the two side roads join.
  if (y >= ramp.head - 54 - r && y <= ramp.foot + 50 + r) {
    const u = abs(x);
    for (const py of ramp.pylons) if (hypot(u - pylonX(py), (y - py) * 1.46) < 53 + r) return true;
    if (!flying && y >= ramp.head - r && y <= ramp.foot + r && u >= rampWidth(y) - r && u <= rampWidth(y) + ramp.rim + r)
      return true;
  }
  if (flying) return false;
  for (const o of lava) {
    const h = x - o.x,
      v = y - o.y;
    if (abs(h) > o.w + o.h + r || abs(v) > o.w + o.h + r) continue;
    if (((h * o.c + v * o.s) / (o.w + r)) ** 2 + ((v * o.c - h * o.s) / (o.h + r)) ** 2 < 1) return true;
  }
  return false;
}
export function basinOutline() {
  const outline = [];
  for (let i = 0; i <= 160; i++) {
    const a = (i * PI) / 80,
      r = basinEdge(a);
    outline.push([r * cos(a), 0.855 * r * sin(a)]);
  }
  return outline;
}
// A smooth approach changes the view locally. The gameplay cursor, scout mode and other caves keep normal framing.
export function keepWeight(p) {
  if (abs(p.x - citadel.x) > 1150 || abs(p.y - citadel.y) > 1150) return 0;
  const k = clamp((1150 - hypot(p.x - citadel.x, p.y - citadel.y)) / 710, 0, 1);
  return k * k * (3 - 2 * k);
}
