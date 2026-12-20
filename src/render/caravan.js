// Travelling silk wagons, chickens in farmyards, and market bunting. Decorative only.
// The wagon, escorts and packhorses each sample the same road, spaced by distance so they follow bends.
import { roads, CITY } from '../world/city.js';
import { cottages } from '../world/emberwatch.js';
import { state } from '../core/state.js';
import { ctx as g, cam, W, H } from './canvas.js';
import { trialEnabled } from '../ui/modelTrial.js';
import { reliquary } from './reliquary.js';
import { canter } from './outriders.js';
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
// The lacquered bed and bowed canvas are stationary pieces. Bake each colour once on first sight.
// The central axis, wheels and pennant remain separate so they can turn and flutter at road speed.
const pieces = new Map();
const view = { face: 0.29, elev: 0.31, key: 1.1, detail: 2 };
function plate(key, make, angle = 0) {
  let tile = pieces.get(key);
  if (!tile) {
    const m = reliquary(g, {
      ...view,
      face: angle,
      capture: (sheet, l, t, w, h, anchorX, anchorY) => {
        const saved = document.createElement('canvas');
        saved.width = w;
        saved.height = h;
        saved.getContext('2d').drawImage(sheet, l, t, w, h, 0, 0, w, h);
        tile = { saved, anchorX, anchorY };
        pieces.set(key, tile);
      },
    });
    make(m);
    m.finish();
  }
  if (tile) g.drawImage(tile.saved, -tile.anchorX, -tile.anchorY, tile.saved.width / 2, tile.saved.height / 2);
}
const brass = 'me3a549',
  bronze = 'm916031',
  axle = 'm463643',
  timber = 'w844325',
  trim = 'wa35e34';
