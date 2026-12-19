// How elite enemies look: knights, beasts, wraiths, golems, riders, the bone wyrm. Their data: enemies/roster.js.
import { crabber, lantern, helmsman } from './wreckfolk.js';
import { moth, mirrorback, orris } from './moonglass.js';
import { clamp } from '../core/math.js';
import { mouseWorld, state } from '../core/state.js';
import { colorOf } from '../enemies/elites.js';
import { ROSTER } from '../enemies/roster.js';
import { ctx } from './canvas.js';
import { glowing, line, oval, paintHorse, shape } from './horses.js';

// plate: armour, dark: its shadow side, trim: edges, cloth: cape, glow: eyes and weapon
const K = (plate, dark, trim, cloth, glow, crest, weapon, more) => ({ plate, dark, trim, cloth, glow, crest, weapon, ...more });
const KNIGHTS = {
  sun: K('#d9a441', '#8c5a20', '#ffe9ad', '#a8321f', '#ffcf5a', 'plume', 'spear', { shield: true }),
  sunlord: K('#f3c65c', '#a06a22', '#fff5cf', '#c93a20', '#fff0a8', 'halo', 'sword', { shield: true }),
  moon: K('#3d3a6b', '#1d1b3c', '#b9adff', '#2a2458', '#c5b8ff', 'horns', 'glaive'),
  moonlord: K('#514c8e', '#25224c', '#ded6ff', '#5b3fa8', '#e6deff', 'crescent', 'glaive'),
  ember: K('#4a2c28', '#241417', '#ff9a4c', '#6a1d14', '#ff7a3c', 'crown', 'axe'),
  grave: K('#4f5f63', '#253036', '#a9c9c4', '#26363a', '#8fffe0', 'horns', 'sword', { bone: true }),
  light: K('#e9e2cf', '#a89b80', '#fffbe6', '#f7f0d8', '#fff3b8', 'halo', 'sword', { hollow: true }),
  saint: K('#e6efe8', '#7e9590', '#ffe9a6', '#f0e9d2', '#aafff0', 'halo', 'lance', { bone: true }),
};
function paintCrest(c, t) {
  if (c.crest === 'plume')
    for (let i = 0; i < 5; i++) oval(-2 - i * 3, -31 + i * 1.8 + Math.sin(t * 4 - i) * 1.2, 4.6 - i * 0.4, 3.4, c.cloth);
  if (c.crest === 'halo')
    glowing(c.glow, 14, () => {
      ctx.strokeStyle = c.glow;
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.ellipse(0, -33, 12, 4, 0, 0, 6.283);
      ctx.stroke();
      for (let i = 0; i < 7; i++) {
        const a = -2.8 + i * 0.42;
        line(c.glow, 1.6, [Math.cos(a) * 12, -33 + Math.sin(a) * 5], [Math.cos(a) * 18, -33 + Math.sin(a) * 12]);
      }
    });
  if (c.crest === 'horns') {
    shape(c.trim, [-6, -25], [-15, -36], [-13, -27], [-7, -21]);
    shape(c.trim, [6, -25], [15, -36], [13, -27], [7, -21]);
  }
  if (c.crest === 'crescent')
    glowing(c.glow, 12, () => {
      ctx.strokeStyle = c.glow;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(0, -36, 9, 0.35, 2.8);
      ctx.stroke();
    });
  if (c.crest === 'crown') shape(c.trim, [-8, -26], [-9, -35], [-4, -30], [0, -37], [4, -30], [9, -35], [8, -26]);
}
function paintWeapon(c) {
  if (c.weapon === 'spear' || c.weapon === 'lance') {
    line('#5d432c', 3, [-16, 0], [34, 0]);
    glowing(c.glow, 8, () => shape(c.trim, [32, -4.5], [50, 0], [32, 4.5], [35, 0]));
  } else if (c.weapon === 'glaive') {
    line('#2a2430', 3, [-18, 0], [26, 0]);
    glowing(c.glow, 9, () => shape(c.trim, [22, -2], [34, -15], [46, -12], [40, -2], [26, 4]));
    shape(c.trim, [-18, -2], [-27, -8], [-24, 4]);
  } else if (c.weapon === 'axe') {
    line('#3c2a22', 3.4, [-8, 0], [28, 0]);
    glowing(c.glow, 8, () => shape(c.trim, [20, -2], [17, -15], [34, -13], [31, 0], [34, 13], [17, 15], [20, 2]));
  } else {
    glowing(c.glow, 8, () => shape(c.trim, [3, -3], [34, -2], [42, 0], [34, 2], [3, 3]));
    ctx.fillStyle = c.dark;
    ctx.fillRect(0, -7, 3.4, 14);
  }
}
function paintKnight(style, t, hit, act) {
  const c = KNIGHTS[style],
    plate = hit ? '#fff' : c.plate,
    cape = Math.sin(t * 3) * 3,
    arm = act ? Math.sin(t * 12) * 1.4 : -0.45 + Math.sin(t * 2) * 0.05;
  ctx.translate(0, Math.sin(t * 2) * 0.85);
  line('#21162b', 2.6, [-22 + cape, 12], [-6, -14], [7, -12], [0, 15], [-22 + cape, 12]);
  shape(c.cloth, [-8, -14], [5, -14], [0, 13], [-12 + cape * 0.4, 15], [-23 + cape, 12]);
  ctx.fillStyle = c.dark;
  ctx.fillRect(-8, 3, 6, 12 + Math.sin(t * 8) * 1.5);
  ctx.fillRect(2, 3, 6, 12 - Math.sin(t * 8) * 1.5);
  shape(c.trim, [-9, 14], [-9, 9], [-2, 9], [-1, 15]);
  shape(c.trim, [1, 15], [2, 9], [8, 9], [9, 14]);
  shape('#241529', [-13, 7], [-14, -11], [0, -17], [14, -11], [13, 7], [0, 12]);
  shape(plate, [-11, 6], [-12, -10], [0, -15], [12, -10], [11, 6], [0, 10]);
  shape(c.dark, [2, 9], [4, -13], [12, -10], [11, 6]);
  line(c.trim, 1.6, [-11, 6], [0, 10], [11, 6]);
  line(c.trim, 1.6, [-8, -9], [0, -3], [8, -9]);
  glowing(c.glow, 9, () => oval(0, -3, 2.6, 2.6, c.glow));
  oval(-11, -10, 8, 6.5, '#211828', -0.4);
  oval(11, -10, 8, 6.5, '#211828', 0.4);
  oval(-11, -10, 6.5, 5, plate, -0.4);
  oval(11, -10, 6.5, 5, c.dark, 0.4);
  shape(c.trim, [-16, -11], [-13, -19], [-8, -13]);
  shape(c.trim, [16, -11], [13, -19], [8, -13]);
  if (c.bone) {
    oval(0, -20, 7.5, 7.5, hit ? '#fff' : '#e4ddc8');
    shape('#e4ddc8', [-4, -15], [4, -15], [3, -10], [-3, -10]);
    oval(-2.5, -20, 2.2, 2.6, '#10191b');
    oval(3.5, -20, 2.2, 2.6, '#10191b');
    glowing(c.glow, 8, () => [oval(-2.3, -20, 1.1, 1.3, c.glow), oval(3.7, -20, 1.1, 1.3, c.glow)]);
    ctx.fillStyle = plate;
    ctx.beginPath();
    ctx.arc(0, -22, 8.4, Math.PI, 6.283);
    ctx.fill();
  } else {
    shape('#251825', [-10, -12], [-10, -23], [-5, -30], [5, -30], [10, -23], [10, -13], [0, -9]);
    shape(plate, [-8, -13], [-8.5, -22], [-4, -28], [4, -28], [8.5, -22], [8, -13], [0, -10]);
    shape(c.dark, [1, -11], [3, -28], [8.5, -22], [8, -13]);
    shape(c.trim, [-8, -22], [-4, -27], [1, -27], [-1, -24]);
    line(c.trim, 1.6, [1, -28], [1, -22]);
    ctx.fillStyle = c.hollow ? '#fffbe0' : '#120d14';
    ctx.fillRect(-5.5, -21, 12, 3.4);
    ctx.fillRect(-0.8, -19, 2.4, 7);
    glowing(c.glow, 8, () => {
      ctx.fillStyle = c.glow;
      ctx.fillRect(-4, -20.4, 3, 2);
      ctx.fillRect(2.5, -20.4, 3, 2);
    });
  }
  paintCrest(c, t);
  if (c.shield) {
    shape('#1c1422', [-22, -13], [-6, -17], [-4, 5], [-13, 15], [-22, 5]);
    shape(c.dark, [-20, -12], [-7, -15], [-6, 4], [-13, 13], [-20, 4]);
    shape(plate, [-18.5, -10], [-8.5, -12.5], [-7.5, 3], [-13, 10], [-18.5, 3]);
    shape(c.cloth, [-17, -9], [-10, -11], [-9, 3], [-13, 8], [-17, 3]);
    glowing(c.glow, 6, () => oval(-13, -2, 3.4, 3.4, c.glow));
    for (let i = 0; i < 8; i++) {
      const x = Math.cos(i * 0.785),
        y = Math.sin(i * 0.785);
      line(c.trim, 1, [-13 + x * 4.4, -2 + y * 4.4], [-13 + x * 7, -2 + y * 8]);
    }
  }
  ctx.save();
  ctx.translate(11, -5);
  ctx.rotate(arm);
  paintWeapon(c);
  ctx.restore();
}

