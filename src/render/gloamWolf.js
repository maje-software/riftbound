// Three-tailed guardian of the ember shrine. Its cords, bell and foxfire follow the animal's gait.
const ink = '#1b1224',
  night = '#322339',
  charcoal = '#4b364c',
  garnet = '#9f1426',
  cord = '#df2025',
  vermilion = '#ff4422';
const smoke = '#bd9fa8',
  ivory = '#fff2dc',
  pearl = '#fffdf8',
  blush = '#e6c9bf',
  gold = '*ffbb35',
  brass = '*bb6017';
const ember = '!ff5911',
  flame = '!ffae19',
  spark = '!fff69a';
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
    const palette = colors;
    const col = Math.min(j, ring.length - 1 - j);
    return palette[Math.floor(((col + 0.5) * 10) / ring.length)];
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

// A swept cross-section along a guide curve. Project the reference axis onto the
// normal plane so the feathery tail does not flatten as it curls vertically.
function sweep(m, rows, dye, axis = 1, detail = false, split = 0, flicker = 0) {
  const guide = curve(rows, m.fine ? (detail ? 3 : 2) : 1);
  const segments = guide.length - 1,
    cut = Math.round(split * segments);
  // Sample the colour seam at the same mean length at both levels of detail.
  const fraction = (i) =>
    !split ? i / segments : i <= cut ? (split * i) / cut : split + ((1 - split) * (i - cut)) / (segments - cut);
  const ring = m.fine ? (detail ? coatRing : lockRing) : lockRing;
  const surface = guide.map(([x, y, z, r], i) => {
    const a = guide[Math.max(i - 1, 0)],
      b = guide[Math.min(i + 1, guide.length - 1)];
    const tx = b[0] - a[0],
      ty = b[1] - a[1],
      tz = b[2] - a[2];
    const d = Math.hypot(tx, ty, tz) || 1;
    let u = axis === 1 ? -tz : axis === 2 ? ty : 0;
    let v = axis === 1 ? 0 : axis === 2 ? -tx : tz;
    let w = axis === 1 ? tx : axis === 2 ? 0 : -ty;
    const l = Math.hypot(u, v, w);
    if (l < 0.0001) {
      u = 0;
      v = axis === 1 ? 0 : 1;
      w = axis === 1 ? 1 : 0;
    } else {
      u /= l;
      v /= l;
      w /= l;
    }
    const h = (v * tz - w * ty) / d,
      j = (w * tx - u * tz) / d,
      k = (u * ty - v * tx) / d;
    return ring.map(([c, s]) => [x + r * (u * c + h * s), y + r * (v * c + j * s), z + r * (w * c + k * s)]);
  });
  // Alternate long and short guard hairs at the seam. The offsets sum to zero
  // around a ring, so flickering never changes the average fire coverage.
  if (split) {
    const teeth = ring.map(
      ([c, s], j) => (j % 2 ? 1 : -1) * (0.109 + 0.028 * c + 0.032 * sin(flicker) * s + 0.016 * cos(flicker + c * PI)),
    );
    const mean = teeth.reduce((a, b) => a + b, 0) / teeth.length;
    const source = surface.slice();
    for (let i = 1; i < segments; i++) {
      const t = fraction(i),
        taper = Math.max(0, 1 - Math.abs(t - split) / 0.29);
      surface[i] = source[i].map((_, j) => {
        const at = (t + (teeth[j] - mean) * taper) * segments;
        const k = Math.floor(at),
          a = source[k][j],
          b = source[k + 1][j];
        return [mix(a[0], b[0], at - k), mix(a[1], b[1], at - k), mix(a[2], b[2], at - k)];
      });
    }
  }
  m.surface(
    surface,
    typeof dye === 'string' ? dye : (i, j) => dye((fraction(i) + fraction(i + 1)) * 0.5, (j + 0.5) / ring.length),
  );
  m.face(surface[0], typeof dye === 'string' ? dye : dye(0, 0));
}

