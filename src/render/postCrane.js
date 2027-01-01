// The two post cranes share a brass dispatch clasp, a bowing neck and a banked flight rig.
import { herald } from './heraldry.js';
import { linear } from './gradients.js';
import { line, oval } from './masonry.js';

const { sin, cos } = Math;
const ink = '#1d192d',
  brass = '#f6bd48',
  sun = '#fff5aa';
const copper = {
    down: '#ffc466',
    chest: '#ea8043',
    dusk: '#9c3834',
    gloss: '#fff6c6',
    wing: '#128788',
    pin: '#173858',
    bar: '#61ebd4',
    plume: '#ff9546',
  },
  winter = {
    down: '#ebffff',
    chest: '#afd6ec',
    dusk: '#5374b1',
    gloss: '#fffce5',
    wing: '#4569ac',
    pin: '#21244b',
    bar: '#84edff',
    plume: '#ff3854',
  };

function legs(g, flying, bob) {
  if (flying) {
    // The ankles trail the tail in a glide.
    line(g, ink, 3.1, 1, -30, -17, -26 + bob, -42, -23 + bob, -47, -21 + bob);
    line(g, '#bf7562', 1.35, 1, -30, -17, -26 + bob, -42, -23 + bob);
    line(g, ink, 3.4, -3, -30, -19, -29 + bob, -45, -28 + bob, -50, -26 + bob);
    line(g, brass, 1.5, -3, -30, -19, -29 + bob, -45, -28 + bob);
    return;
  }
  for (const near of [false, true]) {
    const x = near ? -4 : 4,
      foot = near ? -5 : 6,
      y = near ? 1 : -2,
      hock = -16 + bob * 0.5;
    line(g, ink, 3.5, x, -30, x - 4, hock, foot, y - 2);
    line(g, near ? '#ef9a56' : '#b3665b', 1.6, x, -28, x - 4, hock, foot, y - 2);
    oval(g, x - 4, hock, 2.1, 1.8, ink);
    line(g, ink, 2.8, foot - 2, y - 1, foot, y - 2, foot + 6, y - 2);
    line(g, ink, 2.1, foot, y - 2, foot + 4, y + 1);
  }
  line(g, ink, 4.4, -6, -8, -5.6, -6);
  line(g, brass, 2.1, -6, -8, -5.6, -6);
}

function pennants(g, t, c, flying) {
  g.save();
  g.translate(-14, -3);
  g.rotate((flying ? 0.09 : -0.37) + 0.085 * sin(2.2 * t));
  herald(g, 'M3 -1Q-9 -6 -27 5L-20 6L-32 12Q-11 14 4 5Z', c.pin, ink);
  herald(g, 'M-8 4Q-13 9 -26 11L-18 7Z', c.plume);
  g.rotate(0.13 + 0.09 * cos(2.2 * t));
  herald(g, 'M5 1C-11 -12 -20 4 -39 2L-33 6L-41 9Q-27 12 -12 5L2 6Z', c.wing, ink);
  herald(g, 'M-8 -1Q-19 6 -35 4L-30 6L-35 8Q-22 8 -8 -1Z', c.bar);
  herald(g, 'M-28 5L-23 3L-26 6L-32 7Z', sun);
  g.restore();
}

function dispatch(g, t, flying) {
  g.save();
  herald(g, 'M-5 -11Q3 -14 10 -10L14 1L8 2L5 -7Z', '#913f37', ink, 1.2);
  herald(g, 'M0 -11L8 -10L11 -4L9 -4L7 -8Z', brass);
  g.translate(11, 1);
  g.rotate(-0.2 + sin(t * (flying ? 7 : 2.2)) * (flying ? 0.13 : 0.035));
  herald(g, 'M-4 -6L-1 -9L5 -9L6 -4Z', '#fff1bd', ink, 1.1);
  herald(g, 'M-8 -5L7 -5L8 5L5 7L-7 6Z', '#83392e', ink, 1.65);
  herald(g, 'M-8 -5L7 -5L6 -1L0 3L-7 -1Z', '#d3793d', ink, 1.35);
  herald(g, 'M-6 -4L5 -4L0 -2Z', '#ffcd75');
  herald(g, 'M0 -3L3.7 .5L0 5L-3.7 .5Z', brass, ink, 1.15);
  herald(g, 'M-2 .5L0 -2L1 -1Z', sun);
  oval(g, 0, 1, 1, 1.25, '#186874');
  g.restore();
}

