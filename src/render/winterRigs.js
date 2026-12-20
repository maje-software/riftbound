// Northern spirits and Amathis. Model coordinates are right, forward, up. No world references cross the renderer boundary.
const { sin, cos, PI, max, abs } = Math;
const sides = [-1, 1];
const gold = 'peab858',
  bronze = 'm936038',
  black = 'l141329',
  ivory = 'bffebc8';
const coat = {
  mother: ['cf4e7cf', 'cbaa285', 'c80767b', 'cecd3b3', '!6cffff', 'm304462', 'pb4dafa', '!a9f3ff'],
  frost: ['c75b5f3', 'c4159a1', 'c203256', 'caad8ff', '!abffff', 'm0c3259', 'p69cbfb', '!99f8ff'],
  fury: ['cdc5a31', 'c9f2925', 'c431931', 'cf49453', '!fff682', 'm4b122e', 'pff9439', '!ff672e'],
  ghost: ['c8adfff', 'c4a85da', 'c263c99', 'c9ad8ff', '!ecffff', 'm244897', 'p62d9fd', '!affaff'],
  ancient: ['c94cdf8', 'c4b84c9', 'c244275', 'cb6efff', '!c9ffff', 'm2b4580', 'p8bccef', '!9cffff'],
};
// Closed wedge with a ridge, also used for the serrations on the flight feathers.
function shard(m, base, tip, w, mat, lit, angle = 0) {
  const [x, y, z] = base;
  const dx = w * cos(angle),
    dy = w * sin(angle);
  const a = [x - dx, y - dy, z],
    b = [x + dx, y + dy, z],
    c = [x - 0.6 * dy, y + 0.6 * dx, z + w * 0.45],
    d = [x + 0.6 * dy, y - 0.6 * dx, z - w * 0.45];
  m.tri(a, tip, c, mat);
  m.tri(c, tip, b, lit);
  m.tri(b, tip, d, mat);
  m.tri(d, tip, a, lit);
}
function spine(m, points, radii, col, n = 7) {
  for (let i = 1; i < points.length; i++)
    m.rod(points[i - 1], points[i], radii[i - 1], radii[i], Array.isArray(col) ? col[i - 1] : col, n);
}
function hull(m, rows, col, n = 14) {
  // elliptical stations along the torso blend haunch, scapula and chest
  m.surface(
    rows.map(([x, y, z, w, h]) =>
      Array.from({ length: n }, (_, i) => {
        const a = (i * 2 * PI) / n;
        return [x + w * cos(a), y, z - h * sin(a)];
      }),
    ),
    col,
  );
}
function shield(m, x, y, z, w, h, mat, trim, stone, sign) {
  const a = [x - w, y - 2, z + h * 0.32],
    b = [x, y, z + h * 0.58],
    c = [x + w, y - 2, z + h * 0.32];
  const d = [x + w * 0.84, y + 1, z - h * 0.19],
    e = [x, y + 2, z - h * 0.68],
    f = [x - w * 0.84, y + 1, z - h * 0.19];
  const center = [x, y + 4, z];
  const points = [a, b, c, d, e, f, a];
  for (let i = 0; i < 6; i++) {
    m.tri(points[i], points[i + 1], center, mat);
    m.rod(points[i], points[i + 1], 0.86, 0.86, trim, 5);
  }
  if (sign) {
    m.rod([x, y + 3, z + h * 0.3], [x, y + 4, z - h * 0.38], 1.25, 0.45, trim, 5);
    m.ball([x, y + 4, z], [w * 0.38, 1.5, h * 0.24], trim, 6, 4);
    m.ball([x, y + 5, z], [w * 0.27, 1.5, h * 0.18], stone, 6, 4);
  }
}
function bear(m, p, kind) {
  const {
    t,
    step = 0,
    lift = 0,
    wind = 0,
    strike = 0,
    flinch = 0,
    sleep = 0,
    rear = 0,
    howl = 0,
    sweep = 0,
    lean = 0,
    rage = 0,
  } = p;
  const mother = kind === 'mother',
    ancient = kind === 'ancient',
    cub = !mother && !ancient;
  const ice = ancient || kind === 'frost' || kind === 'ghost',
    fire = kind === 'fury';
  const [fur, shade, deep, cream, crystal, shell, edge, glint] = coat[kind];
  const trim = ice ? edge : gold,
    eye = mother && rage > 0 ? '!ff7632' : crystal;
  const breath = (1.15 + 0.58 * sleep) * sin(t * (sleep ? 1.74 : 3.15)),
    recoil = flinch * 1.74;
  const yShift = 4 * strike - 3.4 * wind - 6 * rear - 2 * recoil,
    sway = 1.3 * step + 7 * lean;
  const hip = 26 - 10 * sleep + 1.3 * abs(step),
    chest = 32 + breath - 15 * sleep + 23 * rear + 3 * wind - 3 * strike - 7 * lean + 1.4 * abs(step);
  const sx = sway,
    sy = 11 + yShift;
  const bulk = cub ? 0.94 : 1;
  hull(
    m,
    [
      [0, -35, hip, 2, 5],
      [0, -31, hip, 13, 12],
      [0, -23, hip, 18, 16],
      [0, -12, hip + 1, 18, 16],
      [sx * 0.7, 0, (hip + chest) / 2, 19, 18],
      [sx, sy, chest, 22 * bulk, 20],
      [sx, sy + 9, chest, 20 * bulk, 17],
      [sx, sy + 15, chest - 1, 12, 12],
      [sx, sy + 18, chest - 2, 1, 3],
    ],
    (i, j) => (j >= 2 && j <= 5 ? shade : fur),
    16,
  );
  m.ball([0, -35, hip + 3], [5, 4, 5], cream);
  for (const s of sides) {
    // Diagonal pairs transfer weight. The striking front paw sweeps in a horizontal arc.
    for (const front of [0, 1]) {
      const sweepK = front && s === -1 ? sweep : 0;
      const side = front ? s : -s;
      const x = s * (front ? 16 : 13) + (front ? sx : 0);
      const y = front ? sy + 1 : -19;
      const z = (front ? chest : hip) - 1 + (front ? 4 * lean * s : 0);
      const swing = 1.5 * PI * sweepK - 1.7;
      const ground = 5.1 + max(0, lift * side) * 6 + (front ? rear * 30 : 0) + sin(PI * sweepK) * 19;
      const fx = x + s * 2.3 + sin(PI * sweepK) * sin(swing) * 16;
      const fy =
        y + (front ? 11 : 1) + side * step * (front ? 9 : 8) + 4 * sleep + (front ? 10 * rear : 0) + sin(PI * sweepK) * 18;
      const ankle = [fx, fy - 3, ground + 2];
      const joint = [x + s * 1.2, y + (front ? -2 : 3) + step * side * 3 + 8 * sleep, z * 0.52 + ground * 0.48];
      m.ball([x, y, z], [front ? 11 : 9, 12, 14], front ? fur : shade);
      m.rod([x, y, z], joint, front ? 10.5 : 9, 7.6, front ? fur : shade);
      m.rod(joint, ankle, 7.6, 6.6, shade);
      if (!cub) {
        const mid = [fx, fy - 4, ground + 5];
        m.rod(joint, mid, 8.7, 7.1, shell);
        m.rod(joint, [joint[0], joint[1], joint[2] - 2], 9, 8.9, trim);
        m.rod(mid, ankle, 7.45, 7, trim);
        if (front) shield(m, joint[0], joint[1] + 7, joint[2] - 3, 5, 9, shell, trim, eye, false);
      }
      m.ball([fx, fy, ground], [7.35, 9.6, 5.9], cream);
      for (let j = -1; j <= 1; j++) {
        const tip = [fx + j * 4.1, fy + 8.6 - abs(j) * 1.65, ground - 0.45];
        m.rod(tip, [tip[0] + j * 0.55, tip[1] + 5, ground - 3.6], 1.85, 0.25, ice ? edge : black, 6);
      }
    }
    // Tapered ruff built in overlapping curls, keeping the muzzle and eyes open.
    for (let i = 0; i < 6; i++) {
      const y = sy + 2 - i * 5,
        z = chest + (hip - chest) * i * 0.19 + 7;
      const x = (19 - i * 0.5) * s + sx * (1 - i * 0.2);
      shard(m, [x, y, z], [x + s * (5 + sin(i)), y - 10, z - 11 + sin(i * 3 + t) * 0.65], 5.5, i % 3 ? fur : shade, cream, 1.24);
    }
    if (mother || ancient) {
      const x = s * 18 + sx,
        y = sy,
        z = chest + 10 + lean * s * 5;
      m.ball([x, y, z], [12, 14, 10], shell, 13);
      m.rod([x, y, z - 4], [x, y, z - 1], 13.65, 13.75, trim, 14);
      m.ball([x, y, z + 3], [11.4, 12, 9], shell);
      for (let a = 0; a < 5; a++) {
        const f = (a * PI) / 4;
        m.ball([x + s * 12 * cos(f), y + 13 * sin(f), z + 0.45], 1.07, trim, 5, 3);
      }
      const gem = [x + s * 11.2, y, z + 4];
      m.ball(gem, [1.8, 5, 4.2], trim, 7, 4);
      m.ball([gem[0] + s * 1.25, y, z + 4], [1.4, 3.4, 2.6], rage > 0 ? '!ff5b35' : crystal, 6, 4);
      for (let j = 0; j < 3; j++) {
        const k = j - 1,
          h = 15 + 7 * (j === 1) + rage * 1.8 + wind * 6;
        shard(
          m,
          [x + s * (4 - abs(k)), y + k * 7, z + 9],
          [x + s * (12 + 2 * k), y + k * 12 - 10, z + h],
          4.1,
          edge,
          ice ? glint : 'm6284ac',
          k * 0.88,
        );
      }
      shield(m, x, y + 11, z - 2, 8.3, 14, shell, trim, eye, true);
    }
  }
  if (mother || ice) {
    for (let j = 0; j < 5; j++) {
      const u = j / 4,
        x = sx * (1 - u),
        y = sy + 2 - u * 33,
        z = chest + (hip - chest) * u + 15;
      const width = (15 - u * 4) * bulk;
      // Chevrons over the back allow the upper plates to slide over the next row in a slam.
      const arch = (v) =>
        Array.from({ length: 9 }, (_, i) => {
          const a = (i - 4) * 0.34;
          return [x + width * sin(a), y + v - abs(sin(a)) * 2, z + cos(a) * 7 + 0.21 * v - 2];
        });
      if (!cub) {
        m.surface([arch(-5.6), arch(-4), arch(0.2), arch(5.6)], (i) => (i === 0 ? trim : shell), false);
      }
      const height = (ancient ? 32 : cub ? 20 : 15) * (1 - u * 0.53) + wind * 5;
      shard(m, [x, y, z + 3], [x, y - 10 - u * 5, z + height], 5 - u, edge, ice ? glint : 'm749ec8');
    }
  }
  if (fire || ancient) {
    for (const s of sides)
      for (let i = 0; i < (fire ? 6 : 8); i++) {
        const u = i / 7,
          v = t * 3 + i * 1.2;
        const x = s * (11 + u * 4) + sx * (1 - u),
          y = sy - 30 * u,
          z = chest + (hip - chest) * u + 12;
        const wing = ancient ? 1 : 0.48;
        const pt = [
          x + s * wing * (30 - 18 * u + 5 * howl),
          y - 12 - sin(v) * 4,
          z + wing * (44 - 27 * u + 3 * cos(v) + 6 * howl),
        ];
        const base = [x, y, z];
        shard(m, base, pt, 5.8, ancient ? 'm3275d2' : 'mdd4628', edge, 0.91);
        const inner = pt.map((a, i) => a * 0.76 + base[i] * 0.24);
        shard(m, [x, y + 1, z], inner, 2, glint, eye, 0.61);
      }
  }
  // Lift the whole face into the roar. The ears, teeth and nose use the same pitch pivot.
  const cx = sx + 3 * sleep - 3 * lean,
    cy = sy + 18 + 1.2 * step - 3 * sleep;
  const cz = chest + 3 + 6 * howl - 6 * sleep + 1.2 * lift + recoil - 2 * strike;
  const head = cub ? 1.16 : 1,
    pitch = howl * 0.53 + 0.18 * rear - 0.21 * sleep - 0.08 * wind;
  const F = (x, y, z) => [
    cx + head * x,
    cy + head * (y * cos(pitch) - z * sin(pitch)),
    cz + head * (y * sin(pitch) + z * cos(pitch)),
  ];
  m.ball(F(0, -6, 0), [17, 14, 16], cream);
  m.ball(F(0, 0, 1), [15 * head, 14 * head, 14.4 * head], fur, 16);
  for (const s of sides) {
    m.ball(F(s * 10, -3, 12), [5, 4, 6], shade);
    m.ball(F(s * 10, 0, 12.5), [3.45, 2, 3.5], deep, 7, 5);
    for (let j = 0; j < 3; j++)
      shard(m, F(s * (11 + j), 5 - j * 3, 4), F(s * (17 + j * 1.7), 2 - j * 4, -7 - j * 2), 4.5, shade, fur, j * 0.7);
    m.ball(F(s * 6.6, 11.85, 3), [4.1, 2.2, 2.65], deep);
    if (sleep > 0.72) m.rod(F(s * 4.2, 13.7, 3.03), F(s * 9.4, 13.5, 3.5), 0.45, 0.57, black, 4);
    if (sleep < 0.72) m.ball(F(s * 6.5, 13.6, 3), [2.25, 1.54, 1.52 * (1 - sleep)], eye, 7, 4);
    m.rod(F(s * 3, 14, 4.6), F(s * 12.2, 10, 7.7 + 2 * howl), 2.1, 2.6, shade);
  }
  const jaw = 0.45 + 8 * howl + 1.5 * wind + 0.4 * max(0, sin(t * 3));
  m.ball(F(0, 14, -6.2 - jaw * 0.45), [8, 7.1, 1.6 + jaw * 0.54], 's360b24');
  m.ball(F(0, 13, -8 - jaw), [8.1, 8.8, 3.4], shade);
  if (howl > 0.2) m.ball(F(0, 17, -7 - jaw), [4.6, 5.5, 2.5], 'sc45052');
  for (const s of sides) {
    m.rod(F(s * 6, 18, -4), F(s * 5.65, 19, -9.4 - jaw * 0.17), 1.7, 0.12, ivory);
    m.rod(F(s * 6, 17, -8 - jaw), F(s * 7, 18, -5 - jaw), 1.2, 0.1, ivory);
    m.ball(F(s * 3.2, 15, -1.9), [5.9, 7.1, 5.6], cream);
  }
  m.ball(F(0, 20, 0.94), [5.9, 3.8, 3.7], black, 11);
  for (const s of sides) m.ball(F(s * 2.5, 23, 1.3), [1.1, 0.7, 0.9], '#070410', 5, 4);
  if (!cub) {
    m.ball(F(0, 0, 12), [10.8, 12.25, 4], shell);
    for (const s of sides) {
      spine(m, [F(0, 14, 6), F(s * 11, 9, 10), F(s * 14, 2, 8), F(s * 13, -4, 2)], [1.8, 2, 1.8, 1.6], trim);
      if (ancient) {
        const a = F(11 * s, -1, 14),
          b = F(20 * s, -4, 23),
          c = F(22 * s, -8, 35);
        spine(m, [a, b, c, F(30 * s, -14, 41)], [3.3, 2.9, 1.7, 0.1], edge);
        spine(m, [b, F(27 * s, -7, 27), F(31 * s, -10, 34)], [2.5, 1.7, 0.1], glint);
        m.rod(c, F(14 * s, -10, 44), 1.6, 0.12, glint);
      }
    }
    shield(m, cx, cy + 8, cz + 12, 5, 12, shell, trim, eye, true);
  }
}
// Veins span moving wing bones. Both surfaces use the same displacements, including the scallops at the tears.
const wine = 's590e29',
  scarlet = 'sc12134',
  garnet = 'm982435',
  bone = 'bd6ad88',
  ember = '!ff7246',
  sun = '!ffe0a0',
  coal = 'm2b1727';