// The flame tongues meet the fur at a mean of 40.6 percent of each tail.
const FIRE_START = 0.406;
const plumeRadius = [3.9, 4.8, 5.95, 6.54, 6.41, 5.75, 4.91, 3.81, 2.54, 0.64];
const heat = Array.from({ length: 49 }, (_, i) => {
  const t = i / 48,
    green = Math.round(24 + 205 * t),
    blue = Math.round(10 + 146 * t * t * t);
  return '!ff' + (green * 256 + blue).toString(16).padStart(4, '0');
});
const fireColor = (u) => heat[Math.max(0, Math.min(48, Math.round(u * 48)))];

// The fire is part of the mesh, so the far-side flames pass behind the pelt on turns.
// An independent pair of curls peels off the hot centre as the wave travels to the tip.
function foxfire(m, path, clock, run, wind, snap, alive) {
  const fire = (t, u) => {
    if (t < FIRE_START) {
      const warmth = (FIRE_START - t) * (1.05 + 0.4 * cos(u * PI * 6));
      if (alive > 0.15 && warmth < 0.035) return '#ffb387';
      if (alive > 0.15 && warmth < 0.09) return '#ffe0bd';
      return u < 0.2 || u > 0.8 ? blush : pearl;
    }
    if (alive < 0.15) return t < 0.68 ? cord : garnet;
    const s = (t - FIRE_START) / (1 - FIRE_START);
    const twist = sin(4 * PI * u + s * 8 - clock * 1.87) + 0.58 * sin(6 * PI * u - s * 7 + clock);
    return fireColor(0.068 + 0.8 * s + 0.16 * twist * sin(PI * s));
  };
  sweep(m, path, fire, 1, true, FIRE_START, clock);
  const lift = alive * (1 + 0.33 * wind - 0.22 * run);
  for (const side of sides) {
    const flick = clock * 1.57 + side * 1.78;
    // A few pale guard hairs lift from the fur before the flame begins.
    const root = path[1],
      end = path[3];
    tuft(
      m,
      offset(root, 0, side * 2.3, 0.66),
      offset(end, -0.45, side * 8.14, 2.6 + 0.67 * sin(flick) * alive),
      2.7,
      2.94,
      pearl,
      ivory,
    );
    const rows = [];
    for (let i = 0; i <= 6; i++) {
      const k = i / 6;
      // Start inside the white-hot outer sheath, then slide out and curl upward.
      const q = 3.81 + 3.65 * k + 0.14 * sin(flick - k * 4);
      const j = Math.floor(q),
        a = path[j],
        b = path[j + 1],
        w = q - j;
      const r = mix(a[3], b[3], w);
      const ripple = sin(flick - 7.51 * k);
      const x =
        mix(a[0], b[0], w) -
        (3.36 + 1.47 * ripple) * sin(PI * k) +
        k * k * (3.4 * ripple - 3.8 * run) +
        k ** 4 * 2.4 * cos(flick - 7.51 * k);
      const y =
        mix(a[1], b[1], w) + side * r * (0.57 + 0.52 * sin(PI * k)) + k * alive * (1.85 * side + 1.42 * sin(flick - 3.2 * k));
      const z = mix(a[2], b[2], w) + lift * (k * k * (9.12 + 3.6 * ripple) + k * 1.5) + 1.1 * ripple * alive;
      rows.push([x, y, z, [0.26, 1.12, 1.77, 1.84, 1.41, 0.84, 0.025][i] * (1 + 0.16 * ripple)]);
    }
    sweep(m, rows, (t) => (alive < 0.15 ? garnet : fireColor(0.24 + 0.75 * t + 0.08 * sin(flick - 9 * t))));
  }
  // The centre flame whips back over the tail. Never use the changing tip as a
  // tangent for the rest of the spine, so its flicker cannot kink the whole tail.
  const tip = [];
  const flick = clock * 1.76 + 3.6;
  for (let i = 0; i < 7; i++) {
    const k = i / 6,
      a = path[Math.min(9, 7 + i)];
    const trail = Math.max(0, (i - 2) / 4);
    const wave = sin(flick - k * 5.1);
    const x = a[0] - trail * (8.1 + 3.4 * run + 2.1 * snap) - k * 1.86 * wave * alive + 4.8 * trail ** 4 * alive;
    const y = a[1] + k * alive * (1.6 * cos(flick - k * 4) + 1.1 * sin(clock));
    const z = a[2] + trail * lift * (9.3 + 2.21 * wave) + alive * sin(k * 4.5) * 0.43;
    tip.push([x, y, z, [2.63, 2.77, 2.82, 2.12, 1.48, 0.72, 0.025][i] * (1 + 0.12 * wave)]);
  }
  sweep(m, tip, (t) => (alive < 0.15 ? garnet : fireColor(0.57 + 0.44 * t + 0.06 * sin(clock - 4 * t))));
  return tip[4].slice(0, 3);
}

