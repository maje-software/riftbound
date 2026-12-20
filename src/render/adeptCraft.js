// Fitted leather, split skirts and silk at the hips. Every panel hangs from the moving skeleton.
import { TAU, points, ease, add, mix, strap, leather, bronze } from './graveCraft.js';
const { sin, cos, max, min, abs, sqrt, PI } = Math;
const sides = [-1, 1];

export function legwear(u, v, s, ankle, knee, hip, B) {
  const { turn, curl, rod } = u,
    { rogue, metal, coat, dark, trim } = v;
  const hide = rogue ? 'l322835' : v.red ? 'l512831' : 'l56382d';
  turn(
    B,
    [
      [-3.4, 5.9, 2.22, 2],
      [-2.77, 6.1, 2.55, 2],
      [-2.3, 6.04, 2.52, 2],
      [-1.9, 5.9, 2.49, 2],
      [-0.76, 5.32, 2.44, 1.61],
      [0.15, 4.34, 2.41, 0.96],
      [2.05, 2.65, 2.41],
      [3.05, 2.54, 2.37],
    ],
    (i) => [strap, strap, metal, hide, hide, hide, strap][i],
  );
  const leg = (a, w) => [...mix(ankle, knee, a), w];
  curl(
    [
      leg(0.08, 2.28),
      leg(0.2, 2.67),
      leg(0.54, 3.18),
      leg(0.74, 3.53),
      leg(0.8, 3.59),
      leg(0.86, 3.19),
      [...knee, 3.03],
      [...mix(knee, hip, 0.29), 3.75],
      [...mix(knee, hip, 0.82), 4.47],
      [...hip, 4.07],
    ],
    (i) => [strap, hide, hide, metal, strap, dark, coat, dark, dark][i],
    11,
    1,
  );
  if (rogue) {
    const edge = add(knee, [2.9, s, 0.17]);
    rod(add(edge, [0, 0, -3.54]), edge, 0.61, metal, 2.27);
    rod(edge, add(edge, [0, 0, 2.72]), 2.27, bronze, 0.3);
    rod(mix(knee, hip, 0.47), mix(knee, hip, 0.56), 4.18, strap, 4.31);
    rod(mix(knee, hip, 0.61), mix(knee, hip, 0.68), 4.25, trim, 4.37);
  }
}

