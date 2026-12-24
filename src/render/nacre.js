// Reef gardens, light on the seabed and the three resonators of the drowned city.
import { ctx as g } from './canvas.js';
import { still } from './battlePaint.js';
import { hash2 as rand, terrainSmooth as smooth } from '../core/math.js';
import { altars, shrine, range } from '../world/navigation.js';
import { plane, stroke, spot, gem, box } from './travertine.js';
import { light, linear } from './gradients.js';
import { jelly, manta, leviathan, shoal } from './seaLife.js';
import { frontSettings } from '../save/settings.js';

const { sin, cos, PI } = Math,
  tau = 2 * PI;
const deep = '#102b47',
  white = '#c3fff8',
  bronze = '#bc8053',
  gold = '#ffdc86',
  jade = '#44ebce';
export function ring(x, y, rx, ry, c, w) {
  g.beginPath();
  g.ellipse(x, y, rx, ry, 0, 0, tau);
  g.lineWidth = w;
  g.strokeStyle = c;
  g.stroke();
}
function coral(seed) {
  const r = (j) => rand(seed * 17, j);
  const [lo, hi] = [
    ['#c34869', '#ff927c'],
    ['#713d9b', '#fa85cd'],
    ['#cf7540', '#ffd07a'],
    ['#206499', '#79e2ff'],
  ][seed % 4];
  spot(g, 0, 0, 80, 19, '#072b4973');
  for (let i = 0; i < 10; i++) {
    const x = r(i) * 104 - 52,
      h = 16 + r(4 + i) * 42,
      y = r(i + 37) * 14;
    plane(g, '#104258', x - 21, y, x - 15, y - h, x + 13, y - h - 5, x + 25, y);
    plane(g, '#277789', x - 15, y - h, x + 13, y - h - 5, x + 18, y - h * 0.6, x - 7, y - h * 0.47);
    stroke(g, 2, '#6dc6af', x - 14, y - h, x + 12, y - h - 4);
  }
  function fan(x, y, a, h, n) {
    const u = x + sin(a) * h,
      v = y - cos(a) * h;
    stroke(g, n * 2.9 + 2, lo, x, y, u, v);
    stroke(g, n * 1.7 + 1, hi, x - 1, y - 1, u - 1, v);
    if (n) {
      fan(u, v, a - 0.17 - 0.46 * r(n + v), h * 0.76, n - 1);
      fan(u, v, a + 0.29 + 0.31 * r(n + x), h * 0.78, n - 1);
    } else spot(g, u, v, 2, 2, '#fff6c7');
  }
  fan(-13, -9, -0.12, 32 + r(55) * 11, 4);
  for (let j = 0; j < 7; j++) {
    const x = r(j + 71) * 111 - 55,
      y = 5 + r(j + 228) * 10;
    const size = 5 + r(j + 41) * 7;
    const top = y - (11 + 31 * r(j + 31));
    stroke(g, size * 1.5, '#524b94', x, y, x - 7, top);
    spot(g, x - 7, top, size, size * 0.56, '#c186f6');
    spot(g, x - 7, top, size * 0.7, size * 0.36, deep);
  }
  for (let i = 0; i < 35; i++) spot(g, r(i + 5) * 116 - 58, r(i + 900) * 22, 1 + r(i) * 2, 1.8, r(i) > 0.5 ? gold : jade);
}
export function garden(x, y, id, t, s = 1) {
  g.save();
  g.translate(x, y);
  g.scale(s, s);
  still('coral ' + id, 202, 177, 140, () => coral(id));
  for (let i = 0; i < 8; i++) {
    const u = i * 15 - 52,
      h = 22 + rand(i, id) * 58,
      wind = cos(t * 1.7 + i * 0.6 + x) * 9;
    g.beginPath();
    g.moveTo(u - 5, 13);
    g.quadraticCurveTo(u + wind, -h * 0.6, u + wind * 2, -h);
    g.quadraticCurveTo(u + wind + 8, -h * 0.62, u + 6, 14);
    g.fillStyle = i % 2 ? '#22a985' : '#4dd49e';
    g.fill();
    stroke(g, 1.4, '#aaf5af', u, 11, u + wind, -h * 0.49, u + wind * 2, -h);
  }
  g.restore();
}
// Paired, curved edges of a rippling mesh keep their neighbours as the waves travel.
export function caustics(left, top, w, h, t, alpha) {
  const size = frontSettings.quality === 'low' ? 115 : 74;
  const point = (i, j) => {
    const x = i * size,
      y = j * size * 0.64;
    return [
      x + 19 * sin(y * 0.024 + t) + 13 * sin(x * 0.031 - t * 1.4),
      y + 14 * cos(x * 0.023 + t * 0.7) + 10 * sin(t * 1.25 + y * 0.042),
    ];
  };
  g.save();
  g.globalAlpha *= alpha;
  for (let phase = 0; phase < 3; phase++) {
    g.beginPath();
    for (let i = Math.floor(left / size) - 1; i <= (left + w) / size + 1; i++)
      for (let j = Math.floor(top / size / 0.64) - 1; j <= (top + h) / size / 0.64 + 1; j++) {
        if (Math.abs(i + j * 2) % 3 !== phase) continue;
        const [x, y] = point(i, j);
        for (let k = 0; k < 2; k++) {
          const [u, v] = point(i + k, j + 1 - k),
            f = 0.18 * sin(t + x * 0.003 + y * 0.018);
          g.moveTo(x, y);
          g.quadraticCurveTo((x + u) / 2 + (v - y) * f, (y + v) / 2 - (u - x) * f, u, v);
        }
      }
    g.strokeStyle = ['#b9fff741', '#fffee645', '#a4efff30'][phase];
    g.lineWidth = 1.2 + 1.1 * sin(t * 1.85 + phase * 2);
    g.stroke();
  }
  g.restore();
}
function pier(x, y, h) {
  spot(g, x + 12, y + 7, 38, 13, '#09294599');
  for (let i = 0; i < 3; i++) {
    const w = 32 - i * 5;
    box(g, x - w, y - 12 - i * 7, w * 2, 10, i % 2 ? '#477a82' : '#203d59');
    stroke(g, 2, '#8fcbc3', x - w, y - 11 - i * 7, x + w, y - 11 - i * 7);
  }
  box(g, x - 17, y - h, 34, h - 19, deep);
  box(g, x - 15, y - h, 28, h - 23, '#508493');
  box(g, x - 14, y - h, 7, h - 24, '#85bcac');
  for (let j = 0; j < h - 49; j += 30) stroke(g, 2, '#376779', x - 15, y - 29 - j, x + 12, y - 29 - j);
  for (const u of [y - h, y - 27]) {
    box(g, x - 23, u - 6, 46, 10, bronze);
    stroke(g, 3, gold, x - 23, u - 6, x + 23, u - 6);
    gem(g, x, u, 6, 10, gold);
    gem(g, x, u, 3, 7, '#107584');
  }
}
function palace() {
  spot(g, 3, 10, 226, 57, '#09304c9c');
  for (let i = 0; i < 6; i++) {
    const w = 137 + i * 7;
    box(g, -w, -18 + i * 8, w * 2, 9, '#285974');
    stroke(g, 3, '#599497', -w, -17 + i * 8, w, -17 + i * 8);
  }
  for (const k of [-1, 1]) {
    const x = k * 126;
    plane(g, deep, x - 45, -122, x, -231, x + 46, -122, x + 35, 0, x - 35, 0);
    plane(g, '#2c7580', x - 41, -128, x, -224, x + 2, -137, x - 8, -19, x - 31, -19);
    stroke(g, 4, bronze, x - 43, -127, x, -230, x + 43, -127);
    gem(g, x, -115, 13, 32, gold);
    gem(g, x, -115, 9, 26, deep);
    gem(g, x, -115, 5, 18, jade);
  }
  box(g, -105, -144, 210, 130, '#0c3047');
  for (const x of [-62, 0, 62]) {
    g.beginPath();
    g.arc(x, -86, 29, PI, 2 * PI);
    g.lineTo(x + 29, -14);
    g.lineTo(x - 29, -14);
    g.closePath();
    g.fillStyle = '#071a32';
    g.fill();
    g.lineWidth = 4;
    g.strokeStyle = '#b38b66';
    g.stroke();
    light(g, x, -59, 34, '#18ffd084', 1.7);
    gem(g, x, -69, 6, 21, white);
  }
  for (const x of [-97, -34, 34, 97]) pier(x, -9, 111);
  g.save();
  g.translate(0, -144);
  g.beginPath();
  g.arc(0, 0, 111, PI, 2 * PI);
  g.fillStyle = linear(0, -110, 0, 0, '#8bd5a0', '#278784', '#153c5e');
  g.fill();
  for (let i = -3; i <= 3; i++) {
    g.beginPath();
    g.moveTo(0, -110);
    g.quadraticCurveTo(i * 31, -97, i * 36, 0);
    g.lineWidth = 4;
    g.strokeStyle = bronze;
    g.stroke();
    g.lineWidth = 1.4;
    g.strokeStyle = gold;
    g.stroke();
    gem(g, i * 32, -23, 8, 16, gold);
    gem(g, i * 32, -23, 4, 11, '#176267');
  }
  stroke(g, 9, bronze, -128, 2, 128, 2);
  stroke(g, 3, gold, -128, -2, 128, -2);
  gem(g, 0, -126, 13, 37, gold);
  gem(g, 0, -126, 8, 29, '#0e5770');
  gem(g, 0, -126, 4, 17, white);
  g.restore();
  for (let j = 0; j < 25; j++) {
    const x = rand(j, 99) * 248 - 124;
    stroke(g, 3, '#238272', x, -141, x + 2, -125, x - 4, -119 + rand(j, 32) * 44);
  }
}
function conch(x, y, awake, t) {
  spot(g, x, y, 58, 24, deep);
  ring(x, y, 52, 19, bronze, 5);
  ring(x, y, 43, 15, awake ? jade : gold, 2);
  const colour = awake ? jade : gold;
  light(g, x, y - 33, 101, awake ? '#3dffdabf' : '#ffbe577f');
  g.save();
  g.translate(x, y - 42 + sin(t * 2.3) * 4);
  for (let i = -4; i <= 4; i++) {
    g.save();
    g.rotate(i * 0.28);
    plane(g, deep, -4, 5, -8, -23, 0, -36, 7, -25, 3, 5);
    plane(g, colour, -3, 2, -5, -23, 0, -32, 4, -25, 2, 2);
    g.restore();
  }
  spot(g, 0, 0, 12, 12, '#c77460');
  spot(g, -1, -3, 9, 9, white);
  g.restore();
  for (let i = 0; i < 6; i++) {
    const h = (i * 0.138 + t * 0.32) % 1;
    gem(g, x + sin(i * 12 + t) * 24, y - h * 147, 2, 4, colour);
  }
}
function avenue(a, b) {
  const angle = Math.atan2(b.y - a.y, b.x - a.x),
    w = range(a, b);
  g.save();
  g.translate(a.x, a.y);
  g.rotate(angle);
  stroke(g, 106, '#164058', 0, 0, w, 0);
  for (let j = -1; j <= 1; j++)
    for (let u = 0; u < w - 24; u += 39) {
      const f = rand(j, u);
      if (f < 0.11) continue;
      box(g, u - 3, 31 * j - 14, 37, 28, f > 0.3 ? '#477482' : '#385f75');
      stroke(g, 1.8, '#75ada560', u - 2, j * 31 - 13, u + 33, j * 31 - 13);
    }
  stroke(g, 2, '#c9ae7a', 0, -49, w, -49);
  stroke(g, 2, '#c9ae7a', 0, 49, w, 49);
  g.restore();
}
export function city(p, left, top, w, h, t, depth, progress) {
  const visible = (x, y, r = 260) => x >= left - r && x < left + w + r && y >= top - r && y < top + h + r;
  const x = shrine.x,
    y = shrine.y;
  g.save();
  g.globalAlpha *= 0.31 + 0.69 * depth;
  for (const q of altars) avenue(shrine, q);
  for (let j = 0; j < 3; j++) {
    const r = 340 - j * 40;
    ring(x, y, r, r * 0.68, '#335774', 35);
    ring(x, y, r, r * 0.68, '#85b898', 2);
    for (let i = 0; i < 43; i++) {
      const a = (i * tau) / 43;
      gem(g, x + cos(a) * r, y + sin(a) * r * 0.68, 5, 4, '#bbaf84');
    }
  }
  for (let i = 0; i < 34; i++) {
    const a = (i * tau) / 34,
      r = i % 2 ? 1130 : 926,
      u = x + r * cos(a),
      v = y + r * sin(a) * 0.84;
    if (!visible(u, v)) continue;
    if (i % 5 === 0) {
      g.save();
      g.translate(u, v);
      g.scale(0.61, 0.61);
      still('nacre dome', 490, 420, 342, palace);
      g.restore();
    } else pier(u, v, 42 + rand(i, 2) * 130);
  }
  g.save();
  g.translate(x, y - 29);
  still('nacre dome', 490, 420, 342, palace);
  g.restore();
  for (const q of altars) {
    for (const k of [-1, 1]) pier(q.x + k * 91, q.y - 26, k < 0 ? 156 : 81);
    conch(q.x, q.y, progress.nacreLights & q.id, t);
  }
  if (progress.nacreLights === 7) {
    light(g, x, y - 35, 176, '#fff488ac');
    gem(g, x, y - 33 + sin(t * 2) * 7, 17, 34, gold);
    gem(g, x, y - 33 + sin(t * 2) * 7, 10, 23, white);
    for (let i = 0; i < 9; i++) gem(g, x + 76 * sin(i + t), y - 41 - ((i * 51 + t * 37) % 309), 2.4, 5, white);
  }
  g.restore();
  for (let i = 0; i < 92; i++) {
    const u = x + (rand(i, 77) - 0.5) * 3400,
      v = y + (rand(i, 89) - 0.5) * 2350;
    if (!visible(u, v, 170) || range({ x: u, y: v }, shrine) < 307 || altars.some((a) => Math.hypot(u - a.x, v - a.y) < 110))
      continue;
    garden(u, v, i % 12, t, 0.46 + rand(i, 98) * 0.8);
  }
  for (let i = 0; i < 20; i++) {
    const u = x + (rand(i, 11) - 0.5) * 2640,
      v = y + (rand(i, 93) - 0.5) * 1930;
    if (visible(u, v)) jelly(g, u + cos(i + t * 0.65) * 24, v + sin(i + t) * 30, t + i, 0.5 + rand(i, 10));
  }
  for (let j = 0; j < 6; j++) {
    const a = j * 2.4 + t * 0.165,
      r = 360 + 135 * cos(j + t * 0.3);
    const u = x + cos(a) * r * 1.35,
      v = y + sin(a) * r;
    if (visible(u, v)) shoal(g, u, v, 0.28 + j * 0.074, t + j, frontSettings.quality === 'low' ? 4 : 8, 0.93, p);
  }
  const l = x + 750 * sin(t * 0.126),
    d = y + 245 * cos(t * 0.21) + 60;
  if (visible(l, d, 444)) {
    g.save();
    g.globalAlpha *= 0.58 + 0.32 * depth;
    leviathan(g, l, d, t, 1.16, Math.atan2(-245 * 0.21 * sin(t * 0.21), 750 * 0.126 * cos(t * 0.126)));
    g.restore();
    shoal(g, l + 172, d + 108, 0.38, t, 8, 0.94, p);
  }
  manta(g, x - 418 + 188 * cos(t * 0.45), y + 14 + 136 * sin(t * 0.45), t, 1.2);
  caustics(left, top, w, h, t, 0.69);
}
export function submerge(left, top, w, h, t, d) {
  if (!d) return;
  g.save();
  g.globalAlpha *= smooth(0, 1, d);
  box(g, left, top, w, h, '#02235b36');
  g.save();
  g.translate(0, top);
  for (let i = -1; i < w / 127 + 2; i++) {
    const x = left + i * 127 + cos(t * 0.58 + i) * 31;
    plane(g, linear(0, 0, 0, h, '#afffff3f', '#8fffee00'), x, 0, x + 52, 0, x - 220, h, x - 367, h);
  }
  g.restore();
  for (let i = 0; i < 76; i++) {
    const f = (t * 0.13 + i * 0.114) % 1;
    const x = left + w * rand(i, 423) + 13 * cos(i + t),
      y = top + h * (1 - f);
    if (i % 4 === 1) ring(x, y, 3 * f + 2, 4, '#b6ffff66', 1.4);
    else spot(g, x, y, 1.7, 1.7, '#9af9ec98');
  }
  g.restore();
}
