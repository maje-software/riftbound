// Fig of Barleycross, with a four-beat walk, swivelling ears and two panniers of oats.
import { linear } from './gradients.js';
import { herald } from './heraldry.js';

const ink = '#23192b',
  charcoal = '#393343',
  brass = '#ffc356',
  mint = '#68e8c3';
const { sin, cos, PI } = Math;
function oval(g, x, y, w, h, colour, angle = 0, edge = 0) {
  g.beginPath();
  g.ellipse(x, y, w, h, angle, 0, PI * 2);
  g.fillStyle = colour;
  g.fill();
  if (edge) {
    g.lineWidth = edge;
    g.strokeStyle = ink;
    g.stroke();
  }
}
function cord(g, colour, width, x, y, a, b, u, v) {
  g.beginPath();
  g.moveTo(x, y);
  g.quadraticCurveTo(a, b, u, v);
  g.lineWidth = width;
  g.strokeStyle = colour;
  g.stroke();
}

// The far pair land higher on the ground plane. Hocks and front knees bend opposite ways.
function step(g, p, v, beat, bob, walk, f, s) {
  const phase = beat + (s < 0 ? PI : 0) - (f > 0 ? 1.6 : 0),
    lift = walk * Math.max(0, cos(phase)),
    stride = 7 * walk * sin(phase),
    cross = s * (8 - f * v * 2.2),
    foot = f * 13 + stride - (s < 0 ? 4 * p : 0),
    x = p * foot - v * cross,
    y = 0.39 * (v * foot + p * cross) - 5.8 * lift,
    hip = 12 * f * p - v * s * 7,
    root = 0.39 * (v * f * 12 + p * s * 7) - 24 + bob,
    knee = (x + hip) * 0.5 + f * p * (2.4 + 3.8 * lift),
    joint = (y + root) * 0.5 - 2 * lift,
    far = f * v + s * p < 0;
  for (const [colour, w] of [
    [ink, 7.3],
    [far ? '#686579' : '#aaa8b8', 4.7],
  ]) {
    g.strokeStyle = colour;
    g.lineWidth = w;
    g.beginPath();
    g.moveTo(hip, root);
    g.lineTo(knee, joint);
    g.lineTo(x, y - 3);
    g.stroke();
  }
  cord(g, far ? '#b1a9ab' : '#f5e8cc', 4.45, (x * 2 + knee) / 3, (y * 2 + joint) / 3 - 2, x, y - 4, x, y - 3);
  oval(g, x + p * 0.6, y - 1, 3.8, 2.4, ink, -lift * 0.24);
  oval(g, x + p * 0.6, y - 1.7, 2.8, 1.15, far ? '#504051' : '#6a5865', -lift * 0.24);
}

function brush(g, t, p, v, beat, walk) {
  g.save();
  g.translate(-20 * p, -30 - 6 * v);
  g.rotate(0.35 * p + sin(t * 2.4) * 0.21 + walk * 0.12 * sin(beat - 0.7) + Math.max(0, cos(t * 1.67)) ** 9 * 0.63);
  herald(g, 'M2 -1Q-3 -2 -3 6Q-3 16 -8 18Q1 18 .9 8L3 1Z', '#807887', ink, 1.45);
  herald(g, 'M-4 12Q-2 16 1 14Q2 23 -11 24L-9 21L-13 21Q-6 18 -4 12Z', charcoal, ink, 1.4);
  herald(g, 'M-4 15Q-3 17 -1 16Q-2 20 -8 21Z', '#6c6172');
  g.restore();
}

