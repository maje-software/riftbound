// Race rewards have one animated wrist and their own feather, leaf, membrane, gearing, fin or flame geometry.
const { PI, sin, cos, abs } = Math,
  tau = PI * 2;
export const wingView = { face: 0, elev: 0.24, key: 1.24 };
const gold = 'mcc8934',
  polish = 'pffda7a',
  ink = 'm393444',
  silver = 'ma8bccf',
  bronze = 'm905538',
  ice = '!8de5ff';
const add = ([x, y, z], i = 0, j = 0, k = 0) => [x + i, y + j, z + k];
const lerp = (a, b, u) => a.map((v, i) => v + u * (b[i] - v));
function chain(m, ps, rs, dye, n = 8) {
  for (let j = 1; j < ps.length; j++) m.rod(ps[j - 1], ps[j], rs[j - 1], rs[j], dye, n);
}
function ring(m, p, r, w, mat) {
  for (let i = 0; i < 18; i++) {
    const pos = (k) => add(p, r * cos((tau * k) / 18), 0, r * sin((tau * k) / 18));
    m.rod(pos(i), pos(i + 1), w, w, mat, 7);
  }
}
// Three convex flutes, a central shaft and the split vane tip catch the sky at different angles.
function vane(m, p, q, wide, bend, tones, spine, kind = 0) {
  const [x, y, z] = p,
    theta = Math.atan2(q[2] - z, q[0] - x);
  const at = (u, v, d = 0) =>
    add(lerp(p, q, u), -sin(theta) * v, d + bend * sin(u * PI) * 0.21, cos(theta) * v + bend * sin(u * PI));
  const rows = [];
  for (let i = 0; i <= 12; i++) {
    const u = i / 12;
    const w = wide * Math.max(0.04, Math.pow(Math.max(0, sin(PI * u)), 0.65)) * (1 + (0.55 - u) * 0.46);
    const a = kind === 1 ? 0.72 + 0.24 * cos(9 * PI * u) : kind === 2 ? 0.7 + 0.25 * cos(7 * PI * u) : i === 9 ? 0.53 : 1;
    rows.push([at(u, -w * a, -0.2), at(u, -w * 0.53 * a, 1.2), at(u, 0, 2.45), at(u, w * 0.45, 1.41), at(u, w * 0.78, 0)]);
  }
  m.surface(rows, (i, j) => tones[i >= 10 ? 3 : j === 0 ? 0 : j === 1 ? 1 : 2], false);
  if (spine)
    for (let i = 0; i < 10; i++) {
      m.rod(rows[i][2], rows[i + 1][2], 0.78 - i * 0.048, 0.74 - i * 0.048, spine, 5);
      if (i > 2 && i % 2) m.rod(rows[i][2], rows[i + 2][4], 0.26, 0.09, spine, 4);
    }
}
function seal(m, p, c, trim = gold) {
  m.ball(p, [8, 3.7, 8], ink);
  ring(m, add(p, 0, 3.7), 6.4, 1.5, trim);
  m.ball(add(p, 0, 4.8), [4.8, 2.1, 4.8], c, 8, 5);
  m.ball(add(p, -1.2, 6.66, 1.6), 1.31, '!fffad1');
}
const flash = (t, j) => sin(t - j * 0.21);
function swan(m, t, R) {
  const wrist = [22, 1, 65 + flash(t, 1) * 3];
  chain(m, [R, wrist, [51, -4, 74 + flash(t, 2) * 4]], [5.3, 5.6, 1.54], gold);
  for (let j = 0; j < 8; j++) {
    const tip = [94 - 5.62 * j - 5 * sin(t - j * 0.33), -8 + j * 1.44, 88 - 9.43 * j + 6 * flash(t, j)];
    const tone = j < 3 ? ['c8fa6bb', 'cbfdaee', 'cfff5d8', polish] : ['c506783', 'c7792bc', 'ccccfd9', 'me4b65a'];
    vane(m, add(wrist, -2.12 * j, -10 + 0.75 * j, -2.9 * j), tip, 7.86, -7 + 2.4 * flash(t - 1, j), tone, 'bf3e4bc');
  }
  for (let j = 0; j < 6; j++) {
    vane(
      m,
      add(wrist, -3.12 * j, 3, -2.33 * j),
      [59 - j * 4.7, 5, 76 - j * 8 + flash(t, j) * 3],
      5.65,
      1.3,
      ['c4e6072', 'cbbd8e8', 'cfff4da', polish],
      null,
    );
  }
  for (let j = 0; j < 3; j++) {
    const tip = add(wrist, 9 + j * 7, 7, 16 - j);
    vane(m, add(R, 2, 6, -3 * j), tip, 7, 1.4, [bronze, gold, polish, '!ffefac'], gold);
  }
  seal(m, add(wrist, 0, 9, -6), ice);
}
function sylvan(m, t, R) {
  const stem = [18, 1, 63 + flash(t, 1) * 3];
  const bend = [38, 0, 73 + flash(t, 2) * 4];
  chain(m, [R, stem, bend, add(bend, 22, 1, 2 + 4 * flash(t, 3))], [4.8, 4.55, 2.4, 0.36], 'w765239');
  for (let i = 0; i < 7; i++) {
    const u = i / 6;
    const tip = [80 - 15 * u + 7 * sin(3.5 * u) - 5 * sin(t), i * 0.66 - 3, 95 - 79 * u + 6 * flash(t, i)];
    const root = lerp(bend, R, u);
    const a = i % 2 ? ['c164135', 'c3c8848', 'c73ba3b', 'cd6de66'] : ['c0c4730', 'c256f34', 'c57b754', 'cdbd964'];
    vane(m, root, tip, 8.6, 6.3 * cos(t - i * 0.6), a, 'ccbde78', 1);
    vane(
      m,
      add(root, 0, 5),
      add(lerp(root, tip, 0.68), -1, 7, -6),
      5.7,
      4 * flash(t, i),
      ['c105734', 'c71a04b', 'cb6cd4e', gold],
      null,
    );
    if (i % 2 === 0) m.ball(add(lerp(root, tip, 0.77), -2, 5, 0), 1.7, '!bdec7e');
  }
  for (const q of [stem, bend]) {
    chain(m, [add(q, -13, 4, -7), add(q, 0, 5, 3), add(q, 6, 6, 14), add(q, 2, 6, 20)], [3.1, 2.4, 1.2, 0.06], gold);
    m.rod(add(q, 3, 4, 9), add(q, 14, 6, 17), 1.8, 0.12, gold);
    m.ball(add(q, 5, 7, 14), 1.66, '!fdb849');
  }
  seal(m, add(stem, -1, 9, -4), '!32d497');
}
function fiend(m, t, R) {
  const wrist = [27, 0, 77 + 3.6 * sin(t)];
  const elbow = [13, 3, 56];
  chain(m, [R, elbow, wrist], [6.8, 5.8, 4.25], 'l411e38');
  const ribs = [
    [14, 0, 18],
    [36, 0, 24],
    [56, 0, 34],
    [76, 0, 46],
    [94, 0, 67],
  ];
  let prev;
  for (let n = 0; n < ribs.length; n++) {
    const q = add(ribs[n], -3.5 * cos(t - n * 0.4), 4 * sin(t - n * 0.5), 6 * flash(t, n));
    const knuckle = add(lerp(wrist, q, 0.53), 2 * n, -5, 8);
    const section = [wrist, knuckle, q];
    if (prev) {
      const rows = [];
      for (let i = 0; i <= 10; i++) {
        const u = i / 10,
          f = sin(u * PI);
        rows.push([wrist, add(lerp(prev[1], knuckle, u), 0, -5 * f, -1), add(lerp(prev[2], q, u), -7 * f, -2 * f, f * 13)]);
      }
      m.surface(rows, (i, j) => (i === 0 || i === 9 ? 'c5b1924' : j === 1 ? 'cad3030' : 'c761b32'), false);
      for (let i = 1; i < 10; i += 2) m.rod(rows[i][1], add(rows[i][2], 1, 0, 1.6), 0.76, 0.05, '!e96326');
    }
    chain(m, section, [3.5, 2.8, 0.67], 'm432f44');
    chain(
      m,
      section.map((a) => add(a, 0, 2.45)),
      [0.93, 0.94, 0.24],
      '!ff6324',
    );
    const horn = add(q, -3, 0, -5);
    m.rod(add(q, 0, 0, 3), horn, 2, 0.12, polish);
    prev = section;
  }
  for (let i = 0; i < 4; i++) {
    const s = lerp(R, wrist, i / 3);
    const t = add(s, -2 + 4 * i, 1, 14 + i * 2);
    m.rod(s, t, 5.36, 0.22, ink);
    m.rod(add(s, 0, 4), t, 1.62, 0.17, '!f24827');
  }
  seal(m, add(wrist, 0, 6, -1), '!ff6528', bronze);
}
function brassbound(m, t, R) {
  const p = [26, 0, 57 + sin(t) * 2.4];
  m.rod(R, p, 6.23, 7.4, bronze);
  for (let j = 0; j < 5; j++) {
    const tip = [88 - 4.2 * j + 3 * flash(t, j), j * 0.84 - 4, 85 - 16.2 * j + 3 * flash(t, j)];
    const side = (angle) => [Math.sin(angle) * 5.8, 0, -Math.cos(angle) * 5.8];
    const v = side(Math.atan2(tip[2] - p[2], tip[0] - p[0]));
    const C = (u, k = 0, d = 0) => add(lerp(p, tip, u), k * v[0], d, k * v[2]);
    const rows = [0.14, 0.25, 0.43, 0.64, 0.83, 0.96, 1].map((u, i) => {
      const h = [0.48, 0.7, 1.12, 0.92, 0.84, 0.7, 0.18][i];
      return [C(u, -h), C(u, -0.67 * h, 2), C(u, 0.51 * h, 2.6), C(u, h)];
    });
    m.surface(rows, (i, j) => (i === 0 || i === 3 ? gold : j === 0 ? 'm97b8cd' : j === 1 ? 'm485771' : 'm384154'), false);
    m.rod(C(0.38, 0, 2.62), C(0.88, 0, 2.4), 0.98, 0.6, ice, 6);
    for (let r = 0; r < 3; r++) m.ball(C(0.42 + r * 0.21, 0.68, 2.86), 1.06, polish);
    m.rod(C(0.1), C(0.45), 2.9, 2.77, gold);
  }
  ring(m, p, 14.6, 3.37, 'm45384b');
  ring(m, add(p, 0, 3), 13.2, 1.92, polish);
  for (let i = 0; i < 10; i++) {
    const angle = (i * tau) / 10 + t * 0.2;
    const A = (r) => add(p, r * cos(angle), 4, r * sin(angle));
    m.rod(A(12), A(18), 2.56, 2.72, gold, 5);
    m.ball(add(A(13), 0, 3), 1.17, ink);
  }
  seal(m, add(p, 0, 7), '!48e1ef', silver);
}
function reef(m, t, R) {
  const wrist = [21, 0, 62 + flash(t, 1) * 2],
    pearl = '!e7ffff',
    coral = 'cfc9078';
  for (let j = 0; j < 6; j++) {
    const base = lerp(wrist, R, j / 6);
    const q = [86 - j * 5 + sin(t - j * 0.44) * 5, j * 1.2, 86 - 13.4 * j + 6.1 * flash(t, j)];
    vane(
      m,
      base,
      q,
      9.15,
      5.5 * sin(t - j * 0.8),
      j % 2 ? ['c213779', 'c3364a2', 'c48bac7', '!b5fffe'] : ['c234583', 'c388f9c', 'c73ddce', '!b1fff4'],
      'cb1ffff',
      2,
    );
    for (let k = 0; k < 3; k++)
      m.ball(add(lerp(base, q, 0.66 + 0.08 * k), 0, 4, -2.64 + flash(t, j) * 3), 1.71 - k * 0.32, pearl);
  }
  for (let j = 0; j < 2; j++) {
    const A = add(R, 1, 4 + j * 3, -1),
      B = add(wrist, 12 + j * 8, 5 + j * 3, -33 - 8 * j + sin(t) * 5),
      C = add(B, 35, -4, 9 + 9 * sin(t - 1.5));
    chain(m, [A, add(lerp(A, B, 0.5), 0, 0, -8), B, add(lerp(B, C, 0.5), 0, 0, -4), C], [4, 3.4, 2.66, 1.56, 0.14], 'c68cabc');
  }
  chain(m, [R, add(wrist, 0, 7), add(wrist, 5, 7, 18), add(wrist, -1, 7, 25)], [4.2, 3.8, 1.9, 0.34], coral);
  for (let i = 0; i < 4; i++) {
    const root = add(wrist, 0, 6, i * 4);
    const tip = add(root, 10 + i * 3, 1, 11 + 5 * sin(i * 2.4));
    chain(m, [root, add(root, 9, -2, 4), tip], [2.31, 1.82, 0.09], coral);
    m.ball(tip, 1.5, pearl);
  }
  seal(m, add(wrist, -3, 10, -7), pearl);
}
function fox(m, t, R) {
  for (let i = 0; i < 4; i++) {
    const q = [94 - 6 * i + 3 * cos(t + i), i * 2, 88 - 23 * i + 8 * flash(t, i * 2)];
    const root = add(R, 0, i * 2, 13 - 4 * i);
    const crest = 5.1 * sin(t - i * 1.6);
    vane(
      m,
      root,
      q,
      11.44,
      crest,
      i % 2 ? ['c5a1e48', 'cb73139', 'cec6941', '!ff9138'] : ['c902d29', 'cee5231', 'cff9e32', '!ffc053'],
      '!ffeb9b',
      2,
    );
    const flare = add(lerp(root, q, 0.6), 0, 4, -8 + crest);
    vane(m, root, flare, 5.42, crest, ['c8d231d', 'cb74d19', 'cfa702c', '!ffbc41']);
    const fire = add(q, -4, 2, 5 + 3 * sin(t));
    const seed = add(lerp(root, q, 0.72), 0, 2, 0.55 * crest);
    chain(m, [seed, add(fire, -3, 1, -3), add(fire, 4, 1, 4)], [4.12, 2.61, 0.16], '!ffc757', 8);
    chain(m, [add(seed, 0, 2, -3), add(fire, -7, 3, -7), add(fire, 4, 2, -6)], [3.24, 1.8, 0.2], '!ff8134', 7);
  }
  for (let i = 0; i < 3; i++) {
    const a = add(R, 5 * i, 9, i * 2);
    m.rod(a, add(a, 9, -1, 14), 3.81, 0.09, i === 2 ? polish : gold, 7);
  }
  seal(m, add(R, 13, 11, 6), '!ff8c37');
}
const poses = { human: swan, sylvan, dreadborn: fiend, stonekin: brassbound, tidekin: reef, vulpin: fox };
export function plume(m, race, t) {
  (poses[race] || swan)(m, t, [0, 0, 45]);
}
