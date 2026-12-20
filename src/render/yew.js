// The wood-and-horn bow. The archer, string, feathers and arrow use the same local grip and nock.
import { add, mix, cross, ease } from './graveCraft.js';
const { cos, sin, abs, PI, exp, max } = Math;
const sides = [-1, 1];
const stock = 'w733921',
  heart = 'wba6e35',
  sapwood = 'wdca46a',
  wax = 'ce6cfa8';
const leather = 'l452d25',
  bronze = 'm8b572e',
  horn = 'bdfbe86',
  flank = 'l281a20',
  steel = 'pbac7bc';
const gate = (v, a, b) => ease((v - a) / (b - a));

// Overdraw and string bounce start on the exact release tick. At rest the nock lies on the
// straight line between the tips. At full draw the arrow runs just clear of the left thumb.
export function bowPose(v) {
  const { t, p, aim, flight, age, run, T, F, step, brace, whistle, kick, pitch, tumble, down } = v;
  const tension = gate(age, 0.014, 0.102) * (1 - gate(age, 0.12, 0.151));
  const vibrate = age > 0.12 ? sin((age - 0.12) * 143) * exp(-20 * (age - 0.12)) : 0;
  const bend = tension - 0.092 * vibrate;
  const half = 34 - 3.2 * bend;
  const braceDepth = -7.4 - 7.8 * bend;
  const drag = braceDepth - 11.6 * tension + 2.25 * vibrate;
  const yaw = (-0.27 - 0.11 * step + 0.16 * run) * (1 - aim);
  const roll = 0.43 - 0.355 * aim - 0.13 * step + 0.79 * brace + 0.24 * flight - 0.18 * whistle + 0.5 * down;
  const incline = pitch + (0.12 - 0.13 * step + 0.045 * sin(t * 2.4)) * (1 - aim) + 0.084 * kick;
  const X = [cos(yaw) * cos(incline), sin(yaw) * cos(incline), sin(incline)];
  const up = [-cos(yaw) * sin(incline), -sin(yaw) * sin(incline), cos(incline)];
  const Y = add([-sin(yaw) * cos(roll), cos(yaw) * cos(roll), 0], up, sin(roll));
  const Z = cross(X, Y);
  const V = (a, x, y, z) => add(add(add(a, X, x), Y, y), Z, z);
  const carry = T(12 - 6 * step, -14, 5 + 2 * run + 8 * brace + 2 * tumble);
  carry[2] = max(carry[2], 4 + half * Z[2] + 8 * abs(X[2]) - 17 * down);
  const anchor = F(3.36, 3.44, -2.14);
  const extended = V(anchor, 26.8 - 1.23 * kick, -0.86, -1.32);
  const grip = mix(carry, extended, aim);
  const B = (x, y, z) => V(grip, x, y, z);
  const nock = B(drag, 0.86 * tension, 1.32);
  const loose = T(11 - 8.3 * step, 11, 3.57 + 4 * run);
  const guided = mix(loose, add(nock, Y, 1), gate(age, 0.0, 0.046));
  const recoil = 1 - gate(age, 0.266, 0.534);
  // The fingers stay by the cheek as the string escapes, then reach past the collar to reload.
  const elbowSwing = sin(PI * gate(age, 0.145, 0.467));
  const post = F(3.36 - 9.7 * elbowSwing, 4.2 + 4.85 * elbowSwing, -2.14 + 1.37 * elbowSwing);
  let free = age < 0.12 ? guided : mix(loose, post, recoil);
  free = mix(mix(free, F(5.6, 1.7, -3.75), whistle), T(7, 0, 16), brace);
  free[2] += tumble * 24;
  free[1] += tumble * 8;
  free[0] -= (p.dash || 0) * 12;
  return { B, free, grip, nock, half, bend, braceDepth, drag, X, Y, Z, kick, loaded: age >= 0 && age < 0.12 };
}

