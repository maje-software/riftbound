// The long march. Coordinates are forward, right, up from the feet. Every pose uses the same bone attachment points.
import { carve } from './carve.js';
import { gloamWolf } from './gloamWolf.js';
import { tailFire, sparks } from './foxFire.js';
import { warbands } from './warbands.js';
import { packs, dyes } from './packBeasts.js';
import { brood } from './nightBrood.js';
import { reliquary } from './reliquary.js';
import { keeperRigs, resident } from './easternKeepers.js';

const { sin, cos, PI, abs, max, hypot } = Math;
const both = [-1, 1],
  tau = PI * 2;
const iron = 'm445261',
  black = 'm202936',
  blade = 'md2d6c9',
  tin = 'm829695',
  trim = 'mc49a58',
  gilt = 'pe6ba75',
  verdigris = 'm49756e',
  claret = 'c852c32',
  silk = 'c4f2031',
  jade = '!9be6d3',
  pit = 'g100e18',
  bone = 'bdbceaf',
  horn = 'b9e8970',
  strap = 'l54342c',
  mail = 'g2d373b',
  linen = 'c364051',
  felt = 'c191f2b',
  wood = 'w6f4737',
  hide = 'l252531',
  amber = 'gffaa48',
  sun = '!fff1b4',
  glass = 'ga34729',
  quartz = 'gb35136',
  jet = 'g402d35',
  slag = 'g764036';
