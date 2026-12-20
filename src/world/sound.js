// The Narrows. Measured west and east banks follow the old Pale Run shipping lane. Each knot is a cape or backwater.
import { rivers, bridges } from './rivers.js';
import { chasms } from './chasms.js';
import { terrainNoise } from '../core/math.js';

const banks = [
  [0, 2600, 2650],
  [1390, 1160, 1420],
  [2400, 430, 970],
  [3800, 780, 1740],
  [4600, 2400, 3250],
  [5100, 1470, 3800],
  [5900, 3300, 2900],
  [6460, 2140, 1230],
  [6970, 1750, 1830],
  [7760, 560, 490],
  [8720, 420, 1040],
  [9320, 270, 470],
  [10300, 840, 1600],
  [10900, 340, 1060],
  [12100, 550, 720],
  [12800, 1900, 470],
  [13350, 3450, 1250],
  [13920, 1280, 1880],
  [14550, 880, 480],
  [15600, 600, 840],
  [16000, 1540, 1040],
  [16690, 670, 2630],
  [17260, 350, 1200],
  [19100, 930, 810],
  [19650, 2200, 1410],
  [20480, 1270, 830],
  [21030, 2490, 1690],
  [21830, 970, 1250],
  [23160, 820, 370],
  [23900, 1190, 1120],
  [24650, 1450, 1930],
  [24910, 1030, 1510],
  [25720, 800, 890],
  [27640, 1250, 590],
  [28450, 2960, 1710],
  [28990, 1660, 2890],
  [29800, 1350, 1940],
  [30710, 2780, 3210],
  [31280, 1580, 1320],
  [32120, 920, 630],
  [33800, 990, 410],
  [34620, 1260, 1150],
  [35170, 2390, 2200],
  [35600, 1100, 2040],
  [36330, 1560, 4160],
  [36990, 2800, 1690],
  [37380, 1540, 1010],
  [38200, 140, 1070],
  [39500, 140, 530],
  [41120, 570, 850],
  [41850, 1260, 2120],
  [42600, 1740, 850],
  [43820, 1060, 570],
  [44700, 1400, 1840],
  [45500, 2030, 490],
  [46400, 1270, 1750],
  [47700, 2940, 2630],
  [49200, 2900, 2900],
];
const lane = rivers[2].points;
export const tidalSpans = bridges.filter((b) => b.x > 40000);
export function channelX(y) {
  let l = 0,
    r = lane.length - 1;
  while (r - l > 1) {
    const m = (r + l) >> 1;
    if (lane[m].y < y) l = m;
    else r = m;
  }
  return lane[l].x + ((lane[r].x - lane[l].x) * (y - lane[l].y)) / (lane[r].y - lane[l].y);
}
export function cutSound(field, cols, rows, step, keep) {
  // Keep dry shoulders around fixed landmarks. Pull the coast back, leaving a neck to the correct bank.
  const anchors = [
    ...chasms.filter((c) => Math.abs(c.x - 44300) < 5150).map((c) => ({ x: c.x, y: c.y, r: c.rx + 125 })),
    ...keep
      .filter((p) => p.coast !== false && Math.abs(p.x - 44300) < 5000 && !p.long)
      .map((p) => ({ x: p.x, y: p.y, r: (p.margin || 180) + 97 })),
    { x: 41800, y: 24200, r: 1100 },
    { x: 46600, y: 26200, r: 1020 },
    { x: 41200, y: 37360, r: 970 },
    { x: 41950, y: 18640, r: 1050 },
  ];
  let knot = 1;
  for (let j = 1; j < rows - 1; j++) {
    const y = j * step,
      cx = channelX(y);
    while (y > banks[knot][0]) knot++;
    const a = banks[knot - 1],
      b = banks[knot],
      f = (y - a[0]) / (b[0] - a[0]),
      s = f * f * (3 - 2 * f);
    for (const sign of [-1, 1]) {
      const k = sign < 0 ? 1 : 2;
      let width = a[k] + (b[k] - a[k]) * s;
      width +=
        Math.min(width / 360, 1) *
        (380 * (terrainNoise(cx + sign * 560, y, 360, 53) - 0.5) + 156 * (terrainNoise(cx, y, 109, 23 + sign) - 0.5));
      for (const p of anchors) {
        const d = (p.x - cx) * sign;
        if (d > 0 && d < width + p.r + 300) width = Math.min(width, d - p.r + Math.max(0, Math.abs(y - p.y) - p.r) * 1.35);
      }
      for (const p of tidalSpans) {
        const t = Math.max(0, Math.abs(p.y - y) - p.wide - 98);
        const v = terrainNoise(y, p.x + sign * 800, 268, 31);
        const reach = (0.56 + 1.08 * v + 0.34 * Math.sin(p.x * 0.02 + (sign * y) / 730)) * t;
        const cap = p.long - 76 + reach;
        const blend = Math.max(0, 1 - Math.abs(width - cap) / 450);
        width = Math.min(width, cap) - 100 * blend * blend;
      }
      width = Math.max(92, width);
      // Retain negative depth near the boundary of a pre-existing bay.
      const start = Math.round(cx / step);
      for (let i = start; Math.abs(i * step - cx) < width + 420; i += sign) {
        const n = j * cols + i;
        field[n] = Math.min(field[n], (Math.abs(i * step - cx) - width) * 0.77);
      }
    }
  }
}
