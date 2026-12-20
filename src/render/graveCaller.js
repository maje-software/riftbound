// The Necromancer's articulated robes and casting poses.
import { wardrobe, lineage, tails, plant, pauldrons } from './lineage.js';
import {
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
} from './graveCraft.js';
const { sin, cos, PI, sqrt, abs, max, min } = Math;
// Footfalls pass under a split skirt. Each gore follows its hip and clears the corresponding knee.
function lower(u, L, stride, step, run, time, down, p) {
  const { m, turn, curl } = u,
    legs = [];
  for (const s of [-1, 1]) {
    const ankle = [s * (11.3 * stride - 3.34) - 1.7 - 19 * down, s * (5.25 + 2 * down), 3.76 + 7 * max(0, s * step) * run];
    if (p.hero) plant(ankle, s, { ...p, down: 0 });
    const knee = [6 + 4.9 * s * stride + 8.8 * down + 2.2 * run, s * 5.65, 19 + 4.4 * max(0, s * step) * run - 15 * down];
    if (p.hero) {
      knee[1] += 0.52 * (ankle[1] - s * 5.25);
      knee[0] += 4.3 * (p.riding ? 1 : 0) - 4 * (p.flight || 0);
    }
    const hip = L(0, s * 4, 1);
    legs.push([ankle, knee, hip]);
    const boot = (x, y, z) => add(ankle, [x - 0.21 * y * s, y + 0.21 * x * s, z]);
    turn(
      boot,
      [
        [-3.73, 4.88, 2.04, 1.54],
        [-3.21, 5.67, 2.42, 1.67],
        [-2.59, 5.61, 2.5, 1.73],
        [-2.16, 5.49, 2.46, 1.74],
        [-1.16, 5.33, 2.45, 1.72],
        [0.73, 4.27, 2.27, 1.09],
        [1.45, 2.84, 2.11, 0.39],
        [3.07, 2.36, 2.29],
      ],
      (i) => [strap, strap, bronze, leather, leather, leather, strap][i],
    );
    const leg = (t, w) => [...mix(ankle, knee, t), w];
    curl(
      [
        leg(0, 2.39),
        leg(0.19, 2.5),
        leg(0.61, 3.29),
        leg(0.73, 3.4),
        leg(0.78, 3.53),
        leg(0.83, 3.24),
        leg(0.96, 3.1),
        [...knee, 3.28],
        [...mix(knee, hip, 0.51), 3.86],
        [...hip, 4.07],
      ],
      (i) => [leather, leather, strap, brass, strap, strap, felt, felt, felt][i],
      11,
      1,
    );
  }
  // Inner wool, a separate lined outer train and a narrow painted scapular.
  const steps = m.fine ? 15 : 9;
  function skirt(layer, count, lo, hi) {
    const rows = points(steps, (j, t) =>
      points(count, (i, v) => {
        const a = lo + (hi - lo) * v,
          c = cos(a),
          s = sin(a);
        const wind = sin(3 * time - 6 * t + 2 * s),
          flutter = sin(2.7 * time - 4.2 * t + 4 * s);
        const wave = (0.13 + 0.75 * t) * (sin(11 * a + 1.1 * t) + 0.49 * sin(17 * a - 1.21 * t));
        const extra = layer === 1 ? 1.67 : layer === 2 ? 2.23 : 0;
        const length =
          layer === 1
            ? 33 + 1.5 * sin(4 * a) + 1.01 * wind
            : layer === 2
              ? 29 - 5 * abs(2 * v - 1) + 1.3 * wind
              : 30 + 2.12 * sin(a * 3 + 0.47);
        const gust = run * 8.3 + 1.46 * wind;
        let x = c * (6 + extra + t * 7.72 + wave);
        x += c * t * abs(stride) * 6.53 * (c > 0 ? 0.65 : 1.37);
        x += t * t * (min(0, c - 0.23) * (gust + 4.47) + 2.3 * flutter);
        x += down * t * 5 * c;
        let y = s * (8.4 + extra + t * 6.33 + wave) + t * t * (2.2 * wind + run * 2 * flutter);
        let h =
          1.47 -
          length * t +
          t * t * (run * 6.85 + min(0, c) * -gust * 0.56 + 2.8 * wind) +
          (layer === 1 ? 0.83 * sin(18 * a) * t * t : 0);
        const p = L(x, y, h);
        p[2] = max(0.79 + 0.72 * t + 0.66 * wave, p[2] + down * t * 1.33);
        // Resolve the folds against each leg in a horizontal slice.
        for (const [ankle, knee, hip] of legs) {
          const z = p[2],
            a = z < knee[2] ? ankle : knee,
            b = z < knee[2] ? knee : hip;
          const q = mix(a, b, ease((z - a[2]) / max(0.01, b[2] - a[2])));
          const delta = p[1] - q[1],
            radius = 4.38 + extra * 0.44;
          if (abs(delta) < radius) {
            const disp = sqrt(radius * radius - delta * delta);
            const x = c > 0 ? max(p[0], q[0] + disp) : min(p[0], q[0] - disp);
            p[0] += (x - p[0]) * ease(t * 5) * (1 - down);
          }
        }
        return p;
      }),
    );
    m.surface(
      rows,
      (i, j) => {
        const trim = i === steps - 3 || j === 0 || j === count - 2;
        return layer === 0 ? felt : trim ? (i === steps - 3 || layer === 2 ? braid : seam) : layer === 1 ? wool : pine;
      },
      !layer,
    );
    if (layer === 2) {
      for (let j = 2; j < steps - 4; j += 3) {
        const k = (count - 1) / 2,
          offset = (p) => add(p, [0.18, 0, 0]);
        for (const s of [-1, 1]) {
          curl(
            [
              [...offset(rows[j - 1][k]), 0.073],
              [...offset(rows[j][k + 2 * s]), 0.16],
              [...offset(rows[j + 2][k]), 0.06],
            ],
            braid,
            4,
            1,
          );
        }
      }
    }
  }
  skirt(0, m.fine ? 36 : 19, 0, TAU * (m.fine ? 35 / 36 : 18 / 19));
  skirt(1, m.fine ? 42 : 24, 0.69, TAU - 0.69);
  skirt(2, m.fine ? 11 : 7, -0.38, 0.38);
}

