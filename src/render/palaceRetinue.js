// The household court. Guards dip their polearms, courtiers fan themselves, a clerk reads and a lutenist plays.
// Whatever keeps its shape is a picture, painted once with stamp(name, width, height, x and y of its origin, painter) from
// palace.js: the pictures sway, nod and turn. Only blinking eyes and the hand on the strings are painted anew.
import { sides } from './palaceCraft.js';

const skins = ['#ae6949', '#ffd199', '#edb07b', '#b97b63', '#e8b793', '#8b5341'];
const locks = ['#482827', '#ded0b8', '#9d4927', '#402634', '#23182c', '#efd896'];
const gowns = ['#6a497e', '#247761', '#953345', '#885740', '#3b5892', '#7c4573'];

const steel = (p) => (p.sun ? '#9d8367' : '#6596a8');
const shine = (p) => (p.sun ? '#eed49b' : '#c0edef');
function guardFeet({ oval, shape }, p) {
  shape(p.fold, 'M-17 -21Q-24 -1 -23 9L-11 5L0 10L12 6L24 10L17 -22Z', p.ink, 2);
  for (const s of sides) {
    oval(p.ink, s * 7, 11, 7, 4);
    oval(steel(p), s * 7, 10, 6, 3, p.ink, 1.2);
  }
}
function guardBody({ oval, poly, facet, shape, mirror, star, line }, p) {
  poly(p.cloth, [-16, -22, 17, -21, 12, -5, 16, 6, 0, 9, -16, 6, -12, -6], p.ink, 2);
  line(p.trim, 2, -14, 3, 0, 6, 14, 3);
  shape(steel(p), 'M-16 -22L0 -29L16 -22L9 -6L0 -3L-10 -6Z', p.ink, 1.8);
  poly(shine(p), [-12, -18, -1, -24, 9, -20, 0, -8], p.trim, 1);
  facet(p.cloth, 0, -11, 5, 7, p.trim, 1.6);
  mirror(() => {
    line(p.ink, 11, 13, -19, 18, -5);
    line(steel(p), 8, 13, -19, 18, -5);
    poly(steel(p), [6, -24, 15, -27, 21, -22, 23, -13, 15, -14, 8, -18], p.ink, 1.8);
    poly(shine(p), [8, -22, 14, -25, 20, -21, 17, -20, 12, -20]);
    line(p.trim, 2, 12, -17, 21, -15);
    oval(p.dark, 17, -3, 5.5, 6, p.ink, 1.3);
  });
  poly(p.fold, [-24, -9, -8, -13, -8, 2, -14, 9, -23, 4], p.ink, 2);
  poly(p.cloth, [-22, -8, -10, -10, -10, 2, -15, 6, -21, 2], p.trim, 1.4);
  star(p.glint, -16, -3, 5, p.sun ? 8 : 4);
}
function guardPlume({ shape }, p) {
  shape(p.cloth, 'M1 -8Q-5 -30 -22 -18L-25 -7L-20 -12L-21 -2Q-10 -15 -4 -7Z', p.ink, 1.7);
  shape(p.light, 'M-23 -13Q-12 -26 -2 -11Q-16 -20 -23 -13Z');
}
function guardHelm({ poly, facet, shape, mirror, line }, p) {
  shape(steel(p), 'M-12 8C-19 -20 14 -22 13 -1L10 10L4 7L0 13L-5 6Z', p.ink, 2);
  poly(shine(p), [-12, -3, -7, -10, -1, -11, 0, -3]);
  shape(p.ink, 'M-13 -2L0 0L12 -2L10 4L4 7L0 5L-9 5Z');
  line(p.wax, 1.6, -8, 1, -4, 2);
  line(p.wax, 1.6, 5, 2, 9, 1);
  facet(p.trim, 0, -2, 4, 14, p.ink, 1.3);
  facet(p.white, 0, -5, 1.5, 8);
  if (!p.sun) mirror(() => shape(p.trim, 'M7 -4L19 -15L12 0L9 7Z', p.ink, 1.4));
}
function polearm({ oval, poly, facet, shape, line }, p) {
  line(p.ink, 5, 0, -52, 0, 16);
  line(p.trim, 2, 0, -56, 0, 15);
  if (p.sun) {
    poly(steel(p), [-4, -45, -4, -55, 0, -72, 4, -55, 5, -51, 10, -56, 14, -38, 6, -44], p.ink, 1.5);
    line(p.glint, 1.6, 0, -67, 0, -47, 13, -40);
  } else {
    shape(p.trim, 'M0 -42Q-13 -48 -6 -61Q-3 -48 3 -54Q10 -59 3 -69Q18 -56 0 -42Z', p.ink, 1.6);
    facet(p.glass, 0, -61, 3, 7, p.white);
  }
  line(p.ink, 5, -3, -43, 4, -43);
  line(p.light, 3, -3, -44, 4, -44);
  oval(shine(p), 0, 0, 5.5, 4.5, p.ink, 1.3);
}
// All the guards of a palace wear the same.
function watch(g, stamp, p, t, dip) {
  stamp('guard feet', 58, 44, 29, 26, (b) => guardFeet(b, p));
  g.translate(0, Math.sin(t * 2.1) * 0.8);
  stamp('guard body', 62, 48, 31, 34, (b) => guardBody(b, p));
  g.save();
  g.translate(0, -33 + dip * 5);
  g.rotate(0.04 * Math.sin(t));
  g.save();
  g.rotate(Math.sin(t * 3) * 0.08);
  stamp('guard plume', 34, 34, 28, 28, (b) => guardPlume(b, p));
  g.restore();
  stamp('guard helm', 44, 36, 22, 20, (b) => guardHelm(b, p));
  g.restore();
  g.translate(19, -4);
  g.rotate(0.048 + dip * 0.32 + 0.015 * Math.sin(t * 2.2));
  stamp('guard polearm', 32, 98, 14, 76, (b) => polearm(b, p));
}

