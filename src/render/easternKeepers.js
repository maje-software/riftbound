// Witnesses of the March and campaign residents. The same meshes appear in the field and conversation.
import { trialEnabled } from '../ui/modelTrial.js';

const { sin, cos, PI } = Math,
  both = [-1, 1];
const ink = 'g141523',
  silver = 'ma1c1c6',
  brass = 'mc18b4c',
  gold = 'pe8bf75',
  bone = 'bdcd4bc',
  leather = 'l543737',
  light = '!a6ffe7',
  jade = 'm427271',
  shroud = 'c14202e',
  mourning = 'c2b4a53',
  plum = 'c622d37',
  umber = 'c65534a';
const shift = (p, x, y, z) => [p[0] + x, p[1] + y, p[2] + z];
function loop(m, x, y, z, radius, width, mat) {
  const at = (a) => [x, y + radius * cos(a), z + radius * sin(a)];
  for (let i = 0; i < 16; i++) m.rod(at((i * PI) / 8), at(((i + 1) * PI) / 8), width, width, mat, 5);
}
function gown(m, rows, colors, t) {
  m.surface(
    rows.map(([z, x, y]) =>
      Array.from({ length: 24 }, (_, i) => {
        const a = (i * PI) / 12,
          flutter = Math.max(0, 1 - z / 30),
          r = 1 + flutter * 0.095 * cos(7 * a + sin(t));
        return [x * cos(a) * r - 3 * flutter, y * sin(a) * r + 1.6 * sin(t) * flutter, z + flutter * sin(5 * a + t)];
      }),
    ),
    (i, j) => (j === 0 || j === 23 ? colors[1] : colors[i]),
  );
}
function cloak(m, h, t, fabric, hem) {
  const rows = [0, 0.2, 0.6, 0.91, 1].map((u) =>
    Array.from({ length: 17 }, (_, i) => {
      const a = (i - 8) / 8;
      return [
        -6 - 8 * u + a * a * (6 + 6 * u) + cos(i * 2.5) * 1.7,
        a * (8 + 11 * u) + u * 3 * sin(t),
        h - u * (h - 4) + u * u * (2 * sin(t + 4 * a) + 2 * cos(i * 2.5)),
      ];
    }),
  );
  m.surface(rows, (i) => (i === 3 ? hem : fabric), false);
}
function sleeve(m, shoulder, wrist, mat, edge, glove, plate) {
  const side = Math.sign(shoulder[1]),
    elbow = shift(shoulder, 1, side * 3, -11);
  m.rod(shoulder, elbow, 5, 4, mat);
  m.ball(elbow, 4.2, mat);
  m.rod(elbow, wrist, 4, 3.3, mat);
  const cuff = wrist.map((x, i) => 0.8 * x + 0.2 * elbow[i]);
  const rim = wrist.map((x, i) => 0.89 * x + 0.11 * elbow[i]);
  m.rod(cuff, rim, 5, 4.8, edge);
  m.ball(wrist, [4, 3.4, 3.7], glove);
  m.ball(shoulder, [6.2, 5.7, 4.8], plate);
  m.rod(shift(shoulder, 0, 0, -2), shift(shoulder, 0, 0, -0.6), 6.1, 6, edge);
}
// Anselm waits with the lance Evander entrusted to him. The two silk streamers move independently.
function squire(m, t, wave, mouth, blink) {
  const h = 34 + 0.8 * sin(t),
    tip = [6, -17, 57],
    skin = 'sbce0ce',
    teal = 'c26696f';
  for (const s of both) {
    const foot = [s * 1.8, s * 5, 3];
    m.rod(foot, [0, 5 * s, 22], 3.8, 4.65, 'c314659');
    m.ball(shift(foot, 1.2, 0, 0), [5.7, 3.8, 3.4], leather);
    m.rod(foot, shift(foot, 0, 0, 9), 4.1, 4.6, jade);
    m.rod(shift(foot, 0, 0, 8), shift(foot, 0, 0, 10), 4.7, 4.6, gold);
  }
  cloak(m, h + 3, t, teal, silver);
  gown(
    m,
    [
      [14, 9, 12],
      [16, 9, 12],
      [24, 6, 8],
      [h, 8, 11],
      [h + 3, 5, 8],
    ],
    [gold, teal, jade, silver],
    t,
  );
  m.rod([0, 0, 21], [0, 0, 24], 8.8, 8.5, leather);
  m.ball([8.7, 0, 22], [1, 2.8, 2.6], gold);
  m.ball([0, 0, h + 3], [8, 9, 4], teal);
  for (const s of both) m.rod([6, 8 * s, h + 1], [8.6, 0, h - 6], 1.35, 1, gold);
  m.ball([8.7, 0, h - 5], 2.2, light);
  m.rod([6, -17, 0], tip, 1.18, 1.5, 'w805840');
  m.rod(tip, [6, -17, 60], 2.9, 2.6, gold);
  m.rod([6, -17, 60], [6, -17, 64], 1.7, 3.5, silver, 5);
  m.rod([6, -17, 64], [6, -17, 73], 3.5, 0, silver, 5);
  const grip = [6, -17, 29 + sin(t)];
  sleeve(m, [0, -10, h], grip, teal, gold, jade, silver);
  sleeve(m, [0, 10, h], [9 + 3 * wave, 12 + 4 * wave, 20 + wave * (12 + 4 * sin(t * 2))], teal, gold, jade, silver);
  for (const k of [0, 1]) {
    const rows = [0, 0.22, 1].map((v) =>
      Array.from({ length: 9 }, (_, i) => {
        const u = i / 8;
        return [
          6 + u * 4 * sin(5 * u + 2 * t),
          -17 - u * (17 - 4 * k),
          57 - v * 4 - k * 4 - u * (6 + 2 * k) + 2 * u * sin(6 * u + 2 * t),
        ];
      }),
    );
    m.surface(rows, (i) => (i === 0 ? gold : k ? 'c387d89' : 'c25536c'), false);
  }
  const H = (x, y, z) => [x + 1, y, h + 10.6 + z + wave * sin(2 * t)];
  m.ball(H(0, 0, 0), [7.4, 7.6, 8.1], skin);
  m.ball(H(-1, 0, 3.8), [8.85, 9, 7.2], jade);
  m.rod(H(-0.3, 0, 2.4), H(-0.3, 0, 4), 9.55, 9.15, silver);
  m.rod(H(-0.3, 0, 4), H(-0.3, 0, 4.8), 9.15, 9, gold);
  for (const s of both) {
    m.rod(H(1, 7.2 * s, 2.5), H(2.2, 7 * s, -5), 2.15, 1.46, silver);
    m.ball(H(6.33, s * 3.35, -0.38), [0.85, 1.34, blink ? 0.25 : 1.73], ink);
    if (!blink) m.ball(H(7.08, s * 3.35, 0.2), 0.48, light, 5, 4);
    m.rod(H(7.2, 1.9 * s, 1.8), H(5.9, 5 * s, 1.4), 0.54, 0.43, teal);
  }
  m.ball(H(7.18, 0, -2), [1.1, 1.1, 1.22], skin);
  m.ball(H(6.23, 0, -4), [0.6, 1.64, 0.32 + mouth], ink);
  m.ball(H(8.9, 0, 3.9), 1.6, gold);
  m.rod(H(-1, 0, 9), H(-4, 0, 14), 2.2, 1.4, gold);
  m.rod(H(-4, 0, 14), H(-12, sin(t) * 2, 12), 2, 3.5, teal);
  m.rod(H(-12, sin(t) * 2, 12), H(-17, sin(t) * 3, 3 + cos(t)), 3.5, 0.3, light);
}
function veil(m, h, coat, edge) {
  m.ball([-1, 0, h], [9.7, 10, 11.9], coat);
  m.ball([4, 0, h - 0.2], [5.2, 8.7, 9.8], ink);
  for (const s of both) {
    const top = [6, 0, h + 10],
      temple = [6, 8.5 * s, h + 4],
      end = [7, 11 * s, h - 14];
    m.rod(top, temple, 1.6, 1.6, edge);
    m.rod(temple, end, 1.6, 1.2, edge);
    m.rod([0, 6 * s, h + 4], [1, 10 * s, h - 14], 4, 6, coat);
  }
}
// The widow's veil is weighted with old coins, her toll lantern swings from a rigid handle.
function widow(m, t, wave, mouth) {
  const h = 53 + sin(t),
    H = (x, y, z) => [x, y, z + h],
    grip = H(11, 16, -22 + wave * 6),
    l = shift(grip, 1.8 * sin(t), 2 * sin(2 * t), -11);
  cloak(m, h - 8, t, shroud, jade);
  gown(
    m,
    [
      [1, 13, 17],
      [3, 13, 17],
      [7, 12, 16],
      [27, 7, 8],
      [h - 11, 8, 13],
      [h - 7, 5, 7],
    ],
    [jade, shroud, mourning, shroud, jade],
    t,
  );
  sleeve(m, H(-1, -12, -12), H(10, -4, -22 + wave * 3), shroud, jade, bone, mourning);
  sleeve(m, H(-1, 12, -12), grip, shroud, jade, bone, mourning);
  for (const s of both) {
    m.rod(grip, shift(l, 0, 4 * s, 5), 0.55, 0.55, gold);
    m.rod(shift(l, 0, 3.9 * s, 5), shift(l, 0, 3.9 * s, -5), 0.65, 0.65, brass);
  }
  m.rod(shift(l, 0, 0, 4), shift(l, 0, 0, 7), 5, 1.6, brass);
  m.rod(shift(l, 0, 0, -6), shift(l, 0, 0, -4), 3, 5, brass);
  m.ball(l, [3.1, 3.1, 5], light);
  veil(m, h, shroud, jade);
  m.ball(H(6, 0, 0), [5.2, 6.4, 7.6], bone);
  m.ball(H(8, 0, -5 - mouth), [3, 4.7, 3.9], bone);
  for (const s of both) {
    m.ball(H(10.2, s * 3.15, 0.1), [1.72, 2.55, 2.7], ink);
    m.ball(H(11.83, s * 3.15, 0.1), [0.5, 1, 1.2], light);
    for (let i = 0; i < 7; i++) m.ball(H(6 + 0.5 * (i % 2), s * (7 + i * 0.52), -4 - i * 2.1), 2.08 - 0.06 * i, 'cc1c0af');
  }
  m.ball(H(11, 0, -2.7), [0.83, 1, 1.2], ink);
  m.rod(H(10, -3, -5 - mouth), H(10, 3, -5 - mouth), 0.75, 0.75, ink);
  for (let j = -2; j <= 2; j++) m.rod(H(10.6, j * 1.25, -4), H(10.7, j * 1.25, -6.5 - mouth), 0.49, 0.45, bone, 5);
  for (let j = -4; j <= 4; j++) m.ball(H(8.7 - j * j * 0.125, j * 2.12, -15 + 0.37 * j * j), [1, 1.26, 1.8], j ? gold : light);
  m.ball(H(7.3, 0, 9.9), 2.3, gold);
  m.ball(H(9, 0, 9.9), 1.45, light);
}
// His blind mask repeats the rays of the door. The key's bow and wards are open geometry.
function keeper(m, t, wave, mouth) {
  const h = 54 + 0.8 * sin(t) + mouth * 0.68,
    H = (x, y, z) => [x, y, z + h],
    sun = '!fff2b6';
  cloak(m, h - 7, t, plum, gold);
  gown(
    m,
    [
      [1, 13, 16],
      [4, 13, 16],
      [24, 9, 10],
      [29, 8, 10],
      [h - 13, 10, 14],
      [h - 7, 6, 9],
    ],
    [brass, plum, leather, umber, plum],
    t,
  );
  for (const s of both) {
    sleeve(m, H(0, s * 13, -13), s < 0 ? H(9, -19, -23 + sin(t)) : H(12, 6, -20 + wave * 5), umber, brass, leather, brass);
    m.rod(H(5, 13 * s, -10), H(11, 0, -21), 1.3, 1, gold);
  }
  m.ball(H(11, 0, -21), 2.9, gold);
  m.ball(H(13, 0, -21), 1.9, sun);
  m.rod([9, -19, 0], [9, -19, 48], 1.7, 1.7, brass);
  m.rod([9, -19, 43], [9, -19, 47], 3.3, 3.3, gold);
  loop(m, 9, -19, 54, 7, 1.6, gold);
  for (const i of [2, 7, 11]) m.rod([9, -19, i], [9, -25 - (i % 2) * 2, i], 1.4, 1.4, gold);
  loop(m, -5, 0, h, 14.3, 1, brass);
  for (let j = -4; j <= 4; j++) {
    const ray = (r) => H(-5, sin(j * 0.42) * r, cos(j * 0.42) * r);
    m.rod(ray(13), ray(j % 2 ? 17 : 21), 1.8, 0, gold, 5);
  }
  veil(m, h, umber, brass);
  m.ball(H(6.4, 0, 0), [4.4, 6.4, 8.9], gold);
  for (const s of both) {
    m.rod(H(11, 0.5 * s, 2.3), H(8, 6.1 * s, 0.2), 1.5, 1.35, leather);
    m.rod(H(10, 1.9 * s, -2.3), H(9, 2.8 * s, -7), 0.78, 0.27, brass);
  }
  m.rod(H(11, 0, 5), H(12, 0, -3), 1.3, 0.34, brass);
  m.ball(H(10.8, 0, 5.8), 1.4, sun);
}