const BEASTS = {
  hound: { fur: '#bdb8e4', dark: '#3c2d68', light: '#e1d9ff', glow: '#ffc366', body: [20, 10], ribs: true },
  bull: { fur: '#c89236', dark: '#7d5518', light: '#ffe19a', horns: 'bull', mane: '#8a5a1c', glow: '#ffe07a', body: [27, 15] },
  maw: { fur: '#2a2234', dark: '#15101d', light: '#6f5a8c', horns: 'lantern', glow: '#ffd76a', body: [25, 12] },
  stag: { fur: '#dfeaf4', dark: '#93a9c2', light: '#ffffff', horns: 'stag', glow: '#9be0ff', body: [23, 11] },
  bonehound: { fur: '#cfcbb8', dark: '#4c5654', light: '#f5f1de', glow: '#8fffe0', body: [20, 9], ribs: true },
  lion: { fur: '#b8662e', dark: '#6a3014', light: '#f0a95a', mane: '#ff7a2c', glow: '#ffb04a', body: [24, 12] },
  bear: { fur: '#b9cfe4', dark: '#6b87a6', light: '#eef7ff', glow: '#a8dcff', body: [27, 16] },
};
function paintHorns(c, hx, hy, t) {
  if (c.horns === 'bull') {
    ctx.strokeStyle = '#fff3cf';
    ctx.lineWidth = 4.5;
    ctx.beginPath();
    ctx.moveTo(hx - 2, hy - 7);
    ctx.quadraticCurveTo(hx + 8, hy - 20, hx + 20, hy - 14);
    ctx.stroke();
  }
  if (c.horns === 'stag')
    glowing(c.glow, 10, () => {
      for (const s of [-1, 1]) {
        line('#e8f7ff', 2.2, [hx - 3, hy - 7], [hx - 3 + 6 * s, hy - 22], [hx - 3 + 2 * s, hy - 34]);
        line('#e8f7ff', 2.2, [hx - 3 + 4 * s, hy - 17], [hx - 3 + 15 * s, hy - 24]);
        line('#e8f7ff', 2.2, [hx - 3 + 6 * s, hy - 23], [hx - 3 + 17 * s, hy - 34]);
      }
    });
  if (c.horns === 'lantern') {
    line(c.light, 2, [hx - 2, hy - 8], [hx + 6, hy - 24], [hx + 20, hy - 22]);
    glowing(c.glow, 18, () => oval(hx + 21, hy - 18 + Math.sin(t * 4) * 1.5, 4.5, 5, c.glow));
  }
}
function paintBeast(style, t, hit, act) {
  const c = BEASTS[style],
    [bx, by] = c.body,
    fur = hit ? '#fff' : c.fur,
    run = act === 'charge' ? 14 : 7;
  for (const [x, s] of [
    [-bx * 0.66, 1],
    [-bx * 0.4, -1],
    [bx * 0.42, -1],
    [bx * 0.7, 1],
  ]) {
    const q = Math.sin(t * run) * 4 * s;
    line(s > 0 ? c.dark : fur, 5.4, [x, 2], [x + q, 14]);
    oval(x + q + 1, 14.5, 3.6, 2.2, c.dark);
  }
  line(fur, 4, [-bx, -6], [-bx - 10, -10 + Math.sin(t * 5) * 4], [-bx - 15, -3 + Math.sin(t * 5) * 6]);
  oval(0, -5, bx, by, fur);
  if (c.ribs) for (let i = -2; i < 4; i++) line(c.dark, 2, [i * 5 - 1, -13], [i * 5 + 2, 1]);
  else oval(-3, -11, bx * 0.7, by * 0.36, c.light + '88');
  oval(0, 2, bx * 0.8, by * 0.36, c.dark + '88');
  if (c.mane)
    for (let i = 0; i < 9; i++)
      oval(bx * 0.62 + Math.cos(i * 0.7) * 10, -11 + Math.sin(i * 0.7) * 11, 6, 6, i % 2 ? c.mane : c.dark);
  const hx = bx + 3,
    hy = -13 + Math.sin(t * 3);
  oval(hx - 2, hy, 9.5, 8.5, fur);
  shape(fur, [hx + 2, hy - 5], [hx + 16, hy + 1], [hx + 15, hy + 6], [hx, hy + 8]);
  shape(c.dark, [hx + 4, hy + 5], [hx + 15, hy + 4], [hx + 12, hy + 8 + (act ? 4 : 0)], [hx + 2, hy + 9]);
  for (let i = 0; i < 3; i++) shape('#fff', [hx + 6 + i * 3, hy + 4], [hx + 7.4 + i * 3, hy + 8], [hx + 8.6 + i * 3, hy + 4]);
  shape(c.dark, [hx - 7, hy - 5], [hx - 5, hy - 15], [hx, hy - 7]);
  glowing(c.glow, 8, () => oval(hx + 4, hy - 1.5, 1.9, 1.9, c.glow));
  paintHorns(c, hx, hy, t);
}

