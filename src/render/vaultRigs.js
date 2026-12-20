// Vault sentinels, modelled about their own foot anchors. Everything moves with the encounter's cast clock.
import {
  metal,
  gilt,
  flint,
  night,
  patina,
  ocean,
  ice,
  sun,
  wax,
  sides,
  tau,
  vane,
  spine,
  lathe,
  rim,
  jewel,
  cog,
  bell,
} from './vaultCraft.js';
import { groveRigs } from './groveRigs.js';
const { sin, cos, max, abs } = Math;
const ember = '!ff6030',
  pearl = 'pfff1c7',
  ruby = 'm9f323a',
  jade = 'm36a491',
  blue = 'm4c77af',
  coal = 'l2e1d2c';

function wickthief(m, p) {
  const { t, step, lift, wind, strike, air = 0 } = p;
  const h = 38 + sin(t * 4) * 1.6 - 4 * wind - 7 * strike;
  const lean = 3 * step + 5 * strike;
  const body = 'c8d3041',
    cream = 'bfff0bd';
  const head = h + 19;
  lathe(
    m,
    lean,
    0,
    h,
    [
      [-18, 16],
      [-16, 19],
      [-12, 21],
      [-8, 16],
      [4, 14],
      [7, 18],
      [10, 16],
      [11, 0.1],
    ],
    0.82,
    [metal, gilt, body, body, metal, gilt, metal],
  );
  for (let j = 0; j < 10; j++) {
    const a = (tau * j) / 10;
    vane(
      m,
      [lean + 13 * cos(a), 11 * sin(a), h + 4],
      [lean + 20 * cos(a), 18 * sin(a), h - 17 + 2 * cos(2 * a)],
      4,
      body,
      'c611d35',
      0.09,
    );
  }
  jewel(m, [lean, 14, h - 6], 5, sun);
  for (const s of sides) {
    const top = [lean + s * 11, 0, h - 11],
      knee = [s * (16 + 4 * strike), 6 + s * step * 8, 14 + air * 8],
      foot = [s * (16 + 5 * air), s * 10 * step, 4 + 8 * max(0, s * lift) + 8 * air];
    m.rod(top, knee, 5, 5, body);
    m.rod(knee, foot, 5.2, 4, metal);
    m.ball(foot, [6, 9, 5], flint);
    m.rod([foot[0], foot[1] + 3, foot[2]], [foot[0] + s * 6, foot[1] + 12, foot[2] + 2], 4, 0.7, gilt);
    const elbow = [s * 26, 2, h - 6 + 12 * wind];
    const wrist = [
      s * (35 + air * 7 + 5 * strike),
      6 + 12 * strike,
      h - 8 + 18 * wind - 7 * strike + 3 * sin(4 * t + s) + 5 * s * step,
    ];
    m.rod([lean + 12 * s, 0, h + 3], elbow, 7, 5.7, ruby);
    m.rod(elbow, wrist, 5.7, 4.2, metal);
    m.ball(wrist, 5.3, coal);
    const [x, y, z] = wrist;
    if (s === 1) {
      const k = wind * 0.37 - 0.39 * strike;
      m.rod([x - k * 10, y, z - 11], [x + k * 24, y, z + 24], 1.6, 2, gilt);
      const u = x + k * 24;
      lathe(
        m,
        u,
        y,
        z + 24,
        [
          [-9, 2],
          [-6, 7],
          [0, 9],
          [3, 8],
          [4, 3],
        ],
        1,
        [flint, metal, gilt, metal],
      );
      m.rod([u, y, z + 27], [u + 3 * sin(t * 8), y, z + 39 + sin(t * 9)], 5, 0.1, ember);
      m.ball([u, y + 2, z + 30], [3, 3, 5], sun);
    } else {
      const k = sin(5 * t) * 0.22 + strike * 0.6;
      bell(m, [x, y, z - 2], 10, k, body, sun);
    }
  }
  // Flame above a face carved into a lump of dripping beeswax.
  lathe(
    m,
    lean,
    1,
    head,
    [
      [-13, 13],
      [-10, 17],
      [4, 18],
      [14, 16],
      [15, 0.2],
    ],
    0.89,
    [wax, wax, cream, 'bffa837'],
    16,
  );
  for (let i = 0; i < 11; i++) {
    const a = (i * tau) / 11;
    const x = lean + cos(a) * 15.5,
      y = 1 + sin(a) * 14;
    m.ball([x, y, head + 12], [4.6, 3.6, 3.1], cream);
    if (i % 3 === 0) m.ball([x, y, head + 8], [1.8, 2.3, i % 2 ? 6 : 4], cream);
  }
  for (const s of sides) {
    vane(m, [lean + 14 * s, 4, head], [lean + s * 35, -4, head + 12 + sin(t * 5 + s) * 3], 7, ruby, metal, 0.28 * s);
    vane(m, [lean + 16 * s, 6, head], [lean + s * 31, 0, head + 10 + sin(t * 5 + s) * 3], 3, sun);
    m.ball([lean + 7 * s, 15, head], [5.1, 2.3, 5.5], coal);
    m.ball([lean + 6.5 * s, 17.3, head], [2.1, 1.2, 3.4 + wind], ember);
    m.rod([lean + 2 * s, 17.7, head + 3], [lean + s * 14, 15, head + 7], 2, 2.6, metal);
  }
  m.ball([lean, 16, head - 7], [6, 2, 2.4], coal);
  m.rod([lean, 0, head + 14], [lean + 2, 0, head + 22], 1.5, 0.9, coal);
  const sway = sin(7 * t) * 2 - 5 * wind;
  lathe(
    m,
    lean,
    1,
    head + 16,
    [
      [0, 1],
      [3, 6],
      [8, 6],
      [14, 4],
      [21 + sin(t * 11) * 1.7 + 5 * wind, 0.13],
    ],
    1,
    [ember, ember, sun, sun],
    9,
    sway / 14,
  );
  vane(m, [lean, 6, head + 17], [lean + sway * 0.5, 8, head + 32], 3, '!fff49e');
}
function silkwing(m, p) {
  const { t, wind, strike, step, motor = t * 5, dark = 0 } = p;
  const scale = dark ? 'c7335aa' : 'cdb8428',
    vein = dark ? 'mb188d6' : gilt,
    inner = dark ? 'ce07596' : 'cffe6ae',
    light = dark ? '!ff89e2' : ice,
    shadow = dark ? 'c372161' : 'c522c39';
  const beat = motor * (dark ? 1.2 : 1.49);
  const h = 53 + sin(t * 3) * 3 + 4 * wind - 8 * strike;
  const body = (s) => [s * 4, 0, h];
  for (const s of sides) {
    for (const lower of [1, 0]) {
      const flap = 0.53 * sin(beat - lower * 0.73) + 0.52 * wind * (dark ? 1 : -1);
      const outer = lower ? 49 : 68;
      const at = (x, z, front = 0) => [
        s * (x * cos(flap) + step * 1.7),
        sin(flap) * x + front + (lower ? -5 : 0),
        h + z + sin(beat - 0.6) * x * 0.1 + (wind - strike) * x * 0.12,
      ];
      const end = lower ? [16, -17, -38, -41, -36, -16] : [0, 24, 39, 35, 24, -10];
      const widths = lower ? [2, 11, 28, 42, 49, 41] : [2, 24, 54, 70, 74, 56];
      const mid = at(26, lower ? -13 : 14, 3);
      const rimPoints = end.map((v, i) => at(widths[i], v));
      for (let i = 0; i < 6; i++) {
        let a = rimPoints[i],
          b = rimPoints[(i + 1) % 6];
        m.tri(mid, a, b, i === 0 || i === 4 ? shadow : scale);
        m.rod(a, b, 1.36, 1.1, vein);
        const mark = at((widths[i] + widths[(i + 1) % 6]) / 2, (vAt(i) + vAt((i + 1) % 6)) / 2, 1.5);
        m.rod(mid, a, 1, 0.48, shadow);
        if (i > 0 && i < 5) {
          m.ball(mark, [2.2, 2, 2.5], inner, 7, 4);
          m.rod(mid, mark, 1.2, 0.42, inner);
        }
      }
      function vAt(i) {
        return end[i];
      }
      const ring = at(outer * 0.72, lower ? -22 : 21, 4);
      m.ball(ring, lower ? [7, 4, 8] : [11, 6, 11], shadow);
      jewel(m, [ring[0], ring[1] + 4, ring[2]], lower ? 3 : 5.4, light, vein);
      if (lower) {
        vane(m, rimPoints[3], at(39, -50 + sin(t * 4) * 4, 0), 4, vein, scale);
      }
    }
    spine(m, vein, [
      [s * 4, 3, h + 13, 1.3],
      [s * 11, 6, h + 25, 1.4],
      [s * 19, 7, h + 33 + 0.8 * sin(t * 4), 0.7],
    ]);
    m.ball([s * 19, 7, h + 33 + 0.8 * sin(t * 4)], 2, light, 7, 4);
    for (let i = 0; i < 2; i++) {
      const hand = [s * (15 + 6 * i + 5 * strike), 11 + 8 * strike, h - 14 + i * 4 + wind * 12 + sin(t * 3 + i) * 2];
      m.rod(body(s), hand, 1.9, 0.72, vein);
      m.ball(hand, 2, light, 6, 3);
    }
  }
  for (let i = 5; i >= 0; i--) {
    const w = 9 - 0.79 * i;
    m.ball([4 * sin(t * 3 - i * 0.65), 6 - i * 2, h - i * 6], [w, w, 8], i % 2 ? vein : shadow);
  }
  m.ball([0, 7, h + 10], [11, 8, 11], shadow);
  for (const s of sides) {
    vane(m, [0, 16, h + 7], [16 * s, 9, h + 22], 5, vein, gilt);
    m.ball([s * 4.5, 15.4, h + 10], [3, 2, 4], light);
  }
  jewel(m, [0, 15, h - 3], 4, light);
}
export const vaultRigs = {
  ...groveRigs,
  wickthief,
  silkwing,
  brassKestrel,
  brassFox,
  clockOwl,
  brassDiver,
  splitChime,
  tideKeeper,
};
function brassKestrel(m, p) {
  const { t, step, wind, strike, air = 0, channel = 0, dive = 0, motor = t * 5 } = p;
  const wing = sin(motor) * (1 - dive * 0.8 - channel * 0.68);
  const h = 51 + 5 * cos(motor) - 18 * dive + 4 * wind;
  const x = 11 * dive + 4 * step;
  const c = channel > 0.1 ? '!ff3f31' : sun;
  for (let j = -3; j <= 3; j++) {
    const fan = j * (6 + wind * 1.7 - 3 * dive);
    vane(m, [x + 2 * j, -12, h], [x + fan - 9, -42, h - 33 + abs(j) * 5 + dive * 38], 5, j % 2 ? metal : patina, gilt, 0.4, 3);
  }
  for (const s of sides) {
    const spread = 1 - 0.44 * dive + 0.1 * air;
    const base = [x + s * 10, -1, h + 4],
      hinge = [x + s * 34 * spread, -3, h + 18 + wing * 9 + wind * 7 - 9 * strike];
    const tip = [x + s * 76 * spread, -13 + channel * s * 12, h + 29 + wing * 21 - 21 * strike - 35 * dive];
    // Linear travel of forked brass plates at the tips lags each shoulder bearing by one third of a beat.
    for (let j = 0; j < 8; j++) {
      const u = j / 8;
      const root = hinge.map((v, k) => base[k] + (v - base[k]) * (1 - u));
      const end = [x + s * (83 - 6 * j) * spread, -23 + 5 * sin(t * 4 + j * 0.6), tip[2] - j * 7 + sin(motor - 0.7) * 8];
      vane(m, root, end, 7 - j * 0.19, j % 2 ? patina : blue, j % 2 ? ocean : 'm1e3351', -s * 0.5, 3);
      vane(m, [root[0], root[1] + 3, root[2]], [end[0], end[1] + 2, end[2]], j % 3 === 0 ? 1.8 : 0.88, gilt, metal, -s * 0.7, 2);
      if (j % 2 === 0) m.ball([end[0] - s * 6, end[1] + 4, end[2] + 2], 1.8, c);
    }
    m.rod(base, hinge, 8, 6, metal);
    vane(m, hinge, tip, 8, gilt, metal, -s * 0.65, 4);
    cog(m, [hinge[0], hinge[1] + 6, hinge[2]], 10, s * motor * 0.38, 10, gilt);
    const ankle = [x + s * 9, 13 + 11 * dive, h - 20 + 3 * s * step - 5 * strike];
    m.rod([x + s * 9, 0, h], ankle, 5.2, 3, flint);
    for (let j = -1; j <= 1; j++) {
      const [a, b, v] = ankle;
      spine(m, gilt, [
        [a, b, v, 2.2],
        [a + j * 4, b + 6, v - 1, 1.8],
        [a + j * 4, b + 7, v - 6, 0.3],
      ]);
    }
  }
  m.ball([x, 0, h], [17, 18, 19], metal);
  for (let k = 0; k < 3; k++) {
    for (const s of sides) vane(m, [x + s * (17 - k * 3), 7, h + 6 - k * 6], [x, 18, h - 9 - k * 5], 5, gilt, metal, -0.1, 5);
  }
  jewel(m, [x, 17, h - 5], 6, c);
  const y = 11 + strike * 11,
    z = h + 13 + wind * 3;
  m.ball([x, y, z], [15, 14, 13], patina);
  for (const s of sides) {
    vane(m, [x + s * 6, y, z + 5], [x + s * 26, y - 16, z + 21], 7, patina, gilt, 0.35 * s);
    m.ball([x + s * 7, y + 10, z], [6, 4, 6], night);
    jewel(m, [x + s * 7, y + 14, z], 3.25, c, metal);
    vane(m, [x, y + 16, z + 1], [x + s * 19, y + 8, z + 9], 4, pearl, gilt, 0, 2);
  }
  vane(m, [x, y + 8, z + 13], [x, y + 22, z - 6], 6, gilt, metal, 0.25, 3);
  m.rod([x, y + 21, z - 4], [x, y + 20, z - 11], 2.2, 0.07, flint);
}

