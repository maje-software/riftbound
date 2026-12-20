// The Choir of the Unfinished. Local +Y faces the nave, +Z rises from the floor.
const { sin, cos, PI, max, min } = Math;
const tau = 2 * PI;
const both = [-1, 1];
const gilt = 'pd5a350',
  spec = 'pffe2a2',
  copper = 'm99552b',
  midnight = 'm2a354e',
  ink = 'c171726',
  pearl = 'bfbe7ba',
  plume = 'bf4d293',
  rose = 'c932446',
  garnet = 'm672034',
  turquoise = '!67e3ff',
  dawn = '!ffdfa3',
  tear = '!ff495c';
const tone = ['!ff8552', turquoise, '!ff7dc8', '!fff590'];
const dye = ['ca3322d', 'c1d5270', 'c6b2852', 'ca46b2f'];
const pigment = ['mdb5731', 'm4f9abe', 'mc75195', 'medb541'];
// Pointed leaves with a raised central ridge, also used for repoussé and wing vanes.
function leaf(m, base, end, width, material, inset, thick = 1.3) {
  const dx = end[0] - base[0],
    dy = end[1] - base[1],
    dz = end[2] - base[2],
    inv = width / (Math.hypot(dx, dz) || 1);
  const at = (u, s, d = 0) => [base[0] + dx * u - dz * inv * s, base[1] + dy * u + d, base[2] + dz * u + dx * inv * s];
  const rim = [base, at(0.26, 1), at(0.72, 0.69), end, at(0.72, -0.69), at(0.26, -1)];
  const keel = at(0.44, 0, thick);
  for (let i = 0; i < 6; i++) m.tri(keel, rim[i], rim[(i + 1) % 6], material);
  if (inset) m.tri(at(0.17, 0.09, thick * 0.62), [keel[0], keel[1] + 0.2, keel[2]], at(0.83, -0.13, thick * 0.48), inset);
}
function diadem(m, x, y, z, w, h, stone, metal = gilt) {
  const A = [x, y, z + h],
    B = [x, y, z - h],
    C = [x - w, y, z],
    D = [x + w, y, z],
    E = [x, y + 0.76 * w, z];
  for (const s of [C, D]) for (const q of [A, B]) m.tri(s, q, E, metal);
  m.ball([x, y + 0.68 * w, z], [w * 0.53, w * 0.36, h * 0.51], stone, 6, 4);
}
// Rings face the viewer. A negative yaw swings the upper arc into depth.
function disc(m, x, y, z, r, w, metal, tilt = 0, h = 1, n = 36) {
  const poly = (v, d) =>
    Array.from({ length: n }, (_, i) => {
      const a = (tau * i) / n;
      return [x + cos(a) * v, y + sin(a) * tilt * v + d, z + sin(a) * v * h];
    });
  m.surface([poly(r, -w * 0.45), poly(r + w, 0), poly(r, w * 0.56), poly(r - w, 0), poly(r, -w * 0.45)], metal);
}
// The mantle is a tube of cut fabric, fluted along its length with a separate selvedge.
function cope(m, z, t, h, w, shade, air = 0) {
  const n = 36;
  const rows = [0, 0.046, 0.11, 0.32, 0.65, 0.87, 1].map((f) =>
    Array.from({ length: n }, (_, j) => {
      const a = (tau * j) / n,
        wave = sin(6 * a + t * 0.8);
      const r = (1 - 0.63 * f) * w * (1 + 0.129 * cos(9 * a + t * 0.66) * (1 - f));
      return [
        r * cos(a) + sin(t * 2.17 + f * 2) * (1 - f) * 2,
        -2 + sin(a) * r * 0.68 - (1 - f) * (air + 4 * cos(t * 1.24 + f)),
        z + f * h + (1 - f) ** 2 * (wave * 2 + 2.3 * sin(t + a * 3)),
      ];
    }),
  );
  m.surface(rows, (i, j) => (i === 1 ? gilt : j === 8 || j === 9 ? ink : shade));
}
function eye(m, x, y, z, r, open, color) {
  const h = r * (0.07 + 0.67 * open);
  m.ball([x, y, z], [r, r * 0.48, h], pearl);
  if (open > 0.12) {
    m.ball([x, y + 0.387 * r, z], [r * 0.44, r * 0.16, h * 0.95], color, 8, 5);
    m.ball([x, y + 0.537 * r, z], [r * 0.163, r * 0.084, h * 0.89], ink, 7, 5);
    m.ball([x - 0.16 * r, y + 0.58 * r, z + 0.26 * h], r * 0.111, dawn, 5, 4);
  }
  for (const s of both) m.rod([x + s * r * 1.12, y + 0.15 * r, z], [x, y + 0.28 * r, z + h], r * 0.054, r * 0.136, gilt, 5);
}
function solarWing(m, s, k, t, h, breath, rage, wind, strike) {
  const beat = sin(t * 2.14 + k * 0.92),
    blow = sin(t * 1.95 + k * 1.36 + 0.1);
  // Upper fans rise as the throat opens. The last pair close underneath it on the release.
  const turn = [0.69, 0.079, -0.61][k] + beat * 0.085 + 0.098 * wind + 0.1 * breath - strike * 0.14;
  const span = [73, 89, 65][k] * (1 - 0.06 * wind + 0.04 * strike);
  const c = cos(turn),
    a = sin(turn);
  const root = [s * (10 + k * 1.5), -6 - k, h - 5 * k];
  const at = (u, v, z = 0) => {
    const d = span * u;
    return [
      root[0] + s * (d * c - v * a),
      root[1] - u * (11 + 11 * blow) + z + 5 * u * u,
      root[2] + d * a + v * c + u * u * beat * 3,
    ];
  };
  const ember = rage ? 'm983337' : copper,
    paint = rage ? 'bcd7655' : plume;
  for (let i = 0; i < 10; i++) {
    const u = i / 9;
    const start = at(0.14 + 0.35 * u, -1 + u * 6, 3.5 * u);
    const tip = at(0.35 + 0.646 * u, -23 + 25 * u + 1.32 * cos(t * 4 + i * 0.52), 3.5 * u + sin(t * 2.7 + i));
    leaf(m, start, tip, 5.1 - u, i % 3 ? paint : pearl, ember, 2.18);
    const shaft = at(0.3 + 0.51 * u, -15 + 17 * u, 3.5 * u + 1.93);
    m.rod(start, shaft, 0.54, 0.093, gilt, 5);
  }
  for (let i = 0; i < 7; i++) {
    const u = i / 6;
    leaf(
      m,
      at(0.044 + 0.365 * u, 2, 3 + u * 3),
      at(0.193 + 0.58 * u, -13 + 16 * u, 6 + u * 3),
      4.62,
      i % 2 ? pearl : plume,
      gilt,
      1.21,
    );
  }
  const joint = at(0.335, 6, 6);
  m.rod(at(0, 0, 3), joint, 6, 4.16, gilt);
  leaf(m, at(0.189, 6, 6), at(0.649, 11, 6), 4, gilt, pearl);
  leaf(m, at(0.3, 4, 5), at(0.405, 17, 5), 3.1, spec);
  const orb = at(0.333, 2, 10);
  m.ball(orb, [7, 3, 6], copper);
  eye(
    m,
    orb[0],
    orb[1] + 2,
    orb[2],
    4.81,
    breath > 0.6 ? 1 : min(1, max(0, (0.93 - sin(t * 1.56 + k + s * 0.4)) * 7)),
    rage ? tear : turquoise,
  );
}
function divineHand(m, s, shoulder, wrist, power, upper) {
  const elbow = [s * (upper ? 32 : 24), 6, (shoulder[2] + wrist[2]) * 0.5 - (upper ? 12 : 7)];
  m.rod(shoulder, elbow, 4.28, 2.54, midnight);
  m.ball(elbow, 3.39, gilt);
  m.rod(elbow, wrist, 3, 1.72, pearl);
  const gaunt = [elbow[0] * 0.39 + wrist[0] * 0.61, elbow[1] * 0.39 + wrist[1] * 0.61, elbow[2] * 0.39 + wrist[2] * 0.61];
  m.rod(gaunt, wrist, 3.21, 2.3, gilt);
  m.ball(wrist, [3.92, 2.41, 4.1], pearl);
  const [x, y, z] = wrist;
  for (let i = -2; i <= 2; i++) {
    const h = (upper ? 1 : -1) * (i === -2 ? 4.21 : 6.7 - 0.43 * i * i);
    const start = [x + s * i * 1.23, y, z + h * 0.211];
    const joint = [x + s * (i * 2.02 + 0.74), y + power * 1.6, z + h * 0.86];
    m.rod(start, joint, 0.895, 0.688, pearl, 6);
    m.rod(joint, [joint[0] + s * (i * 0.41 - 1.3), y + 1.4 + power * 3.2, z + h * 1.4], 0.69, 0.149, spec, 6);
  }
  diadem(m, x, y + 2, z, 1.86, 2.59, power > 0.38 ? tear : turquoise);
}
// The crown splits into two faces exposing nested, independently rotating dental rings.
function appetite(m, t, z, open, rage) {
  const w = 11.3 * open;
  if (open > 0.046) {
    m.ball([0, 9, z], [w + 0.78, 7, 14.44], garnet, 16);
    m.ball([0, 12.9, z], [w * 0.97, 4.3, 13.18], ink, 16);
    for (let k = 0; k < 2; k++)
      for (let j = 0; j < 19; j++) {
        const a = t * (k ? -0.82 : 0.51) + (tau * j) / 19;
        const q = [cos(a) * w, sin(a) * 13.49],
          r = k ? 0.726 : 1.026;
        m.rod(
          [q[0] * r, 16 + k, q[1] * r + z],
          [q[0] * (r - 0.31), 19.3 + k, q[1] * (r - 0.31) + z],
          k ? 0.68 : 1.258,
          0.06,
          k ? 'bc75146' : pearl,
          5,
        );
      }
    eye(m, 0, 18.47, z, 5 * open, 1, tear);
  }
  for (const s of both) {
    const x = s * w;
    // Every plate on one side shares a hinge under the crown.
    const mask = [
      [-0.18, 12, 16],
      [8, 12, 12],
      [12, 9, 3],
      [10, 12, -6],
      [2.36, 15, -13],
      [-0.11, 16, -13.37],
    ];
    const at = (u, y, q) => [x + s * (u + q * open * 0.092), y, z + q];
    const raised = at(3.96, 18, 2.86);
    for (let i = 0; i < mask.length; i++) m.tri(at(...mask[i]), at(...mask[(i + 1) % mask.length]), raised, pearl);
    leaf(m, at(0.31, 16.33, 9), at(17.34, 9, 19.74), 3.5, gilt, spec);
    leaf(m, at(6.58, 15, 4), at(19.17, 8.13, 9.74), 2.87, gilt);
    leaf(m, at(2, 17.81, -6), at(4.92, 18.5, -0.61), 1.04, copper);
    m.rod(at(1.42, 17.85, 2.22), at(9.57, 15.46, 3.55), 0.54, 0.209, ink);
    m.rod(at(3.49, 18.14, 1.8), at(8.05, 16.49, 2.62), 0.43, 0.2, rage ? tear : turquoise);
    for (let j = 0; j < 3; j++) {
      const a = at(8.12 + j * 1.45, 12.96, 1.53);
      const end = [a[0] + s * (5.73 + 2 * j), 4, z - 17 - 3.2 * j + cos(t * 1.52 + j)];
      leaf(m, a, end, 2.5, j % 2 ? gilt : plume);
    }
  }
}
function seraphel(m, p) {
  const { t, phase, wind, strike, flinch } = p,
    rage = phase >= 3;
  const open = p.open ?? (rage ? 0.87 : phase === 2 ? 0.28 : 0);
  const heave = 1.6 * sin(t * 1.84) + 3 * wind - 2.7 * strike - 3 * flinch;
  const matrix = 53 + heave;
  const c = rage ? tear : turquoise;
  // The astral wheel and its watchful stones turn independently from the body.
  disc(m, 0, -16, matrix, 42, 1.75, copper, 0.24);
  disc(m, 0, -16, matrix, 39, 0.61, spec, 0.24);
  for (let i = 0; i < 16; i++) {
    const a = (i * tau) / 16 + t * (rage ? 0.38 : 0.175);
    const v = sin(a),
      u = cos(a),
      x = 42 * u,
      y = -16 + v * 10,
      z = matrix + 42 * v;
    leaf(m, [37 * u, y, matrix + 37 * v], [(i % 2 ? 49 : 52) * u, y, matrix + (i % 2 ? 49 : 52) * v], 2.86, gilt);
    if (i % 2 === 0) diadem(m, x, y + 1, z, 2.02, 3.54, c);
  }
  for (const s of both) for (let i = 0; i < 3; i++) solarWing(m, s, i, t, matrix + 2, open, rage, wind, strike);
  cope(m, 9 + heave, t, 39, 23, rage ? 'c602136' : 'c363354', 8);
  for (const s of both) {
    const a = [14 * s, 1, matrix - 4];
    const w = [s * (44 - 11 * open - 7 * wind), 15 + strike * 11, matrix + sin(t * 2 + s) * 3 + 5 * wind - 6 * strike];
    divineHand(m, s, a, w, open, true);
    divineHand(m, s, [11 * s, 3, matrix - 12], [s * (24 - 11 * wind), 18, matrix - 24 + 3 * sin(t * 2.12)], open, false);
    for (let j = 0; j < 4; j++) {
      const f = sin(t * 2.05 + j * 0.67);
      leaf(
        m,
        [s * (7 + j), 5 - j, matrix - 6],
        [s * (9 + j * 7 + f * 2), 7 - j * 3, matrix - 43 + j * 4 + f],
        6.53,
        j % 2 ? gilt : plume,
        copper,
      );
    }
    m.ball(a, [9.54, 6.4, 6.7], gilt);
    leaf(m, [12 * s, 6, matrix - 8], [29 * s, 4, matrix + 5], 5.99, spec, copper);
  }
  m.ball([0, 0, matrix - 5], [15.07, 10.43, 20], midnight);
  for (const s of both)
    for (let j = 0; j < 3; j++) leaf(m, [s, 11, matrix - 26 + j * 6], [s * (17 + j), 9, matrix - 13 + j * 6], 3.17, gilt, pearl);
  diadem(m, 0, 12, matrix - 15, 5.08, 9.6, c);
  leaf(m, [0, 9, matrix - 20], [0, 11, matrix - 44], 4.66, pearl, gilt);
  m.ball([0, 1, matrix + 10], [11, 8, 15], ink);
  appetite(m, t, matrix + 10.5, open, rage);
  for (let j = -3; j <= 3; j++) {
    const f = j * 0.31,
      l = 32 - 2 * Math.abs(j) + 1.6 * cos(t + j);
    leaf(m, [sin(f) * 9, 6, matrix + 20], [sin(f) * l, 4, matrix + 18 + l * 0.934 * cos(f)], 3, j % 2 ? gilt : spec, pearl);
  }
  diadem(m, 0, 15, matrix + 24, 3.38, 6.16, c);
}
// The paired cantors play the same cadence on different instruments.
function cantor(m, p) {
  const { t, wind, strike, flinch } = p;
  const low = p.id === 'vesperChoir',
    silent = p.asleep;
  const pulse = sin(t * (low ? 2.5 : 3.32)),
    color = low ? '!ff8aaa' : dawn,
    robe = low ? rose : 'c285068';
  const z = 51 + 3 * pulse + 4 * wind - 3 * strike - 4 * flinch;
  const scale = silent ? 0.84 : 1;
  disc(m, 0, -8, z + 8, 34, 1.19, gilt, 0.12);
  disc(m, 0, -8, z + 8, 30, 0.58, spec, 0.12);
  cope(m, z - 47, t, 48, 22, robe, 6);
  for (const s of both) {
    const a = [s * 9, 2, z + 6],
      b = [s * 24, 8, z - 8 + wind * 4];
    const pluck = sin(t * 5.2 + (s * PI) / 2);
    const wrist = [s * (31 + 6 * pluck + 7 * strike), 16, z - 1 + (silent ? -17 : 2 * pluck + wind * 15 + 5 * pulse)];
    m.rod(a, b, 4.28, 3.2, pearl);
    m.rod(b, wrist, 3.6, 2.1, gilt);
    m.ball(wrist, [2.4, 2.4, 3.44], pearl);
    for (let j = -1; j < 3; j++)
      m.rod(
        [wrist[0] + j, wrist[1], wrist[2]],
        [wrist[0] + j * 1.5 + s, wrist[1] - 2, wrist[2] + 6 + cos(j + t * 6)],
        0.68,
        0.21,
        spec,
        5,
      );
    for (let j = 0; j < 3; j++)
      leaf(
        m,
        [8 * s, 6 - j, z + 4 - j * 6],
        [s * (16 + j * 6 + 3 * sin(t + j)), 6 - j, z - 50 + j * 7],
        5.71,
        j % 2 ? copper : gilt,
      );
    m.ball(a, [7.03, 5.25, 5.85], gilt);
    leaf(m, [9 * s, 6, z + 2], [23 * s, 3, z + 23], 4.62, low ? 'm932547' : 'm3e7185', gilt);
    if (low) {
      for (let j = 0; j < 6; j++) {
        const base = [s * (8 + j * 2), -5 - j, z - 16],
          dir = 0.31 + j * 0.2 + sin(t * 2 + j * 0.55) * 0.054;
        const tip = [
          s * (19 + sin(dir) * (29 + 3 * j)),
          -7 + j,
          z + (39 - 2.5 * j) * cos(dir) + sin(t * 3.31 + j) * 3 + wind * 3,
        ];
        const mouth = [tip[0] - s * 2, tip[1] + 1.13, tip[2] - 3.2];
        m.rod(base, tip, 2.16, 4.2, j % 2 ? gilt : garnet);
        m.rod(mouth, tip, 3.6, 4.34, spec, 7);
        m.rod(tip, [tip[0] + s * 1.15, tip[1] + 1.65, tip[2] + 1.7], 3.4, 0.17, wind > 0.32 ? color : garnet, 7);
        leaf(m, [tip[0] - s * 6, tip[1] + 3, z - 12], [tip[0], tip[1] + 3, tip[2]], 1.31, rose, gilt);
      }
    } else {
      const top = [s * 53 * scale, -3, z + 35 + 4 * pulse];
      const base = [s * 13, -2, z - 21];
      const end = [s * 51 * scale, 0, z - 10];
      m.rod([s * 13, -3, z + 14], top, 2.5, 4.22, gilt);
      m.rod(top, end, 3.56, 2.5, spec);
      m.rod(end, base, 2, 3, gilt);
      for (let j = 0; j < 8; j++) {
        const u = (j + 1) / 9,
          x = (13 + 39 * u * scale) * s;
        const A = [x, -2, z - 21 + u * 11],
          B = [x, -2, z + 13 + u * (22 + pulse * 4)],
          C = [x + 0.93 * sin(t * 19 + j) * wind, 1, z + 1];
        m.rod(A, C, 0.38, 0.35, color, 5);
        m.rod(C, B, 0.35, 0.24, j % 3 ? spec : color, 5);
      }
      diadem(m, top[0], 0, top[2], 5.18, 9.63, dawn);
      leaf(m, end, [s * 69, 2, z + 18], 5.92, spec, gilt);
      leaf(m, end, [s * 61, 2, z + 9], 4.14, gilt);
    }
  }
  m.ball([0, 0, z], [10.46, 7.24, 14], midnight);
  for (let j = 0; j < 4; j++)
    for (const s of both) leaf(m, [0, 8, z - 12 + j * 3], [s * 10.6, 6, z - 6 + j * 3], 1.7, pearl, spec);
  diadem(m, 0, 8, z - 2, 3.86, 6.06, color);
  const h = z + 18 - (silent ? 6 : 0);
  m.ball([0, 0, h], [8.26, 7, 11.86], low ? midnight : pearl);
  for (const s of both) {
    leaf(m, [0, 7, h + 1], [18 * s, 2, h + 17], 4, gilt, spec);
    leaf(m, [s * 4, 8, h + 2], [8 * s, 6, h + 3], 1.13, color);
  }
  diadem(m, 0, 6, h + 9, 2.13, 4.06, color);
  m.ball([0, 7, h - 4], [2.73, 1.95, silent ? 0.55 : 2.92 + 0.86 * pulse + 1.2 * wind], ink);
  if (!silent) m.ball([0, 8.9, h - 4], [1.38, 0.35, 1.51 + 0.47 * pulse + wind], color, 6, 4);
}
function vigilKnight(m, p) {
  const { t, wind, strike, step, lift, flinch, phase: j } = p;
  const gem = tone[j],
    accent = pigment[j];
  const h = 49 + 1.12 * sin(t * 2.4) + wind * 2 - 4 * strike - 3 * flinch + 1.44 * Math.abs(lift);
  const brace = j === 1 || j === 3;
  const alloy = j === 2 ? 'm46314f' : j === 3 ? 'meedcae' : midnight;
  cope(m, 8, t, h - 2, 25, dye[j], 12);
  for (const s of both) {
    const leg = s * step;
    const x = 9 * s,
      foot = max(0, lift * s) * 6;
    const knee = [x * 1.29, leg * 9 + 4, h - 26 + foot],
      heel = [x * 1.34, leg * 12, 5 + foot];
    m.rod([x * 0.81, 0, h - 10], knee, 5.2, 4.68, ink);
    m.rod(knee, heel, 6, 4.41, alloy);
    m.ball(knee, [6, 6.42, 6.1], gilt);
    m.ball([heel[0], heel[1] + 2, heel[2]], [6.53, 9.53, 4.57], alloy);
    diadem(m, knee[0], knee[1] + 5, knee[2], 3, 4.38, gem);
    const a = [16 * s, 0, h + 7];
    const b = [s * (23 + wind * 3), 1, h - 9 + wind * 7];
    const hand = [s * (26 + wind * 5 - strike * 2), 13 + strike * 13, h - 7 + wind * 8 + step * s * 2 - 7 * strike];
    m.rod(a, b, 6.31, 4.81, alloy);
    m.rod(b, hand, 5.66, 4.05, gilt);
    m.ball(hand, [4.41, 5.17, 4.56], alloy);
    m.ball(a, [10.07, 9.73, 9.46], accent);
    m.rod([a[0], 0, a[2] - 8], a, 11.71, 10.039, gilt, 9);
    for (let i = 0; i < 3; i++) {
      leaf(m, [s * (13 + i * 4), 9, h + 2], [s * (20 + i * 5), 4, h + 19 - i * 3], 5.37, alloy, gilt);
    }
    if (s === -1) {
      // A shield carved to the chapel's seal.
      const [x, y, z] = hand;
      for (const q of both) {
        const hub = [x, y + 11, z];
        const points = [
          [0, 4, 19],
          [14, 2, 13],
          [10, 3, -8],
          [0, 6, -19],
        ];
        for (let k = 1; k < 4; k++) {
          const at = ([a, b, c]) => [x + a * q, y + b, z + c];
          m.tri(hub, at(points[k - 1]), at(points[k]), alloy);
          m.rod(at(points[k - 1]), at(points[k]), 1.41, 1.24, gilt);
        }
      }
      disc(m, x, y + 10, z, 7.8, 1.11, gilt);
      diadem(m, x, y + 11, z, 4.26, 8.83, gem);
      if (j === 2)
        for (let i = 0; i < 7; i++) {
          const a = (i * tau) / 7;
          leaf(m, [x + cos(a) * 7, y + 8, z + sin(a) * 7], [x + cos(a) * 19, y + 10, z + sin(a) * 19], 2.5, accent, gilt);
        }
    } else {
      const [x, y, z] = hand;
      const a = 0.28 + 0.28 * strike - 0.48 * wind;
      const at = (k, w = 0) => [
        x + sin(a) * k + w,
        y + strike * k * 0.64 - wind * k * 0.294,
        z + k * cos(a) * (1 - 0.64 * strike),
      ];
      m.rod(at(brace ? -31 : -14), at(brace ? 33 : 8), 1.63, 1.16, copper);
      if (brace) {
        const A = at(33);
        disc(m, ...A, 10, 1.56, gilt);
        diadem(m, ...A, 4, 8, gem);
        for (let i = 0; i < (j === 1 ? 3 : 12); i++) {
          const a = (tau * i) / (j === 1 ? 3 : 12) + t * 0.65;
          leaf(
            m,
            [A[0] + cos(a) * 9, A[1], A[2] + sin(a) * 9],
            [A[0] + cos(a) * 16.9, A[1], A[2] + sin(a) * 16.9],
            2.06,
            accent,
            gilt,
          );
        }
      } else {
        m.rod(at(7, -11), at(7, 11), 1.89, 1.89, gilt);
        leaf(m, at(6), at(49), 5.63, j === 2 ? accent : pearl, gilt, 3.21);
        leaf(
          m,
          at(11).map((n, i) => n + (i === 1 ? 3.29 : 0)),
          at(39),
          1.55,
          gem,
        );
        if (j === 2) for (let l = 0; l < 4; l++) leaf(m, at(10 + l * 6), at(21 + l * 6, 7), 2.37, accent);
      }
    }
  }
  m.ball([0, 0, h], [15.03, 10.84, 19.08], alloy);
  for (const s of both) {
    for (let k = 0; k < 3; k++) leaf(m, [0, 12, h - 11 + k * 5], [17 * s, 7, h - 1 + k * 5], 4.63, alloy, accent);
    leaf(m, [s * 2, 11, h + 4], [s * 14, 7, h + 14], 3.16, gilt, spec);
  }
  diadem(m, 0, 14, h + 2, 4.26, 7.61, gem);
  const top = h + 24;
  if (j === 3) disc(m, 0, -6, top, 19, 1.63, gilt);
  m.ball([0, 0, top], [10.06, 9.41, 12.2], alloy);
  m.ball([0, 7, top - 0.71], [8.23, 3.16, 6.79], ink);
  for (const s of both) {
    m.rod([s * 1.5, 10.48, top - 0.86], [s * 6.56, 9.89, top + 0.18], 0.64, 0.33, gem, 5);
    leaf(m, [0, 11, top + 1], [s * 13, 6, top + 9], 2.26, gilt);
    leaf(m, [s * 7, 5, top - 3], [s * 3, 9, top - 12], 3.3, accent, spec);
    if (j === 2) {
      m.rod([s * 7, 0, top + 6], [17 * s, 2, top + 12], 3.2, 2.12, gilt);
      m.rod([17 * s, 2, top + 12], [14 * s, 2, top + 25], 2.12, 0.28, spec);
      m.rod([17 * s, 2, top + 12], [22 * s, 2, top + 16], 1.54, 0.07, spec);
    } else leaf(m, [s * 6, 3, top + 3], [s * [12, 25, 15, 10][j], -1, top + [22, 13, 21, 13][j]], 4.26, accent, gilt);
  }
  diadem(m, 0, 8, top + 8, 2.83, 6.46, gem);
}
function lost(m, p) {
  const h = 54 + 3.54 * sin(p.t * 3.71);
  cope(m, 8, p.t, 46, 15, 'ccbaf76', 9);
  m.ball([0, 0, h], [11.32, 7.47, 15], pearl);
  m.ball([0, 1, h + 18], [9.72, 8.24, 12.17], gilt);
  const lift = p.wind * 6 - 4 * p.strike;
  disc(m, 0, -5, h + 18, 16.6 + lift * 0.27, 1.2, gilt, 0.16);
  m.ball([0, 6, h + 19], [7, 3.4, 7.8], midnight);
  eye(m, 0, 9, h + 19, 5.4, 1, dawn);
  diadem(m, 0, 8, h + 4, 4.8, 6.6, turquoise);
  for (const d of both) {
    leaf(m, [d * 3, 7, h - 1], [d * (13 + 3 * sin(3 * p.t)), 11, h - 37 - 3 * d], 4, midnight, gilt);
    leaf(m, [d * 3, 8, h + 12], [d * 15, 4, h + 28], 3.9, plume, spec);
    for (let i = 0; i < 3; i++) {
      const k = sin(4 * p.t - i * 0.51) * 3 + lift;
      leaf(m, [d * 6, -3, h + 6], [d * (19 + i * 4 + k * 0.4), -9, h + 19 - 9 * i + k], 4.33, i === 1 ? gilt : pearl, spec);
    }
  }
  for (const s of both) {
    const b = [s * (19 + 2 * p.step), 11, h - 8 + 3 * sin(p.t * 3 + s)];
    m.rod([s * 6, 2, h + 6], b, 4.77, 2.9, plume);
    const hand = [s * (12 + 9 * p.strike), 26 + 11 * p.strike, h + 7 + 3 * cos(p.t * 2.52) + lift];
    m.rod(b, hand, 3.32, 2.87, midnight);
    m.ball(hand, [3.52, 4.31, 3.64], gilt);
    m.ball([hand[0], hand[1] + 2, hand[2] + 4 + p.wind * 4], 2.65 + p.wind, turquoise);
  }
}
export const mawRigs = { seraphel, aurelChoir: cantor, vesperChoir: cantor, mawVigil: vigilKnight, mawLost: lost };
