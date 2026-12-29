// Drawing the things one can ride: horses of flesh, fire, moonlight and bone, a bear, a cow. Used for mounts and for riders.
import { exotic } from './moonglass.js';
import { strider } from './strider.js';
import { herald } from './heraldry.js';
import { ctx } from './canvas.js';
import { light } from './gradients.js';

export const oval = (x, y, rx, ry, color, rot = 0) => {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, rot, 0, 6.283);
  ctx.fill();
};
export const shape = (color, ...points) => {
  ctx.fillStyle = color;
  ctx.beginPath();
  for (const [x, y] of points) ctx.lineTo(x, y);
  ctx.closePath();
  ctx.fill();
};
export const line = (color, w, ...points) => {
  ctx.strokeStyle = color;
  ctx.lineWidth = w;
  ctx.beginPath();
  for (const [x, y] of points) ctx.lineTo(x, y);
  ctx.stroke();
};
// Several of the same colour and width with one stroke.
export const lines = (color, w, ...paths) => {
  ctx.strokeStyle = color;
  ctx.lineWidth = w;
  ctx.beginPath();
  for (const points of paths) for (let i = 0; i < points.length; i++) i ? ctx.lineTo(...points[i]) : ctx.moveTo(...points[i]);
  ctx.stroke();
};
// Blurs on every call: for a few shapes at a time. light() (render/gradients.js) under a plain shape costs far less.
export const glowing = (color, blur, paint) => {
  ctx.shadowColor = color;
  ctx.shadowBlur = blur;
  paint();
  ctx.shadowBlur = 0;
};