function tail(m, root, time, run, phase, wind, snap, hit, down) {
  const flames = {},
    alive = 1 - down;
  for (let n = 0; n < 3; n++) {
    // Each tail is a nine-link chain with ground clearance. A travelling bend follows
    // the gait from the root outward, superimposed on slower independent sweeps.
    const high = n === 1,
      low = n === 2;
    const clock = time * (high ? 2.46 : low ? 2.84 : 2.22) + n * 1.94;
    const stride = phase + 0.44 * n;
    const length = high ? 4.33 : low ? 4.65 : 5.01;
    const fan = high ? 0 : low ? -1 : 1;
    const path = [];
    let x = root[0],
      y = root[1] + 2.8 * fan,
      z = root[2];
    for (let i = 0; i <= 9; i++) {
      const k = i / 9;
      if (i) {
        const lag = clock - 4.3 * k,
          step = stride - 3.82 * k;
        const flex = alive * (0.14 * sin(lag) + 0.22 * sin(time * 3.74 + 0.38 * n - 5.31 * k)) + 0.23 * run * sin(step);
        const flick = 0.29 * k * k * sin(2.16 * clock - 5.5 * k);
        const rest = high ? 1.23 - 0.79 * k : low ? -1.08 + 0.67 * k : 0.15 - 0.54 * k;
        const curl = (high ? 0.72 : low ? 1.13 : 0.87) * k ** 5;
        const coil = wind * (0.59 * k + 0.15) - snap * (0.08 + 0.4 * k) + 0.38 * hit * sin(PI * k);
        const pitch = mix(-0.2, rest + curl + flex + flick + coil - (low ? 0.04 : 0.115) * run, alive);
        const yaw =
          fan * (0.51 - 0.22 * k + 0.13 * wind) +
          alive * (0.29 * cos(lag + 0.84) + 0.22 * sin(time * 1.75 - 3.4 * k)) +
          run * 0.19 * cos(step) -
          snap * 0.11 * fan;
        x -= length * cos(pitch) * cos(yaw);
        y += length * cos(pitch) * sin(yaw);
        z += length * sin(pitch);
        const floor = Math.max(4.5, plumeRadius[i] + 1.24);
        if (z < floor) z = floor;
      }
      path.push([x, y, z, plumeRadius[i] * (high ? 1 : 0.94)]);
      if (i >= 4) flames['t' + n + '_' + i] = [x, y, z];
    }
    flames['tail' + n] = foxfire(m, path, alive === 0 ? n : clock * 2.18, run, wind, snap, alive);
  }
  return flames;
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
  m.surface(mesh, (i) => (i < 3.72 * steps ? thigh : night));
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
    thigh = front ? ivory : blush;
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
  tuft(m, offset(knee, 0, 0, 2), offset(knee, -7.8, s * 1.9, -2.35), 2.4, 2.9, pearl, blush);
  const cuff = (k) => ankle.map((v, i) => mix(v, knee[i], k));
  if (front) {
    m.rod(cuff(0.19), cuff(0.43), 3.26, 3.68, gold, 9);
    m.rod(cuff(0.25), cuff(0.34), 3.5, 3.65, garnet, 9);
    tuft(m, offset(cuff(0.52), 0, s * 1.8, 0.2), offset(cuff(0.51), -5.7, s * 3.4, 4), 1.6, 2.28, vermilion, garnet);
  }
  m.ball(paw, [4.15, 3.45, 2.55], ink, 7, 4);
  // Split toes, pale claws pointing out from under the toe pads.
  for (let i = -1; i <= 1; i++) {
    const x = 2.45 - 0.65 * Math.abs(i) + 0.76 * snap;
    const pad = offset(paw, x, i * 2.16, -0.62);
    m.ball(pad, [2.8, 1.52, 1.88], night, 5, 3);
    m.rod(offset(pad, 1.55, 0, 0.2), offset(pad, 3.75 + i * i * 0.2, i * 0.35, -1.7), 0.83, 0.03, gold, 4);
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
    Math.min(0.87, 0.056 + 0.042 * sin(t * 5) + 0.11 * run + 0.62 * wind + 0.63 * sin(snap * PI * 0.86) + 0.27 * hit) *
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
    [pearl, ivory, pearl, blush, ivory],
    h,
  );
  loft(
    m,
    [
      [5.3, 0, 0.4, 6.12, 5.3],
      [10.6, 0, -1.1, 5.14, 3.26],
      [17, 0, -1.1, 3.92, 2.72],
    ],
    [pearl, ivory, ivory, pearl, ink],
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
    ['#571937', pearl, pearl, ivory, blush],
    jaw,
  );
  m.rod(jaw(5, 0, 0.61), jaw(13.5, 0, 0.65), 1.65, 1.19, '#ff6b78', 6);
  // Bridge, nostrils and forehead marking.
  loft(
    m,
    [
      [15.4, 0, 0.1, 3.85, 2.26],
      [17.5, 0, 0.1, 4.16, 2.11],
      [19.2, 0, 0.1, 3.4, 1.52],
      [19.6, 0, 0.13, 1.8, 0.87],
    ],
    [charcoal, night, ink, ink, ink],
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
        -2.3 - 7.25 * t - 10 * press * t + width * (v * 4.3 - u * 1.42),
        7.7 + t * (6.13 + 4 * press + flick) + width * 4.55 * u,
        5.6 + t * (16.42 - 13 * press + 0.38 * flick - 0.7 * run) - u * 1.92 * width,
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
      i >= fold.length - 2 ? garnet : j >= 2 && j <= 4 ? (i > 1 ? cord : ink) : j < 2 || j > 8 ? pearl : ivory,
    );
    m.face(shell[0], ivory);
    tuft(m, p(0, 7.6, 5.3), p(-0.3 - 3 * press, 8.85, 10.7 - 4 * press), 1.4, 1.5, pearl, blush);
    // Smoke-red eye paint sweeps up into a pair of wisps behind the ears.
    tuft(m, p(2, 7.2, 2), p(-11, 14.6, 7.7 + hit), 4.8, 4.5, pearl, ivory);
    tuft(m, p(2, 7.1, -1.1), p(-10.5, 15.2, -0.35 + hit), 4.35, 4.5, ivory, blush);
    tuft(m, p(2.7, 6, -3.6), p(-5.9, 10, -10.6), 3.9, 3.8, pearl, ivory);
    const streak = (points, paint) =>
      sweep(
        m,
        points.map(([x, y, z, r]) => [...p(x, y, z), r]),
        paint,
        1,
      );
    streak(
      [
        [-8, 14.5, 7.4, 0.04],
        [-4, 13.5, 6.1, 0.75],
        [0.8, 11.64, 4.89, 1.02],
        [5.7, 9.4, 4.4, 1.18],
        [8.5, 7.35, 3.05, 1.11],
        [11.2, 4.4, 0.22, 0.09],
      ],
      vermilion,
    );
    streak(
      [
        [-8.7, 14.9, 0.15, 0.06],
        [-4, 13.4, 0.22, 0.91],
        [0.54, 11.59, -1.2, 1.12],
        [5, 9.23, -2.62, 0.87],
        [7.9, 6.7, -2.8, 0.08],
      ],
      cord,
    );
    streak(
      [
        [0.2, 9.3, 6.62, 0.1],
        [3, 8.35, 6.14, 0.66],
        [6.8, 6.33, 5.1, 0.64],
        [8.4, 4.73, 4.57, 0.06],
      ],
      garnet,
    );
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
      m.tri(out, upper, toe, flame);
      m.tri(out, toe, under, ember);
      m.tri(p(6.25, 12.02, 3.24), p(8.36, 10.95, 0.09), p(10.68, 8.92, 1.86), spark);
      m.tri(p(7.39, 12.04, 3.19), p(8.22, 11.05, 0.27), p(8.49, 11.51, 2.74), ink);
    } else m.rod(p(3, 11.74, 2.67), p(10.5, 6.2, 0.5), 0.43, 0.11, ink, 4);
    // Sun seal painted between the eyes, with two curling strokes over the crown.
    streak(
      [
        [-4.86, 5.9, 8.6, 0.06],
        [-1.3, 5.85, 8.9, 1.21],
        [2.4, 4.15, 9.32, 1.07],
        [6.6, 2, 9.23, 0.95],
        [10.6, 0.2, 4.18, 0.13],
      ],
      cord,
    );
    streak(
      [
        [1.37, 0, 10.6, 0.23],
        [2.8, 0.34, 10.32, 1.54],
        [5, 0.48, 9.64, 1.19],
        [7, 0.13, 8.9, 0.07],
      ],
      gold,
    );
    // Ears carry a pair of small scarlet and gold bead drops.
    m.ball(p(-1.6, 11.52, 6.93), 1.7, gold, 7, 5);
    m.rod(p(-1.6, 11.52, 6.93), p(-2.57 - flick, 13.8, 3.8), 0.4, 0.34, garnet, 5);
    m.ball(p(-2.57 - flick, 13.8, 3.8), 1.32, gold, 6, 4);

    m.rod(p(18.95, 2.6, 0.46), p(19.45, 2.64, 0.41), 0.79, 0.72, ink, 6);
    // The upper canines stay fixed as the lower jaw swings down.
    for (const [x, y, len] of [
      [14, 3.56, 5.71],
      [9.5, 4.76, 3.4],
    ])
      m.rod(p(x, y, -2.26), p(x - 0.8, y + 0.3, -2.26 - len), 1.26, 0.07, pearl, 6);
    m.rod(jaw(12, 4.1 * s, -0.2), jaw(12.8, 4.2 * s, 2.77), 0.84, 0.05, ivory, 5);
  }
}

