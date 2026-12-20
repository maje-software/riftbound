// The storm herald. Local frame runs from planted boots up the back and through the beard and braids.
import { lineage, tails, plant, pauldrons } from './lineage.js';
import { greenwood } from './greenwood.js';
import { lunarRanger } from './lunarRanger.js';
import { add, lerp } from './carve.js';
const { sin, cos, PI } = Math,
  tau = PI * 2;
const sat = (x) => Math.min(1, Math.max(0, x));
const smooth = (x) => sat(x) ** 2 * (3 - 2 * sat(x));
const band = (x, l, r) => smooth((x - l) / (r - l));
const yaw = ([x, y, z], a) => [x * cos(a) - y * sin(a), x * sin(a) + y * cos(a), z];
const pitch = ([x, y, z], a) => [x * cos(a) + z * sin(a), y, z * cos(a) - x * sin(a)];

const ink = '#1b1122',
  ash = '#322335',
  tan = '#ea915d',
  blush = '#b14e35',
  hair = '#822424',
  copper = '#c0401f',
  fire = '#fa6926',
  ginger = '#ff9f3a',
  night = '#152438',
  blue = '#124d73',
  deep = '#0a2d50',
  turq = '#0c91a4',
  gold = '*ffb343',
  bronze = '*99532a',
  light = '*ffe69d',
  steel = '*6283a0',
  silver = '*a4c9e6',
  bright = '*e6faff',
  frost = '!5efffe',
  ice = '!c3ffff',
  leather = '#5f3227',
  boot = '#382538',
  belt = '#a35a34',
  cream = '#fae3b9',
  fur = '#b58972';
