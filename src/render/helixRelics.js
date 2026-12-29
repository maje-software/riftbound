// ORISON's split iris on the class weapons, the Heart and their two impact signatures.
import { disk, ink, ivory, path, star, white } from './enamel.js';
import { linear } from './gradients.js';

const ice = '#52fcff',
  red = '#ff3059',
  gilt = () => linear(-3, -9, 6, 11, ivory, '#e49742', '#83423a', '#ffc849', ivory),
  steel = () => linear(-2, -12, 2, 10, '#c4ebfa', '#4987a4', '#312742', '#10132c', '#4385ac', '#c4effb');

function iris(g, x, y, scale, t, gem) {
  g.save();
  g.translate(x, y);
  g.scale(scale, scale);
  disk(g, 0, 0, 9.3, ink);
  disk(g, 0, 0, 8.4, gilt());
  disk(g, 0, 0, 7.2, '#1e1834');
  g.rotate(t * 1.4);
  for (let i = 0; i < 3; i++) {
    path(g, 'M-2 -6L3 -6L6 -2L2 -4Z', ice);
    g.rotate((Math.PI * 2) / 3);
  }
  disk(g, 0, 0, 4.9 + Math.sin(t * 6), '#ff275344');
  disk(g, 0, 0, 3.8, gem || red);
  star(g, 0, 0, 4.2, white);
  g.restore();
}

// Shared by the belt charm and the inventory tile.
export function machineHeart(g, t) {
  g.save();
  g.rotate(-0.16);
  const metal = steel();
  for (let i = 0; i < 3; i++) {
    path(g, 'M-13 -8L-8 -17L-7 -12L0 -21L8 -11L9 -17L13 -7L6 1H-7Z', metal, 2.2);
    path(g, 'M-8 -10L0 -20L6 -12L0 -14ZM8 -11L11 -8L7 -5Z', gilt());
    path(g, 'M-6 -10L0 -14L6 -10L0 -11Z', ice);
    disk(g, 0, -15, 1.3, white);
    g.rotate((Math.PI * 2) / 3);
  }
  iris(g, 0, 0, 1.28, t);
  g.restore();
}

export function pinions(g, t, gem) {
  g.save();
  g.rotate(0.04 * Math.sin(4 * t));
  path(g, 'M-6 4L-4 -6L7 -9L13 -7L19 -14L15 -4L20 -7L17 0L11 2L13 5L4 11Z', steel(), 2.4);
  path(g, 'M-4 3L1 -4L13 -7L16 -10L10 -3L18 -5L12 0L7 1L9 4L4 8Z', gilt(), 1.1);
  path(g, 'M4 2L10 -3L16 -4L10 -1ZM-3 4L6 5L4 7Z', ice);
  iris(g, 2, -1, 0.65, t, gem);
  g.restore();
}

export function janusSeal(g, t = 0) {
  for (const sign of [-1, 1]) {
    g.save();
    g.scale(1, sign);
    path(g, 'M-9 -8H9L7 -6H5L2 0H-2L-5 -6H-7Z', gilt(), 2);
    path(g, 'M-4 -6H4L0 1Z', ink);
    path(g, 'M-3 -5H3L0 0Z', sign < 0 ? ice : '#ff7593');
    g.restore();
  }
  star(g, 0, 0, 2.8 + Math.sin(t * 4), white);
}

// The God Machine occupies the normal palm at (15,0). The off-hand dagger starts in its own palm.
export function machineBlade(g, t, knife, socket) {
  g.save();
  g.rotate(knife ? -0.35 : -0.31);
  if (knife) g.scale(0.83, 0.77);
  path(g, 'M-16 0L-10 -4L-7 -2H10V2H-7L-10 4Z', steel(), 2.6);
  path(g, 'M-15 0L-10 -2V2Z', red);
  for (const side of [-1, 1]) {
    g.save();
    g.scale(1, side);
    path(g, 'M5 0L14 -6L30 -5L29 -7L45 0H33L23 -2L16 0Z', steel(), 2.2);
    path(g, 'M12 -4L28 -4L40 -1L26 -2L21 -1Z', ice);
    path(g, 'M16 -6L25 -8L19 -5L11 -3Z', white);
    path(g, 'M7 -1L2 -12L6 -10L7 -15L12 -8L20 -10L15 -3Z', gilt(), 2);
    path(g, 'M7 -5L6 -10L10 -6L15 -7L11 -3Z', '#202344');
    path(g, 'M7 -12L8 -8L12 -5Z', white);
    g.restore();
  }
  if (knife) {
    path(g, 'M12 1L26 0L35 -3L45 -10L39 -1L23 9L24 5L17 7Z', steel(), 2.4);
    path(g, 'M17 4L29 2L45 -10L38 0L24 8L26 5Z', ice);
    path(g, 'M14 0L32 0L23 3Z', red);
  } else path(g, 'M12 0L20 -1L32 0L20 1Z', red);
  iris(g, 10, 0, 0.64, t, socket);
  g.restore();
}