function letter({ g, oval, poly, rect, line }, p, skin) {
  g.rotate(-0.1);
  poly('#eed59d', [-14, -9, 10, -8, 9, 7, -11, 8], p.ink, 1.6);
  for (const y of [-5, -2, 1]) line('#744333', 1, -10, y, 5, y);
  rect('#a94138', 1, 3, 5, 4);
  line(p.ink, 1.8, 8, 4, 15, -13);
  oval(p.white, 15, -14, 2.5, 8, p.metal, 1, 0.51);
  oval(skin, -12, -1, 4, 4, p.ink);
  oval(skin, 14, 1, 4, 4, p.ink);
}
function lute({ oval, line }, p, skin) {
  line(p.ink, 9, 0, 0, 29, -8);
  line('#b1632e', 6, 0, 0, 29, -8);
  oval('#c57639', -2, 1, 11, 12, p.ink, 1.8);
  oval('#f8be69', -3, 0, 9, 9);
  oval(p.ink, 0, 0, 4, 4, p.trim);
  line(p.glint, 1, -7, 2, 29, -8);
  oval(skin, 19, -3, 4, 4, p.ink);
}
function tray({ oval, line }, p) {
  oval(p.trim, 0, 0, 16, 6, p.ink, 1.6);
  for (const x of [-7, 7]) {
    line(p.ink, 4, x, -4, x, -10);
    line(p.glint, 2, x, -4, x, -12);
    oval(p.trim, x, -12, 6, 6, p.ink, 1.4);
    oval('#8b2e49', x, -14, 5, 3, p.glint);
  }
}
function fan({ oval, shape, line }, p, skin) {
  shape(p.cloth, 'M0 0L-13 -12Q0 -25 12 -13Z', p.ink, 1.6);
  for (let i = -2; i <= 2; i++) line(p.trim, 1, 0, 0, i * 5, -16 + Math.abs(i) * 1.6);
  oval(skin, 0, 0, 4, 4, p.ink, 1.2);
}
function goblet({ oval, line }, p, skin) {
  line(p.ink, 3, 0, 0, 0, -8);
  oval(p.trim, 0, -10, 5, 6, p.ink);
  oval(p.dark, 0, -12, 4, 2);
  oval(skin, 0, 0, 4, 4, p.ink, 1.2);
}
function held(b, stamp, p, n, t, skin) {
  const { g, oval } = b,
    own = n.index + ' ';
  if (n.job === 'clerk') {
    g.translate(5, -5 + Math.sin(t * 2) * 1.8);
    stamp(own + 'letter', 46, 42, 20, 26, (on) => letter(on, p, skin));
  } else if (n.job === 'musician') {
    g.translate(-4, -7);
    g.rotate(-0.3 + 0.06 * Math.sin(t * 4));
    stamp(own + 'lute', 52, 32, 17, 15, (on) => lute(on, p, skin));
    oval(skin, -7, 4 * Math.sin(11 * t), 4, 5, p.ink);
  } else if (n.job === 'server') {
    g.translate(16, -10 + Math.sin(t * 2) * 1.5);
    stamp('tray', 38, 30, 19, 21, (on) => tray(on, p));
  } else {
    g.translate(12, -4 + Math.sin(t * 1.31) * 1.7);
    if (n.style % 2) {
      g.rotate(0.17 + 0.47 * Math.sin(5 * t));
      g.scale(0.72 + 0.26 * Math.sin(5 * t), 1);
      stamp(own + 'fan', 32, 28, 16, 22, (on) => fan(on, p, skin));
    } else {
      g.translate(0, -4 + Math.sin(t * 2.7) * 4);
      stamp(own + 'goblet', 16, 26, 8, 19, (on) => goblet(on, p, skin));
    }
  }
}

