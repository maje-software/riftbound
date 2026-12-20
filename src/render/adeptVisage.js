// Faces, hairstyles, painted markings and ancestry silhouettes for the three adept rigs.
import { points, TAU } from './graveCraft.js';
const { abs, sin, cos, max } = Math;
const sides = [-1, 1],
  bone = 'be9d7ba',
  umber = 'l3b2826';
const color = (kind, hex) => kind + hex.slice(1);

export function tail(u, v) {
  const { race, L, skin, t, run, step, down, metal } = v;
  if (race !== 'dreadborn' && race !== 'vulpin') return;
  const fox = race === 'vulpin',
    sway = 4 * sin(3 * t) + 2.6 * step,
    lift = run * 8 + 3 * sin(4.42 * t);
  const K = (x, y, z) => {
    const q = L(x, y, z);
    q[2] = max(2, q[2] + down * 8);
    return q;
  };
  if (fox) {
    u.curve(
      K,
      [
        [-4, -2, -1, 1.7],
        [-12, -3, -8, 3.76],
        [-18, -4 + sway * 0.39, -16 + lift * 0.32, 5.62],
        [-27, -6 + sway, -16 + lift * 0.69, 6.04],
        [-34, -7 + sway, -10 + lift, 4.45],
        [-37, -8 + sway, -6 + lift, 2.72],
        [-40, -7 + sway, -5 + lift, 0.11],
      ],
      (i, j) => (i >= (u.m.fine ? 8 : 4) ? bone : color('c', skin)),
      14,
    );
  } else {
    u.curve(
      K,
      [
        [-6, 2, 0.83, 1.64],
        [-13, 4, -7, 1.43],
        [-19, 8, -18 + lift * 0.4, 1.15],
        [-29, 8 + sway, -17 + lift, 1.03],
        [-33, 6 + sway, -9 + lift, 0.91],
        [-34, 5 + sway, -6 + lift, 0.86],
      ],
      color('s', skin),
      8,
    );
    u.rod(K(-33, 6 + sway, -9 + lift), K(-34, 5 + sway, -6 + lift), 1.13, metal);
    u.rod(K(-34, 5 + sway, -6 + lift), K(-35, 4 + sway, -4 + lift), 0.85, umber, 2.19);
    u.rod(K(-35, 4 + sway, -4 + lift), K(-34, 3 + sway, lift + 2), 2.19, umber, 0.12);
  }
}

