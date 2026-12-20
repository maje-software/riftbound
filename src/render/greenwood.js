// Ranger rig for the campaign. A fitted jerkin, laced greaves, split mantle, travelling hood and braced recurve.
import { tools, points, mix, add, sub, ease, cross, unit, TAU } from './graveCraft.js';
import { appearance } from '../player/appearance.js';
import { likeness, tail } from './adeptVisage.js';
import { pauldrons, plant } from './lineage.js';
import { bowPose, longbow, quiver } from './yew.js';

const { sin, cos, PI, sqrt, min, max, abs } = Math;
const sides = [-1, 1];
const pine = 'c1c483a',
  hemlock = 'c317050',
  shade = 'c102c2a',
  wool = 'c5e8958';
const leather = 'l754229',
  burnish = 'l9b5931',
  strap = 'l3c2924',
  sole = 'l221b1c',
  hide = 'l583129',
  linen = 'cb0a17d',
  rivet = 'pcea268',
  darkbrass = 'm805633';
const quality = { Uncommon: 'g659563', Rare: 'g2f86c7', Epic: 'g9361c4', Legendary: 'pf8c34b' };
const gate = (t, a, b) => ease((t - a) / (b - a));
function hinge(a, b, pole, length) {
  const d = sub(b, a),
    f = unit(d),
    j = unit(cross(cross(f, pole), f));
  return add(mix(a, b, 0.5), j, sqrt(max(0.56, length * length - 0.25 * (d[0] ** 2 + d[1] ** 2 + d[2] ** 2))));
}
function frame(o, yaw, lean = 0, width = 1, height = 1) {
  const c = cos(yaw),
    s = sin(yaw),
    q = cos(lean),
    r = sin(lean);
  return (x, y, z) => {
    const xx = x * q + z * height * r;
    return [o[0] + xx * c - y * width * s, o[1] + xx * s + y * width * c, o[2] + z * height * q - x * r];
  };
}
function movement(p) {
  const { hero, time: t, phase, attack, hit, cast, down = 0 } = p;
  const race = hero.raceId,
    female = hero.bodyId === 'female',
    equip = hero.look || {};
  const costume = appearance(hero),
    trim = 'c' + costume.dye.slice(1);
  const run = p.run * (1 - down),
    step = sin(phase) * run,
    flight = (p.flight || 0) * (1 - down),
    lag = p.trailing || 0,
    dash = p.dash || 0,
    tumble = p.fall || 0;
  const high = cast === 'salvo',
    thorn = p.slot === 4;
  const age = cast === 'whistle' || cast === 'brace' ? -1 : high ? attack * (p.slot === 7 ? 0.62 : 0.82) : attack;
  const whistle = cast === 'whistle' ? gate(attack, 0, 0.12) * (1 - gate(attack, 0.34, 0.58)) : 0;
  const brace = cast === 'brace' ? gate(attack, 0, 0.13) * (1 - gate(attack, 0.34, 0.56)) : 0;
  const attackWeight = 1 - down;
  const aim = gate(age, 0, 0.081) * (1 - gate(age, 0.273, 0.552)) * attackWeight;
  const draw = gate(age, 0.012, 0.102) * (1 - gate(age, 0.12, 0.154)) * attackWeight;
  const kick = gate(age, 0.12, 0.16) * (1 - gate(age, 0.16, 0.33)) * attackWeight;
  const pitch = aim * (high ? (p.slot === 7 ? 0.866 : 0.68) : thorn ? -0.424 : 0.008);
  const breath = sin(t * 2.36 + 0.51),
    travel = p.travelX ?? 1,
    strafe = p.travelY || 0;
  const width = (female ? 0.904 : 1.052) * (race === 'stonekin' ? 1.052 : 1);
  const root = [
    -2.68 * hit + 4.83 * dash - 1.69 * draw + 0.67 * aim,
    1.49 * step + 1.33 * strafe * run + 0.35 * breath,
    33.1 + run * (-1.47 + 1.48 * cos(2 * phase)) + 0.38 * breath - 2.12 * aim - 6.1 * brace - 4.3 * whistle - 22 * down,
  ];
  const yaw =
    0.24 + step * 0.19 * travel + 0.87 * aim - 0.28 * whistle - 0.39 * brace + 0.16 * lag + 0.2 * strafe * run + 0.035 * breath;
  const lean =
    0.063 +
    0.33 * dash +
    0.134 * flight +
    0.26 * run * travel -
    hit * 0.26 -
    kick * 0.114 -
    0.19 * pitch +
    0.21 * brace +
    0.22 * whistle +
    down * 1.14 +
    0.018 * breath;
  const L = frame(root, -step * 0.153 * travel + 0.37 * strafe * run - 0.09 * aim);
  const T = frame(root, yaw, lean, width, female ? 0.973 : 1);
  const head = T(1.02, 0, 30.1 + 0.26 * breath);
  const G = frame(
    head,
    0.096 + 0.053 * sin(t * 1.37) - aim * 0.098 + 0.27 * (p.look || 0) * (1 - aim),
    lean * 0.34 + 0.017 * cos(t * 1.4) - 0.46 * pitch - 0.234 * whistle + 0.12 * brace + 0.87 * down,
  );
  const F = (x, y, z) => G(x * 1.123, y * 1.123, z * 1.123);
  const metal = equip.chest?.rarity === 'Legendary' ? 'pd6b46e' : 'mb88953';
  return {
    ...costume,
    t,
    run,
    step,
    phase,
    female,
    race,
    trim,
    down,
    flight,
    lag,
    dash,
    tumble,
    brace,
    whistle,
    age,
    aim,
    draw,
    kick,
    pitch,
    T,
    L,
    F,
    root,
    width,
    breath,
    p,
    equip,
    hit,
    metal,
    gem: 'g20bd9f',
    rim: rivet,
    grade: quality[equip.mainhand?.rarity] || 'g24a585',
  };
}