export const keeperRigs = { anselm: squire, widow, keeper };
// Send a small snapshot of a quest giver's authored clothes and profession with the pose.
// Worker threads never import the world or conversation data.
const citizens = new Map();
const models = new WeakMap();
function casting(n, l) {
  if (models.has(n)) return models.get(n);
  if (n.id && Object.hasOwn(keeperRigs, n.id)) return n.id;
  if (!l || l.face === 'cow' || l.face === 'moth' || n.small || n.role === 'Child') return null;
  const kind = 'resident.' + (n.id || n.name || n.role);
  const trade = [n.name, n.role, n.title, n.job].join(' ').toLowerCase();
  const profession = /hammer|smith|forge|miner/.test(trade)
    ? 'hammer'
    : /warden|patrol|guard|sentinel|captain|marshal|spear/.test(trade) || l.hat === 'helm'
      ? 'spear'
      : /scribe|librar|chronicl|keeper|scholar|book/.test(trade)
        ? 'book'
        : /priest|elder|druid|sage|healer|seer|pilgrim/.test(trade)
          ? 'staff'
          : n.vendor
            ? 'bottle'
            : 'lamp';
  const person = { ...l, profession, home: n.home, name: n.name };
  citizens.set(kind, person);
  keeperRigs[kind] = resident;
  models.set(n, kind);
  return kind;
}
function dye(c, prefix, base) {
  if (!c || typeof c !== 'string') return base;
  const rgb = c.replace('#', '');
  if (/^[a-f\d]{3}$/i.test(rgb))
    return (
      prefix +
      rgb
        .split('')
        .map((v) => v + v)
        .join('')
    );
  return /^[a-f\d]{6}$/i.test(rgb) ? prefix + rgb : base;
}
export function resident(m, { t, greet, chat, blink, dress: d }) {
  const coat = dye(d.coat, 'c', mourning),
    trim = dye(d.trim, 'p', brass),
    hair = dye(d.hair, 'w', 'w553527');
  const skin = dye(d.skin, 's', 'sd3a678'),
    beard = dye(d.beard, 'w', hair);
  const type = d.profession,
    guard = type === 'spear',
    robe = type === 'staff' || type === 'book';
  const edge = guard ? 'm7e94aa' : coat,
    boot = 'l3c2826',
    ht = 41 + 0.67 * sin(t) + 0.66 * greet * sin(2 * t);
  const h = ht + 12 + 0.7 * chat,
    F = (x, y, z) => [x + 0.92 * greet, y, h + z + 0.054 * x * sin(2 * t)];
  for (const s of both) {
    const foot = [s * 1.3, s * 5.3, 3];
    m.ball(shift(foot, 1.24, 0, 0), [6.12, 4.3, 3.7], boot);
    m.rod(foot, [0, 5 * s, 23], 4.3, 4.82, 'c2a2731');
    m.rod(foot, shift(foot, 0, 0, 11), 4.4, 5.3, guard ? edge : leather);
    m.rod(shift(foot, 0, 0, 9), shift(foot, 0, 0, 10), 5.5, 5.5, trim);
  }
  if (robe || guard || d.hat === 'hood') cloak(m, ht + 2, t, coat, trim);
  gown(
    m,
    [
      [robe ? 3 : 15, 10, robe ? 15 : 12],
      [robe ? 5 : 17, 10, robe ? 15 : 12],
      [25, 7.6, 9],
      [ht - 6, 9, 12],
      [ht + 1, 7.4, 11],
      [ht + 3, 6, 7],
    ],
    [trim, coat, coat, edge, trim],
    t,
  );
  m.rod([0, 0, 23], [0, 0, 26], 9.7, 9.28, leather);
  m.ball([9.35, 0, 24.5], [0.87, 3.1, 2.13], trim);
  m.rod([0, 0, ht], [0, 0, h - 4], 4, 4.6, skin);
  const wave = 4 * greet + greet * 3.8 * cos(t),
    hand = [10, 12, ht - 17 + wave],
    grip = [7, -17, ht - 13 + 1.61 * cos(t)];
  sleeve(m, [0, 11, ht - 2], hand, coat, trim, skin, edge);
  sleeve(m, [0, -11, ht - 2], grip, coat, trim, guard ? boot : skin, edge);
  if (guard || type === 'staff') {
    m.rod([7, -17, 0.6], [7, -17, 60], 1.55, 1.35, 'w804b27');
    m.rod([7, -17, 55], [7, -17, 60], 2.2, 2, trim);
    if (guard) {
      m.rod([7, -17, 59], [7, -17, 65], 1.9, 3.9, silver, 4);
      m.rod([7, -17, 65], [7, -17, 76], 3.91, 0.01, silver, 4);
      for (let i = 0; i < 5; i++)
        m.rod([7 - i * 3, -17, 55 + 1.7 * sin(t + i)], [4 - i * 3, -17, 55 + 1.7 * sin(t + i + 1)], 2.1, 2, coat, 5);
    } else {
      loop(m, 7, -17, 64, 5.3, 0.78, trim);
      m.ball([7, -17, 64 + sin(t)], [2.5, 2.7, 3.36], dye(d.aura, '!', light));
    }
  } else if (type === 'book') {
    for (let i = 0; i < 3; i++) m.ball(shift(grip, i * 0.93, 2, 0), [0.9, 6, 8], i === 1 ? bone : leather);
    m.rod(shift(grip, 3.2, 1, -6), shift(grip, 3.2, 1, 6), 0.73, 0.75, trim);
  } else if (type === 'hammer') {
    m.rod(shift(grip, 0, 0, -9), shift(grip, 0, 0, 10), 1.5, 1.6, leather);
    m.rod(shift(grip, -5, 0, 11), shift(grip, 7, 0, 11), 3.8, 4, silver, 6);
  } else if (type === 'bottle') {
    m.ball(shift(grip, 1, 0, 4), [3.9, 3.9, 5.2], 'g41a37d');
    m.rod(shift(grip, 1, 0, 8), shift(grip, 1, 0, 12), 1.7, 1.7, brass);
  } else {
    let foot = shift(grip, 2 * cos(t), 1, -13);
    m.rod(grip, foot, 0.63, 0.49, brass);
    m.rod(foot, shift(foot, 0, 0, 7), 3.43, 3, '!fdad56', 6);
    for (let k of [0, 6.3]) m.rod(shift(foot, 0, 0, k), shift(foot, 0, 0, k + 1.45), 4.64, 3.73, brass, 6);
  }
  // Face, articulated mouth and eyebrows.
  m.ball(F(0, 0, 0), [7.56, 7.75, 9.4], skin);
  if (d.style !== 'bald') m.ball(F(-2, 0, 3.8), [7.55, 8.34, 7.35], hair);
  if (d.style === 'bun') m.ball(F(-7, 0, 9), [5.3, 5.2, 4.8], hair);
  for (const s of both) {
    const ear = d.home === 'glade' || d.home === 'isle';
    m.rod(F(0, 6 * s, 0), F(-2, (ear ? 13 : 9) * s, ear ? 6 : 1), 2.45, 0.32, skin);
    if (d.home === 'claw') m.rod(F(-1, 6 * s, 5), F(-3, 10 * s, 15), 3.5, 0.3, hair);
    if (['braids', 'long', 'wild'].includes(d.style)) {
      let start = F(1, 6 * s, 6);
      for (let j = 0; j < 5; j++) {
        const end = F(-1 + sin(t + j * 0.64), s * (8 + j * 0.89), 2 - j * 4);
        m.rod(start, end, 3.57 - j * 0.4, 3.36 - j * 0.45, hair);
        if (d.style === 'braids') m.ball(end, 3.2 - j * 0.26, j === 3 ? trim : hair);
        start = end;
      }
    }
    m.ball(F(6.91, s * 3.1, 0), [0.9, 1.31, blink ? 0.22 : 1.46], ink);
    if (!blink) m.ball(F(7.72, s * 3.1, 0.43), 0.37, bone, 6, 4);
    m.rod(F(7.6, s * 1.61, 2.39), F(5.81, s * 5.42, 2.03), 0.76, 0.55, hair);
    if (d.face === 'glasses') loop(m, 8.3, s * 3.1, 0, 2.5, 0.39, trim);
    if (d.beard) m.rod(F(4, s * 5, -1.5), F(4, s * 1.62, -12), 3.25, 2.96, beard);
  }
  m.ball(F(7.43, 0, -1.6), [1.68, 1.3, 1.91], skin);
  m.ball(F(6.99, 0, -4.4), [0.8, 1.96, 0.34 + chat * 1.46], ink);
  if (d.face === 'patch') m.ball(F(7.8, -3, 0), [1, 2.86, 2.76], ink);
  if (d.face === 'scar') m.rod(F(6, 4.29, 4), F(7.14, 3.4, -3.8), 0.35, 0.19, 'sb27764');
  if (d.face === 'mask') m.ball(F(5, 0, -4), [4, 7.2, 4.36], shroud);
  if (d.hat === 'cap' || d.hat === 'wide') {
    m.ball(F(-0.6, 0, 8), [8.6, 9.05, 6.14], coat);
    const brim = d.hat === 'cap' ? 10 : 14;
    m.ball(F(1.63, 0, 6.89), [brim, brim, 0.81], coat);
    m.rod(F(0, 0, 7.01), F(0, 0, 8.5), 9.1, 8.92, trim);
  } else if (d.hat === 'hood') veil(m, h, coat, trim);
  else if (guard || d.hat === 'helm') {
    m.ball(F(0, 0, 5.6), [9, 9.52, 6.63], edge);
    m.rod(F(0, 0, 5), F(0, 0, 6.36), 9.4, 9.31, trim);
    m.rod(F(0, 0, 10), F(-4, 0, 16), 1.6, 3.01, coat);
    m.rod(F(-4, 0, 16), F(-15, sin(t), 9 + sin(t)), 3, 0.17, coat);
  } else if (d.hat === 'flower') {
    for (let i = 0; i < 5; i++) m.ball(F(4 + 2 * cos(i * 1.26), 5, 6 + 2 * sin(i * 1.26)), 1.9, 'cf5bb54');
  } else if (d.hat === 'horns' || d.home === 'ashfall') {
    for (const s of both) m.rod(F(-2, 6 * s, 4), F(-6, 12 * s, 15), 3.8, 0.09, bone);
  } else if (d.hat === 'halo') loop(m, -4, 0, 1 + h, 13, 0.68, gold);
  else if (d.hat === 'crown') {
    m.rod(F(0, 0, 6), F(0, 0, 8), 9, 9, trim);
    for (let i = 0; i < 8; i++)
      m.rod(F(8 * cos(i * 0.785), 8 * sin(i * 0.785), 7), F(9 * cos(i * 0.785), 9 * sin(i * 0.785), 13), 1.9, 0.14, gold);
  }
}