const WRAITHS = {
  weaver: { robe: '#385381', dark: '#141933', glow: '#93ebff', face: '#0e1538', wings: '#647ea2' },
  reaper: { robe: '#85428e', dark: '#371a4d', glow: '#ff9ac8', face: '#f7ddeb', held: 'scythe' },
  bog: { robe: '#3a4a2c', dark: '#1c2716', glow: '#b6ff7a', face: '#7f9a5a' },
  grave: { robe: '#22383a', dark: '#101d20', glow: '#8fffe0', face: '#dcd6c0', held: 'scythe' },
  ember: { robe: '#4a1f18', dark: '#220e10', glow: '#ff8a3c', face: '#2c1512', held: 'censer' },
  moon: { robe: '#37306c', dark: '#191638', glow: '#c9b8ff', face: '#1c1836', wings: '#6a5cc4' },
  light: { robe: '#efe6cc', dark: '#b9a983', glow: '#fff3b8', face: '#fffbe8', wings: '#fff8dc', eyes: '#e0a83c' },
};
function paintWraith(style, t, hit, act) {
  const c = WRAITHS[style],
    reach = act ? -8 : 0,
    beat = Math.sin(t * 6) * 4;
  ctx.translate(0, Math.sin(t * 2.2) * 3 - 6);
  if (c.wings)
    for (const s of [-1, 1])
      glowing(c.glow, 8, () =>
        shape(c.wings, [s * 6, -12], [s * (34 + beat), -34], [s * 30, -10], [s * (26 + beat), 8], [s * 6, 2]),
      );
  const hem = (k) => Math.sin(t * (5 - k) + k) * 3;
  shape(
    hit ? '#fff' : c.robe,
    ...[
      [-9, -14],
      [9, -14],
      [15, 14],
      [8, 20 + hem(0)],
      [3, 13],
      [-3, 21 + hem(1)],
      [-9, 13],
      [-15, 18],
    ],
  );
  shape(c.dark, [2, -14], [9, -14], [15, 14], [8, 18], [4, 10]);
  oval(0, -20, 10, 11, hit ? '#fff' : c.robe);
  oval(1.5, -19, 6.6, 8, c.face);
  glowing(c.glow, 10, () => [oval(-1, -20, 1.8, 2.4, c.eyes || c.glow), oval(4.6, -20, 1.8, 2.4, c.eyes || c.glow)]);
  line(c.robe, 5, [-9, -9], [-16, -2 + reach]);
  line(c.robe, 5, [9, -9], [17, -4 + reach]);
  glowing(c.glow, 14, () => {
    oval(-17, -2 + reach, 3.4, 3.4, c.glow);
    if (c.held === 'scythe') {
      line('#5a5044', 2.6, [18, 18 + reach], [18, -34 + reach]);
      shape(c.glow, [18, -34 + reach], [40, -30 + reach], [46, -16 + reach], [34, -25 + reach], [18, -28 + reach]);
    } else if (c.held === 'censer') {
      const x = 20 + Math.sin(t * 3) * 6;
      line('#8a6a3c', 1.4, [17, -4 + reach], [x, 12 + reach]);
      oval(x, 14 + reach, 5, 5, c.glow);
    } else oval(18, -4 + reach, 3.4, 3.4, c.glow);
  });
}
const GOLEMS = {
  colossus: { rock: '#706078', dark: '#251d33', light: '#ffca64' },
  spore: { rock: '#3a5a4c', dark: '#1d332c', light: '#7dffb8', caps: true },
  glass: { rock: '#d69a5c', dark: '#8a5636', light: '#fff0c9' },
};
function paintGolem(style, t, hit, act) {
  const c = GOLEMS[style],
    rock = hit ? '#fff' : c.rock,
    sway = Math.sin(t * 2) * 2,
    up = act ? -12 : 0;
  oval(-9, 10, 7, 8, c.dark);
  oval(9, 10, 7, 8, c.dark);
  shape(rock, [-19, -16], [-8, -27], [10, -26], [20, -14], [15, 5], [-14, 6]);
  shape(c.dark, [4, 5], [8, -25], [20, -14], [15, 5]);
  for (const s of [-1, 1]) {
    oval(s * 23, -9 + up + sway * s, 8, 9, rock);
    oval(s * 26, 5 + up * 1.6 + sway * s, 9, 9, c.dark);
  }
  oval(2, -29, 9, 8, rock);
  glowing(c.light, 12, () => {
    oval(-1, -29, 2, 2, c.light);
    oval(6, -29, 2, 2, c.light);
    oval(0, -10, 5 + Math.sin(t * 3), 5 + Math.sin(t * 3), c.light);
  });
  for (let i = 0; i < 5; i++) {
    const x = -14 + i * 7,
      h = 10 + ((i * 7) % 5) * 3;
    if (c.caps) {
      line('#cfe0c8', 3, [x, -22], [x, -24 - h]);
      glowing(c.light, 8, () => oval(x, -25 - h, 7, 4, i % 2 ? c.light : '#4fb88a'));
    } else
      glowing(c.light, 8, () => shape(i % 2 ? c.light : '#ffc27c', [x - 4, -21], [x + (i - 2) * 2, -24 - h * 1.5], [x + 4, -21]));
  }
}
// Half fire, half frost.
function paintDemon(style, t, hit, act) {
  const up = act ? -10 : 0;
  for (const [s, wing, body, horn, eye, from, to] of [
    [-1, '#c22b3e', '#7a1a2a', '#ff6f5a', '#ff9a7a', 1.57, 4.712],
    [1, '#2f7fc4', '#1e4f86', '#8fe0ff', '#c8f2ff', -1.57, 1.57],
  ]) {
    shape(wing, [s * 5, -14], [s * 34, -34 + Math.sin(t * 4) * 4], [s * 27, -12], [s * 31, 2], [s * 8, 0]);
    ctx.fillStyle = hit ? '#fff' : body;
    ctx.beginPath();
    ctx.ellipse(0, -4, 13, 17, 0, from, to);
    ctx.fill();
    shape(horn, [s * 5, -29], [s * 14, -42], [s * 9, -27]);
    glowing(horn, 14, () => oval(s * 19, -3 + up, 5.5, 5.5, eye));
  }
  oval(0, -23, 9, 9, hit ? '#fff' : '#2c1826');
  oval(-3, -23, 2, 2, '#ff9a7a');
  oval(4, -23, 2, 2, '#c8f2ff');
}
function paintWyrm(style, t, hit, act) {
  for (const s of [-1, 1]) {
    const flap = Math.sin(t * 5) * 9;
    ctx.globalAlpha = 0.5;
    shape('#58c9b4', [-12, -6], [-34, s * 40 + flap - 8], [-58, s * 34 + flap], [-40, 0]);
    ctx.globalAlpha = 1;
    line('#e6e0ca', 3, [-12, -6], [-34, s * 40 + flap - 8], [-58, s * 34 + flap]);
  }
  for (let i = 11; i > 0; i--) {
    const x = -i * 9,
      y = Math.sin(t * 2.6 - i * 0.55) * (5 + i * 0.7) - 4;
    oval(x, y, 9 - i * 0.45, 8 - i * 0.4, hit ? '#fff' : i % 2 ? '#d9d4bf' : '#b7b29c');
    line('#efe9d2', 2.4, [x, y - 6], [x - 5, y - 18 + i * 0.6]);
    oval(x, y, 2.4, 2.4, '#9ffbe4');
  }
  shape(hit ? '#fff' : '#e9e3cd', [-4, -14], [16, -15], [34, -5], [33, 1], [6, 4], [-6, 2]);
  shape('#cfc9b2', [4, 5], [30, 4 + (act ? 8 : 2)], [26, 9 + (act ? 9 : 2)], [2, 10]);
  for (let i = 0; i < 5; i++) shape('#fff', [12 + i * 4, 0], [14 + i * 4, 6], [16 + i * 4, 0]);
  shape('#efe9d2', [-2, -13], [-18, -26], [4, -14]);
  glowing('#8fffe0', 14, () => oval(10, -7, 3.2, 3.2, '#8fffe0'));
}
function paintRider(style, t, hit, act, fighting) {
  ctx.save();
  paintHorse(style, t, fighting ? 1 : 0.25, hit);
  ctx.restore();
  ctx.translate(-1, -24);
  ctx.scale(0.86, 0.86);
  paintKnight(style, t, hit, act);
}
export function drawTrialSpirit(kind, t, hit, act) {
  if (kind === 0) paintBeast('hound', t, hit, act);
  else if (kind === 3) paintGolem('colossus', t, hit, act);
  else paintWraith(kind === 1 ? 'weaver' : 'reaper', t, hit, act);
}
const PAINT = {
  crabber,
  lantern,
  helmsman,
  glassmoth: moth,
  shardling: mirrorback,
  orris,
  ...{ knight: paintKnight, beast: paintBeast, wraith: paintWraith, golem: paintGolem },
  ...{ demon: paintDemon, wyrm: paintWyrm, rider: paintRider },
};
const WIDE = { wyrm: 40, rider: 26 },
  TALL = { crabber: 58, lantern: 72, helmsman: 92, glassmoth: 62, orris: 64, wyrm: 34, rider: 66 };
