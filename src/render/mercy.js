// The Mercy's split hull. Each deck has its own carpentry, fixtures and silhouette above the reef.
import { ctx as g, cam, W, H } from './canvas.js';
import { floor } from './battlePaint.js';
import { keep } from './gradients.js';
import { shape as p, line as l, oval as o } from './horses.js';
import { glow, plaque } from './landscape.js';
import { state } from '../core/state.js';
import { decks, ship, chapelPools } from '../world/tide.js';
import { terrainZ } from '../world/elevation.js';
import { hash2 as h } from '../core/math.js';
import { withKeys } from '../ui/bindings.js';

const ink = '#140f21',
  brass = '#d59c54',
  sun = '#ffe6a3',
  oak = '#59302b',
  foam = '#87fee3',
  iron = '#38455b',
  tau = Math.PI * 2;
function rect(x, y, w, b, c) {
  g.fillStyle = c;
  g.fillRect(x, y, w, b);
}
function at(x, y, a, fn) {
  g.save();
  g.translate(x, y);
  g.rotate(a);
  fn();
  g.restore();
}
function curve(c, w, ...pts) {
  g.beginPath();
  g.moveTo(...pts[0]);
  for (let i = 1; i < pts.length; i += 2) g.quadraticCurveTo(...pts[i], ...pts[i + 1]);
  g.strokeStyle = c;
  g.lineWidth = w;
  g.stroke();
}
function flame(x, y, f = 0) {
  const light = 9 + Math.sin(state.time * 5 + f) * 2;
  o(x, y + 3, 15, 6, ink);
  rect(x - 7, y - 19, 14, 21, brass);
  rect(x - 5, y - 18, 7, 18, sun);
  o(x, y - 19, 6, light, foam);
  glow(x, y - 20, 53, foam, 0.56);
}
function deepWater() {
  const blue = g.createLinearGradient(0, decks[0].y - 710, 0, decks[0].y + 710);
  blue.addColorStop(0, '#101728');
  blue.addColorStop(0.49, '#144657');
  blue.addColorStop(1, '#07192d');
  return blue;
}
const currents = Array.from({ length: 5 }, () => []); // x, y and strength of the streaks in view, weakest first
function streaks() {
  g.strokeStyle = '#94e4ef44';
  for (const [k, at] of currents.entries()) {
    g.beginPath();
    for (let n = 0; n < at.length; n += 3) {
      g.moveTo(at[n] - 50, at[n + 1]);
      g.quadraticCurveTo(at[n], at[n + 1] - 9 * at[n + 2], at[n] + 45, at[n + 1] + 5);
    }
    g.lineWidth = 1.2 + k * 0.4;
    g.stroke();
  }
  // A bright fleck under the stronger half.
  g.beginPath();
  for (const at of currents)
    for (let n = 0; n < at.length; n += 3)
      if (at[n + 2] > 0.5) {
        g.moveTo(at[n] - 26, at[n + 1] + 6);
        g.lineTo(at[n] + 2, at[n + 1] + 5);
      }
  g.strokeStyle = '#afffff50';
  g.lineWidth = 1;
  g.stroke();
  for (const at of currents) at.length = 0;
}
const ROCKS = 6, // on each shelf
  rocks = []; // x, y and half the width of those in view, shelf by shelf