function folded(g, t, c, small) {
  g.save();
  g.translate(2, -4);
  g.rotate(0.04 * cos(t * 2.2) + Math.max(0, sin(t * 1.42)) ** 12 * 0.18);
  if (small) g.scale(0.77, 1);
  herald(
    g,
    'M7 1Q7 -6 -4 -7C-16 -8 -23 4 -31 4L-25 7L-29 10L-21 10L-22 13Q-11 14 1 10L7 5Z',
    linear(-5, -7, 1, 13, c.wing, c.pin, ink),
    ink,
    1.8,
  );
  herald(g, 'M-4 2Q-12 9 -26 9L-19 6L-24 5L-8 1ZM-2 5L-9 10L-18 12L-11 8Z', c.wing);
  herald(g, 'M3 -2Q-6 -6 -20 6L-14 4L-17 8L-9 6L-10 9Q-1 8 3 3Z', c.bar, ink, 1.2);
  herald(
    g,
    'M6 -1Q4 -11 -8 -8Q-15 -6 -19 1L-13 0L-16 4L-9 2L-10 5Q-3 4 1 2L6 4Z',
    linear(0, -10, 0, 6, c.gloss, c.down, c.chest),
    ink,
    1.45,
  );
  herald(g, 'M-14 -2L-8 -6L-2 -6L-8 -4ZM-9 0L-5 -3L-3 -3L-6 -1Z', c.gloss);
  g.restore();
}

// Each wing has a separate wrist. The primaries open under load, lag at the tip
// and overlap on recovery. The far wing rises behind the body as the bird banks.
function spread(g, c, beat, far) {
  const lift = cos(beat),
    press = sin(beat);
  g.save();
  g.translate(1, far ? -5 : -1);
  g.rotate((far ? -0.89 : 2.29) + (far ? -0.47 : 0.62) * lift);
  g.scale(1, (far ? -1 : 1) * (0.84 + 0.1 * press));
  herald(g, 'M-2 -4Q6 -9 14 -8L30 -6L36 11Q28 15 21 14L21 17L11 14L11 17L1 11Z', c.pin, ink);
  g.save();
  g.translate(26, -6);
  g.rotate((far ? -1 : 1) * (cos(beat - 0.52) - lift) * 0.76);
  // Reuse one vane, varying the fan and taper across the wrist.
  for (let i = 6; i >= 0; i--) {
    g.save();
    g.translate(-i * 1.5, i * 1.8);
    g.rotate(-0.24 + i * (0.19 + 0.025 * sin(beat - 0.85)) + 0.075 * sin(beat - i * 0.16));
    g.scale(1.04 - i * i * 0.013, 1);
    herald(g, 'M0 -3Q15 -4 34 -8Q28 4 4 7L-3 4Z', far ? c.pin : c.wing, ink, 1.3);
    herald(g, 'M6 -1Q16 0 30 -5Q20 3 6 4Z', far ? c.wing : c.pin);
    herald(g, 'M15 -1L24 -4L19 0L13 2Z', i % 3 ? c.bar : c.down);
    g.restore();
  }
  herald(g, 'M-7 -1Q5 -6 16 -2L11 2L15 4L6 9L9 12L-2 15L0 18L-11 17L-14 11Z', c.wing, ink, 1.35);
  herald(g, 'M-7 1L12 -1L4 3L9 4L0 8L4 10L-5 14L-10 14Z', c.bar);
  g.restore();
  herald(
    g,
    'M-2 -4C6 -9 21 -13 33 -7L36 -4L30 -3L32 0L25 2L26 6L20 7L21 10L14 9L15 12L8 9L7 11L-1 6Z',
    linear(3, -9, 4, 11, c.gloss, c.down, c.chest, c.dusk),
    ink,
    1.55,
  );
  herald(g, 'M1 -3Q14 -11 28 -7L18 -5L20 -3L11 -1L13 1L7 2Z', c.gloss);
  herald(g, 'M23 -2L27 -3L24 0ZM16 1L21 0L18 3ZM9 4L14 4L12 6Z', c.wing);
  g.restore();
}

