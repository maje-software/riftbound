// The Unmaking. A broken basalt rim, two counter-shearing streams and a dark throat below the plane of the land.
import { drawMarch } from './voidMarch.js';
import { ctx, stillCanvas, inView } from './canvas.js';
import { light, orb } from './gradients.js';
import { state, player } from '../core/state.js';
import { terrainZ } from '../world/elevation.js';
import { isBreached } from '../world/breach.js';
import { vortex } from '../world/vortex.js';

const { PI, sin, cos, abs, pow, max, min } = Math;
const tau = 2 * PI;
const value = (i) => (1 + sin(247 * i + 17 * cos(i * 941))) / 2;
const point = (r, a) => [r * cos(a), r * sin(a)];
const ink = '#0c0923';
const lip = [
  [0, '#080419'],
  [0.53, '#120c2e'],
  [0.74, '#271440'],
  [0.92, '#110a2460'],
  [1, '#100a2100'],
];
const well = [
  [0, '#03010a'],
  [0.21, '#040214'],
  [0.29, '#180e3e'],
  [0.48, '#33195c'],
  [0.76, '#522482'],
  [0.94, '#2b164f'],
  [1, '#160c28'],
];
function poly(g, c, pts, edge, width = 2) {
  g.beginPath();
  for (const [x, y] of pts) g.lineTo(x, y);
  g.closePath();
  g.fillStyle = c;
  g.fill();
  if (!edge) return;
  g.lineWidth = width;
  g.strokeStyle = edge;
  g.stroke();
}
function stroke(g, c, w, pts) {
  g.beginPath();
  for (const [x, y] of pts) g.lineTo(x, y);
  g.lineWidth = w;
  g.strokeStyle = c;
  g.stroke();
}
function splinter(g, x, y, r, a) {
  g.save();
  g.translate(x, y);
  g.rotate(a);
  g.scale(r, r);
  poly(
    g,
    '#392853',
    [
      [-0.9, -0.58],
      [0.65, -0.6],
      [1, 0.23],
      [0.33, 1],
      [-0.71, 0.35],
    ],
    ink,
    0.14,
  );
  poly(g, '#7b6392', [
    [-0.9, -0.58],
    [0.65, -0.6],
    [0.18, -0.07],
    [-0.71, 0.35],
  ]);
  poly(g, '#56376f', [
    [0.18, -0.07],
    [0.65, -0.6],
    [1, 0.23],
    [0.33, 1],
  ]);
  stroke(g, '#e1c0ff', 0.078, [
    [0.65, -0.6],
    [1, 0.23],
    [0.33, 1],
  ]);
  g.restore();
}
function rockBed(g) {
  orb(g, 0, 0, 795, lip);
  for (let i = 0; i < 39; i++) {
    const a = i * 2.39996,
      s = i % 4 ? 1 : -1;
    const end = 668 + 115 * value(i);
    const pts = [point(513, a), point(633, a + 0.05 * s), point(655, a + 0.022 * s), point(end, a + 0.09 * s)];
    stroke(g, '#1b0b31', 7, pts);
    stroke(g, '#ce90e1', 1.8, pts);
    stroke(g, '#261834', 3, [pts[1], point(end - 32, a - 0.062 * s)]);
    splinter(g, ...point(660 + 74 * value(i * 7), a), 4 + 12 * value(i * 13), a);
  }
  const n = 73;
  const rays = Array.from({ length: n }, (_, i) => {
    const a = ((i + 0.24 * value(i * 11)) * tau) / n;
    return [point(586 + 72 * value(i * 4), a), point(534 + 42 * value(i), a + 0.018), point(465 + 30 * value(i * 3), a + 0.088)];
  });
  for (let i = 0; i < n; i++) {
    const [u, v, w] = rays[i],
      [x, y, z] = rays[(i + 1) % n],
      a = (i * tau) / n;
    const cap = point(597 + 32 * value(i * 2), a + 0.067);
    const seam = point(520 + 27 * value(i * 8), a + 0.071);
    poly(g, '#38274b', [u, x, y, v], ink, 3);
    poly(g, ['#573a66', '#735280', '#514473', '#7d5b8b'][i % 4], [u, cap, v]);
    poly(g, '#4c365f', [u, x, cap]);
    poly(g, '#78608f', [v, cap, y]);
    poly(g, '#281b45', [v, y, z, w], ink, 3);
    poly(g, '#1c1438', [v, seam, w]);
    poly(g, '#4a2661', [seam, y, z]);
    poly(g, '#9b47bb', [seam, z, w]);
    stroke(g, '#d9a4f7', 3.5, [v, y]);
    if (i % 3 === 1) {
      stroke(g, '#d28cef', 2, [cap, y, z]);
      light(g, ...y, 48, '#d14aff85');
    }
    if (i % 4 === 2) splinter(g, ...point(644, a), 19 + 9 * value(i), a);
  }
}
// Carve every ribbon along a spiral with neighbours on different radii. No runtime gradients per filament.
function ribbon(g, a, r0, r1, width, bend, c, fuzz = 0) {
  const steps = 46,
    pts = [],
    back = [];
  for (let i = 0; i <= steps; i++) {
    const q = i / steps;
    const r = r0 + (r1 - r0) * q;
    const theta = a + bend * q * (1 + 0.6 * q) + 0.022 * sin(q * 19 + a);
    const w = width * pow(max(0, sin(PI * q)), 0.75) * (1 + fuzz * sin(i * 4.11 + a));
    pts.push(point(r + w, theta));
    back.push(point(r - w, theta));
  }
  poly(g, c, pts.concat(back.reverse()));
}
function tides(g) {
  g.beginPath();
  g.arc(0, 0, 496, 0, tau);
  g.clip();
  orb(g, 0, 0, 500, well);
  for (let i = 0; i < 12; i++) {
    const a = (tau * i) / 12;
    ribbon(g, a, 497, 86, 45, 1.85, ['#110b28', '#251344', '#170935'][i % 3], 0.16);
    ribbon(g, a + 0.072, 486, 111, 32, 1.91, ['#4d2b87', '#62389a', '#492478'][i % 3], 0.14);
    ribbon(g, a + 0.12, 482, 171, 16, 1.36, '#8440b1', 0.13);
    ribbon(g, a + 0.15, 470, 194, 5, 1.29, '#d386ff', 0.34);
    ribbon(g, a + 0.19, 478, 297, 3, 0.65, '#ffe6ff', 0.14);
    ribbon(g, a + 0.23, 399, 127, 6.7, 1.53, '#703bb3', 0.24);
    ribbon(g, a + 0.25, 389, 195, 3, 1.03, '#eba4ff', 0.09);
  }
  for (let i = 1; i <= 280; i++) {
    const r = 125 + 340 * value(5 * i),
      a = i * 2.4,
      l = 15 + 92 * value(19 * i);
    ribbon(g, a, r, max(r - l, 115), 1 + value(i) * 2, (0.7 * l) / r, i % 3 ? '#9a66dd9a' : '#ebc8ffa8');
  }
}
function disc(c, scale, paint) {
  const canvas = stillCanvas(c * 2, c * 2);
  const g = canvas.getContext('2d');
  g.translate(c, c);
  g.scale(scale, scale);
  g.lineJoin = 'round';
  paint(g);
  return canvas;
}
let stone, swirl;
function eye(g, t, r) {
  const blink = 1 - pow(max(0, cos(t * 1.83)), 67);
  g.save();
  g.scale(r, blink * r);
  poly(g, '#efb6ff', [
    [-1, 0],
    [-0.26, -0.47],
    [0.46, -0.38],
    [1, 0],
    [0.12, 0.31],
  ]);
  poly(g, '#3b1259', [
    [-0.2, -0.4],
    [0.17, -0.4],
    [0.03, 0.3],
  ]);
  g.restore();
}