const vadd = (v, w) => v.map((a, i) => a + w[i]),
  blend = (v, w, f) => v.map((a, i) => a * (1 - f) + w[i] * f);
function wing(m, p, s) {
  const { t, wind = 0, strike = 0, phase = 1 } = p;
  const beat = sin(t * 2.68 + 0.4 * s),
    spread = 0.83 + 0.11 * beat + 0.105 * wind - 0.09 * strike;
  const S = (x, y, z) => [
    s * (10 + spread * (x - 10)),
    y + (x - 10) * (0.13 * beat - 0.22 * wind + 0.34 * strike),
    z + ((x - 10) / 90) * (6 * beat + 7.5 * wind - 7 * strike),
  ];
  const root = S(8, -6, 59),
    shoulder = S(29, -14, 68),
    hand = S(50, -13, 86);
  const rim = gold;
  const talons = [S(83, -18, 99), S(95, -15, 78), S(90, -11, 49), S(72, -5, 24), S(44, -4, 11), S(11, -8, 38)];
  const shafts = talons.map((end, i) => {
    const joint = vadd(blend(hand, end, 0.61), [s * [2, 1, 5, 6, 3, 0][i], -6, 4]);
    return [hand, joint, end];
  });
  for (let i = 1; i < shafts.length; i++) {
    const a = shafts[i - 1],
      b = shafts[i],
      rows = [];
    for (let j = 0; j < 7; j++) {
      const row = [];
      for (let k = 0; k < 7; k++) {
        const r = k / 6,
          cut = sin(PI * r),
          u = (j / 6) * (1 - cut * 0.27 + (k === 4 ? 0.08 : 0) * (j === 6));
        const q = u < 0.61 ? 0 : 1,
          f = q ? (u - 0.61) / 0.39 : u / 0.61;
        const edge = (v) => blend(v[q], v[q + 1], f);
        const point = blend(edge(a), edge(b), r);
        point[1] -= cut * (3.5 + sin(t * 5 + i)) * u;
        point[2] += cut * sin(t * 3 + r) * 1.7 * u;
        row.push(point);
      }
      rows.push(row);
    }
    m.surface(rows, (j, k) => (k === 1 || k === 4 ? 's9f1c3b' : j === 5 ? 'c4d1932' : i % 2 ? wine : 'c6e1134'), false);
  }
  spine(m, [root, shoulder, hand], [5, 3.6, 2.8], [bone, coal]);
  spine(m, [shoulder, S(40, -12, 82), S(44, -14, 94)], [3.7, 2.1, 0.1], bone);
  m.ball(hand, 3.65, rim, 8, 5);
  for (let i = 0; i < shafts.length; i++) {
    const shaft = shafts[i];
    spine(m, shaft, [i === 0 ? 3 : 1.7, 1.35, 0.12], [i === 0 ? rim : coal, bone]);
    if (i > 0 && i < 4 && phase > 1) shard(m, shaft[1], vadd(shaft[1], [s * 9, 2, -5]), 1.65, coal, rim);
  }
  if (phase >= 3) {
    const joint = S(33, -15, 34);
    for (let i = 0; i < 5; i++) {
      const tip = S(39 + i * 10, -14, 4 + i * 5 + 2 * sin(t * 3 + i));
      shard(m, vadd(joint, [0, i, 5 * i]), tip, 6, garnet, scarlet, 1.12);
    }
  }
}
function sigil(m, center, radius, mat, thickness, angle = 0, n = 20) {
  const pts = Array.from({ length: n }, (_, i) => {
    const a = (2 * PI * i) / n + angle;
    return vadd(center, [radius * cos(a), 0, radius * sin(a)]);
  });
  for (let j = 0; j < n; j++) m.rod(pts[j], pts[(j + 1) % n], thickness, thickness, mat, 5);
}
function tentacle(m, t, i, start, end, w, ink, swing = 7, steps = 9) {
  let prev = start;
  for (let j = 1; j <= steps; j++) {
    const f = j / steps,
      v = blend(start, end, f);
    v[0] += sin(t * 2.7 + i + f * 7) * swing * f;
    v[1] += cos(t * 2 + i + f * 5) * swing * f;
    v[2] += sin(f * PI * 1.75) * swing * 0.72;
    m.rod(prev, v, w * (1 - (j - 1) / steps), w * (1 - f) + 0.07, ink, 5);
    prev = v;
  }
  return prev;
}
function amathis(m, p) {
  const { t, wind = 0, strike = 0, flinch = 0, phase = 1 } = p,
    beat = sin(4.1 * t),
    pulse = 1 + 0.19 * max(0, beat) ** 4;
  const armour = coal,
    lining = wine,
    stitch = gold;
  const head = 78 + wind * 3 - strike * 6 + 1.5 * sin(t * 2.1) + flinch * 2,
    rise = 2 * sin(t * 3) - 2 * wind + 3 * strike;
  for (const s of sides) wing(m, p, s);
  // The cloak ruptures into twitching tendrils rather than terminating in a straight hem.
  for (let i = -4; i <= 4; i++) {
    const x = i * 2.15,
      shiver = sin(2 * t + i * 4.6);
    const tip = tentacle(
      m,
      t,
      i,
      [x, -4, 43],
      [x * 3 + shiver * 6, -4 - abs(i) * 2, 6 + ((i + 6) % 3) * 4],
      3.8,
      i % 2 ? lining : armour,
      7,
      7,
    );
    if (i % 2) m.rod(tip, vadd(tip, [0, 0, -3.5]), 1.4, 0.1, ember, 5);
  }
  m.surface(
    [
      [26, 2, 4],
      [36, 10, 7],
      [41, 8.7, 6.7],
      [51, 12, 9],
      [62, 19, 10],
      [68, 14, 8],
      [71, 5, 5],
    ].map(([z, w, h]) =>
      Array.from({ length: 16 }, (_, i) => [w * cos((i * PI) / 8), h * sin((i * PI) / 8), z + (rise * (z - 26)) / 50]),
    ),
    armour,
  );
  for (const s of sides) {
    // Four independent arms. The outer scythes open during the cast and rake down on release.
    const a = [s * 13, 0, 62 + rise],
      b = [s * (29 + 3 * wind), 5, 50 + 11 * wind - 5 * strike + rise],
      c = [s * (33 - 6 * wind + 4 * strike), 12 + wind * 8, 36 + 22 * wind + 4 * strike + rise];
    spine(m, [a, b, c], [5.2, 3.5, 4.2], [lining, armour]);
    m.rod(blend(b, c, 0.4), blend(b, c, 0.62), 4.86, 4.38, stitch);
    m.ball(c, 4.6, bone);
    for (let i = 0; i < 4; i++) {
      const u = (i - 1.5) * 2.0;
      spine(
        m,
        [vadd(c, [u, 2, -1]), vadd(c, [u * 1.58, 6, -5 + 8 * wind]), vadd(c, [u * 0.97, 5, -10 + 12 * wind])],
        [1.4, 1, 0.15],
        [bone, coal],
        5,
      );
    }
    const arc = sin(1.85 * t + s);
    const d = [s * 17, 1, 66],
      e = [s * 39, 5, 70 + 9 * wind + arc * 3],
      f = [s * (57 + 6 * arc), 7, 50 - 17 * strike + arc * 5];
    spine(m, [d, e, f], [4.5, 3, 2.4], [armour, bone]);
    m.ball(e, [5, 4, 4.5], stitch);
    shard(m, e, [s * 46, 10, e[2] + 11], 4.4, armour, stitch);
    const outer = [s * 61, 7, f[2] - 14],
      tip = [s * 46, 12, f[2] - 30];
    const inner = [s * 54, 10, f[2] - 13];
    m.tri(f, outer, inner, garnet);
    m.tri(inner, outer, tip, stitch);
    spine(m, [f, inner, tip], [2.5, 1.5, 0.12], ivory);
    // A rib cage and exposed pulsing jewel.
    for (let k = 0; k < 5; k++) {
      const x = 16 - 1.36 * k,
        z = 64 - k * 4.56 + rise;
      spine(
        m,
        [
          [s * x, 0, z],
          [s * (x - 1.2), 8, z - 1],
          [s * (5 + k * 0.72), 12.5 - k * 0.45, z - 5.1],
        ],
        [1.98, 1.49, 0.14],
        k === 0 ? stitch : bone,
      );
    }
    const shoulder = [s * 18, 0, 65 + rise];
    m.ball(shoulder, [7, 7, 7], armour);
    for (let k = 0; k < 3; k++) {
      const root = vadd(shoulder, [s * k * 2, 1, 4 - k * 1.6]),
        bite = [s * (19 + k * 7), -1, 80 - k * 4 + rise];
      shard(m, root, bite, 3.5, stitch, bronze, 0.5);
    }
    shield(m, s * 18, 5, 64 + rise, 6, 10, armour, stitch, ember, true);
  }
  m.ball([0, 11, 53 + rise], [5.7 * pulse, 3.8 * pulse, 7.85 * pulse], garnet);
  m.ball([0, 13, 53 + rise], [4.15 * pulse, 3.53 * pulse, 6.63 * pulse], '!ff3d4f');
  for (const s of sides) {
    spine(
      m,
      [
        [s * 2, 15, 44 + rise],
        [s * 6, 14, 53 + rise],
        [s * 5.6, 13, 59 + rise],
        [0, 12, 62 + rise],
      ],
      [0.35, 0.96, 0.88, 0.24],
      stitch,
    );
    for (let j = 0; j < 3; j++) {
      m.rod([s * 8, 6.6, 43 + j * 1.7], [0, 8, 40 + j * 1.7], 1, 1, j === 1 ? coal : bronze, 5);
    }
    shard(m, [s * 5, 6, 39], [s * (9 + 3 * beat), 4, 21 - 3 * s], 3.4, coal, bronze);
  }
  m.rod([0, 16.7, 57 + rise], [0, 17.4, 50 + rise], 1.66, 0.1, sun);
  m.ball([0, 0, head - 9], [6, 5, 9], lining);
  m.ball([0, 3, head], [8, 7, 10], armour);
  // Forked gilded horns and the hanging nose of the funerary mask.
  for (const s of sides) {
    spine(
      m,
      [
        [s * 5, 2, head + 4],
        [s * 12, 1, head + 10],
        [s * 15, -1, head + 18],
        [s * 11, -3, head + 26],
      ],
      [3.7, 3.4, 1.95, 0.1],
      [bronze, stitch, ivory],
    );
    spine(
      m,
      [
        [s * 11, 1, head + 8],
        [s * 18, -2, head + 11],
        [s * 21, 1, head + 17],
      ],
      [2.2, 1.5, 0.14],
      stitch,
    );
    m.tri([0, 11, head + 3], [s * 10, 5, head + 10], [s * 7, 9, head + 1], stitch);
    m.tri([s * 8, 5, head + 6], [s * 5.9, 10, head - 2], [s * 3.3, 10, head - 12], bone);
    m.rod([s * 2, 10.7, head - 0.6], [s * 6.4, 9, head + 0.8], 1.03, 0.56, sun, 6);
  }
  spine(
    m,
    [
      [0, 5, head + 19],
      [0, 10, head + 5],
      [0, 12, head - 10],
    ],
    [0.1, 2.64, 0.1],
    stitch,
  );
  sigil(m, [0, -8, head + 1], 21, stitch, 0.78, t * 0.5);
  for (let j = 1; j < 6; j++) {
    const a = (j * PI) / 6,
      q = 23 + sin(j * 5 + t * 3);
    m.ball([cos(a) * q, -8, head + sin(a) * q], 1.32, ember, 6, 4);
  }
}
function apotheosis(m, p) {
  const { t, wind = 0, strike = 0, unfold = 1, flinch = 0, focus = 0, rayAngle = 0 } = p;
  const beat = sin(t * 3),
    wave = sin(t * 1.75),
    k = 0.51 + 0.49 * unfold;
  const heart = 55 + beat * 1.76 + flinch,
    stem = [0, -4, heart];
  // The two wings rupture into four hooked fans, all rooted behind the central eye.
  for (const s of sides) {
    const root = [s * 22, -14, heart];
    for (let j = 0; j < 8; j++) {
      const radius = (63 + 25 * sin(j * 0.47 + 1.6) + sin(t * 3 + j) * 5) * k;
      const tip = [s * (radius + 13 * wind), -13 + 13 * wave, heart + 46 - 12 * j - 8 * strike + 3 * sin(t * 4 + j)];
      const knee = vadd(blend(root, tip, 0.55), [7 * s, -2, 6]);
      shard(m, vadd(root, [0, 0, 16 - 4 * j]), tip, 8.8, j % 2 ? wine : garnet, scarlet, 1.47);
      spine(m, [root, knee, tip], [3.3, 2.5, 0.1], [coal, j % 3 ? bone : gold]);
    }
    for (let i = 0; i < 5; i++) {
      const a = i * 1.3 + wave * 0.22,
        x = (60 + 9 * sin(a * 2)) * s * k;
      const tip = tentacle(m, t + i, s, [s * 12, -9, heart], [x, -2 + cos(a) * 20, heart + 44 * sin(a)], 5, coal, 12, 11);
      m.ball(tip, 3.4, garnet, 7, 4);
      m.ball(vadd(tip, [0, 3, 0]), 1.62, ember, 6, 4);
    }
  }
  for (let i = 0; i < 2; i++) sigil(m, [0, -9, heart], (36 + 7 * i) * k, i ? gold : bronze, 1 + i * 0.35, t * 0.32, 32);
  for (let i = 0; i < 16; i++) {
    const a = (i * PI) / 8 + t * 0.3;
    const pt = [42 * k * cos(a), -5, heart + 42 * k * sin(a)];
    m.ball(pt, 2.12, gold, 7, 4);
    shard(m, pt, [52 * k * cos(a), -5, heart + 52 * k * sin(a)], 2.2, ivory, gold, a + PI / 2);
  }
  const radius = 24 + 3 * wind;
  m.ball(stem, [radius * 1.31, 18, radius], wine, 24);
  for (const s of sides)
    for (let j = 0; j < 8; j++) {
      const angle = (j - 3.5) * 0.35;
      const x = sin(angle),
        z = s * cos(angle);
      const base = [x * 27, 7, heart + z * (12 + wind * 4)];
      const joint = [x * 33, 6, heart + z * 26];
      const tip = [x * 38 - 6 * cos(angle), 1, heart + z * (39 + 4 * beat)];
      spine(m, [base, joint, tip], [5, 3, 0.05], [garnet, j % 2 ? gold : bone]);
      shard(m, base, tip, 4.4, coal, scarlet, angle);
    }
  // Eye is built from a convex wet iris and two sliding rows of armoured lids.
  const blink = 1 - max(0, sin(t * 3.1)) ** 49 * 0.77 * (1 - focus);
  const aperture = blink * (0.83 + wind * 0.19 + strike * 0.11);
  m.ball([0, 11, heart], [26, 10, 16 * aperture], 'sce4140', 22);
  for (let i = 0; i < 24; i++) {
    const a = (i * PI) / 12;
    const b = vadd([0, 14, heart], [23 * cos(a), 0, 13 * aperture * sin(a)]);
    const c = vadd([0, 19, heart], [14 * cos(a), 0, 9 * aperture * sin(a)]);
    m.rod(b, c, 0.6, 0.31, i % 3 ? '!ff5634' : '!ff9c54', 4);
  }

  // Lock the iris to the sweeping, three-pronged side of Fractured Ray.
  const iris = [
    sin(2.1 * t) * 4 * (1 - focus) + 7 * focus * cos(rayAngle),
    19,
    heart + cos(t) * 2 * (1 - focus) - 4 * focus * sin(rayAngle),
  ];
  m.ball(iris, [13, 6, 14 * aperture], garnet, 17);
  m.ball(vadd(iris, [0, 4, 0]), [10, 3, 11 * aperture], ember, 17);
  m.ball(vadd(iris, [0, 5, 0]), [6.4, 2.38, 9 * aperture], sun, 15);
  m.ball(vadd(iris, [0, 7, 0]), [2.61 + wind * 1.35, 1.19, 10.5 * aperture], black, 12);
  m.ball(vadd(iris, [2.8, 8, 4 * aperture]), 1.55, '!fffced', 6);
  for (const s of sides) {
    const edge = Array.from({ length: 13 }, (_, i) => {
      const a = ((i - 6) * PI) / 12;
      return [26 * cos(a + PI * 0.5), 17 - 6 * sin(a) ** 2, heart + s * 16 * aperture * cos(a)];
    });
    for (let i = 1; i < edge.length; i++) {
      m.rod(edge[i - 1], edge[i], 1.4, 1.4, gold, 6);
    }
    m.surface(
      [
        edge,
        edge.map(([x, y, z]) => [x * 1.16, y - 2, heart + s * 19 * max(0.42, 1 - (x / 32) ** 2)]),
        edge.map(([x, y, z]) => [x * 1.12, y - 10, heart + s * 22]),
      ],
      (i) => (i ? coal : garnet),
      false,
    );
  }
}
// Reflections inherit the mask, clasp and horns of Amathis. A folded wing silhouette keeps packs of twelve readable.
function mirror(m, p) {
  const t = p.t,
    spread = sin(t * 3.42) * 0.46 + 0.54,
    opening = 4 + 12 * spread;
  const rose = 'mba5e7c',
    steel = 'pbd9a9e',
    quartz = 'bfff3dc';
  const k = 1.1 * sin(t * 4.1);
  for (const s of sides) {
    const shoulder = [s * 10, -1, 33 + k],
      wrist = [s * (15 + opening * 0.41), -5 + spread * 7, 45 + spread * 3],
      tip = [s * (21 + opening * 0.94), -5, 35 + spread * 20];
    const bottom = [s * 11, -2, 13 + k];
    const edge = [s * (18 + opening), 3, 18 + spread * 12];
    m.tri(shoulder, wrist, tip, steel);
    m.tri(wrist, tip, edge, rose);
    m.tri(edge, bottom, wrist, 'c6a1f42');
    m.tri(wrist, shoulder, bottom, rose);
    spine(m, [shoulder, wrist, tip], [2, 1.52, 0.08], quartz, 5);
    m.rod(wrist, edge, 1.57, 0.1, steel, 5);
    m.rod(wrist, bottom, 1.16, 0.1, gold, 5);
    spine(
      m,
      [
        [s * 4, 4, 43],
        [s * 9, 2, 50],
        [s * 8, 0, 59],
      ],
      [2.2, 1.95, 0.1],
      ivory,
      6,
    );
    shard(m, [s * 5, 0, 23], [s * (5 + spread * 5), 4, 2 + 6 * sin(t * 3 + s)], 3.6, rose, bronze);
  }
  shield(m, 0, 0.5, 32, 12, 25, coal, steel, ember, false);
  m.ball([0, 6, 41], [7.2, 5, 7.9], black);
  for (const s of sides) {
    m.tri([0, 11, 42], [s * 8, 7, 49], [s * 6, 9, 39], ivory);
    m.rod([s * 1, 10.5, 40], [s * 5, 10.5, 41.3], 0.96, 0.64, sun, 4);
  }
  m.rod([0, 9, 51], [0, 12, 36], 1.1, 0.1, gold, 4);
  m.ball([0, 6, 26 + k], [4, 2.6, 6], rose, 7, 4);
  m.ball([0, 8, 26 + k], [2.65, 1.94, 4], ember, 6, 4);
  m.rod([0, 4, 20], [0, 4, 0], 3.7, 0.1, steel, 6);
}

export const winterRigs = {
  amathis,
  bloodMirror: mirror,
  redApotheosis: apotheosis,
  rimeMother: (m, p) => bear(m, p, 'mother'),
  rimeFrost: (m, p) => bear(m, p, 'frost'),
  rimeFury: (m, p) => bear(m, p, 'fury'),
  rimeGhost: (m, p) => bear(m, p, 'ghost'),
  rimeAncient: (m, p) => bear(m, p, 'ancient'),
};
