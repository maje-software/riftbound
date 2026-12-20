// Jointed plains rabbits and earth banks. Hop height and leg extension follow the host's individual stride.
import { state } from '../core/state.js';
import { ctx as g } from './canvas.js';
import { art, at, circle, fade, line } from './battlePaint.js';

const { sin, cos } = Math;
const fur = [
  ['#e9bc86', '#b27e4e', '#674338'],
  ['#c0c6d7', '#74768b', '#453950'],
  ['#ffeecc', '#eaceb0', '#9a7562'],
  ['#c0805b', '#8e5439', '#502b36'],
  ['#ddd0b8', '#aba393', '#535162'],
];
const ink = '#302027',
  milk = '#fff1d9';

function ear(x, y, rotation, coat) {
  at(x, y, 1, rotation, () => {
    art('M-2 1 Q-7 -12 -2 -17 Q1 -20 3 -15 Q6 -8 2 1Z', coat, ink, 1.25);
    art('M-1 0 Q-4 -10 -1 -15 Q2 -16 2 -9 L1 -1Z', '#dc9281');
  });
}
export function drawRabbit(a) {
  const [light, mid, dark] = fur[a.coat],
    t = state.time + a.phase;
  const hop = a.hop || 0,
    bounce = Math.sin(6.283 * a.stride) * hop;
  const greeting = a.interactPulse > 0,
    sitting = !greeting && hop === 0 && cos(t * 2.24) > 0.5;
  const stretch = greeting ? 1 : sitting ? 0.5 : 0;
  const twitch = sin(t * 21) * Math.max(0, sin(t * 4.2));
  at(a.x, a.y, 0.96, 0, () => {
    g.lineJoin = 'round';
    g.scale(cos(a.facing) < 0 ? -1 : 1, 1);
    circle(0, 0, 14 - hop * 4, 4, '#25152868');
    at(0, -8 - hop * 9, 1, -0.17 * bounce, () => {
      // A cotton tail behind the haunch, a folded rear leg and paired front paws.
      circle(-12 - hop * 3, -1 - hop * 2 + sin(t * 6) * 0.6, 4.5, 4.2, milk, 0, ink, 1.35);
      circle(9 + hop * 3, 5 - stretch * 6, 4.6, 2.2, mid, 0.2, ink, 1);
      art('M-10 4 Q-15 -4 -8 -8 Q-2 -12 6 -7 Q12 -6 11 0 Q9 9 -6 6Z', fade(-2, -8, 1, 6, light, mid, dark), ink, 1.4);
      circle(4, 2 - stretch * 3, 6.2, 4.2, milk, -0.35);
      circle(-6, 1, 6.7, 5.8, mid, -0.2, ink, 0.88);
      circle(-6, -1, 5.1, 3, light, -0.22);
      circle(-4 - hop * 7, 6, 5 + hop * 2.5, 2.3, milk, -0.22 * hop, ink, 1.15);
      at(6, 1, 1, -0.3 - 0.9 * hop - stretch, () => {
        circle(0, 2, 2.2, 4.1, milk, 0, ink, 1);
      });
      // The nearer ear swivels independently. Idle rabbits lower their noses to forage.
      at(8, -5 - stretch * 6 + (sitting ? -1 : sin(t * 4) * 1.4) + hop, 1, -0.13 * stretch + 0.09 * twitch, () => {
        ear(2, -4, 0.13 - 0.7 * hop - 0.07 * twitch, mid);
        ear(-3, -4, -0.35 - 0.86 * hop + 0.18 * sin(t * 4.6) + 0.15 * twitch, light);
        art(
          'M-7 -1Q-7 -9 1 -8Q7 -7 7 -3L10 0Q9 6 2 6Q-8 6 -7 -1Z',
          fade(0, -7, 0, 5, a.hit ? '#ffd6b7' : light, mid, dark),
          ink,
          1.35,
        );
        art('M-1 3Q4 1 8 -1Q11 3 6 5Q2 8 -1 3Z', milk);
        const blink = cos(t * 1.83) > 0.994;
        circle(3, -2, 2, blink ? 0.38 : 2.45, '#241726');
        if (!blink) circle(3.6, -3, 0.8, 0.9, '#fff');
        circle(9, 0.4 + 0.3 * twitch, 1.45, 1, '#cc7273', 0, ink, 0.6);
        line('#ffebcca5', 0.76, 3, 1, -3, 0);
        line('#ffebcca5', 0.76, 3, 2, -3, 3);
      });
    });
    if (greeting)
      at(2, -44 - (1.2 - a.interactPulse) * 8, 0.9, 0, () => {
        art('M0 4 C-13 -4 -5 -10 0 -5 C5 -10 13 -4 0 4Z', '#fa8b7e', ink);
      });
  });
}

export function drawBank(h) {
  const t = state.time + h.seed;
  at(h.x, h.y - h.z, 1, 0, () => {
    circle(0, 2, 34, 12, '#2e271c3a');
    art(
      'M-33 2Q-20 -8 -18 -11Q0 -28 18 -13Q25 -9 33 3Q5 16 -33 2',
      fade(0, -18, 0, 8, '#b87c42', '#754329', '#cf9555'),
      '#573329',
      1.4,
    );
    art(
      'M-26 -5Q-9 -26 12 -19Q21 -19 28 -4L17 -7L18 -2L9 -8L6 -5L-7 -9L-15 -3L-14 -8Z',
      fade(0, -17, 0, -5, '#b1c552', '#517135'),
      '#384425',
    );
    circle(0, 0, 15, 8.5, '#6b3c2c', 0, '#edb771', 1.2);
    circle(0, -1, 14.4, 7.4, fade(0, -5, 0, 7, '#181722', '#3d2c29'));
    for (let j = 0; j < 16; j++) {
      const x = sin(j * 32 + h.seed) * 23,
        y = 8 + cos(2.1 * j + h.seed) * 2 + sin(j) * 3;
      circle(x, y, 1.2 + (j % 3) * 0.58, 1 + (j % 2) * 0.4, j % 3 ? '#ae7341' : '#f4c47c', 0.3);
    }
    for (const d of [-1, 1]) {
      at(24 * d, -5, 1, 0, () => {
        for (let j = -2; j <= 2; j++) {
          const sway = sin(t * 2 + j) * 0.11;
          circle(j * 1.65, -4, 1.65, 6 + cos(h.seed + j) * 2, j % 2 ? '#a5b44c' : '#7b973f', j * 0.35 + sway, '#404e26', 0.7);
        }
        circle(-1, -11, 2.3, 1.9, '#ffde82');
        circle(3, -8, 2, 1.4, '#fff2c0');
      });
    }
  });
}