// Two scarlet plaits encircle the neck. The gold shrine bell swings on its own hinge.
function shrine(m, c, time, run, phase, snap, down) {
  const alive = 1 - down;
  const swing = 0.9 * sin(time * 2.87) * alive + 2 * run * sin(phase - 0.7) - 2.3 * snap;
  const bellX = 13.45 + swing + 1.2 * down;
  const loc = (x, y, z) => c(x, y, z);
  for (const s of sides) {
    const rope = (lift) => {
      const rows = [];
      for (let i = 0; i <= 12; i++) {
        const a = (i / 12) * PI,
          x = 12.9 * cos(a),
          y = s * 13.82 * sin(a),
          z = -1.45 - x * 0.54;
        rows.push([...loc(x, y, z + lift + 0.34 * cos(18 * a)), 1.62]);
      }
      sweep(m, rows, (t) => (Math.floor(t * 24) % 2 ? cord : garnet), 2);
    };
    rope(-1.22);
    rope(1.22);
    m.rod(loc(-3.7, 12.9 * s, -0.09), loc(-10, 10.6 * s, 4), 2.88, 2.6, garnet, 8);
    m.ball(loc(-4.8, 12.84 * s, 0.67), 2.78, gold, 7, 5);
    const knot = loc(2.1, 13.71 * s, -2.7);
    m.ball(knot, 3.75, gold, 7, 5);
    m.ball(offset(knot, 0.15, 2.93 * s, 0.1), 1.34, garnet, 6, 4);
    const flutter = 1.3 * sin(time * 4.6 + s) * alive + 1.3 * run * sin(phase + s);
    // Loose ends trail from the gilded knots.
    for (const d of sides) {
      const path = [];
      for (let j = 0; j <= 7; j++) {
        const k = j / 7;
        const z = -3 + 5 * sin(k * 5 + s * 0.35) * k + (7 * d - 2 + flutter + 4 * run) * k;
        const a = loc(1.3 - k * (24 + 5 * d), s * (14.1 + 4 * sin(k * 3.4) + k * flutter), z + 9 * down);
        path.push([offset(a, 0, 0, -1.27 + k * 0.45), offset(a, 0, s * 0.28, 1.17)]);
      }
      m.surface(path, (i) => (i === 5 ? gold : d === 1 ? vermilion : garnet), false);
    }
  }
  const [cx, cy, cz] = loc(0, 0, 0);
  const bell = [cx + bellX, cy + swing * 0.48, Math.max(5.75, cz - 16.6 + 0.42 * swing)];
  const b = (x, y, z) => offset(bell, x, y, z);
  m.rod(loc(12.2, 0, -7.1), b(0, 0, 4.2), 1.85, 1.31, brass, 8);
  m.ball(bell, 5.42, gold, 12, 7);
  for (const s of sides) {
    m.ball(b(1.43, s * 5.14, 1.92), 1.17, garnet, 6, 4);
    m.ball(b(1.8, s * 5.47, 2.23), 0.58, flame, 5, 3);
  }
  m.rod(b(0, 0, 0.54), b(0, 0, -0.78), 5.84, 5.84, brass, 12);
  m.rod(b(0, 0, 0.36), b(0, 0, -0.38), 5.94, 5.94, gold, 12);
  for (const s of sides) {
    m.ball(b(3.77, s * 2.42, -2.64), 0.92, ink, 7, 4);
    m.rod(b(3.7, s * 2.4, -2.6), b(2.95, 0, -4.6), 0.48, 0.39, ink, 5);
  }
}