function ears(u, v, F, skin, hair) {
  const { curve, ball, rod, m } = u;
  const { race, metal, gem } = v;
  for (const s of sides) {
    const K = (x, y, z) => F(x, s * y, z);
    switch (race) {
      case 'vulpin': {
        // Dark tips, cream inner ear and a smaller tuft running down the cheek.
        curve(
          K,
          [
            [-0.61, 3.69, 3.06, 1.76],
            [-0.8, 4.59, 5.21, 2.19],
            [-0.63, 5.83, 8.18, 1.46],
            [-0.11, 6.11, 11.23, 0.1],
          ],
          (i) => (i >= (m.fine ? 4 : 2) ? umber : skin),
          10,
          2,
          [1, 0, 0],
          0.67,
        );
        curve(
          K,
          [
            [0.62, 4.32, 4.59, 0.98],
            [0.6, 5.04, 6.37, 1.03],
            [0.31, 5.91, 9.62, 0.04],
          ],
          bone,
          7,
        );
        curve(
          K,
          [
            [2.69, 2.56, -1.64, 1.25],
            [1.89, 4.66, -2.32, 1.38],
            [0.21, 6.36, -3.41, 0.09],
          ],
          bone,
          6,
        );
        break;
      }
      case 'tidekin': {
        const rays = [
          K(-0.93, 4.27, 1.66),
          K(-5.03, 9.89, 6.45),
          K(-3.7, 8.47, 2.65),
          K(-5.27, 10.83, 2.22),
          K(-3.82, 8.07, -0.43),
          K(-4.31, 8.76, -1.65),
          K(-1.02, 4.33, -2.38),
        ];
        const base = K(0.15, 4.47, -0.18);
        for (let j = 1; j < rays.length; j++) {
          m.tri(base, rays[j - 1], rays[j], j % 2 ? skin : hair);
          if (j % 2) rod(base, rays[j], 0.48, skin, 0.07);
        }
        break;
      }
      case 'sylvan':
        curve(
          K,
          [
            [0, 4.31, -0.97, 0.98],
            [-0.18, 5.74, 0.13, 1.53],
            [-1.19, 8.18, 1.59, 0.95],
            [-3.43, 12.58, 3.87, 0.06],
          ],
          skin,
          10,
          2,
          [1, 0, 0],
          0.52,
        );
        curve(
          K,
          [
            [0.54, 5.17, -0.22, 0.57],
            [0.22, 6.34, 0.65, 0.53],
            [-1.43, 9.27, 2.06, 0.1],
          ],
          's956852',
          6,
        );
        break;
      case 'stonekin': {
        ball(K(-0.51, 4.37, -0.19), [1.27, 1.08, 1.91], skin);
        for (let j = 0; j < 3; j++) {
          rod(
            K(0.47, 4.44, -0.77 + j * 1.31),
            K(-0.14, 7.51 - 0.31 * j, 0.23 + j * 1.53),
            1.08,
            j === 1 ? metal : 'g7c8593',
            0.13,
          );
        }
        break;
      }
      case 'dreadborn': {
        const horn = [
          [-0.32, 4.13, 2.57, 2.08],
          [-0.49, 6.9, 3.98, 2.21],
          [-1.6, 8.93, 6.16, 1.84],
          [-2.1, 8.91, 8.71, 1.35],
          [-1.08, 7.65, 11.54, 0.8],
          [0.64, 7.31, 13.31, 0.09],
        ];
        curve(K, horn, (i) => (i === (m.fine ? 3 : 1) ? metal : i >= (m.fine ? 8 : 4) ? bone : 'b503739'), 12);
        break;
      }
      default:
        ball(K(0.01, 4.51, -0.47), [1.23, 1.05, 1.81], skin);
    }
    if (s === -1 || v.female) {
      rod(K(0.23, 4.94, -1.53), K(0.43, 5.11, -3.21), 0.2, metal);
      ball(K(0.43, 5.11, -3.21), 0.62, gem);
    }
  }
}