export function paintVortex(g, t, opening = 1) {
  if (opening <= 0) return;
  stone ??= disc(795, 1, rockBed);
  swirl ??= disc(508, 1, tides);
  g.save();
  g.scale(opening, (opening * vortex.ry) / vortex.rx);
  g.drawImage(stone, -795, -795);
  g.save();
  g.rotate(t * 0.39);
  g.drawImage(swirl, -508, -508);
  g.restore();
  for (let i = 0; i < 13; i++) {
    const a = (i * tau) / 13 + t * 0.57;
    const r = 473 - 29 * value(i) + sin(3 * t + i) * 12;
    ribbon(g, a, r, 105, 8 + 6 * value(i), 2.04, i % 2 ? '#1606326d' : '#a352e54d');
    ribbon(g, a + 0.05, r - 19, 140, 2, 1.65, '#f8beff91');
  }
  // Dust, long streaks and loose blocks accelerate and drift below the surface on the last turn.
  for (let i = 0; i < 97; i++) {
    const q = (value(i) * 0.9 + t * (0.071 + 0.033 * value(i * 4))) % 1;
    const a = i * 2.4 + q * 3 + q * q * 3.9;
    const r = 527 - (q * 0.75 + q * q * 0.25) * 449;
    const [x, y] = point(r, a);
    const length = 9 + q * 28;
    const h = 24 * sin(q * PI);
    if (i % 6 === 0) splinter(g, x, y - h, (18 + 14 * value(i)) * (1 - q), t + i);
    else
      stroke(g, i % 3 ? '#ffcaff' : '#93eeff', 1 + value(i), [
        [x + sin(a) * length, y - h - cos(a) * length],
        [x, y - h],
      ]);
  }
  // The event horizon is lower and much darker than the revolving currents.
  g.translate(0, 25);
  light(g, 0, 0, 288, '#11011bee', 1, 0.44);
  light(g, 0, 0, 175 + 9 * sin(t * 3), '#d514ffd4', 1, 0.64);
  g.fillStyle = '#04010c';
  g.beginPath();
  g.arc(0, 0, 117, 0, tau);
  g.fill();
  for (let i = 0; i < 7; i++) {
    const a = t * (i % 2 ? 0.93 : 1.43) + i * 2.4;
    ribbon(g, a, 121 + 24 * value(i), 83, 3 + (i % 4), 1.28, i % 2 ? '#e475ff' : '#7d35ba');
  }
  for (let i = 0; i < 3; i++) {
    const a = cos(t * 0.81 + i * 2) * 0.14;
    g.save();
    g.translate(-37 + 32 * i + 13 * sin(t * 0.67 + i), -53 + 42 * i + 8 * sin(t + i));
    g.rotate(a);
    g.globalAlpha *= pow(max(0, sin(t * 0.67 + i * 2)), 0.61);
    light(g, 0, 0, 40, '#bc23ff80');
    eye(g, t + i, 16);
    g.translate(30, 0);
    g.scale(-1, 1);
    eye(g, t + i, 16);
    g.restore();
  }
  g.restore();
}

export function drawVortex() {
  const { x, y, rx, ry, ready } = vortex;
  if (!ready || !isBreached()) return;
  if (inView(x, y, 2500)) drawMarch();
  if (!inView(x, y, 810)) return;
  ctx.save();
  ctx.translate(x, y - terrainZ(x, y));
  paintVortex(ctx, state.time);
  const q = Math.hypot((player.x - x) / rx, (player.y - y) / ry);
  if (!player.alt && !player.unravelAt && q > 1 && q < 1.48) {
    ctx.font = 'bold 14px Georgia,serif';
    ctx.textAlign = 'center';
    ctx.lineWidth = 4;
    ctx.strokeStyle = '#09051b';
    ctx.fillStyle = '#f0c1ff';
    const label = 'THE UNMAKING  ·  JUMPING IN IS FATAL';
    const px = player.x - x,
      py = player.y - y - 101;
    ctx.strokeText(label, px, py);
    ctx.fillText(label, px, py);
  }
  ctx.restore();
}