function sack(g, x, y, width, tilt) {
  g.save();
  g.translate(x, y);
  g.rotate(tilt);
  g.scale(width, 1);
  // Unthreshed ears under the knotted flap.
  herald(g, 'M-5 -7L-8 -14L-5 -12L-6 -19L-1 -16L1 -21L3 -16L9 -18L6 -13L10 -14L5 -7Z', '#e69a38', ink, 1.35);
  herald(g, 'M-5 -16L-1 -12L-4 -13ZM0 -12L1 -18L3 -16ZM3 -12L7 -16L6 -13Z', '#fff2a3');
  herald(
    g,
    'M-5 -9C-11 -8 -14 3 -11 8Q-9 13 3 12Q14 12 12 4Q10 -6 5 -9L7 -13L0 -11L-6 -13Z',
    linear(-5, -11, 3, 12, '#ffed99', '#ecaf58', '#c4773c', '#955035'),
    ink,
    1.7,
  );
  herald(g, 'M-9 1L-6 -6L-3 -7L-5 -3L0 -6L-2 0L-7 1L-9 4Z M0 -7L3 -7L6 -4L2 -5Z', '#ffe394');
  herald(g, 'M5 -6L9 -1L10 5L6 10L1 10L5 7L-4 9L4 4L8 4Z', '#ae562e');
  cord(g, ink, 3.6, -5, -9, 0, -7, 5, -9);
  cord(g, '#ed6644', 1.7, -5, -9, 0, -7, 5, -9);
  herald(g, 'M-11 0Q0 4 11 -1L12 4Q2 9 -12 5Z', '#66332e', ink, 1.1);
  herald(g, 'M-11 1Q0 5 10 0L11 1.5Q0 6 -11 2.5Z', '#b86b3f');
  herald(g, 'M-1 -3L5 3L-1 10L-7 3Z', brass, ink, 1.2);
  herald(g, 'M-1 -1L2.4 3L-1 7L-4.5 3Z', '#006562', ink, 0.8);
  oval(g, -1, 2.2, 1, 1.5, mint, 0.45);
  g.restore();
}

function pannier(g, side, p, v, nod) {
  sack(g, -4 * p - side * v * 14, -28 - 3 * p + side * 6 * p, 0.64 + (side > 0 ? 0.33 : 0.13) * p, -side * 0.1 + 0.06 * nod);
}

function blanket(g, p, v) {
  g.save();
  g.translate(2 - 4 * p, -31 - v);
  g.scale(0.78 + 0.22 * p, 1);
  herald(g, 'M-15 -8Q-6 -14 10 -9L15 3L10 12L-5 15L-16 9Z', '#943f2e', ink, 1.7);
  herald(g, 'M-15 -9L-7 -12L11 -10L14 5L8 11L-5 13L-16 8Z', linear(0, -10, 0, 12, '#50cbbc', '#087d7b', '#134760'), ink, 1.5);
  herald(g, 'M-15 4L-4 10L9 7L13 3L13 6L9 9L-4 12L-15 6Z', brass);
  herald(g, 'M-13 -11Q-8 -15 0 -13L10 -12L12 -6L6 -3L-10 -3L-15 -6Z', '#8a4b34', ink);
  herald(g, 'M-12 -10L3 -12L9 -10L6 -8L-9 -7Z', '#d3925c');
  herald(g, 'M-6 -12L-1 -12L0 6L-5 5Z', '#76412c', ink, 1.2);
  oval(g, -3, 3, 2, 2, brass, 0, 1);
  g.restore();
}

function ear(g, side, t, p, v, alert, nod) {
  const twitch = Math.max(0, cos(2.5 * t + side * 1.8)) ** 18;
  g.save();
  g.translate(-2 * p + side * 5, -7);
  g.rotate(side * (0.33 + 0.06 * sin(2 * t + side) + twitch * 0.36 - 0.17 * alert) - 0.21 * p + nod);
  g.scale(side, 1);
  herald(
    g,
    'M-2 3Q-7 -8 -3 -19Q-1 -25 2 -26C6 -24 7 -16 6 -11Q5 -3 2 3Z',
    linear(-3, -13, 6, -10, '#dfd6ce', '#a09ba5', '#555166'),
    ink,
    1.7,
  );
  herald(g, 'M-4 -16Q-1 -24 2 -25Q5 -23 5 -16L2 -19L1 -16L0 -18Z', charcoal);
  if (v > -0.68 || (side < 0 && p > 0.45)) {
    herald(g, 'M0 0Q-4 -10 1 -20Q8 -13 0 0Z', '#764556');
    herald(g, 'M0 -3L0 -14L2 -17L3 -11Z', '#ff9e8e');
  }
  g.restore();
}

function eye(g, x, s, blink, alert) {
  g.save();
  g.translate(x, -0.5);
  g.scale(s, 1);
  cord(g, ink, 1.5, -3, -5 - 2 * alert, 0, -7 - alert, 2, -5.4 - alert * 0.3);
  if (blink) cord(g, ink, 1.8, -3, 0, -0.5, 3.5, 3, 0.2);
  else {
    oval(g, 0, 0, 3.75, 4.15 + alert * 0.76, '#fff9d8', 0, 1.35);
    oval(g, 0.55, 0.2, 2.95 - alert * 0.66, 3.84, ink);
    oval(g, 0.75, 1.35, 2 - alert * 0.58, 1.84, '#966044');
    oval(g, 0.65, 0.18, 1.75 - 0.5 * alert, 2.35, '#1c1323');
    oval(g, -0.57, -1.7, 1.19, 1.28, '#fff');
    oval(g, 1.66, 1.4, 0.55, 0.58, '#fff7d2');
  }
  g.restore();
}