function brassFox(m, p) {
  const { t, wind, strike, step, lift, turn = 0 } = p;
  const h = 32 + abs(lift) * 3 - 5 * wind + 2 * sin(t * 4),
    x = 11 * strike - 6 * wind;
  const glow = turn === 2 ? ember : sun;
  // Linked blade vanes fan into firing position on the ember volley.
  for (let i = -1; i <= 1; i++) {
    const phase = t * 3 + i * 1.3;
    const origin = [x - 21, 0, h + 4];
    const middle = [x - 44 - i * 2, 6 * i, h + 11 + 10 * i + sin(phase) * 4];
    const tip = [x - 56 + 7 * i, 9 * i, h + 33 + 14 * i + sin(phase - 0.9) * 6 + wind * 5 - 8 * strike];
    vane(m, origin, middle, 7, 'mab4126', metal, -0.58, 4);
    vane(m, middle, tip, 9, 'mab4126', metal, -0.96, 4);
    const edge = tip.map((v, k) => (k === 0 ? v + 4 : k === 1 ? v + 3 : v + 6));
    vane(m, [middle[0], middle[1] + 3, middle[2] + 2], edge, 4, gilt, glow, -1.6, 2);
    jewel(m, [middle[0], middle[1] + 4, middle[2]], 2, glow);
  }
  m.ball([x, 0, h], [28, 11, 12], ruby);
  for (let i = 0; i < 4; i++) {
    const s = i % 2 ? 1 : -1,
      u = i < 2 ? 1 : -1;
    const hip = [x + u * 17, s * 7, h],
      knee = [x + u * 17 + step * s * u * 6 - u * 5, s * 9, 16 + max(0, lift * s * u) * 7];
    const foot = [u * 17 + step * s * u * 12 + x * 0.55, s * 10, 4 + max(0, lift * s * u) * 8 + 5 * strike * max(0, u)];
    m.rod(hip, knee, 6, 3, patina);
    m.rod(knee, foot, 3.8, 2.2, metal);
    m.ball(foot, [6, 3.8, 4], flint);
    m.ball(hip, [11, 5, 11], metal);
    if (s === 1) cog(m, [hip[0], 13, h], 8, t * u, 10, gilt);
  }
  for (let j = 0; j < 3; j++) {
    const a = x - 8 + 6 * j;
    vane(m, [a, 0, h + 14], [a - 6, 11, h - 8], 7, gilt, ruby, 0.3, 5);
  }
  const a = x + 24,
    z = h + 10 + 6 * wind - 5 * strike;
  m.ball([a, 4, z], [14, 12, 13], metal);
  for (const s of sides) {
    const ear = [a + s * 14 - 8, 1, z + 25 + sin(t * 5 + s) * 2];
    vane(m, [a + s * 6, 5, z + 3], ear, 7, metal, gilt, 0, 4);
    vane(m, [a + s * 6, 8, z + 5], [ear[0], 4, ear[2] - 4], 3, coal, ruby, 0, 3);
    vane(m, [a + s * 4, 14, z - 5], [a + s * 21, 6, z + 1], 5, pearl, gilt, -0.52 * s, 2);
    m.ball([a + 3 + s * 6, 13, z + 1], [4.4, 3.1, 4], coal);
    m.ball([a + 3 + s * 6, 15, z + 1], [2.3, 2, 2.4], glow);
    vane(m, [a + 3, 16, z + 2], [a + s * 15, 10, z + 10], 3.2, ruby, gilt, 0, 2);
  }
  m.rod([a + 2, 11, z - 3], [a + 9, 23, z - 6], 8, 3, wax);
  m.ball([a + 9, 24, z - 5], 3, coal);
  jewel(m, [a - 5, 14, z - 14], 4, glow);
}

