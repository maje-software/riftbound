// Three-dimensional travelling companions. The sheet baker and the live fallback share joints, tack and projection.
const { sin, cos, PI, max } = Math;
const tau = PI * 2,
  pair = [-1, 1];
const gold = 'mdea34f',
  sun = 'pffd681',
  leather = 'l4a3027',
  harness = 'l281a20',
  ivory = 'be9d7b1',
  obsidian = 'g221d27',
  steel = 'ma3b5c7';
const add = ([x, y, z], a = 0, b = 0, c = 0) => [x + a, y + b, z + c];
const lerp = (p, q, u) => p.map((v, j) => v + u * (q[j] - v));
const pelts = {
  courser: ['c9b5531', 'c55342a', 'cc4804b', 'c312021', 'c9d2830', 'me1a052', '!ffe197'],
  ember: ['c773122', 'c341d25', 'ce27235', 'cff6022', 'c9c2e21', 'mda8835', '!ffb949'],
  veil: ['c53457f', 'c29273f', 'ca594ce', 'cd4bffa', 'c4a2869', 'mbdc6e7', '!91eaff'],
  saint: ['bece2c5', 'c293439', 'bfff9dc', 'cf7df9f', 'c175263', 'mffc55b', '!fffbbd'],
  grave: ['baabeb3', 'c1c2731', 'bc7d6c9', 'c53caad', 'c175356', 'm7f98a9', '!71ffdc'],
  cow: ['cefe2ca', 'c312627', 'cf3d6c3', 'c312627', 'c26508c', 'mf0ae2e', '!fff6d8'],
  lynx: ['c69588f', 'c221a32', 'cb29fda', 'c2b2347', 'c24476c', 'maecee6', '!70fcc7'],
  boar: ['c854634', 'c372830', 'cd1876c', 'c482324', 'c4c6041', 'mad8a53', '!ffc46a'],
  bear: ['cdeeaf6', 'c556184', 'cffffff', 'cbcd7f8', 'c325689', 'macc4dc', '!adecef'],
  glasswing: ['c366375', 'c192c42', 'c84c6ba', 'c79d3c5', 'c604686', 'mf4ba6a', '!9affeb'],
  mule: ['c997557', 'c463038', 'cdfc69b', 'c3c2824', 'c256668', 'mc28a45', '!ffe8ae'],
  porter: ['cab6037', 'c5d3825', 'ccf8048', 'c46302a', 'ca44038', 'mf1ad53', '!ffd59a'],
  lancer: ['c9b5531', 'c55342a', 'cc4804b', 'c312021', 'ca42d2c', 'me1a052', '!ffe197'],
};
export const steeds = Object.keys(pelts);
export const bridleView = { face: 0.265, elev: 0.32, key: 1.14 };
const longMane = (k) => !['bear', 'boar', 'lynx', 'glasswing', 'cow'].includes(k);
export function strideOf(k, angle, run) {
  const fast = longMane(k) || k === 'lynx' || k === 'glasswing';
  const bob = run ? (1 - cos(angle - 0.36)) * (fast ? 1.65 : 1.2) : sin(angle) * 0.62;
  const pitch = run ? sin(angle - 0.88) * (fast ? 2.85 : 1.7) : sin(angle - 0.36) * 1.14;
  return { k, angle, run, bob, pitch, coat: pelts[k], short: !longMane(k) };
}
function arc(m, points, rr, col, n = 9) {
  for (let i = 1; i < points.length; i++)
    m.rod(points[i - 1], points[i], rr[i - 1], rr[i], Array.isArray(col) ? col[i - 1] : col, n);
}
function loop(m, centre, r, w, col, tilt = 0.12) {
  const a = [];
  for (let i = 0; i <= 20; i++)
    a.push(add(centre, r * cos((tau * i) / 20), r * sin((tau * i) / 20), tilt * r * sin((tau * i) / 20)));
  arc(
    m,
    a,
    a.map(() => w),
    col,
    6,
  );
}
function box(m, [x, y, z], [u, v, w], dye) {
  const r = [
    [-u * 0.86, -v],
    [u * 0.86, -v],
    [u, -v * 0.74],
    [u, v * 0.74],
    [u * 0.86, v],
    [-u * 0.86, v],
    [-u, v * 0.74],
    [-u, -v * 0.74],
  ];
  const levels = [
    [-w, 0.81],
    [-w * 0.82, 1],
    [w * 0.78, 1],
    [w, 0.8],
  ];
  const rows = levels.map(([h, k]) => r.map(([a, b]) => [x + k * a, y + k * b, z + h]));
  m.surface(rows, dye);
  m.face(rows.at(-1), dye);
  m.face(rows[0], dye);
}
// Diagonal hocks articulate against a planted support hoof. A walk compresses into a split four-beat canter.
export function footfall(a, s, front) {
  const { k, angle, run } = a;
  const heavy = k === 'boar' || k === 'cow' || k === 'bear';
  const feline = k === 'lynx' || k === 'glasswing';
  const slow = k === 'mule' || k === 'porter',
    fore = front ? 1 : -1;
  const offset = slow ? (s * fore === 1 ? 0 : PI) : (front ? 2.13 : 0) + (s === 1 ? 0.92 : 0);
  const u = angle + offset;
  const stance = run ? sin(u) : -0.18 * s,
    returning = run ? max(0, cos(u)) : 0;
  const length = slow ? 7 : heavy ? 10.5 : feline ? 16 : 14.4;
  const toe = [fore * (heavy ? 16 : 17) + stance * length, s * (heavy ? 8.7 : 6.4), 2.45 + (heavy ? 6 : 10) * returning];
  return { toe, stance, returning };
}
function limb(m, a, s, front, anchor) {
  const {
    k,
    coat: [coat, deep, light, , , , jewel],
  } = a;
  const feline = k === 'lynx' || k === 'glasswing',
    paw = feline || k === 'bear',
    heavy = ['boar', 'cow', 'bear'].includes(k);
  const bony = k === 'grave' || k === 'saint';
  const fore = front ? 1 : -1;
  const { toe, stance, returning } = footfall(a, s, front);
  const ankle = add(toe, -2.05 - 0.86 * returning, 0, 3.56);
  const joint = lerp(anchor, ankle, 0.51);
  joint[0] += fore * (1.5 + 5.6 * returning) + 3.5 * stance;
  joint[2] += 2 * returning;
  const knee = add(lerp(anchor, joint, 0.48), front ? -3.1 : 4.5, s * 0.7, -0.6);
  const thick = heavy ? 1.36 : feline ? 1.14 : 1,
    foot = front && k === 'courser' ? light : deep;
  if (bony) {
    arc(m, [anchor, knee, joint, ankle, toe], [3.7, 1.95, 2.1, 1.5, 2], coat, 7);
    m.rod(knee, add(joint, 1.2, s * 1.5), 1.25, 0.8, light);
    m.ball(joint, 2.45, coat);
  } else {
    arc(
      m,
      [anchor, knee, joint, ankle, toe],
      [6.1, 4.4, 2.85, 1.65, 2].map((v) => v * thick),
      [coat, coat, paw ? coat : foot, foot],
      10,
    );
    m.ball(anchor, [7.5, 5.5, 8.7], coat);
    m.ball(knee, 4.4 * thick, coat);
    m.ball(joint, 2.87 * thick, coat);
    m.ball(ankle, 2.18 * thick, foot);
  }
  if (paw) {
    m.ball(toe, [5.2, 3.2, 2.55], coat);
    for (let i = -1; i <= 1; i++) {
      m.ball(add(toe, 2.9, i * 1.86, -0.4), [2.54, 1.36, 1.88], light);
      m.rod(add(toe, 4, i * 1.86), add(toe, 6, i * 1.86, -1.4), 1.1, 0.12, ivory);
    }
  } else {
    m.rod(add(toe, 1, 0, -2.4), add(toe, 0, 0, 1.35), 3.4, 2.42, obsidian, 10);
    m.rod(add(toe, 0.45, 0, -1.86), add(toe, 0.7, 0, -2.28), 3.3, 3.52, k === 'ember' || bony ? jewel : steel, 10);
  }
  if (['ember', 'saint', 'grave', 'bear', 'lynx', 'boar'].includes(k)) {
    m.rod(lerp(joint, ankle, 0.18), lerp(joint, ankle, 0.82), 3.3 * thick, 2.45 * thick, a.coat[5]);
    m.rod(lerp(joint, ankle, 0.12), lerp(joint, ankle, 0.26), 3.65 * thick, 3.45 * thick, leather);
    m.ball(add(lerp(joint, ankle, 0.39), 0.5, s * 2.72 * thick), 1.08, jewel);
  }
}
function saddle(m, a) {
  const {
    k,
    bob,
    coat: [, , light, , cloth, rim, jewel],
  } = a;
  const seat = [-1, 0, 35.2 + bob],
    H = (x, y, z) => add(seat, x, y, z);
  // Quilted blanket bends around the ribs, with two suspended tails.
  for (const s of pair) {
    const panels = [];
    for (let i = 0; i < 6; i++) {
      const u = i / 5;
      panels.push(
        Array.from({ length: 11 }, (_, j) => {
          const x = 2 * (j - 5);
          return H(x - u * 1.6, s * (1 + 11 * sin(u * 1.78)), 1 - 17 * u * u - (j < 5 ? 2 : 1) * u * (1 + cos(x * 0.44)));
        }),
      );
    }
    m.surface(panels, (i, j) => (i === 4 || j === 0 || j === 9 ? rim : cloth), false);
    m.rod(H(6, s * 8, 0), H(5, s * 11, -14), 1.15, 1.05, leather);
    m.ball(H(-3, s * 12, -10), [3.1, 1.2, 3.75], rim);
    m.ball(H(-3, s * 13, -10), [1.6, 0.8, 2.2], jewel);
    m.rod(H(14, s * 9, -5), H(1, s * 10, -11), 1.38, 1.5, harness);
    for (let i = 0; i < 4; i++) m.ball(H(3 + i * 3, s * 10.92, -10 + i * 1.34), 0.67, sun, 6, 4);
  }
  m.ball(H(0, 0, 1.85), [10.3, 8.42, 3.6], leather);
  box(m, H(-6, 0, 4.7), [2.1, 7.7, 3.1], harness);
  box(m, H(7, 0, 3.6), [1.9, 6, 1.8], rim);
  if (k === 'mule' || k === 'porter') {
    for (const s of pair) {
      box(m, H(-1, s * 11, 1), [12.8, 6.7, 9.8], leather);
      box(m, H(-1, s * 11, 8.7), [13.5, 7.12, 3.4], cloth);
      for (const x of [-8, 6]) box(m, H(x, s * 11, 1.28), [1.2, 7.26, 10.5], harness);
      m.ball(H(-1, s * 18, 4), [2, 0.7, 2.4], gold);
    }
    m.rod(H(-7, -13, 15), H(-7, 13, 15), 5.94, 5.94, 'cd28741', 15);
    for (const s of pair) m.rod(H(-7, s * 5, 15), H(-7, s * 7, 15), 6.13, 6.13, harness, 12);
  } else if (k === 'lancer') {
    const lean = 0.11 * sin(a.angle - 0.7);
    const P = (x, y, z) => H(x + lean * z, y, z);
    for (const s of pair) {
      arc(m, [P(-1, s * 4, 5), P(5, s * 11.6, 1), P(2, s * 12.6, -12)], [4.2, 3.8, 2.9], [harness, steel]);
      m.ball(P(4, s * 12.6, -12), [4, 3, 2.9], leather);
      m.rod(P(0, s * 5, 22), P(3, s * 9, 16), 4.25, 3.2, cloth);
      m.rod(P(3, s * 9, 16), P(12, s * 6, 12), 3.4, 2.6, steel);
      m.ball(P(12, s * 6, 12), 2.95, harness);
      m.ball(P(0, s * 6, 22), [6, 4.5, 5.5], steel);
    }
    m.rod(P(0, 0, 4), P(1, 0, 23), 6.6, 8.4, cloth, 12);
    m.rod(P(0, 0, 12), P(0.2, 0, 15), 7.5, 7.7, leather);
    m.ball(P(1, 0, 31), [7.3, 6.7, 8.25], steel);
    m.rod(P(1, 0, 31), P(1, 0, 33), 7.69, 7.54, harness);
    m.rod(P(2, 0, 33), P(2, 0, 34.1), 7.78, 7.42, gold);
    m.rod(P(9, 0, 34), P(7, 0, 25), 1.35, 1.1, gold);
    arc(m, [P(1, 0, 39), P(-7, 0, 42), P(-20, 0, 35 + sin(a.angle))], [2.9, 3.15, 0.1], cloth);
  }
}
function tail(m, a, start) {
  const {
    k,
    run,
    angle,
    coat: [coat, dark, light, mane, , , stone],
  } = a;
  const fire = k === 'ember' || k === 'grave' || k === 'saint',
    cat = k === 'lynx' || k === 'glasswing';
  if (k === 'bear') {
    m.ball(start, 4.3, coat);
    return;
  }
  const tracks = [];
  for (let i = 0; i < 8; i++) {
    const u = i / 7,
      swing = sin(angle - 0.45 * i);
    const dx = cat ? -30 * u : -8 * sin(u * PI * 0.5) - (run ? 17 : 7) * u;
    const h = cat ? 6 * sin(u * PI * 1.6) + 14 * u * u : 6 * sin(u * PI * 2 + 0.35) - 16 * u;
    tracks.push(add(start, dx, 5 * u * sin(angle - u * 3), h + u * (run ? 12 : 3) + 4 * u * swing));
  }
  if (k === 'cow' || k === 'boar') {
    arc(m, tracks, [1.3, 1.35, 1.15, 1.1, 1.07, 1.27, 1.3, 0.85], coat);
    m.rod(tracks[6], add(tracks[7], -3, 0, -5), 2.8, 0.45, dark);
  } else if (cat) {
    arc(m, tracks, [3.2, 3.2, 2.8, 2.7, 2.48, 2.74, 2.58, 1.32], [coat, dark, coat, dark, coat, mane, light]);
    for (let i = 1; i < 7; i++) m.ball(tracks[i], 2.78, i % 2 ? dark : coat);
    m.ball(tracks.at(-1), 2.63, stone);
  } else {
    for (let j = -1; j <= 1; j++) {
      const strand = tracks.map((v, i) => add(v, (2.05 * j * i) / 7, j * 1.4, j * 1.4 * sin(angle - 0.8 * i + j) + i * 0.53 * j));
      arc(m, strand, [2.5, 2.97, 3.31, 3.66, 3.3, 2.61, 2.12, 0.08], fire ? (j ? mane : stone) : j === 1 ? dark : mane, 8);
    }
    if (fire)
      for (let i = 1; i <= 5; i++)
        m.rod(
          add(tracks[i], 0, 2),
          add(tracks[i], -4 - run * 3, 3, 6 + 4 * sin(i + 2 * angle)),
          2.72,
          0.05,
          i % 2 ? stone : mane,
        );
  }
}
function horseFace(m, a, shoulder) {
  const {
    angle,
    run,
    k,
    pitch,
    coat: [coat, deep, light, mane, cloth, rim, jewel],
  } = a;
  const bony = k === 'grave' || k === 'saint',
    mule = k === 'mule',
    elk = k === 'veil',
    ember = k === 'ember';
  const head = add(shoulder, 14 + 3.7 * run, 0, 24 + 0.48 * pitch - (mule ? 3 : 0));
  const H = (x, y, z) => add(head, x, y, z);
  m.rod(shoulder, H(-2, 0, -1.5), 10, 6, coat, 14);
  // Crest and independently deflected locks.
  for (let j = 0; j < 9; j++) {
    const u = (j + 0.1) / 9,
      K = lerp(add(shoulder, -5, 0, 6), H(-6, 0, 3), u);
    const wave = sin(angle - j * 0.51);
    m.rod(K, add(K, -6.1 - run * 3, 1.2 * wave, 5.5 + wave * 2.46), 3.8, 0.12, ember && j % 2 ? jewel : mane);
    m.rod(K, add(K, -3, 6.4, 1 + 2 * wave), 2.6, 0.13, bony && j % 2 ? jewel : mane);
  }
  m.ball(head, [8.2, 6.8, 8.1], coat, 13);
  m.rod(H(3, 0, 1), H(15, 0, -8.4), 6.5, 4.18, coat, 11);
  m.ball(H(14, 0, -8), [4.9, 4.25, 4.15], bony || mule ? light : deep);
  for (const s of pair) {
    const tear = sin(2 * angle + s);
    const ear = H(-4 + s * 1.2, s * 3, 4);
    const tips = add(ear, -4.72 + 2 * tear, s * 2.14, (mule ? 16 : 10) + 0.5 * tear);
    m.rod(ear, tips, mule ? 3.38 : 2.64, 0.16, coat, 8);
    m.rod(add(ear, 1.76, 0, 0.12), add(tips, 0, 0, -1), 1.67, 0.07, deep, 6);
    m.ball(H(16.6, s * 3.46, -7.3), [1.62, 0.82, 1.06], obsidian);
    m.ball(H(4.45, s * 5.68, 1.66), [2.2, 1.2, 1.88], obsidian);
    m.ball(H(4.88, s * 6.36, 1.78), [1.15, 0.83, 0.99], bony || elk || ember ? jewel : 'pbd8131');
    m.ball(H(5.46, s * 6.92, 2.24), 0.39, '!ffd99c', 5, 4);
    // Brow, bit and cheek pieces.
    m.rod(H(0, s * 5.6, 6.2), H(-1, s * 6.6, -5.46), 1.05, 1.08, harness);
    m.rod(H(0, s * 6.69, -4.58), H(12, s * 4.69, -8.39), 0.86, 1.08, leather);
    m.rod(H(9, s * 4.74, -0.44), H(12, s * 4.41, -10.5), 0.92, 0.92, rim);
    m.ball(H(12, s * 4.87, -8.39), 1.84, rim);
    m.ball(H(-1.2, s * 6.76, -3), 1.6, gold);
    if (!mule)
      arc(
        m,
        [H(12, s * 5.52, -8.39), add(shoulder, 12, s * 8, 3), add(shoulder, -3, s * 8.5, 10)],
        [0.61, 0.71, 0.61],
        harness,
        6,
      );
    if (elk) {
      const A = H(-2, s * 5, 4),
        B = H(-1, s * 9, 14),
        C = H(-7, s * 14, 22),
        D = H(-16, s * 18, 27);
      arc(m, [A, B, C, D], [2.31, 1.7, 1.12, 0.08], ivory, 7);
      for (const [root, d, u] of [
        [B, 8, 9],
        [C, 1, 10],
        [lerp(C, D, 0.51), -4, 8],
      ]) {
        m.rod(root, add(root, d, 2 * s, u), 1.53, 0.17, ivory);
        m.ball(add(root, d, 2 * s, u), 1.08, jewel);
      }
    }
    if (ember || bony) {
      m.rod(H(-4, s * 4, 5), H(1, s * 8, 8), 3.38, 2.34, rim);
      m.rod(H(1, s * 8, 8), H(-3, s * 10, 17), 2.54, 0.03, rim);
      m.face([H(3, s * 6.6, 6), H(11, s * 4.1, -0.4), H(7, s * 5.8, -1), H(1, s * 6.6, 4)], rim);
    }
  }
  if (k === 'courser' || k === 'lancer' || k === 'porter') {
    // A white blaze runs from the eye-line down the bridge of the nose, narrowing at the muzzle.
    const B = [H(6.11, 0, 6.25), H(10.5, 0, 4.14), H(14, 0, -1.31), H(17, 0, -5.1)];
    arc(m, B, [2.07, 1.66, 0.65, 0.51], 'cdec5a5', 8);
  }
  m.rod(H(8, -3.8, 0.12), H(8, 3.8, 0.12), 0.94, 0.94, rim);
  m.ball(H(5.8, 0, 5.3), [2.1, 2.65, 2.1], rim);
  m.ball(H(7, 0, 5.87), 1.54, jewel);
  if (k === 'saint') loop(m, H(-3, 0, 21.6), 13, 0.92, '!ffdb79', 0.24);
}
function broadHead(m, a, shoulder) {
  const {
    k,
    pitch,
    angle,
    coat: [coat, deep, light, mane, cloth, rim, jewel],
  } = a;
  const cow = k === 'cow',
    boar = k === 'boar',
    bear = k === 'bear',
    cat = k === 'lynx' || k === 'glasswing';
  const head = add(shoulder, 13, 0, (cow ? 9 : 5) + 0.8 * pitch);
  const H = (x, y, z) => add(head, x, y, z);
  if (bear || cat) {
    // Soft ruff seals the cheek to the shoulder even on the lowest point of a stride.
    for (const s of pair)
      for (let j = 0; j < 5; j++) {
        const F = add(shoulder, 4, s * 8.58, 6 - j * 2.8);
        m.rod(F, add(F, -6.75, s * 3.5, 2 - j * 1.24 + sin(angle + j * 0.9)), 3.31, 0.14, j % 2 ? coat : light, 9);
      }
  }
  m.rod(shoulder, head, 10.6, 9.35, coat, 14);
  m.ball(head, [11.98, 10.5, 10.7], coat, 14);
  for (const s of pair) {
    const ear = H(-4, s * 6.28, 7.3);
    if (cow) {
      m.rod(ear, H(-8, s * 14, 5.73 + sin(angle)), 3.3, 0.62, deep);
      const A = H(0, s * 8, 6),
        B = H(3, s * 14, 11);
      arc(m, [A, B, H(10, s * 17, 16)], [3.1, 1.62, 0.17], ivory);
      m.rod(H(-1, s * 8, 5), H(1, s * 8, -8), 1.07, 1.18, leather);
    } else if (bear) {
      m.ball(ear, 4.92, coat);
      m.ball(add(ear, 2.3, s * 1.96, 1), 2.9, deep);
    } else {
      const tip = H(-6.8 + 1.8 * sin(angle + s), s * 10, 18);
      m.rod(ear, tip, 4.71, 0.12, coat);
      m.rod(add(ear, 3.2, s * 0.98), tip, 2.95, 0.2, deep);
      if (cat) m.rod(tip, add(tip, -4, s, 4.71), 1.28, 0.11, mane);
    }
    if (!cow)
      for (let j = 0; j < 5; j++) {
        const p = H(-4, s * 7.48, 6 - j * 2.4);
        m.rod(p, add(p, -6.9 + sin(angle + j), s * 4.8, 2 - j * 1.72), 3.64, 0.02, j % 2 ? mane : coat);
      }
    m.ball(H(7, s * 7.38, 2.4), [2.08, 1.72, 1.86], obsidian);
    m.ball(H(8.05, s * 8.17, 2.56), 1.02, cat || boar ? jewel : 'p93542f');
    m.ball(H(8.39, s * 8.63, 2.86), 0.46, '!f1ffff', 5, 4);
    if (!cow) m.rod(H(4.8, s * 9.3, 5.44), H(10.5, s * 6.5, 3.39), 1.83, 0.84, boar ? mane : coat);
    if (boar) {
      const jaw = H(10, s * 4.4, -5);
      arc(m, [jaw, add(jaw, 6, s * 4), add(jaw, 9, s * 6, 5), add(jaw, 9.5, s * 6, 12)], [2.7, 2.22, 1.43, 0.04], ivory);
    }
  }
  const nose = H(boar ? 16.3 : cow ? 13.92 : bear ? 13 : 10, 0, -3.6);
  m.rod(H(4, 0, 0), nose, 6.74, boar || cow ? 5.87 : 4.86, cat || bear ? light : coat);
  if (cow || boar) {
    m.ball(nose, [3.46, 6.47, 5.3], light);
    for (const s of pair) m.ball(add(nose, 3.1, s * 2.4, 0.4), [1.12, 1.09, 1.65], deep);
  } else {
    for (const s of pair) m.ball(add(nose, 0.62, s * 2.44, -0.65), [3.97, 3.4, 3.5], light);
    m.ball(add(nose, 3.62, 0, 1), [2.28, 3, 2.12], obsidian);
  }
  if (boar)
    for (let i = 0; i < 7; i++) {
      const root = H(-i * 2.8, 0, 8 - i * 0.61);
      m.rod(root, add(root, -7, 0, 10 + 1.62 * sin(angle + i * 0.8)), 4.36, 0.06, mane);
    }
  if (bear || cat) {
    m.rod(H(2, 0, 7), H(-12, 1, 10), 2.57, 3.1, rim);
    m.ball(H(4, 0, 9.6), [2.78, 2.96, 2.05], jewel);
  }
}
function wingCovers(m, a, C) {
  const {
    angle,
    coat: [, , , , , rim, jewel],
  } = a;
  for (const s of pair)
    for (let i = 0; i < 3; i++) {
      const u = sin(angle * 2 - 0.7 * i);
      const base = add(C, -1, s * 7, 3);
      const tip = add(C, -27 + 3 * i, s * (15 + 5 * i + u * 4), 32 - 10 * i + u * 6);
      const edge = add(lerp(base, tip, 0.69), 4, s * 3, 4);
      const tail = add(lerp(base, tip, 0.87), -6, s * 2, -4);
      const mid = add(lerp(base, tip, 0.6), 2, s * 1.8, -1);
      for (const [x, y, c] of [
        [base, edge, 'c3f97a6'],
        [edge, tip, 'c8ce7e5'],
        [tip, tail, 'c557aaf'],
        [tail, base, 'c4564ae'],
      ])
        m.tri(mid, x, y, c);
      m.rod(base, tip, 0.92, 0.31, jewel);
      m.rod(base, edge, 1, 0.48, rim);
      m.ball(mid, 1.43, jewel);
    }
}
export function steed(m, a) {
  const {
    k,
    bob,
    pitch,
    angle,
    run,
    short,
    coat: [coat, deep, light, mane, cloth, rim, jewel],
  } = a;
  const hip = [-15.4, 0, 25 + bob - 0.45 * pitch],
    shoulder = [14, 0, 26.8 + bob + 0.54 * pitch];
  const heavy = short && k !== 'glasswing' && k !== 'lynx',
    r = heavy ? 12 : 9.8;
  const bony = k === 'grave' || k === 'saint';
  for (const s of pair) {
    limb(m, a, s, false, add(hip, 0, s * 5.6, -1.4));
    limb(m, a, s, true, add(shoulder, 0, s * 5.6, -1));
  }
  m.rod(hip, shoulder, r - 1.2, r, bony ? deep : coat, 16);
  m.ball(hip, [11.8, r + 1, 12], coat, 14);
  m.ball(shoulder, [11, r + 1, r + 1.83], coat, 14);
  m.ball([0, 0, 23 + bob], [19, r, 9.3], bony ? deep : coat, 14);
  tail(m, a, add(hip, -9, 0, 3));
  if (short) broadHead(m, a, shoulder);
  else horseFace(m, a, shoulder);
  for (const s of pair) {
    if (!heavy && !bony) {
      for (let j = 0; j < 4; j++) {
        const o = add(hip, -6 + 2.64 * j, s * (r + 0.18), 3 - 3 * (j % 2));
        m.ball(o, [1.52, 1.25, 1.64], k === 'lynx' ? deep : light, 7, 4);
      }
    }
    if (k === 'cow' || k === 'lynx') {
      for (const [root, n] of [
        [hip, 4],
        [shoulder, 3],
      ]) {
        for (let j = 0; j < n; j++) {
          const point = add(root, -6 + 3.8 * j, s * (r + 0.43 - (j === 0 ? 1.52 : 0)), 4.4 - 3.1 * (j % 3));
          m.ball(point, [k === 'cow' ? 4.38 : 1.73, 1.09, k === 'cow' ? 5.15 : 2.67], deep, 7, 5);
        }
      }
    }
    if (bony || k === 'ember' || k === 'bear' || k === 'boar') {
      for (const link of [hip, shoulder]) {
        const d = link === hip ? -1 : 1;
        const A = (x, y, z) => add(link, x * d, y * s, z);
        for (let i = 0; i < 3; i++) {
          const p = A(-6 + i * 5, r + 0.64, 3);
          m.rod(add(p, 0, 0, 5), add(p, -0.75, s * 1.48, -4.8 + i * 0.62), 3.44, 1.62, i === 1 ? rim : cloth, 7);
          m.ball(add(p, 0, s * 3.6, 2.47), 0.86, sun, 6, 4);
          m.rod(add(p, -1.05, s * 3.65, 1.53), add(p, -0.26, s * 3.13, -4.4 + i * 0.62), 0.38, 0.22, gold, 6);
        }
        m.rod(A(-7, r + 1.4, 8), A(4, r + 0.45, 7), 1.39, 1.39, rim);
        if (k !== 'bear') m.rod(A(3, 6, 6), A(5, 9, 14), 2.1, 0.04, rim);
      }
    }
    if (bony) {
      for (let j = 0; j < 6; j++) {
        const p = [-10 + j * 4, s * 7, 32 + bob];
        arc(m, [p, add(p, -2, s * 5, -8), add(p, 0, s * 3, -16)], [1.4, 1.35, 0.53], ivory);
      }
    }
  }
  if (k === 'glasswing') wingCovers(m, a, hip);
  saddle(m, a);
}