const sides = [-1, 1];
// Strips follow the pitch and twist of the spine. Profiles give local height, depth, width, and forward offset.
function lathe(m, at, sections, n = 12) {
  const count = m.fine ? Math.max(32, n * 3) : Math.max(16, n + 4),
    steps = m.fine ? 3 : 1;
  const rs = [],
    dyes = [];
  function emit(z, d, w, f) {
    rs.push(Array.from({ length: count }, (_, i) => at(f + d * cos((tau * i) / count), w * sin((tau * i) / count), z)));
  }
  emit(...sections[0]);
  for (let i = 1; i < sections.length; i++) {
    const a = sections[Math.max(0, i - 2)],
      b = sections[i - 1],
      c = sections[i],
      d = sections[Math.min(sections.length - 1, i + 1)];
    // Monotone tangents keep the bevels from overshooting the thin gold rims.
    const tangent = (x, y) => (x * y > 0 ? (2 * x * y) / (x + y) : 0);
    for (let j = 1; j <= steps; j++) {
      const u = j / steps,
        v = 1 - u;
      const f = (k) =>
        b[k] +
        (c[k] - b[k]) * u * u * (3 - 2 * u) +
        u * v * (v * tangent(b[k] - a[k], c[k] - b[k]) - u * tangent(c[k] - b[k], d[k] - c[k]));
      emit(f(0), f(1), f(2), f(3));
      dyes.push(c[4]);
    }
  }
  m.surface(rs, (i, j) => (Array.isArray(dyes[i]) ? dyes[i][j % dyes[i].length] : dyes[i]));
}
function stone(m, p, h, c, wd = 0.62) {
  for (const s of sides) for (const t of sides) m.tri(p(0, 0, t * h), p(0, s * h * wd, 0), p(0.46 * h, 0, 0), c);
}
// Sweep a rounded cross section along a curve in the local sagittal plane. Keep the
// same radial seam through the whole stroke, even where the crest turns back on itself.
function sweep(m, at, path, sides, dye) {
  const rows = path.map(([x, y, z, width, depth], i) => {
    const a = path[Math.max(0, i - 1)],
      b = path[Math.min(path.length - 1, i + 1)];
    const dx = b[0] - a[0],
      dz = b[2] - a[2],
      inv = depth / (Math.hypot(dx, dz) || 1);
    return Array.from({ length: sides }, (_, j) => {
      const angle = (tau * j) / sides,
        off = inv * cos(angle);
      return at(x + dz * off, y + width * sin(angle), z - dx * off);
    });
  });
  m.surface(rows, dye);
}
// A tapered soft lock following a quadratic path, with a lifted ridge on top.
function lock(m, P, a, b, c, r, col, n = 6) {
  const tangent = add(c, a, -1),
    L = Math.hypot(...tangent) || 1;
  const w = Math.hypot(tangent[0], tangent[1]);
  const N = w > 0.01 ? [-tangent[1] / w, tangent[0] / w, 0] : [0, 1, 0];
  const B = [(-tangent[2] * N[1]) / L, (tangent[2] * N[0]) / L, w / L];
  const k = m.fine ? n : 3,
    q = m.fine ? 8 : 5;
  const rows = Array.from({ length: k + 1 }, (_, i) => {
    const t = i / k;
    const mid = lerp(lerp(a, b, t), lerp(b, c, t), t);
    const rad = r * (0.73 + 0.38 * sin(t * PI) - 0.68 * t * t);
    return Array.from({ length: q }, (_, j) =>
      P(...add(add(mid, N, rad * cos((j * tau) / q)), B, rad * 0.82 * sin((j * tau) / q))),
    );
  });
  m.surface(rows, col);
}
function head(m, H, t, run, shift, state) {
  const fem = state.hero?.bodyId === 'female';
  const { ball, rod, face } = m;
  const blink = state.down > 0.65 || cos(t * 2.08 + 0.8) > 0.9978;
  // Cut-away temples and high cheekbones. A dark beard cups the jaw.
  lathe(
    m,
    H,
    [
      [-8, 3.1, 4.4, 2],
      [-5, fem ? 6.43 : 7.2, fem ? 6.6 : 8.8, fem ? 1.73 : 0.65, blush],
      [-1, 9, 10, 0, tan],
      [5, 9.1, 9.8, -0.5, tan],
      [9, 6, 7, -1, tan],
      [10, 0.2, 0.2, 0, tan],
    ],
    9,
  );
  if (!fem)
    lathe(
      m,
      H,
      [
        [-14, 2.5, 3.4, 5],
        [-10, 5.3, 8, 3.6, hair],
        [-5, 8.2, 10.1, 2, copper],
        [-3, 7, 10, 1.8, hair],
      ],
      8,
    );
  const sway = sin(t * 3) * 1.4 + 2.5 * run + shift * 3;
  for (const s of sides) {
    const P = (x, y, z) => H(x, y * s, z);
    ball(P(-0.8, 9.7, -0.9), [2.3, 1.84, 3.1], tan, 7, 5);
    ball(P(0.4, 10.99, -1.3), [1.4, 0.9, 1.93], blush, 6, 4);
    rod(P(0, 11, -2.8), P(0, 11.5, -5.4), 0.77, 1.35, gold, 6);
    // Graphic angular brows, a recessed iris, and clear war paint under the eye.
    const arc = blink ? 0.24 : state.hero ? 0.903 : 1;
    ball(P(8.47, 4.33, 1.16), [0.95, 2.74, 1.65 * arc], ink, 10, 6);
    if (!blink) {
      ball(P(8.91, 4.11, 1.07), [0.78, 2.16, 1.21 * arc], '#fff4d1', 10, 6);
      ball(P(9.24, 3.62, 1.13), [0.72, 1.19, 1.26 * arc], '#063e50', 8, 5);
      ball(P(9.89, 3.57, 1.07), [0.37, 0.65, 0.81], state.hero ? ink : frost, 8, 5);
      ball(P(10.18, 3.27, 1.57), 0.29, '!ffffff', 6, 4);
    }
    lock(m, P, [9.72, 0.68, 2.1], [10, 4.4, 3.39], [6, 9.48, 4.77], fem ? 0.97 : 1.37, hair);
    lock(m, P, [9.8, 1, 3.19], [9.3, 4.3, 4.3], [5.7, 9.1, 5.48], 0.82, fire);
    if (!state.hero)
      face([P(9.42, 3.14, -0.76), P(7.9, 6.4, -0.19), P(5.8, 8.81, 0.32), P(6, 8.8, -1.38), P(8.64, 5, -2.02)], blue);
    if (!state.hero) face([P(8.8, 5, -1.74), P(6.83, 7.65, -1.39), P(6, 8.61, -4.3)], turq);
    if (fem) {
      lock(m, P, [3, 8.17, 4.33], [7.04, 9.7, -0.7], [6.84, 9.21, -8.34], 1.74, copper);
      lock(m, P, [6.84, 9.21, -6.19], [8.46, 8.72, -11.07], [9.54 - sway, 9.27, -15.28], 1.47, fire);
      ball(P(6.94, 9.21, -6.42), 1.34, gold, 6, 4);
    } else {
      lock(m, P, [2, 8.45, 3.52], [3, 11.5, -5], [5, 8.35, -10.66], 2.75, copper);
      lock(m, P, [4.7, 8.35, -2.97], [8.6, 10.14, -6.39], [5, 8.9, -12.3], 2.46, fire);
    }
    if (!fem) {
      for (let j = 0; j < 3; j++) {
        lock(
          m,
          P,
          [10 - j, 2.5 + j * 2, -5.7],
          [12 - j * 1.63, 3 + j * 2, -9.3],
          [7 - j * 0.62 - sway, 2.5 + j * 2, -17 + j * 1.98],
          2.58 - j * 0.11,
          [copper, fire, copper][j],
        );
      }
      // Broad curled moustache over a bound forked beard.
      lock(m, P, [11, 0, -3.42], [14, 5.8, -4.5], [9.5, 10.6, -9.46], 2.4, fire);
      lock(m, P, [12, 1, -3.12], [13.6, 5.4, -3.52], [10.2, 9.2, -6.58], 0.74, ginger);
    }
    for (let j = 0; j < 3; j++) {
      const y = 4.6 + 2.25 * j;
      lock(
        m,
        P,
        [5 - j, y, 6.6 - j * 0.52],
        [-3, 9.5 + j, 13.3 - j * 2.4],
        [-14 - run * 3, 6 + j, -j * 1.68 + 8 + sin(t * 3 + j)],
        3.7 - j * 0.41,
        [copper, fire, hair][j],
      );
    }
    // Shaved sides with two tight braids.
    for (let k = 0; k < 2; k++) {
      const z = 3.1 + 1.42 * k;
      rod(P(2, 9.52, z), P(-5, 9.21, z + 1.3), 0.61, 0.49, bronze, 5);
    }
    const base = P(-8, s > 0 ? 6 : 7, 3),
      end = P(-17 - sway, 9, -10 + run * 7 + sin(t * 3.1 + s) * 2);
    for (let j = 0; j < 6; j++) {
      const pos = lerp(base, end, (j + 0.22) / 6);
      ball(
        add(pos, [(0.5 * j) % 1, s * 0.64 * (j % 2 ? 1 : -1), 0]),
        [2.26, 1.93, 2],
        j === 4 ? gold : j % 2 ? hair : fire,
        7,
        4,
      );
    }
    rod(end, add(end, [-3.6, 0, -4.5]), 2.3, 0.03, copper);
  }
  // Hair fans back in broad windswept sections above the two smaller braids.
  for (let j = -2; j <= 2; j++) {
    const i = Math.abs(j);
    lock(
      m,
      H,
      [7.1 - 0.5 * i, j * 2.4, 7.2 - i * 0.11],
      [3.6, j * 3.1, 21.5 - 2 * i],
      [-14 - run * 5 - i, j * 2.4, 11 - i + sin(t * 3 + j) * 0.94],
      4.25 - i * 0.48,
      [copper, fire, '#dc441a', fire, copper][j + 2],
      8,
    );
  }
  for (let j = -1; j < 2; j++)
    lock(m, H, [-1, j * 4, 12], [-11, j * 5, 17], [-19 - sway, j * 3.5, 2 + j * 2], 4.27, j === 0 ? fire : hair);
  lock(m, H, [5.91, 3.53, 9.82], [14, 6.8, 10.88], [7.36, 7.6, 4.82], 2.62, copper);
  lock(m, H, [6.42, 2.27, 10.45], [13.54, 5.65, 12.51], [9.62, 6.15, 7.04], 1.55, fire);
  if (fem) {
    const tail = sin(t * 3.9) * 1.68 + 3.51 * run;
    rod(H(-9, 0, 11.6), H(-13, 0, 13.62), 4.87, 4.69, gold, 9);
    for (let j = -1; j <= 1; j++) {
      lock(
        m,
        H,
        [-12, j * 2, 13],
        [-20, j * 3.14, 20 + tail],
        [-25 - run * 5, j * 3.11 + tail, 7 + tail],
        3.18,
        j === 0 ? fire : copper,
      );
      lock(
        m,
        H,
        [-24 - run * 5, j * 3.12 + tail, 11 + tail],
        [-26 - run * 5, j * 3.44 + tail, 2 + tail],
        [-21 - run * 11, j * 3.54 + tail, -7 + tail],
        2.42,
        j === 0 ? fire : hair,
      );
    }
  }
  // Runic forehead paint, blunt nose and the beard clasp.
  face([H(9, 0, 6.76), H(9.62, 1.43, 4.8), H(9.83, 0, 2.94), H(9.62, -1.43, 4.8)], blue);
  if (fem) {
    ball(H(9.66, 0, -1.29), [1.22, 1.67, 1.32], tan, 8, 5);
    rod(H(8.29, -2, -3.76), H(8.83, 0, -3.97), 0.18, 0.49, 's922c35', 6);
    rod(H(8.29, 2, -3.76), H(8.83, 0, -3.97), 0.18, 0.49, 's922c35', 6);
    return;
  }
  ball(H(9.8, 0, -0.42), [1.64, 1.98, 2.91], tan, 9, 6);
  ball(H(10.63, 0, -1.86), [2.3, 2.55, 1.6], '#e17a4c', 10, 6);
  rod(H(10.96, -2.73, -6.77), H(10.96, 2.73, -6.77), 0.9, 0.92, ink, 6);
  lock(m, H, [10, 0, -7.6], [12.56, 0, -13.27], [7 - sway, 0, -20], 3.65, copper, 7);
  rod(H(9.5 - 0.38 * sway, 0, -13.2), H(8.68 - 0.54 * sway, 0, -15.23), 3.42, 3.12, gold, 9);
}
// The shield has bronze bands, four silver knot motifs and a central luminous stone.
function shield(m, base, a, brace, field) {
  const P = (x, y, z) => add(base, yaw([x + 2, y, z], a)),
    { rod, ball, face } = m;
  const disc = (x1, x2, r1, r2, c) => rod(P(x1, 0, 0), P(x2, 0, 0), r1, r2, c, m.fine ? 40 : 18);
  disc(-3, -0.5, 15.6, 17.1, leather);
  disc(-0.5, 1.4, 17.1, 16.8, bronze);
  disc(1.4, 2.6, 16.8, 15.7, gold);
  disc(2.6, 3.4, 15.2, 14.2, steel);
  disc(3.4, 4, 14.2, 6, deep);
  disc(4, 5, 6.8, 5.9, gold);
  disc(5, 6, 5.9, 5, blue);
  const rp = (x, u, r) => P(x, r * sin(u), r * cos(u));
  if (field) {
    // Iron-bound yew with alternating boards, a hammered stop ring and an inset boss.
    const count = m.fine ? 32 : 16;
    const rows = [
      [3.88, 6],
      [4.21, 7.09],
      [4.05, 7.74],
      [3.72, 13.29],
      [4.07, 13.42],
      [4.23, 13.92],
      [3.56, 14.34],
    ].map(([x, r]) => Array.from({ length: count }, (_, k) => rp(x, (k * tau) / count, r)));
    m.surface(rows, (i, j) =>
      i === 2 ? ['w583526', 'w6f412a', 'w754b32', 'w674233'][j % 4] : i === 4 ? light : i === 3 ? bronze : steel,
    );
    for (let j = 0; j < 8; j++) {
      const u = PI * (j + 0.5) * 0.25;
      for (const s of sides) {
        face(
          [rp(4.14, u + 0.146 * s, 12.77), rp(4.23, u, 11.13), rp(4.12, u - 0.11 * s, 9.28), rp(4.05, u + 0.05 * s, 10.98)],
          s < 0 ? gold : bronze,
        );
      }
      ball(rp(4.3, u, 13.66), 0.57, steel, 6, 4);
    }
  }
  for (let j = 0; j < 4; j++) {
    const u = PI * 0.5 * j;
    for (const s of sides) {
      face([rp(4.27, u, 14.91), rp(4.41, u + s * 0.46, 8.78), rp(4.5, u + s * 0.22, 8.74)], silver);
      face([rp(4.24, u, 6), rp(4.26, u + s * 0.47, 8.78), rp(4.62, u + s * 0.22, 8.76)], gold);
    }
    ball(rp(4.25, u + PI * 0.25, 11.27), 1.42, gold, 7, 4);
    if (m.fine) for (let k = 0; k < 4; k++) ball(rp(2.61, u + ((k + 0.5) * PI) / 8, 16.14), 0.64, light, 6, 4);
  }
  ball(P(6, 0, 0), [2.11, 4.5, 4.5], brace > 0.1 ? ice : turq, 10, 6);
  stone(m, (x, y, z) => P(x + 8, y, z), 3.61, field && brace < 0.09 ? 'g52a0a8' : frost);
}
function posture(state, war) {
  const { time: t, run, phase, attack: age, guard, hit } = state;

  const stride = sin(phase) * run,
    breath = sin(t * 3.55),
    arc = age >= 0 ? band(age, 0.058, 0.26) : 0;
  const salute = state.cast === 'rally' ? band(age, 0, 0.19) * (1 - band(age, 0.32, 0.61)) : 0;
  const charge = state.cast === 'rush' ? band(age, 0, 0.063) * (1 - band(age, 0.29, 0.53)) : 0;
  const smash = state.heavy ? band(age, 0, 0.079) * (1 - band(age, 0.27, 0.56)) : 0;
  const drop = state.down || 0;
  const swing = war && !['rally', 'brace', 'rush'].includes(state.cast) ? band(age, 0, 0.073) * (1 - band(age, 0.27, 0.58)) : 0;
  const shift = war ? swing * sin((arc - 0.18) * PI) : 0;
  const brace = war ? Math.max(guard, charge * 0.85) : 0;
  const root = [
    shift * 6 + brace * 2 - hit * 3 + 4 * charge + 3 * drop,
    1.15 * stride,
    26 +
      1.8 * salute -
      drop * 17.7 -
      3.1 * smash * arc +
      run * (1 - 1.95 * cos(phase * 2)) -
      2.5 * brace -
      1.5 * swing +
      breath * 0.46,
  ];
  return { stride, breath, arc, swing, shift, brace, root, salute, charge, drop, smash };
}
export function blade(state, body = posture(state, true)) {
  const { time: t, run, heavy } = state;
  const { stride, breath, arc, swing, brace, root, salute, smash, drop } = body;
  const v = lerp(
    [12 - stride * 5, 22, 30 + breath + run * 5],
    [-4 + arc * 22 + sin(arc * PI) * 11, 21 - arc * 32, 54 - arc * 26 + (heavy ? 7 : 0)],
    swing,
  );
  const reverse = state.side < 0 && !heavy ? swing : 0;
  const cut = lerp(v, [-1 + arc * 29, 6 + 9 * arc, 60 - arc * 37], smash);
  const cross = lerp(cut, [19 + sin(PI * arc) * 9, -9 + arc * 37, 31 + arc * 8], reverse);
  const hand = add(lerp(lerp(lerp(cross, [16, 10, 37], brace), [8, 14, 61], salute), [17, 14, 21], drop), [
    root[0],
    0,
    root[2] - 26,
  ]);
  let angle =
    0.79 -
    0.22 * (1 - swing) * (1 - brace) +
    run * 0.35 +
    stride * 0.18 +
    sin(3 * t) * 0.064 +
    (-1.53 + arc * 3.27) * swing -
    0.56 * brace;
  angle += salute * (-0.19 - angle) + drop * (1.54 - angle);
  angle += smash * (-0.37 + 2.28 * arc - angle) + reverse * (1.57 - angle);
  hand[2] += 19 * (state.fall || 0);
  hand[1] += 9 * (state.fall || 0);
  // Check the stroke at floor contact, including the long lower edge of an axe.
  if (state.hero) {
    const kind = state.hero.look?.mainhand?.weapon;
    const depth = kind === 'axe' ? 20 : kind === 'hammer' ? 14 : 2;
    angle = Math.min(angle, PI * 0.5 + Math.asin(sat((hand[2] - depth - 1.6) / 45)));
  }
  let az = 0.16 + 0.32 * (1 - swing) * (1 - brace) + (0.66 - arc * 1.95) * swing;
  az += reverse * (-1.28 + 2.7 * arc - az) + smash * (0.19 - az);
  return { hand, angle, az, roll: -0.93 * (1 - swing) * (1 - brace), tip: add(hand, yaw(pitch([0, 0, 41], angle), az)) };
}
// The edge and the spine are independent curves. The bevel narrows into two hooked points.
function tidebreaker(m, b, charge, item) {
  const { hand, angle, az } = b;
  const P = (x, y, z) => add(hand, yaw(pitch(yaw([x, y, z], b.roll), angle), az)),
    { rod, ball, face } = m;
  const staff = (a, z, r, R, d) => rod(P(0, 0, a), P(0, 0, z), r, R, d, 9);
  if (item && (!item.weapon || item.weapon === 'sword')) {
    const edge = item.rarity === 'Legendary' || charge ? ice : silver;
    staff(-8, 6, 1.32, 1.39, leather);
    staff(-9, -7, 1.22, 2, gold);
    for (let i = -6; i < 6; i += 3) staff(i, i + 0.64, 1.46, 1.46, bronze);
    // Diamond-section broadsword with a dark fuller and curved brass quillons.
    const rings = [
      [5, 3.6, 1.36],
      [9, 4.4, 1.42],
      [12, 3.31, 1.25],
      [36, 2.46, 0.87],
      [44, 0.07, 0.04],
    ];
    m.surface(
      rings.map(([z, w, d]) => [
        P(w, 0, z),
        P(0.64 * w, d * 0.67, z),
        P(0, d, z),
        P(-0.64 * w, d * 0.67, z),
        P(-w, 0, z),
        P(-0.64 * w, -d * 0.67, z),
        P(0, -d, z),
        P(0.64 * w, -d * 0.67, z),
      ]),
      (_, j) => [edge, steel, deep, edge, edge, deep, steel, edge][j],
    );
    for (const s of sides) {
      rod(P(0, 0, 5), P(8 * s, 0, 6), 2.15, 1.26, gold, 8);
      rod(P(8 * s, 0, 6), P(10 * s, 0, 10), 1.31, 0.1, bronze, 8);
      ball(P(0, 1.92 * s, 6), 1.67, charge ? ice : turq);
    }
    return P(0, 0, 37);
  }
  if (item?.weapon === 'hammer') {
    staff(-12, 37, 1.4, 1.76, leather);
    for (let i = -10; i < 24; i += 5) staff(i, i + 0.91, 1.93, 1.96, gold);
    for (const side of sides) {
      const rim = (a, b, r, s, c) => rod(P(a * side, 0, 31), P(b * side, 0, 31), r, s, c, 8);
      rim(0, 7, 7.22, 8.32, steel);
      rim(7, 9, 8.91, 8.91, gold);
      rim(9, 14, 8.15, 7.81, deep);
      rim(14, 16, 8.43, 8.43, silver);
      ball(P(0, side * 7, 31), [3.71, 3.85, 3.85], gold);
      ball(P(0, side * 9.06, 31), [2.57, 2.72, 2.72], charge ? ice : turq);
    }
    return P(0, 0, 31);
  }
  staff(-10, 32, 1.47, 1.83, leather);
  staff(-10, -8, 1.75, 2.4, gold);
  staff(-8, -7, 2.4, 1.52, bronze);
  staff(6, 8, 1.68, 2.2, gold);
  staff(8, 18, 1.9, 1.56, blue);
  for (let j = 0; j < 4; j++) staff(9 + j * 2.1, 9.65 + j * 2.1, 2.04, 2, j === 2 ? frost : bronze);
  staff(18, 25, 1.63, 3.6, steel);
  staff(23.8, 26, 3.4, 4.25, gold);
  staff(26, 35, 4.22, 3.94, deep);
  staff(35, 37, 4, 2.47, gold);
  staff(37, 41, 2.44, 0.02, silver);
  staff(-12, -10, 0.25, 1.76, turq);
  const n = m.fine ? 26 : 12;
  for (const s of sides) {
    const Q = (x, y, z) => P(x, s * y, z);
    const rows = Array.from({ length: n + 1 }, (_, i) => {
      const t = i / n,
        h = 2 * t - 1,
        ext = Math.sin(t * PI);
      const spine = [1 + 10.8 * h * h * h * h, 0, 30 + 14 * h];
      const edge = [11.8 + 10.2 * ext, 0, 30 + 14 * h];
      const p = (u, w) =>
        Q(...add(lerp(spine, edge, u), [-ext * (1 - u) * 1.62, w * Math.min(1, ext * 4), h * (1 - u) * -7.3 * ext]));
      return [p(0, 0), p(0.09, 2.2), p(0.19, 2.48), p(0.58, 1.98), p(0.65, 1.88), p(0.7, 1.92), p(0.93, 0.5), p(1, 0)];
    });
    m.surface(rows, (i, j) => [steel, gold, deep, turq, charge ? ice : frost, silver, bright][j], false);
    for (let i = -1; i <= 1; i++) {
      const z = 30 + i * 4.7,
        x = 8.11 + i * i * 0.02;
      face([Q(x - 1.4, 2.9, z), Q(x, 2.94, z + 2.08), Q(x + 1.46, 2.93, z), Q(x, 2.85, z - 2.06)], charge ? ice : frost);
    }
    face([Q(-1, 2.32, 33.6), Q(-1, 3.2, 29), Q(-12, 0, 26)], steel);
    face([Q(-1, 2.32, 33.6), Q(-12, 0, 26), Q(-7, 0, 32.8)], silver);
    rod(Q(0, 2, 30.5), Q(0, 4.55, 30.5), 5.23, 4.29, gold, 10);
    rod(Q(0, 4.55, 30.5), Q(0, 5.16, 30.5), 3.9, 3.29, deep, 10);
    const A = (x, y, z) => Q(y, x + 5.26, z + 30.5);
    stone(m, A, 3.67, gold, 0.8);
    stone(m, (x, y, z) => A(x + 1.21, y, z), 2.59, charge ? ice : frost, 0.69);
    ball(A(2.3, 0, 0.22), 0.61, ice, 5, 4);
  }
  return P(0, 0, 30.5);
}
// A split sea-blue cloak with a rippling gold hem, tied high at the nape.
function cloak(m, T, t, run, phase, shift) {
  const n = m.fine ? 24 : 12,
    k = m.fine ? 16 : 9;
  for (const s of sides) {
    const rows = Array.from({ length: k + 1 }, (_, i) => {
      const v = i / k;
      return Array.from({ length: n + 1 }, (_, j) => {
        const u = j / n,
          flutter = sin(t * 4 - v * 5 + s + u * 3) + run * sin(phase - 3 * v);
        const y = s * ((0.4 + u * 12) * (1 + 0.37 * v) + v * 2) + v * 2.6 * sin(3.3 * t - v * 4);
        const x = -7 - (10 + run * 21 + shift * 7) * v + sin(u * 13 + 3 * v) * 1.65 + flutter * v * 1.67;
        const z = 19 - v * (36 - 8 * u - 7 * run) + v * v * (flutter * 3.7 + cos(u * 10) * 1.8);
        return T(x, y, z);
      });
    });
    m.surface(
      rows,
      (i, j) => (i === k - 2 || j === n - 1 ? gold : i === k - 1 ? night : j === n - 2 ? turq : j % 6 === 0 ? deep : blue),
      false,
    );
  }
}
function tunic(m, T, t, run, shift, field) {
  lathe(m, T, [
    [-4, 4.2, 7, 0],
    [-2.7, 7.49, 11.38, 0, boot],
    [3, 7.8, 10.1, 0, leather],
    [8.4, 8.3, 10.96, 0, deep],
    [15.5, 10.65, 15.85, 0, blue],
    [19.79, 8.83, 14, 0, turq],
    [22, 6.14, 7, 0, tan],
    [28, 4.62, 5, 0, blush],
  ]);
  lathe(m, T, [
    [-1.8, 7.92, 11, 0],
    [-0.6, 8.88, 11.45, 0, bronze],
    [3.67, 8.91, 11.8, 0, leather],
    [4.29, 8.91, 11.91, 0, gold],
    [6.61, 8.7, 11.52, 0, deep],
  ]);
  for (const s of sides) {
    const P = (x, y, z) => T(x, y * s, z);
    for (let j = 0; j < 3; j++) {
      const X = (y, v) =>
        P(9.28 - 1.56 * j + 0.3 * v, 1.85 + 3.69 * j + y + v * 0.93, j * 0.78 - v * (11 - j * 0.59) + Math.abs(y) * v - 0.41);
      const rows = [0, 0.7, 0.82, 1].map((v) => [-2.34, 0, 2.34].map((y) => X(y, v)));
      m.surface(rows, (i) => (i === 1 ? gold : j === 0 ? blue : j === 1 ? belt : leather), false);
      m.ball(P(8.93 - j * 0.95, 3.29 + j * 2.92, 1.76), 0.9, bronze, 6, 4);
    }
    m.rod(P(9.32, 0, 7), P(8.44, 11, 17), 1.52, 1.93, leather, 7);
    m.rod(P(10.47, 2, 7.61), P(9.2, 11.18, 16.74), 0.51, 0.63, gold, 6);
    m.ball(P(8.52, 11.78, 16.75), [2.26, 3.2, 3.2], gold, 8, 5);
    m.ball(P(10, 11.78, 16.75), [1.56, 1.92, 1.96], turq, 8, 5);
    if (field) {
      // Split lamellar plates fastened underneath the mantle. Each reflects a different patch of sky.
      for (let j = 0; j < 2; j++) {
        const B = (x, y, z) => P(x - 0.57, 14.29 + 1.59 * j + y, 15.59 - 2.61 * j + z + 0.09 * x - 0.19 * y);
        lathe(
          m,
          B,
          [
            [-1.68, 6.45, 5.57, 0],
            [-1.21, 6.96, 5.76, 0, bronze],
            [-0.39, 7.17, 5.96, 0, gold],
            [1.81, 6.72, 5.31, 0, steel],
            [3.74, 5.96, 4.98, 0, night],
          ],
          7,
        );
        m.ball(B(6.88, 0.07, 0.59), 0.85, gold, 6, 4);
      }
      lock(m, P, [10.87, 0.18, 9], [11.96, 6.05, 9.12], [10.13, 11.4, 16.86], 0.64, light);
      m.rod(P(11.12, 0.14, 8.91), P(10.04, 0.15, 5.94), 0.73, 0.06, gold, 6);
    }
    // The undercoat peeks through the two upper layers of guard hairs.
    m.ball(P(-1.1, 13.4, 20.7), [9.6, 8.32, 6.16], fur, 10, 6);
    for (let i = 0; i < 10; i++) {
      const u = PI * (i / 9 - 0.15),
        v = sin(u),
        w = cos(u);
      const end = [11 * w - 3 - run * 3 + shift, 13 + v * 10.95, (field ? 14.32 : 13) + (i % 3) * 1.48 + 0.81 * sin(t * 4 + i)];
      lock(
        m,
        P,
        [4 * w, 11 + v * 3, 22],
        [11 * w - 2, 13 + v * (field ? 11.89 : 13), 23.46],
        end,
        field ? 3.59 : 4.2,
        [cream, fur, '#ffeacb', '#d9af88'][i % 4],
        5,
      );
    }
    for (let j = 0; j < 7; j++) {
      const u = PI * (j / 6 - 0.1),
        v = sin(u),
        w = cos(u);
      lock(
        m,
        P,
        [3 * w, 10 + v * 2, 23],
        [10 * w, 13 + v * 7.4, 30 - j * 0.36],
        [-3.2 + 10 * w - run * 2, 14 + v * 10, 21 + (j % 2) * 2.3],
        field ? 3.47 : 3.99,
        j % 2 ? cream : '#ffefcf',
        5,
      );
    }
  }
  stone(m, (x, y, z) => T(9.7 + x, y, 1.6 + z), 3.67, gold, 1.13);
  stone(m, (x, y, z) => T(10.94 + x, y, 1.6 + z), 2.4, deep, 0.96);
  stone(m, (x, y, z) => T(11.93 + x, y, 1.6 + z), 1.7, frost);
}
export function heroMesh(m, kind, state) {
  if (kind === 'ranger') return state.hero ? greenwood(m, state) : lunarRanger(m, state);
  const { time: t, run, phase, heavy, hit } = state,
    { rod, ball } = m;
  const body = posture(state, true);
  const { stride, breath, arc, swing, shift, brace, root } = body;
  const { drop, charge, smash, salute } = body;
  const reverse = state.side < 0 && !heavy ? -1 : 1;
  const twist = -0.19 + stride * 0.22 + (1.03 - arc * 1.81) * swing * reverse + 0.56 * brace + 0.15 * (state.trailing || 0);
  const lean =
    0.29 * (state.dash || 0) +
    0.19 * (state.flight || 0) +
    0.9 * drop +
    0.29 * charge +
    0.21 * smash * arc -
    0.17 * salute +
    run * 0.17 +
    0.04 +
    shift * 0.16 +
    brace * 0.13 -
    hit * 0.26;
  const female = state.hero?.bodyId === 'female';
  const T = (x, y, z) => add(root, yaw(pitch([x, female ? y * 0.85 : y, z + breath * 0.39], lean), twist));
  const hs = state.hero?.classId ? (female ? 0.74 : 0.78) : 1;
  const H = (x, y, z) =>
    add(
      T(1, 0, 34),
      yaw(
        pitch([x * hs, y * hs, z * hs], lean * 0.37 - 0.07 + cos(t * 2.9) * 0.04),
        twist * 0.18 + 0.16 + 0.24 * (state.look || 0) + sin(t * 1.8) * 0.067,
      ),
    );
  cloak(m, T, t, run, phase, shift);
  tunic(m, T, t, run, shift, !!state.hero);
  head(m, H, t, run, shift, state);
  lineage(m, H, state, 10.16);
  pauldrons(m, T, state);
  tails(m, T, state);
  const axe = blade(state, body);
  for (const s of sides) {
    const hip = add(root, [s * stride * 2, s * 5.96, 1]);
    const step = phase + (s < 0 ? PI : 0),
      lift = Math.max(0, cos(step)) * run;
    const foot = [
      (1 - run) * (-5.72 * s + (s < 0 ? shift * 6 : 0)) + sin(step) * 13 * run - 2 * lift,
      s * 8.52,
      3.6 + lift * 8.5,
    ];
    plant(foot, s, state, 1.9 * smash);
    const knee = add(lerp(hip, foot, 0.52), [4.4 + lift * 7 + brace * 2 + Math.max(0, run * sin(step)) * 3, 1.2 * s, 1.5]);
    const shin = (a, b, r, R, c) => rod(lerp(knee, foot, a), lerp(knee, foot, b), r, R, c);
    rod(hip, knee, 5.97, 4.84, ash);
    ball(knee, [5.28, 5.16, 5.23], boot, 8, 5);
    shin(0, 0.86, 5.42, 3.89, leather);
    shin(0.19, 0.37, 5.72, 5.56, belt);
    shin(0.41, 0.52, 5.41, 5.28, bronze);
    shin(0.68, 0.83, 4.6, 4.89, gold);
    const K = (x, y, z) => add(knee, [4.47 + x, y, z]);
    ball(K(-0.57, 0, 0.13), [2.38, 4.54, 4.81], steel, 8, 5);
    stone(m, (x, y, z) => K(x + 1, y, z), 4.72, gold, 0.82);
    stone(m, (x, y, z) => K(x + 2.14, y, z), 2.92, deep, 0.68);
    ball(add(foot, [1.57, 0, 0]), [7.48, 4.84, 3.7], boot, 10, 5);
    ball(add(foot, [5.6, 0, -0.48]), [4.83, 4.75, 2.9], leather, 8, 5);
    ball(add(foot, [2, 0, -2.24]), [8.28, 4.94, 1.43], ink, 8, 4);
    const sh = T(0, s * 14, 16);
    const hand =
      s > 0
        ? axe.hand
        : add(lerp([15 + stride * 6 - 14 * shift, -17, 34 + stride * 2], [19, -2, 39], brace), [root[0], 0, root[2] - 26]);
    if (s < 0) {
      hand[2] += 10 * salute - 9 * drop + 21 * (state.fall || 0);
      hand[1] -= 6 * (state.fall || 0);
      hand[0] += 7 * charge;
      const settle = state.hero ? hit * 0.33 + 0.061 * stride + 0.08 * sin(PI * arc) * swing : 0;
      hand[0] -= settle * 4.9;
      shield(m, hand, 0.18 + brace * 0.04 + twist * 0.33 - settle, brace, !!state.hero);
    }
    const reach = Math.hypot(...add(hand, sh, -1));
    const flex = Math.sqrt(Math.max(1, 14 ** 2 - (reach / 2) ** 2));
    const el = add(lerp(sh, hand, 0.51), [-0.62 * flex, s * flex * 0.49, -0.64 * flex]);
    rod(sh, el, 6.37, 4.26, tan, 10);
    ball(lerp(sh, el, 0.56), [5.9, 5.4, 5.74], tan, 10, 6);
    ball(el, 4.25, blush, 7, 5);
    rod(lerp(sh, el, 0.59), lerp(sh, el, 0.71), 5.72, 5.63, deep, 9);
    const cuff = (a, b, r, R, c) => rod(lerp(el, hand, a), lerp(el, hand, b), r, R, c, 9);
    cuff(0.04, 0.89, 5.23, 3.7, night);
    cuff(0.04, 0.17, 5.86, 5.78, gold);
    cuff(0.17, 0.69, 5.41, 4.38, blue);
    cuff(0.34, 0.42, 5.26, 5.18, turq);
    cuff(0.55, 0.61, 4.91, 4.79, state.hero && brace < 0.2 ? silver : frost);
    cuff(0.69, 0.83, 4.56, 4.46, gold);
    ball(hand, [4.21, 3.77, 4.46], boot, 8, 5);
    for (let i = -1; i <= 1; i++) ball(add(hand, [2.66, s * 1.6, i * 1.87]), [1.72, 2.13, 1.31], belt, 6, 4);
  }
  const hub = tidebreaker(m, axe, heavy && swing > 0.13, state.hero ? state.hero.look?.mainhand || { weapon: 'sword' } : null);
  return { handle: axe.hand, tip: axe.tip, hub };
}