function clockOwl(m, p) {
  const { t, motor = t * 5, wind, strike, turn = 0, accent = 0, age = 0 } = p;
  const h = 50 + 4 * sin(t * 3) + 5 * wind - 5 * strike;
  const flare = turn === 0 && wind > 0.3 ? ember : ice;
  // The dial over her back turns to the angle of the second volley.
  const at = (a, r, d = 0) => [r * sin(a), -13 + d, h + 6 + r * cos(a)];
  rim(m, [0, -13, h + 6], 36, 1.7, gilt, 28);
  for (let j = 0; j < 24; j++) {
    const a = (j * tau) / 24;
    m.rod(at(a, 35), at(a, j % 3 ? 38 : 42), 0.64, j % 3 ? 0.74 : 1.57, j % 3 ? metal : gilt, 5);
  }
  for (let j = 0; j < 2; j++) {
    const a = t * (j ? 0.52 : 1) + j * 1.3 + (turn === 1 ? Math.min(1, max(0, (age - 1.2) * 3)) * 0.785 : 0);
    vane(m, at(a, 0), at(a, 44), 3, gilt, pearl);
  }
  const beat = sin(motor * 0.74);
  for (let s of sides) {
    const arc = beat * 16 + wind * 15 - strike * (17 + s * 6 * accent);
    const root = [s * 14, 0, h + 2],
      hinge = [s * 34, -2, h + 5 + arc * 0.46],
      tip = [s * 68, -10, h + 16 + arc];
    for (let j = 0; j < 8; j++) {
      const start = [s * (31 - j * 2), -2 + j * 0.34, h + 5 + arc * 0.46 - j * 1.6];
      const end = [s * (73 - j * 5), -13 + j, h + 12 + arc - j * (6 + 0.1 * arc)];
      vane(m, start, end, 7, j % 2 ? patina : blue, flint, -0.34 * s, 3.5);
      vane(m, [start[0], start[1] + 3, start[2]], [end[0], end[1] + 1, end[2]], 1.5, gilt, metal, -s, 2);
      if (j === 1 || j === 5) m.ball([end[0] - s * 8, end[1] + 5, end[2] + 2], 2.1, flare);
    }
    m.rod(root, hinge, 7, 6, metal);
    vane(m, hinge, tip, 6, metal, gilt, -s, 4);
    cog(m, [hinge[0], 5, hinge[2]], 9, s * t * 1.45, 8, gilt);
    for (let j = 0; j < 3; j++) vane(m, [s * 10, 2, h - 9], [s * (6 + 5 * j), -12, h - 43 + 5 * j], 5, patina, gilt, 0, 3);
    m.rod([s * 9, 0, h - 7], [s * 8, 10, h - 21], 6, 2, metal);
    m.ball([s * 8, 10, h - 21], [5, 5, 3], gilt);
  }
  m.ball([0, 0, h], [19, 13, 21], ocean);
  cog(m, [0, 14, h - 5], 13, t, 12, gilt);
  jewel(m, [0, 16, h - 5], 5, flare);
  const z = h + 18 + sin(2 * t);
  m.ball([0, 4, z], [23, 15, 15], flint);
  for (let s of sides) {
    vane(m, [s * 7, 1, z + 1], [s * 30, -6, z + 18], 8, patina, gilt, 0.38 * s, 4);
    m.ball([s * 9, 13, z], [11, 6, 13], wax);
    const x = s * 9 + 3 * sin(t);
    rim(m, [x, 19, z], 8, 1.4, gilt, 12);
    m.ball([x, 18, z], [8, 3, 8], night);
    jewel(m, [x, 21, z], 4.4, flare, metal);
    m.ball([x, 23, z], [2.3, 1, 3], coal);
    vane(m, [0, 23, z + 4], [s * 25, 11, z + 15], 3.4, gilt, metal, 0.21, 3);
  }
  vane(m, [0, 23, z + 3], [0, 28, z - 11], 4, gilt, metal, 0, 3);
}

