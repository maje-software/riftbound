// The Court's hunting beasts, the expedition creatures and the many-eyed horror beneath the Violet Seal.
import { soldier } from './knell.js';
const { sin, cos, PI, max } = Math,
  pair = [-1, 1],
  tau = 2 * PI;
const bone = 'bffe4b4',
  plate = 'm574d6e',
  gold = 'pe4ac56',
  ash = 'b887468',
  ink = 's22142c',
  coal = 'g251f35',
  lime = '!81ffc5';
function jaw(m, p) {
  const { t, step: s, lift: l, strike: b, wind: w } = p,
    x = b * 6 - w * 4,
    z = 28 + 1.3 * sin(t * 4.5) - w * 4 + b * 2;
  m.ball([0, 0, z], [22, 11, 10], coal);
  m.ball([12, 1, z + 2], [13, 13, 14], plate);
  for (const d of pair) {
    for (const a of pair) {
      const u = s * d * a,
        k = 6 * max(0, l * d * a),
        v = [a * 14, d * 7, z - 1],
        f = [a * 18 + 12 * u, d * 10, 3 + k];
      const j = [v[0] - a * 6 + 6 * u, d * 10, 12 + k];
      m.rod(v, j, 6, 3, ash);
      m.rod(j, f, 2.3, 1.6, bone);
      m.ball(j, 3.2, gold);
      m.ball(f, [5, 3.5, 3], plate);
      for (let i = 0; i < 3; i++)
        m.rod([f[0] + 3, f[1] + i * 1.6 - 1, f[2]], [f[0] + 7, f[1] + i * 1.6 - 1, f[2] - 2], 1, 0, bone);
    }
    for (let j = 0; j < 5; j++) m.rod([9 - j * 4, 0, z + 9], [6 - j * 3, d * 10, z - 6], 2.1, 1.4, bone);
  }
  const y = 11 + x,
    h = z + 9 + 2 * sin(t * 3.1) - 5 * b;
  m.rod([12, 0, z], [25, y, h], 11, 8, plate);
  m.ball([25, y, h], [11, 10, 10], bone);
  m.ball([33, y + 3, h - 3], [10, 7, 4], bone);
  m.ball([34, y + 4, h - 7 - 6 * b], [9, 6, 2.5], ash);
  for (const d of pair) {
    m.rod([22, y + d * 5, h + 5], [14, y + d * 14, h + 19], 4, 0, plate);
    m.ball([30, y + d * 7.7, h + 1], 4, ink);
    m.ball([31, y + d * 9, h + 1], 2.6, lime);
    m.rod([37, y + 3 + d * 4, h - 4], [38, y + 3 + d * 5, h - 12], 1.6, 0.02, bone);
  }
  let a = [-15, 0, z];
  for (let j = 1; j <= 7; j++) {
    const c = [-15 - 3.7 * j, sin(4 * t - j * 0.4) * j, z + 2 * j + sin(t * 4 + j * 0.5) * 4];
    m.rod(a, c, 4.1 - j * 0.4, 3.7 - j * 0.4, j < 6 ? plate : lime);
    a = c;
  }
}
function widow(m, p) {
  const { t, wind: w, strike: b, step: s, lift: l } = p,
    h = 25 + w * 8 - b * 7 + 2 * sin(t * 4);
  const silk = 's4d2248',
    glow = '!f283ed';
  for (const d of pair) {
    for (let i = 0; i < 4; i++) {
      const a = i * 1.5 + 0.46,
        u = sin(a) * s + cos(a) * l,
        q = (3 - i) * d * 0.7,
        lead = i === 0 ? b * 14 - w * 13 : 0;
      const k = [d * (29 + 7 * sin(i + 0.3)) + 4 * u, 29 - 18 * i + lead, h + 10 + 3 * u + q - lead * 0.6],
        tip = [d * (32 + 12 * sin(i + 0.37)) + u * 13, 40 - 22 * i + lead, 1 + 7 * max(0, u) + max(0, -lead)];
      m.rod([d * 6, 0, h], k, 3, 2.6, plate);
      m.rod(k, tip, 3.4, 0.06, coal, 6);
      m.ball(k, 3.5, gold);
      m.ball([k[0], k[1] + 2, k[2] + 1], 1.6, glow);
    }
  }
  m.ball([0, -9, h + 7], [15, 18, 15], silk);
  m.ball([0, 8, h], [13, 12, 11], coal);
  for (const d of pair) {
    for (let i = 0; i < 3; i++) m.ball([d * (3 + 3 * i), 18 - i, h + 2 + 3 * sin(i * 1.7)], 2.33 - i * 0.4, glow);
    m.rod([d * 5, 13, h - 2], [d * 3, 24, h - 13 + w * 6], 3, 0.08, bone);
  }
  m.rod([0, -9, h + 15], [0, -9, h + 23], 9, 5, plate, 8);
  m.rod([0, -9, h + 15], [0, -9, h + 17], 9.8, 9.7, gold, 8);
  m.ball([0, -8, h + 23], [4, 4, 6], glow);
}
function abyss(m, p) {
  const { phase, t, seal, nova, wave, cast, slam } = p;
  const hue = ['s583464', 's523266', 's82283d'][phase - 1],
    light = phase === 1 ? '!70f9ed' : '!ffc474',
    flesh = phase === 3 ? 'sd34355' : 's966897';
  const h = 53 + 3 * sin(t * 1.93) + 8 * seal - 8 * nova + 8 * wave - 9 * cast;
  const x = p.follow * 4;
  // Tendril cross-sections turn with the tangent. The suction cups and hooks stay attached through a full lash.
  for (const side of pair)
    for (let j = 0; j < 4; j++) {
      let last = [side * 13, -22 + 14 * j, 14];
      const q = 1 - j / 3,
        waveT = t * 2 + j * 1.5 + side;
      for (let k = 1; k <= 11; k++) {
        const u = k / 11,
          a = sin(waveT + 5 * u),
          v = cos(u * 5 + waveT);
        const end = [
          side * (13 + u * (42 + 13 * q + 19 * nova + 9 * wave + 9 * slam) + 9 * a * u),
          -22 + 14 * j + u * 11 * v + 15 * cast * u,
          11 + 32 * u + u * q * (35 + 11 * seal) + 14 * u * a - 27 * slam * u - 21 * u * wave,
        ];
        const r = 9 - 7 * u;
        m.rod(last, end, r + 0.39, r, j % 2 === 0 ? hue : ink, 8);
        if (k < 11) {
          m.ball(end, r, hue, 7, 4);
          if (k > 1)
            m.ball(
              [end[0] - r * side * 0.55, end[1] + r * 0.6, end[2]],
              [r * 0.49, r * 0.59, r * 0.62],
              k === 7 ? bone : flesh,
              6,
              4,
            );
          if (k % 3 === 1) m.rod(end, [end[0] + side * r * 1.74, end[1], end[2] + r], r * 0.62, 0.02, bone, 5);
        } else m.rod(end, [end[0] - 6 * side, end[1] + 3, end[2] + 7], 2.6, 0.02, bone, 6);
        last = end;
      }
    }
  m.rod([0, 0, 2], [x, 0, h], 28, 21, hue, 18);
  m.ball([x, 1, h], [37, 26, 33], hue, 21, 13);
  for (const s of pair) {
    for (let i = 0; i < 5; i++) {
      const a = i * 0.35;
      const base = [x + s * (6 + 24 * sin(a)), 2, h + 24 * cos(a)];
      const tip = [base[0] + s * (7 + 7 * i), -4, h + 43 - i * 6 + 2 * sin(t + i)];
      m.rod(base, tip, 7.7, 0.1, i % 2 ? bone : plate, 6);
    }
  }
  const y = 25;
  for (let i = 0; i < 3 + phase * 2; i++) {
    const side = i % 2 ? -1 : 1,
      j = Math.ceil(i / 2);
    const r = i === 0 ? 11.9 : j === 1 ? 5.8 : 4.1;
    const xx = x + side * [0, 17, 26, 9, 20][j],
      yy = y - [0, 2, 8, 5, 4][j],
      zz = h + [4, 10, -1, 22, -11][j];
    const blink = 1 - 0.89 * Math.pow(max(0, cos(t * 2 + i * 0.57)), 45);
    m.ball([xx, yy - 3, zz], [r * 1.35, r * 0.85, r * 1.19], ink);
    m.ball([xx, yy + 1, zz], [r, r * 0.61, r * blink], light);
    m.ball([xx + p.follow * r * 0.28, yy + r * 0.58 + 1, zz], [r * (0.26 + 0.13 * nova), r * 0.17, r * blink * 0.87], coal);
  }
  m.ball([x, 21, h - 17], [14, 6, 9 + 6 * cast], ink);
  for (let j = -4; j <= 4; j++) {
    const u = j * 2.89;
    m.rod([x + u, 25, h - 10 - u * u * 0.035], [x + u * 0.88, 29, h - 16 - u * u * 0.04], 1.21, 0.01, bone);
    m.rod([x + u, 24, h - 25 + u * u * 0.037 - 6 * cast], [x + u * 0.91, 29, h - 20 + u * u * 0.04 - 6 * cast], 1.26, 0.01, bone);
  }
}
function elemental(m, p, fire) {
  const { t, wind: w, strike: b, step: s, lift: l } = p;
  const skin = fire ? 'sa03d26' : 's546656',
    hot = fire ? '!ffaf31' : '!a6ffd6',
    hat = fire ? 'g4a2633' : 's9954af';
  const h = 30 + 2.1 * sin(t * 3) - 3 * w;
  for (const d of pair) {
    const k = [10 * d, 7 + 5 * s * d, 14 + max(0, l * d * 6)],
      hand = [d * (25 + 4 * b), 7 + d * s * 8 + 13 * b, h - 6 + 17 * w];
    m.rod([d * 6, 0, h], k, 5, 3, skin);
    m.rod(k, [11 * d, s * 10 * d, 1 + max(0, l * d * 6)], 4, 2.1, coal);
    m.rod([d * 8, 0, h + 5], hand, 5.5, 3.1, skin);
    m.ball(hand, [4.1, 4.85, 4.3], fire ? 's772528' : 's829075');
    m.rod([d * 17, 4 + d * s * 4, h + 1 + 7 * w], hand, 4.45, 3.7, fire ? plate : 'w714937');
    m.ball([hand[0], hand[1] + 3, hand[2] + 1.4], 2.35 + w, hot);
    for (let j = -1; j <= 1; j++) {
      const x = hand[0] + j * 2.55,
        y = hand[1] + 2,
        z = hand[2] - 1;
      m.rod([x, y, z], [x + j * 1.1, y + 3 + 3 * b, z - 4 - 2 * w], 1.18, 0.19, fire ? bone : 'sabb678');
    }
    const boot = [11 * d, s * 10 * d + 2, 3.1 + max(0, l * d * 6)];
    m.ball(boot, [4.15, 6.4, 3.2], fire ? plate : 'w694733');
    m.ball([k[0], k[1] + 2, k[2]], [3.6, 2.3, 3.95], fire ? 'ma64a2c' : 's91ac65');
    if (fire) {
      const wing = [d * 36, -7, h + 20 + 8 * sin(t * 6)];
      const elbow = [d * 20, -9, h + 20 + sin(t * 6 - 0.4) * 5],
        joint = [d * 8, -6, h + 6];
      m.rod(joint, elbow, 2.8, 2, plate);
      m.rod(elbow, wing, 2.33, 0.35, gold);
      let last = wing;
      for (let j = 0; j < 3; j++) {
        const end = [d * (34 - j * 8), -4 - j * 1.9, h + 6 - j * 7 + sin(t * 6 - j * 0.5) * 4];
        const rib = [d * (32 - j * 7), -7, h + 10 - j * 6 + sin(t * 6 - j * 0.5) * 4];
        m.tri(elbow, last, rib, 's963228');
        m.tri(elbow, rib, end, 'sb64626');
        m.rod(elbow, end, 1.25, 0.15, j === 0 ? plate : 'm603039');
        last = end;
      }
      m.tri(joint, elbow, last, 's782433');
    }
  }
  m.ball([0, -1, h], [13, 10, 14], skin);
  m.ball([0, 0, h - 4], [12.1, 11.1, 3.3], fire ? 'w4e2329' : 'w49302c');
  m.ball([0, 10.6, h - 4], [3.65, 1.34, 3.55], gold);
  m.ball([0, 11.8, h - 4], 1.75, hot);
  for (const d of pair) {
    m.rod([d * 12, 5, h + 6], [0, 10.7, h - 1], 3.4, 1.1, fire ? 'm71393d' : 'w795747');
    m.ball([d * 13, 1, h + 6], [6.7, 7.3, 6], fire ? plate : 's508055');
  }
  m.ball([0, 1, h + 12], [13, 10, 10], coal);
  for (const d of pair) {
    m.ball([4 * d, 10, h + 12], 1.9, hot);
    m.rod([d * 2, 11, h + 14], [d * 10, 8, h + 16], 1.1, 1.95, fire ? 'm8d3528' : 's694579');
    if (fire) {
      const knuckle = [d * 15, -2, h + 22];
      m.rod([d * 8, 0, h + 17], knuckle, 4.9, 2.8, 'm902b2a');
      m.rod(knuckle, [d * 15.6, -4, h + 31], 2.9, 0.05, gold);
      m.rod([d * 3.7, 10.95, h + 8], [d * 5, 11.5, h + 5], 1.2, 0.15, bone);
      m.rod([d * 10, 4, h + 8], [d * 19, 1, h + 16], 3.9, 0.2, 's963529');
      m.rod([d * 13, 1, h + 10], [d * 19, -1, h + 16], 2.2, 0.18, gold);
    } else {
      const tassel = [d * 14 + sin(5 * t) * 1.5, 7, h + 2 + 1.7 * sin(4 * t + d)];
      m.rod([d * 15, 5, h + 20], tassel, 1.54, 0.79, 'sb7a888');
      m.ball(tassel, [2.5, 2.4, 3.9], 's8fc39f');
      m.ball([tassel[0], 8.4, tassel[2] - 2], 1.44, hot);
    }
  }
  if (!fire) {
    m.ball([0, 0, h + 23], [21, 16, 7], hat);
    m.ball([-2, -2, h + 27], [12, 11, 9], 'sbd7dbb');
    for (let i = 0; i < 13; i++) {
      const a = (tau * i) / 13,
        x = sin(a),
        y = cos(a);
      m.rod([6 * x, 5 * y, h + 17.3], [18.7 * x, 14.35 * y, h + 20.6], 1.12, 0.35, 'sd591ab');
      m.ball([18.62 * x, 14.3 * y, h + 24.1], [2.35, 2.36, 1.6], i % 3 ? 'sedb694' : hot);
      if (i % 2) m.ball([9 * x - 2, 8.3 * y - 2, h + 31.6], [2.4, 2.31, 1.26], 'sf3c6aa');
    }
    for (let j = 0; j < 2; j++) {
      const end = [7 + 7 * j + sin(t * 3 + j) * 1.75, -1, h + 40 - 6 * j];
      m.rod([6, -1, h + 27], end, 2, 1.28, 'sb5d17c');
      m.ball(end, [5 - j, 4 - j, 2.8], j ? 'sd17ba7' : 'sba526b');
    }
  }
}
export const courtRigs = {
  rivenHound: jaw,
  brassWidow: widow,
  abyssal: abyss,
  cinderFiend: (m, p) => elemental(m, p, true),
  sporekin: (m, p) => elemental(m, p, false),
};
for (const key of ['watch', 'archer', 'knight', 'reaper', 'gaoler', 'arbalist'])
  courtRigs['court_' + key] = (m, p) => soldier(m, p, key);
