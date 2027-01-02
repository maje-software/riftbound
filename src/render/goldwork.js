// Joint-local metalwork, pendants, matched rings and belt relics, shared with the inventory studies.
import { sealJewel } from './sealJewels.js';
import { sealLabels } from '../items/sealPlans.js';
import { inlay } from './treasureDyes.js';
import { path, disk, star, ivory, ink, white } from './enamel.js';
import { linear } from './gradients.js';
import { janusSeal, machineHeart } from './helixRelics.js';

const metal = (a) => linear(-8, -12, 6, 10, '#895030', ivory, a.rim, '#9b4e2d', a.rim, ivory);
const enamel = (a) => linear(-9, -7, 6, 11, a.light, a.base, a.shade, a.base);
const sides = [-1, 1];
function mirror(g, side, x, y) {
  g.save();
  g.translate(x, y);
  g.scale(side, 1);
}
// Four different settings. Each stone has a crown, table and dark pavilion.
function stone(g, a, cut) {
  const d = [
    'M-8 -3L-4 -8H4L8 -3L6 5L0 9L-6 5Z',
    'M0 -10Q7 -4 7 1Q7 7 0 9Q-7 7 -7 1Q-7 -4 0 -10Z',
    'M0 -10L8 0L0 10L-8 0Z',
    'M-7 -7H7L8 3L5 7H-5L-8 3Z',
  ][cut];
  path(g, d, metal(a), 3.6);
  g.save();
  g.scale(0.78, 0.78);
  path(g, d, linear(-2, -8, 4, 7, ivory, a.gem, a.base, a.shade), 1.9);
  path(g, 'M-4 1L0 -6L4 0L0 6Z', a.gem);
  path(g, 'M-4 1L0 -6L0 0Z', white);
  path(g, 'M-4 1L0 0L5 -1L0 6Z', '#27133d66');
  g.restore();
  if (a.emblem && !a.socket && a.label && a.rank >= 3) inlay(g, a.emblem, ivory, 0.37);
  star(g, -2.7, -3.7, 2.5, white);
}
const shoulders = ['M3 -2L15 -1L18 10L10 7Z', 'M2 3L17 -6L14 4L19 2L16 14L9 8Z', 'M3 -3L11 -6L10 -2L17 -3L19 5L16 11L10 8Z'];
export function ring(g, a) {
  const trim = metal(a);
  g.save();
  g.rotate(0.42);
  path(g, 'M-17 3A17 18 0 1 0 17 3A17 18 0 1 0 -17 3M-11 4A11 13 0 1 1 11 4A11 13 0 1 1 -11 4', trim, 3.5);
  path(g, 'M-16 3Q-14 21 5 19Q-15 25 -16 3Z', ivory);
  path(g, 'M-10 0Q-3 -13 10 0Q9 -11 0 -11Q-9 -10 -10 0Z', a.shade);
  for (const side of sides) {
    mirror(g, side, 0, -11);
    path(g, shoulders[a.variant], trim, 2);
    path(g, 'M6 1L14 1L16 7L10 5Z', enamel(a));
    disk(g, 12, 3, 1.6, a.gem);
    if (a.label.endsWith('Signet')) {
      for (let i = 0; i <= a.stamp; i++) disk(g, 14.5 - 1.7 * i, 6.8 - 0.55 * i, 0.73, ivory);
    }
    g.restore();
  }
  g.translate(0, -12);
  if (a.label === 'Prism of the Twins') {
    for (const side of sides) {
      mirror(g, side, 6 * side, 0);
      g.scale(0.82, 0.91);
      stone(g, side === 1 ? a : { ...a, gem: '#5deff9' }, 2);
      g.restore();
    }
  } else stone(g, a, a.cut);
  g.restore();
}
export function pendant(g, a, t) {
  const trim = metal(a);
  path(g, 'M0 -15L4 -9L10 -6L8 5L0 15L-8 5L-10 -6L-4 -9Z', enamel(a), 3);
  for (const side of sides) {
    mirror(g, side, 0, 0);
    path(
      g,
      a.variant === 0
        ? 'M3 -7L15 -12L10 -3L14 -4L7 6L0 14L4 3Z'
        : a.variant === 1
          ? 'M1 -7Q16 -13 12 1L8 6L9 0L4 -3L2 7Z'
          : 'M6 -7L13 -4L12 5L7 2L11 9L2 6Z',
      trim,
      2,
    );
    path(g, 'M6 -6L11 -6L8 -3Z', ivory);
    g.restore();
  }
  stone(g, a, a.cut);
  if (a.rank >= 4) star(g, 0, 11, 2.7 + Math.sin(t * 4), a.gem);
}
export function locket(g, a, t) {
  for (const side of sides) {
    mirror(g, side, 0, -4);
    for (let j = 0; j < 9; j++) {
      const x = 18 * Math.sin(j * 0.19),
        y = -18 + 22 * Math.cos(j * 0.19);
      disk(g, x, y, 3, ink);
      disk(g, x, y, 2.1, j % 2 ? a.rim : a.light);
      disk(g, x - 0.6, y - 0.6, 0.84, ivory);
    }
    g.restore();
  }
  g.save();
  g.translate(0, 6);
  if (a.label === 'Cantor’s Voice Coil') {
    for (let i = -2; i <= 2; i++) {
      g.save();
      g.translate(i * 6, -Math.abs(i) * 1.5);
      g.scale(1, 1 - 0.16 * Math.abs(i));
      path(g, 'M-3 -9V7L0 13L3 7V-9Z', metal(a), 2.3);
      path(g, 'M-1 -5H1V7H-1Z', a.shade);
      disk(g, 0, 5 + 2 * Math.sin(t * 3 + i), 1.2, a.gem);
      g.restore();
    }
  } else pendant(g, a, t);
  g.restore();
}
export function charm(g, a, t) {
  const seal = sealLabels.get(a.label);
  if (seal) return sealJewel(g, seal, t);
  if (a.label === 'ORISON’s Heart') return machineHeart(g, t);
  const trim = metal(a);
  if (a.label === 'Cinderscale Reliquary') {
    // Black glass between three bands of beaten copper. The lowest scale encloses a hot coal.
    disk(g, 0, -14, 6, ink);
    disk(g, 0, -14, 4.7, trim);
    disk(g, 0, -14, 2.7, ink);
    path(g, 'M-12 -10L0 -14L12 -10L11 6L0 19L-11 6Z', linear(0, -11, 0, 17, '#8d3832', '#1b142b', '#c4441e'), 3);
    for (const side of sides) {
      mirror(g, side, 0, 0);
      path(g, 'M4 -7L18 -15L15 -3L10 3L17 0L13 8L4 13L2 7Z', trim, 2.4);
      path(g, 'M6 -5L16 -12L12 -4L8 -1Z', '#bb4221');
      path(g, 'M7 -5L15 -11L9 -4ZM8 7L14 3L11 7Z', ivory);
      g.restore();
    }
    for (let y = -10; y <= 2; y += 6) {
      g.save();
      g.translate(0, y);
      path(g, 'M-9 0L0 -4L9 0L6 7L0 12L-6 7Z', trim, 1.8);
      path(g, 'M-7 1L0 -2L7 1L4 6L0 10L-4 6Z', linear(0, 0, 0, 10, '#36152b', '#e94816', '#ffbc39'), 1.3);
      g.restore();
    }
    path(g, 'M-2 6L0 2L3 7L0 11Z', '#fffea9');
    star(g, 0, 7, 3 + 0.7 * Math.sin(t * 4), white);
  } else if (a.label === 'The Hollow Pearl') {
    path(g, 'M0 17Q-23 4 -16 -12L-8 -10Q0 -24 8 -10L16 -12Q23 4 0 17Z', enamel(a), 3);
    disk(g, 0, -2, 11, ink);
    disk(g, 0, -2, 9.5, linear(-4, -11, 4, 8, white, '#9dfae5', '#805ea8', '#ffc4fa'));
    path(g, 'M-17 -1L-6 8L0 5L6 8L17 -1L10 13L0 18L-10 13Z', trim, 2);
    star(g, -4, -7, 4, white);
  } else if (a.label === 'Eye of the Hollow') {
    path(g, 'M-19 -12L-10 -8L0 -19L10 -8L19 -12L15 2L9 8L0 20L-9 8L-15 2Z', enamel(a), 3);
    path(g, 'M-14 -9L0 10L14 -9L8 6L0 16L-8 6Z', a.rim);
    g.save();
    g.scale(1.8, 1.8);
    hollowEye(g, a);
    g.restore();
  } else if (a.label.includes('Lantern') || a.label.startsWith('Censer')) {
    disk(g, 0, -13, 7, ink);
    disk(g, 0, -13, 5.7, trim);
    disk(g, 0, -13, 3.8, ink);
    path(g, 'M-11 -5L0 -14L11 -5L13 5L6 14L0 19L-6 14L-13 5Z', trim, 2.7);
    path(g, 'M-9 -3L0 -7L9 -3L7 7L0 11L-7 7Z', enamel(a), 1.9);
    path(g, 'M0 9L-6 3L-3 -4L-2 1L2 -6L5 4Z', a.gem);
    path(g, 'M0 8L-3 3L1 -2L2 5Z', ivory);
    path(g, 'M-12 -3L0 -8L12 -3L10 -7L0 -12L-10 -7Z M-11 6L0 11L11 6L8 11L0 15L-8 11Z', trim, 1.8);
    if (a.cut === 3) path(g, 'M-12 -4L-17 -11L-12 6L-7 10L-11 1Z M12 -4L17 -11L12 6L7 10L11 1Z', trim, 1.4);
    star(g, -5, -10, 2.4, white);
  } else if (a.cut === 2 || a.cut === 3) {
    path(g, 'M-5 -11H5L4 -6Q17 0 10 11Q0 20 -10 11Q-17 0 -4 -6Z', enamel(a), 3.5);
    path(g, 'M-10 1Q-6 4 0 1T10 0Q14 12 0 14Q-13 12 -10 1Z', linear(0, 1, 0, 14, white, a.gem, a.base));
    path(g, 'M-3 -18H3V-13H-3Z M-6 -14H6V-9H-6Z', trim, 2);
    if (a.cut === 3) path(g, 'M-14 -3L0 5L14 -3L10 5L0 10L-10 5Z M-10 10L0 14L10 10L6 16L0 19L-6 16Z', trim, 2);
    path(g, 'M-8 1Q-8 -4 -3 -3L-6 1L-7 5Z', white);
    star(g, 4, 4, 3, white);
  } else {
    disk(g, 0, 0, 16, ink);
    disk(g, 0, 0, 14.4, trim);
    disk(g, 0, 0, 12, enamel(a));
    for (let j = 0; j < 8; j++) {
      g.rotate(Math.PI / 4);
      path(g, j % 2 ? 'M-2 -11L0 -16L2 -11Z' : 'M-3 -11L0 -20L3 -11Z', trim, 1.3);
    }
    stone(g, a, a.cut);
    star(g, -5, -7, 3 + Math.sin(t * 5));
  }
}
// Repeating flight feathers on Seraphel's drops. A single hot edge runs through the layered vanes.
export function plume(g, a) {
  const alloy = metal(a);
  path(g, 'M-4 3L-5 -12L0 -8L3 -19L7 -10L18 -21L15 -11L21 -14L16 -4L19 -5L14 5L6 10Z', enamel(a), 2.7);
  path(g, 'M-4 -10L2 -4L3 -17L6 -6L17 -19L10 -5L19 -12L13 -2L6 4L3 1Z', alloy, 1.2);
  path(g, 'M-3 0L5 4L17 -4L13 3L6 7Z', a.rim, 1.1);
  path(g, 'M6 -5L16 -17L10 -7ZM3 -16L5 -8L3 -10Z', ivory);
  path(g, 'M0 -4L5 -9L11 -6L10 1L5 6L0 2Z', ink, 1.7);
  g.save();
  g.translate(5, -2);
  g.scale(0.63, 0.7);
  stone(g, a, 1);
  g.restore();
}
export function guardPlate(g, a) {
  const trim = metal(a);
  if (a.rank >= 4) {
    path(g, a.variant === 1 ? 'M-5 1L-7 -5L1 -3L7 -7L6 0L10 -3L6 5L0 6Z' : 'M-4 -2L4 -3L8 -8L7 -2L10 -4L8 2L4 5Z', trim, 1.5);
    path(g, 'M5 -1L7 -4L6 1L9 -2L7 2L5 3Z', a.gem);
  }
  const edge =
    a.family === 'unburnt'
      ? 'M-5 1L-6 -6L-2 -4L0 -8L3 -4L8 -8L6 -1L8 -2L5 3L0 6Z'
      : a.material === 'plate'
        ? 'M-5 2L-6 -3L-2 -5L1 -4L5 -6L6 2L0 6Z'
        : a.variant === 0
          ? 'M-5 -4L0 -1L7 -7L5 2L0 5L-5 2Z'
          : 'M-5 -4L3 -2L7 -4L5 2L0 4L-5 2Z';
  path(g, edge, enamel(a), 2);
  path(g, 'M-5 -2L0 0L5 -3L5 -1L0 3L-5 0Z', trim, 0.7);
  if (a.rank >= 3 || a.socket) {
    g.save();
    g.scale(0.28, 0.31);
    stone(g, a, a.cut);
    g.restore();
  }
}
// The Veil's split silver eye repeats on the pauldrons and cuirass.
function hollowEye(g, a) {
  path(g, 'M-9 -2L-4 -4L0 -3L4 -4L9 -2Q0 10 -9 -2Z', a.rim, 1.8);
  path(g, 'M-7 -2Q0 -5 7 -2Q0 7 -7 -2Z', a.shade);
  disk(g, 0, -0.7, 3, a.gem);
  path(g, 'M0 -3.5L1 -1L0 2L-1 -1Z', ink);
  disk(g, -1, -2, 0.8, white);
}
export function pinion(g, a) {
  path(g, 'M-6 4L-5 -10L1 -6L2 -16L7 -10L18 -19L15 -8L22 -10L16 0L19 1L10 10L3 6L0 12Z', enamel(a), 2.3);
  path(g, 'M1 -3L4 -11L6 -6L16 -16L11 -5L19 -8L11 -1L7 4L1 7Z', a.rim, 1);
  path(g, 'M5 -4L14 -12L9 -4L15 -5L7 1Z', a.base);
  path(g, 'M11 3L16 1L9 8L4 4Z', a.gem);
  g.save();
  g.translate(4, 0);
  g.rotate(-0.3);
  hollowEye(g, a);
  g.restore();
}
export function breastplate(g, a) {
  if (a.label === 'Janus’s Paradox') {
    path(g, 'M-16 -17L0 -12L16 -17L10 -8L0 -1L-10 -8Z', enamel(a), 2);
    path(g, 'M-14 -15L-3 -10L-6 -7ZM14 -15L3 -10L6 -7Z', a.light);
    g.save();
    g.translate(0, -9);
    g.scale(0.83, 0.83);
    janusSeal(g);
    g.restore();
    return;
  }
  if (a.family === 'hollow') {
    path(g, 'M-17 -18L-7 -14L0 -8L7 -14L17 -18L12 -10L16 -12L10 -5L0 0L-10 -5L-16 -12L-12 -10Z', a.rim, 1.4);
    path(g, 'M-14 -14L-4 -9L0 -6L4 -9L14 -14L8 -6L0 -2L-8 -6Z', a.shade);
    g.save();
    g.translate(0, -7);
    hollowEye(g, a);
    g.restore();
    return;
  }
  for (const side of sides) {
    mirror(g, side, 0, -6);
    if (a.rank >= 4) {
      path(g, 'M2 2L6 -9L12 -13L15 -12L10 -9L14 -9L10 -5L4 1Z', enamel(a), 1.8);
      path(g, 'M5 -4L7 -9L14 -12L9 -8Z', a.light);
    }
    const d =
      a.family === 'unburnt'
        ? 'M0 3L4 -6L14 -13L11 -6L15 -8L11 -1L6 1L8 2Z'
        : a.variant === 1
          ? 'M0 1L4 -3L6 -9L13 -11L10 -7L14 -7L9 -2L4 1Z'
          : 'M0 2L5 -5L12 -7L10 -2L6 -2L4 1Z';
    path(g, d, metal(a), 1.4);
    path(g, 'M3 0L6 -4L11 -6L7 -2Z', a.shade);
    path(g, 'M5 -1L8 -4L9 -4L6 -1Z', a.gem);
    g.restore();
  }
}
