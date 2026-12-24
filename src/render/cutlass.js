// Cutlass Cay. The same wavy outline marks the beach, the landing and the island on the chart.
import { ctx as g } from './canvas.js';
import { hash2 as rand } from '../core/math.js';
import { beach, cay } from '../world/tide.js';
import { booty, logbook } from '../world/navigation.js';
import { plane, stroke, spot, box, gem } from './travertine.js';
import { light } from './gradients.js';
import { still } from './battlePaint.js';
import { packet } from './packet.js';
import { garden, ring } from './nacre.js';

const ink = '#211630',
  wood = '#794134',
  honey = '#e59755',
  sand = '#ffe3a2';
const { sin, cos } = Math;
function shape(scale, c) {
  g.beginPath();
  for (let i = 0; i < 180; i++) {
    const a = (i * Math.PI) / 90,
      r = beach(a) * scale;
    g.lineTo(cay.rx * r * cos(a), cay.ry * r * sin(a));
  }
  g.closePath();
  g.fillStyle = c;
  g.fill();
}
function palm(bend) {
  const slope = bend ? -0.58 : 0.24;
  for (let i = 0; i < 14; i++) {
    const x = slope * i * i * 0.59,
      y = -9 * i;
    stroke(g, 17 - i * 0.43, ink, x, y, slope * (i + 1) ** 2 * 0.59, y - 10);
    stroke(g, 13 - i * 0.43, wood, x, y, slope * (i + 1) ** 2 * 0.59, y - 10);
    stroke(g, 3, honey, x - 5, y, x + 4, y - 1);
  }
  g.translate(slope * 14 * 14 * 0.59, -126);
  for (let j = 0; j < 9; j++) {
    g.save();
    g.rotate(j * 0.71);
    const len = 77 + 27 * rand(j, 4);
    plane(g, ink, 0, 0, 29, -26, 62, -22, len, 12, 52, 4, 23, 8);
    plane(g, j % 2 ? '#238673' : '#3b9e63', 0, 0, 33, -22, 62, -18, len, 12, 50, 0, 29, 7);
    plane(g, j % 2 ? '#75c86e' : '#b5de67', 1, -2, 33, -22, 62, -18, len, 12, 53, -9);
    for (let k = 0; k < 3; k++) plane(g, '#1e674c', 30 + 12 * k, 6, 42 + 12 * k, -8, 39 + 12 * k, 5);
    g.restore();
  }
  for (let i = -1; i <= 1; i++) spot(g, i * 10, 12 + i * i * 7, 7, 8, '#a55a35');
}
function flag(x, y, t, s) {
  g.save();
  g.translate(x, y);
  g.scale(s, s);
  stroke(g, 8, ink, 0, 0, 0, -221);
  stroke(g, 3, honey, -1, 0, -1, -217);
  gem(g, 0, -221, 6, 10, sand);
  const f = sin(t * 4) * 9;
  plane(g, '#141228', 0, -212, 56, -207 + f, 116, -221 - f, 90, -186, 118, -161 - f, 54, -149 + f, 0, -157);
  stroke(g, 2, '#df5461', 0, -212, 56, -207 + f, 114, -220 - f);
  g.translate(41, -180 + f * 0.6);
  for (const k of [-1, 1]) stroke(g, 3, sand, -16, k * 12, 16, -k * 12);
  spot(g, 0, -4, 13, 11, sand);
  box(g, -7, 1, 14, 9, sand);
  for (const k of [-1, 1]) spot(g, 6 * k, -4, 4, 4, ink);
  gem(g, 0, 3, 2, 3, ink);
  g.restore();
}
function camp() {
  for (const [x, y] of [
    [-288, 4],
    [38, -122],
    [210, 0],
  ]) {
    g.save();
    g.translate(x, y);
    spot(g, 0, 6, 114, 25, '#1a394685');
    plane(g, ink, -111, 0, -51, -118, 27, -121, 102, 0);
    plane(g, '#9a3745', -104, -4, -50, -114, 26, -117, 88, -5);
    plane(g, '#ea6746', -104, -4, -50, -114, 26, -117, -37, -4);
    plane(g, '#ffc67b', -83, -5, -32, -115, -18, -116, -65, -5);
    plane(g, ink, -39, -5, 26, -117, 89, -5);
    plane(g, '#cc4b42', -39, -5, 26, -117, -14, -3);
    stroke(g, 5, wood, -43, 0, 27, -127, 95, 1);
    for (const i of [-1, 1]) {
      const u = 96 * i;
      box(g, u - 18, -21, 36, 37, ink);
      box(g, u - 15, -18, 30, 31, wood);
      stroke(g, 3, honey, u - 14, 12, u + 14, -17);
      stroke(g, 3, honey, u - 14, -17, u + 14, 12);
    }
    g.restore();
  }
  const x = logbook.x - cay.x,
    y = logbook.y - cay.y;
  box(g, x - 42, y - 42, 84, 57, ink);
  for (let i = 0; i < 5; i++) box(g, x - 40, y - 39 + i * 9, 80, 8, i % 2 ? wood : '#b36940');
  box(g, x - 23, y - 36, 45, 35, sand);
  stroke(g, 2, '#a64536', x - 16, y - 28, x - 14, y - 12, x + 11, y - 24);
  stroke(g, 3, '#e83c2b', x + 10, y - 30, x + 20, y - 20);
  stroke(g, 3, '#e83c2b', x + 10, y - 20, x + 20, y - 30);
}
export function island(t, p, moored) {
  g.save();
  for (const [s, c] of [
    [1.34, '#2cded42b'],
    [1.23, '#69f6c44d'],
    [1.12, '#51edd99e'],
    [1.045 + 0.009 * sin(t * 2), '#c8fff4'],
    [1.019, '#cb955c'],
    [1, sand],
    [0.93, '#e2af65'],
    [0.78, '#b7be62'],
    [0.69, '#538951'],
  ])
    shape(s, c);
  for (let i = 0; i < 148; i++) {
    const a = i * 0.66,
      r = rand(i, 31) * 0.91 * beach(a),
      x = cos(a) * cay.rx * r,
      y = sin(a) * cay.ry * r;
    spot(g, x, y, 15 + rand(i, 18) * 23, 6, i % 2 ? '#77433324' : '#fff2ac31');
    if (i % 4 === 0) spot(g, x, y, 4, 3, '#e5cf87');
  }
  for (const [x, y] of [
    [-486, 89],
    [-414, -88],
    [-85, -203],
    [184, -175],
    [300, 168],
    [415, -85],
    [-214, 226],
    [526, 51],
    [-298, -185],
  ]) {
    spot(g, x - 20, y, 62, 17, '#16394455');
    g.save();
    g.translate(x, y);
    g.rotate(0.025 * sin(t * 1.41 + x));
    still('cay palm ' + (x === 415), 376, 276, 254, () => palm(x === 415));
    g.restore();
  }
  still('corsair camp', 932, 364, 250, camp);
  flag(2, 31, t, 1.28);
  flag(-399, 48, t, 0.81);
  light(g, -146, 49, 58, '#fff179af');
  gem(g, -146, 26 + 5 * sin(3 * t), 8, 15, sand);
  for (let k = 0; k < 4; k++) garden(-546 + k * 334, 410 + 88 * sin(k * 2), k + 7, t, 0.76);
  const tx = booty.x - cay.x,
    ty = booty.y - cay.y;
  if (p.corsairMap && !p.corsairGold) {
    light(g, tx, ty, 88, '#ffdb69ed');
    for (const s of [-1, 1]) stroke(g, 7, '#b42834', tx - 19, ty - s * 12, tx + 19, ty + s * 12);
  }
  if (p.corsairGold) {
    spot(g, tx, ty, 44, 20, '#5a3933');
    box(g, tx - 24, ty - 39, 48, 43, ink);
    box(g, tx - 21, ty - 15, 42, 18, wood);
    stroke(g, 4, sand, tx - 22, ty - 16, tx + 22, ty - 16);
    for (let i = 0; i < 15; i++) spot(g, tx + rand(i, 43) * 56 - 30, ty + rand(i, 19) * 15, 4, 2, '#fabe40');
  }
  for (let j = 0; j < 16; j++) {
    box(g, -54, 319 + j * 14, 108, 15, ink);
    box(g, -51, 320 + j * 14, 102, 12, j % 3 ? '#a05b3d' : '#cc7847');
    if (j % 4 === 0)
      for (const k of [-1, 1]) {
        spot(g, k * 51, 314 + j * 14, 10, 13, ink);
        spot(g, k * 51, 310 + j * 14, 7, 6, honey);
      }
  }
  if (moored) {
    g.save();
    g.translate(0, 580);
    g.scale(0.69, 0.69);
    packet(false, true, t);
    g.restore();
  }
  ring(0, 350, 39, 14, '#fff4ad', 3);
  g.restore();
}