function gown({ oval, shape, poly, line, facet }, p, n, skin, coat) {
  shape(
    coat,
    n.style % 2 ? 'M-10 -20L10 -20L8 -8L19 10Q2 17 -18 10L-9 -6Z' : 'M-12 -20L12 -20L9 -9L13 8L0 11L-12 8L-9 -10Z',
    p.ink,
    2,
  );
  poly(p.ink + '67', [-9, -17, 0, -13, -5, -9, -11, 9, -16, 8]);
  line(p.trim, 2, -9, -18, 0, -6, 10, -19);
  line(p.trim, 2, -10, -4, 10, -4);
  facet(p.light, 0, -4, 4, 4, p.trim);
  if (n.job === 'server') poly(p.white, [-8, -5, 8, -5, 10, 8, -10, 8], p.crack);
  for (const s of sides) {
    oval(coat, s * 12, -12, 5.5, 10, p.ink, 1.6, s * -0.24);
    oval(p.ecru, s * 11, -17, 6, 4, p.ink, 1.6);
    oval(skin, s * 13, -5, 4, 4, p.ink, 1.4);
  }
}
// The head without its eyes.
function face({ oval, shape, line, facet }, p, n, skin, hair) {
  oval(skin, 0, 0, 10, 10.6, p.ink, 1.8);
  for (const s of sides) {
    line(hair, 1.7, s * 3, -2, s * 6, -3);
    oval('#f589745e', s * 6, 4, 2, 1.3);
  }
  shape(hair, 'M-12 1Q-15 -13 -2 -13Q10 -14 11 -4Q7 -4 0 -8Q-2 -4 -7 -5L-9 3Z', p.ink, 1.4);
  if (n.style % 2) {
    oval(hair, -7, -12, 8, 7, p.ink, 1.6);
    line(p.trim, 1.8, -10, -8, 4, -6, 9, -8);
    facet(p.glass, 3, -7, 2, 4, p.trim);
    oval(p.glint, -10, 5, 2, 3, p.metal);
  } else if (n.job === 'clerk') {
    oval(p.cloth, -3, -12, 14, 6, p.ink, 1.4);
    line(p.trim, 2, -12, -9, 7, -9);
    for (const s of sides) oval(null, 1 + s * 4, 2, 4, 3.5, p.trim, 1.2);
  } else {
    shape(hair, 'M-10 0L-4 5L5 6L10 1Q9 11 0 13Q-10 9 -10 0Z');
    line(p.ink, 1.5, -2, 6, 3, 6);
  }
}
export function attendant(b, stamp, p, n, time, dx, dy, inward) {
  const { g, oval } = b;
  const t = time + n.index * 1.47;
  const near = Math.max(0, 1 - Math.hypot(dx, dy) / 167);
  const guard = n.job === 'sentinel' || n.job === 'officer';
  const facing = guard ? inward : n.style % 2 ? -1 : 1;
  oval('#160d235f', 1, 12, guard ? 22 : 18, 7);
  g.scale(facing, 1);
  if (guard) return watch(g, stamp, p, t, near);
  const own = n.index + ' ',
    skin = skins[n.index % 6],
    hair = locks[(n.index + n.style) % 6],
    coat = n.job === 'clerk' ? p.dark : gowns[(n.index * 3 + n.style) % 6],
    size = 0.91 + 0.05 * (n.index % 3);
  g.scale(size, size);
  stamp(own + 'feet', 38, 62, 22, 45, (on) => {
    if (n.style % 2) on.oval(hair, -4, -23, 15, 19, p.ink, 1.5);
    for (const s of sides) on.oval(p.ink, s * 6, 11, 6, 4);
  });
  g.translate(0, 1.1 * Math.sin(t * 2.24));
  stamp(own + 'gown', 44, 44, 22, 26, (on) => gown(on, p, n, skin, coat));
  g.save();
  g.translate(near * facing * Math.tanh(dx * 0.02) * 3, -27 + near * 2);
  g.rotate(0.08 * Math.sin(t * 1.3));
  stamp(own + 'face', 36, 38, 20, 22, (on) => face(on, p, n, skin, hair));
  for (const s of sides) oval(p.ink, 1 + s * 4, 1, 1.4, Math.cos(3 * t) > 0.98 ? 0.26 : 2);
  g.restore();
  held(b, stamp, p, n, t, skin);
}
