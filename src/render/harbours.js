// Saltwind shipyard and the bastion of Bellhaven. Anchor each facade separately to keep its roof and doors upright.
import { ctx as g, W, H, cam, stillCanvas } from './canvas.js';
import { player, state } from '../core/state.js';
import { BASIN, PIER, harbours } from '../world/harbours.js';
import { terrainZ } from '../world/elevation.js';
import { hash2 as h } from '../core/math.js';
import { shape as p, line as l, oval as o } from './horses.js';
import { plaque, shade, glow } from './landscape.js';
import { landing } from './packet.js';
import { dockHouse } from './dockyards.js';
import { still } from './battlePaint.js';
import { keep } from './gradients.js';
import { shelf } from './pictures.js';

const ink = '#17152c',
  blue = '#41446a',
  stone = '#84849b',
  sand = '#e6be7c',
  gold = '#ffd262',
  milk = '#fff3bb';
const box = (c, x, y, w, H) => {
  g.fillStyle = c;
  g.fillRect(x, y, w, H);
};
const visible = (x, y, w = 300) => x + w > cam.x && x - w < cam.x + W && y + w > cam.y && y - 560 < cam.y + H;

function waves() {
  const t = state.time;
  const depth = keep('harbour water', () => {
    const f = g.createLinearGradient(-629, 0, 78, 0);
    f.addColorStop(0, '#12394a00');
    f.addColorStop(0.215, '#143f50');
    f.addColorStop(0.83, '#236379');
    f.addColorStop(1, '#2f9498');
    return f;
  });
  const { right, top, bottom } = BASIN;
  box(depth, -636, top, right + 636, bottom - top); // it fades out beyond its western edge
  // The wavelets, a third of them dark and broad.
  for (const dark of [true, false]) {
    g.beginPath();
    for (let i = 0; i < 147; i++) {
      if ((i % 3 === 0) !== dark) continue;
      const x = -515 + h(i, 158) * 573 + 8 * Math.sin(t + i),
        y = -311 + 459 * h(451, i) + Math.sin(t * 1.35 + i) * 4,
        size = h(i, 41) * 42 + 7;
      g.moveTo(x - size, y);
      g.lineTo(x - size * 0.51, y - 2);
      g.lineTo(x, y + 1);
    }
    g.strokeStyle = dark ? '#0d2b4550' : '#bae7cf3b';
    g.lineWidth = dark ? 4 : 1.5;
    g.stroke();
  }
  g.translate(-207, 0);
  still('harbour walls', 690, 540, 345, () => {
    g.translate(207, 0);
    basinWalls();
  });
  g.translate(207, 0);
  // Foam where the water beats against them.
  g.beginPath();
  for (let j = -14; j <= 2; j += 2)
    for (const [y, f] of [
      [-332, -1],
      [151, 1],
    ]) {
      const x = j * 35;
      g.moveTo(x, y - f * 24);
      g.lineTo(x + 15, y - f * (25 + Math.sin(t * 1.8 + j) * 9));
      g.lineTo(x + 31, y - f * 20);
    }
  g.strokeStyle = '#9bf8e4b0';
  g.lineWidth = 2;
  g.stroke();
}
function basinWalls() {
  // The vertical quays throw a blue shadow and a thin line of white foam.
  for (const [c, w] of [
    ['#03142988', 32],
    ['#061b2c8a', 18],
    ['#91efd28a', 6],
  ]) {
    l(c, w, [-426, -317], [98, -317], [98, 155], [-384, 155]);
  }
  for (let j = -14; j <= 2; j++) {
    const x = j * 35;
    for (const y of [-332, 151]) {
      box(ink, x, y, 37, 33);
      box(blue, x + 1, y + 2, 34, 27);
      box(stone, x + 2, y + 2, 30, 12);
      box('#ddc793', x + 2, y + 1, 28, 3);
    }
  }
  // Worn breakwaters disappear into the surf beneath the quay.
  for (const y of [-308, 166]) {
    for (let i = 0; i < 11; i++) {
      const x = -463 - h(i, y) * 54,
        v = y + 48 * h(y, i) - 21,
        r = 5 + h(23, i) * 14;
      o(x - 3, v + 6, r + 9, r * 0.41 + 5, '#9aeada53');
      p(ink, [x - r - 3, v], [x - r * 0.3, v - r * 0.87], [x + r, v - 5], [x + r - 2, v + 7], [x - 2, v + 10]);
      p(blue, [x - r, v], [x - r * 0.25, v - r * 0.69], [x + r - 2, v - 4], [x + r - 5, v + 6], [x - 2, v + 7]);
      p(stone, [x - r, v], [x - r * 0.25, v - r * 0.69], [x + r - 2, v - 4], [x + 2, v]);
    }
  }
  for (let i = -9; i <= 4; i++) {
    const y = i * 34;
    box(ink, 89, y, 35, 34);
    box(blue, 91, y, 28, 32);
    box(stone, 101, y, 18, 32);
    box('#ddc793', 102, y, 4, 31);
  }
}
// Stone planters, stevedores and brass-bound cargo along the streets.
function garden(x, y, width, coastal) {
  o(x, y + 2, width / 2 + 14, 16, '#160f2a56');
  box(ink, x - width / 2 - 3, y - 24, width + 6, 30);
  box(blue, x - width / 2, y - 23, width, 25);
  for (let i = -width / 2; i < width / 2 - 3; i += 18) box(stone, x + i, y - 19, 16, 16);
  box('#dfb59a', x - width / 2 - 2, y - 23, width + 4, 5);
  for (let i = -width / 2 + 10; i <= width / 2 - 10; i += 9) {
    const v = y - 29 - 14 * h(i, x);
    o(x + i, v, 13, 16, '#11213a');
    o(x + i - 1, v - 2, 12, 13, coastal ? '#16605c' : '#3f743f');
    o(x + i - 4, v - 6, 7, 8, coastal ? '#4d9670' : '#90ae52');
    o(x + i + 3, v - 10, 3, 3, coastal ? '#ff92cb' : '#ffae48');
    o(x + i - 1, v - 9, 2, 2, milk);
  }
}
function cargo(k) {
  o(3, 2, 31, 8, '#20112b5e');
  for (let i = 0; i < k; i++) {
    const x = i * 29 - 12,
      y = (i % 2) * 5;
    box(ink, x - 13, y - 28, 27, 31);
    box('#7b3a2a', x - 11, y - 26, 23, 26);
    box('#bf7136', x - 9, y - 23, 13, 22);
    for (let j = 0; j < 2; j++) box('#3f3040', x - 12, y - 20 + j * 14, 25, 4);
    o(x, y - 27, 14, 6, ink);
    o(x, y - 27, 12, 5, '#e89846');
    o(x, y - 27, 9, 3, '#7a4526');
  }
}
// These porters stay on the work floor, distinct from quest NPCs on the street.
function porter(x, y, walk, coat, payload) {
  const t = state.time,
    progress = t * 0.48 + x,
    speed = Math.cos(progress),
    stride = Math.sin(8 * t + x) * Math.abs(speed) * 6;
  g.save();
  g.translate(x + walk * Math.sin(progress), y);
  o(1, 1, 17, 6, '#0d10296e');
  g.scale(speed > 0 ? 1 : -1, 1);
  for (const d of [-1, 1]) {
    const step = (3 + stride) * d;
    l(ink, 8, [d * 4, -14], [step, -3], [step + 4, -1]);
    l('#93503a', 4, [d * 4, -14], [step, -4], [step + 4, -3]);
  }
  g.translate(0, -Math.abs(stride) * 0.39);
  p(ink, [-11, -12], [-10, -34], [8, -35], [13, -12], [0, -8]);
  p(coat, [-8, -14], [-8, -30], [7, -31], [10, -14], [-2, -11]);
  l('#f1c475', 2, [-8, -17], [9, -18]);
  o(0, -38, 11, 11, ink);
  o(2, -38, 9, 9, '#bf7b4c');
  o(5, -40, 6, 6, '#e5a16d');
  o(8, -40, 1.5, 2, ink);
  p(ink, [-12, -37], [-14, -48], [-1, -54], [10, -49], [14, -42]);
  p(coat, [-11, -41], [-10, -47], [-1, -51], [8, -48], [10, -44]);
  l('#ebc685', 2, [-10, -40], [11, -44]);
  if (payload) {
    box(ink, 6, -36, 26, 24);
    box('#ae602c', 8, -34, 22, 20);
    l('#f2b56c', 2, [10, -16], [28, -32]);
    l('#e59b4c', 2, [10, -32], [28, -16]);
  }
  l(ink, 9, [-4, -27], [-4, -18], [payload ? 10 : stride * 2, -14]);
  l(coat, 6, [-4, -27], [-4, -18], [payload ? 10 : stride * 2, -14]);
  o(payload ? 10 : stride * 2, -15, 4, 4, '#efb17e');
  g.restore();
}
// The garrison's long streamers trail off the high walk. Their free ends follow the same offshore wind as the packet.
function standard(x, y, tone) {
  const sway = Math.sin(state.time * 2.3 + x * 0.16) * 5;
  o(x + 4, y + 3, 19, 7, '#110f2466');
  box(ink, x - 4, y - 126, 8, 130);
  box('#c58447', x - 2, y - 123, 2, 122);
  for (let j = 0; j < 3; j++) {
    box(ink, x - 13 + j * 3, y - 10 * j - 7, 26 - 6 * j, 11);
    box(stone, x - 11 + 3 * j, y - 10 * j - 5, 22 - 6 * j, 6);
  }
  p(ink, [x - 9, y - 119], [x, y - 145], [x + 9, y - 119]);
  p(gold, [x - 5, y - 123], [x, y - 140], [x + 3, y - 123]);
  l(ink, 8, [x - 21, y - 113], [x + 21, y - 113]);
  l(sand, 3, [x - 20, y - 114], [x + 21, y - 114]);
  o(x - 21, y - 113, 4, 4, gold);
  o(x + 21, y - 113, 4, 4, gold);
  p(ink, [x - 16, y - 112], [x + 16, y - 112], [x + 18 + sway, y - 36], [x + sway, y - 51], [x - 16 + sway, y - 36]);
  p(tone, [x - 14, y - 111], [x + 14, y - 111], [x + 15 + sway, y - 42], [x + sway, y - 55], [x - 14 + sway, y - 42]);
  l(gold, 2, [x - 12, y - 100], [x + 12, y - 100]);
  l(sand, 2, [x - 9 + sway, y - 57], [x + sway, y - 65], [x + 9 + sway, y - 57]);
  p(gold, [x - 9, y - 83], [x, y - 95], [x + 9, y - 83], [x + sway * 0.3, y - 70]);
  o(x, y - 84, 4, 4, tone);
}
function lamp(x, y) {
  o(x + 6, y + 1, 20, 6, '#1610267a');
  box(ink, x - 9, y - 12, 18, 13);
  box(ink, x - 5, y - 79, 10, 72);
  box('#8b4c32', x - 3, y - 79, 4, 70);
  box('#ec9f42', x - 10, y - 14, 20, 4);
  for (let j = 0; j < 2; j++) box(sand, x - 7, y - 67 + j * 7, 14, 3);
  p(ink, [x - 11, y - 92], [x, y - 108], [x + 11, y - 92], [x + 8, y - 70], [x - 8, y - 70]);
  box('#f7a82c', x - 7, y - 91, 14, 19);
  box(milk, x - 5, y - 89, 10, 13);
  l(ink, 2, [x, y - 91], [x, y - 71]);
  glow(x, y - 81, 39, gold, 0.42 + 0.085 * Math.sin(4 * state.time + x));
}
function pennants(a, b, y, col) {
  const t = state.time;
  const point = (u) => [a + (b - a) * u, y + Math.sin(u * Math.PI) * 31];
  const n = Math.round((b - a) / 26);
  for (let j = 0; j < n; j++) {
    const left = point(j / n),
      right = point((j + 1) / n),
      [x, v] = point((j + 0.5) / n);
    l(ink, 2, left, right);
    p(
      [col, '#ffc357', '#48b1a9', '#e3d3aa'][j % 4],
      [left[0] + 2, left[1]],
      [right[0] - 2, right[1]],
      [x + 6 * Math.sin(t * 1.8 + j * 0.36), v + 17],
    );
  }
}
function path(g, width, colour, ...points) {
  g.lineWidth = width;
  g.strokeStyle = colour;
  g.beginPath();
  for (const [x, y] of points) g.lineTo(x, y);
  g.stroke();
}
const lanes = [
  [
    [
      [76, 0],
      [565, 0],
      [901, 33],
      [1280, 0],
      [1386, 128],
      [1575, 357],
    ],
    [
      [365, -760],
      [365, -36],
      [329, 183],
      [364, 701],
    ],
    [
      [810, -649],
      [805, -381],
      [768, -238],
      [798, 71],
      [817, 611],
    ],
    [
      [-170, -365],
      [67, -275],
      [989, -260],
      [1309, -302],
    ],
    [
      [512, -339],
      [518, 0],
    ],
    [
      [1119, -576],
      [1123, 27],
      [1013, 253],
      [1001, 516],
    ],
    [
      [15, 206],
      [303, 174],
      [635, 155],
      [1111, 177],
      [1365, 180],
    ],
    [
      [428, 355],
      [390, 439],
      [972, 383],
      [1128, 432],
      [1291, 693],
    ],
  ],
  [
    [
      [-773, 95],
      [-581, 68],
      [-299, 2],
      [3, 6],
      [391, 20],
      [877, -224],
      [990, -285],
    ],
    [
      [-140, -452],
      [-172, -241],
      [-180, 38],
      [-207, 254],
      [-281, 414],
      [-197, 541],
    ],
    [
      [0, 0],
      [103, 77],
      [105, 328],
      [40, 475],
      [10, 759],
    ],
    [
      [-611, 92],
      [-417, 124],
      [-280, 268],
      [-251, 458],
    ],
    [
      [246, -430],
      [194, -258],
      [-522, -258],
      [-547, -57],
    ],
    [
      [477, -351],
      [442, -99],
      [389, 42],
      [390, 363],
      [403, 705],
    ],
    [
      [394, 208],
      [697, 208],
    ],
    [
      [566, 482],
      [81, 448],
      [-238, 507],
    ],
  ],
];
function compass(c, x, y, r) {
  c.save();
  c.translate(x, y);
  for (const [q, col] of [
    [1.09, '#291e3880'],
    [1, '#d19954'],
    [0.97, '#514451'],
    [0.87, '#b1916c'],
    [0.82, '#5b515d'],
  ]) {
    c.beginPath();
    c.arc(0, 0, r * q, 0, 6.283);
    c.fillStyle = col;
    c.fill();
  }
  for (let i = 0; i < 16; i++) {
    const length = r * (i % 4 ? 0.48 : 0.81);
    c.rotate(Math.PI / 8);
    c.fillStyle = i % 2 ? '#827278' : '#e8c788';
    c.beginPath();
    c.moveTo(-6, 0);
    c.lineTo(0, -length);
    c.lineTo(7, 0);
    c.fill();
    c.fillStyle = i % 2 ? '#50445b' : '#966744';
    c.beginPath();
    c.moveTo(0, 0);
    c.lineTo(0, -length);
    c.lineTo(7, 0);
    c.fill();
  }
  c.restore();
}
function wearLane(c, [x, y], [u, v], radius) {
  c.save();
  c.translate(x, y);
  c.rotate(Math.atan2(y - v, x - u));
  const fade = c.createRadialGradient(0, 0, radius, 0, 0, radius * 2.4);
  fade.addColorStop(0, '#000');
  fade.addColorStop(0.5, '#0008');
  fade.addColorStop(1, '#0000');
  c.globalCompositeOperation = 'destination-out';
  c.fillStyle = fade;
  c.fillRect(-radius * 2.4, -radius * 2.4, radius * 4.8, radius * 4.8);
  c.globalCompositeOperation = 'source-over';
  for (let i = 0; i < 112; i++) {
    const t = h(i, x),
      d = (h(i, y) - 0.5) * radius * (1.1 - t * 0.48);
    const s = h(x + y, i) * 5 + 2;
    c.globalAlpha = 0.62 * (1 - t);
    c.fillStyle = i % 2 ? '#f5dfac' : '#45312c';
    c.fillRect((t * 2.2 - 1.74) * radius, d, s, s * 0.48);
  }
  c.restore();
}
function pavement(harbour, coastal) {
  const tile = stillCanvas(coastal ? 1996 : 2128, 1664);
  const c = tile.getContext('2d');
  const left = coastal ? -936 : -432;
  c.translate(-left, 822);
  c.lineCap = c.lineJoin = 'round';
  for (const b of harbour.plots) {
    const x = b.x - harbour.x,
      y = b.y - harbour.y;
    const colour = coastal ? '#564d5a' : '#77533a';
    const d = c.createRadialGradient(0, 0, 0.7, 0, 0, 1);
    d.addColorStop(0, colour + 'd4');
    d.addColorStop(1, colour + '00');
    c.save();
    c.translate(x, y - 24);
    c.scale(b.w * 0.9 + 77, 149);
    c.fillStyle = d;
    c.fillRect(-1, -1, 2, 2);
    c.restore();
  }
  const P = coastal
    ? ['#1429432b', '#2a283361', '#6a6463', '#8b8180', '#b2946f', '#c5ad86']
    : ['#381e272e', '#38233565', '#87634c', '#a17b5b', '#c99a65', '#d4ae71'];
  for (const [j, w] of [172, 143, 119, 111, 83, 74].entries()) {
    for (const [i, lane] of lanes[+coastal].entries()) path(c, w * (i ? (i === 1 ? 0.75 : 0.59) : 1), P[j], ...lane);
  }
  // Signal paving, stone edging and shell chips underfoot.
  for (const [t, lane] of lanes[+coastal].entries()) {
    for (let j = 1; j < lane.length; j++) {
      const [x, y] = lane[j - 1],
        [u, v] = lane[j],
        distance = Math.hypot(u - x, v - y);
      const edge = t ? (t === 1 ? 38 : 29) : 51;
      c.save();
      c.translate(x, y);
      c.rotate(Math.atan2(v - y, u - x));
      for (let i = 0; i < distance; i += 20) {
        for (const d of [-1, 1]) {
          c.fillStyle = '#291c393f';
          c.fillRect(i, d * edge - 4, 17, 9);
          c.fillStyle = '#fae3ab83';
          c.fillRect(i, d * edge - 4, 16, 6);
        }
        for (let n = 0; n < 10; n++) {
          const v = (h(i - n, j + t) - 0.5) * edge * 2.3;
          c.fillStyle = n % 2 ? '#24153422' : '#ffeec541';
          c.fillRect(i + h(i, n) * 18, v, h(i - n, j) * 9 + 3, 1 + (n % 3));
        }
      }
      c.restore();
    }
  }
  if (coastal) {
    compass(c, -28, 0, 112);
    compass(c, 391, 354, 67);
  } else {
    compass(c, 808, 23, 132);
    compass(c, 368, 1, 92);
  }
  // Fade the last course where a city street becomes a trail. Leave piers and indoor plazas intact.
  for (const [i, lane] of lanes[+coastal].entries()) {
    const [x, y] = lane.at(-1);
    if (i === 0 || y >= 690) wearLane(c, [x, y], lane.at(-2), i === 0 ? 88 : 53);
    if (lane[0][1] < -700) wearLane(c, lane[0], lane[1], 66);
  }
  return { tile, left };
}
// The rampart follows the footprint exactly. Front blocks stand at the foot and the parapet recedes inland.
const curtains = new WeakMap(); // wall -> the two heights it ends at and the frame of its picture
function curtain(a) {
  let c = curtains.get(a);
  if (!c) {
    const y1 = a.y - terrainZ(a.x, a.y),
      y2 = a.y2 - terrainZ(a.x2, a.y2);
    c = { y1, y2, x: (a.x + a.x2) / 2, w: Math.abs(a.x - a.x2) + 56, top: Math.min(y1, y2) - 120, bottom: Math.max(y1, y2) + 8 };
    curtains.set(a, c);
  }
  const { y1, y2, x, w, top, bottom } = c;
  if (x + w / 2 < cam.x || x - w / 2 > cam.x + W || bottom < cam.y || top > cam.y + H) return;
  g.save();
  g.translate(x, bottom);
  still('bellhaven wall ' + a.x + ' ' + a.y, w, bottom - top, bottom - top, () => {
    g.translate(-x, -bottom);
    masonry(a.x, y1, a.x2, y2);
  });
  g.restore();
}
function masonry(x1, y1, x2, y2) {
  const n = Math.ceil(Math.hypot(x1 - x2, y1 - y2) / 22);
  if (Math.abs(x1 - x2) < 0.4 * Math.abs(y2 - y1)) {
    const A = Math.min(y1, y2),
      B = Math.max(y1, y2),
      top = y1 < y2 ? x1 : x2,
      bot = y1 < y2 ? x2 : x1;
    const x = (u) => top + (bot - top) * u;
    for (let j = 0; j < n; j++) {
      const a = x(j / n),
        b = x((j + 1) / n),
        u = A + ((B - A) * j) / n,
        v = A + ((B - A) * (j + 1)) / n;
      p(ink, [a - 23, u - 78], [a + 22, u - 78], [b + 23, v - 32], [b - 21, v - 32]);
      p(blue, [a - 19, u - 64], [a + 18, u - 64], [b + 18, v - 34], [b - 18, v - 34]);
      p(stone, [a - 19, u - 71], [a + 18, u - 71], [b + 18, v - 73], [b - 18, v - 73]);
      l('#c7ab90', 2, [a - 17, u - 64], [b - 17, v - 64]);
      if (j % 2 === 0)
        for (const k of [-1, 1]) {
          box(ink, a + k * 15 - 7, u - 90, 15, 23);
          box(stone, a + k * 15 - 5, u - 87, 11, 12);
          box(milk, a + k * 15 - 4, u - 88, 9, 4);
        }
    }
    for (let i = 0; i < 5; i++) {
      box(ink, bot - 20, B - 45 + 9 * i, 40, 10);
      box(stone, bot - 18, B - 44 + 9 * i, 36, 7);
    }
    return;
  }
  const v = Math.abs(x1 - x2) < Math.abs(y1 - y2) ? -12 : 0;
  for (let j = 0; j < n; j++) {
    const x = x1 + ((x2 - x1) * j) / n,
      y = y1 + ((y2 - y1) * j) / n;
    const u = x1 + ((x2 - x1) * (j + 1)) / n,
      t = y1 + ((y2 - y1) * (j + 1)) / n;
    p(ink, [x - 5, y + 4], [u + 4, t + 4], [u + 4, t - 89], [x - 4, y - 89]);
    for (let i = 0; i < 6; i++) {
      const k = i * 13;
      p(i % 2 ? '#726982' : '#8a8494', [x - 2, y - k - 1], [u + 1, t - k - 1], [u + 1, t - k - 12], [x - 2, y - k - 12]);
      l('#55475b', 1.3, [x, y - k - 4], [x, y - k - 12]);
      l('#ceb69c', 1.4, [x, y - k - 12], [u, t - k - 12]);
    }
    p(blue, [x + v, y - 72], [u - v, t - 72], [u - v, t - 98], [x + v, y - 98]);
    p(stone, [x + v, y - 78], [u - v, t - 78], [u - v, t - 97], [x + v, y - 97]);
    l('#ead3aa', 3, [x + v, y - 96], [u - v, t - 96]);
    if (j % 2 === 0) {
      box(ink, x - 11, y - 117, 23, 26);
      box(stone, x - 8, y - 114, 17, 20);
      box(milk, x - 8, y - 114, 17, 4);
    }
  }
}
const floors = shelf();
export function drawHarbour(coastal = false) {
  const city = harbours[+coastal],
    f = city.ferry;
  if (
    !visible(city.x, city.y, 2100) &&
    !(city.y - 1100 < cam.y + H && city.y + 810 > cam.y && Math.abs(city.x - cam.x) < 2500 + W)
  )
    return;
  const z = terrainZ(city.x, city.y);
  const { tile, left } = floors.keep(coastal, () => pavement(city, coastal));
  g.save();
  g.lineJoin = g.lineCap = 'round';
  g.drawImage(tile, city.x + left, city.y - z - 822);
  if (coastal) for (const wall of city.lines) curtain(wall);
  if (visible(f.x - 226, f.y, 420)) {
    g.save();
    g.translate(f.x, f.y - terrainZ(f.x, f.y));
    waves();
    landing(coastal);
    g.restore();
  }
  // Back streets and the inner apartments are separated by low planted terraces.
  const near = (x, y, r = 120) => visible(city.x + x, city.y - z + y, r);
  const bed = (x, y, w) => {
    if (!near(x, y)) return;
    g.save();
    g.translate(x, y);
    still('garden ' + coastal + x + ' ' + y, w + 40, 84, 62, () => {
      g.translate(-x, -y);
      garden(x, y, w, coastal);
    });
    g.restore();
  };
  const stack = (x, y, k) => {
    if (!near(x, y)) return;
    g.save();
    g.translate(x, y);
    still('cargo ' + k, 160, 52, 38, () => cargo(k));
    g.restore();
  };
  g.save();
  g.translate(city.x, city.y - z);
  if (coastal) {
    for (const [x, y, w] of [
      [-366, -57, 123],
      [-357, 166, 116],
      [251, -57, 122],
      [-434, 343, 90],
      [227, 399, 81],
      [631, 580, 161],
      [606, 136, 85],
    ])
      bed(x, y, w);
    stack(-466, 74, 2);
    stack(-400, 89, 1);
    stack(299, -67, 2);
    stack(355, -159, 1);
  } else {
    for (const [x, y, w] of [
      [248, -66, 84],
      [550, -66, 118],
      [939, -76, 124],
      [1112, -71, 72],
      [1206, 386, 134],
      [629, 378, 160],
      [237, 146, 73],
    ])
      bed(x, y, w);
    stack(170, 76, 2);
    stack(172, 99, 1);
    stack(226, 80, 2);
    stack(556, 106, 3);
    stack(531, 121, 1);
    stack(185, -64, 2);
    stack(211, -259, 2);
    stack(390, 334, 2);
  }
  g.restore();
  for (const b of city.plots) {
    if (!visible(b.x, b.y)) continue;
    const y = b.y - terrainZ(b.x, b.y);
    g.save();
    g.translate(b.x, y);
    shade(0, 5, b.w * 0.71, 20);
    if (player.x > b.x - b.w * 0.55 && player.x < b.x + b.w * 0.55 && player.y < b.y - b.h + 4 && player.y > b.y - 316)
      g.globalAlpha = 0.62;
    dockHouse(b);
    g.restore();
  }
  g.save();
  g.translate(city.x, city.y - z);
  if (coastal) {
    for (const x of [-136, 245]) if (near(x, -366)) standard(x, -366, '#b52b4b');
    for (const x of [712, 865]) if (near(x, -101)) standard(x, -101, '#243e82');
    for (const [x, y] of [
      [-489, -53],
      [-180, -53],
      [114, -53],
      [360, -53],
      [586, -146],
      [-375, 369],
      [130, 335],
      [477, 370],
      [-354, 552],
    ])
      if (near(x, y)) lamp(x, y);
    if (near(-335, -130, 190)) pennants(-489, -180, -130, '#dd415c');
    if (near(237, -134, 160)) pennants(114, 360, -134, '#dd415c');
    if (near(-436, 27)) porter(-436, 27, 57, '#228a9f', true);
    if (near(328, 263)) porter(328, 263, 48, '#953359', false);
    if (near(0, -306, 160)) plaque('BELLHAVEN QUAY', 0, -306, '#ffe6a4');
  } else {
    for (const x of [614, 951]) if (near(x, -289)) standard(x, -289, '#197e76');
    for (const x of [185, 484, 631, 981, 1186, 1331]) if (near(x, -64)) lamp(x, -64);
    for (const x of [204, 597, 971, 1220]) if (near(x, 129)) lamp(x, 129);
    if (near(335, -159, 190)) pennants(185, 484, -159, '#f0683b');
    if (near(806, -137, 210)) pennants(631, 981, -137, '#ff6343');
    if (near(35, 209, 170)) porter(35, 209, 118, '#ab4826', true);
    if (near(517, -86, 140)) porter(517, -86, 88, '#218a77', false);
    if (near(1136, -250, 200)) porter(1136, -250, 151, '#ba6241', true);
    if (near(800, -115, 160)) plaque('SALTWIND CITY', 800, -115, gold);
    if (near(43, 205, 160)) plaque('SUNFIN SHIPYARD', 43, 205, milk);
  }
  g.restore();
  g.restore();
}
export function chartHarbours(c, coastal = false) {
  const city = harbours[+coastal],
    f = city.ferry;
  c.save();
  c.lineCap = 'round';
  c.fillStyle = '#163c51';
  c.fillRect(f.x + BASIN.left - 12, f.y + BASIN.top, BASIN.right - BASIN.left + 12, BASIN.bottom - BASIN.top);
  c.fillStyle = '#ad724e';
  c.fillRect(f.x + PIER.left, f.y - PIER.half + 5, 446, 2 * PIER.half - 10);
  c.translate(city.x, city.y);
  for (const lane of lanes[+coastal]) path(c, 49, '#eac88f', ...lane);
  c.translate(-city.x, -city.y);
  for (const a of city.lines) path(c, 43, '#382b41', [a.x, a.y], [a.x2, a.y2]);
  for (const b of city.plots) {
    c.fillStyle = '#342130';
    c.fillRect(b.x - b.w * 0.5 - 7, b.y - b.h - 12, b.w + 14, b.h + 15);
    c.fillStyle = coastal ? '#6388ae' : '#ce684b';
    c.fillRect(b.x - b.w * 0.5, b.y - b.h - 6, b.w, b.h);
  }
  c.restore();
}
