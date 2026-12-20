// Timber wolf. The saddle, pale bib, ear tips and black-tipped brush follow a single quadruped rig.
const ink = '#1d1823',
  nose = '#39323a',
  guard = '#423b41',
  saddle = '#60585a',
  smoke = '#827673',
  coat = '#ac8e75',
  tan = '#d6ac7e',
  oat = '#ebce9e',
  milk = '#fff1d4',
  umber = '#57423c',
  pawFur = '#775b4a',
  umbra = '#af8563';
const { sin, cos, PI } = Math;
const offset = ([x, y, z], dx, dy, dz) => [x + dx, y + dy, z + dz];
const mix = (a, b, k) => a + (b - a) * k;
const sides = [-1, 1];
function ring(n) {
  return Array.from({ length: n }, (_, i) => [cos((i * 2 * PI) / n), sin((i * 2 * PI) / n)]);
}
const coatRing = ring(10),
  portraitRing = ring(20),
  lockRing = ring(6),
  silkRing = ring(10);

// Interpolate the breadth and depth as well as the centre of each cross section. The key
// rings still pass through the joints, even as the shoulder and hip travel out of phase.
function curve(rows, steps) {
  if (steps === 1) return rows;
  const out = [];
  for (let i = 0; i < rows.length - 1; i++) {
    const b = rows[i],
      a = rows[i - 1] || b,
      c = rows[i + 1],
      d = rows[i + 2] || c;
    out.push(b);
    for (let j = 1; j < steps; j++) {
      const t = j / steps,
        u = 1 - t,
        blend = t * t * (3 - 2 * t);
      out.push(b.map((v, k) => mix(v, c[k], blend) + 0.5 * t * u * (u * (c[k] - a[k]) - t * (d[k] - v))));
    }
  }
  out.push(rows[rows.length - 1]);
  return out;
}

function loft(m, rows, colors, transform) {
  const ring = m.fine ? portraitRing : coatRing,
    steps = m.fine ? 3 : 1;
  const mesh = curve(rows, steps).map(([x, y, z, w, h]) => ring.map(([up, side]) => transform(x, y + w * side, z + h * up)));
  m.surface(mesh, (i, j) => {
    const col = Math.min(j, ring.length - 1 - j);
    return colors[Math.floor(((col + 0.5) * 10) / ring.length)];
  });
  m.face(mesh[0], colors[1]);
  m.face(mesh[mesh.length - 1], colors[1]);
}

// The wide roots curve into the narrow tips. A slight hook gives each lock a swept
// profile, while a second band of colour keeps the mane readable from a distance.
const strand = [
  [0, 0.89, 0],
  [0.32, 0.78, 0.21],
  [0.61, 0.46, 0.24],
  [0.84, 0.185, 0.13],
  [1, 0.012, 0],
];
const shortStrand = [strand[0], strand[2], strand[4]];
function tuft(m, a, b, width, depth, top, base) {
  const x = b[0] - a[0],
    y = b[1] - a[1],
    z = b[2] - a[2];
  const horizontal = Math.hypot(x, y),
    len = Math.hypot(horizontal, z) || 1;
  // The central throat lock points vertically down. Give it a stable horizontal frame.
  const dx = horizontal ? x / horizontal : 1,
    dy = horizontal ? y / horizontal : 0;
  const ux = -dy * width,
    uy = dx * width,
    vx = (-dx * depth * z) / len,
    vy = (-dy * depth * z) / len,
    vz = (depth * horizontal) / len;
  const ring = m.fine ? silkRing : lockRing;
  const arc = m.fine ? strand : shortStrand;
  const mesh = arc.map(([t, w, fold]) => {
    const px = a[0] + t * x,
      py = a[1] + t * y,
      pz = a[2] + t * z;
    return ring.map(([side, up]) => {
      const f = w * side,
        h = w * up + fold;
      return [px + ux * f + vx * h, py + uy * f + vy * h, pz + vz * h];
    });
  });
  m.surface(mesh, (_, j) => (j < ring.length / 2 ? top : base));
  m.face(mesh[0], base);
}