function brassDiver(m, p) {
  const { t, wind, strike, step, lift, dark = 0 } = p;
  const x = 10 * strike - 6 * wind + 1.8 * step,
    h = 42 + sin(t * 3) + 3 * abs(step) - 5 * wind;
  for (const s of sides) {
    const knee = [s * 13, 4 + 7 * s * step, 16],
      boot = [s * 14, step * s * 11, 5 + 8 * max(0, lift * s)];
    m.rod([x + s * 9, 0, h - 13], knee, 7.6, 6.8, ocean);
    m.rod(knee, boot, 6.3, 5, metal);
    m.ball(boot, [8, 11, 6], patina);
    m.rod([boot[0], boot[1], boot[2] + 3], [boot[0], boot[1], boot[2] + 6], 7, 7, gilt);
    const shoulder = [x + s * 14, 0, h + 2],
      elbow = [x + s * 24, 3, h - 11 + 6 * wind];
    const palm = [x + s * (31 + 5 * strike), 10 + 8 * strike, h - 10 + 18 * wind - 5 * strike - 6 * step * s];
    m.rod(shoulder, elbow, 7, 5, ocean);
    m.rod(elbow, palm, 7.5, 5, metal);
    m.ball(palm, 6, coal);
    m.ball(shoulder, [10, 11, 10], patina);
    jewel(m, [shoulder[0], 10, h + 2], 4, ice);
    const [a, y, z] = palm;
    if (s > 0) {
      const angle = 0.15 - 0.4 * wind + 0.68 * strike;
      const tip = [a + 26 * angle, y + 2, z + 26];
      m.rod([a - 13 * angle, y, z - 14], tip, 1.7, 2.1, gilt);
      if (dark) {
        bell(m, tip, 10, 0.3 * wind - 0.45 * strike, patina);
        m.ball([tip[0], y, z + 25], 6, metal);
      } else {
        for (let j = -1; j <= 1; j++) {
          const end = [tip[0] + j * 6 + angle * 13, y, z + 40 - abs(j) * 4];
          const root = [tip[0] + j * 5, y, z + 26];
          m.rod(tip, root, 2.4, 1.5, metal);
          m.rod(root, end, 2.5, 0.1, pearl);
        }
      }
    } else {
      m.ball([a, y + 3, z], [13, 4, 14], ocean);
      rim(m, [a, y + 5, z], 13, 1.3, metal);
      jewel(m, [a, y + 7, z], 5, ice);
    }
  }
  m.ball([x, 0, h - 4], [17, 13, 21], 'c1b4e57');
  lathe(
    m,
    x,
    1,
    h,
    [
      [-11, 16],
      [-9, 16],
      [-7, 16],
      [4, 14],
      [6, 17],
      [9, 18],
      [11, 14],
    ],
    0.87,
    [flint, gilt, patina, metal, gilt, flint],
  );
  jewel(m, [x, 14, h - 3], 6, gilt);
  const z = h + 19;
  m.ball([x, 0, z], [16, 16, 17], metal);
  rim(m, [x, 14, z], 12, 2.5, gilt);
  m.ball([x, 13, z], [11, 5, 11], night);
  for (const s of sides) {
    m.ball([x + s * 4, 18, z], [1.9, 1.1, 4], ice);
    m.rod([x + s * 14, 0, z], [x + s * 18, 0, z], 6.3, 5, gilt);
  }
  for (let i = 0; i < 4; i++) m.rod([x + 5 * i - 7.5, 19, z - 7], [x + 5 * i - 7.5, 19, z + 7], 0.7, 0.7, metal);
}

