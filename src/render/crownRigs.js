// Lit, articulated bosses of the Sunken Crown. All positions are local, with the soles at Z=0.
const { sin, cos, PI, abs, max, min } = Math,
  tau = 2 * PI,
  pair = [-1, 1];
const onyx = 'm202131',
  mail = 'm435769',
  steel = 'm819ba3',
  silver = 'pc8d2cd',
  gold = 'pdbae64',
  bronze = 'm996747',
  dark = 'l211925',
  leather = 'l683c35',
  teal = 'm2e6e73',
  sea = '!54f6d2',
  foam = '!d4fff8',
  amber = '!ffc468',
  bone = 'be4d2a6',
  ash = 'b8b8ba9',
  violet = '!d693ff',
  coral = 'be86143',
  shell = 'm963a35',
  wine = 'c5c193d',
  reef = '!ff916a';
function circle(n, fn) {
  return Array.from({ length: n }, (_, k) => fn((k * tau) / n, k));
}
function drape(m, rows, dye, n = 14) {
  m.surface(
    rows.map(([z, x, y, rx, ry, flute = 0]) =>
      circle(n, (a, k) => [x + cos(a) * (rx + (k % 2) * flute), y + sin(a) * (ry + (k % 2) * flute), z]),
    ),
    dye,
  );
}
// Ridged, folded lamella with a polished spine and darker return faces.
function leaf(m, A, B, w, c, trim = gold, side = 1) {
  const [a, b, z] = A,
    [x, y, h] = B,
    s = Math.hypot(x - a, h - z) || 1,
    dx = (w * (h - z)) / s,
    dz = (w * (a - x)) / s;
  const M = [a * 0.57 + x * 0.43, b * 0.57 + y * 0.43, z * 0.57 + h * 0.43];
  const L = [M[0] + dx, M[1], M[2] + dz],
    R = [M[0] - dx, M[1], M[2] - dz],
    F = [M[0], M[1] + w * 0.54, M[2]];
  m.tri(A, L, F, c);
  m.tri(L, F, B, c);
  m.tri(A, R, F, trim);
  m.tri(F, R, B, c);
  m.tri(A, side > 0 ? L : R, B, c);
}
function band(m, x, y, z, w, h, d, c) {
  m.rod([x, y, z], [x, y, z + h], w, d, c, 12);
}
function cable(m, points, w, end, c) {
  const step = (end - w) / (points.length - 1);
  for (let i = 1; i < points.length; i++) m.rod(points[i - 1], points[i], w + step * (i - 1), w + step * i, c, 6);
}
function eye(m, x, y, z, r, k, c = sea) {
  m.ball([x, y, z], [r, r * 0.39, r * k], onyx);
  m.ball([x, y + r * 0.17, z], [r * 0.74, r * 0.38, r * 0.76 * k], c);
}
function legs(m, p, b, h, c = mail, edge = bronze) {
  for (const s of pair) {
    const lift = max(0, s * p.lift) * 7,
      x = s * b;
    const knee = [x, 4 + s * p.step * 6 + h * 0.27, 20 + lift * 0.67 - h * 0.19];
    const boot = [x * 1.09, s * p.step * 10, 6 + lift];
    m.rod([x * 0.64, 0, 36 - h], knee, b * 0.62, b * 0.56, dark);
    m.rod(knee, boot, b * 0.67, b * 0.49, c);
    m.ball(knee, [b * 0.72, b * 0.68, b * 0.76], edge);
    const [u, v, z] = knee;
    leaf(m, [u, v + b * 0.56, z - b * 0.69], [u, v + b * 0.52, z + b * 0.85], b * 0.64, c, edge);
    m.rod([u, v + b * 0.32, z + b * 0.38], [u + s * b * 0.82, v, z + b * 0.79], 1.5, 0.2, edge);
    m.ball([boot[0], boot[1] + 3, 4 + lift], [b * 0.71, b * 1.05, 5.5], c);
    m.rod([boot[0] - b * 0.62, boot[1] + b * 0.8, 4 + lift], [boot[0] + b * 0.62, boot[1] + b * 0.8, 4 + lift], 1.7, 1.7, edge);
    band(m, boot[0], boot[1], boot[2] + 1, b * 0.6, 2, b * 0.6, edge);
  }
}
// Varric's siege shield has a rib of bronze, with an anchor cast into it in relief.
function anchorShield(m, x, y, z, roll) {
  const C = cos(roll),
    S = sin(roll),
    V = (u, d, h) => [x + C * u - S * h, y + d - h * 0.12, z + S * u + C * h];
  const profile = [
    [-22, 19],
    [-19, 27],
    [0, 35],
    [19, 27],
    [22, 19],
    [19, -11],
    [0, -32],
    [-19, -11],
  ];
  for (let i = 0; i < 8; i++) {
    const point = (j, k, d) => V(profile[j % 8][0] * k, d, profile[j % 8][1] * k);
    m.face([point(i, 1, 0), point(i + 1, 1, 0), point(i + 1, 1, 3), point(i, 1, 3)], bronze);
    m.face([point(i, 1, 3), point(i + 1, 1, 3), point(i + 1, 0.82, 4.5), point(i, 0.82, 4.5)], gold);
    m.tri(V(0, 7, 0), point(i, 0.82, 4.5), point(i + 1, 0.82, 4.5), i % 2 ? teal : mail);
    m.ball(point(i, 0.92, 4.4), 1.42, bronze, 6, 3);
  }
  const T = V(0, 9, -13);
  m.rod(V(0, 8, 15), T, 2.15, 2.4, gold);
  m.rod(V(-7, 8, 8), V(7, 8, 8), 1.65, 1.65, gold);
  eye(m, x - S * 14, y + 7, z + C * 14, 4.7, 1, amber);
  for (const s of pair) {
    m.rod(T, V(10 * s, 8, -6), 2.8, 1.8, gold);
    m.tri(V(5 * s, 8, -4), V(13 * s, 8, 2), V(11 * s, 8, -9), gold);
  }
}
function varric(m, p) {
  const { t, wind: w, strike: k, flinch: f, step } = p,
    bend = 5 * w + 3 * abs(p.lift) + 1.5 * k;
  const z = 52 - bend + sin(t * 2.8) * 1.1,
    lean = 4 * w + 5 * k - 4 * f;
  legs(m, p, 13, bend, mail, gold);
  drape(
    m,
    [
      [z - 27, 0, 0, 19, 14],
      [z - 13, 0, 0, 14, 12],
      [z + 9, 0, lean, 26, 17],
      [z + 16, 0, lean, 15, 14],
    ],
    (i, j) => (i === 0 ? leather : j % 3 ? mail : teal),
  );
  band(m, 0, lean, z + 8, 20, 4, 19, bronze);
  for (let j = 0; j < 3; j++) {
    const zo = z - 19 + j * 4;
    band(m, 0, 1, zo, 17 + j, 2.4, 16 + j, j === 0 ? bronze : mail);
  }
  eye(m, 0, 18, z - 8, 5, 1, amber);
  band(m, 0, lean, z + 12, 19, 1.9, 18, gold);
  for (const s of pair) {
    // Compressed air flasks, bronze clamps and the lead tubes of his diving suit.
    const x = 16 * s;
    band(m, x, -16, z - 13, 7, 36, 6.4, teal);
    band(m, x, -16, z + 22, 6.4, 3, 4.7, gold);
    band(m, x, -16, z + 25, 3, 6, 2, bronze);
    cable(
      m,
      [
        [x, -16, z + 30],
        [20 * s, -9, z + 34],
        [20 * s, 2, z + 31],
        [11 * s, lean + 4, z + 21],
      ],
      2.1,
      2.1,
      bronze,
    );
    m.ball([s * 23, lean, z + 4], [14, 14, 14], mail);
    for (let j = 0; j < 3; j++) {
      const x = 19 + j * 5;
      leaf(m, [s * x, lean + 14, z], [s * (x + 4), lean + 1, z + 17 - 2 * j], 4, teal, bronze);
    }
    band(m, s * 23, lean, z + 3, 15, 3, 14, gold);
    band(m, s * 23, lean, z + 6, 14, 5, 9, teal);
    for (const a of [-0.6, 0, 0.6]) m.ball([23 * s + sin(a) * 12, lean + cos(a) * 12, z + 9], 1.43, gold, 6, 4);
    leaf(m, [0, lean + 17, z - 8], [s * 21, lean + 13, z + 9], 5, steel, gold);
  }
  const helmZ = z + 23,
    helmY = lean + 2;
  m.ball([0, helmY, helmZ], [15, 15, 14], bronze);
  for (const s of pair) m.rod([s * 13, helmY, helmZ], [s * 17, helmY, helmZ], 6.8, 6.1, gold);
  for (const [d, r, c] of [
    [10, 12.5, gold],
    [12.4, 11.5, onyx],
    [13, 9.6, '!ffad40'],
  ])
    m.rod([0, helmY + d, helmZ], [0, helmY + d + 2.1, helmZ], r, r, c, 16);
  for (const [u, v] of circle(8, (a) => [11.6 * cos(a), 11.6 * sin(a)])) m.ball([u, helmY + 12.65, helmZ + v], 1.1, steel, 5, 3);
  for (const x of [-6, -2, 2, 6]) m.rod([x, helmY + 15.6, helmZ - 9], [x, helmY + 15.6, helmZ + 9], 0.89, 0.89, bronze);
  m.rod([-11, helmY + 15.9, helmZ], [11, helmY + 15.9, helmZ], 0.85, 0.85, bronze);
  // Triple broadside. During recoil the barrels retract into their armour sleeves.
  const elbow = [33, 4, z - 11],
    pivot = [38, 14 - 6 * k, z - 6 + 13 * w - 8 * k + step * 3];
  m.rod([23, 0, z], elbow, 10, 9, leather);
  m.rod(elbow, pivot, 9, 12, mail);
  const turn = 0.3 * t + w * 0.94;
  for (let i = 0; i < 3; i++) {
    const a = (tau * i) / 3 + turn,
      off = cos(a) * 8,
      high = sin(a) * 8;
    const point = (d) => [pivot[0] + off + d * 0.26, pivot[1] + d, pivot[2] + high + d * (0.1 + 0.2 * w)];
    const length = 29 - 9 * k;
    m.rod(point(-6), point(length), 6.9, 6.7, steel);
    m.rod(point(3), point(7), 7.5, 7.6, bronze);
    m.rod(point(length - 6), point(length), 7.6, 7.5, gold);
    m.rod(point(length), point(length + 1), 5.5, 5.3, w > 0.55 || k > 0.15 ? amber : onyx);
    m.rod(point(length + 1), point(length + 1.31), 3.6, 3.6, w > 0.5 ? foam : bronze);
    m.rod(point(length + 1.31), point(length + 1.52), 2.8, 2.8, w > 0.25 ? amber : onyx);
  }
  anchorShield(m, -31 + 6 * w, 24 + 4 * k, 37 + 6 * w - 5 * k - step * 3, 0.15 + 0.31 * w - 0.23 * k);
}
// The Sister hangs from three gyres. The cast pulls her train upwards and opens two opposing lanterns.
function gyreSister(m, p) {
  const { t, wind: w, strike: k, flinch: f } = p;
  const z = 54 + 5 * sin(t * 2.6) + 6 * w - 6 * k;
  const bend = 7 * sin(1.9 * t) - 6 * f;
  for (let i = 0; i < 8; i++) {
    const a = (i * tau) / 8 + t * 0.65,
      r = 17 + 6 * sin(i + t * 2);
    const tail = Array.from({ length: 7 }, (_, j) => {
      const u = j / 6,
        v = a + 1.64 * u + sin(4 * u + t * 2 + i) * 0.29,
        d = (r + 25 * u) * u;
      return [cos(v) * d + bend * u, sin(v) * d, z - 4 - 41 * u + 8 * u * sin(2.3 * t + i) + 6 * u * w];
    });
    m.surface(
      tail.map(([x, y, h], i) => [
        [x - 4 + i * 0.59, y, h],
        [x, y + 2, h],
        [x + 4 - i * 0.59, y, h],
      ]),
      i % 2 ? 'c21777e' : 'c284465',
      false,
    );
    if (i % 2 === 0) cable(m, tail, 0.87, 0.23, sea);
  }
  drape(
    m,
    [
      [z - 24, bend * 0.6, -3, 20, 17, 2],
      [z - 6, 0, 0, 9, 8],
      [z - 3, 0, 0, 7, 7],
      [z + 9, 0, 0, 12, 9],
      [z + 14, 0, 0, 4, 5],
    ],
    (i, j) => (i === 1 ? gold : j % 3 ? teal : mail),
  );
  // Halo blades travel at the rate of the raid's rotating beam.
  const a = t * 1.27 * (p.action === 1 ? -1 : 1);
  for (let j = 0; j < 12; j++) {
    const arc = a + (j * tau) / 12;
    const at = (delta, r) => [r * cos(arc + delta), -16 + r * 0.47 * sin(arc + delta), z - 4 + r * 0.79 * sin(arc + delta)];
    m.rod(at(-0.25, 48), at(0.25, 48), 1.25, 1.25, j % 3 === 0 ? sea : gold);
    leaf(m, at(-0.12, 43), at(0.21, 49 + w * 5), 3.8, teal, silver);
  }
  for (const s of pair) {
    const hand = [s * (33 + 12 * w - 6 * k), 12, z - 2 + 8 * sin(t * 2 + s) + w * 10 - k * 10];
    const elbow = [s * 25, 5, z - 9 + 6 * w - 5 * k];
    m.rod([s * 9, 0, z + 8], elbow, 4.7, 3.4, teal);
    m.rod(elbow, hand, 4.6, 2.3, gold);
    m.ball(hand, [3.6, 4, 3.5], bone);
    for (let j = 0; j < 3; j++) {
      leaf(m, [s * 2, 11, z - 6 - j * 7], [s * (17 - j * 2), 8, z - 15 - j * 9], 4.8, j % 2 ? silver : steel, gold);
    }
    leaf(m, [s * 7, 4, z + 4], [s * 25, -2, z + 22 + 4 * w], 6.5, steel, gold);
    const L = [hand[0] + s * 11, hand[1] + 4, hand[2] + 2];
    const [x, y, h] = L;
    m.ball(L, [5 + 1.7 * w, 6, 8], sea);
    for (const side of pair) leaf(m, [x + side * 3, y, h - 14 - w * 7], [x + side * 5, y, h + 16 + w * 4], 3, teal, gold);
    m.ball([x, y + 4, h], 4.3, foam);
    leaf(m, [s * 4, 1, z + 16], [s * 18, -7, z + 34], 4, steel, sea);
    for (let i = 0; i < 3; i++) {
      const start = [s * (5 + i), -5, z + 21],
        end = [s * (15 + i * 6 + 3 * sin(t + i)), -15, z - 14 - i * 3 + 8 * sin(t * 2 + i)];
      const mid = [end[0] * 0.84, -9, z + 10];
      cable(m, [start, mid, end], 4, 1, i === 0 ? sea : 'c6ad3cf');
    }
  }
  m.ball([0, 0, z + 20], [8, 7, 9], teal);
  m.ball([0, 5, z + 20], [6, 5, 8], onyx);
  for (const s of pair) {
    leaf(m, [s * 0.54, 10, z + 12], [s * 8, 9, z + 30], 4.3, silver, gold);
    m.rod([s * 1, 11, z + 19], [s * 6, 11, z + 21], 1.15, 0.56, sea);
  }
  leaf(m, [0, 10, z + 21], [0, 7, z + 38], 3.3, gold, sea);
  eye(m, 0, 9, z + 6, 4, 1.1, sea);
}
// Antler coral branches from the bejewelled carapace. The Regent either folds the claw shut or opens the crown.
function coralRegent(m, p) {
  const { t, step, wind: w, strike: k, flinch: f } = p,
    spread = p.action === 1 ? w : 0;
  const z = 47 + 1.8 * cos(t * 2.4) + 3 * w - 6 * k - 2 * abs(p.lift);
  const drift = -4 * f + sin(t * 2.4);
  for (const s of pair) {
    for (let i = 0; i < 3; i++) {
      const x = s * (15 + i * 6);
      const h = max(0, s * p.lift * (i % 2 ? -1 : 1)) * 6;
      const foot = [s * (31 + i * 9), 14 - i * 17 + s * step * 7, h];
      const knee = [x * 1.64 + s * 9, foot[1] - 4, z - 10 + i * 3 + h];
      m.rod([s * 10, 0, z - 17], knee, 7, 4, shell);
      m.rod(knee, foot, 6, 0.64, coral);
      m.ball(knee, [6.4, 6.7, 5.4], gold);
      leaf(m, knee, [knee[0] + s * 9, knee[1] + 1, knee[2] + 11], 4.8, shell, gold);
    }
    const X = (x, d, h) => [s * (x + spread * (h + 5) * 0.2), d, z + h + sin(3 * t + s)];
    // Asymmetric branches with pale tips. Every branch grows directly from the far shell.
    const large = [X(11, -9, 6), X(28, -13, 19), X(33, -15, 35), X(48, -11, 50)];
    cable(m, large, 6, 1.2, coral);
    cable(m, [large[2], X(27, -13, 41), X(25, -11, 50)], 3.7, 1, bone);
    cable(m, [large[1], X(46, -12, 28), X(51, -13, 40)], 4, 0.95, coral);
    cable(m, [X(46, -12, 28), X(58, -7, 31), X(67, -9, 44)], 3.4, 0.87, bone);
    m.ball(large[3], 2.8, reef, 6, 4);
    m.ball(X(67, -9, 44), 2.45, reef, 6, 4);
  }
  drape(
    m,
    [
      [z - 29, 0, 0, 22, 18, 5],
      [z - 24, 0, 0, 24, 19],
      [z - 15, 0, 0, 19, 14],
      [z + 8, 0, -1, 24, 17],
      [z + 15, 0, 0, 17, 13],
    ],
    (i, j) => (i === 0 ? bronze : j % 4 ? wine : shell),
  );
  for (let j = 0; j < 4; j++) {
    const v = z - 20 + j * 7,
      r = 17 + j * 2;
    for (const s of pair) leaf(m, [0, 19, v - 6], [s * r, 7, v + 6], 6.5, j % 2 ? coral : shell, gold);
  }
  for (const s of pair) {
    const h = z + 8 + s * step * 3;
    m.ball([s * 22, -1, h], [14, 15, 11], shell);
    for (let j = 0; j < 4; j++) {
      const high = h - 4 + j * 3;
      leaf(m, [s * 18, 14, high], [s * (37 + j), 4, high - 6 + j * 2], 3.35, shell, j === 3 ? coral : gold);
    }
    for (let j = 0; j < 4; j++)
      leaf(m, [s * (14 + 3 * j), 11, h - 2 * j], [s * (26 + 5 * j), -3, h + 18 - 4 * j], 5, shell, j % 2 ? coral : gold);
  }
  // Broad snapping claw.
  const fist = [-40 - 6 * w, 17, z - 12 + 14 * w - 9 * k];
  m.rod([-22, 0, z + 6], [-32, -1, z - 10], 8, 6, wine);
  m.rod([-32, -1, z - 10], fist, 8, 10, bronze);
  m.ball(fist, [13, 15, 12], shell);
  for (const s of pair) {
    const z = fist[2],
      a = [-48, 24, z + s * (9 + w * 4)],
      b = [-63, 27, z + s * (11 + w * 7)],
      c = [-76, 31, z + s * (2 + w * 11)];
    cable(m, [fist, a, b], 10, 6, coral);
    m.rod(b, c, 6, 0.3, bone);
    for (let j = 0; j < 3; j++) m.rod([-51 - 4 * j, 27, z + s * (8 + 6 * w)], [-51 - 4 * j, 29, z + s * (1 + 4 * w)], 2.5, 0.3, gold);
  }
  // Forked sceptre, always gripped at the same brass binding.
  const hand = [38 + 10 * k, 12, z - 9 + 8 * w - 8 * k],
    angle = 0.17 - 0.24 * w + 0.51 * k;
  m.rod([21, 0, z + 6], [31, 0, z - 14], 8, 5, shell);
  m.rod([31, 0, z - 14], hand, 7, 5, gold);
  m.ball(hand, 6, wine);
  const at = (x, h) => [hand[0] + x * cos(angle) + h * sin(angle), hand[1] + 2, hand[2] + h * cos(angle) - x * sin(angle)];
  m.rod(at(0, -31), at(0, 33), 2.1, 2.1, gold);
  for (const s of pair) {
    cable(m, [at(0, 23), at(s * 12, 34), at(s * 14, 47)], 3, 1, coral);
    leaf(m, at(s * 12, 33), at(s * 16, 52), 3.2, bone, gold);
  }
  leaf(m, at(0, 24), at(0, 59), 5, coral, gold);
  m.ball(at(0, 36), 3, reef);
  const head = z + 16;
  m.ball([drift, 7, head], [10, 10, 12], onyx);
  for (const s of pair) {
    leaf(m, [drift + s, 15, head - 10], [drift + s * 12, 11, head + 17], 6.2, bone, gold);
    m.rod([drift + s, 18, head - 1], [drift + s * 7, 18, head + 1], 1.36, 0.6, reef);
    leaf(m, [drift, 16, head + 3], [drift + s * 17, 7, head + 28], 5, shell, gold);
  }
  leaf(m, [drift, 17, head + 1], [drift, 13, head + 36], 5.4, gold, coral);
  eye(m, drift, 17, head + 10, 3, 1.7, reef);
  eye(m, 0, 20, z, 6, 1.26, amber);
}
// Nhal is a living tomb: a vertically blinking eye behind the split lids of the dead Regent's crown.
function nhal(m, p) {
  const { t, wind: w, strike: k, flinch: f } = p,
    darkShell = 'm40334e',
    skin = 's773661',
    edge = 'bdb9a96';
  const h = 46 + 3 * sin(t * 2.4) + 5 * w - 8 * k - 2 * f;
  const pupil = sin(t * 1.69) * 6;
  for (const s of pair)
    for (let j = 0; j < 4; j++) {
      const u = t * (2.78 + 0.13 * j) + j * 1.27 + s * 0.5,
        high = j > 1;
      const v = 7 * sin(u);
      const root = [s * (13 + 4 * j), -8 + j * 6, h - 19];
      const nodes = Array.from({ length: 13 }, (_, a) => {
        const q = a / 12,
          r = sin(q * PI),
          curl = q * q;
        const spread = 23 + 9 * j + 12 * k;
        const x = root[0] + s * (spread * q + 16 * r + 9 * curl * cos(u - 2.6 * q));
        const y = root[1] + (high ? -13 : 19) * q + 7 * sin(u + q * 4) * r;
        const z =
          root[2] * (1 - q) +
          (high ? 53 + 22 * (j - 2) + 14 * w : 9 + 13 * j + 8 * w) * q +
          v * q +
          r * ((high ? -28 : -13) + 9 * sin(u + 3 * q));
        return [x, y, z];
      });
      // Taper and curl continuously, a paler ripple runs down each arm.
      const rows = nodes.map(([x, y, z], i) => {
        const r = 9.6 - i * 0.72;
        const a = nodes[max(0, i - 1)],
          b = nodes[min(12, i + 1)];
        const u = Math.atan2(b[2] - a[2], b[0] - a[0]);
        return circle(8, (c) => [x + r * sin(u) * cos(c), y + r * sin(c), z - r * cos(u) * cos(c)]);
      });
      m.surface(rows, (i, k) => (k === 1 || k === 2 ? (i % 2 ? skin : 'saa5078') : darkShell));
      for (const j of [3, 5, 7, 9]) {
        const [x, y, z] = nodes[j],
          a = 9.6 - j * 0.72;
        m.ball([x, y + a, z], a * 0.43, edge, 5, 3);
      }
      const tip = nodes[12];
      m.rod(nodes[10], tip, 2.96, 0.31, bone);
      if (high) leaf(m, nodes[4], [nodes[4][0] + s * 11, nodes[4][1], nodes[4][2] + 18], 6, skin, edge);
    }
  m.ball([0, -4, h], [34, 28, 32], darkShell);
  for (const s of pair) {
    for (let j = 0; j < 4; j++) {
      const z = h - 17 + j * 11;
      leaf(m, [s * 14, 18, z - 8], [s * (47 - j * 2), -6, z + 12 + j * 4], 11, j % 2 ? 'm79375a' : darkShell, edge);
      const x = s * (29 - abs(j - 2) * 1.65);
      eye(m, x, 16, z, 4, 0.85, amber);
    }
    leaf(m, [s * 17, 12, h + 20], [s * (40 + 7 * w), -8, h + 53], 10, skin, gold);
    leaf(m, [s * 2, 19, h + 19], [s * (15 + 6 * w), -5, h + 57], 8.4, bronze, gold);
    for (let k = 0; k < 4; k++) {
      const x = s * (6 + 4 * k);
      m.rod([x, 17, h - 13], [x + s * 2, 19, h - 29 + k], 2.7, 0, bone);
    }
  }
  // Aperture opens during a cast, eyelids dip briefly at rest.
  const blink = 1 - (1 - w) * 0.88 * Math.pow(max(0, cos(t * 2.27)), 58);
  const radius = (15 + 4 * w) * blink;
  m.ball([0, 21, h], [26, 10, 23], dark);
  m.ball([0, 24, h], [24, 10, radius + 1], reef);
  m.ball([pupil, 30, h], [14, 6, radius], amber);
  for (let i = 0; i < 19; i++) {
    const a = (i * tau) / 19;
    const end = 10 + 2 * cos(i * 4),
      rim = 7 + 2 * sin(i * 6);
    m.tri(
      [pupil + rim * cos(a - 0.083), 35, h + radius * 0.49 * sin(a - 0.083)],
      [pupil + rim * cos(a + 0.083), 35, h + radius * 0.49 * sin(a + 0.083)],
      [pupil + end * cos(a), 35, h + radius * 0.83 * sin(a)],
      i % 2 ? '!fc8d3c' : '!fff0a5',
    );
  }
  m.ball([pupil, 35, h], [6 - 3 * w, 4, radius * 0.96], onyx);
  m.ball([pupil - 3, 39, h + 5 * blink], 2.14, '!fff5cc');
  for (const s of pair) {
    const curve = Array.from({ length: 13 }, (_, i) => [
      (i - 6) * 4,
      27 + 6 * sin((PI * i) / 12),
      h + s * (1 + radius * sin((PI * i) / 12)),
    ]);
    cable(m, curve, 2.2, 2.2, gold);
  }
}
function reefGuard(m, p) {
  const { t, step, wind: w, strike: k } = p;
  const shade = p.phase === 1,
    edge = shade ? ash : gold,
    plate = shade ? 'm564177' : teal,
    lamp = shade ? violet : sea;
  const z = 46 + 2 * sin(t * 2.4) + 2 * abs(p.lift) - 3 * w;
  legs(m, p, 10, 2 * w, mail, edge);
  drape(
    m,
    [
      [z - 21, 0, 0, 16, 14],
      [z - 10, 0, 0, 12, 10],
      [z + 7, 0, 0, 20, 13],
      [z + 13, 0, 0, 15, 9],
    ],
    (i) => (i === 0 ? leather : plate),
    10,
  );
  band(m, 0, 0, z - 12, 14, 3, 14, edge);
  for (let j = 0; j < 3; j++) {
    const h = z + 5 - 6 * j;
    leaf(m, [3, 15, h - 5], [16, 9, h + 6], 5, plate, edge);
  }
  m.ball([0, 0, z + 21], [11, 10, 12], plate);
  for (const s of pair) {
    m.ball([16 * s, 0, z + 6], [9, 11, 7], edge);
    leaf(m, [s, 10, z + 12], [13 * s, 4, z + 32], 7.1, steel, edge);
    m.rod([s * 2, 12, z + 20], [s * 9, 11, z + 21], 1.1, 1, lamp);
    leaf(m, [s * 6, 0, z + 26], [s * 21, -5, z + 39], 4, plate, edge);
  }
  const x = 26 + 10 * k,
    y = 14 - w * 11 + 8 * k,
    v = z - 7 + 6 * w + step * 6;
  m.rod([16, 0, z + 6], [24, 0, z - 11], 6, 5, plate);
  m.rod([24, 0, z - 11], [x, y, v], 5, 5, edge);
  m.ball([x, y, v], 6, dark);
  m.rod([x - 2, y, v - 31], [x + 3, y, v + 39], 1.9, 2.2, leather);
  leaf(m, [x + 3, y, v + 28], [x + 4, y, v + 55], 6, steel, lamp);
  m.rod([-16, 0, z + 6], [-18, 18, z - 10], 7, 7, plate);
  m.ball([-18, 17, z - 6], [16, 6, 22], edge);
  m.ball([-18, 19, z - 6], [13, 7, 19], plate);
  leaf(m, [-18, 26, z - 17], [-18, 25, z + 8], 5, edge, lamp);
}
function reefHarpooner(m, p) {
  const shade = p.phase === 1,
    edge = shade ? ash : gold,
    plate = shade ? 'c623e83' : 'c2e536a',
    lamp = shade ? violet : sea;
  const { t, step, wind: w, strike: k } = p,
    z = 51 + 2 * abs(p.lift) - 3 * w + sin(t * 2.7);
  legs(m, p, 9, w * 4);
  drape(
    m,
    [
      [4, 0, -6, 22, 16, 4],
      [z - 20, 0, 0, 13, 10],
      [z - 10, 0, 0, 9, 8],
      [z + 10, 0, 0, 17, 11],
      [z + 26, 0, 0, 6, 5],
    ],
    (i, j) => (j % 2 ? plate : 'c232539'),
    12,
  );
  band(m, 0, 0, z - 14, 12, 2.8, 13, edge);
  m.ball([0, -2, z + 18], [13, 12, 15], plate);
  m.ball([0, 6, z + 17], [9, 7, 10], dark);
  for (const s of pair) {
    leaf(m, [s * 7, 11, z + 11], [0, 11, z + 33], 4.8, plate, edge);
    leaf(m, [s * 2, 8, z - 6], [s * 21, 12, z - 37], 6, plate, edge);
  }
  for (const s of pair) {
    m.rod([s * 2, 14, z + 17], [s * 6, 14, z + 19], 1.25, 0.7, lamp);
    m.rod([s * 13, 0, z + 6], [s * 17, 2, z - 11], 6, 5, plate);
    m.rod([s * 17, 2, z - 11], [s * 10, 16, z - 4 + w * 6], 5, 4.5, edge);
    leaf(m, [s * 6, 5, z + 6], [s * 23, -6, z + 17], 6.5, plate, edge);
  }
  const h = z - 3 + w * 5 - k * 4;
  if (shade) {
    m.ball([0, 22, h + 8], 7.8, lamp);
    for (const s of pair) m.ball([s * (18 + w * 4), 22, h + 8 + sin(t * 5) * 9 * s], 4, lamp);
  } else {
    m.rod([-8, 7, h], [20, 41, h + 1], 4, 2.5, leather);
    m.rod([-9, 39, h], [32, 12, h], 2.4, 2.4, edge);
    m.rod([-4, 13 - k * 6, h + 3], [22, 41 - k * 6, h + 4], 1.47, 1.3, steel);
    m.rod([16, 35 - k * 6, h + 3], [28, 47 - k * 6, h + 4], 5, 0, silver);
  }
}
function veilWisp(m, p) {
  const h = 49 + 6 * sin(p.t * 4) + 9 * p.wind;
  for (const s of pair) {
    const f = 26 * sin(p.t * 5 + s * 0.5);
    for (let i = 0; i < 5; i++)
      leaf(m, [s * 6, -1, h - i * 3], [s * (61 - i * 6), -11, h + f + 14 - i * 11], 7, i % 2 ? 'm644182' : 'c412662', violet);
    leaf(m, [s * 6, 4, h + 2], [s * 19, -4, h + 32], 7, ash, violet);
  }
  m.ball([0, 0, h], [19, 14, 15], mail);
  eye(m, 0, 10, h, 14, 0.75, violet);
  m.ball([0, 18, h], [3, 2, 10], onyx);
  for (let k = 0; k < 3; k++) m.ball([sin(p.t * 5 + k) * 6, -8, h - 19 - 9 * k], 6 - 1.5 * k, 's8f54a2');
}
export const crownRigs = { varric, gyreSister, coralRegent, nhal, reefGuard, reefHarpooner, veilWisp };