function head(g, t, c, small) {
  g.save();
  if (small) g.scale(1.22, 1.22);
  g.save();
  g.rotate(0.12 * sin(2.4 * t));
  if (c === winter) {
    herald(g, 'M2 -5Q-2 -10 -10 -11L-8 -8L-15 -8L-11 -4L-16 -2L-5 1Z', c.pin, ink, 1.4);
    herald(g, 'M-7 -6L-11 -7L-7 -3L-11 -2L-4 -2Z', c.bar);
  } else {
    herald(g, 'M-3 1Q-11 1 -20 -9L-12 -7L-15 -12L-4 -8L-6 -10L2 -6Z', c.wing, ink);
    herald(g, 'M-5 -3L-15 -7L-10 -6L-12 -9L-4 -5Z', c.bar);
  }
  g.restore();
  g.save();
  if (small) g.scale(0.74, 1);
  herald(g, 'M5 -2L23 2L5 4Z', brass, ink, 1.65);
  herald(g, 'M6 -1L18 1L6 1Z', sun);
  herald(g, 'M7 2L19 2L7 3Z', '#8f4037');
  g.restore();
  herald(g, 'M-6 4Q-10 -3 -5 -6C1 -10 7 -7 8 -2L6 3L1 6L-4 8L-3 5Z', c.down, ink, 1.7);
  herald(g, 'M-7 -1L-2 0L2 -3L8 -2L6 2L0 4L-4 4Z', c.pin);
  herald(g, 'M-7 -4Q-5 -11 4 -8L8 -4L3 -5L-2 -3Z', c.plume, ink, 1.3);
  herald(g, 'M-5 -5L-1 -8L4 -7L0 -6Z', c === winter ? '#ff9d76' : sun);
  const blink = sin(t * 2.76) > 0.99 && cos(t * 1.5) > -0.4;
  if (blink) line(g, c.down, 1.1, 0, 0, 4, 0);
  else {
    oval(g, 2, 0, 2.65, 2.8, c.gloss);
    oval(g, 2.7, 0, 1.88, 2.24, ink);
    oval(g, 3.5, -1.1, 0.87, 0.87, '#fff');
  }
  g.restore();
}

function neck(g, t, c, bend, small, flying) {
  g.save();
  g.translate(11, -2);
  // A shorter neck requires a deeper bow. Settle the bill at the feet on contact.
  const tilt = flying ? 1.32 : (small ? 1.48 : 1.37) * bend + 0.046 * sin(2.2 * t - 0.3) * (1 - bend);
  g.rotate(tilt);
  if (small) g.scale(1, 0.67);
  herald(g, 'M-7 3C-1 -7 9 -6 5 -19C2 -28 7 -31 11 -34L14 -26Q10 -25 14 -14Q18 -1 6 6Z', c.chest, ink, 1.9);
  herald(g, 'M-3 0Q10 -6 7 -18L7 -24L10 -25Q8 -22 11 -16C14 -6 8 -3 4 1Z', c.down);
  herald(g, 'M9 -25L12 -25C9 -19 19 -9 8 -3L11 -11Z', c.pin);
  g.translate(11, -30);
  if (small) g.scale(1, 1 / 0.67);
  g.rotate((flying ? 0.07 : 1.02 * bend + 0.07 * sin(3.4 * t)) - tilt);
  head(g, t, c, small);
  g.restore();
}

export function drawPostCrane(g, t, { snow = false, flip = false, flying = false, bend = 0, small = false } = {}) {
  const c = snow ? winter : copper;
  const beat = 7.2 * t + 0.23 * sin(7.2 * t),
    bob = flying ? -2 * sin(beat - 0.4) : 0.65 * sin(2.2 * t);
  g.save();
  g.lineJoin = g.lineCap = 'round';
  g.scale(flip ? -1 : 1, 1);
  if (small) g.scale(0.65, 0.65);
  if (!flying) {
    oval(g, 0, 0, 20, 5.5, '#160e285c');
    oval(g, 0, 0, 11, 3, '#160e2836');
  }
  legs(g, flying, bob);
  g.translate(-3, -34 + bob);
  g.rotate(flying ? 0.11 + 0.055 * cos(beat) : 0.21 * bend);
  if (flying) spread(g, c, beat, true);
  if (!small) pennants(g, t, c, flying);
  herald(
    g,
    'M-20 -3C-14 -12 3 -16 12 -9Q21 -6 17 4L19 6L13 7L14 9L6 11Q-3 14 -11 8Z',
    linear(0, -12, 0, 12, c.down, c.chest, c.dusk),
    ink,
    1.9,
  );
  herald(g, 'M-2 -6Q10 -12 15 -6L15 2L10 5L10 8L3 7L-5 3Z', c.down);
  if (!flying) folded(g, t, c, small);
  neck(g, t, c, bend, small, flying);
  if (!small) dispatch(g, t, flying);
  if (flying) spread(g, c, beat, false);
  g.restore();
}