function mantle(m, shoulder, skull, time, run, phase, wind, snap, hit, down) {
  const [sx, sy, sz] = shoulder,
    [hx, hy, hz] = skull;
  const cx = mix(sx, hx, 0.34),
    cy = mix(sy, hy, 0.34),
    cz = mix(sz, hz, 0.34);
  const c = (x, y, z) => [cx + x, cy + y, cz + z];
  m.rod(shoulder, skull, 11.15, 8.4, ivory, 10);
  tuft(m, c(5, 0, -3), c(8, 0, -16 + 7 * down), 8, 7.8, pearl, ivory);
  for (const s of sides) {
    const r = (x, y, z) => c(x, s * y, z);
    const flow = run * sin(phase * 2 - 0.3 * s) + 0.74 * sin(time * 3.2 + s) * (1 - down);
    tuft(m, r(3, 6, -4), r(-2, 11, -14 + 7 * down + flow), 5.8, 5.7, pearl, blush);
    tuft(m, r(-3, 7, 5), r(-20, 10.3, -2.6 + flow), 5.7, 6.4, pearl, smoke);
    tuft(m, r(-0.2, 6.4, 6), r(-21, 11.4, 8.8 + flow + 4 * wind), 6.1, 6.6, pearl, ivory);
    tuft(m, r(-1.4, 3.4, 9.5), r(-18.7, 6.6, 16.7 + 1.4 * flow + 4 * wind), 5.4, 6.8, pearl, blush);
    tuft(m, r(-6, 9.8, 5.7), r(-18, 13.1, 7.3 + flow), 1.42, 1.84, vermilion, cord);
    tuft(m, r(-3.1, 7, 9.3), r(-13.4, 12.4, 13.2 + flow + 4 * wind), 3.4, 4.2, ivory, blush);
  }
  for (let i = 0; i < 4; i++) {
    const wave = 2.4 * run * sin(phase * 2 - i * 0.34) + 1.1 * sin(time * 3.1 - 0.84 * i) * (1 - down);
    const a = c(3 - i * 5, 0, 8 - 0.9 * i);
    const b = offset(a, -14 - i * 0.42, wave, 14 - i * 3.55 + wave + 4 * wind);
    tuft(m, a, b, 6.4 - 0.8 * i, 6.8 - i * 0.65, pearl, blush);
  }
  shrine(m, c, time, run, phase, snap, down);
}