// The brush trails low at rest. On the run each joint inherits the hip motion
// a fraction later than the previous joint; the black tip catches up last.
function brush(m, root, time, run, phase, wind, snap, hit, down) {
  const rows = [],
    ring = m.fine ? coatRing : lockRing;
  for (let i = 0; i <= 8; i++) {
    const t = i / 8,
      sway = (1 - down) * sin(time * 2.26 - 2.6 * t),
      curl = t * t * (2.1 - 1.1 * t),
      x = root[0] - t * (30 + 5 * run + 2.5 * snap) - 2 * sin(PI * t),
      y = root[1] + t * (6 * sway + 2.7 * run * sin(phase - 2 * t) + down * 12),
      z = mix(
        root[2] -
          21 * curl +
          4.3 * t ** 5 +
          t * (2.1 * sway + run * (14 + 3 * sin(phase * 2 - 3 * t)) + 12 * wind + 6 * snap - 3 * hit),
        root[2] * (1 - t) + t * 4.6,
        down,
      );
    const r = [3.9, 4.3, 5.3, 6.2, 6.7, 6.0, 4.4, 2.8, 0.08][i];
    rows.push([x, y, z, r]);
  }
  const mesh = curve(rows, m.fine ? 2 : 1).map(([x, y, z, r]) => ring.map(([u, v]) => [x, y + v * r, z + r * u * 1.16]));
  m.surface(mesh, (i, j) => {
    const t = (i + 0.5) / (mesh.length - 1),
      top = cos(((j + 0.5) * PI * 2) / ring.length);
    return t > 0.77 - 0.08 * top ? guard : top > 0.42 ? saddle : top > -0.24 ? smoke : top > -0.7 ? tan : oat;
  });
  for (const side of sides) {
    tuft(m, offset(rows[3], 0, side * 3.8, 0), offset(rows[6], 1, side * 7, 2.4), 2.8, 3.9, smoke, coat);
    tuft(m, offset(rows[2], 1, side * 2, -1), offset(rows[5], 1.2, side * 4, -8.3 + down), 2.8, 4.0, coat, oat);
  }
}
// One sleeve follows the moving shoulder or haunch all the way to the paw. Rotate
// sections to meet the shin so the profile stays broad on a bent rear hock.
function limb(m, hip, knee, ankle, paw, r, thigh) {
  const blend = (a, b, t, w, h) => [mix(a[0], b[0], t), mix(a[1], b[1], t), mix(a[2], b[2], t), w, h];
  const rows = [
    [...offset(hip, 0, 0, r + 0.5), 1.9, 1.8],
    [...offset(hip, 0, 0, r * 0.6), r + 0.1, r - 0.68],
    [...hip, r + 1.7, r + 0.16],
    blend(hip, knee, 0.55, r + 0.69, r - 0.65),
    [...knee, 3.85, 3.66],
    blend(knee, ankle, 0.44, 3.15, 2.84),
    [...ankle, 2.43, 2.21],
    blend(ankle, paw, 0.57, 2.55, 2.61),
    [...paw, 3.01, 3.2],
  ];
  const steps = m.fine ? 2 : 1;
  const path = curve(rows, steps),
    ring = m.fine ? coatRing : lockRing;
  const mesh = path.map(([x, y, z, w, h], i) => {
    const a = path[Math.max(i - steps, 0)],
      b = path[Math.min(i + steps, path.length - 1)];
    const dx = b[0] - a[0],
      dz = a[2] - b[2];
    const theta = Math.atan2(dx, Math.max(2.6, dz)) * 0.91;
    const c = cos(theta),
      s = sin(theta);
    return ring.map(([u, v]) => [x + w * c * u, y + h * v, z + w * s * u]);
  });
  m.surface(mesh, (i) => (i < 3.72 * steps ? thigh : pawFur));
  m.face(mesh[0], thigh);
}