let atlas, ready;
// Geometry is also imported into the sprite worker, so only the page registers a frame source.
export function useKeeperFrames(source, available) {
  atlas = source;
  ready = available;
}
export function easternKeeper(n, look) {
  const kind = trialEnabled && casting(n, look);
  return !!kind && ready?.(kind);
}
export function keeperPose(kind, time, visitor, portrait, mouth) {
  const cycle = portrait ? 8 : 18,
    tick = Math.round(time * cycle * 0.35) % cycle;
  return {
    npc: true,
    dress: citizens.get(kind),
    kind,
    detail: portrait ? 6 : 3,
    face: portrait ? 1.26 : 1.95,
    elev: portrait ? 0.1 : 0.31,
    key: 1.11,
    ground: 0,
    t: (tick * 2 * PI) / cycle,
    tick,
    greet: portrait || visitor > 0.22 ? 1 : 0,
    chat: portrait ? Math.round(mouth * 2) / 2 : 0,
    blink: tick === 1,
  };
}
export function drawKeeper(ctx, n, time, visitor, watch, portrait = false, mouth = 0) {
  const kind = casting(n);
  if (!ready?.(kind)) return;
  const child = n.id === 'anselm',
    frame = atlas(keeperPose(kind, time, visitor, portrait, mouth));
  const { canvas, left, top, detail } = frame;
  ctx.save();
  if (portrait) {
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';
    ctx.scale(5.4, 5.4);
    ctx.translate(-2, child ? 41 : 50);
    ctx.rotate(0.018 * Math.sin(time * 1.7));
  } else {
    ctx.translate(0, 11 + (child ? 1.3 * sin(time * 2.2) : 0));
    ctx.scale(0.8, 0.8);
    ctx.rotate(0.05 * watch);
  }
  ctx.drawImage(canvas, -left, -top, canvas.width / detail, canvas.height / detail);
  ctx.restore();
}