function boots(u, v) {
  const { turn, rod, curl, ball } = u,
    { L, p, run, aim, whistle, brace, phase, down, metal, trim } = v;
  for (const s of sides) {
    const angle = phase + (s < 0 ? PI : 0),
      lift = run * max(0, cos(angle));
    const hip = L(0, s * 4.28, 0),
      foot = [
        -s * (1 - run) * (5.31 + aim * 4.67) + sin(angle) * run * 12 - 1.54 * lift,
        s * (5.42 + aim * 1.49),
        3.44 + 9.1 * lift,
      ];
    plant(foot, s, p, 2.62 * brace + whistle);
    const knee = hinge(hip, foot, [1, 0.24 * s, 0.14], 15.87);
    const B = frame(
      foot,
      s * (0.154 + 0.17 * aim) * (1 - run) + run * (p.travelY || 0) * 0.34,
      0.395 * lift - 0.11 * max(0, sin(angle)) * run - 0.47 * down,
    );
    turn(
      B,
      [
        [-3.35, 5.55, 2.69, 1.94],
        [-2.65, 5.69, 2.77, 1.94],
        [-1.91, 5.55, 2.6, 1.96],
        [-0.71, 4.91, 2.49, 1.61],
        [0.52, 3.71, 2.45, 0.57],
        [2.66, 2.65, 2.4],
      ],
      (i) => [sole, strap, hide, leather, hide][i],
    );
    const leg = (x, w) => [...mix(foot, knee, x), w],
      thigh = (x, w) => [...mix(knee, hip, x), w];
    curl(
      [
        leg(0.08, 2.46),
        leg(0.16, 2.55),
        leg(0.3, 2.42),
        leg(0.68, 3.47),
        leg(0.74, 3.86),
        leg(0.84, 3.96),
        leg(0.9, 3.04),
        leg(1, 3.23),
        thigh(0.34, 3.67),
        thigh(0.66, 4.24),
        thigh(1, 4.25),
      ],
      (i) => [strap, hide, leather, strap, burnish, hide, 'c414332', 'c434739', 'c5b6149', 'c383c30'][i],
      12,
      1,
    );
    for (const q of [0.19, 0.63])
      rod(mix(foot, knee, q), mix(foot, knee, q + 0.068), q < 0.3 ? 2.71 : 3.47, strap, q < 0.3 ? 2.67 : 3.66);
    rod(mix(knee, hip, 0.54), mix(knee, hip, 0.644), 4.21, hide, 4.32);
    ball(add(mix(knee, hip, 0.57), [1, s * 4.07, 0.22]), 0.69, metal);
    const cap = add(knee, [2.1, 0.21 * s, 0.12]);
    ball(cap, [1.96, 3.17, 3.51], hide);
    rod(add(cap, [1, 0, 1.94]), add(cap, [1, 0, -2.61]), 1.7, leather, 0.48);
    if (u.m.fine)
      for (let j = 0; j < 4; j++) {
        const k = 0.29 + 0.079 * j;
        const a = add(mix(foot, knee, k), [2.31 + 0.18 * j, s * 1.11, 0.19]);
        const b = add(mix(foot, knee, k + 0.073), [2.43 + 0.18 * j, -s * 1.11, 0.19]);
        rod(a, b, 0.18, linen);
      }
  }
}
function mantle(u, v) {
  const { m } = u,
    { T, t, run, aim, lag, flight, dash, down, phase, trim } = v;
  const wing = v.race === 'vulpin' || v.race === 'dreadborn';
  const wind = min(1, 0.84 * run + 0.92 * flight + 0.81 * dash + 0.28 * aim);
  // Front hems are short enough for a high stride, extending to a divided travelling cloak on the back.
  // A fixed root at the collar and a progressively delayed travelling wave keep the cloth attached.
  for (const s of sides) {
    const count = m.fine ? 14 : 9,
      columns = m.fine ? 11 : 7;
    const row = (q, a) => {
      const fold = sin(4.64 * a + 0.12 * lag + q * 2.07);
      const ripple = sin(t * 3.91 - 5.61 * q + s * 0.82) + run * sin(phase - 3.73 * q);
      const hem = 39.4 - 6.8 * a * a - abs(a - 0.33) * 5 + 2.26 * fold;
      const flare = (1 - q) * 0.45 + q * 0.87;
      const x =
        -3.17 -
        2.6 * (1 - a) -
        q * (11 + 11 * wind) -
        q * q * (5 + 7.5 * wind) +
        a * a * 7.11 * q +
        1.36 * q * ripple +
        fold * flare;
      const y = s * (0.22 + a * (10 + q * 8.62) + q * q * (wing ? 7.12 : 2.15) + 1.31 * q * ripple) - q * lag * 4.2;
      const z = 20.77 - 1.64 * a - hem * q + wind * q * (15.3 + 2.63 * fold) + q * q * ripple * 2.47 + 0.72 * a * fold;
      const point = T(x, y, z);
      point[2] = max(1.08, point[2] + down * q * 6);
      return point;
    };
    const rows = points(count, (i, q) => points(columns, (j, a) => row(q, a)));
    m.surface(
      rows,
      (i, j) =>
        i === count - 2
          ? trim
          : j === 0 || j === columns - 2
            ? shade
            : i === count - 3
              ? pine
              : j % 3 === 1
                ? 'c2d634a'
                : hemlock,
      false,
    );
    // A second staggered row of pointed leaves, each hanging from the same yoke.
    for (let j = 0; j < 4; j++) {
      const a = j * 0.246 + 0.121;
      const length = 0.28 + 0.18 * (1 - a) + 0.038 * sin(t * 3 + j);
      m.surface(
        points(5, (_, k) =>
          points(5, (_, l) => {
            const p = row(k * length, a + (l - 0.5) * 0.288 * (1 - k * k));
            p[0] -= 0.72 + sin(k * PI) * 0.9;
            return p;
          }),
        ),
        (i, l) => (l === 0 || l === 3 ? pine : j % 2 ? wool : hemlock),
        false,
      );
    }
  }
}
function tunic(u, v) {
  const { turn, rod, ball, m } = u,
    { T, L, t, step, metal, gem, trim } = v;
  turn(
    T,
    [
      [-4.6, 0.1, 0.2],
      [-4.14, 5.44, 8.63],
      [-3.11, 5.67, 8.94],
      [1.23, 5.44, 8.42],
      [4.85, 5.13, 6.94],
      [8.11, 5.1, 6.42],
      [11.65, 5.86, 7.69, 0.22],
      [15.91, 6.28, 9.29, 0.34],
      [18.31, 5.39, 8.71, 0.24],
      [20.39, 4.23, 6.34],
      [21.32, 2.88, 3.05],
    ],
    (i) => [shade, trim, pine, pine, hide, leather, leather, hide, pine, shade][i],
  );
  rod(T(0, 0, 18.74), T(0.94, 0, 27.06), 2.99, 's' + v.skin.slice(1), 2.48);
  // The quiver strap runs continuously over the near shoulder down to the opposite belt buckle.
  const strapAt = (k, x, y, z) => T(x + abs(k) * 0.11, y + k * 1.68, z - k * 0.85);
  const keys = [
    [-3.2, 7.58, 18.41],
    [0.77, 7.5, 20.24],
    [5.44, 6.01, 17.26],
    [6.69, 3.41, 15.19],
    [6.94, 0.61, 13.22],
    [6.37, -2.12, 10.37],
    [4.42, -5, 7.38],
    [2.37, -6.28, 4.48],
  ];
  m.surface(
    keys.map((k) => [-1, -0.74, 0.74, 1].map((n) => strapAt(n, ...k))),
    (i, j) => (j === 1 ? strap : burnish),
    false,
  );
  for (let j = 1; j < 6; j++) ball(strapAt(0.61, ...keys[j]), 0.37, rivet);
  // Double belt, keeper loops and a visible clasp, plus a field pouch on the loose hip.
  turn(
    L,
    [
      [0.43, 5.98, 9.02],
      [1.28, 6.03, 8.94],
      [3.47, 5.84, 8.48],
      [4.1, 5.67, 8.37],
      [5.6, 5.58, 7.97],
    ],
    (i) => [burnish, strap, metal, hide][i],
  );
  turn(
    (x, y, z) => L(x + 6.31, y, 3.08 + z),
    [
      [-2.05, 0.53, 1.63],
      [-1.34, 0.93, 2.36],
      [1.23, 0.94, 2.4],
      [1.94, 0.55, 1.77],
    ],
    (i) => (i === 1 ? darkbrass : rivet),
    10,
  );
  ball(L(7.17, 0, 3), [0.75, 1.18, 1.25], gem);
  for (const s of sides) {
    const G = (x, y, z) => L(x, y * s, z);
    rod(G(4.68, 5.37, 1.01), G(4.4, 5.06, 5.21), 0.69, leather);
    ball(G(5.02, 5.48, 4.57), 0.42, metal);
    // Scalloped split coat panels clear the knees.
    const panel = points(6, (_, q) =>
      points(8, (_, a) => {
        const angle = 0.41 + a * 1.94;
        const r = 8.76 + q * (3 + 1.67 * v.run);
        return G(
          r * cos(angle) * 0.77 - q * v.run * 5.09,
          (r + 0.64) * sin(angle),
          1.17 - q * (10.64 + 4.9 * sin(a * PI)) + 0.72 * q * sin(t * 4 + a * 3 + s),
        );
      }),
    );
    m.surface(panel, (i, j) => (i === 4 ? trim : i === 3 ? shade : j === 0 ? pine : hemlock), false);
  }
  const P = (x, y, z) => L(x - 0.86, y + 8.8, z - 0.41 * step + 0.77);
  turn(
    P,
    [
      [-4.36, 0.1, 0.1],
      [-3.71, 3.1, 2.37],
      [0.6, 3.42, 2.27],
      [1.23, 3.54, 2.54],
      [3.62, 3.06, 2.18],
      [4.19, 1.31, 1.28],
    ],
    (i) => [strap, leather, strap, burnish, hide][i],
    10,
  );
  rod(P(0.21, 2.3, -2), P(0.21, 2.31, 2.81), 0.83, hide);
  ball(P(0.21, 2.93, -0.09), 0.66, rivet);
  // A gathered scarf hangs asymmetrically over the shoulder, held by a chased bronze pin.
  for (let i = 0; i < 3; i++) {
    const z = 17.97 + i * 1.89;
    const r = 6.01 - i * 0.58;
    const C = (x, y, h) => T(x + 0.47, y, z + h + 0.21 * y - 0.82 * x + 0.52 * sin(0.91 * y + i));
    turn(
      C,
      [
        [-0.34, r - 0.82, r + 0.49],
        [0.63, r, r + 1.04],
        [1.51, r - 0.34, r + 0.54],
        [2.01, r - 0.96, r + 0.36],
      ],
      (j) => (j === 0 ? shade : i === 2 ? wool : hemlock),
    );
  }
  const site = T(5.16, 5.05, 16.92);
  ball(site, [1.62, 2.34, 2.52], metal);
  for (const s of sides) {
    const base = add(site, [1.1, 1.29, 0.42]);
    const mid = T(7.92, 4.72 + s * 1.21, 15.63);
    const end = T(7.56, 4.45 + s * 3.41, 14.14);
    rod(base, mid, 0.39, rivet, 0.81);
    rod(mid, end, 0.81, metal, 0.08);
  }
  // A pale cord anchor the brooch across the collar.
  const arc = points(8, (_, f) => T(5.98 + 2.08 * sin(f * PI), 4.93 - 10.2 * f, 17.41 - 3.78 * sin(f * PI)));
  for (let j = 1; j < arc.length; j++) rod(arc[j - 1], arc[j], 0.28, rivet);
  ball(T(8.21, 0.02, 13.22), 1.04, metal);
  ball(add(site, [0.93, 0.92, 0.1]), 1.42, gem);
}
function hood(u, v) {
  const { m, curve, ball, rod, turn } = u,
    { F, T, metal, trim, t, equip, gem, cut, draw, lag } = v;
  // Following the chosen hairstyle, chisel a bill with a stitched lining or let it bunch at the neck.
  const open = cut === 2 || cut === 3 || cut === 4;
  if (open) {
    turn(
      (x, y, z) => T(x - 3.18, y, z + 20.4 - x * 0.21),
      [
        [-3.97, 3.2, 6.33],
        [-1.61, 4.73, 8.72],
        [1.5, 5.04, 9.18],
        [2.11, 4.87, 9.27],
        [3.76, 4.62, 8.82],
        [4.13, 4.33, 8.64],
        [3.74, 4.18, 8.52],
        [1, 2.12, 5.97],
      ],
      (i) => [pine, hemlock, wool, pine, trim, shade, shade][i],
    );
    if (equip.head) {
      for (const s of sides)
        curve(
          F,
          [
            [4.81, 0, 1.91, 0.34],
            [3.12, 4 * s, 1.63, 0.47],
            [-0.69, 5.04 * s, 1.73, 0.63],
          ],
          metal,
          7,
        );
      ball(F(4.85, 0, 1.97), 0.99, gem);
    }
    return;
  }
  const profile = [
    [-11.74, 4.36, 0.07, 0.07],
    [-9.43, 3.03, 4.65, 4.44],
    [-6.31, 0.04, 6.87, 7.92],
    [-2.6, 0.23, 7.03, 8.38],
    [0.63, 0.92, 6.83, 8.22],
    [2.86, 0.94, 6.91, 7.54],
    [3.27, 0.84, 6.79, 7.38],
    [3.59, 0.63, 6.66, 7.21],
    [3.6, 0.41, 6.35, 6.93],
    [2.21, 0.32, 5.86, 6.03],
    [-1, 0, 4.72, 5.44],
    [-3, 0, 0.14, 0.16],
  ];
  const rows = profile.map(([x, z, w, h], i) =>
    points(m.fine ? 28 : 18, (j) => {
      const a = (TAU * j) / (m.fine ? 28 : 18),
        b = cos(a),
        d = sin(a),
        edge = i > 2 ? 1 : 0;
      const wrinkle = 1 + 0.021 * sin(5 * a + 0.46 * x) + 0.014 * sin(8 * a + 3 * t);
      const bill = max(0, b) ** 8;
      return F(
        x + edge * (b * 1.56 + bill * 2.87),
        d * w * wrinkle + max(0, -x - 6) * (0.13 * sin(4 * t) + lag * 0.28),
        z + h * b * wrinkle - edge * (bill * 2.93 + max(0, -b) * 2.28) + max(0, -x - 6) * (0.06 * sin(4 * t) + v.run * 0.52),
      );
    }),
  );
  m.surface(rows, (i) => [pine, 'c295e44', 'c2a5b47', hemlock, 'c285439', trim, wool, shade, shade, 'c152322', 'c152322'][i]);
  // Small pressed leaf at the high point of the hood. No luminous crown at level one.
  for (const s of sides) {
    const K = (x, y, z) => F(x, y * s, z);
    curve(
      K,
      [
        [7.69, 0.12, 4.81, 0.12],
        [6.41, 2.56, 5.39, 0.34],
        [4.13, 4.12, 6.29, 0.09],
      ],
      metal,
      6,
    );
    if (equip.head)
      curve(
        K,
        [
          [4.88, 4.67, 5.37, 0.32],
          [1.22, 6.62, 3.28, 0.49],
          [-1.69, 6.9, 2.23, 0.12],
        ],
        rivet,
        6,
      );
  }
  if (equip.head) ball(F(7.56, 0, 4.97), 0.91, gem);
  // A side pin secures two barred grouse feathers.
  for (let i = 0; i < 2; i++) {
    const tip = -8.7 - i * 2.91;
    const a = F(2, 6.63, 1.34),
      b = F(tip, 7.31 + i * 1.32, 9.1 - i * 4.13 + 0.31 * sin(t * 3.31) + 0.7 * draw);
    const plume = points(8, (_, f) =>
      points(3, (_, r) => {
        const pt = mix(a, b, f);
        const size = sin(f * PI) ** 0.76;
        pt[2] += (r - 0.45) * 3.53 * size;
        pt[1] += size * (1.32 + 0.33 * sin(PI * r));
        pt[0] += (r - 0.5) * 1.33 * size;
        return pt;
      }),
    );
    m.surface(plume, (k, l) => (k === 4 || k === 6 ? linen : i === 1 ? pine : l ? 'cb55332' : 'cb9853e'), false);
    rod(a, b, 0.19, metal, 0.06);
  }
  ball(F(2, 6.66, 1.34), 0.95, rivet);
}