function shroud(u, T, time, run, down, cast, p) {
  const { m, n, turn, curve, curl, ball } = u;
  turn(
    T,
    [
      [-2, 5.7, 7.66],
      [1, 6.25, 8.45],
      [5, 5.95, 7.34],
      [11, 6.44, 7.86],
      [16, 7.25, 9.31],
      [20.7, 7.19, 10.49],
      [22.58, 5.89, 9.24],
      [24.45, 4.6, 5.8],
      [28, 3.52, 3.46],
    ],
    wool,
    n + 4,
  );
  // Ribbed cuirass over boiled leather, with a brass sternum and broken ribs.
  turn(
    T,
    [
      [5.86, 6.3, 7.65],
      [6.29, 6.41, 7.66],
      [9.74, 6.75, 8.19],
      [15.91, 7.76, 9.56],
      [19.88, 7.56, 10.29],
      [21.21, 6.44, 9.56],
    ],
    (i) => [bronze, strap, leather, strap, bronze][i],
    n + 4,
  );
  for (const s of [-1, 1]) {
    const B = (x, y, z) => T(x, s * y, z);
    for (let j = 0; j < 4; j++) {
      const z = 18.7 - j * 2.95;
      curve(
        B,
        [
          [7.84 - j * 0.33, 1.08, z - 0.4, 0.26],
          [7.6 - j * 0.31, 2.65, z - 0.2, 0.76],
          [6.69 - j * 0.3, 5.1, z + 0.7, 0.83],
          [4.86 - j * 0.24, 7.6 - j * 0.39, z + 1.08, 0.67],
          [1.34, 9.91 - j * 0.44, z + 1.88, 0.29],
          [-2, 9.35 - j * 0.42, z + 3, 0.075],
        ],
        j === 3 ? bone : ivory,
        8,
        2,
        Z,
        1.18,
      );
      if (m.fine)
        curve(
          B,
          [
            [7.92 - j * 0.33, 1.02, z - 0.22, 0.14],
            [7.82 - j * 0.3, 2.82, z + 0.05, 0.16],
            [6.83 - j * 0.3, 5.11, z + 0.96, 0.09],
          ],
          tooth,
          4,
        );
    }
    curve(
      B,
      [
        [7.08, 0.08, 6.01, 0.14],
        [7.7, 1.16, 9.09, 0.36],
        [8.03, 1.38, 14.6, 0.55],
        [8.32, 1.28, 18.52, 0.61],
        [8.44, 0.3, 21.18, 0.23],
      ],
      brass,
      7,
    );
  }
  curve(
    T,
    [
      [6.22, 0, 6.4, 0.2],
      [6.98, 0, 11, 1.17],
      [7.31, 0, 15.81, 1.36],
      [7.81, 0, 20.22, 1.69],
    ],
    patina,
    9,
  );
  // Girdle, buckle and belt pouches.
  turn(
    T,
    [
      [1.05, 7.7, 9.93],
      [1.53, 7.84, 10],
      [3.97, 7.89, 10],
      [4.32, 7.72, 9.73],
      [4.66, 6.26, 7.42],
    ],
    (i) => [bronze, strap, brass, leather][i],
    n + 6,
  );
  for (const s of [-1, 1]) {
    const B = (x, y, z) => T(x, s * y, z);
    curve(
      B,
      [
        [8.18, 0, 5.56, 0.31],
        [8.32, 2.17, 4.21, 0.53],
        [8.32, 2.87, 2.69, 0.48],
        [8.27, 1.23, 1.02, 0.41],
        [8.16, 0, -0.54, 0.22],
      ],
      brass,
      7,
    );
    ball(B(7.33, 4.63, 2.84), 0.46, edge);
  }
  ball(T(8.16, 0, 2.79), 1.46, bronze);
  ball(T(8.74, 0, 2.79), 1.04, jade);
  if (p.hero) {
    // Nine prayer beads and a hollow reliquary move with the waist. During a rite
    // the amber links lift in a wave towards the right hand.
    const link = (q) => {
      const sway = sin(time * 3.61 - q * 3.71) + run * 1.81 * sin(p.phase - q);
      const loop = sin(q * PI);
      return T(
        8.36 - 3.88 * q * q + loop * (1.36 + 1.31 * cast + 0.42 * sway),
        -0.52 - 9.22 * q - 1.23 * loop,
        2.89 - loop * (5.28 + 0.79 * sway - 4.22 * cast),
      );
    };
    let last = link(0);
    for (let i = 1; i <= 10; i++) {
      const k = link(i / 10);
      u.rod(last, k, 0.21, bronze);
      if (i < 10) ball(k, i % 2 ? 0.63 : 0.47, i % 2 ? bone : brass);
      last = k;
    }
    const base = link(0.5);
    const end = add(base, [0.21 + 1.33 * cast, 0.41 * sin(2.37 * time) + run * 0.94, -5.83 + 1.91 * cast]);
    const mid = mix(base, end, 0.53);
    u.rod(base, mid, 0.24, edge, 1.67);
    u.rod(mid, end, 1.68, bronze, 0.09);
    ball(add(mid, [0.91, -0.51, 0]), 0.93, cast > 0.63 ? '!94edd2' : jade);
  }
  const pouch = (x, y, z) => T(5.71 + x, 7.82 + y, z);
  turn(
    pouch,
    [
      [-3.9, 0.13, 0.18],
      [-3.32, 1.9, 2.21],
      [-0.77, 2.36, 2.39],
      [1.24, 1.83, 2.11],
      [1.64, 1.97, 2.28],
      [2.56, 1.03, 1.29],
      [2.86, 0.02, 0.08],
    ],
    (i) => (i === 3 ? bronze : i < 3 ? leather : strap),
  );
  ball(pouch(1.78, 1.18, 0.41), 0.43, brass);
  // Folded drape. Front edges tuck behind the gorget. Back streams off both shoulders.
  const rows = m.fine ? 18 : 11,
    cols = m.fine ? 43 : 25;
  const cloak = points(rows, (j, t) =>
    points(cols, (i, v) => {
      const a = 1.42 + v * (TAU - 2.84),
        c = cos(a),
        s = sin(a),
        r = abs(2 * v - 1);
      const wave = sin(13 * a + t * 2 + sin(time * 1.68 - t * 5)) + 0.54 * sin(21 * a - t * 2);
      const drift = sin(time * 2.21 - 6 * t + 2 * s) + 0.67 * cos(5 * s - 3.82 * t + time * 1.39);
      const width = 10.34 + 4.78 * t + 6.51 * t * t + 0.76 * wave;
      const length = 44.3 + 4 * sin(3 * a) - 10 * r ** 6 - 1.5 * wave - 4 * run;
      const x = c * width - t * (5.66 + 4 * run) - t * t * (4.4 + 9 * run + 2.57 * drift + 3 * cast);
      const y = s * (width + 1.86) + t * t * (5.83 * drift + 4.2);
      const p = T(x, y, 21.84 - length * t + t * t * (2.47 * drift + 3.53 * cast));
      p[2] = max(0.51 + t * t + 0.39 * wave, p[2] - t * t * (down * 42 + 5.1 * run + 3));
      return p;
    }),
  );
  m.surface(
    cloak,
    (i, j) => (j === 1 || j === cols - 3 || i === rows - 3 ? braid : j === 0 || j === cols - 2 || i === rows - 2 ? felt : wool),
    false,
  );
  if (m.fine) {
    for (const col of [3, cols - 4])
      curl(
        cloak.map((r) => [...r[col], 0.136]),
        seam,
        4,
        1,
        X,
      );
    // Embroidered seal on the back. Its stitches follow the fold vertices.
    const C = (i, j, r = 0.172) => [...add(cloak[i][(cols - 1) / 2 + j], [-0.21, 0, 0.07]), r];
    for (const s of [-1, 1]) {
      curl(
        [C(2, 0, 0.04), C(3, 2 * s), C(4, 4 * s), C(5, 4 * s), C(6, 4 * s), C(8, 2 * s), C(10, s), C(12, 0, 0.04)],
        braid,
        5,
        1,
        X,
      );
      curl([C(7, 0, 0.04), C(6, s), C(5, 2 * s), C(4, 2 * s), C(3, s, 0.04)], seam, 5, 1, X);
    }
    curl([C(4, 0, 0.04), C(6, 0, 0.33), C(10, 0, 0.04)], braid, 5, 1, X);
  }
  // Standing collar and mantle, edged in old gold.
  const bands = [
    [15.56, 10.03, 14.73],
    [16.37, 10.25, 14.94],
    [16.86, 10.14, 14.81],
    [18.43, 10.2, 14.62],
    [21.53, 9.62, 13.71],
    [23.27, 8.76, 11.81],
    [24.18, 8.5, 10.37],
    [25.06, 8.46, 9.34],
    [26.18, 8.33, 8.81],
    [26.81, 8.47, 8.77],
    [27.28, 8.13, 8.15],
    [27.24, 5.95, 6.39],
    [25.55, 3.58, 3.8],
  ];
  const count = m.fine ? 36 : 20;
  m.surface(
    bands.map(([z, x, y], j) =>
      points(count, (i) => {
        const a = (i * TAU) / count,
          c = cos(a),
          s = sin(a),
          r = 1 + 0.026 * sin(9 * a + 1.2 * j);
        return T(
          x * c * r - 0.78,
          y * s * r,
          z + c * 3.25 * (1 - min(1, j / 6)) - max(0, c) * max(0, j - 5) * 0.56 + sin(5 * a + 0.4 * j) * 0.51,
        );
      }),
    ),
    (i) => [felt, braid, pine, pine, wool, felt, pine, wool, seam, pine, felt, felt][i],
  );
  // Hooked scapulae, forward tips echo the incisor shape of the reliquary.
  for (const s of [-1, 1]) {
    const B = (x, y, z) => T(x, y * s, z);
    curve(
      B,
      [
        [7.94, 1.63, 20.41, 0.31],
        [7.86, 5.44, 21.86, 0.84],
        [5.63, 9.83, 22.3, 1.25],
        [1.22, 12.55, 22.7, 1.4],
        [-2.73, 13.74, 23.89, 0.79],
        [-7.29, 14.14, 27.36, 0.048],
      ],
      bone,
      9,
    );
    for (let i = 0; i < 3; i++) {
      const y = 8.52 + i * 2.23;
      curve(
        B,
        [
          [6.47 - 2 * i, y, 21.21, 0.43],
          [5.17 - 2 * i, y + 0.86, 22.87, 1.22],
          [2.23 - 2 * i, y + 1.24, 24.45, 1.07],
          [-0.18 - 2 * i, y + 1.8, 26.41 + i * 0.91, 0.55],
          [-1.37 - 2 * i, y + 2.83, 27.41 + i * 1.42, 0.03],
        ],
        (j) => (j === (m.fine ? 3 : 1) ? brass : j < 2 ? bone : ivory),
        8,
      );
    }
    ball(B(7.82, 5.36, 21.54), 0.69, brass);
  }
  ball(T(8.8, 0, 19.32), 2.41, bronze);
  ball(T(9.43, 0, 19.32), 1.96, edge);
  ball(T(10.09, 0, 19.32), 1.56, jade);
}