export function machineFocus(g, v, skull, socket) {
  path(g, 'M-16 10L-13 5L31 -9L33 -5L-9 11Z', steel(), 2.5);
  path(g, 'M-13 7L31 -8L29 -6L-10 8Z', ice);
  path(g, 'M-16 10L-12 4L-8 10L-11 13ZM21 -7L26 -9L29 -3L24 -1Z', gilt(), 1.5);
  g.translate(39, -8);
  g.rotate(1.29);
  if (!skull) {
    g.scale(0.83, 0.83);
    machineHeart(g, v.t);
  } else {
    path(g, 'M-15 -17L-6 -11L0 -15L6 -11L15 -17L13 3L8 8L6 13H-6L-8 8L-13 3Z', steel(), 2.7);
    path(g, 'M-10 -6L0 -11L10 -6L11 4L6 6L4 12L2 6V12H-2V6L-4 12L-6 6L-11 4Z', ivory, 1.4);
    for (const side of [-1, 1]) {
      g.save();
      g.scale(side, 1);
      path(g, 'M1 1L10 -3L8 3L2 4Z', ink);
      path(g, 'M2 1L9 -2L6 2L3 3Z', red);
      path(g, 'M7 -10L14 -16L11 -5L15 3L9 -3Z', gilt(), 1.2);
      g.restore();
    }
    path(g, 'M0 3L2 7H-2Z', ink);
  }
  iris(g, 0, skull ? -8 : 0, skull ? 0.59 : 0.83, v.t, socket);
}

// Keep the string and trigger motion of the crossbow under its moving rail.
export function railScope(g, v, socket) {
  g.save();
  g.translate(30, -4);
  for (const side of [-1, 1]) {
    g.save();
    g.scale(1, side);
    g.translate(-2 * (v.bow?.kick || 0), -Math.sin(v.t * 5));
    path(g, 'M-6 -2L-13 -13L0 -9L9 -10L19 -4H4Z', steel(), 2);
    path(g, 'M-10 -11L0 -7L9 -9L15 -5H-2Z', ice);
    path(g, 'M-4 -8L-12 -11L-6 -5Z', gilt());
    g.restore();
  }
  iris(g, 0, 0, 0.82, v.t, socket);
  g.restore();
}

// Inside the chalice's tilting local frame.
export function machineCup(g, t, socket) {
  path(g, 'M-13 -18L-9 -9L-1 -4L9 -9L13 -18L0 -12Z', steel(), 1.8);
  path(g, 'M-11 -15L-2 -11L11 -15L0 -7Z', ice);
  iris(g, 0, -13, 0.68, t, socket);
}

export function machineImpact(g, k, trinity) {
  g.translate(0, -18);
  const phase = Math.sin(k * Math.PI);
  if (!trinity) {
    g.rotate(-0.63);
    g.scale(0.24 + phase, 0.7 + k);
    for (const s of [-1, 1]) {
      g.save();
      g.scale(s, 1);
      path(g, 'M4 -65H6L7 -20L14 -8L7 0L5 46L3 0L8 -8L4 -19Z', ice, 1.5);
      path(g, 'M11 -48L15 -35L12 -36L15 -20L10 -30Z', ivory);
      g.restore();
    }
    path(g, 'M0 -93L3 -7L19 0L3 5L0 53L-3 5L-18 0L-3 -8Z', red);
    star(g, 0, 0, 23, white);
    return;
  }
  g.rotate(2.6 * k);
  const r = 14 + 28 * phase;
  for (const color of [ice, '#ffc653', '#ff4773']) {
    g.beginPath();
    g.arc(0, 0, r, 0.16, 1.89);
    g.strokeStyle = color;
    g.lineWidth = 1 + 2 * phase;
    g.stroke();
    g.save();
    g.translate(r, 0);
    g.rotate(k * 3);
    path(g, 'M-12 0L-4 -4L0 -16L4 -4L12 0L4 4L0 16L-4 4Z', color, 1.8);
    star(g, 0, 0, 9, white);
    g.restore();
    g.rotate((Math.PI * 2) / 3);
  }
  iris(g, 0, 0, 1 + 0.75 * phase, -5 * k);
}