function arms(u, v, b) {
  const { T, F, metal, trim, gem, aim, draw, whistle } = v,
    { rod, ball, curl, m, turn } = u;
  for (const s of sides) {
    const left = s < 0,
      hand = left ? b.grip : b.free;
    const shoulder = T(0, 8.63 * s, 16.79 + draw * 0.41);
    const pole = left ? [-0.82, -0.34, -1] : [-0.76, 1.29, -0.89 + 1.36 * aim];
    const elbow = hinge(shoulder, hand, pole, 12.09);
    const upper = (k, r) => [...mix(shoulder, elbow, k), r],
      lower = (k, r) => [...mix(elbow, hand, k), r];
    curl(
      [
        upper(-0.09, 2.32),
        upper(0.06, 3.73),
        upper(0.3, 3.37),
        upper(0.45, 3.13),
        upper(0.54, 3.06),
        upper(0.61, 3.15),
        upper(0.76, 2.85),
        upper(0.91, 2.43),
        upper(1, 2.24),
        lower(0.09, 2.59),
        lower(0.16, 3.19),
        lower(0.26, 3.22),
        lower(0.66, 2.67),
        lower(0.76, 2.6),
        lower(0.94, 2.11),
        lower(1, 2.03),
      ],
      (i) =>
        [
          pine,
          pine,
          hemlock,
          trim,
          shade,
          'c8c8763',
          linen,
          shade,
          leather,
          strap,
          metal,
          left ? burnish : hide,
          strap,
          hide,
          strap,
        ][i],
      10,
      1,
    );
    for (let j = 0; j < 2; j++) {
      const a = mix(elbow, hand, 0.36 + 0.23 * j),
        b0 = mix(elbow, hand, 0.46 + 0.23 * j);
      rod(a, b0, 3.26 - 0.35 * j, strap, 3.15 - 0.34 * j);
      if (m.fine) ball(add(a, [0, s * (2.97 - 0.33 * j), 0.49]), 0.52, rivet);
    }
    // Leather finger tabs follow the nock right up to the release.
    ball(hand, [2.18, 2.07, 2.25], strap);
    for (let j = -1; j <= 1; j++) {
      const joint = left ? b.B(1.31, -0.23, j * 1.13) : add(hand, [1.07, -0.76, 1.03 * j]);
      ball(joint, [1.03, 1.15, 0.68], hide);
    }
    if (!left && whistle > 0.01) {
      rod(F(5.34, 0, -3.1), F(8.31, 0.12, -3.35), 0.71, metal, 0.93);
      ball(F(8.31, 0.12, -3.35), 0.92, gem);
    }
    // One padded shoulder faces the bowstring. The other carries small overlapping brass-edged scales.
    const K = (x, y, z) => T(x, (y + 8.08) * s, z + 16.65 + draw * 0.68);
    const opening = aim * (left ? 1 : 0.39);
    for (let j = 0; j < (left ? 2 : 3); j++) {
      const r = 4.91 - j * 0.16;
      const U = (x, y, z) => K(x + opening * j * 0.78, y + j * 1.48, z - j * 1.51 + 0.13 * x + 0.28 * y);
      turn(
        U,
        [
          [-1.68, 4.27, 3.36],
          [-0.98, r, 4.27],
          [-0.57, r + 0.13, 4.31],
          [0.41, 4.69, 3.96],
          [2.21, 3.11, 2.94],
          [3.07, 0.41, 0.52],
        ],
        (i) => (i === 0 ? strap : i === 1 ? metal : left ? leather : j % 2 ? hemlock : pine),
        12,
      );
    }
    if (!left) {
      ball(K(4.02, 2.36, 0.7), 1.2, metal);
      ball(K(4.72, 2.86, 0.7), 0.83, gem);
    }
  }
}

// Called for both the rotating creator portrait and independently posed players in the field.
export function greenwood(m, p) {
  const u = tools(m),
    v = movement(p);
  const b = bowPose(v);
  boots(u, v);
  tail(u, v);
  mantle(u, v);
  tunic(u, v);
  quiver(u, v);
  likeness(u, { ...v, rangerHood: v.cut === 0 || v.cut === 1, equip: {} });
  hood(u, v);
  arms(u, v, b);
  pauldrons(m, v.T, p);
  longbow(u, v, b);
  return { grip: b.grip, nock: b.nock };
}
