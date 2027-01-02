// Engraved class seals share their silhouettes in the bag, at the belt and above a successful signature cast.
import { disk, path, star, ink, ivory, white } from './enamel.js';
import { linear } from './gradients.js';
import { sealPlan } from '../items/sealPlans.js';

const sides = [-1, 1];
const gilt = () => linear(-9, -14, 7, 15, '#9e4c29', '#ffe199', '#fffae0', '#d98a3f', '#713424', '#ffd977');
const ice = () => linear(-14, -14, 6, 8, '#734d89', '#e8f5ff', '#a5acc7', '#6b6588', '#bcbade');
function twin(g, draw) {
  for (const x of sides) {
    g.save();
    g.scale(x, 1);
    draw();
    g.restore();
  }
}
function rivet(g, x, y, glow) {
  disk(g, x, y, 2.4, ink);
  disk(g, x, y, 1.65, glow);
  disk(g, x - 0.5, y - 0.5, 0.7, white);
}
function ram(g, t) {
  const brass = gilt();
  twin(g, () => {
    path(g, 'M3 -7Q10 -22 19 -12Q26 -2 13 9L10 5Q21 -6 11 -8L8 2Z', brass, 3);
    path(g, 'M6 -9L12 -15L18 -13L13 -13ZM20 -10L21 -6L17 -7ZM20 -4L19 -1L17 -4Z', ivory);
    path(g, 'M13 -15L11 -10L9 -10ZM17 -14L14 -9L13 -10ZM20 -10L15 -7L16 -9ZM20 -2L14 -3L16 -5Z', '#8b3a1c');
    path(g, 'M10 -2L17 -3L13 3L8 6Z', ice(), 2.4);
    path(g, 'M10 4L9 11L6 17L5 9Z', ivory, 2);
  });
  path(
    g,
    'M-12 -5L-7 -11L0 -15L7 -11L12 -5L10 6L6 8L4 16L0 19L-4 16L-6 8L-10 6Z',
    linear(-6, -11, 5, 15, '#71737f', '#22212d', '#372231'),
    3,
  );
  twin(g, () => {
    path(g, 'M0 -14L9 -10L12 -4L2 1L0 -5Z', brass, 1.4);
    path(g, 'M3 3L10 -1L8 4L5 5Z', '#ff602c');
    path(g, 'M5 3L9 0L8 3Z', ivory);
    path(g, 'M3 6L10 4L4 9L3 14L0 10Z', ice());
  });
  path(g, 'M0 -18L5 -10L0 1L-5 -10Z', ink, 1.4);
  path(g, 'M0 -15L3 -10L0 -3L-3 -10Z', '#ff7531');
  path(g, 'M-3 11L0 13L3 11L0 17Z', brass);
  star(g, 0, -10, 3 + Math.sin(t * 4), ivory);
}
function spindle(g, t) {
  const brass = gilt();
  twin(g, () => {
    g.translate(1, 1 + Math.cos(t * 3));
    path(g, 'M2 -4L10 -6L21 -17L18 -6L14 -3L18 -4L15 3L8 8L4 6Z', brass, 2.6);
    path(g, 'M4 -2L11 -4L18 -12L14 -4L8 0L14 -1L9 4L3 5Z', linear(6, 7, 16, -9, '#0d4057', '#47bc72', '#e1ff92'), 1.5);
    path(g, 'M5 -3L12 -6L17 -11L11 -4Z', white);
    path(g, 'M5 5L15 7L8 10L9 14L3 11Z', brass, 2);
  });
  path(g, 'M0 -20L5 -12L3 -7L4 11L0 20L-4 11L-3 -7L-5 -12Z', brass, 2.7);
  path(g, 'M0 -16L2 -12L0 -10L-2 -12ZM0 17L-2 10L1 12Z', '#1e6258');
  path(g, 'M0 -11L9 -4L6 6L0 11L-6 6L-9 -4Z', brass, 2.5);
  path(g, 'M0 -8L6 -3L4 5L0 8L-4 5L-6 -3Z', linear(-1, -6, 2, 6, '#fff798', '#70d668', '#145a55'), 1.9);
  path(g, 'M-6 -3L0 0L6 -3L0 8Z', '#0b726d');
  star(g, 0, -2, 4 + Math.sin(t * 4), white);
}
function minute(g, t) {
  const trim = ice();
  path(
    g,
    'M-15 -15L12 -18L17 -10L8 0L16 12L13 17L-13 17L-16 12L-8 0L-17 -10Z',
    linear(-8, -16, 3, 17, '#45307a', '#120f23', '#37255d'),
    3,
  );
  twin(g, () => {
    path(g, 'M8 -11L18 -9L21 -15L20 -3L11 0L18 3L18 11L13 9L9 2Z', trim, 2);
    path(g, 'M8 -8L11 -5L16 -6L9 -1ZM11 3L16 6L13 6Z', '#7252af');
    rivet(g, 16, -8, '#af6df9');
  });
  path(
    g,
    'M-10 -10L0 -13L10 -10Q9 -4 3 0Q11 4 10 10L0 13L-10 10Q-11 4 -3 0Q-9 -4 -10 -10Z',
    linear(0, -10, 0, 11, '#6522b7', '#16213e', '#632f99'),
    2.5,
    trim,
  );
  path(g, 'M-7 -8L7 -8L1 -1L0 4L-1 -1ZM-8 10L0 6L8 10L0 11Z', '#cd8bff');
  path(g, 'M-7 -6L-3 -4L-6 -9ZM-8 8L-5 5L-6 9ZM6 0L9 -2L8 0Z', white);
  for (const y of [-1, 2, 5]) disk(g, 0, y + 1.5 * Math.sin(t * 5), 0.85, white);
  for (const y of [-14, 14]) {
    g.save();
    g.translate(0, y);
    path(g, 'M-15 -2L0 -4L15 -2L12 2L0 3L-12 2Z', trim, 2);
    rivet(g, 0, 0, '#ffb6ff');
    g.restore();
  }
}
function glass(g, t) {
  disk(g, 0, 0, 16.5, ink);
  disk(g, 0, 0, 14.8, gilt());
  disk(g, 0, 0, 13, linear(-7, -10, 10, 8, '#d4fcff', '#0677b0', '#221254', '#8656df'));
  path(g, 'M-11 -5Q-5 -17 6 -9L-7 -3ZM5 10L11 1L10 6Z', '#c6f3ff');
  g.save();
  g.rotate(t * 0.63);
  for (let i = 0; i < 4; i++) {
    g.rotate(Math.PI / 2);
    path(g, 'M-6 -7L-10 -13L-13 -6L-13 -13L-6 -13Z', ice(), 2);
    path(g, 'M-4 -13L0 -21L4 -13L0 -11Z', gilt(), 2);
  }
  g.restore();
  g.save();
  g.rotate(-t * 0.6);
  path(g, 'M0 -14L3 -5L9 -9L5 -3L13 0L5 3L9 9L3 5L0 14L-3 5L-9 9L-5 3L-13 0L-5 -3L-9 -9L-3 -5Z', '#66d7ff', 2.3, '#271046');
  path(g, 'M0 -14L3 -5L0 0L5 -3L13 0L0 0L0 14L-3 5L0 0L-5 3L-13 0L0 0Z', white);
  g.restore();
  rivet(g, 0, 0, '#6f33e6');
}
function cage(g, t) {
  disk(g, 0, -15, 5, ink);
  disk(g, 0, -15, 3.6, gilt());
  disk(g, 0, -15, 1.8, ink);
  path(g, 'M-10 -7L-2 -13L2 -13L10 -7L13 8L0 18L-13 8Z', linear(0, -12, 0, 13, '#071422', '#154044', '#0c1520'), 3);
  twin(g, () => {
    path(g, 'M6 -10L17 -15L13 -7L18 -6L13 0L14 10L3 18L7 10L11 7L9 -3Z', ice(), 2.4);
    path(g, 'M9 -9L14 -12L12 -8L14 -6L11 -4ZM12 3L12 8L7 12Z', '#27ac92');
    path(g, 'M4 -8Q11 0 5 10L3 9Q7 1 2 -8Z', gilt(), 1.7);
  });
  path(g, 'M0 -15L13 -8L8 -5L0 -8L-8 -5L-13 -8ZM-12 9L-3 10L0 8L3 10L12 9L0 19Z', gilt(), 2);
  g.save();
  g.translate(0, Math.sin(t * 3) * 1.5);
  path(g, 'M0 -9Q-2 -3 3 -4L5 -7Q11 2 4 5L3 8L-3 8L-4 5Q-12 1 0 -9Z', linear(-3, -5, 3, 6, white, '#7cffce', '#34c0a4'), 1.7);
  path(g, 'M-5 -1L-1 1L-2 3L-5 2ZM5 -1L1 1L2 3L5 2ZM0 3L1 5H-1Z', ink);
  g.restore();
  rivet(g, 0, 13, '#62ffa3');
}
function thread(g, t) {
  const trim = gilt();
  path(g, 'M-16 6L12 -17L18 -19L16 -13L-12 12L-20 16Z', ice(), 2);
  path(g, 'M0 -6C13 -22 26 -4 10 9L0 19L-10 9C-26 -4 -13 -22 0 -6Z', trim, 3);
  g.save();
  const pulse = 1 + 0.06 * Math.pow(Math.max(0, Math.sin(t * 5)), 4);
  g.scale(pulse, pulse);
  path(
    g,
    'M0 -2C8 -17 22 -4 8 7L0 15L-8 7C-22 -4 -8 -17 0 -2Z',
    linear(-5, -12, 4, 9, '#ffcabb', '#e82455', '#871645', '#450d2e'),
    2,
  );
  path(g, 'M-12 -3Q-9 -12 -4 -6L-8 -5L-10 -1ZM4 -5Q12 -11 12 -3L9 -5Z', '#ffafaa');
  path(g, 'M0 -3L3 1L-1 4L2 8L0 14L-4 6L-1 2Z', ink);
  path(g, 'M-6 0L6 -3L5 -1L-5 3ZM-4 4L5 1L4 4L-4 6ZM-3 7L4 5L3 7L-2 9Z', ivory);
  g.restore();
  path(g, 'M-19 -15Q-13 -10 -10 -13L-5 -14L-1 -10L2 -19L5 -12L10 -11Q3 -3 -7 -10Q-17 -9 -19 -15Z', trim, 2);
  rivet(g, 2, -12, '#ff5685');
}
const designs = { warrior: ram, ranger: spindle, shadowstalker: minute, mage: glass, necromancer: cage, hemomancer: thread };
export function sealJewel(g, { id, tempered }, t) {
  g.save();
  g.lineJoin = 'round';
  g.rotate(-0.16);
  if (tempered) {
    const tint = sealPlan(id).tint;
    for (let i = 0; i < 8; i++) {
      g.save();
      g.rotate((i * Math.PI) / 4);
      path(g, 'M-5 -12L0 -23L5 -12Z', gilt(), 1.8);
      path(g, 'M-2 -15L0 -21L2 -15Z', tint);
      g.restore();
    }
    g.scale(0.88, 0.88);
  }
  designs[id](g, t);
  star(g, -9, -8, 2.5 + Math.sin(t * 3), white);
  g.restore();
}
export function answeringCut(g, f, k) {
  const id = f.emblem;
  const tone = sealPlan(id).tint;
  const appear = Math.min(1, k * 7);
  g.save();
  g.translate(0, -36 - k * 18);
  g.scale(appear, appear);
  g.globalAlpha *= Math.min(1, (1 - k) * 3);
  g.save();
  g.rotate((f.reverse ? -1 : 1) * k * 1.4);
  const count = f.tempered ? 8 : 4;
  for (let i = 0; i < count; i++) {
    g.rotate((2 * Math.PI) / count);
    const travel = (f.reverse ? 1 - k : k) * (f.tempered ? 22 : 15);
    star(g, 18 + travel, 0, (1 - k) * 4, tone);
  }
  g.restore();
  const size = (0.54 + 0.18 * Math.sin(k * Math.PI)) * (f.tempered ? 1 : 0.88);
  g.scale(size, size);
  sealJewel(g, { id, tempered: f.tempered }, k * 2);
  g.restore();
}