function bell(g, x, y, angle) {
  g.save();
  g.translate(x, y);
  g.rotate(angle);
  oval(g, 0, 1, 1.8, 2, brass, 0, 1);
  oval(g, 0, 8, 1.8, 1.7, '#ffa949', 0, 1.1);
  herald(g, 'M-3 4Q0 -1 3 4L4 7L5 8Q0 10 -5 8L-4 7Z', linear(-4, 4, 4, 5, '#a54f27', '#fff496', '#ef8d29'), ink, 1.1);
  cord(g, '#984323', 1, -3, 6, 0, 7, 3, 6);
  g.restore();
}

function head(g, t, p, v, nod, alert, away) {
  g.save();
  g.translate(22 * p, -46 + 7 * v + 1.3 * nod - 2 * alert);
  g.rotate(0.07 * p + 0.06 * nod + 0.043 * sin(t * 2.5));
  for (const side of [1, -1]) ear(g, side, t, p, v, alert, 0.05 * nod);
  oval(g, 0, 0, 13.2, 13.9, linear(-6, -13, 5, 15, '#d6d0c6', '#a5a3af', '#696378', '#524961'), 0.05, 1.9);
  if (!away || p > 0.47) {
    const turn = away ? 1 : p;
    g.save();
    g.translate(turn * 10, 10 + 6 * Math.min(0, v));
    if (away) g.scale(Math.min(1, (p - 0.47) * 3.2), 0.85);
    g.rotate(-0.32 * turn);
    herald(g, 'M-10 -5Q-9 -10 -3 -15L6 -14L10 -2Q3 2 -10 -5Z', '#b9b6b8');
    oval(g, 0, 0, 10.6, 7.8, linear(0, -7, 1, 8, '#fffae8', '#ecdfca', '#b88e83'), 0, 1.6);
    for (const sign of [-1, 1]) {
      oval(g, sign * 5 + turn, -0.7, 1.5, 1.13, '#573441', sign * 0.45);
      oval(g, sign * 5 + turn, -1.1, 0.67, 0.52, '#26182d');
    }
    if (alert) oval(g, 1, 4, 2.3, 1.4, ink);
    else cord(g, '#704454', 1.15, -1 + turn * 3, 3.2, 2 + turn * 3, 5.6, 5 + turn * 3, 2.7);
    for (const col of [ink, '#11a297']) cord(g, col, col === ink ? 5 : 3, -10, -5, 0, -7, 9, -5);
    cord(g, '#96ffcf', 0.85, -8, -5.8, 0, -8, 7, -5.8);
    g.restore();
    const blink = !alert && sin(t * 1.91) > 0.993;
    if (turn < 0.84) eye(g, 5.8 + 5 * turn, -Math.min(1, (0.84 - turn) * 3), blink, alert);
    eye(g, away ? 6 : turn * 6 - 5.4, 1, blink, alert);
  }
  if (away) {
    cord(g, ink, 5, -12, 3, 0, 9, 12 - 9 * p, 3);
    cord(g, '#159e91', 2.65, -12, 3, 0, 9, 12 - 9 * p, 3);
    g.translate(-8 * p, 3);
    herald(g, 'M0 -17L-8 -6L-5 -7L-9 3L-5 1L-8 15L2 9L5 12L5 2L8 3L5 -10Z', charcoal, ink, 1.4);
    herald(g, 'M0 -14L-3 -6L-1 -7L-5 5L2 0L1 4L4 -2L2 -10Z', '#5d556d');
  } else {
    const brim = -11 + 3 * v;
    cord(g, ink, 5, brim, -8, brim - 2, 2, brim + 4, 9);
    cord(g, '#109787', 2.75, brim, -8, brim - 2, 2, brim + 4, 9);
    oval(g, brim + 2, 6, 2.65, 2.65, brass, 0, 1.1);
    oval(g, brim + 2, 6, 1.15, 1.15, '#70402f');
    if (p < 0.54) {
      cord(g, ink, 4, 11, -7, 13, 1, 8, 7);
      cord(g, '#1e9287', 2, 11, -7, 13, 1, 8, 7);
      oval(g, 9, 6, 2, 2, brass, 0, 1);
    }
    g.translate(2 * p, -11 + nod * 0.58);
    herald(g, 'M-10 3L-5 -4L-7 -7L1 -4L6 -6L5 -3L11 -1L7 4L2 6L3 2L-4 6L-3 2Z', charcoal, ink, 1.3);
    herald(g, 'M-4 -4L2 -2L6 -4L4 -1L8 0L4 2L1 1L-2 3L-1 0L-5 0Z', '#665c71');
  }
  g.restore();
}