function paintedWagon(m, col) {
  const silk = 'c' + col.slice(1);
  const { rod, ball, surface } = m;
  function span(a, b, r, c) {
    rod(a, b, r, r, c, 8);
  }
  // Twin rockers, axle blocks and individually fitted planks.
  for (const s of [-1, 1]) {
    span([22 * s, -18, 12], [22 * s, 18, 12], 2.8, axle);
    span([-33, s * 8, 14], [33, s * 8, 14], 2.9, timber);
    for (let j = 0; j < 3; j++) {
      const h = 19 + 3.5 * j;
      span([-36, s * 13, h], [36, s * 13, h], 2.04, j === 1 ? trim : timber);
      span([33 * s, -13, h], [33 * s, 13, h], 2, trim);
    }
    span([-36, s * 14, 28], [36, s * 14, 28], 1.13, brass);
    for (const u of [-1, 1]) {
      span([s * 33, u * 14, 16], [s * 33, u * 14, 48], 1.35, trim);
      span([s * 33, u * 14, 23], [s * 33, u * 14, 30], 1.69, bronze);
      ball([s * 33, u * 14, 28], [2, 2, 2.1], brass, 8, 6);
    }
  }
  for (let x = -27; x < 31; x += 15) {
    const h = x > 10 ? 33 : 32;
    span([x, -10, h], [x, 10, h], 6, x === 3 ? 'c627783' : 'cc08e58');
    for (const a of [-1, 1]) span([x + a * 3, -11, h], [x + a * 3, 11, h], 1.7, 'c553328');
    ball([x, 10, h], [4.1, 1.6, 4], silk, 10, 6);
  }
  // Bent hoops leave a bright cream seam over each rib. Scalloped fringe covers the ends of the hoops.
  for (let j = 0; j < 9; j++) {
    const x = -36 + 8 * j,
      dye = j % 2 ? 'cf5d896' : silk;
    const rows = [];
    for (let q = 0; q <= 16; q++) {
      const a = (q * Math.PI) / 16;
      const row = [];
      for (let k = 0; k <= 4; k++) {
        const r = 17.6 + 0.9 * Math.sin((k * Math.PI) / 4);
        row.push([x + 2 * k, r * Math.cos(a), 43 + r * Math.sin(a)]);
      }
      rows.push(row);
    }
    surface(rows, dye, false);
    for (const s of [-1, 1]) {
      const row = [];
      for (let k = 0; k <= 6; k++) row.push([x + (8 * k) / 6, s * 18, 39.7 - Math.sin((k * Math.PI) / 6) * 2.6]);
      surface([row.map((a) => [a[0], s * 17.6, 43.4]), row], dye, false);
      span([x, s * 17.6, 43.4], [x + 8, s * 17.6, 43.4], 0.79, brass);
      if (j % 2 === 0) ball([x + 4, s * 18.4, 37.1], [1.07, 0.8, 1.68], brass, 7, 5);
    }
    if (j === 0 || j === 8) {
      const idx = j ? 4 : 0;
      for (let q = 1; q < rows.length; q++) span(rows[q - 1][idx], rows[q][idx], 1, brass);
    }
  }
  span([-28, 0, 57], [-28, 0, 80], 1.05, trim);
  ball([-28, 0, 80], [2.6, 2.6, 3.55], brass, 9, 7);
  // A caged candle hanging from the outrider's end of the canopy.
  span([35, 13, 42], [41, 14, 42], 1.2, bronze);
  span([41, 14, 42], [41, 14, 36], 0.6, axle);
  rod([41, 14, 36], [41, 14, 33], 1.4, 4.5, bronze, 8);
  rod([41, 14, 33], [41, 14, 26], 3.38, 2.91, '!ffbb4c', 8);
  rod([41, 14, 26], [41, 14, 24], 3.8, 2.28, brass, 8);
  for (const u of [-1, 1]) span([41 + 3.1 * u, 15, 33], [41 + 2.7 * u, 15, 26], 0.55, axle);
}
function wagonWheel(m) {
  const { rod } = m;
  rod([0, -1, 0], [0, 1, 0], 12, 12, axle, 24);
  rod([0, 1, 0], [0, 2, 0], 11, 10, timber, 24);
  rod([0, 2, 0], [0, 2.14, 0], 8.55, 8.55, 'c31212b', 24);
  for (let i = 0; i < 10; i++) {
    const a = (i * Math.PI) / 5,
      x = Math.cos(a),
      z = Math.sin(a);
    rod([0, 2.2, 0], [9 * x, 2.2, 9 * z], 1.3, 0.72, trim, 6);
    m.ball([9.4 * x, 2.3, 9.4 * z], [0.7, 0.61, 0.7], brass, 6, 4);
  }
  rod([0, 2.4, 0], [0, 3.8, 0], 3.7, 3, brass, 10);
  rod([0, 3.8, 0], [0, 4, 0], 1.7, 1.6, axle, 8);
}
function silkWagon(col, t) {
  const q = Math.sin(view.face),
    c = Math.cos(view.face),
    h = Math.sin(view.elev),
    v = Math.cos(view.elev);
  const project = (x, y, z) => [c * x - q * y, h * (q * x + c * y) - v * z];
  for (const side of [-1, 1]) {
    if (side > 0) {
      g.save();
      g.translate(0, Math.sin(t * 8.92) * 0.67);
      g.rotate(0.023 * Math.cos(t * 9));
      plate(col, (m) => paintedWagon(m, col), view.face);
      const [a, b] = project(-28, 0, 78);
      const wave = Math.sin(t * 6.2) * 2.4;
      p(
        col,
        [a, b],
        [a - 14, b + 0.6 * wave],
        [a - 25, b + wave],
        [a - 19, b + 6 + wave],
        [a - 24, b + 11 + wave],
        [a - 9, b + 10],
        [a, b + 11],
      );
      l('#ffda91', 0.85, [a, b], [a - 14, b + 0.6 * wave], [a - 25, b + wave]);
      p('#ffdd76', [a - 6, b + 2], [a - 2, b + 5], [a - 6, b + 8], [a - 11, b + 5]);
      const [lx, ly] = project(41, 14, 30);
      glow(lx, ly, 16 + 1.3 * Math.sin(t * 12), '#ffa330', 0.48);
      g.restore();
    }
    for (const x of [-22, 22]) {
      g.save();
      g.translate(...project(x, side * 18, 12));
      g.transform(c, h * q, 0, 1, 0, 0);
      g.rotate(t * 4.5);
      plate('wheel', wagonWheel);
      g.restore();
    }
  }
}
function cargo({ x, y, i, d, t }) {
  const col = colours[i % 5];
  shade(x, y, 44, 13);
  g.save();
  g.translate(x, y);
  g.scale(d, 1);
  g.lineJoin = g.lineCap = 'round';
  if (trialEnabled) {
    silkWagon(col, t);
    g.restore();
    return;
  }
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
  const ride = canter(g, front ? 'lancer' : 'porter', t, gait, 0, f);
  if (ride !== null) {
    if (front) {
      const flag = colours[i % 5];
      const wave = 3 * Math.sin(t * 7);
      l('#46251d', 2.4, [-4, -21], [-5, -73]);
      l(gold, 1, [-4, -28], [-5, -73]);
      panel(flag, [-5, -72], [-40, -68 + wave], [-31, -63 + wave], [-42, -55 + wave], [-5, -57]);
      p(gold, [-16, -69], [-10, -65], [-16, -60], [-22, -65]);
      p(gold, [-9, -71], [-5, -81], [-1, -71]);
    }
    g.restore();
    return;
  }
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
// Farm birds keep separate neck, flight feathers and tail pieces on their little running cycle.
function fowl(step, down, t, russet) {
  const plumage = russet ? 'cdb7336' : 'cfff1c5',
    breast = russet ? 'ce79c49' : 'cf1d9b3';
  for (const s of [-1, 1]) {
    const x = s * (3 + step * 3),
      y = 1 - 2 * Math.max(0, s * Math.cos(t * 12));
    l('#bf691e', 1.9, [s * 3, -6], [x, y], [x + 3, y + 1]);
    l('#ffcf54', 0.8, [x, y], [x + 3, y - 0.3]);
  }
  g.translate(0, 1.2 * Math.sin(t * 8) - 7);
  g.save();
  g.translate(-5, 0);
  g.rotate(-0.1 * step);
  plate('hackles', (m) => {
    for (let j = 0; j < 4; j++) {
      const p = [-10 - j * 0.84, j, 12 - 2.3 * j];
      m.rod([0, 0, 0], p, 3.51, 1.3, j % 2 ? 'c325257' : 'c242135', 10);
      m.ball(p, [2, 1.37, 2.3], 'c384661', 8, 6);
    }
  });
  g.restore();
  plate(plumage, (m) => {
    m.ball([0, 0, 0], [9, 6.4, 6.55], plumage, 12, 9);
    m.ball([4, 0, -1], [5.4, 5.73, 5.7], breast, 10, 8);
  });
  g.save();
  g.translate(3, -1);
  g.rotate(down * 0.13);
  plate(
    'head' + plumage,
    (m) => {
      m.rod([0, 0, -1], [3, 0, 6], 5.4, 4.2, breast, 9);
      m.ball([3, 0, 6], [4.7, 4.3, 4.65], plumage, 12, 9);
      m.ball([6.9, 0, 2.5], [1.37, 1.43, 2.56], 'cb32a1d', 8, 6);
      for (let j = -1; j < 2; j++) m.ball([2.2 + 2.6 * j, 0, 10], [1.86, 1.2, 2.94 - 0.53 * j * j], 'ce12a1d', 8, 6);
      m.rod([6.6, 0, 6], [11, 0, 5], 2.27, 0.25, 'cffb32b', 7);
      m.ball([4.9, 3.67, 7], [1.06, 1.1, 1.2], 'g261620', 7, 6);
      m.ball([5.24, 4.5, 7.36], [0.41, 0.41, 0.41], '!fffffe', 6, 4);
    },
    0.21,
  );
  g.restore();
  g.save();
  g.translate(-1, 0);
  g.rotate(0.14 + 0.15 * step + 0.76 * Math.max(0, Math.sin(t * 2)) ** 6 * Math.sin(t * 18));
  plate('primaries' + breast, (m) => {
    m.ball([-1, 0, 0], [5.31, 2.7, 4.37], breast, 10, 8);
    for (let j = 0; j < 3; j++) m.rod([0, 1, 0], [-8 + j, 1, 3 - j * 2], 2.58, 1.35, russet ? 'caa4827' : 'cc79460', 7);
  });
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
  if (trialEnabled) {
    fowl(step, down, t, i % 2);
    g.restore();
    return;
  }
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