function sleeve(u, shoulder, elbow, wrist, right, time, cast) {
  const { curl, rod, ball, m } = u;
  const d = unit(sub(wrist, elbow)),
    r = unit(cross(d, Y));
  const arm = (a, b, t, w) => [...mix(a, b, t), w];
  const fore = (t, w) => arm(elbow, wrist, t, w);
  curl(
    [
      arm(shoulder, elbow, 0, 3.63),
      arm(shoulder, elbow, 0.36, 3.57),
      arm(shoulder, elbow, 0.63, 3.76),
      arm(shoulder, elbow, 0.72, 3.26),
      arm(shoulder, elbow, 0.77, 3.57),
      arm(shoulder, elbow, 0.85, 3.44),
      arm(shoulder, elbow, 1, 3.45),
      fore(0.19, 3.42),
      fore(0.29, 3.36),
      fore(0.33, 3.06),
      fore(0.36, 2.82),
      fore(0.46, 2.87),
      fore(0.74, 2.29),
      fore(0.81, 2.48),
      fore(0.85, 2.58),
      fore(0.89, 2.45),
      fore(0.97, 2.3),
      fore(1, 1.85),
    ],
    (i) =>
      [pine, wool, pine, wool, seam, wool, pine, pine, braid, felt, bronze, leather, strap, brass, patina, bronze, leather][i],
    m.fine ? 12 : 9,
    1,
  );
  for (const t of [0.52, 0.67]) {
    const z = mix(elbow, wrist, t);
    rod(z, add(z, d, 0.57), t < 0.6 ? 2.81 : 2.53, strap);
    ball(add(z, r, -2.53), 0.42, brass);
  }
  if (!right) {
    const tail = points(m.fine ? 12 : 7, (i, t) =>
      points(6, (j, s) => {
        const p = add(arm(elbow, wrist, 0.18 + 0.15 * s, 0), d, 0.56 * sin(8 * t));
        p[0] -= t * (8 + 3.36 * sin(1.58 * time - 4 * t));
        p[1] += 4.1 * (s - 0.81) + t * 3.83 * sin(2.86 * time - 6.34 * t);
        p[2] = max(0.43, p[2] - t * (23.16 - 5.3 * s - 2.58 * cast));
        return p;
      }),
    );
    m.surface(tail, (i, j) => (j === 0 || j === 4 ? braid : pine), false);
  }
}
function clasp(u, G, angle) {
  const { curve, ball } = u;
  const P = (x, y, z) => add(G, [x * cos(angle) + z * sin(angle), y, z * cos(angle) - x * sin(angle)]);
  ball(P(-1.43, -0.57, 0.06), [1.42, 1.57, 2.54], leather);
  for (let j = 0; j < 4; j++) {
    const z = 1.65 - j * 1.08;
    curve(
      P,
      [
        [-1.64, -0.41, z, 0.59],
        [-1.39, 1.02, z, 0.63],
        [0.06, 1.6, z, 0.59],
        [1.32, 0.81, z - 0.07, 0.52],
        [1.38, -0.26, z - 0.17, 0.37],
        [1.23, -0.41, z - 0.24, 0.09],
      ],
      j === 1 ? bronze : flush,
      7,
    );
  }
  curve(
    P,
    [
      [-1.79, -1.05, 0.55, 0.76],
      [-0.43, -1.63, 1.41, 0.72],
      [0.98, -1.42, 1.62, 0.59],
      [1.26, -0.83, 1.18, 0.22],
    ],
    skin,
    7,
  );
}
function beckon(u, G, elbow, open, pull, time) {
  const { curl, rod } = u;
  const f = unit(sub(G, elbow)),
    r = unit(cross(Z, f)),
    h = cross(f, r);
  const P = (x, y, z) => add(add(add(G, f, x), r, y), h, z);
  curl(
    [
      [...P(-5, 0, 0), 1.69],
      [...P(-3.15, 0, 0), 1.3],
      [...P(-1, 0, 0), 1.22],
      [...P(0.42, 0, 0), 0.83],
      [...P(1.23, 0, 0), 0.3],
    ],
    (i) => (i < 1 ? leather : flush),
    9,
    1,
    r,
    1.77,
  );
  for (let i = 0; i < 4; i++) {
    const s = (i - 1.5) * 1.16,
      w = 1 - abs(i - 1.3) * 0.12;
    const a = sin(time * 2.41 + i) * 0.064 + 0.41 + 0.63 * open + pull * 0.3 - i * 0.24;
    const k = 0.88 - 0.68 * open + pull * 0.24 + 0.18 * i;
    const A = P(0.54, s, 0.09);
    const step = (p, x, l) => add(add(add(p, f, l * w * cos(x)), h, l * w * sin(x)), r, s * (0.06 + 0.23 * open));
    const B = step(A, a, 2),
      C = step(B, a + k, 1.53),
      D = step(C, a + k * 1.84, 1.29);
    curl(
      [
        [...A, 0.68 * w],
        [...B, 0.61 * w],
        [...C, 0.47 * w],
        [...D, 0.31 * w],
        [...step(D, a + k * 1.89, 0.35), 0.04],
      ],
      skin,
      7,
    );
    if (i === 1 || i === 3) rod(mix(A, B, 0.3), mix(A, B, 0.6), 0.71 * w, i === 1 ? brass : bronze);
    if (u.m.fine) rod(add(C, h, -0.24), add(D, h, -0.26), 0.28 * w, bone, 0.1);
  }
  curl(
    [
      [...P(-2.38, 1, 0.15), 0.82],
      [...P(-1.64, 2.34, 0.26), 0.79],
      [...P(-0.31, 3.63, 0.81), 0.69],
      [...P(0.91, 3.66, 1.75), 0.31],
      [...P(1.03, 3.54, 1.98), 0.045],
    ],
    skin,
    7,
  );
}

