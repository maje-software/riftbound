// The garden changes from flowering trap to storm glass to sun-crowned hart as the raid party climbs.
import { gilt, metal, patina, ocean, ice, night, wax, flint, sides, tau, vane, spine, lathe, rim, jewel } from './vaultCraft.js';
const bark = 'w8d5033',
  root = 'w512f2c',
  pine = 'w286744',
  leaf = 's8dbc3e',
  lime = '!ddff6e',
  deep = 's2a5543',
  bone = 'be8d5a1',
  glass = 'm61cbe8',
  storm = 'm4963b2',
  rain = '!c3fbff';
const { sin, cos, abs, max } = Math;
function thornmaw(m, { t, wind, strike, phase, step, lift }) {
  const sap = phase === 3 ? '!ff8656' : lime;
  const h = 40 + wind * 6 - strike * 7 + 1.9 * sin(t * 3);
  const open = 11 + wind * 10 - strike * 6 + 2 * sin(t * 5);
  // A crown of fleshy petals fans open as the trap takes a breath.
  for (let k = -5; k <= 5; k++) {
    const a = k * (0.24 + strike * 0.065 - wind * 0.026) + 0.04 * sin(t * 2 + k);
    const r = 53 - abs(k) * 1.4;
    const end = [r * sin(a), -9 + 6 * sin(t * 2 - k), h + r * cos(a)];
    const base = [k * 4, -10, h - 3];
    vane(m, base, end, 10, k % 2 ? pine : leaf, deep, 0.2 * sin(t + k), 5.1, 0.62);
    vane(m, [base[0], -6, base[2]], [end[0], end[1] + 1, end[2]], 1.4, leaf, gilt, 0.05, 6, 0.61);
    if (!(k % 3)) m.ball(end, 2.4, sap);
  }
  for (const s of sides) {
    for (let k = 0; k < 2; k++) {
      const d = k ? s : -s;
      const foot = [s * (39 + 11 * k) + step * d * 8, 9 - k * 27, 7 + 6 * max(0, lift * d)];
      const knee = [s * (41 + 7 * k), 2 - k * 17, h - 14 + 9 * max(0, lift * d)];
      m.rod([s * 20, 0, h], knee, 13, 9, bark);
      m.rod(knee, foot, 9, 6.2, root);
      m.ball(knee, [11, 10, 8], deep);
      vane(m, [knee[0], knee[1] + 8, knee[2] - 8], [knee[0] + s * 7, knee[1] + 10, knee[2] + 13], 8, leaf, pine, 0.3, 4);
      for (let j = -1; j <= 1; j++)
        m.rod([foot[0] + j * 3, foot[1], foot[2] + 1], [foot[0] + j * 5, foot[1] + 9, foot[2] - 7], 3.1, 0.13, bone);
    }
    const elbow = [s * 45, -11, h + 6 + 8 * wind + 3 * sin(t * 2 + s)];
    const claw = [s * (63 - 5 * wind), 7 + 16 * strike, h + 22 + 12 * wind - 24 * strike + 4 * sin(t * 2 + s)];
    m.rod([s * 26, -11, h], elbow, 9, 5, root);
    m.ball(elbow, [9, 9, 10], pine);
    vane(m, [elbow[0], elbow[1], elbow[2]], [elbow[0] + 3 * s, elbow[1], elbow[2] + 18], 6, leaf, pine, 0.6 * s, 4);
    m.rod(elbow, claw, 6, 5, bark);
    m.ball(claw, [8, 7, 10], pine);
    vane(
      m,
      [claw[0], claw[1] + 3, claw[2] - 2],
      [s * (79 + strike * 8), claw[1] + 17, claw[2] + 13 - 16 * strike],
      10,
      leaf,
      pine,
      -s * 0.4,
      6,
    );
    vane(
      m,
      [claw[0], claw[1] + 6, claw[2] - 7],
      [s * (84 + strike * 8), claw[1] + 16, claw[2] - 9],
      8,
      'sbc3e31',
      root,
      s * 0.72,
      5,
    );
    for (let j = 0; j < 3; j++)
      m.rod(
        [claw[0] + s * j * 4, claw[1] + 8 + j * 3, claw[2] + j * 3],
        [claw[0] + s * j * 4, claw[1] + 11 + j * 3, claw[2] + j * 2 - 5],
        1.7,
        0.1,
        wax,
      );
  }
  m.ball([0, -4, h], [34, 23, 28], root);
  m.ball([0, 15, h], [29, 12, 12 + open * 0.78], 's390c20');
  m.ball([0, 25, h - open * 0.5], [20, 4, open * 0.41], 'sa02639');
  for (const s of sides) {
    const z = h + s * open;
    m.ball([0, 17, z], [33, 15, 10], bark);
    for (let i = -3; i <= 3; i++) {
      const x = i * 8.6,
        y = 30 - abs(i) * 1.4;
      const base = z - s * 2;
      const tall = abs(i) % 2 === 0 ? 8 : 11;
      vane(m, [x, y - 3, base + s * 2], [x, y - 6, z + s * 21], 7, s === 1 ? leaf : root, s === 1 ? pine : bark, 0.18, 4);
      m.rod([x, y, base], [x - 1, y + 2, base - s * tall], 3.2, 0.14, bone);
    }
  }
  for (const s of sides) {
    const z = h + open + 13;
    m.ball([s * 15, 15, z], [13, 9, 9], deep);
    m.ball([s * 15, 23, z], [8, 3, 6], night);
    m.ball([s * 15, 26, z], [5, 1.6, 4], sap);
    m.ball([s * 15, 27, z], [1.3, 1, 3.8], night);
    vane(m, [s * 3, 27, z + 1], [s * 34, 11, z + 16], 6, pine, leaf, s * 0.48, 5);
  }
  jewel(m, [0, 23, h + open + 18], 5.4, sap);
}
function glassWing(m, base, s, t, j, wind, strike, c) {
  const h = base[2];
  const beat = sin(t * 5 - j * 0.71);
  const pivot = [s * (32 - j * 3), -9 - 2 * j, h + 10 - j * 11 + beat * 6 + 7 * wind];
  const end = [s * (78 - j * 14 + 4 * strike), -14 + 14 * beat, h + 27 - 25 * j + 11 * beat + 9 * wind - 16 * strike];
  m.rod(base, pivot, 6 - j, 4 - j * 0.5, ocean);
  vane(m, pivot, end, 9, glass, storm, -s * 0.4, 5);
  const breakPt = [pivot[0] + s * 9, 0, pivot[2] - 7];
  m.tri([base[0], base[1] - 2, h - 4], pivot, breakPt, storm);
  vane(m, [pivot[0], pivot[1] + 2, pivot[2]], breakPt, 6, patina, glass, 0, 3);
  for (let k = 0; k < 3; k++) {
    const r = 0.16 + 0.25 * k;
    const x = pivot[0] * (1 - r) + end[0] * r,
      y = pivot[1] * (1 - r) + end[1] * r,
      z = pivot[2] * (1 - r) + end[2] * r;
    const tip = [x + s * (7 + 2 * k), y + 5, z - 23 + 2 * k + beat * 2];
    vane(m, [x, y + 3, z], tip, 6, storm, glass, 0.14 * s, 5);
    vane(m, [x, y + 6, z], tip, 1.2, c, glass, 0, 4);
  }
  jewel(m, [pivot[0], pivot[1] + 5, pivot[2]], 4, c);
}
function veyra(m, { t, wind, strike, phase, step }) {
  const h = 50 + sin(t * 3) * 4 + wind * 4 - strike * 7;
  const c = phase === 3 ? '!e8a2ff' : ice;
  // Chain of weightless vertebrae follows the wings with a phase lag.
  for (let j = 7; j >= 0; j--) {
    const x = sin(t * 3 - j * 0.67) * (1.7 * j + 1.4) + step * 3;
    const z = h - 6.2 * j + sin(t * 4 - j * 0.54) * 3;
    const r = 10 - 0.95 * j;
    m.ball([x, 2, z], [r, r, r * 1.18], j % 2 ? glass : ocean);
    if (j % 2) jewel(m, [x, r + 2, z], r * 0.44, c);
  }
  for (const s of sides) {
    for (let j = 2; j >= 0; j--) glassWing(m, [s * 12, 0, h], s, t, j, wind, strike, c);
    const hand = [s * (34 + 8 * strike), 17, h - 9 + 15 * wind + 4 * sin(t * 3 + s)];
    const elbow = [s * 22, 8, h - 17];
    m.rod([s * 8, 1, h], elbow, 5, 3.5, ocean);
    m.rod(elbow, hand, 4, 2.2, glass);
    jewel(m, hand, 4, c);
    for (let k = -1; k <= 1; k++) {
      vane(m, hand, [hand[0] + 5 * k, 24 + k * 2, hand[2] + 11], 2.3, glass, rain);
    }
  }
  m.ball([0, 3, h + 7], [15, 13, 17], storm);
  const z = h + 15 + wind * 5;
  for (const s of sides) {
    vane(m, [0, 12, z], [s * 27, -7, z + 25], 9, glass, storm, 0.4 * s, 5);
    vane(m, [s * 4, 15, z], [s * 17, 1, z + 28], 4, gilt, storm, 0.2 * s, 4);
    vane(m, [0, 16, z - 7], [s * 21, 14, z + 12], 7, ocean, glass, 0.15, 6);
    m.ball([s * 7, 21, z], [5.6, 3, 4.6], night);
    vane(m, [s * 3, 24, z - 3], [s * 13, 23, z + 4], 2.9, c, rain, 0, 2);
    vane(m, [s * 2, 26, z + 2], [s * 17, 21, z + 12], 3.1, gilt, patina, 0.29 * s, 2);
    vane(m, [s * 4, 12, h], [s * 22, 10, h - 12], 5, glass, patina, -s * 0.33, 4);
  }
  vane(m, [0, 12, z + 17], [0, 25, z - 13], 5, glass, storm, 0, 3);
  jewel(m, [0, 19, h - 4], 6, c);
  const count = phase > 1 ? 5 : 3;
  for (let j = 0; j < count; j++) {
    const a = t * 0.8 + (tau * j) / count;
    const x = (42 + 5 * wind) * cos(a),
      y = 30 * sin(a),
      z = h + 37 * sin(a);
    vane(m, [x, y, z - 6], [x, y, z + 6], 3, gilt, c);
  }
}
function auralon(m, { t, wind, strike, step, lift, phase }) {
  const h = 36 + sin(t * 2.3) * 2 + 5 * wind - 5 * strike;
  const c = phase === 3 ? '!ffae4d' : phase === 2 ? ice : '!b8ff90';
  const lean = 3 * step;
  rim(m, [0, -12, h + 25], 35, 1.8, gilt, 35);
  rim(m, [0, -12, h + 25], 30, 0.7, metal, 28);
  for (let i = 0; i < 24; i++) {
    const a = t * 0.21 + (i * tau) / 24;
    const radius = i % 3 ? 34 : 39;
    vane(
      m,
      [29 * cos(a), -10, h + 25 + 29 * sin(a)],
      [radius * cos(a), -10, h + 25 + radius * sin(a)],
      1.7,
      gilt,
      i % 3 ? metal : c,
    );
  }
  for (const s of sides) {
    const knee = [s * 16, 6 + s * step * 5, 17];
    const foot = [s * 13, 4 + s * step * 10, 4 + max(0, s * lift) * 8];
    m.rod([s * 9, 0, h], knee, 9, 5, bark);
    m.rod(knee, foot, 5.7, 3.7, root);
    m.ball(foot, [5.5, 7, 4], flint);
    m.rod([foot[0], foot[1], foot[2] + 3], [foot[0], foot[1], foot[2] + 5], 5, 4, gilt);
    vane(m, [s * 16, 13, 16], [s * 18, 8, h + 1], 6, pine, leaf, 0, 3);
  }
  lathe(
    m,
    lean,
    0,
    h,
    [
      [-16, 11],
      [-8, 10],
      [-3, 12],
      [7, 18],
      [12, 17],
      [16, 11],
    ],
    0.8,
    [root, metal, bark, pine, bark],
  );
  for (const s of sides) {
    const elbow = [s * 26, -3, h - 3 + 5 * wind];
    const hand = [s * (38 + 6 * strike - 7 * wind), 8, h + 6 + wind * 18 - strike * 11 + 2 * sin(t * 2 + s)];
    m.rod([s * 15, 0, h + 8], elbow, 7, 5, bark);
    m.rod(elbow, hand, 6, 4, pine);
    m.ball(hand, 5, root);
    for (let j = 0; j < 4; j++) {
      vane(m, [lean, 14, h - 11 + j * 5], [s * (19 + 4 * j), 3, h + j * 6 + 4], 7, j % 2 ? leaf : pine, deep, 0.5 * s, 4);
      vane(m, [lean, 17, h - 10 + j * 5], [s * (19 + 4 * j), 5, h + j * 6 + 4], 0.83, gilt, metal, 0.6 * s, 3);
    }
    jewel(m, [hand[0], hand[1] + 3, hand[2]], 3.5, c);
    // Curved ivory hooks lift in the draw and sweep forward on release.
    const tip = [s * (48 + 15 * strike), 19, hand[2] + 23 - 12 * strike];
    vane(m, hand, tip, 5.8, bone, metal, s * 1.63, 5, 0.32);
    vane(m, [hand[0], hand[1] + 2, hand[2]], tip, 0.9, gilt, c, s * 7.6, 5, 0.36);
  }
  const z = h + 27 + wind * 3;
  for (const s of sides) {
    const reach = 0.92 + 0.085 * phase + 0.14 * wind;
    const X = (x, v) => [s * x * reach + lean, 0, z + v];
    const twig = (a, b, w = 1.81) => m.rod(X(...a), X(...b), w, 0.6, bone);
    spine(m, bark, [
      [...X(5, 2), 4.2],
      [...X(23, 7), 3.6],
      [...X(33, 18), 2.8],
      [...X(35, 29), 1.8],
      [...X(40, 36), 0.36],
    ]);
    twig([23, 7], [21, 23]);
    twig([21, 22], [15, 29]);
    twig([21, 22], [23, 32]);
    twig([32, 17], [45, 18]);
    twig([44, 18], [51, 25]);
    twig([34, 25], [29, 35]);
    for (const [x, v] of [
      [40, 36],
      [23, 32],
      [51, 25],
      [29, 35],
    ]) {
      const a = X(x, v);
      vane(m, a, [a[0] + s * (5 + sin(t * 3 + v)), -2, a[2] + 4], 2, c, leaf, 0.3);
      m.ball(a, 1.6, c);
    }
    vane(m, X(6, 0), X(24, 2), 5, pine, leaf, 0.1, 4);
  }
  m.ball([lean, 5, z], [13, 11, 15], bone);
  for (const s of sides) {
    vane(m, [lean, 13, z + 13], [lean + s * 4, 22, z - 14], 7, wax, bone, 0.75 * s, 4);
    m.ball([lean + 7 * s, 19, z - 0.8], [5, 2.5, 4.2], root);
    vane(m, [lean + s * 2, 22, z - 6], [lean + s * 13, 19, z + 3], 4.2, root, night, 0, 3);
    vane(m, [lean + s * 3, 25, z - 5], [lean + s * 11, 23, z + 2], 2.1, c, c, 0, 2);
  }
  m.rod([lean, 16, z - 4], [lean, 23, z - 14], 5.3, 3.8, bone);
  m.ball([lean, 25, z - 13], [4, 3, 2.8], root);
  for (const s of sides) {
    vane(m, [lean, 23, z + 1], [lean + s * 15, 19, z + 11], 3.4, gilt, bone, 0.2 * s, 2);
    vane(m, [lean + s * 4, 14, z + 10], [lean + s * 23, 6, z + 18], 3.3, leaf, pine, 0.3 * s);
    vane(m, [lean + s * 14, 9, h + 4], [lean + s * 39, 0, h + 19 + sin(t * 2) * 3], 7, leaf, deep, -0.35 * s, 4);
  }
  jewel(m, [lean, 20, z + 7], 3.7, c);
  jewel(m, [lean, 13, h - 3], 6, c);
}
function sapwarden(m, { t, wind, strike, step, lift }) {
  const h = 29 + 5 * wind - strike * 6 + sin(t * 3) * 1.8;
  lathe(
    m,
    0,
    0,
    h,
    [
      [-18, 7],
      [-3, 15],
      [10, 16],
      [17, 10],
      [21, 1],
    ],
    0.74,
    [root, bark, pine, root],
    10,
  );
  for (const s of sides) {
    const foot = [s * (9 + step * 3), 9 * s * step, 4 + max(0, s * lift) * 7];
    m.rod([8 * s, 0, h - 9], foot, 5.5, 3.8, root);
    m.ball(foot, [5, 8, 4], bark);
    const rootJoint = [s * 9, 8, h - 10];
    m.rod(rootJoint, foot, 3.6, 2.7, bark);
    for (let j = 0; j < 3; j++)
      m.rod(foot, [foot[0] + (j - 1) * 5, foot[1] + 11 - 1.9 * abs(j - 1), foot[2] - 2], 2.5, 0.35, root);
    const fork = [s * 16, -2, h + 22 + 2 * wind];
    m.rod([s * 8, 3, h + 12], fork, 4.1, 2.2, bark);
    m.rod(fork, [s * 13, -1, h + 32], 2.6, 0.25, bone);
    m.rod(fork, [s * 23, -3, h + 29], 2.3, 0.12, bone);
    vane(m, fork, [s * 32, -2, h + 22 + sin(4 * t) * 3], 3.7, leaf, pine, 0, 2);
    vane(m, [0, 13, h - 7], [s * 18, 10, h + 12], 9, pine, leaf, 0, 4);
    vane(m, [2 * s, 17, h], [12 * s, 13, h + 5], 2, lime, lime);
    const hand = [s * (24 + 6 * strike), 7, h - 11 + wind * 15 - 4 * strike + 4 * s * step];
    m.rod([16 * s, 0, h], hand, 8, 6, bark);
    m.ball(hand, [7.3, 7.8, 7.8], root);
    for (let k = -1; k <= 1; k++)
      m.rod([hand[0] + k * 4, 13, hand[2]], [hand[0] + k * 5, 16 + 4 * strike, hand[2] - 7], 2, 0.3, bone);
    vane(m, hand, [s * 30, -2, h + 13 + 6 * wind], 11, pine, leaf, 0.36 * s, 6);
  }
  m.ball([0, 14, h + 1], [11, 4, 9], root);
  for (const s of sides) {
    m.rod([s * 2, 18, h + 4], [s * 12, 16, h + 9], 1.7, 2.7, bark);
    m.ball([s * 6, 18, h + 2], [2.1, 1.52, 1.72], lime);
    vane(m, [s * 6, 16, h - 4], [s * 9, 16, h - 16 + 1.3 * sin(4 * t)], 3.9, leaf, pine, 0, 2);
  }
  vane(m, [0, 18, h + 1], [0, 19, h - 12], 3.2, bark, gilt, 0, 3);
  jewel(m, [0, 14, h + 12], 3.2, lime);
  for (let i = -1; i <= 1; i++)
    vane(m, [i * 7, 0, h + 10], [i * 19 + sin(t * 3) * 2, 2, h + 29 - abs(i) * 6], 7, leaf, pine, 0, 3);
}
function stormseed(m, { t, wind, strike }) {
  const h = 28 + 5 * sin(t * 4) + 8 * wind - strike * 5;
  for (const s of sides) {
    const z = sin(t * 9) * 10 + wind * 5 - strike * 15;
    vane(m, [0, 1, h], [s * 40, 0, h + z + 11], 10, storm, glass, -0.33 * s, 4);
    vane(m, [0, 1, h], [s * 24, 0, h + z - 18], 6, glass, ocean, s * 0.47, 3);
  }
  m.ball([0, 0, h], [12, 11, 18], storm);
  rim(m, [0, 9, h], 9, 2, patina, 14);
  jewel(m, [0, 12, h], 6 + wind, ice);
}
function amberpod(m, { t, wind, strike, step, lift }) {
  const h = 27 + sin(t * 3) * 2 + 6 * wind - 6 * strike;
  m.ball([0, 0, h], [14, 12, 18], root);
  for (const s of sides) {
    m.rod([s * 5, 0, h - 9], [s * (10 + 5 * step), 6 * s * step, 3 + 6 * max(0, s * lift)], 4.3, 3, gilt);
    vane(m, [s * 2, 13, h], [s * 10, 10, h + 6], 2, lime, lime);
  }
  for (const s of sides) {
    const elbow = [s * (16 + wind * 6), 3, h + 2 + wind * 5];
    const tip = [s * (15 + 3 * strike), 13 + 9 * strike, h - 7 + wind * 12];
    m.rod([s * 9, 0, h + 5], elbow, 4, 3, bark);
    m.rod(elbow, tip, 3.1, 2.3, gilt);
    m.ball(tip, [4.6, 5.6, 4.5], flint);
    vane(m, elbow, [s * 24, -4, h + 13 + wind * 6], 5.5, pine, leaf, 0, 2);
    const foot = [s * (10 + 5 * step), 6 * s * step, 3 + 6 * max(0, s * lift)];
    m.ball(foot, [4.8, 6.7, 3.6], bark);
    m.ball([s * 4.9, 12, h + 1.7], [2.2, 2.2, 2.2], lime);
    vane(m, [s * 11, 6, h - 6], [s * 1, 10, h - 18], 4.8, bark, gilt, 0, 2.3);
  }
  jewel(m, [0, 11, h - 8], 2.67, '!ffb132');
  for (let j = -1; j <= 1; j++) {
    const x = j * (21 - 11 * wind + 10 * strike) + sin(t * 2 + j) * 3;
    vane(m, [j * 7, 3, h], [x, -1, h + 31 - abs(j) * 5], 10, bark, gilt, 0, 7);
    jewel(m, [x * 0.76, 8, h + 18], 3, '!ffe38b');
  }
}
export const groveRigs = { thornmaw, veyra, auralon, sapwarden, stormseed, amberpod };
