// Predators, cattle and mountain herds. Feet stay in world space as the spine folds and the shoulders roll.
import { woodWolf } from './woodWolf.js';
const { sin, cos, max, abs, PI } = Math;
const pair = [-1, 1],
  eye = 'g171524',
  fang = 'be8dabc',
  amber = '!ffb447',
  gilt = 'mcda363';
export const move = ([x, y, z], u = 0, v = 0, w = 0) => [x + u, y + v, z + w];
// Palette substitutions happen on the material before lighting, so the wool, leather and metal retain distinct highlights.
export function dyes(m, colors) {
  const ink = (c) => colors[c] || c;
  return {
    ...m,
    face: (pts, c) => m.face(pts, ink(c)),
    tri: (a, b, c, d) => m.tri(a, b, c, ink(d)),
    surface: (rows, fn, close) => m.surface(rows, typeof fn === 'function' ? (i, j) => ink(fn(i, j)) : ink(fn), close),
    ball: (a, r, c, n, k) => m.ball(a, r, ink(c), n, k),
    rod: (a, b, r, s, c, n) => m.rod(a, b, r, s, ink(c), n),
  };
}
const fur = ['#423b41', '#60585a', '#827673', '#ac8e75', '#d6ac7e', '#ebce9e', '#fff1d4', '#775b4a', '#af8563', '#ffce54'];
const coats = {
  ashStalker: ['221f27', '37323a', '594951', '706060', 'b95c34', 'fb9447', 'f8c58c', '392d33', 'ce623b', '!ff5623'],
  moorStalker: ['252930', '454b5a', '748399', '929ba4', 'abb8c2', 'd5d9dd', 'f5f0e7', '474552', '73849e', '!92e5fc'],
  mossStalker: ['222e23', '3e5231', '7b884a', '879a52', 'bead69', 'dccc87', 'f5e5af', '4c5731', '5f8346', '!c6e974'],
  rareStalker: ['28243b', '433958', '7966a5', '8989ba', 'b5aeda', 'c9c3fa', 'f5eafa', '625577', '776c93', '!d5bfff'],
  companion: ['341c12', '6b3723', '9a5733', 'b96c46', 'da9453', 'efd18a', 'fff6cf', '642b1c', '8e4621', '!5cffef'],
};
for (const k in coats) coats[k] = Object.fromEntries(coats[k].map((v, i) => [fur[i], v.length === 6 ? 'c' + v : v]));
function wolf(m, a) {
  const { kind, t, wind, strike, hit, sleep, walking } = a;
  const { shoulder, skull } = woodWolf(
    { ...dyes(m, coats[kind] || {}), fine: false },
    { time: t, phase: t, wind, snap: strike, hit, down: sleep, run: walking ? 1 : 0 },
  );
  const H = (x, y, z) => move(shoulder, x, y, z);
  const hot = kind === 'ashStalker',
    thorn = kind === 'mossStalker';
  if (kind === 'companion' || kind === 'rareStalker') {
    const base = kind === 'companion' ? 'c9d282c' : 'm6c5084';
    m.rod(H(2, 0, -1), H(6, 0, 2), 12, 12.5, base, 12);
    m.rod(H(5, 0, 1), H(6, 0, 2), 12.8, 12.8, gilt, 12);
    for (const s of pair) {
      m.ball(H(4, 12 * s, 2), 2.5, gilt, 6, 4);
      m.rod(H(3, 9 * s, -6), H(-11, 12 * s + 3 * sin(t), -8 + 4 * cos(2 * t)), 3, 0.2, base, 5);
    }
    m.ball(H(12, 2 * sin(t), -9), 3.8, gilt, 7, 5);
    m.ball(H(14, 2 * sin(t), -9), 2.25, kind === 'companion' ? '!5cffef' : '!d3afff', 6, 4);
  } else if (hot || thorn) {
    for (const s of pair)
      for (let i = 0; i < 4; i++) {
        const p = H(6 - 4 * i, 7 * s, 5 - i);
        const tip = move(p, -7 - i, s * (6 - i), 9 + 2 * sin(t + i * 0.45) + 3 * wind);
        m.rod(p, tip, 3.55, 0.05, hot ? 'g483437' : i % 2 ? 'c59742d' : 'c92a344', 5);
        if (hot) m.rod(move(p, 1, 2 * s), move(tip, 0, 0, -2), 1, 0.05, '!ff7f29', 4);
      }
  } else if (kind === 'moorStalker') {
    for (const s of pair) m.rod(move(skull, -4, 6 * s, 4), move(skull, -10, 9 * s, 15), 2, 0.2, 'cf0e9dd');
  }
}
// The front wrists drag on the return stroke, while folded hocks push the back feet clear of the ground.
function limbs(m, a, p, q, coat, ankle, foot, hoof = false) {
  const { step, lift, strike: k, wind: w, sleep } = a;
  for (const s of pair)
    for (const side of pair) {
      const front = side === 1,
        d = s * side,
        grip = max(0, lift * d),
        anchor = move(front ? q : p, 0, s * (front ? 6 : 5), 0);
      const toe = [
        side * 14 + step * d * 10 + (front ? 6 * k : -4 * k) + sleep * (front ? 10 : 4),
        s * 6.5,
        2.6 + grip * 7 + (front ? k * 5 + w * 3 : 0),
      ];
      const elbow = move(anchor, -side * (front ? 3 : 5) + 5 * d * step, 0, -anchor[2] * 0.4 + grip * 4);
      const wrist = move(toe, -(front ? 2 : 5) - grip * 3, 0, 6 * (1 - sleep * 0.6));
      m.rod(anchor, elbow, front ? 4.8 : 6, 3.4, coat, 7);
      m.ball(elbow, 3.4, coat, 6, 4);
      m.rod(elbow, wrist, 3.3, 2, ankle, 6);
      m.rod(wrist, toe, 2.3, 1.9, ankle, 6);
      m.ball(toe, [hoof ? 3.6 : 4.8, 3.2, 2.8], foot, 7, 4);
      if (!hoof)
        for (let i = -1; i <= 1; i++) m.rod(move(toe, 2, 1.6 * i, 0), move(toe, 5.8, 1.65 * i, -1.2), 1.03, 0.1, fang, 4);
    }
}
function cat(m, a) {
  const { t, wind: w, strike: k, hit, step, sleep, kind } = a;
  const lynx = kind === 'lynxProwler',
    dune = kind === 'duneProwler',
    lion = kind === 'emberlion',
    bear = kind === 'rimebear';
  const [fur, light, deep, iris] = bear
    ? ['cbdc8d1', 'cedf3ea', 'c616777', '!74dcff']
    : lion
      ? ['cc87237', 'cffb65a', 'c77282a', '!fff095']
      : dune
        ? ['cc69a5f', 'cedd29a', 'c6c4b35', amber]
        : lynx
          ? ['ca76839', 'cd69658', 'c483231', '!adee87']
          : ['cd87737', 'cf2b972', 'c4a2d2b', amber];
  const sway = sin(t) * 0.9,
    lift = abs(step) * 1.9;
  const p = [-14, 0.9 * step, 24 + lift - 13 * sleep + 1.1 * sway],
    q = [12 + 6 * k - 3 * hit, -1.6 * step, 25 + lift + 1.5 * sway - 6 * w + 5 * k - 15 * sleep];
  const girth = bear ? 12.4 : 8.5;
  m.rod(p, q, girth - 1, girth, fur, 10);
  m.ball(p, [10, girth, girth + 1], fur, 10, 6);
  m.ball(q, [11, girth + 1, girth + 2], fur, 10, 6);
  m.rod(move(p, 0, 0, -4.5), move(q, 0, 0, -5), girth - 3, girth - 2, light, 9);
  limbs(m, a, p, q, fur, light, fur);
  for (const s of pair)
    for (let j = 0; j < 6; j++) {
      const x = -18 + j * 5,
        z = (p[2] + q[2]) * 0.5;
      if (bear || lion) continue;
      if (lynx || dune)
        for (let i = 0; i < 2; i++)
          m.ball([x + i * 2, s * (j === 2 || j === 3 ? girth - 1 : girth), z + 3 - i * 5 + sin(j * 7)], 1.44, deep, 5, 3);
      else m.rod([x, 3 * s, z + 8.4], [x - 4, s * (girth + 1), z - 2 + 2 * sin(j * 4)], 2.1, 0.2, deep, 6);
    }
  let tail = move(p, -6, 0, 1);
  for (let i = 0; i < (lynx || bear ? 4 : 12); i++) {
    const a = i * 0.24 + 0.35 * cos(t - 0.26 * i) + 0.25 * w;
    const next = move(tail, -3.8 * cos(a * 0.7), 2 * sin(t - 0.3 * i), -2.9 * cos(a) + 0.5 + abs(step));
    m.rod(tail, next, lynx ? 3.6 : 2.35, lynx ? 3.45 : 2.25, i > 9 || (i % 3 === 2 && !bear && !lion) ? deep : fur, 6);
    tail = next;
  }
  m.ball(tail, lion ? 4.8 : lynx ? 3.6 : 2.4, deep);
  const h = move(q, 11 + 5 * k, 1.3 * sway + 2 * hit, 7 + 1.1 * sway - 5 * k - 3 * w - 9 * sleep + 2 * hit),
    H = (...v) => move(h, ...v);
  m.rod(q, h, girth + 2, 8, fur, 9);
  if (lion || lynx || bear)
    for (let j = 0; j < 12; j++) {
      const u = (j * PI) / 6,
        x = cos(u),
        y = sin(u),
        radius = lion ? 19 : 14;
      m.rod(H(-5, x * 8, y * 8), H(-10, x * radius, y * radius - 2 + 1.6 * sin(t + j)), 5, 0.3, j % 3 ? deep : light, 6);
    }
  m.ball(h, [10.5, 10.7, 9], fur, 11, 7);
  const open = 4 * w + 2 * k;
  m.rod(H(3, 0, -5), H(10, 0, -7 - open), 5.1, 3.5, light);
  m.rod(H(6, 0, -4), H(12, 0, -5 - open), 3.3, 2.11, 's7f3135');
  for (const s of pair) {
    const ear = H(-3, s * 7.7, 6);
    if (bear || lion) m.ball(ear, 4.1, deep, 7, 4);
    else {
      const tip = H(-5 - w * 4, s * 10.5, 13 + 1.4 * sin(2 * t + s) - 3 * w);
      m.rod(ear, tip, 4.6, 0.5, deep, 6);
      m.rod(move(ear, 1.4, 0, -1), move(tip, 0.85, 0, -1), 3.8, 0.32, light, 5);
      if (lynx) m.rod(tip, move(tip, -3, 1 * s, 6), 1.8, 0.1, eye, 4);
    }
    const e = H(8.4, s * 5.5, 1.2);
    m.ball(e, [2.1, 3.15, 2.3], eye, 6, 4);
    m.ball(move(e, 1, s * 1, 0), [1.5, 1.7, sleep > 0.4 ? 0.18 : 1.15], iris, 6, 4);
    m.rod(H(9, s * 2, 3), H(4, s * 9, 6), 1.7, 1.55, deep, 5);
    m.ball(H(9, s * 3, -3), [4.8, 4, 3.65], bear ? deep : fang, 7, 5);
    m.rod(H(12, 3.7 * s, -4.2), H(11, 4.6 * s, -11 - open * 0.25), 1.52, 0.1, fang, 6);
    m.rod(H(3, s * 7, -3), H(-2, s * 14, -7), 3.6, 0.2, light, 5);
    if (!bear) for (let i = 0; i < 2; i++) m.rod(H(11, 5 * s, -3 - i), H(10, 15 * s, -1 - i * 4), 0.33, 0.06, fang, 3);
  }
  m.ball(H(13, 0, -1.7), [2.4, 3.1, 1.83], eye, 6, 4);
}
function herd(m, a) {
  const { t, step, wind: w, strike: k, kind } = a;
  const cow = kind === 'cow',
    bull = kind === 'goldhorn',
    stag = kind === 'thornstag' || kind === 'snowblind',
    cold = kind === 'snowblind',
    kiln = kind === 'glassRam';
  const base = cow ? 'ce3d7bd' : bull ? 'c774737' : stag ? (cold ? 'ccddee3' : 'c886240') : kiln ? 'g773d32' : 'ce3dcca';
  const dark = cow ? 'c493830' : bull ? 'c382524' : stag ? (cold ? 'm60859c' : 'c473d2b') : kiln ? 'g362533' : 'c474354';
  const trim = kiln ? '!ff9a45' : cold ? '!7ef8ff' : gilt;
  const p = [-14, 0, 27 + abs(step) + sin(t)],
    q = [11 + k * 6, 0, 27 + abs(step) + sin(t + 0.6) + 6 * w + 4 * k];
  limbs(m, a, p, q, base, dark, eye, true);
  m.rod(p, q, 10, 11, base, 11);
  m.ball(p, [10.5, 10.5, 10], base, 11, 6);
  m.ball(q, [10.5, 11, 12], base, 11, 6);
  const graze = cow && !a.walking ? max(0, sin(t)) * (1 - w) * (1 - k) : 0;
  const h = move(q, 12 + 5 * graze + 2 * w, 0, stag ? 17 - 11 * w : 3 + 8 * w - 7 * k - 21 * graze),
    H = (...v) => move(h, ...v);
  m.rod(q, h, 9, 6.8, base, 9);
  m.rod(move(p, -9, 0, 0), move(p, -12, 7 * sin(t), cow ? -17 : -6), 1.95, 1, base, 5);
  m.ball(move(p, -12, 7 * sin(t), cow ? -17 : -6), 2.6, dark, 6, 4);
  m.ball(h, [8, 8.7, 9.8], dark, 10, 6);
  m.rod(H(3, 0, 1), H(10, 0, -7), 6.4, 4.8, cow ? base : dark);
  m.ball(H(10, 0, -7), [4, 5.25, 3.27], cow ? 'sb97c75' : eye);
  for (const s of pair) {
    m.ball(H(6.25, 5.45 * s, 1), 1.85, eye, 6, 4);
    m.ball(H(7.2, 6 * s, 1), 1.08, cow ? fang : cold ? trim : amber, 5, 3);
    m.ball(H(13, 2 * s, -6.8), 0.73, eye, 5, 3);
    m.rod(H(-2, 4 * s, 4), H(-7, 14 * s, 5 + 2 * cos(t * 2 + s)), 3, 0.5, base);
    if (stag) {
      let v = H(-1, 3 * s, 6);
      for (let j = 0; j < 4; j++) {
        const tip = move(v, -4, (6 - j * 1.2) * s, 7 - j * 0.55);
        m.rod(v, tip, 3 - j * 0.55, 2.7 - j * 0.55, trim, 6);
        m.rod(tip, move(tip, 4, s * 2, 8 - j), 1.8, 0.05, trim, 5);
        v = tip;
      }
    } else if (cow || bull) {
      const v = H(-1, s * (bull ? 19 : 11), 8);
      m.rod(H(0, s * 4, 4), v, bull ? 4 : 2.6, 2, bull ? trim : fang);
      m.rod(v, move(v, 3, s * (bull ? 5 : 2), bull ? 12 : 5), 2.45, 0.06, fang);
    } else {
      let old = H(1, s * 6, 6);
      for (let j = 1; j <= 13; j++) {
        const u = j * 0.46,
          r = 12 - j * 0.56,
          tip = H(r * cos(u), s * (8 + j * 0.5), r * sin(u) + 3);
        m.rod(old, tip, 4.3 - j * 0.22, 4.2 - j * 0.22, j % 3 ? trim : 'b96815a', 7);
        old = tip;
      }
    }
    for (let i = 0; i < 4; i++) {
      const x = -15 + i * 7;
      if (cow) m.ball([x, s * 7, 28 + sin(t + i * 0.18) + 3 * cos(i * 3.9)], [i % 2 ? 4 : 6, 4, 6], dark, 7, 4);
      else if (!stag) m.ball([x, s * 5, 34 + sin(t + i * 0.18)], [7, 7, 7], i % 2 ? base : kiln ? trim : 'cf8f5df', 7, 5);
    }
  }
  if (cow) {
    m.rod(q, move(q, 4, 0, 0), 12.65, 12.66, 'caa2924', 12);
    m.rod(move(q, 5, 1.7 * step, -12), move(q, 5, 2 * step, -17), 2.5, 4, gilt);
  }
}
export const packs = {
  stalker: wolf,
  rareStalker: wolf,
  companion: wolf,
  moorStalker: wolf,
  ashStalker: wolf,
  mossStalker: wolf,
  lynxProwler: cat,
  prairieProwler: cat,
  duneProwler: cat,
  emberlion: cat,
  rimebear: cat,
  cow: herd,
  goldhorn: herd,
  thornstag: herd,
  snowblind: herd,
  glassRam: herd,
  ramSentinel: herd,
};