function hairdo(u, v, F, hair) {
  const { m, turn, curve, ball } = u;
  const { cut, female, t, run, step, race, metal } = v;
  const fan = cut === 3,
    short = cut === 4,
    sway = 1.42 * sin(3 * t) + 1.23 * step,
    plait = cut === 1,
    bun = cut === 2,
    swept = cut === 0;
  // Crown and distinct side locks. Taper the fringe above the eyebrows to keep the face visible.
  turn(
    F,
    [
      [-1.37, 2.02, 4.11, -2.64],
      [0.8, 3.66, 5.1, -1.55],
      [2.76, 5.06, 5.16, -0.46],
      [4.48, 4.6, 4.64, -0.35],
      [5.9, 3.52, 3.52, -0.53],
      [6.58, 1.63, 1.63, -0.77],
      [6.65, 0.18, 0.18, -0.8],
    ],
    hair,
  );
  for (const s of sides) {
    const K = (x, y, z) => F(x, y * s, z);
    const length = short ? 5.2 : female ? 9.22 : 4.36;
    // Long loose sidelocks sweep across the clasp and clear the neck on a turn.
    if (female && (swept || plait || bun)) {
      const gust = sway * 0.48 + v.lag,
        back = run * 2.38 + v.flight * 1.97;
      curve(
        K,
        [
          [1.44, 3.12, 3.81, 1.31],
          [2.98, 3.92, 1.76, 1.18],
          [2.55, 4.96, -1.13, 1.05],
          [3.99 - back * 0.31, 5.74 + gust * 0.17, -4.31, 0.92],
          [5.81 - back * 0.52, 5.32 + gust * 0.48, -8.13, 0.81],
          [6.3 - back, 4.64 + gust, -10.34 - run, 0.11],
        ],
        hair,
        8,
      );
      u.rod(K(4.52 - back * 0.4, 5.65 + gust * 0.26, -5.43), K(4.94 - back * 0.42, 5.53 + gust * 0.31, -6.05), 1.01, metal, 0.96);
    }
    if (!fan)
      curve(
        K,
        [
          [2.76, 2.15, 3.57, 1.54],
          [1.88, 3.85, 2.39, 1.49],
          [1.49, 4.48, 0.38, 1.08],
          [0.8 - run, 4.82, -(female ? 4.03 : 2.52), 0.12],
        ],
        hair,
        8,
      );
    if (!bun && !plait)
      curve(
        K,
        [
          [-1.71, 2.89, 3.91, 1.72],
          [-3.16, 3.3, 1.39, 2.28],
          [-4.27, 3.05, -2.51, 2.13],
          [-4.63 - 2 * run, 3.8 + s * 0.39 * sway, -length, 0.42],
        ],
        hair,
        8,
      );
  }
  const covered = v.rangerHood || (v.equip.head && !v.red);
  if (bun && !covered) {
    turn(
      (x, y, z) => F(x - 1.77, y, z + 6.27),
      [
        [0, 1.9, 2.4],
        [0.84, 2.4, 2.75],
        [1.72, 3.16, 3.36],
        [3.27, 3.05, 3.08],
        [4.3, 1.85, 2.4],
        [4.67, 0.11, 0.11],
      ],
      (i) => (i === 0 ? metal : hair),
    );
  } else if (fan && !covered) {
    for (let i = 0; i < 6; i++) {
      const a = i * 0.46;
      curve(
        F,
        [
          [3.41 * cos(a), 0, 3.68 + sin(a), 1.69],
          [2.01 - 1.27 * i, 0, 7.51 - 0.23 * i, 1.41],
          [0.85 - 1.61 * i, 0, 9.33 - 0.43 * i, 0.09],
        ],
        hair,
        7,
      );
    }
  } else if (plait) {
    const P = (i, s) => [-4.31 - 0.37 * i - run * i * 0.53, s * 0.83 + sway * i * 0.23, 1.51 - 1.72 * i + run * i * 0.29];
    for (const s of sides)
      curve(
        F,
        points(12, (i) => [...P(i, s * cos(i * 2.03)), i === 11 ? 0.2 : 1.48 - 0.062 * i]),
        hair,
        7,
        1,
      );
    ball(F(...P(9, 0)), [1.15, 1.42, 0.75], metal);
  } else if (swept && !covered) {
    for (let j = -1; j <= 1; j++)
      curve(
        F,
        [
          [3.11, 1.71 * j, 3.3, 1.37],
          [2, 1.57 * j, 5.73, 1.87],
          [-1.64, 1.9 * j, 6.43, 1.44],
          [-6.37, 1.96 * j, 5.32 + 0.73 * j, 0.06],
        ],
        hair,
        8,
      );
  }
  if (!female && race === 'human' && !v.rogue && !short) {
    // Trimmed jawline framing the mouth, with two separate moustache tips.
    for (const s of sides) {
      const K = (x, y, z) => F(x, s * y, z);
      curve(
        K,
        [
          [1.01, 4.24, -1.64, 0.38],
          [1.07, 3.78, -3.76, 0.72],
          [1.99, 2.54, -5.14, 0.89],
          [2.68, 0.12, -5.42, 1.01],
        ],
        hair,
        7,
      );
      curve(
        K,
        [
          [4.71, 0.09, -2.61, 0.35],
          [4.49, 1.51, -2.98, 0.53],
          [3.61, 2.64, -4.71, 0.23],
        ],
        hair,
        7,
      );
    }
  }
  if (!female && race === 'stonekin') {
    for (let j = -1; j <= 1; j++) {
      curve(
        F,
        [
          [3.63, j * 2.13, -3.89, 1.83],
          [4.64, 2.25 * j, -6.29, 2.09],
          [5.47 + run * 0.47, 1.54 * j, -10.73 + j * j, 1.47],
          [5.35, 1.1 * j, -12.32 + 2 * j * j, 0.31],
        ],
        hair,
        8,
      );
    }
  }
}

