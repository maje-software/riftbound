// Travelling silk wagons, chickens in farmyards, and market bunting. Decorative only.
import {onSpan} from './spans.js';
// The wagon, escorts and packhorses each sample the same road, spaced by distance so they follow bends.
import { roads, CITY } from '../world/city.js';
import { cottages } from '../world/emberwatch.js';
import { state } from '../core/state.js';
import { ctx as g, cam, W, H } from './canvas.js';
import { line as l, shape as p, oval as o, paintHorse } from './horses.js';
import { glow, shade } from './landscape.js';
import { frontSettings } from '../ui/frontierPanel.js';
const colours = ['#e6aa3f', '#a53b53', '#2b8c85', '#955abb', '#5179b2'],
  ink = '#281b31',
  gold = '#ffcd72';
function panel(c, ...pts) {
  p(c, ...pts);
  g.strokeStyle = ink;
  g.lineWidth = 1.65;
  g.stroke();
}
function cargo({ x, y, i, d, t }) {
  const col = colours[i % 5];
  shade(x, y, 44, 13);
  g.save();
  g.translate(x, y);
  g.scale(d, 1);
  g.lineJoin = g.lineCap = 'round';
  g.translate(0, -2 + Math.cos(t * 9));
  panel('#864e3a', [-37, -18], [38, -18], [30, 0], [-29, 0]);
  for (let j = 0; j < 3; j++) l(j === 0 ? gold : '#b77442', 2, [-32, -15 + 5 * j], [33, -15 + 5 * j]);
  g.fillStyle = '#382334';
  g.fillRect(-29, -43, 54, 24);
  for (const j of [-22, -4, 14]) {
    panel('#af683c', [j, -18], [j, -33], [j + 15, -33], [j + 15, -18]);
    l(gold, 1, [j, -31], [j + 14, -19], [j + 14, -30], [j, -19]);
  }
  panel(col, [-41, -32], [-27, -57], [26, -57], [39, -32]);
  for (let j = 0; j < 7; j++) {
    const x = -39 + 11 * j;
    if (j % 2) {
      p('#ffdf99', [x, -33], [x * 0.7, -55], [(x + 11) * 0.7, -55], [x + 11, -33]);
    }
    o(x + 5, -32, 5.7, 5, j % 2 ? '#ffdf99' : col);
  }
  l(ink, 4, [-27, -57], [28, -57]);
  l(gold, 2, [-26, -57], [27, -57]);
  l(ink, 3, [-24, -57], [-24, -80]);
  panel(col, [-24, -78], [-49, -77 + Math.sin(t * 5) * 4], [-42, -72], [-48, -65 + Math.sin(t * 5) * 3], [-24, -67]);
  o(-24, -80, 3, 3, gold);
  l(ink, 2, [35, -34], [36, -20]);
  o(36, -20, 6, 8, ink);
  o(36, -20, 4, 6, '#fff59f');
  glow(36, -20, 31, '#ffab32', 0.49);
  for (const k of [-22, 22]) {
    g.save();
    g.translate(k, -6);
    g.rotate(t * 4);
    o(0, 0, 13, 13, ink);
    o(0, 0, 11.5, 11.5, '#9f6039');
    o(0, 0, 9, 9, '#4c3034');
    for (let j = 0; j < 4; j++) {
      l('#de944c', 2, [-10, 0], [10, 0]);
      g.rotate(Math.PI / 4);
    }
    o(0, 0, 4, 4, ink);
    o(0, 0, 2.8, 2.8, gold);
    g.restore();
  }
  g.restore();
}
function escort({ x, y, i, d, t, front }) {
  shade(x, y, 31, 9);
  g.save();
  // Feet are nineteen model units below the origin, including when the saddle moves.
  g.translate(x, y - 19 * 0.84);
  g.scale(0.84 * d, 0.84);
  g.lineJoin = g.lineCap = 'round';
  // The horse renderer leaves us in the saddle's moving frame. Use its stride as
  // the sole phase source so the rider never bounces off it, even in a slow frame.
  const gait = 0.72,
    f = t * 7.5;
  paintHorse(i === 3 ? 'veil' : 'courser', t, gait, 0, f);
  if (front) {
    const tilt = 0.08 * Math.sin(f - 0.48);
    const cloth = colours[i % 5];
    const hand = [12 + 1.8 * Math.sin(f - 0.65), -24 + 1.3 * Math.cos(f)];
    const ring = [39, -22 + Math.sin(f - 0.65) * 2.6 * gait + Math.sin(t * 2.65) * (1 - gait) * 1.45];
    l(ink, 2.8, hand, [23, hand[1] + 4], ring);
    l(gold, 1.3, hand, [23, hand[1] + 4], ring);
    // Pennant cloth follows the moving pole with a short lag.
    g.save();
    g.translate(-13, -30);
    g.rotate(-0.07 + 0.09 * Math.cos(f));
    l(ink, 4, [0, 16], [0, -39]);
    l('#b8814e', 2, [0, 16], [0, -39]);
    const flap = Math.sin(t * 6) * 3;
    panel(cloth, [0, -38], [-31, -35 + flap], [-20, -29], [-32, -21 + flap], [0, -22]);
    p(gold, [-12, -35], [-7, -30], [-12, -26], [-17, -30]);
    o(0, -40, 3, 3, gold);
    g.restore();
    g.save();
    g.translate(-1, -18);
    g.rotate(tilt);
    panel(cloth, [-12, 0], [-9, -19], [4, -22], [9, -1]);
    l(ink, 4, [-10, -5], [7, -6]);
    l(gold, 2, [1, -6], [4, -6]);
    g.translate(1, -25 + 0.7 * Math.cos(f - 0.88));
    g.rotate(-0.6 * tilt);
    o(-1, -1, 10, 10, ink);
    o(-1, -1, 8.2, 8.2, '#eeb474');
    panel('#797499', [-11, 2], [-10, -8], [-3, -14], [6, -10], [10, -2], [1, -3], [-7, 4]);
    l(gold, 2, [-7, -1], [0, -4], [10, -2]);
    o(4, 0, 1.4, Math.cos(t * 2) > 0.99 ? 0.3 : 2, ink);
    g.restore();
    for (const joints of [
      [[-1, -33], [6, -25], hand],
      [
        [-7, -33],
        [-10, -26],
        [-13, -30],
      ],
    ]) {
      l(ink, 7, ...joints);
      l('#9996b5', 4, ...joints);
      o(...joints[2], 3, 3.2, '#b76d44');
    }
    const boot = [4 + Math.sin(f - 0.83) * 1.8, -3];
    l(ink, 9, [-3, -19], [6, -13], boot);
    l('#995335', 5, [-3, -19], [6, -13], boot);
    l(ink, 5, boot, [boot[0] + 5, -3]);
    l(gold, 1.6, [boot[0] - 3, -1], [boot[0] + 4, -1]);
  } else {
    g.translate(0, -23);
    g.rotate(0.08 * Math.sin(f - 0.55));
    panel('#8c5834', [-18, -10], [8, -10], [8, 12], [-18, 12]);
    l(gold, 2, [-15, -8], [6, 9], [6, -8], [-15, 9]);
    o(-6, -11, 16, 6, colours[i % 5]);
    l('#f4ce8a', 3, [-12, -17], [-12, -5]);
  }
  g.restore();
}
function chicken({ x, y, t, d, i }) {
  g.save();
  g.translate(x, y);
  g.scale(d * 0.83, 0.83);
  g.lineCap = g.lineJoin = 'round';
  const step = Math.sin(t * 12),
    down = Math.max(0, Math.sin(t * 5)) ** 3 * 6;
  const light = i % 2 ? '#ef9952' : '#fff3cb';
  o(0, 2, 13, 4, '#23151c66');
  for (const k of [-1, 1]) {
    const toe = k * (3 + step * 3),
      lift = 1 - 2 * Math.max(0, k * Math.cos(t * 12));
    l('#ffbe39', 1.9, [k * 3, -5], [toe, lift], [toe + 2, lift]);
  }
  g.translate(0, Math.sin(t * 8) * 1.2);
  panel('#564056', [-6, -5], [-16, -14], [-10, -13], [-9, -17], [0, -9]);
  o(0, -7, 10, 7, ink);
  o(0, -7, 9, 6, light);
  const flutter = Math.max(0, Math.sin(t * 2)) ** 6 * Math.sin(t * 18);
  o(-3, -6 - flutter, 5, 3, '#b16a4c', 0.3 + 0.61 * flutter);
  l(ink, 7, [4, -7], [7 + down * 0.45, -12 + down]);
  l(light, 5, [4, -7], [7 + down * 0.45, -12 + down]);
  g.translate(7 + down * 0.45, -12 + down);
  g.rotate(down * 0.12);
  for (let j = -1; j < 2; j++) o(j * 2, -5, 2, 3, '#e44f37');
  o(0, 0, 6, 5, ink);
  o(0, 0, 5, 4.3, light);
  o(2, -1, 1, Math.cos(t * 2) > 0.995 ? 0.2 : 1, ink);
  p('#ffb735', [4, 0], [10, 1], [4, 3]);
  g.restore();
}
function bunting(x, y, s, t) {
  g.save();
  g.translate(x, y);
  g.scale(s, 1);
  for (const k of [0, 148]) {
    l(ink, 6, [k, 0], [k, -90]);
    l('#a96543', 3, [k - 1, 0], [k - 1, -90]);
    o(k, -92, 4, 4, gold);
  }
  const sag = (u) => -85 + 16 * Math.sin((u / 148) * Math.PI);
  for (let j = 0; j < 10; j++) {
    const a = j * 14.8;
    l(ink, 1.7, [a, sag(a)], [a + 15, sag(a + 15)]);
    p(colours[j % 5], [a + 1, sag(a)], [a + 14, sag(a + 14)], [a + 8 + 3 * Math.sin(t * 3 + j * 0.63), sag(a + 8) + 17]);
    l(gold, 1, [a + 2, sag(a) + 2], [a + 13, sag(a + 13) + 2]);
  }
  g.restore();
}
const visible = (x, y) => x > cam.x - 120 && x < cam.x + W + 120 && y > cam.y - 45 && y < cam.y + H + 130;
const TRADE = [
  [0, 0.08],
  [1, 0.058],
  [3, 0.46],
  [5, 0.16],
  [7, 0.21],
  [7, 0.67],
  [8, 0.35],
  [9, 0.12],
];
export function roadLife(add) {
  if (!frontSettings.scenery) return;
  const t = state.time;
  for (const [i, [road, start]] of TRADE.entries()) {
    const line = roads[road].points,
      n = line.length - 1;
    const distance = (n * start + t * 1.85) % (2 * n),
      back = distance > n;
    const head = back ? 2 * n - distance : distance;
    if (head < 3 || head > n - 3) continue;
    for (let j = -1; j <= 1; j++) {
      const u = head + j * (back ? -1 : 1) * 2.32;
      const p = line[Math.floor(u)],
        q = line[Math.ceil(u)],
        f = u % 1;
      const x = p.x + (q.x - p.x) * f + p.dy * 14,
        y = p.y + (q.y - p.y) * f - p.dx * 14;
      if (!visible(x, y) || Math.hypot(x - CITY.x, y - CITY.y) < 172) continue;
      const d = p.dx * (back ? -1 : 1) < 0 ? -1 : 1;
      onSpan(add, j ? escort : cargo, { x, y, d, t: t + i + j * 0.34, i, front: j === 1 },p.dx,-p.dx*14);
    }
  }
  if (visible(CITY.x - 232, CITY.y + 90)) add(CITY.y + 90, () => bunting(CITY.x - 238, CITY.y + 90, 1, t));
  if (visible(CITY.x + 105, CITY.y - 134)) add(CITY.y - 134, () => bunting(CITY.x + 105, CITY.y - 134, 1, t + 1));
  for (const [id, c] of cottages.entries()) {
    if (id % 2 || !visible(c.x, c.y + 30)) continue;
    for (let i = 0; i < 3; i++) {
      const a = t * 0.51 + i * 1.77 + c.x;
      const x = c.x + Math.sin(a) * (34 + i * 13) + i * 19,
        y = c.y + 29 + i * 12 + Math.cos(a * 0.8) * 11;
      add(y, chicken, { x, y, t: t + i, d: Math.cos(a) < 0 ? -1 : 1, i });
    }
  }
}