// Solve cloth against the legs after flaring the bottom edge, so hems rise over a stepping boot.
function skirtPoint(p, legs, c, t, outer, down) {
  p[2] = max(1 + t * 0.68, p[2]);
  for (const { ankle, knee, hip } of legs) {
    const z = p[2],
      a = z < knee[2] ? ankle : knee,
      b = z < knee[2] ? knee : hip;
    const dy = p[1] - a[1];
    if (abs(dy) > 11) continue;
    const q = mix(a, b, min(1, max(0, (z - a[2]) / max(0.04, b[2] - a[2]))));
    const d = p[1] - q[1],
      r = 4.16 + outer;
    if (abs(d) >= r) continue;
    const w = sqrt(r * r - d * d);
    const x = c > 0 ? max(p[0], q[0] + w) : min(p[0], q[0] - w);
    p[0] += (x - p[0]) * ease(t * 5) * (1 - down);
  }
  return p;
}
export function robe(u, v, legs) {
  const { L, t, run, step, height: h, down, rogue, red, female, cloth, coat, silk, dark, trim, rim } = v;
  const { m } = u;
  const rows = m.fine ? 14 : 9;
  function panel(lo, hi, n, kind) {
    const tab = kind === 'tab',
      lining = kind === 'lining',
      outer = lining ? 0 : tab ? 1.81 : 1.02;
    const back = kind === 'back';
    const skirt = points(rows, (_, f) =>
      points(n, (__, s) => {
        const a = lo + (hi - lo) * s,
          c = cos(a),
          y = sin(a),
          wind = sin(2.92 * t - 5 * f + 4 * y),
          flute = sin(13 * a + f * 0.63) + 0.41 * sin(22 * a - f * 0.81),
          ripple = f * f * (wind + run * 1.76 * sin(t * 5 - 6 * f + 3 * c)),
          flare = f * (rogue ? 3 : red ? 4.37 : 8.19) + (0.34 + 0.67 * f) * flute,
          peak = abs(2 * s - 1),
          length = rogue
            ? 13.2 - 6.1 * c - 2 * peak
            : tab
              ? (red ? 27 : 25) - 6.5 * peak
              : lining
                ? 28.8
                : back
                  ? (red ? 32 : 29.84) - 3.2 * peak + sin(5 * a)
                  : red
                    ? 20.1 - 9 * c + 4.3 * y * y
                    : 24.8 + 2 * y * y - 3 * c,
          z =
            2.4 -
            h * length * f * (1 - 0.38 * v.riding - 0.19 * v.flight) +
            (1.11 * ripple + f * f * run * (4 - min(0, c) * 5)) * (1 - down) +
            f * down * 13,
          drift = (v.flight * 0.52 + run * (0.36 + 0.64 * v.forward)) * f * f * (7.2 + 5.3 * max(0, -c)),
          x = c * (6.58 + outer + flare + f * abs(step) * 6.91) - drift + 1.4 * ripple - min(0, -c) * tab * f * 2,
          dy =
            y * (8.02 + outer + flare * 0.92 + (female ? 0.67 : 0)) + f * f * (1.5 * step + 1.4 * wind - 4.21 * v.lateral * run);
        return skirtPoint(L(x, dy, z), legs, c, f, outer, down);
      }),
    );
    m.surface(
      skirt,
      (i, j) => {
        if (lining) return i === rows - 3 ? silk : dark;
        if (i === rows - 3) return trim;
        if (j === 0 || j === n - 2) return tab ? rim : trim;
        if (i === rows - 2) return dark;
        if (tab) return red ? silk : coat;
        if (rogue) return j === 3 || j === n - 5 ? cloth : dark;
        if (red && back && j > n * 0.38 && j < n * 0.58) return coat;
        return back ? cloth : coat;
      },
      false,
    );
    // Constellations are sewn into the travelling robe itself. The stars move with
    // the folded silk and catch light in sequence during the invocation.
    if (!rogue && !red && kind === 'side') {
      const astra = [
        [0.23, 0.12],
        [0.34, 0.27],
        [0.52, 0.15],
        [0.63, 0.28],
        [0.58, 0.46],
        [0.69, 0.56],
        [0.47, 0.78],
      ];
      let last;
      for (let j = 0; j < astra.length; j++) {
        const [row, col] = astra[j];
        const pos = skirt[Math.round((rows - 1) * row)][Math.round((n - 1) * col)];
        const a = lo + (hi - lo) * col;
        const point = add(pos, [0.34 * cos(a), 0.34 * sin(a), 0.02]);
        if (last) u.rod(last, point, 0.141, silk);
        const peak = max(0, 1 - abs(6 * v.thrust - j) * 1.33);
        u.ball(point, 0.34 + 0.35 * peak + (j % 3 === 0 ? 0.34 : 0), peak > 0.6 ? v.flare : rim);
        last = point;
      }
    }
    if (tab) {
      const center = (n - 1) / 2;
      for (let i = 2; i < rows - 3; i += 3) {
        const P = (j, k) => add(skirt[j][center + k], [0.14, 0, 0.04]);
        for (const side of sides) {
          u.curl(
            [
              [...P(i - 1, 0), 0.1],
              [...P(i, side * 2), 0.43],
              [...P(i + 1, 0), 0.11],
            ],
            red ? cloth : rim,
            4,
            1,
          );
        }
      }
    }
  }
  if (!rogue && !v.riding) panel(0, TAU, m.fine ? 34 : 22, 'lining');
  if (!rogue && !v.riding) panel(-0.302, 0.302, 11, 'tab');
  const edge = rogue || v.riding ? 0.83 : 0.308;
  for (const s of sides) panel(s * edge, s * 2.04, m.fine ? 16 : 11, 'side');
  panel(2, TAU - 2, m.fine ? 25 : 16, 'back');
}
function corsage(u, v, B) {
  const { rogue, red, female, metal, cloth, coat, dark, trim, silk, rim, gem, equip } = v;
  const { turn, curve, ball } = u;
  const waist = female ? 5.85 : 6.41,
    bust = female ? 8.3 : 9.6;
  turn(
    B,
    [
      [-2, 5.5, 7.6],
      [1, 6.7, 8.3],
      [5, 5.74, waist + 0.7],
      [8, 5.52, waist],
      [12.1, 6.27, waist + 1.3, 0.32],
      [16.97, 6.93, bust, 0.75],
      [19.85, 6.05, bust + 0.85, 0.68],
      [22.22, 4.61, bust, 0.56],
      [23.9, 3.82, 5.43, 0.46],
      [24.93, 3.1, 3.67, 0.5],
      [28.9, 2.78, 3, 0.71],
    ],
    (i) => (i < 3 ? dark : i >= 9 ? 's' + v.skin.slice(1) : i >= 8 ? metal : i >= 6 ? cloth : coat),
    u.m.fine ? 22 : 14,
  );
  // The belt is horizontal even while the centre seam and shoulder bands turn.
  turn(
    B,
    [
      [0.39, 6.89, 8.55],
      [0.95, 7.05, 8.76],
      [1.47, 7, 8.71],
      [4.03, 6.6, 8.13],
      [4.68, 6.51, 8.14],
      [5.16, 6.33, 7.91],
    ],
    (i) => [strap, metal, rogue ? leather : trim, rim, strap][i],
  );
  for (const s of sides) {
    curve(
      B,
      [
        [4, s * 7.2, 21.22, 1.36],
        [6.93, s * 4.69, 18.82, 1.5],
        [7.56, s * 2.78, 16.35, 1.13],
        [7.06, s * 1.26, 13.92, 0.81],
        [6.32, 0, 11.8, 0.31],
      ],
      rogue ? strap : red ? silk : trim,
      8,
      2,
      undefined,
      0.84,
    );
    curve(
      B,
      [
        [2.6, s * 6.9, 3.8, 0.33],
        [5.55, s * 5.04, 1.17, 0.4],
        [7, s * 2.3, 0.16, 0.25],
      ],
      metal,
      5,
    );
  }
  // Rounded gemstone clasp.
  ball(B(7.03, 0, 2.92), [1.3, 2.89, 2.85], metal);
  ball(B(8.06, 0, 2.92), [0.94, 1.59, 1.95], gem);
  if (equip.chest?.rarity !== 'Poor' && equip.chest) {
    for (const s of sides)
      curve(
        B,
        [
          [5.2, s * 5.33, 5.48, 0.14],
          [6, s * 3.16, 7.66, 0.5],
          [6.25, s * 2.25, 10.2, 0.26],
          [6.7, 0, 12, 0.12],
        ],
        rim,
        5,
      );
  }
  if (rogue) return;
  for (const s of sides) {
    curve(
      B,
      [
        [2.11, s * 5.1, 22, 0.24],
        [5.92, s * 2.6, 21.7, 0.38],
        [7.39, 0, 18.6, 0.38],
      ],
      rim,
      5,
    );
  }
  ball(B(7.95, 0, 17.8), [0.94, 1.56, 2.41], metal);
  ball(B(8.61, 0, 17.91), [0.76, 0.97, 1.48], v.flare);
}
function collar(u, v, B) {
  const { m, turn, curve, ball } = u;
  const { cloth, coat, metal, silk, rim, red, rogue, gem, trim } = v;
  if (rogue) {
    turn(
      B,
      [
        [20.19, 5.7, 9.31],
        [21.55, 6.9, 11.78],
        [23.13, 7.05, 11.85],
        [24.9, 6.31, 9.04],
        [25.58, 5.57, 6.36],
        [26.79, 5.1, 5.72],
      ],
      (i) => [coat, cloth, cloth, coat, cloth][i],
    );
    // Overlapping pieces of midnight leather fan out from the throwing shoulder.
    // As the wrist flicks forward the cut ends spread, then settle in sequence.
    for (let k = 0; k < 4; k++) {
      const a = 1.07 + 0.46 * k;
      const bend = v.wind * 1.73 + v.thrust * 1.87 + v.whirl * 2.23;
      const vane = points(7, (_, q) =>
        points(5, (_, w) => {
          const b = a + (w - 0.5) * 0.71 * (1 - q ** 3) + 0.15 * q;
          const width = 6.56 + q * (9.24 + 0.32 * k + bend);
          const length = q * (7.61 + 0.7 * k - 1.47 * bend) + q * q * 1.39 * sin(k + v.t * 3.41);
          return B(
            width * cos(b) - q * (3.67 + v.run * 5.84),
            width * sin(b),
            24.78 - length + sin(q * PI) * 1.47 + sin(w * PI) * 1.24,
          );
        }),
      );
      m.surface(vane, (i, j) => (i === 4 ? metal : j === 0 ? coat : j === 3 ? 'l3c3349' : k % 2 ? 'l302a43' : 'l4d405d'), false);
      ball(vane[3][2], 0.54, rim);
    }
    for (const s of sides)
      curve(
        B,
        [
          [-5, s * 4, 22, 1],
          [-3, s * 7, 17, 1.14],
          [-5, s * 5, 13, 1.25],
          [-6, 0, 9.72, 0.83],
        ],
        'l4b3946',
        6,
      );
    return;
  }
  // Taper the back of the collar to clear the head, flaring the hem at the shoulders.
  const n = m.fine ? 38 : 20;
  const rows = points(7, (i, f) =>
    points(n, (_, k) => {
      const a = 0.44 + (TAU - 0.88) * k,
        c = cos(a),
        s = sin(a),
        crest = red ? (9 + 6 * sin(3 * a) ** 2) * (0.7 - 0.39 * c) : 5 - 4 * c + sin(8 * a),
        r = 5.6 + 3.65 * f;
      return B(c * r - 0.77 * f, s * (6.36 + 4.23 * f), 21.59 + crest * f + 1.62 * sin(2.68 * f));
    }),
  );
  m.surface(rows, (i) => (i === 5 ? rim : i === 4 ? trim : red ? cloth : coat), false);
  // Capelet with a clavicle brooch and metallic piping.
  const shoulder = points(6, (i, f) =>
    points(n, (_, k) => {
      const a = 0.65 + k * (TAU - 1.3),
        s = sin(a),
        c = cos(a);
      return B(
        c * (5.04 + f * 4.31) - f * 0.5,
        s * (7.3 + f * 7.22 + 0.58 * sin(7 * a)),
        23.82 - f * (6.4 + 1.59 * cos(4 * a)) + 1.69 * sin(3.32 * f),
      );
    }),
  );
  m.surface(shoulder, (i) => [cloth, cloth, red ? silk : cloth, trim, metal][i], false);
  for (const s of sides) {
    ball(B(5.08, 7.19 * s, 21.3), [1.99, 2.05, 2.06], metal);
    ball(B(6.37, 7.48 * s, 21.71), 1.03, gem);
  }
}
// Loose scarf ends, drawn as double-curved strips. Their roots stay locked to the collar during lunges.
function ribbons(u, v, B) {
  const { t, run, step, down, rogue, thrust, wind, trim } = v;
  for (const s of sides) {
    const span = rogue ? 34 : 39,
      n = u.m.fine ? 19 : 11;
    const rows = points(n, (_, f) =>
      points(7, (__, k) => {
        const b = 2 * k - 1,
          wave = sin(4.72 * t - 7 * f + s),
          bank = cos(3.36 * t - 5 * f),
          drag =
            (run * (0.36 + 0.64 * v.forward) + thrust * 0.49 + 0.26 * wind + v.lag * 0.37 + v.flight * 0.65 + v.whirl * 0.82) *
            (1 - down),
          width = (rogue ? 2.58 : 3.84) * (1 - f * 0.31),
          x = -5.15 - (rogue ? 17.06 : 9.03) * f - 20 * drag * f + wave * f * 3.3 + cos(b * 2.52) * 0.79,
          y = s * (4.19 + (rogue ? 4 : 7) * f) + b * width + f * (4 * bank + 2 * step - 12 * v.lateral * run),
          z = 23.23 - f * (span + 5 * s) + f * f * (15 * drag + 5 * wave + 4 * bank) + abs(b) * 2 * f + 1.64 * f * s * b;
        const q = B(x, y, z);
        q[2] = max(1, q[2]);
        return q;
      }),
    );
    u.m.surface(rows, (i, j) => (i === n - 3 || j === 0 || j === 5 ? trim : rogue ? v.cloth : v.silk), false);
  }
}
// The red mantle is cut into separate scalloped leaves. Each one can lag behind a turn,
// spreading at Blood Eclipse before the fabric sinks back onto the outer corset.
function vestments(u, v, B) {
  const { metal, rim, coat, dark, cloth, silk, t, step, run, raise, lag, trim } = v;
  const { m, ball } = u;
  for (const s of sides) {
    const R = (x, y, z) => B(x, s * y, z);
    const fold = sin(t * 3.2 + s * 0.44) * 1.4 + 2.2 * step * s;
    // Sculpted shoulder ornament and two articulated vanes with gold caps.
    for (let j = 0; j < 2; j++) {
      const Q = (f, b) =>
        R(
          -1 - 5.44 * f - j * 2.22 + cos(b * 2.48) * (1 - f),
          7.41 + f * (10 - j * 3 + 1.44 * raise) + b * (2.92 - 2.23 * f),
          19.21 + f * (8.82 + j * 6.29 + 4 * raise + fold * 0.72) + b * 2.6 * (1 - f) - 3.89 * sin(f * PI),
        );
      const panel = points(7, (_, f) => points(7, (_, x) => Q(f, x * 2 - 1)));
      m.surface(panel, (i, k) => (i === 5 || k === 0 || k === 5 ? rim : k === 3 ? metal : dark), false);
      const tip = Q(1, 0);
      ball(tip, 0.76, v.jewel);
    }
    // Pearl and garnet chain over the upper arm.
    const line = points(8, (_, f) => [...R(5.71 - 3.16 * f, 5.23 + 6.4 * f, 20.48 - 1.13 * f - 3.14 * sin(PI * f)), 0.34]);
    u.curl(line, rim, 4, 1);
    for (let j = 2; j < 7; j += 2) ball(line[j], j === 4 ? 1.05 : 0.66, j === 4 ? v.gem : silk);
    for (let j = 0; j < 3; j++) {
      const petals = points(m.fine ? 12 : 8, (_, f) =>
        points(9, (_, k) => {
          const b = 2 * k - 1,
            wave = sin(t * (3.16 + j * 0.15) + j - 5.3 * f + s) + 0.61 * sin(t * 5 - 4 * f),
            drape = f * f * (6.21 + 1.92 * wave + 7.61 * run + 4 * v.flight + 7.92 * raise + 3 * lag),
            width = (4.12 + j) * (0.46 + 0.82 * sin(f * 2.97)) * (1 - 0.55 * f ** 4),
            flare = 8.31 + 3.54 * j + raise * 8.92 + v.flight * 4.23,
            x = 1.8 - 4 * j + 1.54 * sin(2.51 * b) + f * (4 - 1.54 * j) - drape,
            y = 6.27 - 0.44 * j + f * flare + width * cos(1.41 * b) + b * 3 + f * f * fold * 0.83,
            z =
              21.74 -
              f * (39 + 6.96 * j) +
              f * f * (5 * run + 8 * raise + wave * 3.22 + lag * 3) +
              b * 5.24 * f +
              abs(b) ** 2 * f * 3.32;
          const p = R(x, y, z);
          p[2] = max(0.78, p[2]);
          return p;
        }),
      );
      m.surface(
        petals,
        (i, k) => {
          if (i === petals.length - 3) return rim;
          if (i === petals.length - 2) return dark;
          if (k === 0 || k === 7) return j === 1 ? trim : metal;
          return j === 1 ? coat : j === 0 ? cloth : 'c73172e';
        },
        false,
      );
    }
  }
}
function bandolier(u, v, B) {
  const { curve, rod, ball } = u;
  const { metal, rim, jewel } = v;
  curve(
    B,
    [
      [4.21, -8.14, 21.99, 1.84],
      [6.73, -5.21, 19.06, 2.13],
      [8.16, -1.6, 16.32, 2.05],
      [7.13, 2.06, 13.66, 2.04],
      [5.41, 5, 10.58, 2.23],
      [2.82, 6.51, 5.19, 1.78],
    ],
    'l664640',
    8,
    2,
    [0, 1, 0],
    0.81,
  );
  for (let i = 0; i < 3; i++) {
    const Q = (x, y, z) => B(8.51 + x - abs(i - 1) * 0.67, y + i * 1.94 - 2, z + 16.47 - i * 1.53);
    rod(Q(0.22, -1.26, -2), Q(0.42, 0.92, 1.79), 0.69, metal, 0.9);
    ball(Q(0.42, 0.92, 1.79), 0.91, jewel);
  }
  // Belt pouch and three narrow poison vials on the opposite hip.
  const K = (x, y, z) => B(x + 1.5, y - 8.31, z + 1.89);
  u.turn(
    K,
    [
      [-4.71, 2.69, 1.85],
      [-3.9, 3.42, 2.17],
      [0.03, 3.67, 2.25],
      [2.42, 3.16, 2.01],
      [2.89, 2.33, 1.47],
    ],
    (i) => [metal, leather, 'l6c4434', strap][i],
    9,
  );
  ball(K(1, -2.11, 0.26), 0.8, rim);
  for (let i = 0; i < 3; i++) {
    const Q = (x, y, z) => B(4.73 - 2.44 * i + x, 8.21 + (i === 1 ? 0.56 : 0) + y, z + 2.45 - i * 0.27);
    rod(Q(0, 0, -4), Q(0, 0, 0.65), 1.21, i === 0 ? 'g3c968e' : jewel, 1.07);
    rod(Q(0, 0, -1.98), Q(0, 0, -0.97), 1.29, strap);
    rod(Q(0, 0, 0.64), Q(0, 0, 1.81), 0.89, rim, 0.86);
  }
}
function chart(u, v, B) {
  // An enamel compass fixed to the mage's back between the two loose stole ends.
  const { metal, rim, gem } = v;
  const { rod, ball, m } = u;
  const C = (x, y, z) => B(x - 7.23, y, z + 15.88);
  rod(C(2, 0, 0), C(-0.42, 0, 0), 5.54, metal, 5.81);
  rod(C(-0.41, 0, 0), C(-0.75, 0, 0), 4.84, 'l2e3343');
  for (let j = 0; j < 8; j++) {
    const a = (j * TAU) / 8,
      L = j % 2 ? 2.89 : 5.31;
    const P = (r, t) => C(-0.95, r * cos(t), r * sin(t));
    m.tri(P(1.33, a - 0.89), P(L, a), P(1.33, a + 0.89), j % 2 ? metal : rim);
  }
  ball(C(-1.3, 0, 0), 1.54, gem);
  // A brass-bound field journal hangs at the hip, slung from the belt by two loops.
  const swing = 0.14 * v.step + 0.09 * v.lag + 0.19 * v.wave - 0.15 * v.raise;
  const P = (x, y, z) => B(4.72 + x - 0.53 * y + z * swing, 8.2 + y + 0.48 * x - 0.23 * z, z - 1.43 + 0.17 * x);
  for (const s of sides) {
    rod(P(2.56 * s, -0.73, 6.37), P(2.56 * s, 0.33, 3.12), 0.49, leather);
    ball(P(2.56 * s, 0.92, 4.18), 0.68, metal);
  }
  const sheets = [
    [-1.71, 3.47, 4.69],
    [-1.26, 3.42, 4.61],
    [-1.26, 3.07, 4.36],
    [1.23, 3.07, 4.36],
    [1.23, 3.47, 4.64],
    [1.71, 3.47, 4.64],
  ];
  const cover = sheets.map(([y, w, h]) => [P(-w, y, -h), P(w, y, -h), P(w, y, h), P(-w, y, h)]);
  m.surface(cover, (i) => (i === 2 ? 'cdac192' : i % 2 ? metal : 'l643a2e'));
  m.face(cover[5], 'l593526');
  m.face(cover[0], 'l593526');
  for (const s of sides) {
    rod(P(-3.43, 1.78, 3.84 * s), P(3.43, 1.78, 3.84 * s), 0.25, metal);
    rod(P(0, 1.82, 2.96 * s), P(2.19 * s, 1.82, 0), 0.19, rim);
    rod(P(0, 1.82, 2.96 * s), P(-2.19 * s, 1.82, 0), 0.19, rim);
  }
  ball(P(0, 1.87, 0), 1.15, metal);
  ball(P(0, 2.39, 0), 0.81, gem);
}

export function attire(u, v) {
  const { T, width: w, height: h } = v;
  const B = (x, y, z) => T(x, y * w, z * h);
  corsage(u, v, B);
  collar(u, v, B);
  if (v.red) vestments(u, v, B);
  else {
    if (v.rogue) bandolier(u, v, B);
    else chart(u, v, B);
    ribbons(u, v, B);
  }
}