// The ankle leads on the backswing. The other two bones bend at an elbow or a forward-facing stifle.
function leg(m, root, s, front, phase, run, wind, snap, down) {
  const side = front ? 1 : -1,
    phi = phase + (s === side ? 0 : PI) + (front ? 0 : 0.22);
  const f = sin(phi) * run,
    lift = Math.max(0, cos(phi)) * run;
  const advance = mix(
    (front ? 13 : -19) + side * s * 2.1 + 11.3 * f + side * (3.5 * wind + (front ? 17 : 9) * snap),
    (front ? 28 : -9) + s * 2,
    down,
  );
  const y = s * ((front ? 8.6 : 7.1) + 2.75 * wind + 1.4 * snap + down * 4.5);
  const ground = (8.2 * lift + (front ? 7.8 : 3.8) * snap) * (1 - down);
  const paw = [advance, y, ground + 2.55];
  const r = front ? 4.35 : 5,
    thigh = front ? tan : coat;
  const ankle = [
    advance - (front ? 1.6 + 3.5 * lift : 5.5 + 2.4 * lift + run) - down * 3,
    y,
    ground + mix(front ? 6.8 + 2 * lift : 11.7 + lift, 3.5, down),
  ];
  const knee = [
    mix((root[0] + ankle[0]) * 0.5 - side * ((front ? 1.7 : 5.1) + 3 * wind + 2 * lift + 1.85 * run), front ? 10 : -13, down),
    (root[1] + y) * 0.5 + s * (0.7 + wind + down * 4 + 1.1 * snap),
    mix((root[2] + ankle[2]) * 0.5, 4.3, down),
  ];
  const hip = offset(root, 4.2 * f, 0, 0);
  limb(m, hip, knee, ankle, paw, r, thigh);
  tuft(m, offset(knee, 0, 0, 2), offset(knee, -7.8, s * 1.9, -2.35), 2.4, 2.9, oat, tan);

  // A common paw pad at field scale, with articulated toes visible in close-up.
  m.ball(offset(paw, 1.05, 0, 0), [4.95, 3.6, 2.52], umber, 6, 4);
  if (m.fine)
    for (let i = -1; i <= 1; i++) {
      const toe = offset(paw, 3.57 - 0.72 * Math.abs(i) + snap * 0.33, i * 2.15, -0.78);
      m.ball(toe, [2.72, 1.6, 1.73], pawFur, 5, 3);
      m.rod(offset(toe, 1.92, 0, -0.29), offset(toe, 3.6, 0.23 * i, -1.3), 0.65, 0.05, ink, 4);
    }
}
function head(m, center, yaw, pitch, roll, t, run, wind, snap, hit, down) {
  const cy = cos(yaw),
    sy = sin(yaw),
    cp = cos(pitch),
    sp = sin(pitch),
    cr = cos(roll),
    sr = sin(roll);
  function h(x, y, z) {
    const yy = y * cr - z * sr,
      zz = z * cr + y * sr,
      xx = x * cp - zz * sp;
    return offset(center, xx * cy - yy * sy, yy * cy + xx * sy, x * sp + zz * cp);
  }
  // Teeth meet at maximum reach, then the mouth reopens as he springs back.
  const open =
    Math.min(0.87, 0.056 + 0.042 * sin(t * 5) + 0.11 * run + 0.53 * wind + 0.63 * sin(snap * PI * 0.86) + 0.27 * hit) *
    (1 - down);
  const cj = cos(open),
    sj = sin(open);
  const jaw = (x, y, z) => h(x * cj + z * sj, y, -3.8 + z * cj - x * sj);
  loft(
    m,
    [
      [-10, 0, 0.8, 5, 6],
      [-4, 0, 0.5, 9.7, 10],
      [2.4, 0, 0.25, 9.6, 9.4],
      [7.4, 0, 0.5, 7.6, 7.8],
      [10, 0, 0, 5.1, 4.3],
    ],
    [guard, saddle, smoke, oat, milk],
    h,
  );
  loft(
    m,
    [
      [5.3, 0, 0.4, 6.12, 5.3],
      [10.6, 0, -1.1, 5.14, 3.26],
      [17, 0, -1.1, 3.92, 2.72],
    ],
    [coat, tan, oat, milk, ink],
    h,
  );
  loft(
    m,
    [
      [0, 0, -0.9, 5.35, 2.26],
      [8.7, 0, -1.35, 5, 2],
      [14.7, 0, -0.55, 3.65, 1.9],
      [16.2, 0, -0.99, 2.74, 1.14],
      [16.8, 0, -1.1, 1.2, 0.65],
    ],
    ['#611e24', milk, milk, oat, tan],
    jaw,
  );
  m.rod(jaw(5, 0, 0.61), jaw(13.5, 0, 0.65), 1.65, 1.19, '#ff6b78', 6);
  // The muzzle turns independently of the jaw.
  loft(
    m,
    [
      [15.4, 0, 0.1, 3.85, 2.26],
      [17.5, 0, 0.1, 4.16, 2.11],
      [19.2, 0, 0.1, 3.4, 1.52],
      [19.6, 0, 0.13, 1.8, 0.87],
    ],
    [nose, ink, ink, ink, ink],
    h,
  );
  const blink = down > 0.48 || (wind + snap < 0.1 && sin(t * 1.44) > 0.996);

  for (const s of sides) {
    const p = (x, y, z) => h(x, s * y, z);
    const flick = (0.45 * sin(t * 2.66 + s) + 2.1 * Math.max(0, sin(t * 3.14 + s)) ** 10) * (1 - down);
    // A folded ear shell with a recessed concha and a pale rim. The ear is
    // swept back with the same attack blend as its tip and inner lining.
    const press = 0.64 * wind + 0.51 * snap + 0.31 * hit + down;
    const ear = (t, u, v) => {
      const width = (1 - t) * (1 + 0.43 * t) + 0.008;
      return p(
        -2.3 - 4.45 * t - 10 * press * t + width * (v * 4.3 - u * 1.42),
        7.7 + t * (4.7 + 4 * press + flick) + width * 4.55 * u,
        5.6 + t * (13.1 - 10 * press + 0.38 * flick - 0.7 * run) - u * 1.92 * width,
      );
    };
    const fold = m.fine ? [0, 0.14, 0.26, 0.43, 0.6, 0.78, 0.9, 1] : [0, 0.3, 0.65, 1];
    const earSection = [
      [-1, 0],
      [-0.86, 0.67],
      [-0.67, 0.83],
      [-0.27, 0.49],
      [0.25, 0.46],
      [0.7, 0.82],
      [0.91, 0.5],
      [1, 0],
      [0.71, -0.66],
      [0, -1],
      [-0.71, -0.66],
    ];
    const shell = fold.map((t) => earSection.map(([u, v]) => ear(t, u, v)));
    m.surface(shell, (i, j) =>
      i >= fold.length - 2 ? ink : j >= 2 && j <= 4 ? (i > 1 ? '#ac665b' : umber) : j < 2 || j > 8 ? smoke : guard,
    );
    m.face(shell[0], smoke);
    tuft(m, p(0, 7.6, 5.3), p(-0.3 - 3 * press, 8.85, 10.7 - 4 * press), 1.4, 1.5, oat, coat);

    // Dark brow over the eye, broad cheek ruff beneath it.
    tuft(m, p(0, 7.35, 2), p(-10.1, 13.4, 5.7 + hit), 4.2, 4.8, smoke, coat);
    tuft(m, p(2, 7.33, -1.4), p(-9.1, 14.5, -3.8 + hit), 4.5, 4.57, oat, tan);
    tuft(m, p(2.2, 6, -3.5), p(-5.5, 10.4, -9.9 + 3.55 * down), 3.4, 3.7, milk, oat);
    tuft(m, p(1.34, 8.63, 5.3), p(10.51, 5.65, 2.13), 2.6, 1.83, tan, umber);
    const a = p(1.16, 12.03, 4.65),
      b = p(7.78, 11.3, 4.53),
      d = p(12.56, 4.9, 0.15),
      f = p(8.45, 10.11, -1.35);
    m.tri(a, b, d, ink);
    m.tri(a, d, f, ink);
    if (!blink) {
      const out = p(3.05, 12.23, 3.6),
        upper = p(7.84, 11.38, 3.68),
        toe = p(12.16, 5.6, 0.23),
        under = p(8.25, 10.45, -0.54);
      m.tri(out, upper, toe, '#ffce54');
      m.tri(out, toe, under, '#dd892e');
      m.tri(p(6.25, 12.02, 3.24), p(8.36, 10.95, 0.09), p(10.68, 8.92, 1.86), milk);
      m.tri(p(7.39, 12.04, 3.19), p(8.22, 11.05, 0.27), p(8.49, 11.51, 2.74), ink);
    } else m.rod(p(3, 11.74, 2.67), p(10.5, 6.2, 0.5), 0.43, 0.11, ink, 4);
    m.rod(p(18.95, 2.6, 0.46), p(19.45, 2.64, 0.41), 0.79, 0.72, ink, 6);
    // The upper canines stay fixed as the lower jaw swings down.
    for (const [x, y, len] of [
      [14, 3.56, 4.72],
      [9.5, 4.76, 3.4],
    ])
      m.rod(p(x, y, -2.26), p(x - 0.8, y + 0.3, -2.26 - len), 1.26, 0.07, milk, 6);
    m.rod(jaw(12, 4.1 * s, -0.2), jaw(12.8, 4.2 * s, 2.77), 0.84, 0.05, milk, 5);
  }
}

