// The Salt Sepulchre. Local coordinates are forward, right, up.
// All cloth seams, fittings and jewellery ride the same frames as the skeleton.
const { sin, cos, PI, sqrt, abs, max, min } = Math,
  TAU = 2 * PI;
const wool = 'c243638',
  pine = 'c32514f',
  felt = 'c152428',
  seam = 'c557168',
  braid = 'caa8857',
  shade = '#0e1517',
  leather = 'l48342c',
  strap = 'l291e1b',
  oak = 'w563829',
  bark = 'w38271f',
  brass = 'ma97843',
  bronze = 'm6c492e',
  edge = 'pdbb575',
  patina = 'm417268',
  ivory = 'bc5b494',
  bone = 'b9b896e',
  tooth = 'be6d6b3',
  jade = 'g37aa8d',
  light = '!94edd2',
  skin = 'sd3b69f',
  flush = 'sb68e78',
  hollow = 's855e52',
  silver = '#acaba2',
  ash = '#777575',
  soot = '#484745';
const points = (n, f) => Array.from({ length: n }, (_, i) => f(i, i / (n - 1)));
const add = (a, b, t = 1) => [a[0] + b[0] * t, a[1] + b[1] * t, a[2] + b[2] * t];
const sub = (a, b) => add(a, b, -1);
const mix = (a, b, t) => add(a, sub(b, a), t);
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const unit = (a) => {
  const k = 1 / (Math.hypot(...a) || 1);
  return [a[0] * k, a[1] * k, a[2] * k];
};
const X = [1, 0, 0],
  Y = [0, 1, 0],
  Z = [0, 0, 1];