export function gloamWolf(m, { time = 0, run = 0, phase = 0, wind = 0, snap = 0, hit = 0, down = 0 } = {}) {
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
    mix(29.8 + 0.44 * breath + 3.8 * snap - 3.6 * wind - 0.8 * hit + 1.1 * run * cos(phase * 2 - 0.68), 9.1, down),
  ];
  const shoulder = [
    12 + surge,
    -1.14 * run * sin(phase + 0.27),
    mix(31.6 + 0.86 * breath + 5 * snap - 8.1 * wind - 3.6 * hit + sag, 11.1, down),
  ];
  const skull = offset(
    shoulder,
    14.45 + run + snap * 4 - 2.9 * hit + 1.3 * down,
    1.47 * idle * sin(time * 1.74) + 0.49 * run * sin(phase) + 3 * hit + down * 5.5,
    11.3 + 0.65 * breath - 2.28 * run - 1.7 * wind - 4.3 * snap + 2.5 * hit - 10.1 * down,
  );
  const [x, y, z] = hips,
    [a, b, c] = shoulder;
  const flames = tail(m, offset(hips, -6.6, 0, 3.25), time, run, phase, wind, snap, hit, down);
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
    [pearl, ivory, pearl, blush, ivory],
    (x, y, z) => [x, y, z],
  );
  for (const s of sides) {
    leg(m, offset(hips, 0, s * 5.06, -0.45), s, false, phase, run, wind, snap, down);
    leg(m, offset(shoulder, 0, s * 7.6, -1.6), s, true, phase, run, wind, snap, down);
    tuft(m, offset(hips, 4.3, s * 6, 4.7), offset(hips, -9.2, s * 9.5, 6.2 + 1.2 * run), 3.68, 3.8, ivory, blush);
    tuft(m, offset(hips, 0.7, s * 7.24, 1.2), offset(hips, -9.3, s * 10, -3.65 + 1.1 * run), 2.85, 2.1, pearl, blush);
    const sigil = (points, color) =>
      sweep(
        m,
        points.map(([i, j, k, r]) => [...offset(hips, i, s * j, k), r]),
        color,
      );
    sigil(
      [
        [-7.8, 8, 2, 0.1],
        [-3.5, 9.6, 4, 1.23],
        [1, 9.7, 3.4, 1.7],
        [3.7, 9.3, 0.3, 1.36],
        [1.3, 10.6, -2, 0.97],
        [-1, 10.7, -1, 0.64],
        [-0.3, 10.5, 0.25, 0.15],
      ],
      vermilion,
    );
    sigil(
      [
        [-6.7, 5.1, 6.3, 0.05],
        [-1.6, 4.58, 7.14, 0.87],
        [4.2, 5.64, 6.19, 1.36],
        [7.5, 5.75, 5.2, 1.21],
        [13.6, 7.73, 2.3, 0.07],
      ],
      cord,
    );
  }
  mantle(m, shoulder, skull, time, run, phase, wind, snap, hit, down);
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
  return flames;
}