const V = (p, x = 0, y = 0, z = 0) => [p[0] + x, p[1] + y, p[2] + z];
const blend = (a, b, u) => a.map((v, j) => v + (b[j] - v) * u);
const ring = (n, f) => Array.from({ length: n }, (_, i) => f((tau * i) / n, i));
function spire(m, p, q, r, base, edge = base) {
  const [x, y, z] = q.map((a, i) => a - p[i]),
    d = hypot(x, y, z) || 1,
    l = hypot(x, y) || 1;
  const u = x || y ? [-y / l, x / l, 0] : [1, 0, 0],
    v = x || y ? [(-u[1] * z) / d, (u[0] * z) / d, l / d] : [0, 1, 0];
  const f = (a, b) => p.map((n, i) => n + r * (u[i] * a + v[i] * b));
  const points = [f(1, 0), f(0, 0.64), f(-1, 0), f(0, -0.64)];
  for (let j = 0; j < 4; j++) m.tri(points[j], points[(j + 1) % 4], q, j % 2 ? edge : base);
  m.face(points, base);
}
function slab(m, p, x, y, z, c, band = black) {
  const rows = [
    [-z, 0.67],
    [-z * 0.49, 1],
    [z * 0.51, 0.89],
    [z, 0.52],
  ].map(([h, k]) => ring(7, (a) => V(p, cos(a) * x * k, sin(a) * y * k, h)));
  for (let n = 0; n < 3; n++)
    for (let j = 0; j < 7; j++) {
      const k = (j + 1) % 7;
      m.face([rows[n][j], rows[n][k], rows[n + 1][k], rows[n + 1][j]], n === 0 ? band : c);
    }
  m.face(rows[3], c);
  m.face(rows[0], band);
}
function drape(m, p, width, len, end, t, wave, color, fringe, back = 0) {
  const row = (h) =>
    Array.from({ length: 10 }, (_, i) => {
      const a = i / 4.5 - 1,
        u = h * h;
      return V(
        p,
        -back * u + 3 * cos(a * PI) + wave * u + 1.4 * cos(i * 2.8),
        a * width * (1 - h) + a * end * h + 3 * sin(2 * t + u) * u,
        -len * h + u * (3 * sin(t * 3 + a * 2) + 1.8 * sin(i * 3.6)),
      );
    });
  m.surface([0, 0.34, 0.7, 0.9, 1].map(row), (i) => (i === 3 ? fringe : color), false);
}
function skull(m, p, crest, eyes = jade) {
  const h = (x, y, z) => V(p, x, y, z);
  m.ball(p, [6.1, 6, 6.8], bone, 8, 5);
  slab(m, h(3.2, 0, -2), 4.4, 5.8, 4.6, bone, horn);
  m.rod(h(7.55, -3, -4.4), h(7.55, 3, -4.4), 0.66, 0.66, pit, 5);
  for (let i = -2; i <= 2; i++) m.rod(h(7.6, 1.15 * i, -3.3), h(7.5, 1.15 * i, -5.7), 0.46, 0.35, bone, 4);
  for (const s of both) {
    m.ball(h(6, 3 * s, 0.32), [1.85, 2.38, 2.05], pit, 6, 4);
    m.ball(h(7.62, 3 * s, 0.3), [0.62, 1.26, 0.88], eyes, 5, 4);
    m.rod(h(7.7, 0, 1.2), h(5.6, 5.5 * s, 3.9), 0.9, 1.5, crest ? iron : bone, 6);
    if (crest) {
      const hornBase = h(-0.25, 5.7 * s, 3),
        hornJoint = h(-2, 9 * s, 7);
      m.rod(hornBase, hornJoint, 2.3, 1.6, trim);
      spire(m, hornJoint, h(-5, 10 * s, 14), 2.2, bone, horn);
      spire(m, h(3.7, 5.5 * s, 3), h(3, 4.5 * s, -8.4), 2.2, iron, trim);
    }
  }
  spire(m, h(7.6, 0, -2.7), h(7.7, 0, -0.2), 1.15, pit);
  if (crest) {
    m.ball(h(-0.9, 0, 3.1), [7.4, 7, 5.25], iron, 9, 5);
    m.rod(h(-0.3, 0, 3.7), h(-0.3, 0, 4.96), 7.25, 7.1, trim, 9);
    spire(m, h(6.9, 0, 3.4), h(5.55, 0, 11.4), 3.3, trim, gilt);
    m.ball(h(7.1, 0, 4.9), 1.44, eyes, 6, 4);
  }
}
function sword(m, p, angle, yaw, size = 1) {
  const k = cos(angle),
    l = sin(angle);
  const f = (h, x, y) => V(p, k * x + l * h * size, y + yaw * h * size, -l * x + k * h * size);
  m.rod(f(-8, 0, 0), f(5, 0, 0), 1.24, 1.24, strap);
  m.ball(f(-8, 0, 0), 1.77, trim);
  m.rod(f(4, 0, -7), f(4, 0, 7), 1.48, 1.48, trim, 6);
  for (const s of both) {
    const b = f(5, 0, 2 * s),
      c = f(25, 0, 3.2 * s),
      t = f(32, 0, 0);
    for (const d of both) {
      const v = f(5, 1.56 * d, 0),
        w = f(25, 1.14 * d, 0);
      m.face([b, c, w, v], s * d > 0 ? tin : blade);
      m.tri(c, w, t, s * d > 0 ? blade : tin);
    }
    spire(m, f(4, 0, 6 * s), f(8, 0, 7 * s), 1.6, gilt);
  }
  m.rod(f(5, 1.6, 0), f(21, 1.3, 0), 0.54, 0.24, jade, 5);
}
function shield(m, p, tint, edge) {
  const at = (x, y, z) => V(p, x + y * 0.47, y, z);
  const plate = [
    [0, -18],
    [-10, -5],
    [-10, 9],
    [-6, 9],
    [0, 14],
    [6, 9],
    [10, 9],
    [10, -5],
  ];
  const pts = plate.map(([y, z]) => at(0, y, z)),
    inner = at(5, 0, -1);
  for (let i = 0; i < pts.length; i++) {
    const a = pts[i],
      b = pts[(i + 1) % pts.length];
    m.tri(inner, a, b, i % 2 ? tint : iron);
    m.tri(at(-2, 0, 0), a, b, mail);
    m.rod(a, b, 0.89, 0.86, edge, 5);
  }
  for (const sign of both) m.rod(at(5, 0, -1), at(1.65, sign * 7, 5), 1.55, 0.83, trim, 6);
  m.rod(at(5, 0, -1), at(1, 0, -14), 1.4, 0.58, gilt, 5);
  spire(m, inner, at(9, 0, 0), 3.44, jade, verdigris);
}
function bow(m, p, draw, strike, arm) {
  const grip = V(p, 20 + strike * 3, 6, 10 + 7 * draw),
    cord = V(grip, -12 - 15 * draw, -3, -1);
  arm(1, grip);
  arm(-1, cord);
  for (const sign of both) {
    const mid = V(grip, 2, 3 * sign, 14 * sign),
      end = V(grip, -6, 6 * sign, 26 * sign);
    m.rod(grip, mid, 1.55, 1.38, wood);
    m.rod(mid, end, 1.48, 0.78, trim);
    m.rod(end, cord, 0.31, 0.31, bone, 4);
    spire(m, mid, V(mid, 4, 0, sign * 6), 2, amber, gilt);
  }
  if (strike < 0.35) {
    const tip = V(cord, 39, 4, 1.5);
    m.rod(cord, tip, 0.49, 0.4, bone, 5);
    spire(m, tip, V(tip, 5), 2.2, sun, amber);
  }
}
function saddle(m, a) {
  const { step, lift, wind: w, strike: k } = a;
  const p = [-5, 0, 34 + 2.3 * abs(step) - 3 * w + 2 * k],
    H = (x, y, z) => V(p, x, y, z);
  m.ball(p, [23, 9.4, 10.6], hide, 12, 6);
  m.ball(H(-17, 0, 0.8), [10, 10, 10.2], iron);
  m.ball(H(14, 0, 1), [10.8, 10.3, 12], iron);
  m.rod(H(17, 0, 6), H(24 + 6 * k, 0, 19 + 6 * w - 9 * k), 9, 5, hide);
  const nose = H(31 + 8 * k, 0, 17 + 6 * w - 10 * k);
  spire(m, V(nose, 5, 0, 5), V(nose, 12, 0, 17), 3.2, trim, bone);
  slab(m, nose, 9, 6.1, 8, black, tin);
  m.rod(nose, V(nose, 10, 0, -9), 6, 4, bone);
  m.rod(V(nose, 8, 0, -7), V(nose, 10, 0, -9), 4.5, 4.3, trim);
  for (const s of both) {
    spire(m, V(nose, -4, s * 3, 5), V(nose, -6, s * 4, 14), 2.5, tin);
    m.ball(V(nose, 4, 5.45 * s, 1.8), 1.52, jade);
    m.rod(V(nose, 6, 5 * s, -4), H(2, 9 * s, 13), 0.58, 0.53, strap, 5);
    for (let i = 0; i < 5; i++) {
      const rib = H(9 - i * 4, 7 * s, 5);
      m.rod(rib, V(rib, 1, 2.8 * s, -9), 1.36, 1, bone, 5);
    }
    for (const f of both) {
      const run = f * s,
        hip = H(17 * f, 6 * s, 1);
      const knee = V(hip, 6 * f + step * run * 8, 0, -15 + max(0, lift * run) * 6);
      const hoof = [hip[0] + step * run * 13, s * 7, 3 + max(0, lift * run) * 10];
      m.rod(hip, knee, 5.5, 3, bone);
      m.rod(knee, hoof, 2.8, 1.89, tin);
      slab(m, knee, 4, 4, 5.8, iron, trim);
      slab(m, hoof, 4, 2.95, 3.3, black, trim);
    }
    m.rod(H(18, 9 * s, 2), H(19, 10 * s, -6), 2, 1, trim);
    drape(m, H(-16, s * 8, 6), 3, 20, 5, step, -2, claret, trim, 6);
  }
  const tail = H(-29, 3 * step, -5);
  m.rod(H(-22, 0, 2), tail, 3.7, 4.2, black);
  spire(m, tail, V(tail, -4 - 4 * abs(step), step * 6, -16), 5, black, tin);
  return H(1, 0, 10);
}
function soldier(m, a) {
  const { kind, step, lift, wind: w, strike: k, flinch: hit, t } = a;
  const rider = kind === 'deadlancer',
    archer = kind === 'archer',
    brute = kind === 'brute',
    elite = kind === 'deadknight';
  const p = rider ? saddle(m, a) : [5 * k - 2 * w - 3 * hit, 0, 27 + 1.8 * abs(step) - 3 * w - k + 0.83 * sin(t)];
  const T = (x, y, z) => V(p, x + z * (0.1 * k - 0.12 * hit), y, z);
  const tint = archer ? quartz : elite ? verdigris : brute ? slag : iron;
  const cloak = archer ? 'ca55a2d' : rider ? claret : elite ? 'c6c2734' : linen;
  drape(m, T(-6, 0, 20), 11, rider ? 37 : 40, 14, t, -8 * abs(step), cloak, trim, rider ? 23 : 9);
  for (const s of both) {
    const hip = T(0, s * 5, 0),
      knee = T(rider ? 6 : 4 + s * 7 * step, s * (rider ? 11 : 6), rider ? -7 : -11 + max(0, s * lift) * 3);
    const foot = rider ? T(5, 13 * s, -19) : [step * s * 11, 6 * s, 3 + max(0, s * lift) * 7];
    m.rod(hip, knee, 4.6, 3.4, mail);
    m.rod(knee, foot, 3.8, 2.61, tint);
    slab(m, knee, 4.3, 4.25, 4.5, tint, trim);
    slab(m, V(foot, 1), 5.65, 3.2, 3.04, black, tin);
    m.rod(V(knee, 0, 0, -4), V(knee, 0, 0, -5), 3.7, 3.75, trim);
  }
  const girth = brute ? 14 : 11;
  m.rod(T(0, 0, -1), T(0, 0, 17), 7, girth, black, 9);
  slab(m, T(0, 0, 16), 9, girth + 2, 9, tint, black);
  for (let i = 0; i < 3; i++) for (const s of both) m.rod(T(8.3, 0, 10 + 4 * i), T(5, 9 * s, 13 + 4 * i), 1.4, 1.13, bone, 5);
  m.rod(T(0, 0, 0), T(0, 0, 3), 8.6, 8.8, strap);
  m.ball(T(8.5, 0, 1.5), 2, trim);
  m.rod(T(0, 0, 21), T(1, 0, 28), 5, 4, claret);
  const head = T(1 + 3 * k, 0, 31 - w - 2 * k);
  skull(m, head, elite || rider, archer ? amber : jade);
  if (archer || rider) {
    const plume = V(head, -4, 0, 9);
    m.rod(V(head, -1, 0, 5), plume, 2, 2, trim);
    m.rod(plume, V(plume, -6, 0, 2), 2, 3, cloak);
    spire(m, V(plume, -6, 0, 2), V(plume, -16, step * 4, -3), 3.7, cloak, silk);
  }
  function arm(s, hand) {
    const shoulder = T(-1, s * girth, 18),
      elbow = V(blend(shoulder, hand, 0.5), -4, s * 3, -4);
    m.rod(shoulder, elbow, 3.8, 3, bone);
    m.rod(elbow, hand, 4, 2.9, tint);
    m.ball(hand, [3.36, 3.4, 3.9], strap, 6, 4);
    slab(m, shoulder, 7, brute ? 9 : 6.76, 7, tint, trim);
    if (!archer) spire(m, V(shoulder, 0, s * 3, 4), V(shoulder, -2, 9 * s, brute ? 17 : 11), 3.2, bone, horn);
  }
  if (archer) bow(m, p, w, k, arm);
  else {
    const hand = T(9 - 4 * smoothStep(step) + 15 * k, -15 + w * 3 + 8 * k, 4 + 23 * w + 6 * k);
    arm(-1, hand);
    if (rider) {
      const pitch = 0.7 - w * 0.36 - k * 0.81;
      const shaft = (f) => V(hand, f * cos(pitch), -f * 0.13, f * sin(pitch));
      m.rod(shaft(-21), shaft(42), 1.5, 1.15, wood);
      for (const j of [7, 10, 13]) m.rod(shaft(j), shaft(j + 1.2), 2, 1.9, trim);
      for (const side of both) spire(m, shaft(41), V(shaft(46), 0, side * 6, -5), 2.45, tin, blade);
      m.rod(shaft(31), shaft(41), 1.71, 2.28, trim);
      spire(m, shaft(41), shaft(55), 4.6, blade, tin);
      drape(m, shaft(32), 2, 11, 3, t, -abs(step) * 9, claret, trim, 5);
    } else if (brute) {
      m.rod(V(hand, -4, 0, -9), V(hand, 9, 0, 23), 1.9, 2.3, wood);
      slab(m, V(hand, 9, 0, 20), 10, 5, 7, tin, trim);
    } else sword(m, hand, 0.72 + 0.22 * step - 1.53 * w + 1.04 * k, 0.32 * k, elite ? 1.11 : 0.93);
    const off = T(11 + 5 * w - 5 * k, 13 + 2 * step, 9 + 3 * w);
    arm(1, off);
    if (!brute) shield(m, off, elite ? verdigris : iron, elite ? gilt : tin);
  }
}
function smoothStep(step) {
  return step * Math.abs(step);
}
function revenant(m, a) {
  const { kind, t, wind: w, strike: k, step } = a,
    royal = kind === 'palecollector';
  const p = [k * 5, 0, 40 + 2.4 * sin(t) + 5 * w - 4 * k],
    T = (...v) => V(p, ...v);
  const robe = royal ? 'c67364e' : 'c315055';
  const skirt = [0, 0.17, 0.55, 0.86, 0.91, 1].map((h) =>
    ring(16, (u, j) => {
      const r = 6 + 9 * h * h + (j % 2) * 1.5;
      return T(
        cos(u) * r - h * h * (12 + step * 6),
        sin(u) * r + 3 * h * sin(t + u),
        6 - h * 36 + h * h * (sin(t + 3 * u) * 3 + (j % 3) * 2),
      );
    }),
  );
  m.surface(skirt, (i, j) => (i === 3 ? trim : j % 2 ? robe : felt));
  slab(m, T(0, 0, 4), 9, 12, 9, robe, trim);
  const hood = T(0, 0, 14);
  m.ball(hood, [8.8, 8.8, 11], royal ? silk : linen);
  m.ball(T(5, 0, 13), [6.4, 7, 8.55], pit);
  skull(m, T(6, 0, 13), false);
  for (const s of both) {
    const base = T(0, 9 * s, 8),
      hand = T(10 + 8 * k, s * (16 + 5 * w), 4 + 13 * w - 4 * k + 1.6 * sin(t + s));
    m.rod(base, hand, 5.45, 3.86, robe);
    m.ball(hand, 3.1, bone, 6, 4);
    slab(m, base, 6, 7, 5.6, iron, trim);
    for (let j = 0; j < 3; j++) {
      const d = T(0, s * (9 + j * 3), 10);
      spire(m, d, V(d, -4, s * (j * 2 + 1), 10 - j), 3.7, bone, horn);
    }
    if (royal && s < 0) {
      const scythe = (h) => V(hand, h * (0.13 - w * 0.7 + k), 0, h * (1 - k * 0.8));
      m.rod(scythe(-23), scythe(35), 1.2, 1.47, wood);
      m.ball(scythe(34), 3.5, gilt);
      const tip = V(scythe(34), 15, 0, -1);
      m.rod(scythe(34), tip, 4, 3.1, blade);
      spire(m, tip, V(tip, 10, 0, -16), 4, tin, blade);
    } else {
      const bauble = V(hand, 3 + 5 * sin(t + s) + 3 * k, 0, -16);
      m.rod(hand, bauble, 0.55, 0.55, gilt);
      slab(m, bauble, 4.78, 4.78, 6.29, verdigris, trim);
      m.ball(V(bauble, 3, 0, 1), 2.3 + w, jade);
    }
  }
  if (royal) {
    const halo = ring(18, (u) => T(-5, 17 * cos(u), 16 + 17 * sin(u)));
    for (let i = 0; i < halo.length; i++) {
      m.rod(halo[i], halo[(i + 1) % halo.length], 1, 1, trim);
      if (i % 3 === 0) m.ball(halo[i], 2, gilt);
    }
  }
}
function hound(m, a) {
  const { step, lift, t, wind: w, strike: k } = a,
    p = [3 * k, 0, 23 + 1.6 * sin(t) + 2 * abs(step) - 4 * w + 4 * k],
    T = (...v) => V(p, ...v);
  m.rod(T(-17), T(13), 5, 8.2, hide, 7);
  m.ball(T(12, 0, 1), [10, 9, 10], iron);
  for (const s of both) {
    for (let i = 0; i < 5; i++) {
      m.rod(T(8 - i * 3.7, s * 3, 7), T(6 - i * 3.7, s * 7, -2), 1.45, 1.21, bone, 5);
      m.rod(T(6 - i * 3.7, s * 7, -2), T(9 - i * 3.7, s * 3, -7), 1.2, 0.75, horn, 5);
    }
    for (const f of both) {
      const hip = T(f * 13, s * 5, 1),
        toe = [f * 14 + 8 * f * s * step, s * 6, 2.2 + 6 * max(0, lift * f * s)];
      const joint = V(blend(hip, toe, 0.45), f === 1 ? -3 : 6, 0, 0);
      m.rod(hip, joint, 4.2, 2.6, iron);
      m.rod(joint, toe, 2.5, 1.9, bone);
      slab(m, toe, 5.6, 2.92, 2.31, black, tin);
    }
    spire(m, T(8, 5 * s, 6), T(1, 9 * s, 20), 4.4, trim, horn);
    spire(m, T(10, 6 * s, 6), T(7, 11 * s, 16), 3.25, blade, horn);
  }
  const skull = T(23 + 7 * k, 0, 5 - 4 * w + 3 * k),
    nose = V(skull, 8, 0, -3);
  m.rod(T(13, 0, 3), skull, 7, 6, tin);
  slab(m, skull, 9, 7, 6.7, bone, horn);
  m.rod(skull, nose, 5.5, 3.8, bone, 7);
  m.ball(V(nose, 2), 2.4, pit);
  for (const s of both) {
    const eye = V(skull, 5, s * 4.4, 1.5);
    m.ball(eye, 2.36, pit);
    m.ball(V(eye, 1, s * 1.4, 0), 1.32, jade);
    spire(m, V(skull, -2, 3.6 * s, 4), V(skull, -7, 6 * s, 14), 3.5, tin, black);
    spire(m, V(nose, 0, 2 * s, -2), V(nose, 0, 2 * s, -7), 1.25, bone);
  }
  m.rod(V(skull, 0, 0, -4), V(nose, 0, 0, -4 - w * 5), 3.2, 1.8, horn);
  let tail = T(-17);
  for (let j = 0; j < 6; j++) {
    const q = V(tail, -4, 2 * sin(t * 2 - j * 0.42), 2.8 - j * 0.9 + 2 * abs(step));
    m.rod(tail, q, 2.86 - 0.3 * j, 1.97 - 0.3 * j, j % 2 ? horn : bone, 5);
    tail = q;
  }
}
function titan(m, a) {
  const { t, step, lift, wind: w, strike: k } = a;
  const T = (x, y, z) => [x + 3 * k - 2 * w, y + step * 1.6, z + 32 + 1.4 * sin(t) + 2 * abs(step) + 2 * w - 4 * k];
  slab(m, T(0, 0, -3), 12, 14, 12, jet, slag);
  slab(m, T(0, 0, 9), 13, 20, 13, quartz, trim);
  slab(m, T(10, 0, 9), 5, 8, 9, amber, glass);
  spire(m, T(14, 0, 11), T(20, 0, 11), 4.2, sun, amber);
  const head = T(4, 0, 22);
  slab(m, head, 8, 8, 7, jet, trim);
  m.rod(T(10.8, 0, 17), T(12.4, 0, 22), 1.35, 1.9, gilt, 5);
  spire(m, T(4, 0, 27), T(1, 0, 36), 4.7, trim, blade);
  for (const s of both) {
    m.rod(T(11.6, 1 * s, 21), T(10, 6 * s, 22), 1.25, 1, sun);
    m.rod(T(12.1, s, 22), T(7, 8 * s, 26), 1.4, 2, trim);
    m.rod(T(12, 6 * s, 11), T(9, 14 * s, 17), 1.56, 1, trim);
    m.rod(T(12, 6 * s, 7), T(8, 13 * s, 11), 1.36, 0.94, gilt);
    const foot = [8 * s * step, 11 * s, 5 + 5 * max(s * lift, 0)],
      knee = V(foot, 3, 0, 12);
    m.rod(T(0, 7 * s, -4), foot, 6.8, 5.1, slag);
    slab(m, foot, 10.1, 8.5, 6, quartz, jet);
    slab(m, knee, 8, 7.66, 7.46, glass, trim);
    const socket = T(1, 18 * s, 11),
      fist = T(8 + 15 * k - s * step * 4, 23 * s, -5 + 22 * w - 5 * k);
    m.rod(socket, fist, 5, 7, jet);
    slab(m, socket, 10, 9, 9, glass, trim);
    slab(m, fist, 10, 8.9, 11, slag, jet);
    m.rod(V(socket, 0, 0, 4), V(socket, 0, 0, 5.3), 9.5, 8.7, trim, 7);
    m.rod(V(fist, 0, 0, 4), V(fist, 0, 0, 6), 9.4, 9.65, trim, 7);
    spire(m, V(socket, 8, 0, -1), V(socket, 14, 0, -2), 4.7, amber, gilt);
    for (let j = 0; j < 3; j++) {
      const d = T(-5, (10 + j * 6) * s, 12);
      spire(m, d, V(d, -3, s * (2 + j * 3), 23 - j * 4 + 4 * w), 6, amber, glass);
      spire(m, V(fist, 6, s * (j - 1) * 4, 4), V(fist, 10, (j - 1) * 6 * s, -8), 3, trim, amber);
    }
  }
}
function seraph(m, a) {
  const { t, wind: w, strike: k } = a;
  const T = (x, y, z) => [x + 3 * k, y, z + 28 + sin(2 * t) * 2 + 2 * w];
  const diadem = ring(12, (u) => T(-4, 9 * sin(u), 7 + 9 * cos(u)));
  diadem.forEach((v, j) => m.rod(v, diadem[(j + 1) % 12], 0.63, 0.63, trim, 4));
  for (const s of both)
    for (let j = 0; j < 5; j++) {
      const phase = sin(3 * t + 0.35 * j) * (1 - w),
        b = T(-3, s * 4, 7 - j * 3);
      const f = V(b, -4 + phase * 6 + 17 * k, (20 + 8 * w - j * 1.6 + 5 * k) * s, 13 - 7 * j + 6 * phase + 6 * w);
      const c = blend(b, f, 0.61);
      m.rod(b, c, 2, 3, trim, 5);
      spire(m, V(c, 0, 0, 2), V(f, 0, 0, 2), 2.3, bone, trim);
      spire(m, c, f, 5, j % 2 ? quartz : amber, j % 2 ? amber : sun);
    }
  slab(m, T(0, 0, 2), 6.4, 6, 8, jet, trim);
  slab(m, T(2, 0, 10), 5.7, 5.4, 5.8, bone, trim);
  m.rod(T(7, -3, 10), T(7, 3, 10), 1, 0.98, pit);
  for (const s of both) {
    spire(m, T(1, 4 * s, 12), T(0, 8 * s, 18), 2.3, gilt, amber);
    m.rod(T(5, s, 3), T(6, s * 6, 7), 1, 0.8, trim);
    const arm = T(1, 5 * s, 3),
      hand = T(9 + 7 * k, 8 * s, 2 + 9 * w);
    m.rod(arm, hand, 1.89, 1, quartz);
    m.ball(hand, 1.75 + w, amber);
  }
  m.ball(T(8, 0, 10), 1.7 + w, sun);
  spire(m, T(0, 0, -3), T(-6, 0, -22), 6, glass, trim);
  for (const side of both) spire(m, T(0, 4 * side, -3), T(-1, 9 * side, -17 + 3 * k), 3.4, amber, glass);
}
function wyrm(m, a) {
  const { t, wind: w, strike: k } = a;
  let prev;
  for (let i = 0; i <= 16; i++) {
    const u = i / 16,
      here = [33 - 80 * u + 8 * k, 5 * sin(t * 2 + u * 6), 32 + 7 * cos(t * 1.4 + u * 6) - 19 * u + 6 * w];
    if (prev) m.rod(prev, here, 6 - 4 * u, 4.7 - 4 * u, i % 2 ? horn : bone, 7);
    if (i === 0) {
      slab(m, here, 12, 9, 8, bone, horn);
      m.rod(here, V(here, 12, 0, -3), 7, 4, bone);
      m.rod(V(here, 0, 0, -5), V(here, 11, 0, -7 - 6 * w), 3, 2, horn);
      for (const s of both) {
        m.ball(V(here, 6, s * 6, 2), 2.65, pit);
        m.ball(V(here, 7, s * 7, 2), 1.55, jade);
        spire(m, V(here, 0, s * 6, 4), V(here, -11, s * 12, 11), 4, tin, bone);
        spire(m, V(here, 11, s * 3, -5), V(here, 12, s * 3, -11), 2, bone);
      }
    } else spire(m, V(here, 0, 0, 2), V(here, -3, 0, 14 - 10 * u), 3 - 2 * u, tin, bone);
    if (i > 2 && i < 10)
      for (const s of both) {
        const point = V(here, -3, s * 10, -5);
        m.rod(here, point, 2.5, 1.6, bone, 6);
        m.rod(point, V(point, 4, -3 * s, -9), 1.6, 0.66, horn, 6);
      }
    if (i === 5)
      for (const s of both) {
        const joint = V(here, 6, 22 * s, 21 + 9 * sin(t * 2) + 6 * w);
        m.rod(here, joint, 4, 3, bone);
        let last;
        for (let j = 0; j < 6; j++) {
          const q = V(joint, -7 - 9 * j, s * (32 - 4 * j), 6 - 7 * j + 6 * sin(t * 2 + 0.4 * j));
          if (last) m.tri(joint, last, q, j === 3 ? linen : felt);
          if (j !== 3) m.rod(joint, q, 1.77, 0.55, bone, 5);
          last = q;
        }
      }
    prev = here;
  }
}
// Warded creatures use the same joint frame but carry their own mineral, leather or bone surface.
function golem(m, a) {
  const deep = a.kind === 'crystalGolem',
    spore = a.kind === 'oldspore';
  titan(
    dyes(m, {
      [jet]: deep ? 'g231a4b' : 'g193936',
      [slag]: deep ? 'g595193' : 'g23463e',
      [quartz]: deep ? 'g635096' : 'g356153',
      [glass]: deep ? 'g8292ca' : 'g5e8b68',
      [trim]: deep ? 'm5680b9' : 'm849660',
      [amber]: deep ? 'g62bcdc' : 'g97b869',
      [sun]: deep ? '!8becff' : '!a7ef8c',
    }),
    a,
  );
  if (spore)
    for (const s of both)
      for (let j = 0; j < 3; j++) {
        const light = V(
          [5 * a.strike, s * (10 + 5 * j) + a.step * 1.6, 58 + sin(a.t) * 1.4],
          -4 * j,
          0,
          3 * sin(a.t + j) + 3 * a.wind,
        );
        m.rod(V(light, 0, 0, -12), light, 2.38, 1.14, bone, 6);
        m.rod(light, V(light, 0, 0, 6), 7, 1.5, j % 2 ? 'gf1ac73' : 'gabc766', 9);
      }
}
function brandedHound(m, a) {
  const ember = a.kind === 'cinderHound';
  hound(
    dyes(m, {
      [iron]: ember ? 'm7f4234' : 'm334768',
      [jade]: ember ? '!ff7529' : '!c4eff9',
      [bone]: ember ? 'g513638' : 'g8b9f99',
    }),
    a,
  );
  if (!ember) {
    const tip = [36 + 10 * a.strike, 2 * sin(a.t * 2), 21 - 6 * a.wind];
    m.rod(V(tip, -4, 0, 8), tip, 0.66, 0.66, gilt, 5);
    m.ball(tip, 3.77, amber);
    m.ball(V(tip, 2, 1), 2, sun);
  }
}
export const ranks = {
  ...warbands,
  ...packs,
  ...brood,
  starfang: gloamWolf,
  oldspore: golem,
  crystalGolem: golem,
  cinderHound: brandedHound,
  lanternjaw: brandedHound,
  palerider: (m, a) =>
    soldier(dyes(m, { [iron]: 'me4d8bc', [claret]: 'c9f7753', [jade]: sun, [black]: 'm73563f' }), { ...a, kind: 'deadlancer' }),
  tollkeeper: (m, a) =>
    soldier(dyes(m, { [iron]: 'm554451', [claret]: 'c47387a', [jade]: '!b684ff', [bone]: 'ba69488' }), {
      ...a,
      kind: 'deadlancer',
    }),
  deadknight: soldier,
  deadlancer: soldier,
  bonechanter: revenant,
  palecollector: revenant,
  bonewyrm: wyrm,
  gravehound: hound,
  prismatica: titan,
  archer: soldier,
  brute: soldier,
  boneguard: soldier,
  seraph,
};