export function longbow(u, v, b) {
  const { m, rod, curve, ball } = u;
  const { B, bend: d, braceDepth: back, half, nock, X, Y, Z, loaded } = b;
  const { grade, metal, gem, rim } = v;
  const string = loaded ? '!fff2ba' : wax;
  rod(B(0, 0, -6), B(0, 0, 6), 1.45, leather);
  if (m.fine) for (let j = -4; j <= 4; j += 1.5) rod(B(0, 0, j), B(0, 0, j + 0.47), 1.52, flank);
  for (const sign of sides) {
    const P = (x, y, z) => B(x, y, z * sign);
    const tip = P(back, 0, half);
    const pol = [
      [0, 0, 3.4, 1.49],
      [0.7, 0, 6.4, 2.2],
      [1.54 - 0.6 * d, 0, 10, 2.4],
      [1.28 - 1.26 * d, 0, 14, 1.74],
      [-0.68 - 2.21 * d, 0, 19 - 0.22 * d, 1.51],
      [-4.66 - 3.33 * d, 0, 24 - 0.69 * d, 1.35],
      [back - 1.53 + 2.28 * d, 0, 29 - 1.55 * d, 1.22],
      [back, 0, half, 0.96],
      [back + 1.8, 0, half + 2.1, 0.08],
    ];
    // Laminations of yew and horn remain visible along the twisting profile.
    const n = m.fine ? 12 : 8;
    curve(
      P,
      pol,
      (i, j) => {
        const a = (j + 0.5) / (m.fine ? n : 5);
        if (i < (m.fine ? 5 : 2)) return bronze;
        if (i >= (m.fine ? 19 : 6)) return horn;
        return a < 0.085 || abs(a - 0.5) < 0.064 ? heart : a < 0.45 ? stock : a < 0.61 ? bronze : sapwood;
      },
      n,
      3,
      Y,
      0.76,
    );
    for (const side of sides) {
      const Q = (x, y, z) => P(x, side * y, z);
      curve(
        Q,
        [
          [0.09, 1, 5.4, 0.66],
          [1.7, 1.62, 9.82, 0.83],
          [1.25 - d, 1.24, 13.4, 0.57],
          [-1.91 - 2.45 * d, 0.82, 19.2, 0.18],
        ],
        metal,
        7,
      );
      curve(
        Q,
        [
          [1.14, 1.46, 7.94, 0.51],
          [3.9, 1.07, 11.2, 0.7],
          [4.34 - d, 0.69, 15.85, 0.14],
        ],
        rim,
        6,
      );
      ball(Q(0.54, 1.77, 7.4), [1.64, 1.56, 1.88], metal);
      ball(Q(0.61, 2.5, 7.53), 1.26, grade);
      if (m.fine) ball(Q(1.12, 3.26, 7.89), 0.32, '!faf5bf');
    }
    // An antler-like hook and a small floating inset stone decorate the riser.
    curve(
      P,
      [
        [0.04, 0, 4.7, 1.2],
        [4, 0, 7.36, 1.31],
        [5.88, 0, 10, 1.05],
        [5.1, 0, 13, 0.19],
      ],
      metal,
      9,
      2,
      Y,
      0.81,
    );
    curve(
      P,
      [
        [3.72, 0, 7.23, 0.84],
        [6.94, 0, 8.77, 0.75],
        [8.65, 0, 11.8, 0.18],
      ],
      horn,
      7,
    );
    if (m.fine)
      curve(
        P,
        [
          [-0.9, 0, 5.37, 0.57],
          [-2.36, 0, 10.6, 0.81],
          [-1.59, 0, 15.48, 0.06],
        ],
        horn,
        6,
      );
    for (const z of [3.67, 5.37]) rod(P(0, 0, z), P(0.18, 0, z + 0.79), 1.97, metal, 1.96);
    rod(P(back, 0, half - 0.37), P(back + 0.54, 0, half + 0.45), 1.33, metal, 1.22);
    rod(nock, tip, 0.16, string, 0.138);
    // Bound serving extends an equal distance up and down from the nock.
    rod(nock, mix(nock, tip, 0.093), 0.34, leather, 0.29);
  }
  if (loaded) {
    const A = (x, y, z) => add(add(add(nock, X, x), Y, y), Z, z);
    const H = A(32, 0, 0);
    rod(nock, H, 0.4, sapwood, 0.32);
    rod(A(28.75, 0, 0), H, 0.57, metal);
    rod(A(31.82, 0, 0), A(36, 0, 0), 1.43, steel, 0.02);
    for (const s of sides) {
      m.face([A(29.17, 0, 2.38 * s), A(31, 0, 0.11 * s), A(35.92, 0, 0), A(32, 0, 1.37 * s)], s === 1 ? steel : metal);
      m.face([A(0.09, 0, 0.03), A(1.08, 0, 1.8 * s), A(5.7, 0, 0.82 * s), A(7, 0, 0)], s > 0 ? 'cb1422c' : 'ceeb37f');
    }
    ball(H, 1.18, gem);
  }
  return b;
}

export function quiver(u, v) {
  const { rod, ball, turn, m } = u,
    { T, t, run, step, metal, trim, rim, lag } = v;
  const tilt = 0.54 + 0.03 * step + 0.033 * lag;
  const Q = (x, y, z) => T(-10.63 + x - 0.115 * z, 3.8 + y * cos(tilt) + z * sin(tilt), 12.9 + z * cos(tilt) - y * sin(tilt));
  turn(
    Q,
    [
      [-16, 0.16, 0.23],
      [-15.6, 2.51, 3.44],
      [-14.5, 2.69, 3.67],
      [-12.81, 2.55, 3.47],
      [2.18, 3.17, 4.54],
      [3.69, 3.5, 4.92],
      [5.13, 3.59, 5.03],
      [9.73, 3.67, 5.32],
      [10.41, 3.63, 5.29],
      [10.34, 3.28, 4.7],
      [8.82, 0.11, 0.2],
    ],
    (i) => [leather, bronze, metal, leather, flank, metal, stock, metal, rim, flank][i],
  );
  for (const s of sides) {
    rod(Q(-2.91, 0, -10), Q(-2.96, s * 1.52, -4.5), 0.16, rim, 0.39);
    rod(Q(-2.96, s * 1.52, -4.5), Q(-3.26, 0, 0.92), 0.39, metal, 0.13);
  }
  const n = m.fine ? 6 : 4;
  for (let j = 0; j < n; j++) {
    const x = 1.7 * cos(j * 2.39996),
      y = 3.45 * sin(j * 2.39996),
      h = 20.9 + (j % 3) * 2.2 + 0.36 * sin(t * 5 + j) + step * 0.43;
    const shaft = (z, b = 0) =>
      Q(x * (1 + (z - 10) * 0.052), y * (1 + (z - 10) * 0.071) + b + 0.27 * (z - 10) * run * sin(j + step), z);
    rod(shaft(8), shaft(h), 0.39, sapwood, 0.34);
    for (const s of sides)
      m.face(
        [shaft(h), shaft(h - 1.12, 1.83 * s), shaft(h - 4.31, 1.44 * s), shaft(h - 7)],
        s < 0 ? 'cc54c2d' : j % 2 ? trim : 'ceace9b',
      );
    if (m.fine) rod(shaft(h - 7), shaft(h - 6.13), 0.53, flank);
  }
}
