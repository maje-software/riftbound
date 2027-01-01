// Figures in Hale’s lantern. Paint the costume plates once at double resolution and articulate them around hands and hips.
import { ctx as g } from './canvas.js';
import { light } from './gradients.js';
import { atelier } from './hamlets.js';
import { drawSprite, finishSprite, startSprite } from './sprites.js';

const plates = new Map();
export function stamp(paint, x = 0, y = 0, scale = 1) {
  let sprite = plates.get(paint);
  if (!sprite) {
    const paper = startSprite('brush');
    paper.scale(2, 2);
    paper.lineJoin = paper.lineCap = 'round';
    paint(paper, atelier(paper));
    plates.set(paint, (sprite = finishSprite()));
  }
  drawSprite(sprite, x, y, 0.5 * scale);
}
const shade = '#18344b',
  steel = '#357887',
  mint = '#9ff7df',
  honey = '#ffca69',
  cream = '#fff3b6',
  ember = '#eb5743';

// Hammerhead and haft sit on one axis, with the grip at the local origin.
function hammer(c, { line, tile, oval, block, ink }) {
  line(ink, 7, 0, 10, 0, -34);
  line('#9b4538', 4, 0, 10, 0, -34);
  line(honey, 1, -1, 9, -1, -30);
  oval(0, 10, 4, 3, ink);
  oval(0, 10, 2.8, 2, honey);
  tile('#6f3b56', [-16, -41, -11, -45, 10, -45, 16, -41, 16, -28, 10, -24, -10, -24, -16, -28]);
  tile('#bd7269', [-16, -41, -11, -45, 10, -45, 16, -41, 9, -38, -9, -38], ink, 1);
  block(-10, -38, 20, 13, '#493154');
  for (const s of [-1, 1]) {
    c.save();
    c.scale(s, 1);
    tile('#b66d43', [10, -44, 16, -42, 16, -28, 10, -25, 8, -29, 8, -39], ink, 1.3);
    line(honey, 2, 10, -41, 13, -40, 13, -32);
    line(cream, 1.4, 8, -39, 8, -36);
    c.restore();
  }
  tile(ember, [0, -41, 6, -33, 0, -25, -6, -33], honey, 1.5);
  tile(cream, [0, -38, 2, -33, 0, -29, -2, -33], null);
}
function heavy(c, { tile, oval, line, ink }) {
  tile('#742941', [-19, -27, 0, -35, 18, -29, 27, -4, 14, -9, 15, -3, -11, -8, -24, -4]);
  for (const s of [-1, 1]) {
    c.save();
    c.scale(s, 1);
    tile('#48314a', [3, -15, 14, -19, 18, -6, 23, -2, 22, 2, 6, 2, 7, -6]);
    line('#d78b57', 2, 8, -6, 16, -9);
    c.restore();
  }
  tile('#67405b', [-20, -30, -13, -43, 11, -42, 18, -30, 12, -12, -9, -10, -17, -15]);
  tile('#352b4e', [-13, -32, 0, -28, 15, -34, 11, -20, 1, -16, -10, -20]);
  line('#d98d60', 2, -11, -29, 0, -24, 12, -29);
  line('#413049', 5, -13, -15, 11, -16);
  tile('#d57b45', [0, -20, 5, -16, 1, -12, -4, -15]);
  for (const s of [-1, 1]) {
    c.save();
    c.scale(s, 1);
    tile('#cca067', [13, -42, 19, -52, 22, -38]);
    tile('#805266', [10, -41, 20, -44, 27, -37, 26, -29, 12, -31]);
    tile('#b67260', [13, -40, 20, -42, 26, -37, 17, -35], null);
    line(honey, 1.5, 12, -32, 24, -30, 26, -34);
    c.restore();
  }
  // A jagged visor with slits and two broken horns, the taller one catching the light.
  tile('#462c49', [-14, -47, -8, -55, 4, -56, 12, -50, 10, -34, -4, -26, -14, -34]);
  tile('#a25c59', [-14, -46, -8, -55, 4, -56, 12, -50, 9, -43, 0, -42, -4, -39, -9, -43, -15, -41]);
  line('#ffc087', 1.6, -13, -47, -7, -53, 3, -54);
  tile('#ee9258', [-7, -53, -5, -58, -2, -58, 0, -52, -3, -41], ink, 1);
  tile(ink, [-13, -41, -4, -37, 9, -43, 8, -38, -4, -33, -13, -37], null);
  line('#ff884b', 2.8, -11, -39, -6, -37);
  line('#ff884b', 2.8, -1, -37, 6, -40);
  line(cream, 1.4, -1, -37, 3, -39);
  line(cream, 1.4, -10, -39, -7, -38);
  tile('#d6b583', [8, -47, 17, -54, 19, -62, 22, -58, 20, -48, 12, -41]);
  tile('#d6b583', [-12, -45, -18, -50, -17, -55, -9, -49]);
  line('#cb8153', 1.6, -10, -34, -4, -29, 6, -35);
  tile('#66394c', [-15, -28, -21, -22, -19, -15, -12, -16, -10, -23]);
  oval(-16, -19, 2, 2, honey);
}
export function drawBrute(t, wind, stagger) {
  const { line, oval } = atelier(g);
  const lift = Math.sin(t * 3);
  g.save();
  g.rotate(stagger ? -0.26 : 0.1 * wind);
  stamp(heavy);
  const hit = 1 - wind,
    x = -18 + 36 * wind,
    y = -14 - 17 * wind + lift;
  line('#21192c', 13, 18, -30, x, y);
  line('#aa665e', 9, 18, -30, x, y);
  g.translate(x, y);
  g.rotate(-1.91 * hit + 0.14 * wind);
  stamp(hammer);
  light(g, 0, -34, 14 + wind * 10, '#ff592e84');
  oval(0, 0, 7, 6, '#21192c');
  oval(0, -0.6, 5, 4.4, '#955768');
  line(honey, 1.4, -4, -3, 3, -3);
  g.restore();
  if (stagger) {
    for (let i = 0; i < 3; i++) {
      const a = i * 2.094 + t * 4;
      const sx = -14 + 15 * Math.cos(a),
        sy = -62 + 4 * Math.sin(a);
      oval(sx, sy, 2.8, 2.8, '#68382e');
      oval(sx, sy, 2, 2, cream);
    }
  }
}
// Red fletching always picks out a member of the missing watch.
export function watchHelm(c, { tile, line, oval, ink }) {
  tile('#b23e56', [0, -12, 0, -17, 10, -24, 21, -22, 25, -16, 16, -19, 18, -15, 11, -17, 6, -11]);
  line('#ff8262', 1.6, 1, -15, 10, -22, 17, -22);
  tile(steel, [-13, -4, -10, -12, -2, -16, 8, -14, 13, -8, 13, 4, 8, 8, 8, 1, -9, 1, -10, 6, -14, 4]);
  tile('#66c2b4', [-11, -6, -8, -12, -2, -14, 3, -14, -3, -9, -3, -5], null);
  line(mint, 1.5, -10, -10, -6, -13, -3, -13);
  line(ink, 4, -3, -14, -4, -5);
  line(honey, 2.2, -3, -14, -4, -5);
  tile('#a56648', [-15, -5, -3, -8, 13, -6, 15, -2, -3, -3, -16, -1]);
  line(cream, 1.2, -13, -4, -3, -7, 11, -5);
  oval(-4, -5, 2.2, 2.3, ink);
  oval(-4, -5, 1.3, 1.4, mint);
}
function face(c, k) {
  const { tile, line, oval, ink } = k;
  tile('#b98f72', [-11, -5, 10, -4, 8, 5, 3, 10, -5, 9, -11, 4]);
  tile('#f7c789', [-10, 0, 5, -1, 4, 6, -5, 8, -9, 5], null);
  for (const s of [-1, 1]) {
    oval(s * 5 - 2, 2, 1.6, 2.1, ink);
    line(ink, 1, s * 6 - 2, 0, s * 3 - 2, 1);
  }
  line('#87433e', 1, -5, 6, -2, 5);
  watchHelm(c, k);
}
function cuirass(c, { tile, line, ink }) {
  tile(steel, [-11, -10, 9, -9, 11, 7, 4, 12, -10, 10, -13, 4]);
  tile(shade, [1, -8, 8, -9, 10, 8, 1, 10], null);
  line(honey, 1.6, -10, 0, -3, 5, 8, 0);
  tile('#7f4654', [-13, -9, -3, -2, 11, -8, 9, -3, -4, 1, -12, -4], ink, 1.2);
  tile(cream, [-4, -4, -1, -1, -4, 2, -7, -1], ink, 1);
  line(ink, 4.4, -10, 8, 7, 8);
  line('#aa704f', 2.4, -10, 7, 7, 7);
}
function shield(c, { tile, line, oval }) {
  tile('#aa6a3c', [-11, -9, 0, -13, 10, -9, 9, 6, 0, 13, -10, 5]);
  tile(shade, [-8, -7, 0, -10, 8, -7, 6, 4, 0, 10, -7, 4]);
  line(honey, 1.4, -10, -5, -10, -9, 0, -12, 8, -9);
  tile('#9ddfb6', [0, -6, 4, 0, 0, 6, -4, 0], null);
  oval(0, 0, 1.5, 2.3, '#226670');
}
function boot(c, { tile, line, ink }) {
  tile('#39425b', [-4, -7, 4, -9, 5, 1, -8, 1, -7, -3, -4, -4]);
  line(honey, 1.5, -4, -5, 3, -6);
  line(ink, 1, -6, -1, 2, -1);
}
function stride(t, s) {
  const { line, ink } = atelier(g);
  const x = s * (5 + 8 * Math.sin(t)),
    y = -2 - Math.max(0, s * 6 * Math.cos(t));
  line(ink, 8, s * 5, -15, x, y - 4);
  line('#996755', 5, s * 5, -15, x, y - 4);
  stamp(boot, x, y);
}
export function drawGuard(t, hurt, moving = false) {
  const { line, tile, ink, oval } = atelier(g);
  const breath = Math.sin(t * 3);
  g.save();
  if (hurt) {
    stamp(boot, -11, -2);
    tile(shade, [0, -10, 13, -8, 16, -1, 15, 1, -3, 0]);
    line(ink, 3.6, -16, -36, -20, 1);
    line(honey, 1.6, -16, -35, -20, 0);
    g.translate(-2, -14 + breath);
    g.rotate(-0.15);
  } else if (moving) {
    stride(t * 8, -1);
    stride(t * 8, 1);
    g.translate(0, -20 + Math.abs(Math.sin(t * 8)) * 2);
  } else {
    stamp(boot, -6, -2);
    stamp(boot, 7, -2);
    g.translate(0, -20 + breath * 0.7);
  }
  tile('#873c4c', [7, -10, 13, -7, 24 + breath * 3, 8, 14, 6, 16, 11, 6, 9], ink, 1.5);
  line('#f67455', 1.5, 13, -6, 20 + breath * 3, 5);
  stamp(cuirass);
  line(ink, 9, -8, -4, -16, 0);
  line(steel, 6, -8, -4, -16, 0);
  oval(-16, 0, 3.5, 3.5, ink);
  oval(-16, 0, 2.4, 2.4, '#f2ba81');
  if (hurt) {
    line('#822e4c', 4.7, -10, 3, 5, 6);
    line(ink, 9, 10, -3, 12, 4, 3, 6);
    line('#d9e0d6', 6, 10, -3, 12, 4, 3, 6);
    line('#a23c55', 2, 10, 2, 12, 4);
  } else stamp(shield, 11, 2);
  g.translate(-1, -11);
  g.rotate(hurt ? -0.17 + breath * 0.08 : -0.04);
  stamp(face);
  g.restore();
}
function mask(c, { tile, line, oval, ink }) {
  tile('#402349', [-15, 6, -13, -7, -5, -15, 4, -15, 12, -11, 18, -1, 15, -1, 16, 9, 4, 14, -7, 13]);
  tile('#793c57', [-14, -1, -11, -7, -3, -13, 6, -12, 10, -8, 5, -10, -5, -7], null);
  line('#ef8054', 1.45, -12, -5, -5, -12, 4, -13);
  tile('#1a1a34', [-13, 1, -6, -6, 3, -7, 9, 0, 5, 9, -4, 11, -12, 6]);
  line('#ab582f', 1.5, -13, 1, -6, -6, 3, -7, 8, -1);
  line(honey, 1, -11, 0, -6, -5);
  line('#ff9666', 2.4, -11, 1, -7, 2);
  line('#ff9666', 2.4, -4, 2, 3, 0);
  oval(-2, 1.4, 1.2, 1, cream);
  tile('#c13a3c', [-13, 5, -7, 4, 7, 5, 5, 10, -6, 14, -13, 8], ink, 1.2);
  line('#ff8560', 1.4, -11, 6, -4, 8, 3, 6);
}
export function drawCourier(t, alarm) {
  const { tile, line, oval, ink } = atelier(g);
  stride(t * 12, -1);
  stride(t * 12, 1);
  const toss = Math.cos(t * 12) * 3;
  g.save();
  g.translate(0, -17 + 2 * Math.abs(Math.sin(t * 12)));
  tile('#b62d48', [3, -5, 22, -5 + toss, 32, -11 + toss, 28, -3 + toss, 32, 1 + toss, 10, 0], ink, 1.4);
  line('#f87652', 1.4, 10, -3, 20, -3 + toss);
  tile('#623248', [-9, -9, 9, -7, 15, 6, 0, 10, -12, 6]);
  line('#db9c58', 2, -8, 4, 8, 5);
  line(ink, 8, -6, -5, -16, 4 + toss);
  line('#905768', 5, -6, -5, -16, 4 + toss);
  // The captured order or the stolen bell rope.
  g.save();
  g.translate(-12, 4 + toss);
  g.rotate(-0.24);
  if (alarm) {
    line(ink, 5, -6, 10, -8, -6, -2, -9, 7, -4, 6, 4, 1, 6, -7, -2, 2, -5, 9, 10);
    line('#fb644d', 2.6, -6, 10, -8, -6, -2, -9, 7, -4, 6, 4, 1, 6, -7, -2, 2, -5, 9, 10);
    oval(-5, 9, 3.4, 3.8, honey);
  } else {
    tile('#f7db9d', [-10, -6, 10, -6, 10, 6, -10, 6]);
    line('#ae6748', 1.5, -9, -5, -1, 1, 9, -5);
    oval(0, 1, 3, 3, '#a42535');
    oval(-1, 0, 1, 1, '#ff9468');
  }
  g.restore();
  line(ink, 8, 8, -6, 13, 2 + toss, 6, 4 + toss);
  line('#85455a', 5, 8, -6, 13, 2 + toss, 6, 4 + toss);
  stamp(mask, -5, -14);
  g.restore();
}