// Identical lighting, UVs and geometry on the worker and on browsers with no worker support.
// The capture callback receives only the occupied rectangle, including its subpixel anchor.
let lens, shrine;
// The three animated fire plumes need both the depth buffer and a fringe for rising embers.
function guardian(pose, capture) {
  const q = pose.detail;
  if (!shrine) {
    const surface = typeof document === 'undefined' ? new OffscreenCanvas(1, 1) : document.createElement('canvas');
    shrine = surface.getContext('2d');
  }
  const c = shrine.canvas;
  if (c.width !== q * 214) {
    c.width = q * 214;
    c.height = q * 158;
  }
  shrine.resetTransform();
  shrine.clearRect(0, 0, c.width, c.height);
  shrine.setTransform(q, 0, 0, q, 107 * q, 112 * q);
  const p = { ...pose, time: pose.t, phase: pose.t, run: pose.walking ? 1 : 0, snap: pose.strike, down: pose.sleep };
  const mesh = carve(shrine, p.face, p.elev, q);
  const points = gloamWolf(mesh, p);
  sparks(shrine, mesh, points, p);
  mesh.finish(p.hit, (buf, rect) => tailFire(buf, points, p, rect));
  const bounds = [106, 111, 106, 111];
  for (const key of Object.keys(points)) {
    const v = points[key];
    if (!Array.isArray(v) || !Number.isFinite(v[0])) continue;
    const [x, y] = mesh.project(v);
    bounds[0] = Math.min(bounds[0], 107 + x);
    bounds[1] = Math.min(bounds[1], 112 + y);
    bounds[2] = Math.max(bounds[2], 107 + x);
    bounds[3] = Math.max(bounds[3], 112 + y);
  }
  // Use generous fixed margins to fit leaping, all headings, and every trailing tail.
  const x = Math.max(0, Math.min(41, Math.floor(bounds[0] - 36)));
  const y = Math.max(0, Math.min(19, Math.floor(bounds[1] - 53)));
  const right = Math.min(214, Math.max(173, Math.ceil(bounds[2] + 36)));
  const bottom = Math.min(158, Math.max(137, Math.ceil(bounds[3] + 14)));
  return capture(c, x * q, y * q, (right - x) * q, (bottom - y) * q, 107 - x, 112 - y);
}
export function rasterEastern(pose, capture) {
  if (pose.kind === 'starfang') return guardian(pose, capture);
  if (!lens) {
    const surface = typeof document === 'undefined' ? new OffscreenCanvas(1, 1) : document.createElement('canvas');
    lens = surface.getContext('2d');
  }
  lens.setTransform(pose.detail, 0, 0, pose.detail, 0, 0);
  const mesh = reliquary(lens, { ...pose, capture });
  if (pose.dress) resident(mesh, pose);
  else if (pose.npc) keeperRigs[pose.kind](mesh, pose.t, pose.greet, pose.chat, pose.blink);
  else ranks[pose.kind](mesh, pose);
  return mesh.finish();
}