function ease(t) {
  t = max(0, min(t, 1));
  return t * t * (3 - 2 * t);
}
function spline(keys, t) {
  const i = min(keys.length - 2, Math.floor(t)),
    s = t - i,
    a = keys[max(i - 1, 0)],
    b = keys[i],
    c = keys[i + 1],
    d = keys[min(i + 2, keys.length - 1)];
  return b.map(
    (v, j) => v + 0.5 * s * (c[j] - a[j] + s * (2 * a[j] - 5 * v + 4 * c[j] - d[j] + s * (3 * (v - c[j]) + d[j] - a[j]))),
  );
}
// Varying-radius loft. Parallel transport keeps horns and pleats from twisting around sharp turns.
function tools(m) {
  const n = m.fine ? 16 : 9;
  function ring(anchor, rx, ry, count = n) {
    return points(count, (i) => add(add(anchor, rx, cos((TAU * i) / count)), ry, sin((TAU * i) / count)));
  }
  function turn(frame, keys, dye, count = n) {
    m.surface(
      keys.map(([z, d, w, x = 0]) => points(count, (i) => frame(x + d * cos((i * TAU) / count), w * sin((i * TAU) / count), z))),
      dye,
    );
  }
  function curl(keys, dye, sides = 6, detail = 2, axis = Y, ratio = 1) {
    sides = m.fine ? sides : max(3, Math.ceil(sides * 0.62));
    const path = points((keys.length - 1) * (m.fine ? detail : 1) + 1, (_, t) => spline(keys, t * (keys.length - 1)));
    let right = axis;
    m.surface(
      path.map(([x, y, z, r], i) => {
        const dir = unit(sub(path[min(path.length - 1, i + 1)], path[max(0, i - 1)]));
        let up = cross(dir, right);
        if (Math.hypot(...up) < 0.03) up = cross(dir, abs(dir[0]) < 0.9 ? X : Z);
        up = unit(up);
        right = cross(up, dir);
        r = max(0.009, r);
        return ring(
          [x, y, z],
          right.map((v) => v * r * ratio),
          up.map((v) => v * r),
          sides,
        );
      }),
      dye,
    );
  }
  const curve = (F, rows, ...opts) =>
    curl(
      rows.map(([x, y, z, r]) => [...F(x, y, z), r]),
      ...opts,
    );
  const ball = (p, r, c) => m.ball(p, r, c, m.fine ? 8 : 5, m.fine ? 5 : 3);
  const rod = (a, b, r, c, s = r) => m.rod(a, b, r, s, c, m.fine ? 6 : 4);
  return { m, turn, curve, curl, rod, ball, n };
}
function visage(u, F, time, cast, down, bearded = true) {
  const { m, turn, curve, ball } = u;
  // Layered, slightly peaked cowl with a deep return on its opening.
  const rim = [
    [-9, -1, 0.06, 0.06],
    [-7, 0, 4.9, 5],
    [-4, 0, 6.8, 7.5],
    [-0.8, 0.15, 6.9, 8.4],
    [1.6, 0.45, 6.6, 8.1],
    [2.65, 0.65, 6.3, 7.45],
    [3.1, 0.7, 6.2, 7.1],
    [3.42, 0.65, 6.1, 6.95],
    [3.5, 0.58, 5.85, 6.75],
    [3.32, 0.45, 5.52, 6.4],
    [2, 0.4, 5.3, 6.16],
    [-1, 0, 4.9, 5.8],
    [-4, 0, 0.1, 0.1],
  ];
  const count = m.fine ? 32 : 18;
  m.surface(
    rim.map(([x, z, w, h], i) =>
      points(count, (j) => {
        const a = (j * TAU) / count,
          s = sin(a),
          c = cos(a),
          f = 1 + 0.035 * sin(a * 7 + 0.3 * x) + 0.019 * cos(a * 12);
        return F(
          x + (i > 3 ? 2.24 : 0.38) * c + max(0, c) ** 16 * 1.72,
          s * w * f,
          z + h * c * f + max(0, c) ** 20 * 0.98 - (i > 4 ? max(0, c) * 1.27 : 0),
        );
      }),
    ),
    (i) => [felt, wool, wool, pine, pine, felt, braid, pine, seam, felt, shade, shade][i],
  );
  // Elongated temples, hollow cheeks, protruding lower lip, cheekbone and deep-set eyes.
  turn(
    F,
    [
      [-5.6, 0.4, 0.8, 2.35],
      [-5.25, 1.74, 1.65, 2],
      [-4.4, 3.1, 2.9, 0.97],
      [-2.5, 3.95, 3.53, 0.15],
      [-1.9, 4, 3.82, 0.25],
      [-0.86, 4.21, 4.3, 0.05],
      [0.11, 3.88, 4.14],
      [1, 4.38, 4.14],
      [2.8, 4.32, 4.12],
      [4.4, 3.2, 3.55],
      [5.48, 0.25, 0.25],
    ],
    (i) => (i > 7 ? hollow : i === 7 ? flush : skin),
    m.fine ? 24 : 12,
  );
  turn(
    F,
    [
      [-2.37, 0.12, 0.22, 4.54],
      [-1.91, 0.93, 0.76, 4.48],
      [-1.42, 0.87, 0.61, 4.6],
      [-0.12, 0.68, 0.45, 4.08],
      [1.2, 0.5, 0.65, 3.98],
    ],
    skin,
    9,
  );
  for (const s of [-1, 1]) {
    const P = (x, y, z) => F(x, s * y, z);
    curve(
      P,
      [
        [3.85, 0.48, -0.68, 0.03],
        [3.67, 1.88, -1.22, 0.36],
        [3.24, 2.65, -0.98, 0.55],
        [2.52, 3.22, -0.62, 0.21],
      ],
      flush,
      7,
    );
    curve(
      P,
      [
        [4, 0.45, 0.24, 0.07],
        [3.91, 1.3, 0.16, 0.68],
        [3.63, 2.2, 0.32, 0.59],
        [2.61, 3.2, 0.57, 0.05],
      ],
      hollow,
      8,
    );
    curve(
      P,
      [
        [4.4, 0.49, 0.06, 0.015],
        [4.45, 1.3, 0.01, 0.38],
        [4.24, 2, 0.11, 0.4],
        [3.64, 2.96, 0.34, 0.02],
      ],
      shade,
      8,
    );
    const shut = down > 0.52 || (!cast && sin(time * 2.26 + 0.41) > 0.998);
    if (!shut) ball(P(4.73, 1.51, 0.02), [0.24, 0.31, 0.235], light);
    curve(
      P,
      [
        [4.48, 0.22, 0.72, 0.22],
        [4.38, 0.87, 0.79, 0.45],
        [3.88, 2.05, 1.14, 0.47],
        [2.71, 3.24, 0.89, 0.06],
      ],
      skin,
      8,
    );
    curve(
      P,
      [
        [4.7, 0.38, 0.65, 0.07],
        [4.65, 0.96, 0.75, 0.24],
        [4.12, 2.17, 1.16, 0.27],
        [2.6, 3.56, 1, 0.02],
      ],
      soot,
      6,
    );
    curve(
      P,
      [
        [4.3, 0.05, -3.17, 0.09],
        [4.15, 0.97, -3.16, 0.1],
        [3.64, 1.83, -3.46, 0.03],
      ],
      strap,
      5,
    );
    if (bearded)
      curve(
        P,
        [
          [4.33, 0.04, -2.63, 0.13],
          [4.34, 1.06, -2.79, 0.35],
          [3.92, 1.75, -3.14, 0.27],
          [3.56, 2.13, -4.58, 0.025],
        ],
        silver,
        6,
      );
    if (m.fine) {
      curve(
        P,
        [
          [4.42, 0.24, 1.44, 0.02],
          [4.41, 0.74, 1.77, 0.068],
          [4.01, 1.83, 1.98, 0.044],
          [3.88, 2.22, 1.92, 0.01],
        ],
        hollow,
        4,
      );
      curve(
        P,
        [
          [4.24, 0.33, 2.34, 0.02],
          [4.27, 0.74, 2.45, 0.047],
          [3.85, 2.1, 2.54, 0.03],
        ],
        hollow,
        4,
      );
      ball(P(4.62, 0.6, -1.93), [0.49, 0.38, 0.28], flush);
      ball(P(4.97, 0.57, -2.05), [0.15, 0.18, 0.1], strap);
      for (let i = 0; i < 2; i++)
        curve(
          P,
          [
            [4.18, 0.75, -0.57 - i * 0.28, 0.025],
            [4.03, 1.63, -0.64 - i * 0.28, 0.062],
            [3.4, 2.74, -0.23 - i * 0.21, 0.015],
          ],
          hollow,
          4,
          1,
        );
      curve(
        P,
        [
          [4.62, 0.93, -1.98, 0.025],
          [4.03, 1.81, -2.61, 0.092],
          [3.46, 2.33, -3.55, 0.022],
        ],
        hollow,
        4,
      );
    }
    // Temple locks, sideburns and forked beard.
    for (let i = 0; i < (m.fine ? 4 : 2); i++) {
      const y = 4 + i * 0.34;
      curve(
        P,
        [
          [2.29, y - 1.24, 4.17, 0.94],
          [2.42 - i * 0.7, y, 1.67, 0.85],
          [1.97 - i * 0.67, y + 0.31, -1.92, 0.8],
          [2.42 - i * 1.04, y - 0.06, -5.6, 0.69],
          [1.31 - i * 1.24 + sin(time * 3 + i) * 0.39, y + 0.64, -8.4 - i * 0.72, 0.03],
        ],
        i % 2 ? ash : silver,
        7,
      );
    }
    if (!bearded) continue;
    for (let j = 0; j < (m.fine ? 6 : 3); j++) {
      const k = j / (m.fine ? 5 : 2);
      curve(
        P,
        [
          [3.91 - k * 2.12, k * 3.58, -3.66 + 2 * k, 0.35],
          [3.57 - 1.1 * k, k * 3.22, -4.43, 0.9],
          [3.82 - k * 0.72, k * 2.26 + 0.29, -6.24, 0.78],
          [3.63 - 1.24 * k, k * 1.55 + 0.43, -9.96 + k * 3 + 0.59 * sin(18 * k), 0.02],
        ],
        j % 3 ? ash : silver,
        6,
      );
    }
  }
}

