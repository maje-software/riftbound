// How elite enemies look: knights, beasts, wraiths, golems, riders, the bone wyrm. Their data: enemies/roster.js.
import { drawNightKite } from './nightKite.js';
import { paintHorror } from './horrors.js';
import { paintCorsair } from './corsairs.js';
import { wildBeast } from './wildCourt.js';
import { herald, seal } from './heraldry.js';
import { drawMorrow } from './morrow.js';
import { crabber, lantern, helmsman } from './wreckfolk.js';
import { coastFoes, coastTall } from './coastFoes.js';
import { moth, mirrorback, orris } from './moonglass.js';
import { clamp } from '../core/math.js';
import { state } from '../core/state.js';
import { drawnAim } from './pointer.js';
import { monsterPose, paintGolem, paintDemon, paintWyrm } from './colossi.js';
import { colorOf, MOVES, JAB } from '../enemies/elites.js';
import { ROSTER } from '../enemies/roster.js';
import { ctx } from './canvas.js';
import { glowing, line, oval, paintHorse, shape } from './horses.js';
import { still } from './battlePaint.js';
import { word } from './words.js';

// plate: armour, dark: its shadow side, trim: edges, cloth: cape, glow: eyes and weapon
const K = (plate, dark, trim, cloth, glow, crest, weapon, more) => ({ plate, dark, trim, cloth, glow, crest, weapon, ...more });
const KNIGHTS = {
  sun: K('#373746', '#161720', '#ffe5a6', '#0e0f18', '#ffce69', 'hart', 'spear', { shield: true }),
  sunlord: K('#47434a', '#1e1d23', '#ffefcc', '#14131b', '#fff1a8', 'hartlord', 'sword', { shield: true }),
  moon: K('#437091', '#112949', '#bde8ec', '#136c83', '#9bf2ff', 'moth', 'glaive'),
  moonlord: K('#679eaf', '#1e3b61', '#f2feff', '#0b445f', '#b9ffff', 'mothlord', 'glaive'),
  ember: K('#4a2c28', '#241417', '#ff9a4c', '#6a1d14', '#ff7a3c', 'crown', 'axe'),
  grave: K('#4f5f63', '#253036', '#a9c9c4', '#26363a', '#8fffe0', 'horns', 'sword', { bone: true }),
  light: K('#e9e2cf', '#a89b80', '#fffbe6', '#f7f0d8', '#fff3b8', 'halo', 'sword', { hollow: true }),
  saint: K('#e6efe8', '#7e9590', '#ffe9a6', '#f0e9d2', '#aafff0', 'halo', 'lance', { bone: true }),
};
// What shines, as a picture with its blurred light, at (x, y). name: with everything that changes its look but the light.
function glowed(name, w, h, foot, colour, blur, paint, x = 0, y = 0) {
  ctx.translate(x, y);
  still('elite ' + name + ' ' + colour, w, h, foot, () => glowing(colour, blur, paint));
  ctx.translate(-x, -y);
}
function paintCrest(c) {
  if (c.crest === 'hart' || c.crest === 'hartlord') {
    for (const q of [-1, 1]) {
      ctx.save();
      ctx.scale(q, 1);
      herald(ctx, 'M3 -24L8 -30L7 -38L10 -35L11 -30L14 -33L14 -41L16 -36L19 -39L17 -31L8 -23L5 -20Z', c.trim, '#3f2430', 1.2);
      ctx.restore();
    }
    herald(ctx, 'M-5 -26L0 -32L5 -26L0 -22Z', c.cloth, '#271724');
    oval(0, -27, 1.5, 1.5, c.trim);
    if (c.crest === 'hartlord') for (let i = -1; i <= 1; i++) line(c.trim, 2, [i * 3, -31], [i * 5, -39 + Math.abs(i) * 3]);
  }
  if (c.crest === 'moth' || c.crest === 'mothlord') {
    for (const q of [-1, 1]) {
      ctx.save();
      ctx.scale(q, 1);
      herald(ctx, 'M5 -21Q8 -33 19 -35Q19 -25 12 -23Q18 -23 14 -16L11 -12L10 -20L7 -16Z', c.trim, '#131431', 1.25);
      herald(ctx, 'M9 -23L17 -32L15 -27Z M11 -22L14 -21L13 -18Z', c.cloth);
      oval(13, -27, 1.45, 1.1, c.dark);
      ctx.restore();
    }
    herald(ctx, 'M-4 -28L0 -34L5 -28L0 -23Z', c.glow, c.dark);
    if (c.crest === 'mothlord') herald(ctx, 'M-8 -41Q0 -29 8 -41Q9 -22 -8 -41Z', c.trim, c.dark);
  }
  if (c.crest === 'halo')
    glowed('halo', 60, 44, 58, c.glow, 14, () => {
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
  if (c.crest === 'crown') shape(c.trim, [-8, -26], [-9, -35], [-4, -30], [0, -37], [4, -30], [9, -35], [8, -26]);
}
function paintWeapon(c) {
  if (c.weapon === 'spear' || c.weapon === 'lance') {
    line('#5d432c', 3, [-16, 0], [34, 0]);
    glowed('spear ' + c.trim, 128, 32, 16, c.glow, 8, () => shape(c.trim, [32, -4.5], [50, 0], [32, 4.5], [35, 0]));
  } else if (c.weapon === 'glaive') {
    line('#2a2430', 3, [-18, 0], [26, 0]);
    herald(ctx, 'M21 -2C38 -24 45 -9 53 -21Q48 -3 35 -1L26 6Z', c.trim, '#152541', 1.5);
    herald(ctx, 'M26 -2Q35 -11 45 -12Q35 -7 28 1Z', c.cloth);
    oval(28, -2, 2.1, 2.1, c.glow);
    shape(c.trim, [-18, -2], [-27, -8], [-24, 4]);
  } else if (c.weapon === 'axe') {
    line('#3c2a22', 3.4, [-8, 0], [28, 0]);
    glowed('axe ' + c.trim, 96, 56, 28, c.glow, 8, () =>
      shape(c.trim, [20, -2], [17, -15], [34, -13], [31, 0], [34, 13], [17, 15], [20, 2]),
    );
  } else {
    glowed('sword ' + c.trim, 112, 30, 15, c.glow, 8, () => shape(c.trim, [3, -3], [34, -2], [42, 0], [34, 2], [3, 3]));
    ctx.fillStyle = c.dark;
    ctx.fillRect(0, -7, 3.4, 14);
  }
}
function paintKnight(style, t, hit, act, m = {}) {
  const { step = 0, lift = 0, wind = 0, strike = 0, flinch = 0 } = m;
  const c = KNIGHTS[style],
    plate = hit ? '#fff' : c.plate;
  const cape = Math.sin(t * 3) * 3 - Math.abs(step) * 4;
  const arm = -0.74 + Math.sin(t * 2) * 0.05 - wind * 0.98 + strike * 1.17 + step * 0.13;
  const thrust = strike * 11 - wind * 4,
    high = wind * 8 + flinch * 2;
  shape('#21162b', [-25 + cape, 12], [-7, -14], [7, -12], [0, 16], [-15, 13]);
  shape(c.cloth, [-8, -14], [5, -14], [0, 13], [-12 + cape * 0.4, 12], [-23 + cape, 11]);
  shape('#22153272', [-19 + cape, 11], [-6, -10], [-10, 12]);
  line(c.trim, 1, [-22 + cape, 11], [-14, 12], [-8, 11]);
  for (const s of [-1, 1]) {
    const x = s * (7 + step * 4),
      y = 15 - Math.max(0, lift * s) * 5;
    line('#16132a', 8, [s * 5, 3], [x, y - 2]);
    line(c.dark, 5, [s * 5, 3], [x, y - 2]);
    shape(plate, [x - 4, y - 6], [x + 3, y - 7], [x + 4, y - 2], [x + 6, y], [x - 3, y]);
    line(c.trim, 1.2, [x - 3, y - 6], [x + 3, y - 7]);
  }
  ctx.translate(thrust * 0.24 - flinch * 2, Math.sin(t * 2) * 0.64 + Math.abs(step) - high * 0.21);
  shape('#241529', [-13, 7], [-14, -11], [0, -17], [14, -11], [13, 7], [0, 12]);
  shape(plate, [-11, 6], [-12, -10], [0, -15], [12, -10], [11, 6], [0, 10]);
  shape(c.dark, [2, 9], [4, -13], [12, -10], [11, 6]);
  line(c.trim, 1.6, [-11, 6], [0, 10], [11, 6]);
  line(c.trim, 1.6, [-8, -9], [0, -3], [8, -9]);
  glowed('gem', 32, 32, 19, c.glow, 9, () => oval(0, -3, 2.6, 2.6, c.glow));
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
    glowed('skull eyes', 40, 28, 34, c.glow, 8, () => {
      oval(-2.3, -20, 1.1, 1.3, c.glow);
      oval(3.7, -20, 1.1, 1.3, c.glow);
    });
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
    glowed('visor', 40, 28, 34, c.glow, 8, () => {
      ctx.fillStyle = c.glow;
      ctx.fillRect(-4, -20.4, 3, 2);
      ctx.fillRect(2.5, -20.4, 3, 2);
    });
  }
  paintCrest(c);
  if (c.shield) {
    shape('#1c1422', [-22, -13], [-6, -17], [-4, 5], [-13, 15], [-22, 5]);
    shape(c.dark, [-20, -12], [-7, -15], [-6, 4], [-13, 13], [-20, 4]);
    shape(plate, [-18.5, -10], [-8.5, -12.5], [-7.5, 3], [-13, 10], [-18.5, 3]);
    shape(c.cloth, [-17, -9], [-10, -11], [-9, 3], [-13, 8], [-17, 3]);
    seal(ctx, 'sun', -13, -2, 14, c.trim);
  } else if (c.crest === 'moth' || c.crest === 'mothlord') {
    herald(ctx, 'M-16 -10Q-27 -7 -21 1L-17 11L-14 2L-10 8L-7 -6Z', c.cloth, c.trim, 1.4);
    seal(ctx, 'moon', -15, -3, 12);
  }
  ctx.save();
  const hand = 17 + thrust,
    palm = -4 - high + strike * 4;
  line('#1b1324', 8, [10, -10], [14, -4], [hand, palm]);
  line(plate, 5, [10, -10], [14, -4], [hand, palm]);
  ctx.translate(hand, palm);
  ctx.rotate(arm);
  if (strike > 0.12) {
    ctx.save();
    ctx.globalAlpha = strike * 0.4;
    shape(c.glow, [20, 0], [26, -24], [22, -39], [33, -19], [38, -4]);
    ctx.restore();
  }
  paintWeapon(c);
  oval(0, 0, 4.4, 4.6, '#180e26');
  oval(-0.5, -0.6, 3.1, 3.4, plate);
  line(c.trim, 1, [-3, 0], [3, -1]);
  ctx.restore();
}

const WRAITHS = {
  bog: { robe: '#3a4a2c', dark: '#1c2716', glow: '#b6ff7a', face: '#7f9a5a' },
  grave: { robe: '#22383a', dark: '#101d20', glow: '#8fffe0', face: '#dcd6c0', held: 'scythe' },
  ember: { robe: '#4a1f18', dark: '#220e10', glow: '#ff8a3c', face: '#2c1512', held: 'censer' },
  moon: { robe: '#37306c', dark: '#191638', glow: '#c9b8ff', face: '#1c1836', wings: '#6a5cc4' },
  light: { robe: '#efe6cc', dark: '#b9a983', glow: '#fff3b8', face: '#fffbe8', wings: '#fff8dc', eyes: '#e0a83c' },
};
function paintWraith(style, t, hit, act, { wind = act ? 0.75 : 0, strike = 0, flinch = 0 } = {}) {
  const c = WRAITHS[style],
    reach = -13 * wind + strike * 9,
    beat = Math.sin(t * 6) * 4;
  ctx.translate(-flinch * 3 + strike * 3, Math.sin(t * 2.2) * 3 - 6 - wind * 3);
  if (c.wings)
    for (const s of [-1, 1]) {
      ctx.save();
      ctx.scale(s, 1);
      ctx.translate(6, -7);
      ctx.rotate(beat * 0.04 - wind * 0.55);
      for (let j = 0; j < 5; j++) {
        const x = 34 - 3 * j,
          y = -30 + j * 10;
        shape(c.dark, [0, 2], [10, y * 0.6 - 1], [x + 2, y], [x - 5, y + 10], [0, 8]);
        shape(c.wings, [0, 2], [10, y * 0.6], [x, y + 1], [x - 7, y + 9], [1, 7]);
        shape(c.glow, [7, 2], [x, y + 1], [x - 12, y + 8]);
      }
      ctx.restore();
    }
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
  for (const s of [-1, 1]) {
    shape(c.dark, [0, -13], [s * 8, -9], [s * 14, 14], [s * 5, 7]);
    line(c.glow, 1.1, [s * 9, -8], [s * 6, 2], [s * 12, 15]);
    shape(c.robe, [s * 8, -9], [s * 16, -19], [s * 13, -6], [s * 6, 0]);
  }
  shape(c.glow, [-3, -4], [0, -9], [3, -4], [0, 0]);
  oval(0, -20, 10, 11, hit ? '#fff' : c.robe);
  oval(1.5, -19, 6.6, 8, c.face);
  glowed('wraith eyes', 48, 40, 40, c.glow, 10, () => {
    oval(-1, -20, 1.8, 2.4, c.eyes || c.glow);
    oval(4.6, -20, 1.8, 2.4, c.eyes || c.glow);
  });
  shape(c.dark, [-12, -20], [0, -39], [12, -20], [0, -27]);
  line(c.glow, 1.3, [-11, -20], [0, -27], [11, -20]);
  shape(c.glow, [-2, -29], [0, -34], [2, -29], [0, -25]);
  line(c.robe, 5, [-9, -9], [-16, -2 + reach]);
  line(c.robe, 5, [9, -9], [17, -4 + reach]);
  const hand = (x, y, r) => glowed('hand ' + r, 48, 48, 24, c.glow, 14, () => oval(0, 0, r, r, c.glow), x, y);
  hand(-17, -2 + reach, 3.4);
  if (c.held === 'scythe') {
    line('#5a5044', 2.6, [18, 18 + reach], [18, -34 + reach]);
    glowed(
      'scythe',
      80,
      56,
      26,
      c.glow,
      14,
      () => shape(c.glow, [-14, -9], [8, -5], [14, 9], [2, 0], [-14, -3]),
      32,
      -25 + reach,
    );
  } else if (c.held === 'censer') {
    const x = 20 + Math.sin(t * 3) * 6;
    line('#8a6a3c', 1.4, [17, -4 + reach], [x, 12 + reach]);
    hand(x, 14 + reach, 5);
  } else hand(18, -4 + reach, 3.4);
}
function paintRider(style, t, hit, act, motion) {
  ctx.save();
  paintHorse(style, t, Math.hypot(motion.step, motion.lift), hit);
  ctx.restore();
  ctx.translate(-1, -24);
  ctx.scale(0.86, 0.86);
  paintKnight(style, t, hit, act, { ...motion, step: 0, lift: 0 });
}
const PAINT = {
  horror: paintHorror,
  corsair: paintCorsair,
  morrow: drawMorrow,
  ...coastFoes,
  crabber,
  lantern,
  helmsman,
  glassmoth: moth,
  shardling: mirrorback,
  orris,
  ...{ knight: paintKnight, beast: wildBeast, wraith: paintWraith, golem: paintGolem },
  ...{ demon: paintDemon, wyrm: paintWyrm, rider: paintRider },
};
const WIDE = { horror: 30, beast: 28, wyrm: 40, rider: 26 },
  TALL = {
    ...coastTall,
    horror: 86,
    corsair: 72,
    morrow: 88,
    crabber: 58,
    lantern: 72,
    helmsman: 92,
    glassmoth: 62,
    orris: 64,
    wyrm: 69,
    rider: 93,
    golem: 60,
    demon: 66,
    beast: 60,
    knight: 71,
    wraith: 61,
  };
const LEADER = { font: 'bold 10px Georgia', size: 10, edge: '#0b0a12cc', width: 3 },
  LORD = { ...LEADER, font: 'bold 12px Georgia', size: 12 };
// Keep the same leading foot when the captain is chasing almost vertically.
const seaFacing = new WeakMap();
function silhouette(e,look) {
  const x = Math.cos(e.face);
  if(look!=='corsair') return x<0?-1:1;
  if(Math.abs(x)>.18 || !seaFacing.has(e)) seaFacing.set(e,x<0?-1:1);
  return seaFacing.get(e);
}
export function drawElite(e) {
  // The kite paints its own arrival, body and shadows. Roster previews take this route too.
  if (e.type === 'nightKite') return drawNightKite(e);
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
  ctx.scale(silhouette(e, d.look) * s, s);
  const duration = e.act === 'jab' ? JAB : MOVES[e.act]?.wait || 0.3,
    left = e.act ? clamp((e.strikeAt || 0) - state.time, 0.01, duration) : 0;
  const motion = monsterPose(e, left, duration);
  PAINT[d.look](d.style, t, e.hit > 0, e.act, motion, e.type);
  ctx.restore();
  if(e.jabUntil && e.jabUntil>state.time-.14){
    const u = clamp((state.time - e.jabUntil + JAB) / (JAB + 0.14), 0, 1);
    ctx.save();ctx.rotate(e.face);ctx.globalAlpha=Math.sin(u*Math.PI);
    ctx.beginPath();ctx.arc(0,0,e.r+23,-1.6+1.9*u,-1.23+2.5*u);
    ctx.strokeStyle=color;ctx.lineWidth=6;ctx.stroke();ctx.strokeStyle='#fff9d0';ctx.lineWidth=2;ctx.stroke();ctx.restore();
  }
  const top = -(e.side && d.look === 'knight' ? 47 : d.style === 'stag' ? 98 : TALL[d.look] || 46) * s;
  if (!e.friend && (e.hp < e.max || fighting || e.side)) {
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
    !(drawnAim.known && Math.hypot(drawnAim.x - e.x, drawnAim.y - e.y) < e.r * 1.6)
  ) {
    ctx.restore();
    return;
  }
  word(d.name, 0, top - 6, d.xp >= 30 || e.horror ? LORD : LEADER, color);
  ctx.restore();
}