// The first rock of every shelf in one path for each colour, then the second of every shelf, and so on: within a shelf they
// overlap in their order.
function reef() {
  rocks.length = 0;
  for (let i = Math.floor(cam.x / 246) - 1; i <= (cam.x + W) / 246 + 1; i++) {
    const x = i * 246;
    for (const side of [-1, 1]) {
      const y = decks[0].y + side * (510 + h(i, side) * 170);
      if (y < cam.y - 280 || y > cam.y + H + 240) continue;
      o(x, y, 205, 98, '#3ac3c91b', h(i, 2));
      for (let j = 0; j < ROCKS; j++) rocks.push(x + h(i, j) * 198 - 80, y - 38 + h(i + 5, j) * 117, 19 + h(i * side, j) * 57);
    }
  }
  for (let j = 0; j < ROCKS; j++) {
    const trace = (rock) => {
      g.beginPath();
      for (let n = j * 3; n < rocks.length; n += ROCKS * 3) rock(rocks[n], rocks[n + 1], rocks[n + 2]);
    };
    const facet = (colour, rest) => {
      trace((a, b, w) => {
        g.moveTo(a - w, b);
        g.lineTo(a - w * 0.42, b - w);
        rest(a, b, w);
        g.closePath();
      });
      g.fillStyle = colour;
      g.fill();
    };
    trace((a, b, w) => {
      g.moveTo(a + w * 1.2, b);
      g.ellipse(a, b, w * 1.2, w * 0.58, 0, 0, tau);
    });
    g.fillStyle = '#0816249d';
    g.fill();
    facet('#11192b', (a, b, w) => {
      g.lineTo(a + w * 0.28, b - w * 0.76);
      g.lineTo(a + w, b);
      g.lineTo(a + 6, b + w * 0.14);
    });
    facet('#264358', (a, b, w) => {
      g.lineTo(a + w * 0.16, b - w * 0.76);
      g.lineTo(a - w * 0.26, b - w * 0.34);
    });
    trace((a, b, w) => {
      g.moveTo(a - w - 3, b);
      g.quadraticCurveTo(a - 8, b + w * 0.57, a + w, b - 5);
    });
    g.strokeStyle = '#8cd5d685';
    g.lineWidth = 2;
    g.stroke();
  }
}
// Reef shelves, current streaks and shoals move below the ship.
export function wreckSea() {
  const t = state.time;
  rect(cam.x, cam.y, W, H, keep('sea around the Mercy', deepWater));
  reef();
  for (let i = Math.floor(cam.x / 124); i <= (cam.x + W) / 124 + 1; i++)
    for (let j = Math.floor(cam.y / 67) - 1; j <= (cam.y + H) / 67 + 1; j++) {
      const s = h(i, j);
      currents[Math.floor(s * 5)].push(i * 124 + s * 70 + 12 * Math.sin(t * 1.7 + i), j * 67 + h(j, i) * 59, s);
    }
  streaks();
  for (let i = 0; i < 11; i++) {
    const x = decks[0].x - 860 + ((t * (36 + 5 * i) + 701 * i) % 5400),
      y = decks[0].y - 630 + (i % 2) * 1175 + 36 * Math.sin(t + i);
    if (Math.abs(cam.x + W / 2 - x) > W / 2 + 135) continue;
    const f = 14 * Math.sin(t * 3 + i);
    p(
      '#03132091',
      [x - 68, y],
      [x - 14, y - 14],
      [x - 2, y - 42],
      [x + 5, y - 16],
      [x + 53, y],
      [x + 2, y + 14],
      [x - 14, y + 34],
      [x - 20, y + 11],
    );
    p('#071927bd', [x - 55, y - 6], [x - 94, y + f - 25], [x - 88, y + f], [x - 98, y + f + 28], [x - 55, y + 4]);
  }
}
function cannon(x, y, angle) {
  at(x, y, angle, () => {
    o(4, 8, 41, 25, '#180e246a');
    rect(-32, -27, 64, 55, ink);
    rect(-28, -24, 56, 43, '#8a4234');
    for (const d of [-1, 1]) {
      o(d * 25, 5, 12, 21, ink);
      o(d * 25, 5, 8, 17, brass);
      o(d * 25, 5, 4, 8, oak);
    }
    p(ink, [-22, 9], [-14, -77], [14, -77], [22, 9], [0, 28]);
    p(iron, [-13, 7], [-10, -77], [9, -77], [14, 6], [-3, 21]);
    rect(-9, -70, 5, 72, '#82959e');
    for (const v of [-72, -57, -10]) rect(-17, v, 34, 5, brass);
    o(0, -75, 18, 9, brass);
    o(0, -76, 13, 6, ink);
  });
}
function chest(x, y, w = 74) {
  o(x + 4, y + 4, w * 0.72, 18, '#160f2485');
  rect(x - w / 2 - 3, y - 59, w + 6, 64, ink);
  rect(x - w / 2, y - 38, w, 39, '#753832');
  rect(x - w / 2, y - 56, w, 20, '#c68349');
  for (const d of [-1, 1]) {
    const u = x + w * d * 0.34;
    rect(u - 4, y - 55, 8, 56, ink);
    rect(u - 3, y - 55, 4, 51, brass);
  }
  l(ink, 5, [x - w / 2, y - 35], [x + w / 2, y - 35]);
  rect(x - 6, y - 35, 12, 13, sun);
  rect(x - 2, y - 32, 4, 7, ink);
}
function hold() {
  // Cargo hatch with a grated wall, a snapped mast, a winch and a loose lifting net.
  for (const d of [-1, 1]) {
    const x = d * 338,
      y = -297;
    rect(x - 122, y - 72, 244, 139, ink);
    rect(x - 112, y - 62, 224, 119, '#1b2531');
    for (let i = -5; i <= 5; i++) rect(x + i * 19 - 3, y - 60, 7, 115, iron);
    for (const b of [-52, -12, 26]) rect(x - 115, y + b, 230, 7, '#55606b');
    for (let i = 0; i < 4; i++) chest(x - 85 + i * 53, y + 73 + (i % 2) * 21, 52);
    for (let j = 0; j < 3; j++) chest(d * (344 - j * 62), 249 + j * 49, 65);
  }
  o(0, -240, 87, 24, ink);
  o(0, -250, 80, 22, brass);
  o(0, -250, 64, 15, oak);
  p(ink, [-41, -248], [-46, -483], [-17, -525], [2, -491], [23, -552], [44, -529], [38, -240], [0, -230]);
  p('#824431', [-30, -246], [-37, -477], [-12, -502], [-1, -470], [22, -526], [28, -243], [0, -236]);
  rect(-23, -476, 10, 225, '#bc7040');
  for (const y of [-435, -418, -276, -256]) {
    rect(-40, y, 79, 13, ink);
    rect(-40, y, 79, 6, brass);
  }
  for (const d of [-1, 1]) {
    curve(ink, 6, [0, -432], [d * 160, -300], [d * 442, -346]);
    curve('#d89958', 2, [0, -432], [d * 160, -300], [d * 442, -346]);
  }
  for (let i = 0; i <= 8; i++) {
    const x = -174 + i * 17;
    l('#886143', 3, [x, -395], [x + 58, -267]);
    l('#c69755', 2, [x + 58, -382], [x, -259]);
  }
  for (let i = 0; i < 9; i++)
    at((i - 4) * 16, 275 + Math.sin(i * 0.7) * 19, i * 0.32, () => {
      o(0, 0, 14, 9, brass);
      o(0, 0, 10, 6, ink);
    });
}
// The light on a pool. The two pools that reach under a pew keep still: theirs is part of the picture.
const besidePew = (i) => i === 1 || i === 3;
const poolGlint = ({ x, y }, i, t) => l('#77ffe395', 1, [x - 44 + 9 * Math.sin(t + i), y], [x + 36, y - 6]);
const pew = (d, i) => ({ x: d * (238 + 28 * Math.sin(i)), y: i * 102 - 148 });
function chapel() {
  for (const [i, pool] of chapelPools.entries()) {
    o(pool.x, pool.y, 94, 28, '#0a24399a', Math.sin(i) * 0.23);
    o(pool.x, pool.y, 85, 23, '#26808455');
    if (besidePew(i)) poolGlint(pool, i, 0);
  }
  for (const d of [-1, 1])
    for (let i = 0; i < 5; i++) {
      const { x, y } = pew(d, i);
      rect(x - 85, y - 4, 170, 19, '#26182983');
      rect(x - 86, y - 32, 172, 39, ink);
      rect(x - 80, y - 27, 161, 22, '#594151');
      rect(x - 83, y - 32, 166, 6, brass);
      for (const s of [-1, 1]) rect(x + s * 77 - 5, y - 39, 11, 51, '#32233a');
    }
  // Broken triptych above the submerged altar. Distinct leaded-glass lancets.
  for (let i = -2; i <= 2; i++) {
    const x = i * 94,
      y = -325 - 14 * Math.abs(i),
      b = 186 - 34 * Math.abs(i);
    p(ink, [x - 51, y + 84], [x - 51, y - b + 70], [x, y - b], [x + 51, y - b + 70], [x + 51, y + 84]);
    p('#805845', [x - 43, y + 76], [x - 43, y - b + 74], [x, y - b + 14], [x + 43, y - b + 74], [x + 43, y + 76]);
    p('#196b81', [x - 33, y + 64], [x - 33, y - b + 80], [x, y - b + 34], [x + 33, y - b + 80], [x + 33, y + 64]);
    for (let n = 0; n < 3; n++) {
      const a = y + 39 - n * 43;
      p(i === 0 ? '#ffcc7d' : '#77ffe7', [x - 21, a - 7], [x, a - 40], [x + 21, a - 7], [x, a + 1]);
      l(ink, 3, [x - 33, a - 24], [x, a + 5], [x + 33, a - 24]);
    }
    glow(x, y - 36, 75, i ? '#13b7c2' : '#ffc980', 0.38);
  }

  rect(-142, -286, 284, 59, ink);
  rect(-135, -278, 270, 51, '#506b73');
  rect(-139, -282, 278, 11, brass);
}
function chapelLights(t) {
  for (const [i, pool] of chapelPools.entries()) if (!besidePew(i)) poolGlint(pool, i, t);
  for (const d of [-1, 1])
    for (let i = 0; i < 5; i += 2) {
      const { x, y } = pew(d, i);
      flame(x + d * 74, y - 28, i);
    }
  for (const x of [-108, -94, -69, 69, 101]) flame(x, -283, x);
  glow(0, -280, 65, foam, 0.5);
}
function wheel(x, y, r, a) {
  at(x, y, a, () => {
    for (let i = 0; i < 10; i++) {
      g.rotate(tau / 10);
      l(ink, 11, [0, 0], [0, -r - 14]);
      l('#cb783d', 6, [0, 0], [0, -r - 14]);
      o(0, -r - 15, 5, 7, sun);
    }
    for (const [n, w, c] of [
      [r, 16, ink],
      [r, 10, brass],
      [r - 3, 2, sun],
    ]) {
      g.strokeStyle = c;
      g.lineWidth = w;
      g.beginPath();
      g.arc(0, 0, n, 0, tau);
      g.stroke();
    }
    o(0, 0, 17, 17, ink);
    o(0, 0, 12, 12, brass);
    o(0, 0, 6, 6, sun);
  });
}
function quarter() {
  for (let i = -4; i <= 4; i++) {
    const x = i * 74,
      y = -304 + Math.abs(i) * 9;
    rect(x - 43, y - 155, 86, 157, ink);
    rect(x - 38, y - 150, 77, 147, '#492534');
    rect(x - 27, y - 125, 54, 94, '#f9b259');
    rect(x - 24, y - 117, 48, 62, '#9e4832');
    rect(x - 4, y - 130, 8, 110, ink);
    rect(x - 33, y - 80, 65, 8, ink);
    l(brass, 4, [x - 35, y - 143], [x + 34, y - 143]);
    glow(x, y - 85, 74, '#fd9842', 0.34);
  }
  p(ink, [-405, -402], [0, -572], [405, -402], [340, -385], [0, -463], [-340, -385]);
  p('#384f61', [-380, -410], [0, -555], [380, -410], [340, -398], [0, -482], [-340, -398]);
  l(brass, 6, [-375, -410], [0, -552], [375, -410]);
  l(sun, 2, [-375, -416], [0, -558], [375, -416]);
  for (const d of [-1, 1]) {
    for (let i = 0; i < 3; i++) cannon(d * (408 + i * 87), -212 + i * 78, d * 1.34);
    for (let i = 0; i < 2; i++) cannon(d * (287 + 126 * i), 349 - i * 64, d * 1.98);
  }
  rect(-18, -336, 36, 129, ink);
  rect(-11, -336, 22, 129, oak);
}
function helm(t) {
  for (const d of [-1, 1]) for (let i = 0; i < 3; i++) flame(d * (100 + i * 40), -248, i);
  wheel(0, -295, 74, Math.sin(t * 0.83) * 0.32);
}
// Posts along the edge of a hull; every third carries a lantern.
function rails({ rx, ry }, paint) {
  for (const d of [-1, 1]) for (let j = -8; j <= 8; j++) paint(Math.sin(j * 0.161) * rx, d * Math.cos(j * 0.161) * ry, j);
}
const FIXTURES = [hold, chapel, quarter],
  LIGHTS = [null, chapelLights, helm];