// The neck ruff flattens on each stride and rises along the withers as the animal snarls.
function ruff(m, shoulder, skull, time, run, phase, wind, down) {
  const neck = shoulder.map((x, i) => mix(x, skull[i], 0.42));
  m.rod(shoulder, skull, 10.8, 8.3, coat, 9);
  tuft(m, offset(neck, 4, 0, -2), offset(neck, 6, 0, -17 + 7 * down), 8.8, 7.85, oat, milk);
  for (const s of sides) {
    const h = (x, y, z) => offset(neck, x, s * y, z);
    const f = run * sin(phase * 2 - s * 0.4) + 0.45 * (1 - down) * sin(3 * time + s);
    tuft(m, h(4, 6, -2), h(-1, 11, -14 + f + down * 7), 5.7, 5.94, milk, oat);
    tuft(m, h(2, 7, 0.2), h(-11, 13.6, -6 + f + down * 2), 5.7, 5.55, tan, coat);
    tuft(m, h(-3, 8, 3.4), h(-15.5, 12.5, -1 + f), 5.3, 5.93, coat, umbra);
    tuft(m, h(-2, 5.6, 6.1), h(-19.7, 10.9, 5.3 + f + 3.1 * wind), 5.45, 5.4, smoke, saddle);
    tuft(m, h(1, 3, 8.8), h(-13.7, 8.9, 11.4 + f + 4.6 * wind), 5.5, 5.1, saddle, smoke);
  }
  for (let i = 0; i < 3; i++) {
    const f = run * sin(phase * 2 - 0.58 * i) + 0.33 * (1 - down) * sin(3 * time - 0.55 * i);
    const a = offset(neck, 1.8 - 5.2 * i, 0, 7.6 - i);
    tuft(m, a, offset(a, -13.75, f, 7.1 - 3.3 * i + f + 4.4 * wind), 5.83 - 0.42 * i, 5.97 - 0.61 * i, guard, saddle);
  }
}
export function woodWolf(m, { time = 0, run = 0, phase = 0, wind = 0, snap = 0, hit = 0, down = 0 } = {}) {
  // Paw contact occupies half the stride. The shoulder dips under load a little before the hip.
  const alive = 1 - down;
  // A hit can interrupt a leap. Fade the conflicting poses before combining their joint angles.
  hit *= alive;
  snap *= alive * (1 - 0.74 * hit);
  wind *= alive * (1 - snap) * (1 - 0.83 * hit);
  run *= alive * (1 - 0.79 * wind) * (1 - 0.66 * snap);
  const breath = sin(time * 2.95) * alive;
  const idle = (1 - run) * (1 - wind) * (1 - snap) * (1 - hit) * alive;
  const sag = 1.31 * run * cos(phase * 2);
  const surge = 7 * snap - 5.1 * wind - 4.3 * hit + 0.72 * run * sin(phase * 2);
  const hips = [
    -15 + surge * 0.52,
    run * sin(phase - 0.2) * 0.97,
    mix(28.6 + 0.44 * breath + 3.8 * snap - 3.6 * wind - 0.8 * hit + 1.1 * run * cos(phase * 2 - 0.68), 9.1, down),
  ];
  const shoulder = [
    12 + surge,
    -1.14 * run * sin(phase + 0.27),
    mix(30.3 + 0.86 * breath + 5 * snap - 8.1 * wind - 3.6 * hit + sag, 11.45, down),
  ];
  const skull = offset(
    shoulder,
    13.7 + run + snap * 4 - 2.9 * hit + 1.3 * down,
    1.47 * idle * sin(time * 1.74) + 0.49 * run * sin(phase) + 3 * hit + down * 5.5,
    9.5 + 0.65 * breath - 2.28 * run - 1.7 * wind - 4.3 * snap + 2.5 * hit - 10.1 * down,
  );
  const [x, y, z] = hips,
    [a, b, c] = shoulder;
  brush(m, offset(hips, -6.6, 0, 3.25), time, run, phase, wind, snap, hit, down);
  loft(
    m,
    [
      [x - 10, y, z + 0.5, 3, 3.6],
      [x - 7, y, z + 0.5, 7.1, 7.5],
      [x, y, z, 8.12, 8.64],
      [mix(x, a, 0.36), mix(y, b, 0.36), mix(z, c, 0.36) + 1, 6.5, 7.1],
      [mix(x, a, 0.67), mix(y, b, 0.67), mix(z, c, 0.63), 8.1, 9.5],
      [a, b, c, 10.12, 11.3],
      [a + 6, b, c + 0.3, 10.2, 10.4],
      [a + 10, b, c + 0.6, 6.7, 6.4],
    ],
    [guard, saddle, coat, tan, oat],
    (x, y, z) => [x, y, z],
  );
  for (const s of sides) {
    leg(m, offset(hips, 0, s * 5.06, -0.45), s, false, phase, run, wind, snap, down);
    leg(m, offset(shoulder, 0, s * 7.6, -1.6), s, true, phase, run, wind, snap, down);
    tuft(m, offset(hips, 4.3, s * 6, 4.7), offset(hips, -9.2, s * 9.5, 6.2 + 1.2 * run), 3.68, 3.8, smoke, coat);
    tuft(m, offset(hips, 0.7, s * 7.24, 1.2), offset(hips, -9.3, s * 10, -3.65 + 1.1 * run), 2.85, 2.1, tan, coat);
  }
  ruff(m, shoulder, skull, time, run, phase, wind, down);
  head(
    m,
    skull,
    0.13 * sin(1.74 * time) * idle + 0.05 * run * sin(phase) - 0.14 * hit + 0.26 * down,
    -0.29 + 0.054 * cos(2.95 * time) * alive - 0.075 * run - 0.12 * wind + 0.18 * snap + 0.31 * hit + 0.21 * down,
    0.045 * run * sin(phase) + 0.29 * hit + 0.47 * down,
    time,
    run,
    wind,
    snap,
    hit,
    down,
  );
  return { hips, shoulder, skull };
}
