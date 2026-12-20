// The Unburied. Shared skeleton, tarnished regalia and a ragged hood for the grave wraith.
const { sin, cos, PI, hypot, sqrt, max, min } = Math;
const sides = [-1, 1],
  tau = 2 * PI;
const bone = 'bd6c6a8',
  ivory = 'be2d5ba',
  worn = 'bac9374',
  pit = 'g17181a',
  iron = 'm596068',
  steel = 'm899698',
  edge = 'pcfd4cb',
  gold = 'mbe9655',
  tarnish = 'm85653d',
  strap = 'l72452f',
  hide = 'l412e27',
  wrap = 'c988566',
  verdigris = 'c256056',
  teal = 'c173b39',
  veil = 'c17222e',
  shroud = 'c253944',
  trim = 'c4c8276',
  jade = 'g378670';
const plus = (p, x, y, z) => [p[0] + x, p[1] + y, p[2] + z];
const blend = (a, b, w) => [a[0] + w * (b[0] - a[0]), a[1] + w * (b[1] - a[1]), a[2] + w * (b[2] - a[2])];
function ease(t, a, b) {
  const f = max(0, min(1, (t - a) / (b - a)));
  return f * f * (3 - 2 * f);
}
// Local X follows the direction of travel. Each frame inherits its parent's transform.
function frame(origin, turn, lean) {
  const c = cos(turn),
    s = sin(turn),
    u = cos(lean),
    v = sin(lean);
  return (x, y, z) => plus(origin, c * (x * u + z * v) - s * y, s * (x * u + z * v) + c * y, z * u - x * v);
}
const sequence = (n, each) => Array.from({ length: n }, (_, j) => each((j * tau) / n, j));
function lathe(m, T, profile, n = 8) {
  const rows = profile.map(([z, rx, ry, cx]) => sequence(n, (a) => T(cx + rx * cos(a), ry * sin(a), z)));
  m.surface(rows, (i) => profile[i + 1][4]);
}
// Curved strips with elliptical cross-sections.
function arc(m, T, path, dye, n = 4) {
  const rows = path.map(([x, y, z, rad, h], i) => {
    const a = path[max(0, i - 1)],
      b = path[min(path.length - 1, i + 1)],
      dx = b[0] - a[0],
      dy = b[1] - a[1],
      r = rad / (hypot(dx, dy) || 1);
    return sequence(n, (u) => T(x + dy * r * cos(u), y - dx * r * cos(u), z + h * sin(u)));
  });
  m.surface(rows, dye);
}
function crest(m, T, z) {
  lathe(
    m,
    T,
    [
      [z, 4.98, 4.1, -0.31],
      [z + 0.45, 5.24, 4.22, -0.31, gold],
      [z + 1.63, 4.94, 4.14, -0.31, tarnish],
      [z + 1.97, 4.86, 4.04, -0.31, gold],
    ],
    12,
  );
  for (let i = 0; i < 10; i++) {
    const a = (i * PI) / 5,
      reach = i === 0 ? 6.2 : i % 2 ? 3.24 : 5.12;
    const C = (dx, dy, h) => T(-0.3 + (4.91 + dx) * cos(a) - dy * sin(a), (4.1 + dx) * sin(a) + dy * cos(a), z + h);
    const tip = C(0.7, 0, reach),
      boss = C(0.52, 0, 1.02);
    for (const s of sides) m.tri(C(-0.14, s * 1.19, 1.62), tip, boss, s > 0 ? gold : tarnish);
    if (i % 2 === 0) m.face([C(0.25, 0, 0.29), C(0.7, 0.57, 1.48), C(0.57, 0, 2.77), C(0.7, -0.57, 1.48)], jade);
  }
}
function skull(m, H, jaw, champion, wraith) {
  const n = m.fine ? 16 : 10;
  const P = H;
  // The back of the cranium recedes below the brow, leaving room for recessed orbits.
  lathe(
    m,
    P,
    [
      [-3, 1.8, 2.5, -1.21],
      [-1.73, 3.64, 3.76, -1.65, worn],
      [0.74, 3.99, 4.1, -1.39, bone],
      [1.24, 4.63, 4.02, -0.78, bone],
      [2.74, 4.13, 3.65, -0.86, bone],
      [4.12, 2.92, 2.64, -0.85, bone],
      [4.64, 0.81, 0.87, -0.73, ivory],
      [4.68, 0.04, 0.04, -0.73, ivory],
    ],
    n,
  );
  lathe(
    m,
    P,
    [
      [-3.1, 1.45, 2.17, 2.45],
      [-2.3, 1.86, 2.63, 2.36, bone],
      [-1.2, 1.03, 2.81, 1.94, worn],
    ],
    n,
  );
  const mouth = P(3.47, 0, -3.45 - 0.36 * jaw);
  m.ball(mouth, [0.91, 2.24, 0.86 + 0.36 * jaw], pit, 6, 4);
  for (const s of sides) {
    const Q = (x, y, z) => H(x, y * s, z);
    const orbit = [
      [3.84, 0.42, 0.31],
      [3.47, 0.79, 0.74],
      [2.79, 2.84, 1],
      [1.89, 3.55, 0.35],
      [2.08, 3.4, -0.88],
      [2.93, 2.6, -1.64],
      [3.64, 1.1, -1.5],
      [3.78, 0.5, -0.79],
    ];
    const center = [2.18, 1.92, -0.32],
      back = Q(...center);
    const eye = orbit.map(([x, y, z]) => Q(x, y, z));
    for (let i = 0; i < 8; i++) m.tri(eye[i], eye[(i + 1) % 8], back, pit);
    const brow = orbit.map(([x, y, z]) => Q(x + 0.23, 1.92 + (y - 1.92) * 1.19, -0.31 + (z + 0.31) * 1.34));
    const outer = orbit.map(([x, y, z]) => Q(x - 0.78, 1.92 + (y - 1.92) * 1.4, -0.31 + (z + 0.31) * 1.51));
    m.surface([eye, brow, outer], (i, j) => (i === 0 && j < 3 ? ivory : bone));
    // Cheek arch and the ascending ramus of the lower jaw.
    m.rod(Q(2.71, 2.34, -1.9), Q(-0.8, 3.93, -1.12), 0.7, 0.42, bone, 5);
    m.rod(Q(-0.53, 3.24, -1.5), Q(0.31, 2.86, -4.15 - 0.51 * jaw), 0.53, 0.76, worn, 5);
    m.rod(Q(0.31, 2.86, -4.15 - 0.51 * jaw), Q(3.33, 1.38, -4.97 - 0.86 * jaw), 0.71, 0.58, bone, 5);
    m.tri(Q(4.13, 0, -0.65), Q(4.29, 0.89, -2.36), Q(4.35, 0, -2.55), pit);
    if (wraith || champion) m.tri(Q(3.74, 1.32, -0.51), Q(2.95, 2.42, -0.29), Q(3.28, 1.88, -0.74), '!71b39b');
    for (let k = 0; k < (m.fine ? 4 : 3); k++) {
      const y = (k + 0.51) * (m.fine ? 0.56 : 0.72),
        x = 4.21 - 0.26 * y * y;
      const h = -3.49 + 0.1 * (k % 3);
      m.rod(Q(x, y, -2.82), Q(x + 0.04, y, h), 0.37, 0.26, ivory, 4);
      if (m.fine) m.rod(Q(x - 0.23, y, -4.76 - 0.86 * jaw), Q(x - 0.08, y, h - 0.24 - 0.86 * jaw), 0.29, 0.25, bone, 4);
    }
  }
  m.rod(P(3.22, -1.56, -4.91 - 0.86 * jaw), P(3.22, 1.56, -4.91 - 0.86 * jaw), 0.71, 0.71, bone, 6);
  m.rod(P(3.51, 0, 1.26), P(4.04, 0, -0.87), 0.82, 0.41, bone, 6);
  if (champion) crest(m, H, 1.43);
  if (wraith) {
    // A deep cowl folded over the forehead with two trailing corners.
    const rows = [
      [-6.87, 0.05, 0.06, 1.18],
      [-4.27, 5.74, 6.51, 0.16],
      [0.2, 6.26, 7.8, 0.12],
      [3.62, 5.38, 7.11, -0.36],
      [4.17, 5.26, 6.86, -0.65],
    ].map(([x, w, h, d]) =>
      sequence(16, (a, j) => H(x + cos(3 * a) * 0.5, w * sin(a), cos(a) * h + d - (j === 5 || j === 11 ? 1.91 : 0))),
    );
    m.surface(rows, (i) => (i === 3 ? trim : shroud));
    for (const s of sides)
      m.face([H(4.45, 4.93 * s, -0.61), H(-5.72, 3.6 * s, -2), H(-4, 9 * s, -9.3), H(3.28, 10.36 * s, -11.34)], veil);
  }
}
function chest(m, T, wraith) {
  m.rod(T(-1.94, 0, -1), T(-3.26, 0, 20.53), 1.23, 1.71, worn, 7);
  for (let i = 0; i < 5; i++) {
    const z = 1.65 + 2.11 * i;
    m.rod(T(-1.99 - 0.15 * i, 0, z), T(-2.14 - 0.15 * i, 0, z + 1.53), 1.73, 1.65, bone, 6);
  }
  if (!wraith) {
    for (const s of sides) {
      const C = (x, y, z) => T(x, y * s, z);
      // Individual ribs turn from the thoracic spine to the sternum. The floating ribs stop short.
      for (let i = 0; i < 6; i++) {
        const z = 20.21 - i * 2.01,
          r = [5.13, 6.48, 7.15, 7.58, 7.21, 6.57][i];
        const curve = [
          [-3.3, 0.17, z, 0.58, 0.65],
          [-3.86, 0.62 * r, z - 0.61, 0.56, 0.81],
          [-1.64, r, z - 1.42, 0.62, 0.74],
          [1.12, r, z - 1.72, 0.65, 0.79],
          [4.19, 0.78 * r, z - 1.96, 0.58, 0.71],
          [5.39, 0.45 * r, z - 1.56, 0.51, 0.62],
          [5.79, 0.39, z - 1, 0.56, 0.69],
        ];
        if (i === 5) curve.splice(5);
        else if (i === 4) curve[6][2] -= 1.25;
        arc(m, C, curve, i % 2 ? bone : ivory, m.fine ? 6 : 4);
      }
      m.rod(C(-1.8, 0.58, 21.19), C(0.71, 8, 20.42), 0.66, 0.93, worn, 6);
      m.rod(C(4.06, 0.33, 20.42), C(2.31, 7.94, 21.32), 0.77, 0.99, bone, 6);
      m.face([C(-3.4, 1.4, 20.68), C(-1.31, 8.3, 20.11), C(-3.9, 5.1, 13.88)], bone);
    }
    m.rod(T(4.74, 0, 20.9), T(5.7, 0, 10), 1.38, 0.69, bone, 6);
  } else {
    lathe(
      m,
      T,
      [
        [-1, 5, 6, 0],
        [7.64, 3.88, 5.16, 0, veil],
        [15, 6.51, 7.48, 0, shroud],
        [21.31, 5, 10, 0.17, shroud],
        [23, 3.41, 4, 0.16, veil],
      ],
      12,
    );
    // Bronze funeral collar with a suspended jade stone. Three chevrons echo the bare ribs.
    for (const s of sides) {
      m.rod(T(3.94, 7.8 * s, 20.89), T(6.69, 0, 15.8), 0.54, 0.4, gold, 5);
      for (let i = 0; i < 3; i++) {
        const z = 17.87 - 2.57 * i;
        m.face(
          [
            T(6.89 - 0.73 * i, 0.36 * s, z - 3.23),
            T(5.92 - 0.66 * i, 4.61 * s, z - 1.21),
            T(0.3, 7.93 * s - i * 0.74 * s, z + 0.67),
            T(0.3, 7.93 * s - i * 0.74 * s, z - 0.22),
            T(5.92 - 0.66 * i, 4.61 * s, z - 2.42),
            T(6.89 - 0.73 * i, 0.36 * s, z - 3.71),
          ],
          i === 0 ? gold : trim,
        );
      }
    }
    m.rod(T(6.28, 0, 15.74), T(7.12, 0, 15.74), 2.14, 1.86, tarnish, 6);
    m.rod(T(7.09, 0, 15.74), T(7.77, 0, 15.74), 1.59, 0.48, jade, 6);
  }
  m.rod(T(-3, 0, 18.65), T(1.31, 0, 27.4), 1.88, 1.42, bone, 7);
}
function drape(m, T, clock, run, phase, down, wraith, champion) {
  const hem = (x, y, z) => {
    const point = T(x, y, z);
    point[2] = max(0.17, point[2]);
    return point;
  };
  const rows = sequence(5, (a, j) => {
    const k = j / 4;
    return sequence(18, (u, i) => {
      const fold = cos(i * 2.094);
      const swell = sin(u * 4 + k * 3 - clock * 3.58) + run * sin(phase - k * 2.71);
      const d = (wraith ? 31 : 15) + (i % 3 === 0 ? 4 : -0.67) + 1.86 * sin(i * 42);
      const h = 6.35 + k * 4.8 + fold * k * 1.72;
      const knee = run * max(0, cos(u)) * max(0, cos(phase) * sin(u) + 0.41 * sin(phase) * sin(u));
      return hem(
        -k * k * (3.7 + run * 8 + swell * 1.22) + h * 0.86 * cos(u) + k * 17.33 * knee,
        h * sin(u) + k * k * 1.23 * swell,
        3.57 - k * (d - 1.33 * swell - knee * 6.44) * (1 - 0.78 * down),
      );
    });
  });
  m.surface(rows, (i, j) => (wraith ? (j % 3 ? shroud : veil) : j % 3 ? verdigris : teal));
  lathe(
    m,
    T,
    [
      [0.07, 5.4, 6.87, 0],
      [0.57, 5.72, 7.02, 0, tarnish],
      [3.68, 5.48, 6.98, 0, strap],
      [4.32, 5.23, 6.67, 0, tarnish],
    ],
    10,
  );
  m.rod(T(5.31, 0, 2.16), T(6.12, 0, 2.16), 2.29, 2.04, champion ? gold : tarnish, 7);
  m.rod(T(6.08, 0, 2.16), T(6.41, 0, 2.16), 1.32, 1.1, champion || wraith ? jade : iron, 6);
  for (const s of sides) {
    const U = (a, z) => T(5.8 * cos(a), 7.26 * s * sin(a), z);
    for (let k = 1; k <= 3; k++) {
      const a = k * 0.56;
      m.face([U(a - 0.069, 0.64), U(a + 0.069, 0.64), U(a + 0.069, 3.71), U(a - 0.069, 3.71)], k === 2 ? hide : tarnish);
    }
  }
  lathe(
    m,
    T,
    [
      [19.67, 4.23, 6.92, 0.73],
      [21.25, 6.28, 7.36, 0.38, teal],
      [22.14, 6.11, 7.59, 0.28, verdigris],
      [23.76, 4.61, 5.14, 0, teal],
      [24.21, 3.16, 3.73, 0, trim],
    ],
    10,
  );
  for (const s of sides) {
    const panel = sequence(7, (_, i) => {
      const k = i / 6,
        wave = sin(clock * 4.27 - 5 * k + s) + run * sin(phase - k * 4.17);
      return sequence(5, (_, j) => {
        const v = 0.5 * (j - 2),
          length = wraith ? 48 : 30;
        return hem(
          -4.2 - k * (11 + 14 * run + wave * 2.4),
          s * (3.72 + 4.38 * v + k * (2.43 + wave * 2)),
          22.91 - 2.3 * v * v - k * (length + wave * 2.31 + 3.19 * sin(8 * j)) * (1 - 0.62 * down),
        );
      });
    });
    m.surface(panel, (i, j) => (wraith ? veil : j === 3 ? trim : teal), false);
  }
}
function leg(m, root, s, stride, phase, run, swing, down) {
  const cycle = phase + (s < 0 ? PI : 0),
    up = run * max(0, cos(cycle));
  const x = sin(cycle) * 14.31 * run - s * 5.3 * (1 - run) + swing * (s < 0 ? 6 : 1) + down * 7.5;
  const foot = [x, 6 * s, 2.34 + up * 9.11],
    hip = plus(root, stride * s * 1.15, 4.29 * s, 0.4);
  const reach = hypot(foot[0] - hip[0], foot[2] - hip[2]);
  const flex = sqrt(max(2, 16.89 ** 2 - (reach * 0.5) ** 2));
  const knee = plus(
    blend(hip, foot, 0.49),
    (flex * (hip[2] - foot[2])) / reach,
    1.31 * s + 6 * down * s,
    (flex * (foot[0] - hip[0])) / reach,
  );
  m.rod(hip, knee, 1.87, 1.42, bone, 7);
  m.ball(knee, [2.45, 2.31, 2.13], worn, 6, 4);
  m.rod(knee, foot, 1.72, 0.97, bone, 7);
  m.rod(plus(knee, -0.56, 1.71 * s, 0), plus(foot, -0.2, 1.37 * s, 0.2), 0.8, 0.56, worn, 5);
  const shin = (a, b, r, R, col) => m.rod(blend(knee, foot, a), blend(knee, foot, b), r, R, col, 7);
  shin(0.44, 0.82, 1.91, 2.16, wrap);
  shin(0.62, 0.71, 2.24, 2.18, strap);
  shin(0.79, 0.93, 2.24, 2.13, hide);
  const T = frame(foot, s * 0.16, 0.26 * up);
  lathe(
    m,
    T,
    [
      [-2.27, 3.98, 2.31, 1.83],
      [-1.6, 4.11, 2.41, 1.81, hide],
      [-0.5, 4.01, 2.22, 1.57, strap],
      [0.44, 2.31, 2.08, 0.3, hide],
      [1.63, 1.97, 2, 0.09, hide],
    ],
    8,
  );
}
function sword(m, P, champion) {
  const shade = champion ? gold : tarnish;
  const rows = [
    [-5, 0.49, 0.44],
    [-4.5, 1.35, 0.9],
    [-2.8, 0.66, 0.58],
    [4, 0.72, 0.58],
    [4.56, 0.91, 0.76],
    [5.21, 1.29, 1.16],
    [6.21, 0.86, 0.53],
    [7.41, 1.94, 0.68],
    [9.47, 1.51, 0.66],
    [27, 1.12, 0.45],
    [32, 0.033, 0.03],
  ].map(([z, d, w]) => [
    P(d, 0, z),
    P(0.73 * d, 0.48 * w, z),
    P(0, w, z),
    P(-0.72 * d, 0.5 * w, z),
    P(-d, 0, z),
    P(-0.72 * d, -0.5 * w, z),
    P(0, -w, z),
    P(0.69 * d, -0.5 * w, z),
  ]);
  m.surface(rows, (i, j) => (i === 2 ? hide : i < 6 ? shade : j === 1 || j === 2 || j === 5 || j === 6 ? steel : edge));
  for (const s of sides) {
    m.rod(P(0, 0, 5.1), P(s * 3.65, 0, 4.61), 0.86, 0.62, shade, 5);
    m.rod(P(s * 3.65, 0, 4.61), P(s * 5.81, 0, 6.04), 0.62, 0.11, gold, 5);
    m.tri(P(0, 0.74 * s, 17), P(-0.61, 0.68 * s, 8), P(0.61, 0.68 * s, 8), iron);
  }
  return P(0, 0, 32);
}
// Project the elbow guide into the plane normal to the arm. Both bones stay
// the same length when the hand whips across the body during a slash.
function reachArm(shoulder, target, s, windup) {
  const [x, y, z] = plus(target, -shoulder[0], -shoulder[1], -shoulder[2]);
  const length = hypot(x, y, z) || 0.0001;
  const hand = blend(shoulder, target, min(1, 23.24 / length));
  const px = -0.83,
    py = 0.91 * s,
    pz = -0.71 + windup;
  const proj = (px * x + py * y + pz * z) / (length * length);
  const u = px - x * proj,
    v = py - y * proj,
    w = pz - z * proj;
  const k = sqrt(11.7 ** 2 - min(23.24, length) ** 2 * 0.25) / (hypot(u, v, w) || 1);
  return { elbow: plus(blend(shoulder, hand, 0.5), u * k, v * k, w * k), hand };
}
function arm(m, T, s, shoulder, elbow, hand, rotation, wraith, champion) {
  m.rod(shoulder, elbow, 1.61, 1.17, bone, 6);
  m.ball(elbow, 1.87, worn, 6, 4);
  for (const k of sides) m.rod(plus(elbow, k * 0.79, 0, 0.3), plus(hand, 0, k * 0.89, 0), 0.76, 0.62, k > 0 ? bone : worn, 5);
  const cuff = (a, b, r, R, c) => m.rod(blend(elbow, hand, a), blend(elbow, hand, b), r, R, c, 7);
  cuff(0.09, 0.29, 2.27, 2.36, hide);
  cuff(0.28, 0.34, 2.62, 2.47, tarnish);
  cuff(0.34, 0.79, 2.43, 1.83, iron);
  cuff(0.77, 0.85, 2.06, 2.11, champion ? gold : tarnish);
  const Q = (x, y, z) => T(x, 9.06 * s + y * s, 20.21 + z);
  if (s < 0 || champion || wraith) {
    const fabric = wraith ? shroud : iron,
      rim = wraith ? trim : champion ? gold : tarnish;
    lathe(
      m,
      Q,
      [
        [-3.64, 3.21, 3.77, 0],
        [-3.12, 4.39, 4.62, 0, rim],
        [-2.56, 4.47, 4.77, 0, rim],
        [0.22, 4.08, 4.15, -0.16, fabric],
        [2.39, 2.91, 3.2, -0.24, fabric],
        [3.14, 0.97, 1.56, -0.39, fabric],
        [3.21, 0.12, 0.12, -0.43, rim],
      ],
      m.fine ? 13 : 8,
    );
    if (!wraith) {
      for (let i = 0; i < 5; i++) {
        const a = i * 0.6;
        m.rod(
          Q(4.12 * cos(a), 4.29 * sin(a), -1.73),
          Q(4.59 * cos(a), 4.79 * sin(a), -1.73),
          0.44,
          0.33,
          champion ? gold : steel,
          5,
        );
      }
    }
    if (champion) {
      m.rod(Q(-1, 2, 1), Q(-3.1, 5, 6), 1.38, 0.04, gold, 6);
      m.rod(Q(1.32, 2.51, 1), Q(2.82, 4.41, 4.11), 0.91, 0.04, gold, 6);
    }
  } else {
    m.ball(shoulder, 2.51, bone, 6, 4);
    m.rod(blend(shoulder, elbow, 0.22), blend(shoulder, elbow, 0.36), 1.99, 1.79, wrap, 7);
  }
  m.ball(hand, [1.78, 1.58, 1.93], worn, 6, 4);
  for (let j = 0; j < 4; j++) {
    const a = rotation(0.27, 1.22 * s, j * 0.81 - 1.33),
      b = rotation(1.66, 0.79 * s, j * 0.77 - 1.31);
    const c = rotation(1.12 + (s < 0 ? 0.61 : 0), -0.54 * s, j * 0.75 - 1.18);
    m.rod(a, b, 0.48, 0.42, bone, 4);
    m.rod(b, c, 0.41, 0.33, ivory, 4);
  }
}
export function revenant(
  m,
  { time = 0, phase = 0, run = 0, attack = -1, hit = 0, down = 0, champion = false, wraith = false } = {},
) {
  run *= 1 - down;
  hit *= 1 - down;
  const stride = run * sin(phase),
    breath = sin(time * 2.48);
  const load = ease(attack, 0, 0.145),
    cut = ease(attack, 0.14, 0.347),
    relax = 1 - ease(attack, 0.365, 0.65);
  const swing = load * relax * (1 - down),
    windup = swing * (1 - cut),
    advance = sin(cut * PI) * swing;
  const hover = wraith ? 4.16 + 1.73 * sin(time * 2.7) : 0;
  const root = [
    advance * 4.26 - hit * 3,
    1.37 * stride,
    33.36 + hover + breath * 0.34 + run * (0.3 - 1.45 * cos(phase * 2)) - swing * 1.72 - down * 22,
  ];
  const turn = -0.14 + stride * 0.22 + swing * (0.88 - 1.61 * cut);
  const lean = 0.066 + run * 0.17 + advance * 0.16 + hit * -0.26 + down * 0.97;
  const T = frame(root, turn, lean);
  const H = frame(
    T(1.93, 0, 28.94),
    0.12 + turn * 0.21 + 0.049 * sin(time * 1.76),
    0.032 + lean * 0.21 + 0.041 * breath + windup * -0.11,
  );
  const jaw = 0.08 + 0.12 * (1 + sin(time * 2.12)) + 0.87 * swing;
  if (!wraith) for (const s of sides) leg(m, root, s, stride, phase, run, advance, down);
  chest(m, T, wraith);
  drape(m, T, time, run, phase, down, wraith, champion);
  skull(m, H, jaw, champion, wraith);
  let tip, palm;
  const line = frame(root, 0, 0);
  for (const s of sides) {
    const rest = plus(root, 7.38 - 6.42 * s * stride + (wraith ? 3.14 : 0), s * 12.93, 3.24 + 2.46 * s + run * 2);
    const target =
      s > 0
        ? line(1.14 + cut * 18.47 + 10.79 * sin(cut * PI), 18.45 - 25.76 * cut, 26.62 - 22.86 * cut)
        : line(9.52 - 14.56 * cut, -12.74, 13.65 - 9.14 * cut);
    const aim = blend(blend(rest, target, swing), line(16.38, s * 10, -5.15), down);
    const shoulder = T(-0.03, 9.2 * s, 19.87);
    const { elbow, hand } = reachArm(shoulder, aim, s, windup);
    const pitch = (0.94 + stride * 0.33 + 0.081 * breath) * (1 - swing) + (-0.98 + cut * 3.38) * swing;
    const rotation = frame(hand, 0.11 + swing * (0.58 - 1.34 * cut), pitch * (1 - down) + 1.55 * down);
    arm(m, T, s, shoulder, elbow, hand, rotation, wraith, champion);
    if (s > 0) {
      tip = sword(m, rotation, champion);
      palm = hand;
    }
  }
  return { tip, palm, head: H(0, 0, 0) };
}