// Everything on a deck that never moves: about 2,500 shapes, painted once.
function timber(hull, i) {
  const { rx, ry } = hull;
  for (const [v, c] of [
    [62, ink],
    [50, '#482632'],
    [42, '#bb6938'],
    [36, '#342132'],
    [14, '#1b0e1e'],
    [0, '#bc7c45'],
  ])
    o(0, v, rx, ry, c);
  g.save();
  g.beginPath();
  g.ellipse(0, 0, rx - 10, ry - 10, 0, 0, tau);
  g.clip();
  const planks = [
    ['#724638', '#694133', '#785042'],
    ['#3e4d52', '#40535b', '#485b58'],
    ['#733b38', '#603137', '#824037'],
  ][i];
  for (let j = -21; j <= 20; j++) {
    const v = j * 27;
    rect(-rx, v, rx * 2, 28, '#231928');
    for (let k = -6; k <= 6; k++) {
      const u = k * 156 + Math.sin(j * 87) * 88;
      rect(u, v, 153, 25, planks[Math.floor(h(j, k) * 3)]);
      rect(u, v, 151, 2, '#fbd09032');
      for (const d of [6, 146]) o(u + d, v + 9, 1.6, 1.6, '#211929');
      if (h(j, k) > 0.45) l('#2118324d', 1.5, [u + 17, v + 18], [u + 77, v + 14], [u + 134, v + 15]);
    }
  }
  for (let k = 0; k < 4; k++) {
    g.beginPath();
    g.ellipse(0, 0, rx - 47 - k * 5, ry - 47 - k * 5, 0, 0, tau);
    g.strokeStyle = k % 2 ? brass : ink;
    g.lineWidth = 4;
    g.stroke();
  }
  const shade = g.createRadialGradient(0, 30, 130, 0, 0, 647);
  shade.addColorStop(0, '#20344924');
  shade.addColorStop(1, '#150d23af');
  rect(-rx, -ry, rx * 2, ry * 2, shade);
  g.restore();
  rails(hull, (u, v) => {
    rect(u - 10, v - 37, 20, 47, ink);
    rect(u - 8, v - 34, 16, 36, '#815643');
    rect(u - 10, v - 33, 20, 7, brass);
  });
  FIXTURES[i]();
}
export function deckPaint(hull, i) {
  const { x, rx, ry } = hull,
    y = hull.y - terrainZ(x, hull.y);
  if (Math.abs(x - cam.x - W / 2) > W / 2 + rx + 140 || Math.abs(y - cam.y - H / 2) > H / 2 + ry + 226) return;
  g.save();
  g.translate(x, y);
  g.lineJoin = 'round';
  g.lineCap = 'round';
  const t = state.time;
  for (let j = 0; j < 4; j++) {
    const r = j * 15 + Math.sin(t * 1.3 + i) * 7;
    o(0, 24, rx + 24 + r, ry + 16 + r, '#74f3d915');
  }
  floor('deck of the Mercy ' + i, 1440, 1240, () => timber(hull, i), 1.25);
  rails(hull, (u, v, j) => {
    if (j % 3 === 0) flame(u, v - 36, j);
  });
  LIGHTS[i]?.(t);
  plaque(hull.name.toUpperCase(), 0, -184, sun);
  if (i === 2 && ship.crossing === 'clear') {
    glow(0, 0, 96, foam, 0.68);
    plaque(withKeys('E · BELLHAVEN'), 0, 62, foam);
  }
  g.restore();
}
