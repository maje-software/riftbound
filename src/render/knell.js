// The Black Court. Riveted leather, scalloped plate and split banners follow the root and wrist motion.
const { PI, sin, cos, max } = Math,
  pair = [-1, 1],
  tau = 2 * PI;
const mail = 'm47526a',
  night = 'm24253b',
  bright = 'p9fb4c5',
  bone = 'bf6e3bb',
  iron = 'm363951',
  edge = 'pf6c174',
  bronze = 'ma5764c',
  coal = 'g191627',
  ash = 'g574453',
  ice = '!83efff',
  dark = 'c171632';
const point = (m, a, b, c, w, col, tip) => {
  m.rod(a, b, w, w * 0.72, col, 7);
  m.rod(b, c, w * 0.74, 0.03, tip || col, 7);
};
function stack(m, layers, col, dx = 0, dy = 0, n = 14) {
  m.surface(
    layers.map(([z, w, d, x = 0, y = 0]) =>
      Array.from({ length: n }, (_, i) => [dx + x + w * cos((tau * i) / n), dy + y + d * sin((tau * i) / n), z]),
    ),
    col,
  );
}
function stone(m, x, y, z, w, h, col, trim = edge) {
  m.ball([x, y, z], [w * 1.14, 1, h * 1.06], trim, 6, 4);
  const a = [x, y + 2.3, z],
    v = [
      [x, y, z + h],
      [x - w, y, z],
      [x, y, z - h],
      [x + w, y, z],
    ];
  for (let i = 0; i < 4; i++) m.tri(a, v[(i + 1) % 4], v[i], col);
}
function weapon(m, X, Y, Z, length, reach, gold, light) {
  // An asymmetric curved falchion. The edge, ridge and fuller meet at a single point.
  const v = (dx, dz, h = 0) => [X + cos(reach) * dx + sin(reach) * dz, Y + h, Z + cos(reach) * dz - sin(reach) * dx];
  const edgeA = [],
    edgeB = [],
    core = [],
    back = [];
  for (const [h, r, q] of [
    [0.02, 3, 0],
    [0.13, 5, 0],
    [0.21, 3, 0],
    [0.63, 3, 0.5],
    [0.83, 4, 1.6],
    [1, 0.06, 6],
  ]) {
    edgeA.push(v(q - r, h * length));
    edgeB.push(v(q + r, h * length));
    core.push(v(q, h * length, 1.6));
    back.push(v(q + r * 0.63, h * length, 0.8));
  }
  m.surface([edgeA, core, back, edgeB], (i, j) => [mail, iron, bright][i], false);
  m.rod(v(0, -12), v(0, 1), 1.26, 1.4, 'l522a31');
  m.ball(v(0, -12), 2.3, gold);
  for (const s of pair) point(m, v(0, 0), v(s * 6, -1), v(s * 10, 5), 1.8, gold);
  m.ball(v(0, 0, 1.6), 2.9, bronze);
  m.ball(v(0, 0, 3), 1.68, light);
  m.rod(v(0, 5, 1.78), v(1, length * 0.7, 1.67), 0.61, 0.1, light);
}
export function soldier(m, p, order) {
  const { t, wind: w, strike: b, flinch: f } = p;
  const stalk = order === 'watch',
    bow = order === 'arbalist' || order === 'archer',
    death = order === 'knight',
    gaoler = order === 'gaoler',
    shade = order === 'reaper',
    green = stalk || order === 'archer';
  const plate = green ? 'm496457' : death ? 'm354a69' : gaoler ? 'm6e4942' : shade ? 'm625259' : 'm887c78';
  const gold = green ? 'pc8995f' : death ? 'pbbc9d6' : edge;
  const cloth = green ? 'c36593b' : death ? 'c531832' : gaoler ? 'c603020' : shade ? 'c3b293d' : 'c852238';
  const hot = green ? '!b7fd82' : death ? (p.rage ? '!ff4050' : ice) : shade ? '!ffb337' : gaoler ? '!ff5930' : '!fee5a6';
  const stride = p.step * 1.3,
    speed = Math.hypot(p.lift, stride),
    breath = sin(t * 2.85);
  const z = 36 + 1.7 * speed - 3 * b - 4 * w - 1.5 * f + breath * 0.64;
  const sx = 2.8 * stride + 5.3 * b - 2 * w - 4 * f,
    ky = gaoler ? 1.29 : death ? 1.16 : 0.92;
  const v = (x, y, h) => [sx + x * ky, y, z + h];
  // A segmented cloak, swept outwards at release. Individual tails turn with the gait.
  const cape = [];
  for (let j = 0; j <= 6; j++) {
    const r = j / 6;
    cape.push(
      Array.from({ length: 15 }, (_, i) => {
        const u = (i - 7) / 7;
        const drag = 1.5 + 7 * speed + 6 * b + 4 * w;
        return v(
          u * (12 + 10 * r) + r * (sin(u * 3 + t * 2) * 3.2 - drag),
          -6 - r * 8 + 2.5 * sin(14 * u + r * 3 + t * 2) - r * drag * 0.42,
          22 - r * (shade || death ? 52 : 40) + r * r * (4 * abs(u) + 2 * sin(i * 3 + t * 3) + 0.16 * drag),
        );
      }),
    );
  }
  m.surface(cape, (i, j) => (j === 0 || j === 13 ? bronze : j % 4 === 1 ? dark : cloth), false);
  for (const s of pair) {
    const up = max(0, s * p.lift) * 8;
    const hip = v(s * 6, 0, -3),
      knee = [s * (7 + 3 * w) + sx * 0.55, 3 + s * stride * 6, 18 + up - 3 * w],
      foot = [s * (9 + 4 * w) + stride * 3, s * stride * 10, 5 + up];
    m.rod(hip, knee, 5.9 * ky, 4.1, 'l493743');
    m.rod(knee, foot, 5.1, 3.6, plate);
    m.ball(knee, [5.4, 5.6, 6.1], iron);
    m.ball([knee[0], knee[1] + 4, knee[2]], [4.6, 2.7, 5.3], plate);
    m.ball([foot[0] + 1, foot[1] + 2, foot[2]], [4.9, 7, 4.5], night);
    m.ball([foot[0] + 1, foot[1] + 6, foot[2] - 1], [4.7, 5.2, 3.1], plate);
    for (let i = 0; i < 3; i++) {
      const h = 1 - i * 4;
      m.rod(v(9 * s, 0, h + 3), v(11 * s, 0, h - 2), 5 * ky, 6 * ky, i % 2 ? iron : plate);
      m.rod(v(11 * s, 0, h - 2), v(11 * s, 0, h - 2.65), 6 * ky, 6 * ky, gold);
    }
  }
  const width = ky;
  stack(
    m,
    [
      [1, 9 * width, 8],
      [9, 11 * width, 8],
      [17, 15 * width, 10],
      [22, 14 * width, 9],
      [25, 6 * width, 6],
    ].map(([a, ...rest]) => [a + z, ...rest]),
    plate,
    sx,
  );
  m.rod(v(0, 0, -1), v(0, 0, 4), 11 * ky, 10 * ky, 'l392733');
  stone(m, sx, 10, z + 2, 3.5, 3.5, hot, bronze);
  for (let i = 0; i < 3; i++)
    for (const s of pair) m.rod(v(0, 10, 10 + 4 * i), v(s * 11, 6, 14 + 4 * i), 0.94, 0.49, i === 2 ? gold : iron);
  stone(m, sx, 11, z + 18, 3.1, 4.7, hot, gold);
  // Each weapon has its own grip trajectory. The arm lengths close at the elbow, even at full reach.
  const strike = bow ? 0 : b;
  for (const s of pair) {
    const head = v(15 * s, 0, 20 - 2 * s * w);
    let hand = v(20 * s + 5 * s * w, 8 + s * stride * 5, 2 + 2 * breath + 4 * s * stride);
    if (bow) hand = s === 1 ? v(31 - 4 * b, 10, 19 + 6 * w) : v(16 - 18 * w, 15, 18 + 10 * w);
    else if (s > 0) hand = v(23 + 7 * strike - 11 * w, 9 + strike * 12, 6 + 21 * w + 6 * strike);
    else if (gaoler) hand = v(-18 - 6 * w, 9, 9 + 17 * w);
    const elbow = [(head[0] + hand[0]) * 0.5 + s * 5, hand[1] * 0.24 - 4, (head[2] + hand[2]) * 0.5 - 5];
    m.rod(head, elbow, 5.6 * ky, 4.5, iron);
    m.rod(elbow, hand, 5.5, 3.8, plate);
    m.ball(hand, [4.8, 4, 4.5], night);
    m.ball(head, [9.2 * ky, 10, 7.9], plate);
    m.rod(v(15 * s, 0, 19), v(15 * s, 0, 21), 10 * ky, 10.3 * ky, gold);
    if (gaoler || death || shade)
      for (let j = 0; j < 3; j++) {
        const x = (14 + j * 3.2) * s;
        point(m, v(x, -2, 23), v(x + 3 * s, -2, 29 - j * 2), v(x + 8 * s, -4, 36 - j * 3), 2.58, j === 0 ? gold : mail, bone);
      }
    if (s === 1 && !bow && !gaoler && !stalk) weapon(m, ...hand, death ? 50 : 39, 0.36 - 0.66 * w + 1.14 * strike, gold, hot);
    if (s === 1 && (stalk || gaoler)) {
      const a = 0.14 - w * 0.34 + strike * 0.83;
      const tip = (q) => [hand[0] + q * sin(a), hand[1], hand[2] + q * cos(a)];
      m.rod(tip(-20), tip(44), 1.71, 1.38, 'w895338');
      if (gaoler) {
        m.rod(tip(24), tip(43), 9, 11, iron, 8);
        for (let j = 0; j < 4; j++) m.rod(tip(24 + j * 5), tip(25 + j * 5), 11.2, 11.2, j === 1 || j === 2 ? hot : bronze, 8);
        for (const d of pair) {
          let q = tip(37);
          m.rod(q, [q[0] + d * 18, 12, q[2]], 6.5, 3, mail);
        }
      } else {
        m.rod(tip(39), tip(58), 3.8, 0.16, bright, 5);
        m.ball(tip(39), 2.8, gold);
      }
    }
    if (s < 0 && !bow) {
      if (death || stalk) {
        const [x, y, h] = hand;
        for (let i = 0; i < 2; i++) {
          const k = i === 0 ? 1 : 0.85;
          const rim = [
            [0, 19],
            [-11, 13],
            [-11, 0],
            [-5, -10],
            [0, -16],
            [6, -10],
            [11, 0],
            [11, 13],
          ].map(([xx, zz]) => [x + k * xx, y + 3 + i, h + k * zz]);
          for (let j = 0; j < 8; j++) m.tri(rim[j], rim[(j + 1) % 8], [x, y + 8 + i, h], i ? plate : gold);
        }
        stone(m, x, y + 9, h + 1, 3.7, 9, hot, gold);
      } else {
        const [x, y, h] = hand;
        m.rod(hand, [x - 5, y, h + 10], 1.3, 0.9, gold);
        m.ball([x - 6, y, h + 14], [6, 6, 8], hot);
        for (let j = 0; j < 7; j++)
          m.rod([x - 6 + 6 * cos(j), y + 6 * sin(j), h + 8], [x - 6 + 5 * cos(j), y + 5 * sin(j), h + 20], 0.76, 0.69, iron);
      }
    }
  }
  if (bow) {
    const base = v(31 - 4 * b, 10, 19 + 6 * w),
      end = v(15 - 17 * w, 15, 18 + 10 * w);
    for (const s of pair) {
      const tip = [base[0] - 11 - 4 * w, base[1], base[2] + s * (27 - 3 * w)];
      const elbow = [base[0] - 4, base[1], base[2] + s * 18];
      m.rod(base, elbow, 2.2, 1.85, bronze);
      m.rod(elbow, tip, 1.8, 0.66, gold);
      m.rod(tip, end, 0.32, 0.32, bone, 4);
    }
    if (b < 0.1) {
      m.rod(end, [base[0] + 12, 10, base[2]], 0.65, 0.39, bright);
      m.rod([base[0] + 10, 10, base[2]], [base[0] + 17, 10, base[2]], 1.6, 0.05, hot);
    }
  }
  m.ball(v(0, 0, 31), [10.2, 9.8, 11.3], shade || bow ? cloth : iron);
  m.ball(v(1, 5, 29), [8.2, 7, 8.6], shade ? bone : coal);
  if (!shade)
    stack(
      m,
      [
        [z + 32, 11.2, 11.9],
        [z + 38, 10.7, 10.2],
        [z + 43, 0.51, 1],
      ],
      plate,
      sx,
    );
  m.rod(v(0, 0, 32), v(0, 0, 33.4), 11.9, 11.7, gold);
  for (const s of pair) {
    m.rod(v(1 + s, 12.5, 29.8), v(1 + 6 * s, 10.3, 31), 1.07, 1.43, hot);
    m.rod(v(2 * s, 12, 23), v(6 * s, 9.8, 31), 1.11, 2, mail);
    if (death || gaoler || green)
      point(m, v(7 * s, 0, 35), v(12 * s, 0, 40), v(14 * s, -6, 51), 3.14, gold, death ? bright : bone);
  }
  m.rod(v(0, 12.4, 34), v(1, 13, 26), 2.2, 0.45, gold, 5);
  if (death || shade) {
    for (let i = -2; i <= 2; i++) point(m, v(i * 3, 4, 36), v(i * 3.6, 3, 42), v(i * 4.6, 1, 52 - abs(i) * 3), 1.87, iron, gold);
    stone(m, sx, 11, z + 37, 2.2, 3.7, hot, gold);
  }
}
const abs = Math.abs;