function face(u, v, F, skin, hair) {
  const { female, race, rogue, t, mark, eye, trim, down } = v,
    k = female ? 0.88 : 1,
    fox = race === 'vulpin',
    jaw = fox ? 1.9 : female ? 2.1 : 3.23,
    { turn, curve, ball, rod } = u;
  turn(
    F,
    [
      [-5.83, 0.24, 0.59, 2.25],
      [-5.51, 1.41, jaw * 0.63, 1.91],
      [-4.61, 2.91, jaw, 1.35],
      [-2.87, 3.87, 3.81, 0.62],
      [-1.63, 4.71, 4.59, 0.2],
      [-0.72, 4.64, 4.74, 0.08],
      [0.15, 4.43, 4.62],
      [1.17, 4.76, 4.64, 0.03],
      [3.19, 4.23, 4.41],
      [4.43, 3.6, 3.77],
      [5.65, 0.01, 0.08],
    ],
    skin,
    u.m.fine ? 22 : 13,
  );
  const closed = down > 0.6 || sin(t * 1.74 - 0.915) > 0.9982;
  for (const s of sides) {
    const K = (x, y, z) => F(x, s * y, z);
    curve(
      K,
      [
        [4.65, 0.61, 0.72, 0.23],
        [4.52, 1.38, 0.99, 0.54 * k],
        [3.72, 2.96, 1.45, 0.52 * k],
        [2.86, 3.84, 1.34, 0.11],
      ],
      hair,
      8,
    );
    if (!closed) {
      ball(K(4.15, 1.83, -0.08), [0.56, 1.22, 0.68], '#27212a');
      ball(K(4.34, 1.81, -0.12), [0.52, 0.95, 0.55], bone);
      ball(K(4.66, 1.69, -0.05), [0.33, 0.52, 0.58], color('g', eye));
      if (u.m.fine) {
        ball(K(4.88, 1.68, -0.11), [0.19, 0.27, 0.39], '#1e1522');
        ball(K(5.02, 1.48, 0.13), 0.14, '!fff2e4');
      }
    } else rod(K(4.64, 0.95, -0.09), K(3.93, 2.78, -0.1), 0.13, hair);
    if (mark === 1 || mark === 4) {
      for (let j = 0; j < (mark === 1 ? 1 : 3); j++)
        rod(K(4.56 - j * 0.04, 1.73, -1.21 - j * 0.57), K(3.05, 3.58, -0.45 - j * 0.65), mark === 1 ? 0.39 : 0.2, trim, 0.07);
    } else if (mark === 2) {
      for (let j = 0; j < 3; j++) ball(K(4.43 - 0.23 * j, 1.87 + 0.53 * j, -1.35 - 0.24 * (j % 2)), 0.25, '!fbd187');
    } else if (mark === 3) {
      rod(K(4.77, 0.51 * s, 2.12), K(4.74, 1.14, 1.74), 0.2, v.rim, 0.07);
    }
  }
  if (fox) {
    for (const s of sides) ball(F(5.15, s, -2.45), [2.22, 1.63, 1.63], bone);
    ball(F(7.11, 0, -1.96), [1.33, 1.42, 0.88], umber);
  } else {
    curve(
      F,
      [
        [4.16, 0, 0.86, 0.64],
        [4.67, 0, -0.43, 0.58 * k],
        [5.23, 0, -1.51, 0.75 * k],
        [5.03, 0, -1.96, 0.42],
      ],
      skin,
      9,
    );
    if (!rogue)
      curve(
        F,
        [
          [3.92, -1.51, -3.16, 0.1],
          [4.46, 0, -3.23, 0.32],
          [3.92, 1.51, -3.16, 0.1],
        ],
        female ? 's8e413d' : 's733e36',
        7,
      );
  }
}
// Headgear sits above the ears. Uncovered heads retain their actual hair and face markings.
function headwear(u, v, F) {
  const { red, rogue, cloth, coat, dark, trim, metal, gem, rim, flare, t } = v;
  const { turn, curve, ball } = u;
  if (rogue) {
    const mask = points(5, (i, q) =>
      points(15, (_, k) => {
        const a = (k - 0.5) * 3.71;
        return F(
          0.36 + (v.race === 'vulpin' ? 8.21 : 5.41) * cos(a) * (1 - 0.29 * q * q),
          5.1 * sin(a) * (1 - 0.22 * q * q),
          -1.22 + 0.57 * cos(a * 1.64) - q * (5.76 + cos(a * 2)),
        );
      }),
    );
    u.m.surface(mask, (i) => (i === 0 ? cloth : dark), false);
  }
  if (!v.equip.head) return;
  if (red) {
    turn(
      F,
      [
        [2.21, 5.2, 5.47],
        [2.7, 5.52, 5.67],
        [3.69, 5.4, 5.65],
        [4.03, 5.27, 5.46],
      ],
      (i) => (i === 1 ? cloth : metal),
    );
    for (let j = -2; j <= 2; j++) {
      const x = 5.39 * cos(0.49 * j),
        y = 5.6 * sin(0.49 * j),
        z = 9.69 - 1.5 * abs(j);
      u.rod(F(x, y, 3.26), F(x, y * 1.21, z), 1.21, rim, 0.11);
    }
    ball(F(5.27, 0, 3.45), [0.79, 1.33, 1.61], flare);
  } else if (!rogue) {
    const brim = points(5, (j, f) =>
      points(u.m.fine ? 29 : 16, (_, k) => {
        const a = k * TAU,
          r = 5.22 + 5.41 * f;
        return F(r * cos(a) - 1.07 * f, r * sin(a), 3.51 - f + 0.73 * sin(3 * a) * f + 0.5 * f ** 3);
      }),
    );
    u.m.surface(brim, (i) => (i === 3 ? metal : coat), false);
    turn(
      F,
      [
        [2.89, 5.6, 5.81],
        [3.72, 5.96, 6.14],
        [4.22, 5.87, 6.1],
        [5.59, 5.36, 5.72],
        [6.63, 5.16, 5.54, -0.38],
        [8.82, 4.43, 4.54, -0.54],
        [12.4, 2.94, 3.06, -1.55],
        [14.44, 1.91, 2.19, -4.11],
        [15.8, 0.45, 0.56, -7.44],
      ],
      (i) => [dark, metal, trim, metal, coat, cloth, coat, cloth][i],
    );
    curve(
      F,
      [
        [-3.83, 0, 13.89, 1.75],
        [-7.45, 0, 15.45, 0.74],
        [-9.8, 0, 14.12 + 0.41 * sin(t * 3), 0.07],
      ],
      coat,
      9,
    );
    ball(F(5.96, 0, 4.92), [0.72, 1.22, 1.67], gem);
  } else {
    turn(
      F,
      [
        [2.23, 5.49, 5.82],
        [3.86, 5.65, 5.76],
        [5.92, 5.22, 5.37, -0.9],
        [7.66, 2.91, 3.3, -2.58],
        [8.42, 0.11, 0.22, -4],
      ],
      (i) => (i === 0 ? trim : coat),
    );
    for (const s of sides)
      curve(
        F,
        [
          [5, 0, 3.23, 0.44],
          [2.62, s * 4.87, 2.32, 0.57],
          [0.45, s * 5.12, 0.41, 0.6],
          [1.13, s * 5.36, -5.49, 0.12],
        ],
        rim,
        6,
      );
  }
}
export function likeness(u, v) {
  const skin = color('s', v.skin),
    hair = color('c', v.hair),
    F = v.F;
  face(u, v, F, skin, hair);
  ears(u, v, F, skin, hair);
  hairdo(u, v, F, hair);
  headwear(u, v, F);
}
