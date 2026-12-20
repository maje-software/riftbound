// Moon Hunt archer. The limbs, trailing silk and high ponytail follow the same articulated spine.
import { lineage, tails, plant, pauldrons } from './lineage.js';
import { add, lerp } from './carve.js';
const { sin, cos, PI } = Math,
  tau = PI * 2;
const ink = '#120f2a',
  blue = '#202056',
  shadow = '#362870',
  iris = '#7941cf',
  orchid = '#b664ec',
  gold = '*ffbe48',
  light = '*fff1a9',
  bronze = '*ae611f';
const ice = '!8cfaff',
  hot = '!fbffff',
  crystal = '*198cd9',
  silver = '#d7e5ff',
  hair = '#90a7df',
  white = '#f3f3ff',
  skin = '#dd976c',
  rose = '#b45556';
const sides = [-1, 1];
const yaw = ([x, y, z], a) => [x * cos(a) - y * sin(a), x * sin(a) + y * cos(a), z];
const tilt = ([x, y, z], a) => [x * cos(a) + z * sin(a), y, z * cos(a) - x * sin(a)];
const smooth = (t, a, b) => {
  const u = Math.max(0, Math.min(1, (t - a) / (b - a)));
  return u * u * (3 - 2 * u);
};
const seq = (n, f) => Array.from({ length: n }, (_, i) => f(i));
// Cubic guide curves sweep elliptical sections along the limbs of the bow and through the hair.
function trace(m, at, knots, dye, detail = 3, radial = 8) {
  const steps = m.fine ? detail : Math.min(2, detail),
    n = m.fine ? radial : Math.max(4, radial >> 1);
  const path = seq((knots.length - 1) * steps + 1, (i) => {
    const k = Math.min(knots.length - 2, Math.floor(i / steps)),
      u = i / steps - k;
    const a = knots[Math.max(0, k - 1)],
      b = knots[k],
      c = knots[k + 1],
      d = knots[Math.min(knots.length - 1, k + 2)];
    return b.map((v, j) => v + u * (c[j] - v + 0.5 * (1 - u) * ((2 * v - a[j] - c[j]) * (1 - u) - (d[j] - 2 * c[j] + v) * u)));
  });
  const rows = path.map(([x, y, z, w, r], i) => {
    const a = path[Math.max(0, i - 1)],
      b = path[Math.min(i + 1, path.length - 1)];
    const dx = b[0] - a[0],
      dz = b[2] - a[2],
      h = Math.max(0.03, r) / (Math.hypot(dx, dz) || 1);
    return seq(n, (j) => {
      const t = (tau * j) / n,
        off = h * cos(t);
      return at(x + off * dz, y + Math.max(0.03, w) * sin(t), z - off * dx);
    });
  });
  m.surface(rows, typeof dye === 'function' ? (i, j) => dye((i + 0.5) / (rows.length - 1), (j + 0.5) / n) : dye);
}
function form(m, at, k, segments = 20) {
  const n = m.fine ? segments : Math.ceil(segments * 0.55);
  m.surface(
    k.map(([z, d, w, x]) => seq(n, (i) => at(x + d * cos((i * tau) / n), w * sin((i * tau) / n), z))),
    (i) => k[i + 1][4],
  );
}
function jewel(m, p, h, c = ice) {
  for (const s of sides) {
    m.face([p(0, 0, h), p(0, h * 0.68 * s, 0), p(0, 0, -h), p(h * 0.38, 0, 0)], gold);
    m.face(
      [p(0.34 * h, 0, h * 0.69), p(0.34 * h, h * 0.39 * s, 0), p(0.34 * h, 0, -0.69 * h), p(0.64 * h, 0, 0)],
      s < 0 ? c : crystal,
    );
  }
  m.ball(p(0.58 * h, -0.05 * h, 0.18 * h), 0.12 * h, hot, 5, 3);
}
function countenance(m, H, t, run, phase, draw, state) {
  const male = state.hero?.bodyId === 'male';
  const { face, rod, ball } = m,
    blink = 1 - smooth(Math.abs(sin(t * 1.31)), 0.988, 0.999);
  form(m, H, [
    [-8, 0.2, 0.5, 3.4],
    [-7.3, 2.9, 3, 2.9, skin],
    [-5.5, 5.7, 5, 1.4, skin],
    [-2.6, 7.2, 6.8, 0.6, skin],
    [1, 7.35, 7.15, 0.5, skin],
    [5.4, 6.6, 6.5, 0.1, skin],
    [7.5, 3, 3, 0, skin],
  ]);
  // A swept hairline following the brow and falling behind the ears.
  const n = m.fine ? 26 : 14;
  m.surface(
    seq(10, (i) =>
      seq(n, (j) => {
        const a = (tau * j) / n,
          bound = 1.8 - 0.78 * cos(a),
          h = 0.02 + (bound * i) / 9;
        return H(-0.83 + 8.6 * sin(h) * cos(a), 8.12 * sin(h) * sin(a), 0.55 + 8.75 * cos(h));
      }),
    ),
    (i, j) => (i > 7 ? hair : j % 5 === 0 ? white : silver),
  );
  for (const s of sides) {
    const F = (...a) => a.map(([x, y, z]) => H(x, y * s, z)),
      v = (x, y, z) => H(x, y * s, z);
    // Elongated ears and chased gold ear cuffs.
    if (!state.hero) {
      face(F([1, 5.5, 1.5], [-6.3, 18.4, 5.5], [-2.6, 12.4, -1.5], [1, 6, -4]), skin);
      face(F([2, 6, 0.6], [-4, 15.7, 3.95], [-0.6, 10, -1.5], [2, 6, -2.5]), rose);
      rod(v(-2, 12.7, 3.27), v(-1, 11.8, -1.6), 0.55, 0.52, gold, 6);
    } else ball(v(0, 6.92, -0.63), [1.32, 1.71, 2.22], skin, 7, 4);
    rod(v(1.2, 8, -2.2), v(1.2, 8, -4.2), 0.53, 0.39, gold, 5);
    ball(v(1.2, 8, -4.9), [0.97, 0.91, 1.58], ice, 6, 5);
    // Almond eyes framed by long lashes and sapphire warpaint.
    const open = 0.13 + 0.9 * blink - 0.11 * draw;
    ball(v(7.13, 3, -0.43), [1.04, 2.38, 1.59 * open], ink, 10, 6);
    if (open > 0.3) {
      ball(v(7.61, 2.87, -0.71), [0.8, 1.87, 1.2 * open], '#f7f7f9', 8, 5);
      ball(v(8.02, 2.55, -0.62), [0.67, 1.12, 1.37 * open], '#165693', 8, 5);
      ball(v(8.48, 2.44, -0.51), [0.45, 0.74, 0.99 * open], ink, 7, 4);
      ball(v(8.74, 2.63, -1.15), [0.28, 0.63, 0.35 * open], ice, 6, 4);
      ball(v(8.87, 2.12, -0.05), 0.36, hot, 5, 3);
    }
    face(F([8, 3, 0.32 * open], [5, 6.4, 1.45], [7.45, 4.54, -0.61]), ink);
    rod(v(7.89, 1.2, 1.02), v(6.98, 4.45, 2.33), 0.35, 0.54, shadow, 6);
    rod(v(6.98, 4.45, 2.33), v(5.74, 5.36, 1.85), 0.54, 0.08, shadow, 5);
    if (!state.hero) face(F([7.31, 3, -2.89], [6.4, 5.2, -1.99], [5.46, 5.34, -4], [6.39, 4, -3.2]), iris);
    if (m.fine) ball(v(6.28, 4.53, -3.12), 0.34, ice, 5, 3);
    // Fine sideburns flick out as the archer steps.
    trace(
      m,
      v,
      [
        [3, 5, 6, 2, 1],
        [5.1, 6.5, 3, 1.6, 1.75],
        [4.4, 6.7, -1.1, 1.32, 1.56],
        [4.2, 6.7, -5, 1.05, 1.13],
        [5.6 + sin(t * 3 + s), 6, -10 - 0.8 * s, 0.06, 0.05],
      ],
      silver,
    );
    trace(
      m,
      v,
      [
        [1, 3, 8, 1.5, 1],
        [4.4, 5.2, 6, 2.4, 1.75],
        [6, 5.3, 3, 1.56, 1.16],
        [6.77, 5.38, -0.65, 0.06, 0.1],
      ],
      white,
    );
    // Swept crown leaves, anchored behind the ears.
    face(F([8.6, 0, 2.25], [7.4, 4.84, 4.41], [2.4, 8.8, 9], [2, 7.8, 4.1]), gold);
    face(F([7, 4.6, 3.62], [1, 8.89, 8.9], [2.8, 8.1, 4.3]), light);
    rod(v(8.29, 0, 2.7), v(4.7, 7.1, 5.3), 0.51, 0.32, light, 6);
  }
  ball(H(7.77, 0, -2.66), [0.66, 0.75, 0.66], '#faac85', 7, 4);
  rod(H(7.05, -1.45, -4.61), H(7.27, 0.98, -4.74), 0.18, 0.33, '#8b3245', 6);
  rod(H(7.3, 0.9, -4.72), H(7, 1.58, -4.29), 0.26, 0.05, rose, 5);
  jewel(m, (x, y, z) => H(x + 8.1, y, z + 4.56), 2.85);
  if (male) {
    // Windswept layers behind the ears and a short angular jaw.
    for (let j = -3; j <= 3; j++) {
      const h = Math.abs(j);
      trace(
        m,
        H,
        [
          [2, j * 1.26, 6 - h * 0.77, 2.05, 1.85],
          [-6, j * 1.42, 9.2 - h * 0.75, 3.21, 2.84],
          [-11, j * 1.48, 7 - h * 0.92 + sin(t * 3 + j) * 0.7, 2.52, 2.08],
          [-14 - run * 3, j * 1.76, 4 - h * 1.4, 0.05, 0.04],
        ],
        j % 2 ? hair : silver,
      );
    }
    for (const s of sides) {
      trace(
        m,
        H,
        [
          [0.09, 6.2 * s, 0.3, 1.06, 0.91],
          [2.7, 5.58 * s, -4.7, 1.21, 1.23],
          [4.6, 3.46 * s, -6.2, 1.32, 1.3],
          [5, 0, -7.31, 1.11, 1.18],
        ],
        hair,
      );
    }
    return;
  }
  // The ponytail is a fan of flowing tapered locks with different tip speeds.
  const ff = sin(phase - 0.4) * run,
    breeze = sin(3.5 * t) * 1.5 + ff * 1.8 + draw * 1.9;
  ball(H(-6.2, 0, 7.1), [4.22, 4.26, 4.22], hair, 9, 5);
  rod(H(-6.7, 0, 7.5), H(-8.6, 0, 10), 3.74, 4.09, gold, 10);
  rod(H(-7.4, 0, 8.5), H(-8, 0, 9.29), 4.03, 4.1, iris, 9);
  for (const j of [0, 1, -1]) {
    const k = sin(t * 3.1 + j * 0.82) + ff,
      side = j * 3.17;
    trace(
      m,
      H,
      [
        [-8, 0, 9.55, 3.17, 2.57],
        [-14, j * 1.58, 12.5 - j * j, 4.2, 3.96],
        [-20, side, 9.83 + breeze * 0.57 - j * 2, 3.96, 4.82],
        [-24 - run * 2.9, side + breeze, 1.5 + breeze - j * 2.4, 3.3, 4.25],
        [-25 - run * 7, side * 1.2 + 2 * k, -6 + run * 7 + 2 * k - j * 1.5, 2.85, 3.34],
        [-30 - run * 10, side * 1.15 + k * 4, -12 + run * 12 + k * 3 - j * 3, 2.05, 2.54],
        [-38 - run * 8 + 4 * k, side * 1.52 + k * 5, -10 + run * 14 + breeze * 1.52 - j * 5, 0.05, 0.06],
      ],
      (u, a) => (u > 0.86 ? '#88cdff' : cos(tau * a) > 0.64 ? white : cos(tau * a) < -0.44 ? hair : silver),
      3,
      12,
    );
  }
}
function moonbow(m, grip, draw, nock, loaded, roll, angle, pitch = 0) {
  const at = (x, y, z) => add(grip, tilt([x, y * cos(roll) - z * sin(roll), y * sin(roll) + z * cos(roll)], angle));
  const { rod, ball } = m;
  rod(at(0, 0, -7), at(0, 0, 7), 1.53, 1.53, blue);
  for (const s of sides) {
    const P = (x, y, z) => at(x, y, z * s),
      u = draw;
    const tip = P(-14 - 6 * u, 0, 29 - 2 * u);
    const path = [
      [0, 0, 4, 1.64, 1.43],
      [2, 0, 8, 2.25, 3.05],
      [3 - u, 0, 13, 1.87, 2.84],
      [1 - 2 * u, 0, 18, 1.73, 2.41],
      [-4 - 3 * u, 0, 24 - u, 1.34, 2.13],
      [-14 - 6 * u, 0, 29 - 2 * u, 0.93, 1.33],
      [-21 - 5 * u, 0, 30 - 2 * u, 0.05, 0.05],
    ];
    trace(m, P, path, (v, a) => (v > 0.76 ? light : cos(tau * a) > 0.6 ? gold : cos(tau * a) < -0.67 ? iris : blue), 4, 12);
    const extension = [
      [-14 - 6 * u, 0, 29 - 2 * u, 1.06, 1.28],
      [-9 - 5 * u, 0, 30 - u, 1.12, 1.93],
      [-4 - 4 * u, 0, 34 - u, 0.11, 0.04],
    ];
    trace(m, P, extension, gold);
    for (const side of sides) {
      trace(
        m,
        P,
        path.slice(1, 6).map(([x, y, z, w]) => [x + 0.29, w * side, z, 0.28, 0.41]),
        ice,
        3,
        5,
      );
      ball(P(1.9, 2.3 * side, 8), [2.97, 1.19, 3.03], gold, 8, 4);
      ball(P(2.2, 3.08 * side, 8), [1.6, 1.09, 1.93], ice, 7, 4);
    }
    trace(
      m,
      P,
      [
        [0, 0, 5, 1.13, 1.22],
        [6.2, 0, 7, 1.6, 2.16],
        [9, 0, 11, 0.98, 1.43],
        [8.75, 0, 15, 0.06, 0.06],
      ],
      gold,
    );
    trace(
      m,
      P,
      [
        [5, 0, 10, 0.76, 1.56],
        [8, 0, 16, 1.11, 1.59],
        [6 - u, 0, 22, 0.06, 0.08],
      ],
      crystal,
    );
    rod(nock, tip, 0.22, 0.28, loaded ? '!ffffff' : '!7ce2ff', 5);
    ball(tip, 1.26, ice, 7, 4);
  }
  if (loaded) {
    const head = add(nock, [36 * cos(pitch), -0.4, 36 * sin(pitch)]);
    rod(nock, head, 0.49, 0.34, hot, 6);
    rod(head, add(head, [5 * cos(pitch), 0, 5 * sin(pitch)]), 1.59, 0.03, ice, 6);
    for (const s of sides) rod(add(nock, [1, 0, 1.62 * s]), add(nock, [6, 0, 0.45 * s]), 0.8, 0.31, orchid, 5);
  }
}
function silk(m, root, run, t, phase, s) {
  const n = m.fine ? 19 : 9,
    k = m.fine ? 9 : 4;
  const strips = seq(n + 1, (i) => {
    const u = i / n,
      f = sin(PI * u),
      k1 = sin(4 * t - 7 * u + s * 0.76) + run * sin(phase - 4 * u);
    return seq(k + 1, (j) => {
      const v = (j * 2) / k - 1,
        w = 2.38 + f * 3.7,
        tip = 1 - 0.77 * u ** 5;
      return add(root, [
        -3 - 10 * u - 13 * u * u - 16 * run * u + v * w * tip * sin(5 * u) + 2 * k1 * u,
        s * (6 + 12 * u + v * w * tip * cos(4 * u) + 4.8 * f + u * k1 * 3),
        3 - 24 * u + run * 19 * u + 4.72 * u * k1 + v * w * tip * sin(3 * u + 1.3) + 4.41 * u * u * u,
      ]);
    });
  });
  m.surface(strips, (i, j) => (j === 0 || j === k - 1 ? gold : i === n - 3 ? ice : s > 0 ? iris : shadow), false);
}
export function lunarRanger(m, state) {
  const { time: t, run, phase, attack, hit, cast, down = 0 } = state;
  const { rod, ball, face } = m;
  const whistle = cast === 'whistle' ? smooth(attack, 0, 0.095) * (1 - smooth(attack, 0.34, 0.59)) : 0;
  const brace = cast === 'brace' ? smooth(attack, 0, 0.12) * (1 - smooth(attack, 0.32, 0.57)) : 0;
  const aimedUp = cast === 'salvo',
    thorn = state.slot === 4;
  const age = cast === 'whistle' || cast === 'brace' ? -1 : aimedUp ? attack * (state.slot === 7 ? 0.62 : 0.82) : attack;
  // The actual arrow leaves at 120ms. Secondary shots lift the bow first, a ground shot tips the grip down.
  const draw = smooth(age, 0, 0.101) * (1 - smooth(age, 0.117, 0.156)),
    aim = smooth(age, 0, 0.076) * (1 - smooth(age, 0.27, 0.57)),
    pitch = aim * (aimedUp ? 0.64 : thorn ? -0.42 : 0);
  const kick = smooth(age, 0.12, 0.16) * (1 - smooth(age, 0.16, 0.34)),
    breath = sin(t * 3.42),
    stride = run * sin(phase);
  const root = [
    -3 * hit + 4 * (state.dash || 0),
    1.05 * stride,
    32 + run * (1 - 1.92 * cos(2 * phase)) + 0.34 * breath - 1.42 * aim - 5 * brace - 4 * whistle - 22 * down,
  ];
  const twist = 0.29 + stride * 0.22 + 0.84 * aim - 0.29 * whistle - 0.43 * brace + 0.16 * (state.trailing || 0),
    lean =
      0.028 +
      0.32 * (state.dash || 0) +
      0.14 * (state.flight || 0) +
      0.21 * run -
      hit * 0.26 -
      kick * 0.071 -
      0.26 * pitch +
      0.24 * brace +
      0.17 * whistle +
      down * 0.94;
  const male = state.hero?.bodyId === 'male';
  const T = (x, y, z) => add(root, yaw(tilt([x, male ? y * 1.17 : y, z + 0.38 * breath], lean), twist));
  const hs = state.hero?.classId ? 0.84 : 1;
  const H = (x, y, z) =>
    add(
      T(0.9, 0, 31.6),
      yaw(
        tilt([x * hs, y * hs, z * hs], lean * 0.39 - 0.08 + 0.05 * sin(t * 2.92) - 0.41 * pitch - 0.24 * whistle),
        0.27 + 0.05 * cos(t * 2) - aim * 0.23 + 0.25 * (state.look || 0),
      ),
    );
  for (const s of sides) {
    silk(m, root, run, t, phase, s);
    const step = phase + (s < 0 ? PI : 0),
      lift = run * Math.max(0, cos(step));
    const hip = add(root, [stride * s * 1.7, 4.23 * s, 0.1]);
    const foot = [-s * (1 - run) * (5 + aim * 2.2) + sin(step) * 15 * run - 3 * lift, s * 5.7, 2.6 + 10 * lift];
    plant(foot, s, state, 2.5 * brace + whistle);
    const knee = add(lerp(hip, foot, 0.5), [3.9 + lift * 7.5 + run * 3 * Math.max(0, sin(step)) + aim * 1.5, 0.25 * s, 1.24]);
    const cuff = lerp(hip, knee, 0.63);
    rod(hip, knee, 4.45, 2.76, shadow);
    rod(lerp(hip, knee, 0.39), lerp(hip, knee, 0.53), 4.07, 3.82, iris);
    rod(cuff, lerp(hip, knee, 0.69), 3.94, 3.8, gold);
    rod(cuff, knee, 3.79, 3.06, blue);
    ball(knee, [3.64, 3.36, 3.73], blue, 8, 5);
    rod(knee, foot, 3.29, 2.37, ink);
    rod(lerp(knee, foot, 0.12), lerp(knee, foot, 0.48), 3.57, 3.28, shadow);
    rod(lerp(knee, foot, 0.74), lerp(knee, foot, 0.83), 3.18, 3, bronze);
    rod(add(foot, [2.4, 0, 0]), add(knee, [3.44, 0, 0.1]), 0.39, 0.71, gold, 5);
    jewel(m, (x, y, z) => add(knee, [x + 3.3, y, z]), 2.4);
    ball(add(foot, [1.6, 0, 0.22]), [5.21, 3.08, 2.74], blue);
    ball(add(foot, [5.44, 0, -0.69]), [3.64, 2.72, 1.99], iris, 8, 5);
    rod(add(foot, [3, 0, 0.52]), add(foot, [9.45, s * 0.52, -0.1]), 1.85, 0.04, gold);
  }
  form(m, T, [
    [-3, 0.1, 0.1, 0],
    [-2, 4.61, 7, 0, blue],
    [0.6, 5.21, 8.63, 0, shadow],
    [4.7, 4.56, 6.04, 0, blue],
    [7.9, 4.13, 5.32, 0, ink],
    [10, 4.64, 5.61, 0.29, shadow],
    [13.1, 5.71, 6.94, 0.51, iris],
    [16.3, 6, 8.51, 0.71, iris],
    [18.9, 5, 8.71, 0.39, shadow],
    [20, 3.33, 5.8, 0, blue],
    [21.1, 2.54, 2.4, 0, blue],
  ]);
  form(m, T, [
    [1.6, 5.6, 8.25, 0],
    [2.46, 5.66, 8.3, 0, gold],
    [4.43, 5.23, 7.13, 0, blue],
    [5.1, 5.11, 6.91, 0, gold],
  ]);
  rod(T(0, 0, 19), T(0.6, 0, 26), 2.7, 2.84, skin);
  rod(T(0, 0, 19), T(0.45, 0, 22), 5.4, 3.96, blue);
  rod(T(0.45, 0, 22), T(0.51, 0, 22.83), 4.14, 3.79, gold);
  for (const s of sides) {
    const V = (x, y, z) => T(x, y * s, z);
    face([V(6.3, 0, 11), V(6.65, 3.62, 14), V(2.64, 8.27, 17), V(4.78, 4, 11)], gold);
    rod(V(5, 0, 6.29), V(4.32, 4, 10.8), 0.43, 0.65, gold, 5);
    rod(V(6.65, 0, 15.86), V(3.72, 6.65, 19.8), 0.55, 0.7, light, 6);
    face([V(1, 6.3, 5.06), V(4.8, 3, 2), V(2, 9.14, -6.7), V(-2.4, 8.24, -1)], iris);
    rod(V(4.8, 3, 2), V(2, 9.14, -6.7), 0.58, 0.23, light, 5);
  }
  jewel(m, (x, y, z) => T(x + 5.71, y, z + 3.4), 3);
  jewel(m, (x, y, z) => T(x + 6.78, y, z + 16.43), 3.56);
  countenance(m, H, t, run, phase, draw, state);
  lineage(m, H, state, 7.53);
  pauldrons(m, T, state);
  tails(m, T, state);
  const shake = age > 0.12 ? sin((age - 0.12) * 145) * 2.44 * Math.exp(-18 * (age - 0.12)) : 0;
  const grip = lerp(
    add(root, [18 - stride * 3, -11, 4 + run * 2 + 7 * brace]),
    add(T(0, 0, 15), [(30 - 2 * kick) * cos(pitch), 2, 1 + kick * 2 + 23 * sin(pitch)]),
    aim,
  );
  grip[2] += (state.fall || 0) * 12;
  grip[1] -= (state.fall || 0) * 8;
  const nock = add(grip, [(-9 - 13 * draw + shake) * cos(pitch), 1, 0.85 + (-9 - 13 * draw + shake) * sin(pitch)]);
  moonbow(
    m,
    grip,
    draw,
    nock,
    age >= 0 && age < 0.12,
    0.43 - 0.35 * aim - stride * 0.13 + 0.87 * brace,
    0.125 * (1 - aim) - pitch,
    pitch,
  );
  if (whistle > 0) {
    const palm = H(8, 0, -4);
    rod(palm, H(11, 0, -5), 0.82, 0.86, gold, 7);
    ball(H(10.9, 0, -5), 1.2, blue, 7, 4);
  }
  for (const s of sides) {
    const shoulder = T(0, s * 8.1, 16.98);
    const hand =
      s < 0
        ? grip
        : lerp(
            lerp(
              lerp(add(root, [5 - stride * 8, 11.94, 4.16 + run * 3]), add(nock, [-10 * kick, 1.43 + 4 * kick, 0]), aim),
              H(10.1, 1.7, -5.22),
              whistle,
            ),
            T(8, 0, 14),
            brace,
          );
    if (s > 0) {
      hand[2] += (state.fall || 0) * 27;
      hand[1] += (state.fall || 0) * 8;
      hand[0] -= (state.dash || 0) * 14;
    }
    const reach = Math.hypot(...add(hand, shoulder, -1)),
      flex = Math.sqrt(Math.max(1, 12.32 ** 2 - (reach / 2) ** 2));
    const elbow = add(lerp(shoulder, hand, 0.5), [
      -0.72 * flex - (s > 0 ? aim * 5 : 0),
      s * 0.46 * flex,
      (-0.56 + (s > 0 ? aim * 0.69 : 0)) * flex,
    ]);
    rod(shoulder, elbow, 2.78, 2.14, skin);
    rod(shoulder, lerp(shoulder, elbow, 0.42), 3.19, 2.99, blue);
    rod(lerp(shoulder, elbow, 0.48), lerp(shoulder, elbow, 0.58), 2.86, 2.65, gold);
    ball(elbow, 2.37, ink, 7, 4);
    rod(elbow, hand, 2.78, 1.94, blue);
    rod(lerp(elbow, hand, 0.11), lerp(elbow, hand, 0.61), 3.27, 2.53, iris);
    rod(lerp(elbow, hand, 0.11), lerp(elbow, hand, 0.21), 3.33, 3.19, gold);
    rod(lerp(elbow, hand, 0.77), lerp(elbow, hand, 0.91), 2.53, 2.39, gold);
    ball(hand, [2.78, 2.64, 2.89], shadow, 8, 4);
    for (let i = -1; i <= 1; i++) ball(add(hand, [1.84, s * 0.94, 1.25 * i]), [1.04, 1.34, 0.76], bronze, 5, 3);
    const P = (x, y, z) => add(shoulder, yaw([x, y * s, z], twist));
    form(
      m,
      P,
      [
        [-2, 3, 3, 0],
        [-0.44, 5.3, 5.12, 0, blue],
        [0.43, 5.48, 5.21, 0, gold],
        [2.41, 4.97, 4.42, 0, shadow],
        [4.16, 2, 2, 0, iris],
        [4.53, 0.1, 0.1, 0, light],
      ],
      14,
    );
    for (let j = 0; j < 2; j++) {
      const v = 2 - j * 2.4;
      face([P(3, 1, v + 1), P(-1, 5, v), P(-7 - j * 2, 8 + j, v + 4.66), P(-3, 1, v + 2)], j ? shadow : gold);
      rod(P(-1, 5, v), P(-7 - j * 2, 8 + j, v + 4.66), 0.74, 0.11, j ? light : ice, 5);
    }
    jewel(m, (x, y, z) => P(x + 5.23, y, z + 0.24), 2.16);
  }
  return { grip, nock };
}
