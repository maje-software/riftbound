// Kestrel Bell weapons in the hand rig’s local coordinates. Cache the metalwork, then animate the moving parts.
import { disk, gold, ink, ivory, path, star, white } from './enamel.js';
import { linear } from './gradients.js';

const mint = '#78ffdc',
  night = '#143440';
const brass = () => linear(0, -13, 6, 10, '#902d2c', '#fca44f', '#fff5a8', '#de6c36', '#81322a', '#ffcd69');
const enamel = () => linear(0, -12, 3, 10, '#66ddc8', '#0f8590', night, '#117077', mint);
function seal(g, x, y, r) {
  disk(g, x, y, r + 1, ink);
  disk(g, x, y, r, gold);
  disk(g, x, y, r * 0.75, night);
  star(g, x, y, r * 0.86, mint);
}
// A tapered brass vane with three hand-filed cuts.
function feather(g) {
  path(g, 'M0 0Q0 -5 8 -6L19 -11L14 -4L10 -3L13 -3L8 0L5 0L7 1L2 2Z', brass(), 2.2);
  path(g, 'M0 0L7 -5L16 -9L12 -5L8 -4L9 -3L4 -2L5 -1Z', '#128486');
  path(g, 'M1 0L15 -8L9 -4L7 -3Z', mint);
}
function haft(g) {
  path(g, 'M-13 0L-8 -5H-4L-1 -3L32 -4V3H0L-5 5H-8Z', enamel(), 2.7);
  path(g, 'M-11 -1L-7 -4L-5 -1L-8 2ZM-2 -3L26 -4L26 -2Z', ivory);
  for (let x = -3; x < 28; x += 5) {
    g.save();
    g.translate(x, 0);
    path(g, 'M-1 -3L1 -3L4 3L2 3Z', brass(), 1);
    g.restore();
  }
}
function maul(g) {
  haft(g);
  disk(g, 37, 16, 5, ink);
  disk(g, 37, 16, 3.6, '#f2913a');
  disk(g, 36, 18, 1.45, ivory);
  path(g, 'M33 -11V-17L37 -21L41 -17V-11Z', brass(), 2);
  path(g, 'M19 14Q26 5 26 -4Q26 -14 37 -14Q48 -14 48 -4Q48 5 55 14L37 12Z', brass(), 3.4);
  path(g, 'M25 9L29 -1L29 -7L37 -11L45 -7L45 -1L49 9L37 7Z', enamel(), 1.8);
  path(g, 'M28 -6Q37 -17 46 -6L39 -10L36 -9L33 -10ZM22 13L28 6L29 8Z', ivory);
  for (const side of [-1, 1]) {
    g.save();
    g.translate(37, 0);
    g.scale(side * 0.8, 0.8);
    feather(g);
    g.restore();
  }
  path(g, 'M20 11L37 8L54 11L56 15L55 17L37 14L19 17L18 15Z', brass(), 2.5);
  path(g, 'M20 13L37 9L55 13L36 11Z', ivory);
  for (const x of [23, 30, 37, 44, 51]) disk(g, x, 14.4 - Math.min(x - 23, 51 - x) * 0.18, 1, '#5d302d');
  path(g, 'M31 -9L37 -13L43 -9L38 -10L37 -8L36 -10Z', ivory);
  seal(g, 37, 0, 5.8);
}
function dagger(g) {
  path(g, 'M-13 0L-9 -4L8 -3L9 3L-9 4Z', enamel(), 2.6);
  path(g, 'M-9 -4L-6 -3L-4 3H-7ZM-2 -3H0L2 3H0Z', brass(), 1);
  path(
    g,
    'M5 -6Q19 -13 36 -18Q31 -6 26 -4L21 -4L24 -3L17 2L13 2L14 3L8 6Z',
    linear(17, -12, 23, 1, white, '#69d9cd', '#1c657b', ivory),
    3,
  );
  path(g, 'M9 -4Q16 -10 34 -16L22 -9L23 -7L19 -7L20 -5L15 -4L15 -2L10 2Z', night);
  path(g, 'M8 1L31 -14L14 -1Z', mint);
  path(g, 'M7 -2L22 -9L17 -8L27 -13L12 -9L14 -8L8 -6Z', gold);
  path(g, 'M3 -3L1 -9L9 -8L12 -4L8 0L15 5L14 9L7 7L3 2Z', brass(), 2.1);
  path(g, 'M2 -8L8 -7L10 -4ZM5 3L13 7L8 6Z', ivory);
  path(g, 'M10 3L32 -14L25 -6L21 -6L21 -5ZM13 -7L18 -8L25 -12L16 -9Z', white);
  seal(g, 7, -1, 3.5);
}
function rod(g) {
  g.save();
  g.translate(15, 0);
  g.rotate(-0.31);
  g.translate(-15, 0);
  haft(g);
  path(g, 'M20 -5L31 -7L28 0L31 7L20 5Z', brass(), 2);
  seal(g, 24, 0, 3);
  g.restore();
  g.translate(39, -8);
}
function vane(g) {
  g.save();
  rod(g);
  disk(g, 0, 0, 13.6, ink);
  disk(g, 0, 0, 12, brass());
  disk(g, 0, 0, 10.5, night);
  for (let i = 0; i < 4; i++) {
    g.rotate(Math.PI / 2);
    path(g, 'M-5 -10L0 -18L5 -10L0 -7Z', brass(), 2);
    path(g, 'M-3 -10L0 -16L0 -8Z', ivory);
    path(g, 'M-2 -11L0 -14L2 -11L0 -10Z', night);
    disk(g, 7, 7, 1.2, mint);
  }
  g.restore();
}
function compass(g, t, flash) {
  g.save();
  g.translate(39, -8);
  g.rotate(-0.48 + Math.sin(t * 2) * 0.36 + flash * 1.2);
  path(g, 'M-5 0L0 -10L5 0L0 10Z', '#29eecd', 2);
  path(g, 'M0 -9L0 6L-4 0Z', white);
  path(g, 'M1 8L0 -3L4 0Z', '#1e78b4');
  g.restore();
}
function rook(g) {
  g.save();
  rod(g);
  path(g, 'M-14 12L-16 4L-11 5L-18 -6L-9 -5L-14 -16L-4 -12L-2 -19L6 -10L7 3Z', enamel(), 2.8);
  path(g, 'M-9 7L-14 5L-9 9ZM-13 -14L-8 -8L-4 -9L-6 -11Z', mint);
  path(
    g,
    'M-10 1Q-12 -10 -3 -12Q6 -14 9 -5Q17 -1 15 10Q11 4 6 5L4 10L0 7L-3 9L-3 4Z',
    linear(-8, -12, 4, 7, ivory, '#ecdbac', '#a1724b', '#65404f'),
    2.5,
  );
  path(g, 'M7 -5L4 2L12 3L15 9L14 0Z', brass(), 1.5);
  path(g, 'M-9 -5Q-3 -16 7 -7L0 -10L-1 -6Z', white);
  path(g, 'M-6 -5L5 -6L2 0L-2 2L-6 0Z', ink);
  path(g, 'M7 -4L14 0L11 0L9 -2ZM-8 -5L-6 -6L-6 -2Z', ivory);
  path(g, 'M6 -4L5 -1L7 0L6 3L8 4L5 4L6 2L4 2L5 -2Z', night);
  disk(g, 8.8, -1.3, 1, '#502d2b');
  disk(g, -1, -2, 2.5, '#4affbb');
  disk(g, -1, -2, 0.9, white);
  path(g, 'M-10 -2L-13 -7L-7 -8L-2 -14L4 -11L-3 -8Z', brass(), 1.4);
  g.restore();
}
function vigil(g, t, flash) {
  const flare = Math.sin(t * 3) * 0.7;
  star(g, 38, -10, 3.2 + flare + flash * 3, mint, t);
  for (let i = 0; i < 3; i++) {
    const phase = (t * 0.8 + i / 3) % 1;
    disk(g, 31 + Math.sin(phase * 7 + i) * 5, -17 - phase * 10, 1.3 * Math.sin(phase * Math.PI), mint);
  }
}
function grail(g) {
  path(g, 'M-9 6L-2 1V-5L-9 -11L-11 -18H11L9 -11L2 -5V1L9 6L0 8Z', brass(), 2.5);
  for (const side of [-1, 1]) {
    g.save();
    g.scale(side, 1);
    g.translate(6, -8);
    g.rotate(-0.18);
    g.scale(0.8, 0.92);
    feather(g);
    g.restore();
  }
  path(g, 'M-10 -17L-7 -11L0 -7L7 -11L10 -17L0 -15Z', enamel(), 1.7);
  path(g, 'M-12 -17Q0 -23 12 -17Q3 -11 -12 -17Z', ivory, 2);
  path(g, 'M-9 -17Q0 -20 9 -17Q0 -13 -9 -17Z', '#be1e3e');
  seal(g, 0, -10, 3.7);
  path(g, 'M-6 5L0 2L6 5ZM-5 -16Q-2 -17 2 -16L-1 -15Z', ivory);
  disk(g, 0, 4, 1.2, night);
}
function dew(g, t, flash) {
  g.save();
  g.translate(0, -25 + Math.sin(t * 3) * 2 - flash);
  path(g, 'M0 -9C1 -5 6 -2 5 2C4 8 -4 8 -5 2C-6 -2 -1 -5 0 -9Z', linear(-5, -3, 6, 1, '#ffb872', '#ff334b', '#7d0232'), 1.8);
  disk(g, -1.4, -1, 1.4, ivory);
  g.restore();
}
// Icons use the same cached paths and fitting as the world pickup. The bow instead needs two live, bending limbs.
export const kestrelArms = {
  hammer: { paint: maul, x: 25, y: 0, angle: -0.82, scale: 0.89, light: '#e67737', socket: [37, 0] },
  knives: { paint: dagger, x: 11, y: -6, angle: -0.49, scale: 1.17, light: '#28b3b8', socket: [7, -1] },
  staff: { paint: vane, motion: compass, x: 23, y: -4, angle: -0.47, scale: 0.94, light: '#3464c0', socket: [39, -8] },
  skull: { paint: rook, motion: vigil, x: 23, y: -4, angle: -0.54, scale: 0.91, light: '#30876e', socket: [38, -10] },
  chalice: { paint: grail, motion: dew, x: 0, y: -12, angle: 0.14, scale: 1.32, light: '#cb3354', socket: [0, -10] },
};
export function kestrelWing(g, pull) {
  g.save();
  g.translate(2, 9);
  g.rotate(1.12 + 0.16 * pull);
  feather(g);
  seal(g, 0, 0, 3.3);
  g.restore();
}
// A tiny swinging bell casts two ripples clear of the contact point.
export function chimeImpact(g, k) {
  g.translate(0, -21 - 19 * k);
  g.globalAlpha *= 1 - k * k;
  for (const side of [-1, 1]) {
    g.beginPath();
    g.arc(0, 0, 12 + 21 * k, (side > 0 ? 0 : Math.PI) - 0.56, (side > 0 ? 0 : Math.PI) + 0.56);
    g.strokeStyle = mint;
    g.lineWidth = 2.5 * (1 - k) + 0.4;
    g.stroke();
  }
  g.rotate(Math.sin(k * 13) * 0.48);
  disk(g, 0, 6, 3, white);
  path(g, 'M-10 5L-6 0Q-6 -8 0 -8Q6 -8 6 0L10 5Z', brass(), 2);
  star(g, 0, -1, 5, white);
}