function neck(g, p, v) {
  cord(g, ink, 20, 12 * p, -30 + v * 6, 16 * p, -35, 19 * p, -41 + 7 * v);
  cord(g, '#868297', 17, 12 * p, -30 + v * 6, 16 * p, -35, 19 * p, -41 + 7 * v);
}

export function drawFig(g, t, { dx = 1, dy = 0, walking = false, load = false, scared = false, seed = 0 }) {
  // Mirror one rig about the ground centre. p and v are the projected forward axis.
  const norm = Math.hypot(dx, dy),
    p = norm ? Math.abs(dx) / norm : 1,
    v = norm ? dy / norm : 0,
    away = v < -0.5;
  t += seed;
  const beat = 11 * t,
    walk = walking ? 1 : 0,
    alert = scared ? 1 : 0;
  const nod = walk ? sin(beat * 2 - 0.7) : sin(2.2 * t) * 0.5;
  const bob = walk ? -0.92 - 0.95 * sin(beat * 2) : 0.65 * sin(t * 2.27);
  g.save();
  g.lineJoin = g.lineCap = 'round';
  g.scale(dx < 0 ? -1 : 1, 1);
  oval(g, 0, 0, 17 + p * 13, 6 + Math.abs(v) * 3.4, '#160d2452');
  oval(g, 0, 1, 12 + p * 12, 3 + Math.abs(v) * 2.5, '#170d243a');
  for (const side of [-1, 1])
    for (const front of [-1, 1]) if (front * v + side * p < 0) step(g, p, v, beat, bob, walk, front, side);
  g.save();
  g.translate(0, bob);
  if (!away) brush(g, t, p, v, beat, walk);
  if (load && p > 0.58) pannier(g, -1, p, v, nod);
  if (away) {
    neck(g, p, v);
    head(g, t, p, v, nod, alert, true);
  }
  g.restore();
  for (const side of [-1, 1])
    for (const front of [-1, 1]) if (front * v + side * p >= 0) step(g, p, v, beat, bob, walk, front, side);
  g.translate(0, bob);
  g.save();
  g.translate(0, -26);
  g.scale(0.67 + 0.33 * p, 1 + 0.26 * Math.abs(v));
  herald(
    g,
    'M-20 7C-28 -5 -21 -17 -9 -15L9 -14Q23 -15 23 -2Q23 11 13 10L9 8Q0 11 -8 9L-12 12Q-17 12 -20 7Z',
    linear(-8, -14, 3, 10, '#e1d9cb', '#a09ca7', '#797388', '#564f68'),
    ink,
    1.9,
  );
  herald(g, 'M-18 4Q-9 8 -1 7L8 6L16 1L16 6L7 8L-8 8L-13 10Z', '#d4c9bd');
  herald(g, 'M-19 -7Q-16 -16 -6 -13L-10 -12L-9 -10Z', '#fff1d88f');
  g.restore();
  if (!away) {
    neck(g, p, v);
    cord(g, ink, 6, 6 * p - 6, -38, 12 * p, -20 + 7 * v, 19 * p + 4, -28 + 7 * v);
    cord(g, '#13a592', 3.6, 6 * p - 6, -38, 12 * p, -20 + 7 * v, 19 * p + 4, -28 + 7 * v);
  }
  blanket(g, p, v);
  if (load) {
    if (p <= 0.58) pannier(g, -1, p, v, nod);
    pannier(g, 1, p, v, nod);
  }
  if (away) brush(g, t, p, v, beat, walk);
  else {
    cord(g, ink, 3, 16 * p, -27 + 5 * v, 16 * p, -25 + 5 * v, 16 * p, -22 + 5 * v);
    bell(g, 16 * p, -23 + 5 * v, 0.24 * sin(beat) * walk + 0.08 * sin(t * 2.3));
    head(g, t, p, v, nod, alert, false);
  }
  g.restore();
}
