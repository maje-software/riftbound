// Drawing the things one can ride: horses of flesh, fire, moonlight and bone, a bear, a cow. Used for mounts and for riders.
import { exotic } from './moonglass.js';
import { ctx } from './canvas.js';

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
export function paintHorse(kind, t, gait, hit) {
  if (['glasswing', 'boar', 'lynx'].includes(kind)) return exotic(kind, t, gait, hit);
  const c = HORSES[kind],
    coat = hit ? '#fff' : c.coat,
    heavy = c.bear || c.cow,
    f = t * (8 + gait * 5),
    bob = Math.abs(Math.sin(f * 0.5)) * 2.5 * gait;
  if (c.fire && gait > 0.1)
    for (let i = 0; i < 7; i++) {
      const q = (t * 2.2 + i / 7) % 1;
      ctx.globalAlpha = (1 - q) * 0.6 * gait;
      oval(-16 - q * 34, 17 - q * 12 + Math.sin(i * 4) * 4, 6 * (1 - q) + 1, 5 * (1 - q) + 1, c.fire);
    }
  ctx.globalAlpha = 1;
  ctx.translate(0, -bob);
  for (const [i, [x, p]] of [
    [-15, 0],
    [-10, 2.4],
    [12, 3.6],
    [17, 1],
  ].entries()) {
    const s = Math.sin(f + p) * 9 * gait,
      foot = 19 + bob - Math.max(0, Math.cos(f + p)) * 5 * gait;
    line(i % 2 ? c.dark : coat, c.bone ? 3 : heavy ? 6.5 : 4.4, [x, 0], [x + s * 0.5, 9], [x + s, foot]);
    if (c.fire) glowing(c.fire, 10, () => oval(x + s, foot, 4, 2.6, c.fire));
    else oval(x + s + 1, foot, 3.4, 2, c.dark);
  }
  for (let i = 0; i < 5; i++)
    oval(
      -24 - i * 3.4,
      -5 + i * 3 + Math.sin(t * 5 - i * 0.7) * (2 + gait * 2) - gait * i * 2,
      4,
      3.4,
      i % 2 ? c.mane : c.mane + 'bb',
    );
  oval(0, -4, 24, heavy ? 14 : 10.5, coat);
  if (c.cow) {
    oval(-8, -6, 8, 7, c.dark);
    oval(9, -1, 6, 5, c.dark);
  }
  if (c.bone) {
    for (let i = -3; i < 4; i++) line(c.dark, 2.2, [i * 5.4, -13], [i * 5.4 + 2, 5]);
    line(c.dark, 2, [-22, -9], [20, -11]);
  } else oval(-2, 2, 18, 4, c.dark + '77');
  // Neck, mane, head
  const hx = c.bear ? 28 : c.cow ? 27 : 30,
    hy = (heavy ? -14 : -27) + Math.sin(f) * 2 * gait;
  shape(coat, [12, -12], [hx - 8, hy - 5], [hx + 2, hy + 3], [24, 2]);
  if (c.bone) line(c.dark, 2, [16, -8], [hx - 4, hy + 1]);
  if (!heavy)
    glowing(c.fire || '#0000', c.fire ? 10 : 0, () => {
      for (let i = 0; i < 7; i++) {
        const q = i / 6,
          y = -14 + (hy + 9) * q - 5 + Math.sin(t * 6 + i) * 1.5;
        oval(11 + (hx - 16) * q - 3 - gait * 4, y, 5.4, 4, i % 2 ? c.mane : c.mane + 'cc', -0.6);
      }
    });
  oval(hx, hy, 8, 6.5, coat);
  shape(coat, [hx, hy - 5], [hx + 15, hy + 3], [hx + 14, hy + 8], [hx - 1, hy + 6]);
  if (c.bone) {
    shape(c.dark, [hx + 4, hy + 4], [hx + 14, hy + 6], [hx + 5, hy + 8]);
    oval(hx + 2, hy - 1, 3, 3, '#101818');
  }
  shape(c.bear ? c.dark : coat, [hx - 6, hy - 4], [hx - 5, hy - 14], [hx - 1, hy - 5]);
  glowing(c.fire || '#0000', c.fire ? 8 : 0, () => oval(hx + 2.4, hy - 1, 1.7, 1.7, c.eye));
  if (c.cow) line('#e8dcc0', 2.6, [hx - 2, hy - 6], [hx + 4, hy - 14]);
  if (c.antlers)
    glowing(c.antlers, 9, () => {
      line(c.antlers, 2, [hx - 3, hy - 6], [hx - 1, hy - 22], [hx - 8, hy - 32]);
      line(c.antlers, 2, [hx - 1, hy - 18], [hx + 10, hy - 28]);
      line(c.antlers, 2, [hx - 3, hy - 14], [hx - 13, hy - 20]);
    });
  if (c.armour) {
    shape(c.armour, [hx - 3, hy - 7], [hx + 13, hy + 1], [hx + 8, hy + 4], [hx - 3, hy - 1]);
    shape(c.tack, [hx + 1, hy - 6], [hx + 5, hy - 17], [hx + 6, hy - 3]);
    shape(c.armour, [8, -14], [22, -10], [23, 3], [10, 5]);
    shape(c.armour, [-24, -8], [-10, -14], [-9, 6], [-21, 4]);
    line(c.tack, 1.6, [8, -14], [10, 5], [23, 3]);
    line(c.tack, 1.6, [-10, -14], [-9, 6], [-21, 4]);
    if (c.fire) glowing(c.fire, 10, () => [oval(16, -3, 2.4, 2.4, c.fire), oval(-16, -4, 2.4, 2.4, c.fire)]);
  }
  // Saddle and reins
  shape(c.tack, [-9, -14], [7, -14], [9, 0], [-10, 0]);
  shape(c.dark, [-8, -17], [6, -17], [7, -13], [-9, -13]);
  line(c.tack, 1.3, [hx + 9, hy + 5], [4, -17]);
  if (c.halo)
    glowing('#fff0a8', 16, () => {
      ctx.strokeStyle = '#fff0a8';
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.ellipse(hx - 4, hy - 20, 11, 4, 0, 0, 6.283);
      ctx.stroke();
    });
}