export function drawElite(e) {
  const d = ROSTER[e.type],
    s = d.size,
    t = state.time + (e.seed || 0),
    color = colorOf(e),
    fighting = e.ai?.state === 'combat';
  ctx.save();
  ctx.translate(e.x, e.y);
  oval(0, 15 * s, (WIDE[d.look] || 18) * s, 6.5 * s, '#0008');
  // A ring of power under every elite.
  ctx.strokeStyle = e.friend ? '#ffffff66' : color;
  ctx.globalAlpha = 0.45 + 0.2 * Math.sin(t * 3);
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.ellipse(0, 15 * s, 22 * s, 9 * s, 0, 0, 6.283);
  ctx.stroke();
  ctx.globalAlpha = 1;
  ctx.lineCap = ctx.lineJoin = 'round';
  ctx.save();
  ctx.scale(Math.cos(e.face) < 0 ? -s : s, s);
  PAINT[d.look](d.style, t, e.hit > 0, e.act, fighting);
  ctx.restore();
  const top = -(TALL[d.look] || 46) * s;
  if (e.hp < e.max || fighting) {
    ctx.fillStyle = '#0c0a12dd';
    ctx.fillRect(-30, top, 60, 6);
    ctx.fillStyle = e.friend ? '#6fd08a' : '#e2483f';
    ctx.fillRect(-29, top + 1, 58 * clamp(e.hp / e.max, 0, 1), 4);
    ctx.strokeStyle = color;
    ctx.lineWidth = 1;
    ctx.strokeRect(-30.5, top - 0.5, 61, 7);
  }
  if (
    e.friend &&
    !fighting &&
    ['sunguard', 'moonguard'].includes(e.type) &&
    !(mouseWorld.known && Math.hypot(mouseWorld.x - e.x, mouseWorld.y - e.y) < e.r * 1.6)
  ) {
    ctx.restore();
    return;
  }
  ctx.textAlign = 'center';
  ctx.font = `bold ${d.xp >= 30 ? 12 : 10}px Georgia`;
  ctx.lineWidth = 3;
  ctx.strokeStyle = '#0b0a12cc';
  ctx.fillStyle = color;
  ctx.strokeText(d.name, 0, top - 6);
  ctx.fillText(d.name, 0, top - 6);
  ctx.restore();
}
