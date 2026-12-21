// The storm giant's articulated stone and bronze plates, cut once at double resolution.
import { stillCanvas, ctx } from './canvas.js';

const ink = '#100f24',
  dark = '#211c3a',
  lit = '#b8ffff',
  blue = '#38def8',
  gold = '#f4bd68',
  ivory = '#fff4c6';
function wash(g, x, y, u, v, ...tones) {
  const ramp = g.createLinearGradient(x, y, u, v);
  tones.forEach((colour, i) => ramp.addColorStop(i / (tones.length - 1), colour));
  return ramp;
}
function enamel(g, y, h) {
  return wash(g, -10, y, 9, y + h, '#f9e9b0', '#dfad63', '#87543c', '#452642', '#aa603d');
}
function granite(g, y, h) {
  return wash(g, -16, y, 16, y + h, '#a4b6cf', '#576184', '#38365d', '#211e40', '#101634');
}
function shape(g, d, c, edge = ink, w = 2) {
  const p = new Path2D(d);
  if (c) {
    g.fillStyle = c;
    g.fill(p);
  }
  if (edge) {
    g.strokeStyle = edge;
    g.lineWidth = w;
    g.stroke(p);
  }
}
function cut(g, d, c) {
  shape(g, d, c, null);
}
function line(g, d, c, w = 1.5) {
  shape(g, d, null, c, w);
}
function prism(g, x, y, r, c = blue) {
  g.save();
  g.translate(x, y);
  g.scale(r, r);
  shape(g, 'M0 -1.5L.95 0L0 1.5L-.95 0Z', ink, gold, 0.15);
  cut(g, 'M0 -1.16L.68 0L0 1.1L-.68 0Z', c);
  cut(g, 'M0 -1.16L.68 0L0 .3L-.68 0Z', lit);
  cut(g, 'M0 -1.16L0 .3L-.68 0Z', '#fff');
  cut(g, 'M0 .3L.68 0L0 1.1Z', '#36238c99');
  g.restore();
}
function halves(g, draw) {
  for (const sign of [-1, 1]) {
    g.save();
    g.scale(sign, 1);
    draw();
    g.restore();
  }
}
// Stone cracks, stippling and short metallic nicks stay fixed in the face as it turns.
function weather(g) {
  g.save();
  g.globalCompositeOperation = 'source-atop';
  let seed = 47;
  const random = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
  for (let k = 0; k < 500; k++) {
    const x = random() * 156 - 78,
      y = random() * 152 - 76;
    g.fillStyle = k % 2 ? '#16153631' : '#fff6e631';
    g.beginPath();
    g.moveTo(x, y);
    g.lineTo(x + random() * 4, y - 1);
    g.lineTo(x + 0.5, y + random() * 2);
    g.fill();
  }
  g.restore();
}
// Recessed core socket and the plates beneath the movable storm seal.
function chest(g) {
  shape(g, 'M-61 -38Q0 -54 61 -38L51 4L33 41L0 62L-33 41L-51 4Z', granite(g, -46, 87), ink, 4);
  halves(g, () => {
    for (let i = 0; i < 3; i++) {
      g.save();
      g.translate(0, 15 * i);
      g.scale(1 - i * 0.12, 1);
      shape(g, 'M-1 13L49 -5L47 9L30 25L0 33Z', granite(g, 3, 26), ink, 2.4);
      cut(g, 'M0 17L32 9L49 -5L37 11L0 23Z', '#9aacc9');
      line(g, 'M1 30L27 23L41 13', i === 2 ? gold : '#387caa', 2);
      g.restore();
    }
  });
  shape(g, 'M-40 -26L-14 -41L14 -41L40 -26L38 14L0 43L-38 14Z', ink, '#9f775c', 2);
  for (let j = 0; j < 12; j++) {
    g.save();
    g.rotate((Math.PI * j) / 6);
    shape(g, 'M-6 -25L-8 -33L8 -33L6 -25Z', j % 2 ? '#574069' : '#826177', dark);
    line(g, 'M-4 -28L4 -28', blue);
    g.restore();
  }
}
// One wing of the lock. The saw teeth nest around the engine when closed.
function rib(g) {
  shape(g, 'M10 -32L40 -42L67 -35L63 -10L47 17L28 34L9 32L23 11L24 -11Z', granite(g, -37, 74), ink, 3.2);
  cut(g, 'M10 -32L40 -42L67 -35L31 -21L24 4L24 -11Z', '#9caac6');
  cut(g, 'M64 -32L47 -6L31 -8L34 -19Z', '#66678c');
  cut(g, 'M32 2L61 -12L47 17L28 34L39 11Z', '#191737');
  shape(g, 'M7 -33L12 -37L31 -19L32 5L18 30L7 36L21 8L20 -12Z', enamel(g, -37, 62));
  cut(g, 'M7 -33L20 -12L21 8L7 36L24 10L24 -13Z', lit);
  cut(g, 'M12 -36L30 -19L25 -20Z', ivory);
  shape(g, 'M29 -14L46 -14L62 -22L51 -8L29 -2Z', enamel(g, -14, 15));
  line(g, 'M30 -13L46 -13L60 -21', ivory);
  line(g, 'M46 -12L36 -6L47 -6L41 4L51 1', ink, 3);
  line(g, 'M46 -12L36 -6L47 -6L41 4L51 1', blue, 1.2);
}
// A forked crown around two eyes, with a weathered stone jaw.
function mask(g) {
  halves(g, () => {
    shape(g, 'M12 -10L36 -24L48 -54L55 -41L50 -23L44 -22L45 -16L23 8Z', granite(g, -45, 48), ink, 3);
    cut(g, 'M20 -7L39 -22L48 -54L48 -29L41 -19Z', ivory);
    shape(g, 'M28 -9L43 -22L49 -17L42 -6L32 0Z', enamel(g, -20, 24));
  });
  shape(g, 'M-26 -18L0 -39L26 -18L21 15L11 27L0 34L-11 27L-21 15Z', granite(g, -24, 56), ink, 3.5);
  halves(g, () => {
    shape(g, 'M0 3L29 -14L19 8L7 16L3 10Z', ink);
    cut(g, 'M4 3L23 -6L14 4L6 5Z', blue);
    cut(g, 'M5 3L18 -3L13 2L7 4Z', '#ffffff');
    shape(g, 'M3 -20L17 -35L20 -19L32 -28L28 -11L4 0Z', enamel(g, -29, 36));
    cut(g, 'M6 -13L16 -30L17 -17L27 -23L16 -8Z', ivory);
    shape(g, 'M10 10L24 -2L22 18L15 28L13 14Z', granite(g, -6, 28));
    cut(g, 'M12 10L24 -2L20 8L15 13Z', '#aebddb');
    shape(g, 'M0 6L7 8L11 25L4 33L0 29Z', enamel(g, 7, 26));
    line(g, 'M7 13L8 24L5 28', ink);
  });
  shape(g, 'M0 -46L10 -25L5 -9L4 6L0 13L-4 6L-5 -9L-10 -25Z', enamel(g, -38, 49));
  cut(g, 'M0 -45L-6 -24L0 -10L3 5L4 -13L10 -25Z', gold);
  prism(g, 0, -21, 6);
}
function pauldron(g) {
  shape(g, 'M-26 -5L-20 -34L-8 -21L9 -53L14 -32L30 -41L26 -22L51 -28L41 -6L31 8L-9 20Z', granite(g, -42, 44), ink, 3);
  cut(g, 'M-13 -16L9 -52L5 -32L-6 -11L30 -41L21 -21L49 -27L27 -14Z', '#c4cde0');
  shape(g, 'M-34 -4L-14 -27L14 -23L29 -14L41 2L45 24L14 38L-22 18Z', granite(g, -25, 57), ink, 3.5);
  cut(g, 'M-34 -4L-14 -27L14 -23L29 -14L5 -17L-8 -12L-13 1Z', '#b1bed8');
  cut(g, 'M-3 -10L14 -18L31 -11L40 5L22 -1Z', '#707698');
  cut(g, 'M18 3L36 -6L39 22L13 32L22 13Z', dark);
  shape(g, 'M-30 -10L-8 4L3 17L42 3L44 12L4 30L-20 15Z', enamel(g, -3, 27));
  line(g, 'M-30 -10L-8 4L3 17L42 3', ivory, 1.6);
  shape(g, 'M-20 -4L-11 -16L7 -14L15 2L9 14L-5 20L-18 10Z', enamel(g, -15, 31));
  prism(g, -4, 1, 9);
  line(g, 'M20 -13L13 -9L25 -4L17 3L26 6', ink, 4);
  line(g, 'M20 -13L13 -9L25 -4L17 3L26 6', blue, 1.5);
}
function foot(g) {
  shape(g, 'M-16 -36L16 -38L25 -27L19 -4L32 8L27 21L-15 23L-27 15L-24 2Z', granite(g, -28, 47), ink, 3);
  shape(g, 'M-18 -31L2 -26L26 -37L21 -23L0 -15L-18 -21Z', enamel(g, -31, 22));
  shape(g, 'M-18 -19L1 -15L20 -21L16 -2L-1 8L-17 0Z', granite(g, -19, 25));
  cut(g, 'M-15 -16L0 -12L14 -17L3 -6L1 5L-3 -8Z', '#8394af');
  line(g, 'M-16 0L0 9L16 -2', gold, 2);
  for (let i = 0; i < 3; i++) {
    g.save();
    g.translate(-14 + i * 16, 13 - i * 1.4);
    shape(g, 'M-9 1L-3 -4L7 -7L11 5L2 10L-8 8Z', granite(g, -5, 14));
    cut(g, 'M-9 1L-3 -4L7 -7L0 1Z', '#acb4cf');
    g.restore();
  }
}
function gauntlet(g) {
  shape(g, 'M-32 -23L-19 -41L14 -41L37 -23L42 9L28 32L-19 39L-41 12Z', granite(g, -33, 65), ink, 3.5);
  cut(g, 'M-25 -32L-15 -40L15 -40L36 -22L5 -26L-9 -18Z', '#adb4cd');
  shape(g, 'M-34 -24L-7 -14L26 -25L40 -16L11 -1L-30 -2Z', enamel(g, -24, 25));
  line(g, 'M-30 -24L-7 -14L26 -25L37 -19', ivory);
  for (let i = 3; i >= 0; i--) {
    g.save();
    g.translate(-22 + i * 17, 8 - 2 * (i - 1) ** 2);
    g.rotate(0.1 * i - 0.14);
    shape(g, 'M-11 -11L-4 -15L9 -13L12 6L9 15L3 17L7 22L1 32L-8 30L-11 13Z', granite(g, -14, 43), ink, 2.4);
    cut(g, 'M-10 -10L-4 -14L7 -12L2 -5L-7 -2Z', '#b8c3d8');
    cut(g, 'M-9 0L4 -6L7 4L0 11L-8 9Z', '#4d5074');
    line(g, 'M-8 12L1 15L10 13', ink, 2.6);
    line(g, 'M-7 12L-1 13L7 12', blue);
    line(g, 'M-6 19L1 21L6 20', gold, 2);
    g.restore();
  }
  shape(g, 'M-38 -19L-24 -8L-19 7L-25 19L-38 14L-46 -1Z', granite(g, -18, 31), ink, 2.8);
  line(g, 'M-37 -13L-28 -5L-24 5', gold, 2);
  prism(g, -2, -12, 10);
}
function splinter(g) {
  shape(g, 'M-11 3L-6 -16L4 -22L12 -10L10 6L0 18Z', granite(g, -25, 43), ink, 2.4);
  cut(g, 'M-11 3L-6 -16L4 -22L0 1Z', '#8a9db9');
  cut(g, 'M4 -22L12 -10L10 6L0 1Z', '#454876');
  line(g, 'M-6 4L0 0L7 4', blue, 2);
}
const slices = { chest, rib, mask, pauldron, foot, gauntlet, splinter };
const cache = new Map();
function forge(draw) {
  const c = stillCanvas(304, 304),
    g = c.getContext('2d');
  g.lineJoin = 'round';
  g.translate(152, 152);
  g.scale(2, 2);
  draw(g);
  weather(g);
  return c;
}
export function armour(id, x, y, size = 1, turn = 0, side = 1) {
  let plate = cache.get(id);
  if (!plate) {
    plate = forge(slices[id]);
    cache.set(id, plate);
  }
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(turn);
  ctx.scale(side * size, size);
  ctx.drawImage(plate, -76, -76, 152, 152);
  ctx.restore();
}
