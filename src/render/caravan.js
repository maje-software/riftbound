// Travelling silk wagons, chickens in farmyards, and market bunting. Decorative only.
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
  g.translate(x, y);
  g.scale(0.84 * d, 0.84);
  g.lineJoin = g.lineCap = 'round';
  paintHorse(i === 3 ? 'veil' : 'courser', t, 0.85, 0);
  g.translate(0, -28 + Math.sin(t * 9) * 2);
  if (front) {
    l(ink, 4, [-15, 16], [-15, -39]);
    p(colours[i % 5], [-15, -38], [-43, -35 + Math.sin(t * 6) * 3], [-35, -29], [-44, -21], [-15, -22]);
    o(-15, -40, 3, 3, gold);
    panel(colours[i % 5], [-15, 9], [-10, -12], [3, -15], [11, 6]);
    o(-1, -16, 10, 10, ink);
    o(-1, -16, 8.2, 8.2, '#eeb474');
    panel('#797499', [-11, -13], [-10, -23], [-3, -29], [6, -25], [10, -17], [1, -18], [-7, -11]);
    l(gold, 2, [-7, -16], [0, -19], [10, -17]);
    o(4, -15, 1.4, 2, ink);
    l(ink, 6, [1, -8], [6, 1], [16, -2]);
    l('#edbe97', 3, [2, -8], [7, 0], [16, -2]);
  } else {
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
  for (const k of [-1, 1]) l('#ffbe39', 1.9, [k * 3, -5], [k * 3 + k * step * 3, 1], [k * 3 + k * step * 3 + 2, 1]);
  g.translate(0, Math.sin(t * 8) * 1.2);
  panel('#564056', [-6, -5], [-16, -14], [-10, -13], [-9, -17], [0, -9]);
  o(0, -7, 10, 7, ink);
  o(0, -7, 9, 6, light);
  o(-3, -6, 5, 3, '#b16a4c', 0.3);
  g.translate(7 + down * 0.45, -12 + down);
  for (let j = -1; j < 2; j++) o(j * 2, -5, 2, 3, '#e44f37');
  o(0, 0, 6, 5, ink);
  o(0, 0, 5, 4.3, light);
  o(2, -1, 1, 1, ink);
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
      add(y, j ? escort : cargo, { x, y, d, t: t + i + j * 0.34, i, front: j === 1 });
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