// Analytic two-link bend with an outward pole. The hand is always attached to the crook.
function bend(a, b, pole) {
  const d = unit(sub(b, a)),
    axis = unit(cross(d, pole));
  const elbow = add(mix(a, b, 0.52), cross(axis, d), sqrt(max(0.81, 14.7 ** 2 - Math.hypot(...sub(b, a)) ** 2 * 0.25)));
  elbow[2] = max(3.67, elbow[2]);
  return elbow;
}
export function graveCaller(m, p) {
  const { time = 0, phase = 0, run: motion = 0, attack = -1, slot = 0, guard = 0, hit = 0, down = 0 } = p;
  m = wardrobe(m, p);
  const u = tools(m),
    alive = 1 - down,
    run = motion * alive * (1 - 0.92 * guard),
    step = cos(phase),
    stride = sin(phase) * run;
  const breath = sin(time * 2.29) * alive;
  const release = slot ? 0.46 : 0.3,
    t = attack / release;
  const recover = ease((attack - release) / (slot ? 0.53 : 0.46));
  const cast = ease(t * 1.75) * (1 - recover) * alive;
  const throwNow = ease((t - 0.52) / 0.48) * (1 - recover) * alive;
  const power = cast - throwNow;
  const lift = slot === 2 || slot === 5 ? throwNow : slot === 1 ? power : 0;
  const pull = slot === 3 ? throwNow : slot === 4 ? cast : 0;
  const reach = slot === 3 ? power : slot === 0 || slot === 1 ? throwNow : 0;
  const rite = slot === 5 ? cast : 0;
  const pact = slot === 4 ? cast : 0;
  const brace = guard * alive;
  // The crook and the open hand counterbalance each other. Its weight lags
  // behind a turn, then catches up on the beat of the summoning gesture.
  const wake = (p.trailing || 0) * 0.6,
    gaze = p.look || 0;
  const call = sin(time * 13.5) * rite;
  const recoil = attack >= release ? sin(PI * recover) * alive : 0;
  const height =
    35.34 +
    rite * 2.6 +
    1.5 * call -
    1.94 * recoil +
    0.63 * breath -
    run * (2.35 - 1.39 * cos(phase * 2)) -
    6.42 * brace -
    1.32 * power -
    25.53 * down;
  const sway = 0.94 * stride + 2.33 * brace;
  const L = (x, y, z) => [x, y + sway, height + z];
  const pitch =
    0.12 +
    0.16 * run +
    0.22 * (p.dash || 0) +
    0.09 * (p.flight || 0) +
    0.24 * brace +
    0.14 * reach -
    0.11 * power -
    0.16 * lift -
    0.071 * rite +
    0.13 * pact -
    0.18 * hit * alive +
    1.21 * down;
  const turn = 0.11 * wake - 0.17 * pull + 0.13 * recoil + 0.15 * stride - 0.19 * power + 0.24 * reach - 0.22 * brace;
  const T = (x, y, z) => {
    const a = x * cos(pitch) + z * sin(pitch);
    return L(a * cos(turn) - y * sin(turn), y * cos(turn) + a * sin(turn), z * cos(pitch) - x * sin(pitch));
  };
  const head = T(1.53, 0, 31.24 + 0.36 * breath);
  const nod =
    0.029 * breath + 0.14 * power - 0.27 * lift - 0.21 * rite + 0.32 * pact - 0.11 * hit * alive + 0.04 * reach + 1.1 * down;
  const look = 0.19 + gaze * 0.36 - 0.16 * reach - 0.062 * stride + 0.07 * sin(0.91 * time) * alive;
  const F = (x, y, z) => {
    const a = x * cos(nod) + z * sin(nod);
    return add(head, [a * cos(look) - y * sin(look), a * sin(look) + y * cos(look), z * cos(nod) - x * sin(nod)]);
  };
  lower(u, L, stride, step, run, time, down, p);
  pauldrons(m, T, p);
  tails(m, T, p);
  shroud(u, T, time, run, down, cast, p);
  visage(u, F, time, cast, down, p.hero?.bodyId !== 'female');
  lineage(m, F, p, 5.1);
  const grip = L(
    -3.88 - 5.38 * stride + 5.2 * run + 6.7 * lift + 2.5 * reach + 7.2 * brace + 17 * down + 7.2 * pact - 2.6 * rite,
    20.73 + 1.53 * lift - 2.54 * down - 1.5 * pact + 1.96 * run,
    8.11 + 0.34 * breath + 2.56 * run + 11.79 * lift + 3.42 * power + 2.23 * rite + 8 * pact + 5.43 * brace - 10.74 * down,
  );
  const angle =
    -0.064 +
    0.042 * sin(time * 1.29) * alive +
    0.19 * run -
    0.094 * lift -
    0.28 * rite +
    0.11 * reach -
    0.061 * power +
    0.19 * brace -
    1.426 * down;
  const bank = 0.125 + 0.116 * wake - 0.11 * recoil + 0.061 * lift + 0.04 * stride + 0.19 * down - 0.09 * rite;
  const tip = crook(u, grip, angle, bank, time, stride);
  const shoulder = T(0, 10.84, 20),
    elbow = bend(shoulder, grip, [-0.52, 0.66, -1]);
  sleeve(u, shoulder, elbow, mix(elbow, grip, 0.91), true, time, cast);
  u.rod(mix(elbow, grip, 0.76), grip, 1.64, strap, 1.42);
  clasp(u, grip, angle);
  const palm = L(
    17 +
      4.46 * stride +
      14 * reach +
      1.8 * recoil +
      3.1 * lift -
      4.32 * power -
      4 * pull +
      1.21 * brace +
      7 * down -
      8.4 * rite +
      4.5 * pact,
    -14.71 + 8.1 * reach + 8.4 * pull - 5.6 * lift + 2.3 * run - 7.6 * rite + 9.6 * pact,
    9.81 +
      0.96 * breath +
      4.06 * run +
      10.17 * reach +
      20.16 * lift +
      6.12 * rite +
      2.82 * call +
      5.1 * pact +
      7.24 * power +
      6.43 * pull +
      12.33 * brace -
      12.31 * down -
      7.8 * (slot === 1 ? reach : 0),
  );
  palm[2] += (p.fall || 0) * 23;
  palm[1] -= (p.fall || 0) * 12;
  const left = T(0, -10.46, 20.23),
    joint = bend(left, palm, [-0.28, -0.74, -1]);
  sleeve(u, left, joint, add(palm, unit(sub(joint, palm)), 3.7), false, time, cast);
  beckon(u, palm, joint, cast + 0.39 * brace, pull, time);
  return { tip, palm, head };
}