// A marsh ibex skull bound to a root of bog oak. The little votive hangs in world space.
function crook(u, grip, angle, bank, time, sway) {
  const { m, curve, turn, ball, rod } = u;
  const d = [sin(angle) * cos(bank), sin(bank), cos(angle) * cos(bank)],
    f = [cos(angle), 0, -sin(angle)],
    r = cross(d, f);
  const S = (x, y, z) => add(add(add(grip, d, z), f, x), r, y);
  const base = -min(42, (grip[2] - 0.82) / max(0.02, d[2]));
  const trunk = [
    [0, 0, base, 0.18],
    [0.15, 0, base + 1, 0.93],
    [0.18, 0, base + 3, 0.96],
    [-0.29, -0.38, base * 0.65, 0.76],
    [0.32, 0.12, base * 0.36, 0.97],
    [0, 0, -4, 0.85],
    [0, 0, 4, 0.89],
    [0.36, -0.25, 8, 1.04],
    [-0.82, 0.13, 13, 1.22],
    [-1, 0.27, 19, 1.34],
    [-3, 0.34, 22, 1.62],
    [-3, 0.45, 27, 1.49],
    [-4.2, 0.31, 32, 1.51],
    [-2, 0.59, 36.3, 1.28],
    [1, 0.35, 37.4, 0.96],
    [4, 0.26, 36.76, 0.51],
    [6, -0.16, 34.77, 0.065],
  ];
  curve(S, trunk, (i, j) => (i < (m.fine ? 4 : 2) ? bronze : j % 4 === 0 ? bark : oak), 10);
  curve(
    S,
    [
      [0, 0, 10, 0.6],
      [0, 1.05, 15, 0.88],
      [1, 1, 19, 0.96],
      [1.76, 1.23, 21, 0.58],
      [4.2, 1.66, 23.6, 0.04],
    ],
    bark,
    7,
  );
  curve(
    S,
    [
      [-1, 0, 19, 0.77],
      [-3.1, -0.5, 21, 0.83],
      [-5, -0.54, 23, 0.68],
      [-6.26, -0.64, 23.64, 0.36],
      [-7.88, -0.14, 27.07, 0.04],
    ],
    oak,
    7,
  );
  if (m.fine)
    for (let i = 0; i < 3; i++)
      curve(
        S,
        trunk
          .slice(7, -2)
          .map(([x, y, z, w], j) => [x + w * 0.93 * cos(i * 2 + j * 1.24), y + w * 0.9 * sin(i * 2 + j * 1.24), z, 0.22]),
        i === 2 ? 'w886044' : bark,
        5,
        3,
      );
  for (const z of [-5, 4, 16.3, 18.3]) {
    const k = z > 10 ? 1.58 : 1.1,
      x = z > 10 ? -0.97 : 0;
    rod(S(x, 0, z), S(x, 0, z + 0.77), k, z === 16.3 ? patina : brass, k + 0.08);
  }
  rod(S(0, 0, -4.8), S(0, 0, 4.1), 1.04, strap);
  if (m.fine)
    curve(
      S,
      points(35, (i, t) => [1.03 * sin(t * TAU * 5), 1.03 * cos(t * TAU * 5), -4.68 + t * 8.82, 0.133]),
      leather,
      4,
      1,
    );
  // Maxilla and cranium are separate from the flared zygomatic arches.
  const B = (x, y, z) => S(1 + x, 0.26 + y, 27.53 + z);
  turn(
    B,
    [
      [-5.94, 0.28, 0.63, 3.12],
      [-5.18, 1.14, 1.44, 2.79],
      [-3.04, 1.7, 1.51, 2.21],
      [-1.71, 1.93, 1.71, 1.79],
      [-0.51, 2.67, 2.75, 0.96],
      [0.64, 3.05, 3.41, 0.39],
      [1.95, 3.12, 3.49, 0.03],
      [3.17, 2.71, 3.29, -0.24],
      [4.12, 1.73, 2.33, -0.31],
      [4.63, 0.18, 0.19, -0.62],
    ],
    (i, j) => (i < 2 ? bone : ivory),
  );
  for (const s of [-1, 1]) {
    const K = (x, y, z) => B(x, s * y, z);
    curve(
      K,
      [
        [1.69, 1.36, -1.42, 0.3],
        [1.82, 3.31, -0.48, 0.68],
        [1.8, 3.81, 0.98, 0.68],
        [1.32, 3.44, 2.51, 0.42],
      ],
      bone,
      7,
    );
    curve(
      K,
      [
        [2.84, 0.66, 0.12, 0.09],
        [2.86, 1.52, 0.35, 0.68],
        [2.58, 2.34, 0.51, 1.05],
        [2.11, 3.18, 0.56, 0.72],
        [1.84, 3.91, 0.73, 0.09],
      ],
      shade,
      9,
    );
    curve(
      K,
      [
        [3.07, 1, -0.25, 0.15],
        [2.89, 1.48, -0.42, 0.31],
        [2.43, 2.59, -0.61, 0.32],
        [1.89, 3.62, -0.42, 0.15],
      ],
      ivory,
      6,
    );
    curve(
      K,
      [
        [3.12, 0.36, 0.69, 0.23],
        [3.22, 1.51, 1.41, 0.63],
        [2.66, 2.77, 1.94, 0.71],
        [1.61, 4.16, 1.89, 0.27],
      ],
      tooth,
      7,
    );
    curve(
      K,
      [
        [3.92, 0.48, -2.5, 0.08],
        [3.98, 0.72, -3.82, 0.42],
        [4, 0.53, -5.27, 0.11],
      ],
      shade,
      6,
    );
    curve(
      K,
      [
        [4, 0.2, -2.5, 0.26],
        [4.21, 0.18, -4.7, 0.21],
        [4.37, 0.31, -5.66, 0.036],
      ],
      tooth,
      6,
    );
    // Striated horns curl out, then turn back to meet the light.
    const horns = [
      [-0.35, 2.54, 2.13, 1.84],
      [-0.95, 4.53, 3.43, 1.74],
      [-1.43, 6.57, 3.22, 1.48],
      [-1.66, 8.19, 2.88, 1.12],
      [-1.77, 9.29, 4.25, 0.91],
      [-1.26, 9.77, 6.31, 0.68],
      [0.39, 9.34, 8.13, 0.41],
      [1.72, 8, 9.67, 0.038],
    ];
    curve(
      K,
      horns,
      (i, j) => (i === (m.fine ? 5 : 1) ? brass : i < (m.fine ? 8 : 3) ? bark : i < (m.fine ? 17 : 6) ? bone : ivory),
      10,
      3,
      X,
    );
    if (m.fine) {
      for (const t of [0.47, 0.76, 1.08, 1.37, 2.13, 2.36, 2.62, 2.87, 3.27, 3.59, 4.15, 4.44]) {
        const [x, y, z, w] = spline(horns, t);
        rod(K(x, y, z), K(...spline(horns, t + 0.061)), w * 1.065, t === 3.59 ? brass : 'w705543', w * 1.045);
      }
      for (let j = 0; j < 4; j++)
        rod(K(2.3 + j * 0.42, 1.14, -4.7), K(2.28 + j * 0.42, 1.22, -5.97 - j * 0.075), 0.23, tooth, 0.17);
    }
  }
  const anchor = B(-1.48, 8.29, 2.04),
    bob = [sin(3.57 * time) * 0.16 + sway * 0.13, cos(2.71 * time) * 0.12, -1];
  const pendant = (z) => {
    const p = add(anchor, bob, z);
    p[2] = max(0.64, p[2]);
    return p;
  };
  rod(anchor, pendant(6), 0.09, bronze);
  for (let i = 1; i < 4; i++) ball(pendant(1.5 * i), 0.31, i === 2 ? patina : brass);
  rod(pendant(5.7), pendant(6.88), 0.06, edge, 1.15);
  rod(pendant(6.88), pendant(9.71), 1.12, jade, 0.06);
  if (m.fine) rod(pendant(9.66), pendant(12.18), 0.41, felt, 0.08);
  return B(1.6, 0, 3.66);
}

export {
  oak,
  TAU,
  wool,
  pine,
  felt,
  seam,
  braid,
  leather,
  strap,
  brass,
  bronze,
  edge,
  patina,
  ivory,
  bone,
  tooth,
  jade,
  skin,
  flush,
  points,
  add,
  sub,
  mix,
  cross,
  unit,
  X,
  Y,
  Z,
  ease,
  tools,
  visage,
  crook,
};