function splitChime(m, p) {
  const { t, wind, strike, step, accent = 0, dark = 0, motor = t * 4 } = p;
  const c = dark ? '!fcb0ff' : ice,
    cloak = dark ? 'c773378' : 'c246e75';
  const h = 52 + 4 * sin(t * 3) + 8 * wind - 9 * strike;
  const q = 2 * sin(t * 2) + 4 * accent * strike;
  rim(m, [q, -9, h + 8], 26, 1.2, metal, 22);
  for (let i = 0; i < 14; i++) {
    const a = t * 0.52 + (tau * i) / 14;
    const d = 31 + (i % 2) * 6 + wind * 4;
    vane(
      m,
      [q + 19 * cos(a), -10, h + 8 + 19 * sin(a)],
      [q + d * cos(a), -10, h + 8 + d * sin(a)],
      2.5,
      i % 2 ? patina : c,
      gilt,
    );
  }
  for (let j = 0; j < 11; j++) {
    const a = (j * tau) / 11,
      d = 24 + 6 * cos(j * 3) + 6 * wind;
    const hem = [q + cos(a) * d + 3.6 * sin(t * 3 + j * 3), sin(a) * d, h - 40 + 4 * cos(t * 2 + j) - abs(step) * 3];
    vane(m, [q, 0, h + 8], hem, 8, cloak, flint, 0, 4, 0.68);
    vane(m, [q, 0, h], hem, 1, gilt, metal, 0, 6, 0.6);
  }
  lathe(
    m,
    q,
    0,
    h,
    [
      [-24, 17],
      [-21, 16],
      [-10, 11],
      [4, 14],
      [11, 9],
      [15, 0.1],
    ],
    0.88,
    [gilt, cloak, flint, cloak, metal],
  );
  for (const s of sides) {
    const shoulder = [q + s * 16, 0, h],
      elbow = [q + s * 25, 1, h - 10 + 7 * wind];
    const palm = [q + s * (36 + 8 * strike), 13, h - 8 + 16 * wind + sin(t * 3 + s) * 3 + s * accent * strike * 7];
    m.rod(shoulder, elbow, 6, 4, cloak);
    m.rod(elbow, palm, 6, 2, patina);
    m.ball(palm, 4.3, gilt);
    vane(m, [q + s * 8, 11, h - 9], [q + s * 31, 3, h + 8], 10, metal, gilt, -0.33 * s, 4);
    m.ball(shoulder, 9, ocean);
    if (!dark) bell(m, palm, 11, s * 0.31 - 0.48 * wind + 0.39 * strike + 0.35 * sin(motor), patina, c);
    else {
      const [x, y, z] = palm;
      const k = sin(t * 3) * 0.16 + s * (0.2 - 0.2 * wind + 0.3 * strike);
      m.rod([x - 19 * k, y, z - 19], [x + 19 * k, y, z + 19], 1.6, 2, gilt);
      vane(m, [x + 12 * k, y, z + 12], [x + 30 * k, y, z + 30], 5, cloak, c, 0, 5);
    }
    jewel(m, [q + s * 13, 11, h - 3], 3.2, c);
  }
  lathe(
    m,
    q,
    1,
    h,
    [
      [-2, 13],
      [6, 15],
      [19, 13],
      [28, 9],
      [39, 0.3],
    ],
    1,
    [patina, cloak, cloak, gilt],
    12,
    -0.14,
  );
  m.ball([q, 8, h + 11], [10, 9, 12], night);
  for (const s of sides) {
    vane(m, [q, 19, h + 12], [q + 9 * s, 16, h + 15], 1.3, c, c);
    vane(m, [q + 9 * s, 12, h + 3], [q + 21 * s, 5, h + 28], 4, gilt, patina, -0.4 * s);
  }
  jewel(m, [q, 13, h - 10], 5, c);
}

