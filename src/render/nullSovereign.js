// NULL, a reliquary built around a void. Each broken dial, joint and shutter follows a confirmed encounter cue.
const { PI, sin, cos, abs, hypot, max, min } = Math;
const tau = 2 * PI;
const pair = [-1, 1],
  Z = [0, 0, 1],
  X = [1, 0, 0],
  Y = [0, 1, 0];
const basalt = 'g2c2c33',
  night = 'g18191f',
  slit = '!080808',
  abyss = '!010103';
const brass = 'm976c3b',
  gilt = 'pc3924b',
  edge = 'pe0b877',
  burned = 'm473324',
  bronze = 'm715132';
const plate = 'm384449',
  cobalt = 'm253239',
  steel = 'm717e7c',
  patina = 'm537169',
  verdigris = 'm345752';
const ivory = 'bcbbda1',
  tooth = 'ba69982',
  bone = 'b766859',
  limestone = 'gcdbfa5',
  worn = 'g917e66';
const cloak = 'c282230',
  soot = 'c151723';
const combine = (a, b, k = 1) => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k];
const delta = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const at = (a, x, y, z) => [a[0] + x, a[1] + y, a[2] + z];
const mix = (a, b, t) => [a[0] + t * (b[0] - a[0]), a[1] + t * (b[1] - a[1]), a[2] + t * (b[2] - a[2])];
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const norm = (v) => {
  const d = hypot(...v) || 1;
  return [v[0] / d, v[1] / d, v[2] / d];
};
const sat = (x) => max(0, min(1, x));
const circles = new Map();
function circle(n) {
  if (!circles.has(n))
    circles.set(
      n,
      Array.from({ length: n }, (_, i) => [cos((tau * i) / n), sin((tau * i) / n)]),
    );
  return circles.get(n);
}
function frame(o, u, v, w) {
  return (x, y, z) => [
    o[0] + u[0] * x + v[0] * y + w[0] * z,
    o[1] + u[1] * x + v[1] * y + w[1] * z,
    o[2] + u[2] * x + v[2] * y + w[2] * z,
  ];
}
function facing(o, yaw = 0, pitch = 0) {
  const c = cos(yaw),
    s = sin(yaw),
    p = cos(pitch),
    q = sin(pitch);
  return frame(o, [c * p, s * p, q], [-s, c, 0], [-c * q, -s * q, p]);
}
function along(a, b, up = Z) {
  const n = norm(delta(b, a)),
    axis = norm(cross(abs(n[2]) > 0.985 && up === Z ? Y : up, n));
  return frame(a, n, axis, cross(n, axis));
}
// A chased ridge catches the key light. Dark sides separate adjacent lamellae without drawn edges.
function keel(m, a, b, w, h, c, d, up = Z, lean = 0) {
  const f = along(a, b, up),
    l = hypot(...delta(b, a));
  const root = f(-l * 0.13, 0, 0),
    lft = f(l * 0.18, w, -h * 0.21),
    rgt = f(l * 0.18, -w, -h * 0.21);
  const peak = f(l * 0.25, lean, h),
    heel = f(l * 0.19, 0, -h * 0.92);
  m.tri(root, lft, peak, c);
  m.tri(root, rgt, peak, d);
  m.tri(lft, b, peak, c);
  m.tri(rgt, b, peak, d);
  m.tri(lft, b, heel, d);
  m.tri(rgt, b, heel, d);
  m.tri(lft, heel, root, d);
  m.tri(rgt, heel, root, d);
}
function tablet(m, path, back, top, side, lip = top, bevel = 0.1) {
  const centroid = [0, 0, 0];
  for (const point of path) for (let i = 0; i < 3; i++) centroid[i] += point[i] / path.length;
  const rear = path.map((a) => combine(a, back));
  const front = path.map((a) => combine(mix(a, centroid, bevel), back, -0.21));
  m.face(front, top);
  m.face(rear, side);
  for (let i = 0; i < path.length; i++) {
    const j = (i + 1) % path.length;
    m.face([path[i], path[j], front[j], front[i]], lip);
    m.face([path[i], path[j], rear[j], rear[i]], side);
  }
}
// An asymmetrical lathe, for the hollow torso, armoured sleeves and stone skull.
function shell(m, f, rows, n, color) {
  const hull = rows.map(([x, y, z, rx, ry]) => circle(n).map(([c, s]) => f(x + rx * c, y + ry * s, z)));
  m.surface(hull, color);
  const cap = typeof color === 'function' ? color(0, 0) : color;
  m.face(hull[0], cap);
  m.face(hull[hull.length - 1], cap);
}
function band(m, a, b, r0, r1, c, n = 8) {
  m.rod(a, b, r0, r1, c, n);
}
function line(m, points, c, r = 0.21) {
  for (let i = 1; i < points.length; i++) band(m, points[i - 1], points[i], r, r, c, 4);
}
function jewel(m, f, x, y, z, r, c) {
  const a = f(x + r * 0.69, y, z),
    u = f(x, y, z + r * 1.5),
    l = f(x, y - r, z),
    d = f(x, y, z - r * 1.5),
    b = f(x, y + r, z);
  m.tri(a, u, l, c);
  m.tri(a, l, d, bronze);
  m.tri(a, d, b, c);
  m.tri(a, b, u, edge);
}
// Sweep a stone arch in its own plane, cutting a stepped rebate on each rim.
function arc(m, f, r, w, h, a, b, c, d, n, notch = 0) {
  const polar = (x, r, u) => f(x, r * cos(u), r * sin(u));
  let prev;
  for (let i = 0; i <= n; i++) {
    const u = a + ((b - a) * i) / n;
    const v = u + (i === 0 ? notch : i === n ? -notch : 0);
    const next = [
      polar(h, r - w * 0.74, v),
      polar(h, r + w * 0.74, u),
      polar(h * 0.55, r + w, u),
      polar(-h, r + w, u),
      polar(-h, r - w, v),
      polar(h * 0.55, r - w, v),
    ];
    if (!i) m.face(next, bronze);
    if (prev)
      for (let k = 0; k < 6; k++) {
        const j = (k + 1) % 6;
        m.face([prev[k], prev[j], next[j], next[k]], k === 0 ? c : k === 1 || k === 5 ? d : k === 3 ? c : burned);
      }
    prev = next;
  }
  m.face(prev, bronze);
}
// The dial is an ancient division of the sky. Missing wedges leave open sky between the stones.
function astrolabe(m, q) {
  const { t, phase, z, charge, pulse, fracture, down } = q;
  const r = 37.5 + phase * 1.05 + 1.3 * charge + 1.7 * pulse;
  const dial = facing([-13, 0, z + 4], -0.29 + 0.13 * sin(t * 0.33), 0.08 + 0.17 * cos(t * 0.48));
  const plane = (x, y, h) => dial(x, y, h * (0.89 - 0.08 * down));
  const speed = 0.078 * t + 0.15 * charge - 0.16 * pulse;
  for (let i = 0; i < 12; i++) {
    if (i === 4 || (i === 8 && phase < 3)) continue;
    const a = (tau * i) / 12 + speed;
    const gap = 0.029 + 0.027 * (i % 3) + 0.035 * charge + 0.011 * fracture;
    const b = a + PI / 6 - gap;
    const radius = r + 0.35 * sin(i * 2.81 + t * 1.45) + (i % 3 === 0 ? 1.1 : 0) + fracture * (i % 3) * 1.38;
    const f = (x, y, h) => plane(x + 1.9 * sin(i * 2.3 + t * 0.42), y, h);
    const p = (u, v, x) => f(x, v * cos(u), v * sin(u));
    const w = i % 3 === 0 ? 2.95 : 2.31;
    arc(m, f, radius, w, 1.23, a, b, i % 4 === 1 ? verdigris : basalt, brass, m.fine ? 7 : 4, 0.034);
    if (m.fine) {
      for (const offset of [-1, 1]) {
        const rr = radius + w * 0.63 * offset;
        for (let j = 0; j < 5; j++) {
          const u = a + 0.031 + ((b - a - 0.061) * j) / 5;
          const v = u + (b - a - 0.061) / 5;
          m.face([p(u, rr - 0.13, 1.29), p(u, rr + 0.13, 1.29), p(v, rr + 0.13, 1.29), p(v, rr - 0.13, 1.29)], gilt);
        }
      }
    }
    const mid = (a + b) * 0.5;
    // Each tablet has a different sequence of engraved tally marks.
    for (let j = -3; j <= 3; j++) {
      const u = mid + j * 0.049;
      const size = j === 0 ? 1.48 : 0.48 + ((i * 311 + j * 571) & 3) * 0.22;
      const inner = p(u - 0.006, radius - size, 1.3),
        outer = p(u + 0.006, radius + size, 1.3);
      m.tri(inner, outer, p(u + 0.015, radius - 0.42, 1.31), j === 0 ? edge : brass);
      if (j === 0) m.tri(inner, outer, p(u - 0.02, radius + 0.43, 1.31), gilt);
    }
    if (i % 3 === 0)
      keel(m, p(mid, radius + w, 0), p(mid, radius + w + 4.1 * phase * 0.43 + 0.85, 0), 1.2, 1.3, brass, gilt, X);
  }
  // In the later phases a second orbital track tilts out of the zodiac.
  if (phase > 1) {
    const angle = 0.36 * sin(t * 0.73) - 0.19;
    const f = frame([-19, 0, z + 4], [0.56, -0.36, 0.72], [0.12, 1.02, 0.08], [-0.68, 0.23, 0.61]);
    for (let i = 0; i < 7; i++) {
      const a = (i * tau) / 7 + angle - t * 0.24;
      const rr = 46 + 3 * charge + 2 * fracture + sin(t + i);
      arc(m, f, rr, 0.58, 0.5, a, a + 0.73, brass, gilt, m.fine ? 10 : 6, 0.015);
      const orb = f(0, rr * cos(a + 0.81), rr * sin(a + 0.81));
      m.ball(orb, 1.24, plate, 6, 4);
      if (phase === 3) {
        const pole = f(0, (rr + 6) * cos(a + 0.81), (rr + 6) * sin(a + 0.81));
        keel(m, orb, pole, 1.35, 1.24, steel, brass, X);
      }
    }
  }
}
// Layers of charred ceremonial linen, hanging from the pointed rib cage.
function vestments(m, q) {
  const { z, t, phase, pulse, fracture, down } = q;
  const swish = sin(t * 1.32);
  const f = facing([-2, 0, z], -0.13 + 0.06 * swish);
  shell(
    m,
    f,
    [
      [0, 0, -28, 4, 3.8],
      [0, 0, -23, 8, 8.3],
      [0, 0, -13, 9, 12],
      [0, 0, 1, 12, 17],
      [0, 0, 12, 11, 20],
      [0, 0, 16, 7, 15],
      [0, 0, 20, 6, 8],
    ],
    m.fine ? 20 : 12,
    (i) => (i === 0 ? bronze : i === 4 ? plate : night),
  );
  for (let j = 0; j < 13; j++) {
    const a = (tau * (j + 1)) / 13 - 0.03 * t;
    const drift = sin(t * 1.8 + j * 1.12);
    const base = 12 + 3.5 * Math.sin(j * 1.87) ** 2;
    const length = 15.4 + ((j * 13) % 9) + 5 * cos(a) ** 6;
    const mesh = [];
    for (let i = 0; i <= 7; i++) {
      const k = i / 7;
      const spread = base * (1 - 0.42 * sin(k * 2.9)) + (phase + 2 * pulse + fracture) * k * 2.14;
      const angle = a + 0.29 * sin(4 * k - t * 1.16 + j * 0.55) * k + 0.34 * k;
      const r = spread + (i % 2) * 0.28;
      const x = cos(angle) * r - 6.6 * k + 0.9 * swish * k - 2.51;
      const y = sin(angle) * r + 1.55 * k * drift;
      const height = -8.8 - k * length + k * 1.84 * drift;
      const width = (i === 7 ? 0.032 : 5.4 * (1 - 0.44 * k)) * (j % 2 ? 0.92 : 1.12);
      const row = [];
      for (let d = 0; d <= 5; d++) {
        const w = width * ((2 * d) / 5 - 1),
          fold = d === 0 || d === 5 ? -0.2 : d === 2 ? 0.83 : -0.54;
        row.push(
          f(x - w * sin(angle) + fold * cos(angle), y + w * cos(angle) + fold * sin(angle), height + k * abs(w) * 0.36),
        );
      }
      mesh.push(row);
    }
    m.surface(
      mesh,
      (i, jj) => (jj === 0 && j % 3 === 1 ? bronze : jj === 4 && j % 4 === 0 ? brass : j % 2 ? cloak : soot),
      false,
    );
  }
  // Suspended ceremonial tablets unfold like an inverted flower.
  for (const s of pair) {
    for (let i = 0; i < 4; i++) {
      const flutter = sin(1.4 * t + i * 1.55 + s);
      const angle = 0.22 + i * 0.34;
      const d = 3.8 + 4.03 * i;
      const a = f(8.88 - i * 2, s * d, -8.85 - i * 0.93);
      const b = f(10.85 - 3 * i, s * (d + angle * (7 + phase * 2)), -16 - i * 0.62);
      const c = f(
        5 - i * 3.55 + flutter,
        s * (d * 0.62 + angle * (3.3 + 2 * phase + 4 * pulse) + flutter * 1.66),
        -37.5 + 4.45 * i + 2 * flutter,
      );
      const points = [a, b, c, at(a, 1, -3.74 * s, -6.12)];
      tablet(m, points, [-1.65, 0, 0], i % 2 ? verdigris : plate, basalt, brass, 0.13);
      keel(m, mix(a, b, 0.47), mix(b, c, 0.84), 1.36, 0.68, brass, bronze, X);
    }
  }
  // The lowest broken stele is held only by gravity.
  for (const s of pair) {
    const hang = 1.12 * sin(1.4 * t + s);
    const a = f(15.41, s * 4.56, -15.65),
      b = f(10.27, s * (3.97 + hang), -33.21 + hang);
    const tip = at(b, -2.43, s * (3.18 + 0.87 * hang), -5.13);
    const outer = f(11.9, s * 10.22, -18.41);
    const inner = f(12.64, s * 2.01, -23.12);
    tablet(m, [a, outer, b, inner], [-1.56, 0, 0.02], plate, basalt, brass, 0.11);
    keel(m, a, tip, 1.52, 0.85, brass, verdigris, X);
    const high = f(10.8, s * 18.18, -12.12),
      low = f(9.12, s * 15.33, -30.7 + hang);
    const mid = f(11.74, s * 9.74, -18.78);
    tablet(m, [mid, high, f(10.23, s * 20.12, -19.52), low], [-1, 0, 0], basalt, night, bronze, 0.13);
    keel(m, high, low, 1.68, 0.95, verdigris, steel, X);
    line(m, [f(12.14, s * 16.4, -14.68), f(13.15, s * 14.83, -18.64), f(13.1, s * 9.97, -21), inner], brass, 0.16);
    for (let j = 0; j < 4; j++) {
      m.ball(f(13.07, s * (9.97 + 1.45 * j), -20.82 + 0.69 * j), 0.38, gilt, 4, 3);
    }
  }
  const point = f(6 + 1.6 * swish, 1.2 * swish, -41.5 + 1.16 * swish + 5 * down);
  keel(m, f(10, 0, -21), point, 4.18, 2.51, verdigris, basalt, X);
  jewel(m, f, 15.24, 0, -18.17, 2.98, plate);
  jewel(m, f, 17.17, 0, -18.17, 1.48, q.glow);
  keel(m, f(12, 0, -22), mix(f(10, 0, -21), point, 0.84), 0.96, 0.86, brass, gilt, X);
}
function aperture(m, q) {
  const { core, t, charge, pulse, phase, open, glow } = q;
  const f = facing(core, -0.226 + 0.033 * sin(t), 0.12);
  const polar = (u, r, x = 0) => f(x, r * cos(u), r * sin(u));
  const r = 8.8 * open;
  // Behind the seal there is no solid body. The black sphere is the event horizon.
  m.ball(core, r, abyss, 22, 13);
  const back = facing(f(-4.1, 0, 0), -0.226 + 0.033 * sin(t), 0.12);
  arc(m, back, 11.06, 4.72, 2.24, 0, tau, night, brass, m.fine ? 39 : 24);
  arc(m, f, r + 0.42, 0.28, 0.48, 0, tau, glow, brass, m.fine ? 48 : 26);
  const speed = 0.27 * t + 0.21 * charge - 0.09 * pulse;
  for (let j = 0; j < 10; j++) {
    const a = (j * tau) / 10 + speed;
    const b = a + 0.58;
    const radius = r + 1.95 + 0.31 * sin(j * 2 + t);
    const tip = a - 0.15 - 0.42 * charge + 0.16 * pulse;
    const d = radius + 4.9 + 0.4 * phase + 0.41 * cos(j * 1.52 + t * 1.22);
    const panel = [
      polar(tip, r + 0.27, 1.54),
      polar(a, radius + 0.38, 1.88),
      polar(a + 0.27, d, -0.85),
      polar(b, d - 1.34, -0.44),
      polar(b - 0.15, radius, 1.85),
    ];
    tablet(m, panel, [-1, 0, -0.21], j % 2 ? plate : verdigris, night, bronze, 0.085);
    keel(m, polar(a + 0.1, d - 0.86, 0.22), polar(tip, r + 0.42, 2.14), 0.8, 0.54, gilt, brass, X);
    const base = polar(a + 0.27, d - 2.04, 1.51);
    m.ball(base, 0.68, j % 2 ? brass : edge, 5, 3);
    if (m.fine) m.ball(polar(a + 0.27, d - 2.04, 2.01), 0.26, night, 4, 3);
  }
  // Nested rotating circles converge as the shutters close.
  for (let j = 0; j < 5; j++) {
    const a = (j * tau) / 5 - 0.21 * t - 0.31 * charge;
    arc(m, f, 15.65 + 0.64 * pulse, 1.05, 0.85, a, a + 1.03, bronze, gilt, m.fine ? 8 : 5, 0.03);
    for (let i = 0; i < 4; i++) {
      const u = a + 0.14 + 0.25 * i;
      m.tri(polar(u, 16.35, 0.93), polar(u - 0.061, 15.35, 0.93), polar(u + 0.06, 15.35, 0.93), i % 2 ? brass : edge);
    }
  }
}
// A funerary mask split along the bridge of the nose. The headdress is a set of
// open lancets, so the large ring behind it can be seen through the crown.
function visage(m, q) {
  const { t, z, charge, phase, grasp, hole, pulse, hit, fracture, glow, down } = q;
  const rise = 1.68 * grasp - 1.96 * hole + 1.64 * pulse + 0.51 * sin(1.53 * t);
  const yaw = -0.16 + 0.091 * sin(0.79 * t) - 0.08 * grasp + 0.19 * hit;
  const nod = -0.15 + 0.17 * grasp - 0.12 * hole - 0.1 * charge + 0.24 * pulse + 0.16 * hit - 0.82 * down;
  const f = facing([6 + 1.75 * hole - 1.25 * grasp, 0.56 * sin(t * 1.08), z + 24.38 + rise], yaw, nod);
  const back = delta(f(-1.41, 0, 0), f(0, 0, 0));
  shell(
    m,
    f,
    [
      [-1, 0, -9.4, 3.6, 3.4],
      [-1, 0, -5, 6.41, 7.23],
      [-0.8, 0, 0.69, 7.32, 8.28],
      [-1.2, 0, 5, 6.37, 8.21],
      [-1, 0, 9, 5.87, 6.7],
      [-1.9, 0, 11.7, 4, 3.1],
    ],
    m.fine ? 18 : 12,
    (i) => (i === 1 || i === 2 ? night : basalt),
  );
  // Five sections of cut limestone. The missing section forms the hollow between the brows and cheekbones.
  const slices = [
    [-9.86, 2.18, 4.44, 2.88],
    [-8.14, 4.19, 6.58, 2.64],
    [-6.5, 5.65, 6.52, 2.46],
    [-5.23, 6.5, 7.35, 2.32],
    [-3.65, 7.21, 7.58, 2.18],
    [-1.79, 7.86, 7.14, 2.73],
    [-0.88, 7.96, 7.53, 2.94],
    [1.1, 8.31, 7.91, 2.72],
    [3.35, 8.11, 7.91, 2.87],
    [6.58, 7.52, 7.28, 2.42],
    [8.29, 6.31, 6.07, 1.47],
  ];
  for (const s of pair) {
    const shift = (phase - 1) * 0.038 + 0.24 * fracture + 0.19 * hit;
    const p = (x, y, h) => f(x, s * (y + shift), h);
    const g = slices.map(([h, w, fore, temple], i) => {
      const fuzz = i < 4 ? 0.67 : 0;
      const row = [];
      for (let j = 0; j <= 8; j++) {
        const v = j / 8,
          y = v * w,
          taper = Math.pow(v, 2.82);
        const cheek = i >= 4 && i <= 6 ? 1.06 * sin(PI * v) : 0;
        const chin = i < 2 ? v * v * 0.94 : 0;
        const dip = i === 6 ? 1.74 * v * v : i === 7 ? 1.91 * v : 0;
        row.push(p(fore + (temple - fore) * taper + cheek - fuzz * v, y, h + dip + chin));
      }
      return row;
    });
    m.surface(g.slice(0, 7), (i, j) => (j > 6 ? worn : i === 0 ? tooth : limestone), false);
    m.surface(g.slice(7), (i, j) => (j === 7 ? worn : limestone), false);
    const brow = [
      p(8.4, 0.28, 1.23),
      p(8.2, 3.15, 2.52),
      p(6.55, 6.4, 3.42),
      p(3.34, 8.14, 3.36),
      p(5.11, 7.52, 2.21),
      p(7.7, 3, 0.93),
    ];
    tablet(m, brow, back, ivory, worn, tooth, 0.09);
    // Dark socket, gilt lower lid and a rake of light set back in the stone.
    const a = p(8.55, 0.87, 0.39),
      b = p(8.01, 4.56, 1.41),
      c = p(5.74, 7.1, 1.68),
      d = p(7.71, 4.89, -0.68),
      e = p(8.38, 1.94, -0.79);
    m.tri(a, b, e, slit);
    m.tri(b, d, e, slit);
    m.tri(b, c, d, slit);
    const inner = p(8.62, 1.41, 0.22),
      mid = p(8.54, 3.6, 0.18 + 0.17 * pulse),
      corner = p(6.88, 6.35, 1.18);
    m.tri(inner, p(8.54, 3.45, 0.74 + 0.11 * grasp), mid, glow);
    m.tri(mid, p(8.54, 3.45, 0.74 + 0.11 * grasp), corner, glow);
    line(m, [e, d, c], brass, 0.139);
    // Chiselled planes of the nose, lips and chin.
    m.tri(p(9.19, 0, -2.83), p(8.44, 0.03, 1.53), p(7.79, 1.28, -2.42), ivory);
    m.tri(p(9.19, 0, -2.83), p(7.76, 1.41, -2.48), p(7, 0.22, -3.1), worn);
    m.tri(p(7.86, 0, -4.61), p(7.81, 2.9, -5.13), p(7.83, 0.84, -4.18), tooth);
    m.tri(p(7.88, 0, -4.77), p(7.87, 2.94, -5.11), p(7.51, 0.09, -5.1), night);
    m.tri(p(7.88, 0, -5.09), p(7.87, 2.94, -5.11), p(7.53, 0, -5.74), ivory);
    // The paired tear grooves extend along the cheeks.
    const streak = [p(7.99, 4.8, -0.23), p(7.67, 4.9, -2.75), p(6.32, 4.17, -4.16), p(5.48, 4.01, -6.42)];
    line(m, streak, brass, 0.17);
    m.tri(p(8.18, 2.65, -0.48), p(7.9, 2.88, -0.64), p(7.94, 2.87, -3.25), bronze);
    m.tri(p(8.18, 2.65, -0.48), p(8.23, 3.72, -0.49), p(7.94, 2.87, -3.25), brass);
    for (let j = 0; j < 3; j++) {
      const x = 6.72 - 0.53 * j,
        h = -1.16 - 0.81 * j;
      m.tri(p(x, 5.77, h), p(x, 6.27, h + 0.22), p(x - 0.93, 6.55, h - 0.07), bronze);
    }
    // The brow joins the crest via a small circlet of stepped gold.
    line(m, [p(7.59, 0.48, 6.94), p(7.42, 3.48, 6.08), p(5.31, 6.65, 5.48)], brass, 0.22);
    for (let j = 0; j < 3; j++) {
      const x = 7.36 - j * 0.29,
        h = 6.33 - j * 0.38;
      keel(m, p(x, 2.56 + 0.91 * j, h), p(x + 0.1, 2.91 + 1.06 * j, h - 1.36), 0.23, 0.22, gilt, bronze, X);
    }
    const rim = [
      p(5.13, 7.94, 3.95),
      p(3.84, 8.27, -0.71),
      p(4.08, 7.3, -4.31),
      p(4.96, 3.46, -8.71),
      p(4.62, 0.65, -10.89),
    ];
    line(m, rim, brass, 0.54);
    // Ivory and verdigris temple flanges, suspended votive chain and seal.
    const wing = 1.23 * grasp + 0.94 * pulse + phase * 0.4;
    const casque = [
      p(-0.51, 6.94, 9.84),
      p(-2, 11.4 + wing, 6.24),
      p(0.44, 12.94 + wing, -5.86),
      p(3.23, 9.66, -12.39),
      p(3.99, 7.76, -0.23),
    ];
    tablet(m, casque, back, verdigris, basalt, brass, 0.13);
    for (let i = 0; i < 3; i++) {
      const u = p(1.25 - 0.45 * i, 8.36 + i * 0.9, 5.54 - i * 0.18);
      const v = p(3.6 - i * 0.83, 8.29 + i * 1.33, -6.74 - i * 1.14);
      band(m, u, v, 0.29, 0.11, i === 1 ? patina : gilt, 5);
    }
    const pin = p(4.14, 8.77, 0.62);
    band(m, p(1.02, 8.77, 0.62), pin, 2.23, 2.11, brass, 10);
    jewel(m, p, 4.41, 8.77, 0.62, 1.06, glow);
    const drop = p(4.13 + sin(t * 1.67 + s), 11.77 + 1.53 * sin(1.34 * t + s), -13 + rise * 0.51);
    line(m, [pin, drop], brass, 0.124);
    for (let i = 0; i < 4; i++) m.ball(mix(pin, drop, 0.62 + i * 0.13), 0.32, edge, 4, 3);
    jewel(m, p, 4.13 + sin(t * 1.67 + s), 11.77 + 1.53 * sin(1.34 * t + s), -14.8 + rise * 0.51, 1.46, patina);
    // A hollow crescent above the mask follows the impact and opens across phases.
    const arcW = (phase - 1) * 1.34 + charge * 1.58 + pulse * 1.86;
    const top = 22.8 + phase * 1.22 + rise * 0.16;
    const outside = [
      [4, 7.74, 4.65],
      [2.8, 10.12, 9.12],
      [1.5, 11.64 + arcW, 15.5],
      [0.76, 10.58 + arcW, top - 4.65],
      [0.45, 6.13 + arcW * 0.63, top],
    ];
    const inside = [
      [6.81, 1.1, 6.4],
      [4.25, 3.74, 10.61],
      [2.94, 7.22 + arcW * 0.9, 15.53],
      [1.89, 8.64 + arcW, top - 4.84],
      [0.66, 6.13 + arcW * 0.63, top - 0.13],
    ];
    for (let j = 0; j < 4; j++) {
      const panel = [p(...outside[j]), p(...outside[j + 1]), p(...inside[j + 1]), p(...inside[j])];
      tablet(m, panel, back, j === 0 ? patina : plate, basalt, gilt, 0.13);
      const lo = mix(panel[0], panel[3], 0.34),
        hi = mix(panel[1], panel[2], 0.34);
      band(m, lo, hi, 0.49 - 0.08 * j, 0.41 - 0.09 * j, brass, 6);
      band(m, panel[2], panel[3], 0.34, 0.44, gilt, 5);
    }
    for (let i = 0; i < 2 + phase; i++) {
      const a = p(1 + 0.54 * i, 7.41 + 0.42 * i, 5.12 + i * 0.46);
      const b = p(-3 - i * 1.51, 13.12 + i * 1.38 + arcW * 0.46, 23.11 - i * 4.74 + charge);
      keel(m, a, b, 2.3 - 0.26 * i, 1.1, i % 2 ? verdigris : brass, i % 2 ? steel : burned, X);
    }
    // Architectural cracks have their own irregular path, not mirrored face paint.
    if (s === -1)
      line(m, [p(7.23, 4.07, 5.9), p(7.48, 3.14, 4.33), p(7.79, 4.01, 3.57), p(7.93, 3.46, 2.51)], burned, 0.109);
    else line(m, [p(7.99, 2.9, -1), p(7.84, 2.89, -2.23), p(7.91, 3.6, -2.76), p(6.93, 3.4, -3.78)], burned, 0.106);
  }
  // Third eye hangs in an open void. It rotates independently of the face.
  const prism = f(1.94, 0, 15.7 + 1.2 * sin(t * 1.74) + charge * 1.8);
  const stone = facing(prism, yaw + 0.62 * sin(t * 1.3), 0.17);
  keel(m, stone(0, 0, -2.79), stone(0, 0, 5.69), 2.44, 2.2, brass, gilt, X);
  keel(m, stone(0, 0, -1.95), stone(0, 0, -5.5), 2.1, 2.13, plate, brass, X);
  jewel(m, stone, 2.09, 0, -0.34, 1.15, glow);

  for (let i = 0; i < 3; i++) {
    const x = 6.43 - 0.56 * i,
      h = -7.31 - i * 1.12,
      w = 2.34 - i * 0.43;
    tablet(
      m,
      [f(x, -w, h), f(x, w, h), f(x - 0.42, w * 0.74, h - 0.86), f(x - 0.42, -w * 0.74, h - 0.86)],
      [-0.58, 0, 0],
      i === 0 ? brass : patina,
      bronze,
      brass,
      0.19,
    );
  }
  jewel(m, f, 7.86, 0, 5.44, 2.11, brass);
  jewel(m, f, 8.84, 0, 5.56, 1.14, glow);
}
// Palm-local X is the inward curl, Y crosses the knuckles, Z points to the fingertips.
function hand(m, q, s, o) {
  const { t, grasp, close, hole, charge, pulse, hit, glow, down } = q;
  const bend = sat(grasp * 0.91 + close * 0.95 + hit * 0.19 + 0.66 * down);
  const wave = sin(t * 1.94 + s);
  const aim = 0.19 + 0.91 * grasp - 0.56 * hole + 0.49 * charge - 0.27 * pulse - 0.94 * down + 0.16 * wave;
  const zAxis = norm([0.04 + 0.31 * hole + 0.14 * s, s * cos(aim), sin(aim)]);
  const xAxis = norm(cross(cross(zAxis, [0.78, -s * 0.17, 0.64 - 0.4 * grasp + 0.2 * pulse]), zAxis));
  const yAxis = norm(cross(xAxis, zAxis)).map((v) => v * s);
  const f = frame(o, xAxis, yAxis, zAxis);
  const shellPalette = [brass, plate, verdigris, steel, plate];
  shell(
    m,
    f,
    [
      [0, 0, -8.1, 3.21, 3.55],
      [-0.3, 0, -5.9, 3.83, 5.03],
      [-0.32, 0.74, -1.6, 4.14, 7.32],
      [-0.5, 0.38, 1.86, 3.44, 8.52],
      [-0.4, 0.23, 5.84, 2.7, 7.25],
      [0, 0.1, 6.7, 2.02, 5.88],
    ],
    m.fine ? 16 : 10,
    (i) => shellPalette[i],
  );
  for (let j = 0; j < 4; j++) {
    const da = j - 1.5;
    const y = da * 3.87;
    const root = f(0, y, 5.51 - 0.52 * abs(da));
    const base = f(2.09, 0.33 * y, -4.16);
    const height = 4.63 + (j === 2 ? 0.93 : j === 1 ? 0.69 : 0);
    const spread = da * (0.23 + 0.125 * hole + 0.14 * pulse - 0.16 * bend) + 0.049 * sin(t * 2.57 + j);
    const flex = 0.13 + 0.119 * sin(t * 2.21 + j * 1.41 + s) + 0.071 * da + 0.11 * charge - 0.31 * hole - 0.16 * pulse;
    // A little finger bends before the index. Proximal, middle and distal angles accumulate.
    const curl = sat(bend * (1 + 0.074 * (2 - j)));
    const a1 = flex + 1.01 * curl,
      a2 = a1 + 0.35 + 1.09 * curl,
      a3 = a2 + 0.49 + 0.96 * curl;
    const advance = (u, d, a, lateral) => combine(u, delta(f(d * sin(a), d * lateral, d * cos(a)), o));
    const meet = advance(root, height, a1, spread);
    const end = advance(meet, height * 0.81, a2, spread - 0.18 * da * curl);
    const tip = advance(end, 4.86, a3, spread - 0.34 * da * curl);
    band(m, base, root, 1.35, 1.51, steel, 6);
    band(m, f(2.53, 0.71 * y, -1.35), f(1.75, y, 5.34), 0.76, 0.58, brass, 5);
    m.ball(root, 1.98, bronze, 6, 4);
    keel(m, f(2.62, y * 0.52, -2.69), f(2.54, y, 5.81), 0.94, 0.75, steel, patina, xAxis);
    keel(m, f(-3.87, y * 0.39, -4.44), f(-2.24, y, 5.71), 1.68, 1.29, brass, verdigris, xAxis);
    m.ball(meet, 1.69, bronze, 6, 4);
    m.ball(end, 1.28, brass, 6, 4);
    band(m, root, meet, 1.93, 1.43, tooth, 7);
    band(m, mix(root, meet, 0.18), mix(root, meet, 0.35), 2.06, 2.0, j === 2 ? gilt : brass, 7);
    band(m, meet, end, 1.59, 1.19, tooth, 7);
    keel(m, combine(end, xAxis, -1.15), tip, 0.79, 0.83, brass, bronze, xAxis);
    band(m, mix(meet, end, 0.22), mix(meet, end, 0.33), 1.71, 1.61, bronze, 6);
    const hook = combine(mix(end, tip, 0.64), zAxis, 0.66);
    band(m, end, hook, 1.29, 0.72, tooth, 6);
    band(m, hook, tip, 0.78, 0.05, ivory, 6);
    if (m.fine) {
      band(m, combine(meet, xAxis, 1.43), combine(mix(meet, end, 0.82), xAxis, 1.21), 0.29, 0.07, brass, 4);
      jewel(m, f, 2.1, y, 4.5, 0.74, gilt);
    }
  }
  // Opposing thumb slides across the palm instead of bending with the other four.
  const thumb = [
    f(0.23, 5.24, -3.91),
    f(1.46 + bend, 9.24 - 2 * bend, -3.19),
    f(4.36 + 3 * bend, 12.37 - 6.49 * bend, -2.51),
    f(7.24 + 2.13 * bend, 12.94 - 9.14 * bend, -0.8),
    f(9.74 + 1.77 * bend, 11.87 - 12.06 * bend, 2.24),
  ];
  for (let j = 0; j < 4; j++) {
    m.ball(thumb[j], 2.41 - 0.35 * j, brass, 6, 4);
    band(m, thumb[j], thumb[j + 1], 2.61 - j * 0.36, j === 3 ? 0.08 : 2.07 - j * 0.39, j === 0 ? patina : ivory, 7);
  }
  // Socket for a well. Leave the centre open for the particle effect.
  const seat = (x, y, z) => f(x + 3.79, y, z - 0.39);
  band(m, seat(-0.85, 0, 0), seat(0.09, 0, 0), 4.2, 3.51, night, 10);
  for (let k = 0; k < 10; k++) {
    const u = (k * tau) / 10;
    keel(
      m,
      seat(0.52, 3.72 * cos(u), 3.72 * sin(u)),
      seat(-1.2, 6.31 * cos(u), 6.31 * sin(u)),
      0.68,
      0.43,
      k % 2 ? patina : gilt,
      bronze,
      xAxis,
    );
  }
  arc(m, seat, 3.58, 0.57, 0.39, 0, tau, brass, gilt, m.fine ? 19 : 10);
  for (let j = 0; j < 3; j++) {
    const a = (j * tau) / 3 + 1.42 * t * s;
    arc(m, seat, 2.43, 0.18, 0.28, a, a + 1.2, glow, brass, 5);
  }
  return { wrist: f(0, 0, -6.7), pit: f(4.94, 0, -0.39) };
}
// The lengths of the elbow and wrist plates come from the moving sockets. Their
// retaining rings stay perpendicular to the bone even through the gravity slam.
function brace(m, a, b, width, lower, s) {
  const l = hypot(...delta(b, a));
  const guide = along(a, b);
  const f = (x, y, z) => guide(z, x, y);
  const rows = [
    [0, 0, 0.4, width * 0.67, width * 0.64],
    [0, 0, l * 0.2, width, width * 0.92],
    [0, 0, l * 0.44, width * 0.93, width * 0.88],
    [0, 0, l * 0.79, width * 0.71, width * 0.68],
    [0, 0, l * 0.94, width * 0.67, width * 0.65],
  ];
  shell(m, f, rows, m.fine ? 12 : 8, (i) => (i === 0 ? bronze : i === 2 ? plate : cobalt));
  for (let j = 0; j < 7; j++) {
    const u = (j * tau) / 7 + 0.22 * s;
    const n = norm(delta(f(cos(u), sin(u), 0), a));
    const root = f(width * 0.82 * cos(u), width * 0.82 * sin(u), 0.2 * l);
    const tip = f(width * 0.7 * cos(u + 0.17 * s), width * 0.7 * sin(u + 0.17 * s), 0.84 * l);
    keel(m, root, tip, 2.04, 1.27, j % 2 ? patina : steel, j % 2 ? verdigris : plate, n);
  }
  for (const v of [0.19, 0.71]) {
    const r = width * (v > 0.5 ? 0.87 : 1.12);
    band(m, mix(a, b, v), mix(a, b, v + 0.093), r, r * 0.95, brass, 9);
    band(m, mix(a, b, v + 0.087), mix(a, b, v + 0.112), r, r * 0.984, gilt, 9);
  }
  if (lower) {
    const ridge = f(0, width * 0.94, 0.22 * l);
    keel(m, ridge, f(0.6 * width, 1.68 * width, -0.41 * l), 2.54, 1.95, brass, bronze, X);
    keel(m, f(0.76 * width, 0.73 * width, 0.21 * l), f(1.26 * width, 1.15 * width, -0.27 * l), 1.62, 1.43, steel, plate, X);
  }
}
function arm(m, q, s) {
  const { t, z, grasp, charge, hole, pulse, close, hit, down } = q;
  const wave = sin(1.53 * t + s);
  const shoulder = [-1, 21 * s, z + 8.2 + 0.67 * wave + 2 * grasp];
  const elbow = [
    -3 + 3.5 * hole - 3.5 * grasp,
    s * (33.44 + wave - 1.42 * grasp + 2.58 * pulse),
    z - 8.21 + 1.9 * wave + 14 * grasp + 5 * charge + 3.74 * pulse - 4.2 * hole - 2.13 * hit - 5 * down,
  ];
  const palm = [
    12.5 + 3.1 * wave + 8.4 * hole + 1.5 * grasp + 2 * charge,
    s * (42.22 + 2.6 * wave - 5.8 * grasp + 4.12 * charge + 5.11 * pulse + 3.4 * hole - 2.41 * close - 2.61 * down),
    z - 10.17 + 2.57 * wave + 25.8 * grasp + 10.01 * charge + 5.21 * pulse - 8.14 * hole + 4 * close - 4.2 * hit - 12 * down,
  ];
  const { wrist, pit } = hand(m, q, s, palm);
  brace(m, shoulder, elbow, 5.25, false, s);
  brace(m, elbow, wrist, 6.41, true, s);
  m.ball(wrist, 4.11, plate, 8, 5);
  m.ball(elbow, 5.62, basalt, 8, 5);
  const lug = at(elbow, 1.74, s * 4.36, 0);
  band(m, elbow, lug, 4.9, 4.1, brass, 9);
  band(m, lug, at(lug, 0.42, s * 1.11, 0), 3.31, 2.61, patina, 9);
  m.ball(at(lug, 0.51, s * 1.24, 0), 1.64, gilt, 6, 4);
  return pit;
}
// Each raised shoulder carries a folded transept. The inner lancets lift in
// phase two. During the final fracture the outer lancets open into a fan.
function transept(m, q, s) {
  const { z, t, phase, grasp, pulse, charge, fracture, hole } = q;
  const breathe = 0.73 * sin(t * 1.57 + s),
    pitch = charge * 0.09 - grasp * 0.13;
  const f = facing([-0.9, 19.2 * s, z + 10.75 + breathe + 1.91 * grasp], 0.25 * s, pitch);
  const p = (x, y, h) => f(x, y * s, h);
  const back = delta(p(-1.9, 0, 0), p(0, 0, 0));
  m.ball(p(0, 0, -0.9), [10.5, 10, 8.63], basalt, 10, 7);
  const point = p(4.1, 14.52, 8.67 + 1.74 * pulse);
  const scales = [
    [p(7, -7, 3), p(5, -1, 10), p(1, 9, 12), point, p(8.5, 4, 2), p(7.4, -1, -3.98)],
    [p(8.7, -3, 3.5), point, p(6.31, 11, -1.62), p(10, 3, -6.4), p(10, -1, -4.2)],
    [p(9.1, 0, -4.78), p(6.95, 10.6, 0.75), p(6.3, 12.01, -5.35), p(7.21, 5.37, -10.9)],
  ];
  for (let i = 0; i < 3; i++) {
    tablet(m, scales[i], back, i === 1 ? plate : i === 0 ? patina : cobalt, basalt, i === 1 ? gilt : brass, 0.146);
    const a = p(9.04, 1.4, -3.77 * i + 1.97),
      b = p(7.28, 10.8, 7.92 - i * 5.04);
    keel(m, a, b, 1.36, 0.76, i % 2 ? steel : brass, verdigris, X);
  }
  band(m, p(7, 0, -0.21), p(11.02, 0, -0.21), 5.23, 4.13, bronze, 10);
  band(m, p(11, 0, -0.21), p(11.54, 0, -0.21), 3.97, 3.27, gilt, 10);
  band(m, p(11.52, 0, -0.21), p(11.87, 0, -0.21), 2.97, 2.66, plate, 10);
  jewel(m, p, 12.08, 0, 0, 1.64, tooth);
  const chains = phase === 1 ? 2 : phase === 2 ? 4 : 5;
  let last = null;
  for (let i = 0; i < chains; i++) {
    const a = p(-2.74 - i * 0.4, 1 + 1.3 * i, 4.8 - i * 0.92);
    const extension = (phase - 1) * 3.34 + charge * 1.81 + pulse * 3.51 + fracture * 1.2;
    const b = p(
      -6 - i * 0.83,
      7.11 + i * 4.68 + extension * (0.17 + i * 0.27),
      23.16 - i * 3.67 + extension + 0.77 * sin(t * 1.72 + i + s),
    );
    const dir = norm(delta(b, a)),
      side = norm(cross(X, dir)).map((v) => v * -s);
    const w = 3.74 - 0.32 * i;
    const local = (len, width, face = 0) => at(combine(mix(a, b, len), side, width * w), face, 0, 0);
    // The feathers are flying buttresses. Hollow lancets let the halo and sky
    // through, while the inner ridges pick up the light along the outer contour.
    const tip = local(1.05, 0.34);
    const slab = [
      local(0.05, -0.97),
      local(0.43, -1.18),
      local(0.78, -0.55),
      tip,
      local(0.67, 0.95),
      local(0.3, 1.18),
      local(0.02, 0.96),
    ];
    const backing = [-1.7, 0, 0];
    tablet(m, slab, backing, i % 2 ? plate : basalt, cobalt, brass, 0.08);
    const ridge = local(0.62, -0.07, 1.65);
    for (const sign of pair) {
      const strip = [
        local(0.12, sign * 0.74, 0.08),
        local(0.49, sign * 0.99, 0.41),
        local(0.69, sign * 0.65, 0.26),
        local(0.93, 0.22, 0.05),
        local(0.66, sign * 0.37, 0.36),
        local(0.54, sign * 0.51, 0.64),
      ];
      tablet(m, strip, [-0.66, 0, 0], sign * s === 1 ? patina : brass, burned, sign === 1 ? edge : steel, 0.12);
      keel(m, local(0.34, sign * 0.53, 0.17), local(0.87, 0.13, 0.19), 0.68, 0.53, steel, brass, X);
    }
    keel(m, local(0.19, -0.02, 0.41), local(1.14, 0.52, 0.03), 1.36, 0.8, i % 2 ? tooth : patina, bronze, X);
    band(m, local(0.39, 0.06, 1.04), ridge, 0.65, 0.19, brass, 5);
    m.ball(ridge, 0.71, gilt, 6, 4);
    if (last) {
      const meeting = local(0.31, -0.69);
      band(m, last, meeting, 0.32, 0.42, brass, 5);
      const bead = mix(last, meeting, 0.41);
      keel(m, bead, at(bead, 0.4, 0.54 * s, -3.1), 0.83, 0.48, bronze, gilt, X);
    }
    last = local(0.572, 0.83);
  }
  for (let i = 0; i < 2; i++) {
    const pin = p(6, 9 + i * 2.21, -3.31);
    const drop = p(6.64 + wavelet(t, s, i), 10.31 + i * 2.21, -12.1 - i * 3.62 + hole * 1.35);
    band(m, pin, drop, 0.12, 0.12, brass, 4);
    keel(m, drop, at(drop, 0.25, s * 0.4, -3.7), 0.84, 0.67, gilt, bronze, X);
  }
}
function wavelet(t, s, i) {
  return 1.48 * sin(1.74 * t + i + s);
}
export function nullSovereign(
  m,
  { time = 0, phase = 1, grasp = 0, charge = 0, hole = 0, pulse = 0, close = 0, fracture = 0, hit = 0, down = 0 } = {},
) {
  const z = max(
    43.55,
    min(
      53.4,
      48 + 1.84 * sin(time * 1.87) + 2.8 * grasp - 2.52 * hole - 0.88 * charge + 1.94 * pulse + 1.32 * hit - 6.41 * down,
    ),
  );
  const open = 1 - 0.2 * charge + 0.14 * pulse + 0.12 * fracture + 0.04 * (phase - 1);
  const core = [13 + 0.7 * sin(time * 1.2) + 1.27 * pulse - 0.86 * hit, 0, z];
  const glow = phase === 1 ? '!9bc5b8' : phase === 2 ? '!d9ae89' : '!ee7145';
  const q = { t: time, z, phase, grasp, charge, hole, pulse, close, fracture, hit, down, open, core, glow };
  astrolabe(m, q);
  vestments(m, q);
  for (const s of pair) transept(m, q, s);
  aperture(m, q);
  visage(m, q);
  const left = arm(m, q, 1),
    right = arm(m, q, -1);
  return { core, left, right };
}
