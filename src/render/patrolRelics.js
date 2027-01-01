// Props carried by the lantern memory. World origins sit at the foot of each object.
import { ctx as g } from './canvas.js';
import { light } from './gradients.js';
import { atelier } from './hamlets.js';
import { stamp, watchHelm } from './patrolCast.js';

const honey = '#ffca69',
  cream = '#fff3b6',
  mint = '#9ff7df',
  shade = '#18344b';
export function feather(c, { tile, line, ink }) {
  tile('#8b253f', [-2, 0, -7, -11, -4, -8, -6, -16, 1, -27, 8, -29, 7, -19, 4, -16, 8, -18, 6, -11, 2, -9, 5, -9], ink, 1.5);
  tile('#e74441', [-1, -5, -4, -15, 2, -25, 7, -27, 2, -17], null);
  tile('#f66746', [1, -7, 4, -16, 7, -17, 5, -12], null);
  line('#ffac62', 1.6, -4, 5, 0, -3, 3, -14, 6, -25);
  line(cream, 1.3, -4, 5, -1, -2);
}
// The same physical clue appears on the field and then on the restored cart’s memorial.
function buckle(c, { tile, line, oval, ink }) {
  tile('#9a5d3e', [-15, -7, -10, -11, 10, -11, 15, -7, 15, 7, 10, 11, -10, 11, -15, 7]);
  tile('#542d34', [-11, -6, 11, -6, 11, 6, -11, 6], ink, 1);
  line(honey, 2, -13, 2, -13, -6, -10, -9, 10, -9, 12, -7);
  line('#ffad43', 1.7, 13, -4, 13, 6, 10, 8, 5, 8);
  line('#e9ae63', 4, -2, -9, -2, 9);
  line(cream, 1.5, -3, -7, -3, 8);
  line(honey, 3, -2, 1, 12, -1);
  oval(-4, -10, 2, 1.5, cream);
}
function map(c, { tile, line, ink }) {
  tile('#e9ad63', [-17, -9, -5, -13, 5, -9, 16, -12, 15, 8, 4, 12, -6, 8, -16, 12]);
  tile('#ffdfa1', [-15, -8, -5, -11, -6, 6, -14, 10], null);
  tile(cream, [5, -7, 14, -10, 13, 7, 4, 10], null);
  line('#4b8f90', 2, -15, 2, -8, -1, 1, 3, 6, 2, 13, -4);
  line('#943634', 2, 5, 5, 10, 9);
  line('#b73334', 2, 5, 9, 10, 4);
  line('#983536', 2, -12, -6, -8, -2);
  line('#b5322f', 2, -12, -3, -9, -6);
  line(ink, 1, -6, 5, -9, 4, -10, 5);
}
function key(c, { line, oval, ink }) {
  c.rotate(-0.57);
  line(ink, 8, 0, 1, 0, 16);
  line(ink, 6, 1, 9, 7, 9);
  line(ink, 6, 1, 15, 8, 15);
  line('#83a0b4', 4, 0, 1, 0, 16);
  line('#bbdfde', 3, 1, 9, 7, 9);
  line('#c2e7e5', 3, 1, 15, 8, 15);
  line('#fafbcf', 1.3, -1, 2, -1, 16);
  oval(0, -7, 11, 10, ink);
  oval(0, -7, 9, 8.4, '#7291ac');
  oval(0, -7, 5, 4.6, '#202942');
  line('#dfffee', 1.6, -7, -7, -5, -12, 1, -14, 4, -13);
  line(honey, 2, -4, 2, 3, 2);
}
function ribbon(c, { tile, line, ink }) {
  tile(
    '#ae3041',
    [-3, -7, 14, -11, 17, -5, 11, 1, 7, 12, 1, 8, -7, 13, -5, 3, 5, -4, -2, 1, -15, -2, -17, -8, -15, -12, -11, -9],
    ink,
    1.7,
  );
  line('#ff7968', 2, -14, -9, -12, -6, -6, -7, -3, -5);
  line('#ff6557', 1.3, 3, -7, 13, -9, 8, -2);
  line('#f95442', 2, -3, 8, 0, 3, 4, 1);
  tile('#f14f42', [-5, -7, 0, -9, 4, -3, 0, 0, -6, -1], ink, 1.3);
  line(honey, 1, -5, -6, -1, -7, 2, -3);
}
function letter(c, { tile, line, oval }) {
  tile('#d59762', [-14, -9, 14, -9, 14, 10, -14, 10]);
  tile(cream, [-12, -7, 12, -7, 12, 7, -12, 7], null);
  line('#a86c4c', 1.8, -12, -7, 0, 3, 12, -7);
  line('#c78756', 1, -12, 7, -4, 0);
  line('#c78756', 1, 12, 7, 4, 0);
  oval(0, 2, 4.5, 4, '#902538');
  oval(-1, 1, 3, 2.7, '#db3f37');
  oval(-2, 0, 1.4, 1, '#ff995f');
}
function cord(c, { line, oval, ink }) {
  for (const [w, col] of [
    [7, ink],
    [4, '#c03945'],
    [1.4, '#ff9072'],
  ])
    line(col, w, -10, 13, -13, -2, -7, -11, 5, -12, 13, -7, 14, 2, 9, 8, -5, 5, -11, -2, -2, -6, 6, 3, 1, 14);
  for (const x of [-3, 6]) {
    oval(x, -11, 4.5, 5, ink);
    oval(x, -11, 3, 4, honey);
    oval(x - 1, -12, 1.3, 2, cream);
  }
}
const tokens = { warrior: buckle, ranger: map, mage: key, shadowstalker: ribbon, necromancer: letter, hemomancer: cord };
export function keepsake(job, scale = 1) {
  stamp(tokens[job], 0, 0, scale);
}
export function drawPrize(t, job) {
  g.save();
  g.translate(0, -20 + Math.sin(t * 2.2) * 2);
  light(g, 0, -10, 35, '#ffae527a');
  g.rotate(0.35 + Math.sin(t * 1.6) * 0.11);
  stamp(feather, 0, -6, 1.12);
  g.rotate(-0.48);
  keepsake(job);
  g.restore();
}
function furnace(c, { tile, line, oval, ink }) {
  oval(0, -2, 32, 11, '#15142b');
  oval(0, -5, 31, 9, '#be7443');
  oval(0, -7, 30, 9, '#544458');
  tile('#9c4d46', [-28, -7, -27, -25, -15, -42, 15, -42, 27, -25, 28, -7, 0, 0]);
  tile('#523552', [1, -5, 0, -38, 15, -40, 27, -25, 27, -7, 1, 0], null);
  for (const s of [-1, 1]) {
    c.save();
    c.scale(s, 1);
    line('#472942', 2, 7, -14, 26, -18);
    line('#ca7853', 1, 11, -13, 25, -17);
    line('#482644', 2, 4, -27, 23, -29);
    line('#643447', 2, 16, -15, 17, -6);
    line('#683948', 2, 21, -28, 21, -18);
    tile('#765973', [11, -6, 17, -26, 22, -32, 29, -30, 26, -24, 23, -7, 19, -3]);
    line('#c98861', 2, 15, -8, 20, -24, 24, -29);
    tile('#ca7845', [17, -22, 27, -26, 27, -22, 17, -17], ink, 1.1);
    line(honey, 1.2, 19, -21, 25, -23);
    c.restore();
  }
  tile('#98543d', [-17, -43, -11, -49, -11, -58, 9, -58, 9, -50, 17, -45, 11, -37, -12, -36]);
  tile('#633548', [0, -56, 9, -56, 9, -47, 1, -44], null);
  oval(0, -57, 14, 6, ink);
  oval(0, -57, 12.5, 4.5, honey);
  oval(0, -57, 10, 3, '#321e3b');
  tile('#79475c', [-19, -39, -8, -44, 0, -37, 8, -42, 19, -38, 15, -29, 1, -28, -16, -31]);
  line('#f8b662', 2, -16, -36, -6, -34, -3, -36);
  line(honey, 2, 6, -34, 18, -35);
  tile('#271d37', [-13, -3, -13, -18, -8, -26, 0, -28, 9, -24, 13, -17, 13, -4]);
  tile('#983934', [-9, -4, -8, -8, -3, -6, 2, -9, 6, -6, 9, -8, 9, -4], null);
  line('#ff8d49', 1.8, -6, -5, -4, -6, 0, -5, 3, -7);
  line(ink, 4, -3, -51, -6, -43, 2, -39, -4, -30, 3, -27);
  line('#fb8a48', 1.5, -3, -51, -6, -43, 2, -39, -4, -30, 3, -27);
  line(ink, 4, -11, -3, -1, -1, 12, -3);
  line(honey, 2, -11, -4, -1, -2, 12, -4);
}
function frost(c, { tile, line, ink }) {
  for (const s of [-1, 1]) {
    c.save();
    c.scale(s, 1);
    tile('#58a7d6', [11, -1, 16, -30, 21, -35, 23, -17, 35, -29, 30, -6, 22, 0]);
    tile('#c6fcff', [11, -1, 16, -30, 21, -35, 19, -19], null);
    tile('#99f2ff', [20, -4, 25, -17, 35, -29, 31, -18], null);
    tile('#a2effa', [3, -41, 15, -42, 21, -39, 14, -36, 11, -23, 8, -36, 2, -29], shade, 1.1);
    line('#efffff', 2, 3, -40, 15, -41);
    c.restore();
  }
  tile('#287aa3', [-9, -3, -12, -16, -4, -11, 1, -23, 7, -7, 14, -13, 11, -1, 0, 1], ink, 1);
  line(mint, 1.5, -8, -7, -3, -3, 1, -13, 5, -6);
}
export function kiln(frozen, t) {
  stamp(furnace);
  if (frozen) stamp(frost);
  light(g, 0, -10, 21 + Math.sin(t * 7) * 2, frozen ? '#54ccff9d' : '#ff7029aa');
}
export function spark(t, frozen) {
  const { tile, line, oval } = atelier(g);
  const beat = Math.sin(t * 6);
  g.save();
  g.translate(0, frozen ? -60 : -22 + beat * 3);
  light(g, 0, 0, 34, frozen ? '#59c5ffbf' : '#ff842abf');
  if (frozen) {
    tile('#579de3', [-11, -4, -4, -19, 8, -14, 12, 0, 4, 10, -8, 8], shade, 2);
    tile('#e2ffff', [-11, -4, -4, -19, -3, -8, -8, 8], null);
    tile('#79f5ff', [-4, -19, 8, -14, 12, 0, -2, -8], null);
    line('#dffaff', 1.2, -5, 1, -4, -18, 6, -13);
  } else {
    tile('#e1492e', [-11, 0, -8, -15, -5, -11, 1, -24 + beat * 3, 7, -12, 11, -14, 10, 2, 4, 7, -6, 6]);
    tile(honey, [-8, 2, -7, -8, -4, -5, 1, -14, 6, -3, 8, -6, 7, 4, -1, 7], null);
    oval(0, 0, 5, 5, cream);
    for (const side of [-1, 1]) oval(3 * side, -1, 1.2, 1.7, shade);
    oval(11, -21 + beat, 1.6, 2.7, honey);
  }
  g.restore();
}
function bell(c, { tile, line, oval, ink }) {
  tile('#ba7634', [-9, -25, -8, -36, -5, -40, 3, -41, 9, -36, 11, -24, 16, -22, 16, -18, -16, -18, -16, -21]);
  tile('#ffce62', [-8, -24, -6, -37, -1, -40, 0, -25], null);
  line('#874832', 1.6, -8, -29, 8, -29);
  line(honey, 1.6, -8, -30, 7, -30);
  oval(0, -17, 17, 5, ink);
  oval(0, -17, 15, 3.8, honey);
  oval(0, -17, 13, 2.6, '#61353d');
  for (const s of [-1, 1]) {
    c.save();
    c.scale(s, 1);
    tile('#a55b38', [18, -45, 23, -45, 27, 0, 19, 0]);
    line('#dda45a', 1.6, 20, -39, 21, -5);
    tile('#58617b', [17, -10, 26, -10, 29, 0, 17, 1]);
    line('#c6d4c8', 1.4, 19, -8, 25, -8);
    c.restore();
  }
  tile('#89463a', [-27, -51, 24, -51, 29, -45, 25, -42, -28, -42]);
  line('#e69f52', 1.4, -26, -49, 22, -49);
  tile('#d28645', [0, -56, 7, -48, 0, -39, -7, -48]);
  tile('#fff1a6', [0, -53, 4, -48, 0, -43, -4, -48], null);
}
export function drawBell(t, stolen) {
  const { line, oval, ink, tile } = atelier(g);
  stamp(bell);
  if (stolen) {
    for (const s of [-1, 1]) {
      line(ink, 4, 20 * s, -30, 3 * s, -13);
      line(honey, 2, 20 * s, -30, 3 * s, -13);
    }
    tile('#782343', [-7, -17, 6, -17, 7, -7, 0, -3, -7, -7], honey, 1.5);
    line(cream, 1.5, -3, -10, 3, -15);
    return;
  }
  g.save();
  g.translate(0, -17);
  g.rotate(Math.sin(t * 2.4) * 0.3);
  line(ink, 4, 0, 0, 0, 9);
  line(cream, 2, 0, 1, 0, 7);
  oval(0, 9, 5.5, 5.5, ink);
  oval(0, 9, 4, 4, honey);
  light(g, 0, 10, 17, '#ffdf75b0');
  g.restore();
}
export function sentry(c, { tile, line, oval, block, ink }) {
  oval(0, -2, 13, 5, ink);
  oval(0, -4, 11, 3.5, '#677184');
  block(-4, -31, 8, 27, '#6b4c54');
  line('#edab61', 1.6, -2, -27, -2, -6);
  tile('#ce8145', [-11, -22, 11, -22, 7, -15, -7, -15]);
  tile('#ffbb5a', [-11, -40, 11, -40, 8, -23, -8, -23]);
  tile(cream, [-6, -39, 5, -39, 3, -24, -4, -24], null);
  line('#854340', 1.3, 0, -39, 0, -24);
  tile('#603547', [-14, -38, 0, -52, 14, -38, 2, -39]);
  line('#eb7d4e', 2, -8, -42, 0, -48, 9, -41);
  oval(0, -49, 2.6, 3.4, honey);
}
function shackles(c, { tile, line, oval, ink }) {
  for (const s of [-1, 1]) {
    c.save();
    c.scale(s, 1);
    tile('#495782', [18, 1, 26, -21, 35, -16, 33, 1, 27, 4]);
    line('#bdbde8', 1.3, 21, -3, 27, -18, 32, -15);
    for (let i = 0; i < 3; i++) {
      c.save();
      c.translate(13 + 7 * i, -23 + 5 * i);
      c.rotate(i === 1 ? -0.4 : 0.95);
      oval(0, 0, 8, 4.5, ink);
      oval(0, 0, 6.6, 3.5, '#969bc7');
      oval(0, 0, 4, 1.6, '#332742');
      c.restore();
    }
    c.restore();
  }
  oval(0, -28, 14, 17, ink);
  oval(0, -28, 12, 15, '#8d90bc');
  oval(0, -28, 7, 10, ink);
  line('#e2d2ff', 1.8, -10, -30, -7, -38, -1, -41, 6, -39);
  tile('#615687', [-15, -26, 15, -26, 16, -10, 0, 0, -16, -9]);
  tile('#3d284e', [-12, -22, 12, -22, 12, -11, 0, -4, -12, -11], ink, 1);
  tile('#d479fe', [-7, -17, 0, -25, 7, -17, 3, -12, 5, -8, -5, -8, -3, -12], null);
  line('#f8e0ff', 1.3, -3, -16, 0, -21, 3, -17);
}
export function fetters(t) {
  for (const s of [-1, 1]) {
    g.save();
    g.translate(s * 27, 0);
    g.rotate(s * 0.7);
    stamp(watchHelm, 0, -3, 0.8);
    g.restore();
  }
  stamp(shackles);
  light(g, 0, -15, 20 + Math.sin(t * 4) * 2, '#e383ffa0');
}
export function lostWatch(t) {
  const { tile, oval, line } = atelier(g);
  for (const s of [-1, 1]) {
    g.save();
    g.translate(15 * s, 3 * s);
    g.rotate(s * 0.4);
    stamp(watchHelm);
    const h = Math.sin(t * 2 + s * 3) * 3;
    light(g, 0, -28 + h, 19, '#64fdd4a0');
    tile(mint, [0, -20 + h, 4, -26 + h, -2, -39 + h, -1, -31 + h, -5, -28 + h], shade, 1);
    oval(-1, -26 + h, 2, 3, cream);
    line('#74928a', 1.5, -5, 5, -6, 1, -9, 0);
    g.restore();
  }
}
export function rally(t) {
  const { line, tile, ink } = atelier(g);
  const wind = Math.sin(t * 4.5) * 2;
  line(ink, 5, 0, 1, 0, -47);
  line(honey, 2.3, 0, 1, 0, -47);
  tile('#ab3645', [2, -44, 21, -45 + wind, 34, -40, 27, -31, 32, -25, 18, -29 + wind, 2, -27]);
  line('#ee8244', 1.8, 3, -42, 21, -43 + wind, 29, -40);
  tile(cream, [13, -42, 17, -36, 13, -30, 9, -36], null);
  tile('#ffdb80', [0, -56, 4, -50, 0, -43, -4, -50]);
}