const HORSES = {
  courser: { coat: '#8a5430', dark: '#5a331c', mane: '#2e1a10', tack: '#b8432a', eye: '#1c120c' },
  ember: {
    coat: '#b3552a',
    dark: '#6c2812',
    mane: '#ff9a3c',
    tack: '#ffd27a',
    eye: '#ffe9a0',
    fire: '#ff8a2c',
    armour: '#d9a441',
  },
  veil: {
    coat: '#4a4580',
    dark: '#25224c',
    mane: '#c9b8ff',
    tack: '#a695ff',
    eye: '#f0eaff',
    fire: '#a695ff',
    antlers: '#ded6ff',
  },
  bear: { coat: '#cfe0ef', dark: '#7f9bb8', mane: '#ffffff', tack: '#4f7fb0', eye: '#1c2a3a', bear: true },
  cow: { coat: '#f0eadb', dark: '#51483f', mane: '#51483f', tack: '#c9a24e', eye: '#1c120c', cow: true },
  grave: {
    ...{ coat: '#d8d2bd', dark: '#3c4a4b', mane: '#8fffe0', tack: '#253036', eye: '#8fffe0' },
    ...{ bone: true, fire: '#8fffe0', armour: '#4f5f63' },
  },
  saint: {
    ...{ coat: '#efe9d4', dark: '#7c8f8a', mane: '#fff3b8', tack: '#e7b84a', eye: '#b8fff0' },
    ...{ bone: true, fire: '#fff0a8', armour: '#e9eee6', halo: true },
  },
};
// t: time; gait: 0 standing to 1 galloping. Faces right; the rider sits at (0, -22).
export function paintHorse(kind, t, gait, hit, stride, ride) {
  gait = Math.min(1, gait);
  if (kind === 'eclipse') return strider(t, gait, stride, ride);
  if (['glasswing', 'boar', 'lynx'].includes(kind)) {
    return exotic(kind, t, gait, hit, stride, ride);
  }
  const c = HORSES[kind],
    coat = hit ? '#fff' : c.coat,
    heavy = c.bear || c.cow,
    // Separate stride phase from blending. Multiplying elapsed world time by a changing speed caused leg flicker.
    f = stride ?? t * (heavy ? 9 : 13),
    breath = Math.sin(t * 2.65) * (1 - gait),
    bob = (0.5 - 0.5 * Math.cos(f)) * (heavy ? 2.6 : 3.8) * gait + 0.65 * breath - (ride?.land || 0) * 2.3,
    alpha = ctx.globalAlpha;

  if (c.fire && gait > 0.1)
    for (let i = 0; i < 7; i++) {
      const q = (t * 2.2 + i / 7) % 1;
      ctx.globalAlpha = alpha * (1 - q) * 0.6 * gait;
      oval(-16 - q * 34, 17 - q * 12 + Math.sin(i * 4) * 4, 6 * (1 - q) + 1, 5 * (1 - q) + 1, c.fire);
    }
  ctx.globalAlpha = alpha;
  ctx.translate(0, -bob);
  // Hind hocks fold back while the forelegs reach forward. Gather and suspension lead into the next landing.
  for (const [x, offset, far] of [
    [-11, 0.66, true],
    [12, 3.35, true],
    [-16, 0, false],
    [17, 2.7, false],
  ]) {
    const a = f + offset,
      reach = Math.sin(a) * (heavy ? 7 : 11.5) * gait + (ride?.spring || 0) * (x > 0 ? -4 : -7),
      lift = Math.max(0, Math.cos(a)) * gait + (ride?.spring || 0),
      front = x > 0,
      foot = 19 + bob - lift * (heavy ? 5 : 8) - (far ? 2 : 0),
      width = c.bone ? 3.3 : heavy ? 6.5 : 4.6,
      ankle = x + reach - 1,
      limb = [
        [x, 0],
        [x + reach * 0.36 + (front ? 1 : -1) * (1.4 + lift * 3), 8 - lift * 3],
        [ankle, foot - 3],
        [ankle + 2, foot],
      ];
    line('#261c2c', width + 1.7, ...limb);
    line(far ? c.dark : coat, width, ...limb);
    if (c.fire) {
      light(ctx, ankle + 2, foot, 9, c.fire + 'cc', 0.84);
      oval(ankle + 2, foot, 4, 2.6, c.fire);
    } else {
      oval(ankle + 2, foot, 4, 2.4, '#271d29', lift * 0.45);
      line(c.tack, 1.4, [ankle - 1.5, foot - 4], [ankle + 1.8, foot - 5]);
    }
  }
  // Tail and cover hairs lag the canter.
  ctx.save();
  ctx.translate(-20, -6);
  ctx.rotate(0.14 * Math.sin(4 * t) + 0.54 * gait + 0.12 * Math.sin(f - 0.6) * gait);
  ctx.beginPath();
  ctx.moveTo(2, -4);
  ctx.bezierCurveTo(-13, -7, -9, 10, -22, 11);
  ctx.quadraticCurveTo(-9, 15, -4, 6);
  ctx.lineTo(-6, 12);
  ctx.lineTo(3, 2);
  ctx.closePath();
  ctx.fillStyle = c.mane;
  ctx.fill();
  ctx.strokeStyle = '#261c2c';
  ctx.lineWidth = 1.5;
  ctx.stroke();
  line(c.fire || '#fae5be88', 1.1, [0, -2], [-5, 0], [-10, 8]);
  ctx.restore();
  const ink = '#201729';
  herald(
    ctx,
    heavy
      ? 'M-27 -5Q-29 -20 -14 -19L2 -16Q23 -26 28 -10Q30 5 19 10L13 7Q-2 15 -13 9Q-28 13 -27 -5Z'
      : 'M-26 -4C-28 -15 -17 -20 -7 -15L11 -15L19 -18Q27 -15 25 -4L19 7L12 5Q3 10 -10 5L-17 8Q-28 5 -26 -4Z',
    coat,
    ink,
    1.8,
  );
  herald(ctx, 'M-25 -3L-18 0L-13 -7L-11 1Q4 4 13 -2L22 -4L18 5L11 3Q0 8 -11 3L-17 6L-24 2Z', c.dark + 'c5');
  herald(ctx, 'M-24 -9Q-20 -17 -11 -15L-15 -11L-20 -10L-23 -5Z', '#fff7d660');
  if (c.cow) {
    oval(-8, -6, 8, 7, c.dark);
    oval(9, -1, 6, 5, c.dark);
  }
  if (c.bone) {
    for (let i = -3; i < 4; i++) line(c.dark, 2.2, [i * 5.4, -13], [i * 5.4 + 2, 5]);
    line(c.dark, 2, [-22, -9], [20, -11]);
  } else oval(-2, 2, 18, 4, c.dark + '77');
  // Neck, mane, head
  const hx = heavy ? 32 : 33,
    hy = (heavy ? -14 : -29) + Math.sin(f - 0.65) * 2.6 * gait + breath * 1.45;
  ctx.save();
  ctx.translate(hx, hy);
  ctx.rotate(gait * 0.07 * Math.sin(f + 0.66));
  if (heavy) {
    herald(ctx, 'M-21 -3L-14 -7L-8 -8L-4 4L-10 18L-18 22L-14 15L-18 16Z', coat);
    if (c.bear) {
      for (const x of [-8, 4]) {
        oval(x, -7, 4.8, 5.2, ink);
        oval(x, -7, 3.6, 3.8, c.dark);
      }
      herald(ctx, 'M-14 -1Q-7 -12 4 -8L12 -2L17 3L16 8L9 11L1 10L-5 14L-6 11L-13 13L-10 7L-17 6Z', coat, ink);
      herald(ctx, 'M-14 -1L-7 2L-11 3L-3 6L-6 7L2 10L-4 12L-5 9L-12 12L-10 6L-16 5Z', c.dark);
      herald(ctx, 'M4 5Q8 -1 15 2L16 7L9 9L2 6Z', '#f8f6ef');
      oval(14, 3, 3.7, 2.4, ink);
      line(ink, 1, [14, 5], [12, 7], [8, 7]);
      line(ink, 2.2, [-1, -4], [5, -2]);
    } else {
      herald(ctx, 'M-7 -4Q-15 -12 -20 -7Q-18 1 -8 1ZM-8 -5L-5 -10L6 -9L11 -1L13 10L6 14L-2 12L-10 3Z', coat, ink);
      herald(ctx, 'M-6 -5Q-5 -13 -12 -16Q-2 -17 0 -7ZM7 -7L12 -14Q14 -8 10 -4Z', '#ffe1a1', ink, 1.3);
      herald(ctx, 'M-6 -5L3 -8L7 -2L4 2L0 4L-7 0Z', c.dark);
      herald(ctx, 'M1 6Q13 2 16 8Q17 15 4 14L0 11Z', '#f2ad98', ink);
      for (const x of [6, 13]) oval(x, 9, 1.3, 1.9, ink, 0.4);
    }
    line(ink, 5, [-15, -4], [-18, 5], [-12, 14], [-7, 15]);
    line(c.tack, 3, [-15, -4], [-18, 5], [-12, 14], [-7, 15]);
    herald(ctx, 'M-12 11L-8 15L-12 20L-16 15Z', '#ffdb77', ink, 1.1);
  } else {
    herald(ctx, 'M-23 14L-13 -2Q-7 -10 2 -8L0 5L-5 17L-8 27L-13 32L-19 26Z', coat, ink, 1.6);
    herald(ctx, 'M-15 25L-8 6L-14 9L-7 -1L-1 3L-9 26L-13 31Z', c.dark);
    ctx.save();
    ctx.rotate(-0.08 * Math.sin(t * 5) * gait);
    herald(ctx, 'M3 -7Q-6 -13 -17 -6L-13 -5L-24 1L-18 2L-29 8L-21 8L-29 14L-17 13L-13 9L-14 13L-6 1Z', c.mane, ink, 1.45);
    herald(ctx, 'M-1 -7L-14 -3L-10 -3L-20 4L-13 2L-19 7L-9 3Z', '#ffc98d78');
    ctx.restore();
    herald(ctx, 'M-9 1L-8 -7L-10 -16L-3 -10L3 -9L6 -16L8 -5L12 -1L18 8L15 13L9 13L4 8L-3 8Z', coat, ink, 1.65);
    herald(ctx, 'M-8 1L0 5L3 4L9 9L6 10L2 7L-2 7Z', c.dark);
    herald(ctx, 'M3 -8L6 -7L13 6L10 6L6 0Z', '#fbe7c0ce');
    herald(ctx, 'M10 6L16 5L18 9L15 12L10 12L8 9Z', c.dark, ink, 1.1);
    line(ink, 1.2, [14, 11], [10, 10]);
    oval(15, 8, 1.4, 1, ink);
    line(ink, 3.6, [-6, -8], [-4, 6], [8, 9], [12, 3]);
    line(c.tack, 1.65, [-6, -8], [-4, 6], [8, 9], [12, 3]);
    oval(-4, 4, 2.5, 2.5, '#ffe08b');
    line(ink, 5, [-22, 17], [-17, 25], [-9, 28]);
    line(c.tack, 2.75, [-22, 17], [-17, 25], [-9, 28]);
  }
  ctx.restore();
  if (c.bone) {
    shape(c.dark, [hx + 4, hy + 4], [hx + 14, hy + 6], [hx + 5, hy + 8]);
    oval(hx + 2, hy - 1, 3, 3, '#101818');
  }
  if (!c.bone) oval(hx + 2.4, hy - 1, 2.6, 2.3, ink);
  const lid = !c.bone && !gait && Math.cos(t * 1.59 + hx) > 0.996;
  if (lid) line('#201927', 1.4, [hx, hy - 1], [hx + 4, hy - 1]);
  else {
    if (c.fire) light(ctx, hx + 2.4, hy - 1, 6.5, c.fire + '40');
    oval(hx + 2.4, hy - 1, 1.7, 1.7, c.eye);
  }
  if (!lid && !c.bone) oval(hx + 3, hy - 1.6, 0.8, 0.75, '#fff8cf');
  if (c.antlers)
    for (const [colour, width] of [
      [c.antlers + '2e', 8],
      [c.antlers, 2],
    ]) {
      line(colour, width, [hx - 3, hy - 6], [hx - 1, hy - 22], [hx - 8, hy - 32]);
      line(colour, width, [hx - 1, hy - 18], [hx + 10, hy - 28]);
      line(colour, width, [hx - 3, hy - 14], [hx - 13, hy - 20]);
    }
  if (c.armour) {
    shape(c.armour, [hx - 4, hy - 7], [hx + 8, hy - 6], [hx + 13, hy + 1], [hx + 9, hy + 3], [hx + 6, hy - 3], [hx - 1, hy - 4]);
    shape(c.tack, [hx + 1, hy - 6], [hx + 5, hy - 17], [hx + 6, hy - 4]);
    line('#fff2b5', 1, [hx + 4, hy - 11], [hx + 4, hy - 5], [hx + 8, hy - 5], [hx + 12, hy + 1]);
    herald(ctx, 'M8 -15L17 -16L24 -10L25 0L20 6L10 5Z M-24 -8L-12 -16L-8 -14L-9 6L-21 4L-25 0Z', c.armour, ink, 1.45);
    herald(ctx, 'M10 -10L17 -12L22 -9L22 -7L10 -5Z M-23 -7L-12 -13L-14 -9L-23 -4Z', '#fff7c5bd');
    herald(ctx, 'M10 -4L23 -6L23 0L19 4L12 3Z M-24 -3L-12 -7L-11 4L-20 2Z', c.dark + '96');
    line(c.tack, 1.6, [8, -14], [10, 5], [23, 3]);
    line(c.tack, 1.6, [-10, -14], [-9, 6], [-21, 4]);
    if (c.fire)
      for (const [x, y] of [
        [16, -3],
        [-16, -4],
      ]) {
        light(ctx, x, y, 8, c.fire + '50');
        oval(x, y, 2.4, 2.4, c.fire);
      }
  }
  // Saddle and reins
  herald(ctx, 'M-13 -16L9 -16L11 1L0 8L-12 3Z', c.tack, ink, 1.5);
  line('#fedb8d', 1.5, [-11, -11], [-10, 1], [0, 6], [9, 0], [8, -12]);
  herald(ctx, 'M0 -6L4 -1L0 4L-4 -1Z', c.dark, '#ffe099', 1.25);
  shape(c.dark, [-8, -17], [6, -17], [7, -13], [-9, -13]);
  if (ride) {
    ride.bitX = hx + (heavy ? -2 : 8);
    ride.bitY = hy + (heavy ? 6 : 9);
  } else {
    const reins = [
      [hx + 9, hy + 5],
      [hx * 0.64, hy * 0.39 - 3 + Math.sin(f - 0.9) * gait * 2],
      [4, -17],
    ];
    line('#281f2b', 2.8, ...reins);
    line(c.tack, 1.3, ...reins);
  }
  line('#f5cb7d', 1.25, [-9, -6], [-9, -1], [8, -1], [8, -6]);
  if (c.halo) {
    light(ctx, hx - 4, hy - 20, 22, '#fff0a844', 0.65);
    ctx.strokeStyle = '#fff0a8';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.ellipse(hx - 4, hy - 20, 11, 4, 0, 0, 6.283);
    ctx.stroke();
  }
  return bob;
}