function tideKeeper(m, p) {
  const { t, wind, strike, step, turn = 0, age = 0, count = 0, rage = 0 } = p;
  const h = 36 + sin(t * 2.7) * 1.9 + 4 * wind - 4 * strike;
  const c = rage ? '!ff724f' : ice;
  const shell = rage ? 'm8f414c' : 'm246075';
  const sway = 2 * sin(t * 2.5) + step * 2;
  // The eight tolls travel from the outer arms to the inner pair. Taper each tentacle down to the luminous sting.
  for (let j = 0; j < 8; j++) {
    const s = j % 2 ? 1 : -1,
      k = j >> 1;
    const pulse = turn === 0 ? max(0, 1 - abs(age - 1 - 0.06 * j) * 6) : 0;
    const phase = t * 2.4 + 1.2 * j;
    const path = (u) => {
      const tail = u * u * u;
      return [
        s * (7 + 3 * k + (21 + k * 8) * u + sin(phase + 3 * u) * 3 - 5 * tail),
        10 - 8 * k + u * (24 - 3 * k) + sin(phase + u) * 4,
        h - 5 - (25 - 2 * k) * sin(u * 2.07) + (4 + 6 * wind + 14 * pulse + 9 * k * 0.5) * tail + sin(phase - u * 5) * 3,
      ];
    };
    const line = Array.from({ length: 13 }, (_, i) => path(i / 12));
    const rows = line.map(([x, y, z], i) => {
      const a = line[max(0, i - 1)],
        b = line[Math.min(12, i + 1)];
      const dx = b[0] - a[0],
        dz = b[2] - a[2],
        r = 7.2 - i * 0.52;
      const L = Math.hypot(dx, dz) || 1;
      return Array.from({ length: 8 }, (_, n) => {
        const theta = (n * tau) / 8;
        return [x + (cos(theta) * r * dz) / L, y + sin(theta) * r, z - (cos(theta) * r * dx) / L];
      });
    });
    m.surface(rows, (i, k) => (k === 1 || k === 2 ? 's658888' : 's285361'));
    for (let i = 3; i < 11; i += 3) {
      const [x, y, z] = line[i];
      m.ball([x, y + 6.8 - i * 0.54, z], 1.6 - i * 0.064, patina, 6, 4);
    }
    m.ball(line[12], 1.6 + pulse, c, 7, 4);
  }
  // Sacristan's cope below the old bronze cuirass.
  lathe(
    m,
    sway,
    0,
    h,
    [
      [-25, 26],
      [-22, 27],
      [-18, 26],
      [-7, 19],
      [7, 24],
      [14, 20],
    ],
    0.72,
    [metal, gilt, 'c6f2f47', 'c441d40', shell],
  );
  m.ball([sway, 0, h + 6], [22, 18, 17], shell);
  for (const s of sides) {
    const force = turn === 1 ? Number((count === 0) === (s === 1)) : s === -1 ? 0.9 : 0.42;
    const shoulder = [sway + s * 21, 0, h + 9],
      elbow = [s * 33, 5, h - 3 + 5 * wind];
    const palm = [s * (43 + 6 * strike), 11, h + 4 + 18 * wind * force - 6 * strike * force + 3 * sin(t * 3 + s)];
    m.rod(shoulder, elbow, 8, 5, ocean);
    m.rod(elbow, palm, 7.5, 4.3, patina);
    m.ball(palm, 5, flint);
    m.ball(shoulder, [13, 14, 12], ocean);
    for (let j = 0; j < 3; j++)
      vane(m, [sway + s * 14, 9, h + 16 - j * 3], [sway + s * (37 - j * 2), 7, h + 14 - 7 * j], 6, shell, gilt, 0.25, 6);
    jewel(m, [sway + s * 23, 14, h + 9], 4, c);
    if (s === 1) bell(m, [palm[0], palm[1] + 2, palm[2] - 1], 14, 0.25 * sin(t * 3) + wind * 0.56 - strike * 0.69, metal, c);
    else {
      const [x, y, z] = palm;
      const tilt = wind * 0.44 - strike * 0.44 + sin(t * 2) * 0.14;
      const A = (dx, dz) => [x + dx + tilt * dz, y, z + dz];
      m.rod(A(0, -24), A(0, 32), 2.1, 2.4, patina);
      m.rod(A(-10, 19), A(10, 19), 1.6, 1.6, gilt);
      rim(m, A(0, 33), 6, 1.7, gilt);
      jewel(m, A(0, 33), 2.9, c);
      for (const side of sides) {
        spine(m, pearl, [
          [...A(0, -22), 3],
          [...A(12 * side, -18), 3.8],
          [...A(16 * side, -9), 0.34],
        ]);
        vane(m, A(10 * side, -20), A(18 * side, -8), 4, pearl, patina);
      }
    }
  }
  const z = h + 29;
  rim(m, [sway, -9, z], 26, 1.4, metal, 24);
  for (let i = 0; i < 11; i++) {
    const a = 0.12 * t + (tau * i) / 11;
    m.rod([sway + 25 * cos(a), -8, z + 25 * sin(a)], [sway + 28 * cos(a), -8, z + 28 * sin(a)], 1, 0.5, gilt);
  }
  cog(m, [sway, 17, h + 4], 13, t * 0.5, 10, gilt);
  jewel(m, [sway, 18, h + 4], 6, c);
  m.ball([sway, 1, z], [17, 14, 18], ocean);
  for (const s of sides) {
    const sway2 = sway + 2 * sin(t * 2 + s);
    // Branching coral horns behind his helm.
    spine(m, 'bde5762', [
      [sway + 11 * s, -4, z + 9, 4],
      [sway2 + 26 * s, -4, z + 11, 2.6],
      [sway2 + 29 * s, -4, z + 22, 0.8],
    ]);
    spine(m, 'bff866f', [
      [sway2 + 27 * s, -5, z + 15, 1.4],
      [sway2 + 36 * s, -5, z + 19, 1.1],
      [sway2 + 37 * s, -5, z + 24, 0],
    ]);
    m.ball([sway2 + 29 * s, -4, z + 22], 1.8, c);
    vane(m, [sway, 16, z + 1], [sway + s * 20, 10, z + 10], 4, gilt, shell, 0, 3);
    m.ball([sway + s * 6, 15, z - 1], [3.2, 2, 1.9], c);
    for (let j = 0; j < 3; j++) {
      const x = sway + (j * 4 + 2) * s;
      spine(m, j % 2 ? 's5aa097' : 's2b797c', [
        [x, 13, z - 5, 2.8],
        [x + s * 2, 17, z - 10, 2],
        [x + sin(t * 4 + j) * 3, 19, z - 17 - j, 0.6],
      ]);
    }
  }
  lathe(
    m,
    sway,
    0,
    z,
    [
      [9, 17],
      [12, 17],
      [15, 18],
      [17, 17],
    ],
    0.85,
    [gilt, metal, gilt],
  );
  for (let j = -2; j <= 2; j++) {
    const a = j * 8;
    vane(
      m,
      [sway + a * 0.84, 14 - abs(a) * 0.4, z + 11],
      [sway + a * 1.29, 14 - abs(a) * 0.43, z + 25 + (j % 2 === 0 ? 4 : 0)],
      5.4,
      gilt,
      metal,
      0,
      3,
      0.3,
    );
  }
  jewel(m, [sway, 17, z + 14], 3.6, c);
}
