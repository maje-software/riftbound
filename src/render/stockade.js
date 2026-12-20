// Enemy outposts: an open, trampled fighting yard, five local building traditions and wind-tossed standards.
import { state } from '../core/state.js';
import { ctx, stillCanvas } from './canvas.js';
import { glow, shade } from './landscape.js';
import { brush } from './understory.js';

const ink = '#171524',
  brass = '#d59444',
  bone = '#ffe1a1';
const clans = {
  // Dark folds, dyed cloth, sunlit folds, binding, ground, coals, flame.
  timber: ['#45172a', '#a73132', '#ec7250', '#ffc669', '#755335', '#fa4927', '#ffa32d'],
  cinder: ['#25172b', '#593040', '#bf4232', '#ffa23d', '#562627', '#f83116', '#ff7e14'],
  frost: ['#17223f', '#285578', '#59aac1', '#e2fff9', '#647185', '#27a5ff', '#81f5ff'],
  gloom: ['#231431', '#4f2a64', '#994da3', '#efd187', '#302136', '#a23eff', '#e680ff'],
  tide: ['#103044', '#176164', '#52ae95', '#ffdb89', '#7e684e', '#ef4e23', '#ffbd45'],
};
const tiles = new Map();

function clearing(b, colours, offset) {
  const { g, dot, l, p } = b;
  const dirt = colours[4];
  g.save();
  g.scale(1, 0.76);
  const r = g.createRadialGradient(0, 0, 25, 0, 0, 167);
  r.addColorStop(0, dirt + 'bb');
  r.addColorStop(0.69, dirt + '9c');
  r.addColorStop(1, dirt + '00');
  dot(0, 0, 168, 168, r);
  g.restore();
  l('M-53 126Q-33 48 77 -63M-30 130Q-13 56 84 -49', '#29132125', 5);
  l('M-76 -55Q-141 10 -34 72M98 43Q124 2 87 -35', '#27162540', 5);
  let seed = 91 + offset;
  const rand = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
  for (let j = 0; j < 134; j++) {
    const a = rand() * 6.283,
      d = 42 + rand() * 112,
      x = d * Math.cos(a),
      y = 0.76 * d * Math.sin(a);
    if (j % 8) {
      dot(x, y, 1 + rand() * 9, 0.5 + rand() * 2, j % 4 ? '#2a152d32' : '#fdd29232', rand() - 0.5);
    } else {
      b.at(x, y, 0.43 + rand() * 0.76, rand() - 0.5, () => {
        p('M-7 2L-5 -3L0 -5L6 -3L8 2L0 4Z', '#342333a0');
        p('M-6 0L-5 -3L0 -5L5 -3L1 0Z', '#cfb69190');
      });
    }
  }
}
function beam(b, path, w = 7) {
  b.l(path, ink, w + 3);
  b.l(path, '#683934', w);
  b.l(path, '#b67143', w * 0.44);
}
function stake(b, style, i) {
  const { p, l, grad } = b;
  const wood = style === 'timber' || style === 'tide';
  p(
    'M-6 2L-7 -35L0 -49L6 -35L7 1L1 4Z',
    wood ? grad(-44, 5, '#be734b', '#77412e', '#422336') : grad(-44, 1, '#687387', '#383546', '#29202f'),
    ink,
    2,
  );
  p('M0 -48L6 -35L7 1L1 4L-2 -20Z', '#180f2480');
  p('M-6 -35L0 -48L2 -40L-2 -32Z', wood ? '#f1b574' : '#a0baca');
  l('M-5 -32L-4 -10M-1 -24L-1 -20', wood ? '#da8c52' : '#8796ad', 1.3);
  if (style === 'frost') p('M-7 -33L0 -49L6 -34L1 -36L-5 -23L-3 -36Z', '#e4fcff');
  if (i % 3 === 0) l('M-6 -19L6 -21M-6 -15L5 -17', brass, 2);
}
function barricade(b, style, n) {
  shade(0, 0, 7 * n, 10, b.g);
  const first = -6 * (n - 1);
  for (let j = 0; j < n; j++) {
    b.at(first + j * 12, 0, 0.7 + 0.16 * ((j * 7) % 3), Math.sin(4 * j) * 0.15, () => stake(b, style, j));
  }
  beam(b, 'M' + (first - 6) + ' -10L' + (6 - first) + ' -14', 5);
  for (const x of [first, -first]) {
    b.l('M' + (x - 3) + ' -16l6 9m0 -10l-6 10', bone, 1.6);
  }
}
function shield(b, c) {
  const { p, l, grad, dot } = b;
  p('M-13 -11L0 -17L13 -11L11 0Q9 9 0 15Q-11 7 -12 0Z', grad(-17, 12, c[2], c[1], c[0]), ink, 3);
  l('M-11 -10L0 -14L11 -10L9 1Q8 7 0 12Q-9 5 -10 -1Z', c[3], 1.6);
  p('M0 -10L6 -3L0 8L-6 -3Z', c[3]);
  dot(0, -3, 2.7, 2.7, ink);
}
// Each roof has its own profile. Its ridge points towards the wind.
function roof(b, style, c) {
  const { p, l, grad } = b;
  if (style === 'gloom') {
    p(
      'M-47 -10Q-38 -6 -35 -36L-29 -20L-9 -31L1 -55L8 -29L26 -17L38 -39L37 -15L48 -6L38 1L-37 2Z',
      grad(-38, -3, c[2], c[0]),
      ink,
      3,
    );
    p('M-32 -5L-10 -31L1 -55L-3 -28L-13 -6L-23 -2M31 -7L38 -37L28 -18Z', c[2]);
    l('M-41 -8L-28 -3L-9 -9L1 -26L10 -9L32 -3L40 -7', c[3], 2);
    p('M0 -20L8 -9L0 1L-8 -9Z', c[5], ink, 2);
    p('M0 -17L2 -9L0 -5L-3 -9Z', '#fff3d8');
    return;
  }
  if (style === 'cinder') {
    p(
      'M-46 2L-44 -24L-34 -28L-30 -15L-21 -17L-20 -31L-9 -33L-8 -19L7 -19L8 -33L20 -32L21 -16L31 -15L32 -26L43 -23L45 2Z',
      grad(-30, 2, '#777587', '#38394a', '#1e1928'),
      ink,
      3,
    );
    l('M-43 -22L-36 -25M-18 -28L-11 -30M10 -30L17 -29M35 -23L42 -21', '#cbab8a', 2);
    for (const x of [-29, 0, 29]) {
      b.at(x, 0, 1, 0, () => p('M-5 -4L1 -17L6 -4Z', '#ff722d', ink, 2));
    }
    return;
  }
  const sail = style === 'tide';
  if (sail) {
    beam(b, 'M-32 -3L-19 -44M32 0L37 -40', 3);
    l('M-34 -22Q-6 -70 36 -36L49 -5', bone, 1.2);
  }
  const shape = sail
    ? 'M-48 -11Q-14 -5 -20 -45Q13 -28 36 -39Q31 -19 48 -3L31 3L-39 6Z'
    : 'M-48 -2Q-18 -14 -7 -37L12 -32Q18 -14 47 -5L34 3L-36 4Z';
  p(shape, grad(-35, 3, c[2], c[1], c[0]), ink, 3);
  if (sail) {
    p('M-12 -41Q-4 -16 -26 3L-10 -1Q2 -13 2 -37M16 -34L11 -3L26 -6L27 -35Z', '#ffe6bdac');
    l('M-43 -8Q-4 1 43 -5', c[3], 2);
  } else {
    p('M-42 -3Q-16 -14 -7 -35L-4 -32L-22 -6L-5 -12L-5 -28L2 -3Z', c[2]);
    l('M-34 -9L-9 -18L25 -12M-14 -14L-1 -29L10 -29', c[0], 1.5);
    if (style === 'frost')
      p(
        'M-47 -3Q-25 -8 -7 -38L13 -34Q20 -16 44 -7L23 -12L17 -4L9 -20L-1 -23L-4 -16L-8 -21L-23 -7Z M-43 -1L-36 10L-35 1L-28 8L-26 0Z',
        c[3],
      );
  }
  l('M-41 1Q-8 6 39 -1', c[3], 2.4);
}
// The far corner stays above the combat ring, with buttresses stepped out to the sides.
function apse(b, style, c) {
  const { p, l, grad, at, dot } = b;
  if (style === 'tide') {
    beam(b, 'M-30 -30L-51 -119', 4);
    beam(b, 'M-63 -92L-20 -102', 3);
    p(
      'M-63 -92L-25 -100Q-32 -76 -19 -53L-58 -49Q-66 -67 -63 -92Z',
      grad(-99, -42, '#fff5c9', '#d0a16b', '#714033'),
      ink,
      2,
    );
    p('M-51 -94Q-58 -67 -51 -50L-40 -51Q-48 -66 -40 -96Z', c[1]);
    l('M-64 -88L-22 -96M-59 -56L-20 -59', c[1], 3);
    l('M-64 -92L-44 -12L-3 -81', ink, 1.5);
  }
  for (const side of [-1, 1]) {
    b.g.save();
    b.g.scale(side, 1);
    if (style === 'frost' || style === 'gloom') {
      p('M20 -17L49 -23L57 -84L43 -67L42 -96L30 -72Z', grad(-83, -18, c[2], c[0], ink), ink, 2.4);
      p('M44 -61L56 -82L46 -48L47 -60L39 -28Z M41 -94L30 -69L33 -48Z', style === 'frost' ? c[3] : c[2]);
      p('M23 -85Q48 -81 51 -128Q55 -81 31 -75Z', grad(-130, -72, bone, brass, c[0]), ink, 2);
    }
    p('M24 2L44 7L53 -4L42 -26L29 -32L22 -21Z', grad(-32, 4, '#858595', '#464354', '#2a2432'), ink, 2);
    p('M23 -21L30 -31L42 -26L38 -19L32 -23L29 -15Z', '#ada399');
    l('M24 -13L38 -10L46 -14M38 -11L43 6', ink, 1.7);
    if (style === 'cinder') {
      p('M26 -30L35 -86L52 -96L47 -38L36 -24Z', grad(-96, -28, '#7c6c6f', '#3b3041', '#221c2b'), ink);
      l('M40 -77L36 -47L41 -51L39 -36', c[5], 3);
      p('M29 -48L32 -70L39 -89L47 -92L41 -85Z', '#dc9b73');
    } else if (style !== 'tide') {
      at(31, -43, 1, 0, () => {
        l('M0 -10Q2 -4 10 -2V5', ink);
        p('M4 3L10 -2L16 3L14 15L10 20L5 15Z', c[5], ink, 2);
        p('M6 5H14L13 13L9 15Z', bone);
        dot(10, 5, 6, 2, ink);
        b.halo(10, 10, 16, c[6]);
      });
    }
    b.g.restore();
  }
}
function tower(b, style, c) {
  const { p, l, dot, at, grad } = b;
  shade(0, 2, 56, 15, b.g);
  apse(b, style, c);
  p('M-30 0L-25 -60L28 -60L31 -3L2 5Z', grad(-53, 5, '#302132', '#1a1722'), ink);
  for (const side of [-1, 1]) {
    at(side * 26, 1, 1, 0.08 * side, () => {
      beam(b, 'M0 0V-91', 11);
      l('M-4 -11L5 -12M-4 -45L4 -45M-4 -84L4 -84', brass, 3);
    });
  }
  beam(b, 'M-20 -8L21 -43M-21 -43L19 -6', 6);
  beam(b, 'M-36 -53H36M-39 -84H39', 10);
  for (const x of [-18, 17]) {
    p('M' + x + ' -60v-14l6 -6l3 19Z', c[6]);
    dot(x + 4, -67, 2, 6, bone);
  }
  p('M-15 -53L15 -53L13 -20L4 -23L-4 -12L-13 -19Z', grad(-46, -15, c[1], c[0]), ink, 2);
  at(0, -39, 1, 0, () => shield(b, c));
  for (const x of [-32, -23, 22, 31]) dot(x, -53, 1.6, 1.6, bone);
  at(0, -85, 1, 0, () => roof(b, style, c));
}
function leanTo(b, style, c) {
  const { p, l, grad } = b;
  shade(0, 0, 57, 13, b.g);
  l('M-62 -2L-13 -66L26 -53L59 -1', ink, 3);
  l('M-62 -2L-13 -66L26 -53L59 -1', bone, 1.2);
  p('M-53 -4Q-24 -30 -13 -66L22 -56Q24 -29 53 -7L6 7L-8 0Z', grad(-63, 5, c[2], c[1], c[0]), ink, 3);
  p('M-13 -65Q-7 -23 18 4L-51 -5Q-18 -41 -13 -65Z', c[2], ink, 2);
  p('M-13 -47L8 3L-36 -2Z', ink);
  p('M-11 -46L7 2L-4 1Z', c[0]);
  l('M-51 -8L-34 -6M11 1L50 -10M-11 -63L21 -56', c[3], 2);
  p('M-6 -60L12 -55L28 -10L23 -16L18 -8L8 -32Z', c[0] + '8c');
  l('M10 -57Q12 -43 32 -13', c[3], 1.6);
  beam(b, 'M-15 -60L-8 -74M-12 -64L-22 -74', 3);
  if (style === 'frost')
    p('M-48 -11Q-25 -31 -13 -65L23 -56L27 -34L17 -46L13 -42L10 -53L-11 -59L-19 -42L-22 -46Z', c[3]);
  if (style === 'gloom') {
    p('M-15 -61Q12 -79 5 -96Q22 -74 -4 -55Q-45 -60 -41 -86Q-34 -61 -15 -61Z', grad(-96, -58, bone, '#c38761'), ink, 2);
    p('M-24 -66L-16 -73L-4 -68L-8 -53L-17 -48L-21 -55Z', bone, ink, 2);
    p('M-21 -62L-15 -59L-18 -56Z M-9 -62L-14 -60L-11 -56Z', ink);
  }
  if (style === 'tide') {
    p('M-9 -62Q-5 -38 17 1L26 -2Q8 -31 2 -59M16 -57L33 -6L41 -9L22 -56Z', '#ffe7bfad');
    l('M-14 -66Q-6 -94 19 -74Q35 -64 43 -75', ink, 2);
  }
  if (style === 'cinder') {
    p(
      'M-49 -7L-46 -40L-38 -34L-34 -16L-25 -40L-35 -8Z M33 -19L29 -44L41 -33L46 -15Z',
      grad(-42, -8, '#5f4350', '#271831'),
      ink,
      2,
    );
    l('M-45 -35L-40 -19M34 -38L39 -25', c[5], 2);
  }
  b.at(39, -6, 0.88, 0.12, () => shield(b, c));
}
function supplies(b, c) {
  const { dot, p, l, grad } = b;
  shade(0, 0, 29, 9, b.g);
  for (const x of [-13, 7])
    b.at(x, x > 0 ? 3 : -3, x > 0 ? 0.8 : 1, 0.02, () => {
      p('M-10 -22Q-15 -12 -10 0Q0 7 10 0Q15 -13 10 -22Z', grad(-24, 3, '#bb7040', '#4f2926'), ink, 2.5);
      l('M-6 -21Q-9 -12 -6 0M3 -22Q6 -10 3 2', '#371f29', 1.4);
      l('M-11 -16Q0 -11 11 -16M-10 -5Q0 0 10 -5', '#a8a595', 2);
      dot(0, -22, 10, 4, '#b1774b', 0, ink);
      l('M-7 -22L5 -23', bone, 1.3);
    });
  b.at(17, -8, 0.72, 0.35, () => shield(b, c));
}
function hearth(b, c) {
  const { p, l, dot } = b;
  shade(0, 1, 23, 8, b.g);
  beam(b, 'M-10 0L6 -21M11 -1L-5 -22M0 1V-19', 4);
  p('M-15 -25L15 -25L9 -13L-8 -13Z', '#4c3742', ink, 2);
  l('M-13 -23H13M-5 -18H6', brass, 2);
  dot(0, -25, 15, 4, ink);
  for (let i = -1; i <= 1; i++) dot(i * 7, -25, 3, 1.5, '#765052');
}
function tile(style, fort, offset) {
  const key = style + Number(fort) + offset;
  if (tiles.has(key)) return tiles.get(key);
  const c = clans[style],
    image = stillCanvas(552, 630),
    g = image.getContext('2d');
  g.scale(1.5, 1.5);
  g.translate(184, 276);
  const b = brush(g),
    { at, l, p } = b;
  clearing(b, c, offset);
  const flagX = offset ? 111 : 73,
    flagY = offset ? -79 : -101;
  at(flagX, flagY, 1, 0, () => {
    shade(0, 1, 18, 6, g);
    beam(b, 'M0 1V-96', 4.5);
    p('M-6 -92L0 -109L6 -92L0 -87Z', c[3], ink, 2);
    l('M-4 -86H4M-4 -62H4M-4 -6H4', brass, 3);
  });
  if (fort) {
    at(offset ? -58 : -34, -101, 1, -0.19, () => {
      for (let n = 0; n < 6; n++) {
        at(Math.sin(n) * 4, n * 7, 1 - n * 0.04, 0.055 * Math.cos(n * 3), () => {
          p('M-30 -1L23 -2L31 2L27 4L-27 5Z', n % 2 ? '#72432ecc' : '#875736ca', '#351f20bb', 1.5);
          l('M-27 0L-8 0M3 -1L21 -1', '#d89e65ae', 1.1);
          b.dot(17, 2, 1, 1, ink);
        });
      }
    });
    at(offset ? -124 : -106, -60, 0.82, 0.56, () => barricade(b, style, 6));
    at(offset ? 107 : 131, -61, 0.73, -0.62, () => barricade(b, style, 4));
    at(offset ? 27 : 10, -111, 1, offset ? 0.1 : -0.06, () => barricade(b, style, offset ? 5 : 6));
    at(-128, 3, 0.89, -0.46, () => barricade(b, style, 4));
    at(offset ? -65 : -39, -102, 1, 0, () => tower(b, style, c));
  } else {
    at(offset ? -54 : -36, -96, 1, 0, () => leanTo(b, style, c));
    at(-133, -18, 0.82, -0.29, () => barricade(b, style, 3));
  }
  if (offset) at(-86, 76, 0.74, 0.28, () => barricade(b, style, 4));
  if (fort || !offset) at(119, 47, 0.9, -0.28, () => barricade(b, style, 4));
  at(offset ? -135 : -111, offset ? 35 : 64, 1, 0, () => supplies(b, c));
  at(offset ? 54 : 112, offset ? -106 : -56, 1, 0, () => supplies(b, c));
  const fireX = offset ? 141 : 70,
    fireY = offset ? -21 : 108;
  at(fireX, fireY, 1, 0, () => hearth(b, c));
  if (fort) {
    at(offset ? 71 : -54, 94, 0.68, offset ? -0.27 : 0.23, () => barricade(b, style, 5));
  }
  const tile = { image, flagX, flagY, fireX, fireY };
  tiles.set(key, tile);
  return tile;
}
function pennant(c, t) {
  const a = 3 * Math.sin(t * 4),
    d = 6 * Math.sin(t * 4 - 2);
  ctx.beginPath();
  ctx.moveTo(2, 0);
  ctx.bezierCurveTo(18, a - 8, 23, d + 6, 43, d);
  ctx.lineTo(32, d + 11);
  ctx.lineTo(41, d + 19);
  ctx.lineTo(29, d + 17);
  ctx.lineTo(32, d + 23);
  ctx.bezierCurveTo(24, d + 25, 17, a + 17, 2, 23);
  ctx.closePath();
  ctx.fillStyle = c[1];
  ctx.fill();
  ctx.strokeStyle = ink;
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(2, 2);
  ctx.bezierCurveTo(18, a - 6, 23, d + 8, 37, d + 3);
  ctx.strokeStyle = c[2];
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(14, a + 3);
  ctx.lineTo(23, 10 + a);
  ctx.lineTo(14, 18 + a);
  ctx.lineTo(7, 11 + a);
  ctx.closePath();
  ctx.strokeStyle = c[3];
  ctx.stroke();
}
function coals(c, t) {
  glow(0, -3, 57, c[5], 0.53 + Math.sin(t * 9) * 0.08);
  for (let i = 0; i < 3; i++) {
    const h = 31 - i * 9 + 4 * Math.sin(t * 11 + i * 4),
      w = 11 - i * 3,
      k = 7 * Math.cos(t * 6 + i);
    ctx.beginPath();
    ctx.moveTo(-w, 0);
    ctx.bezierCurveTo(-w - 1, -12, k + 4, -h * 0.7, k, -h);
    ctx.bezierCurveTo(k + 10, -h * 0.6, w, -12, w, 0);
    ctx.quadraticCurveTo(0, 6, -w, 0);
    ctx.fillStyle = i === 2 ? '#fff9c2' : c[5 + i];
    ctx.fill();
  }
  for (let i = 0; i < 6; i++) {
    const v = (t * 0.7 + i * 0.193) % 1;
    ctx.fillStyle = i % 2 ? c[6] : bone;
    ctx.fillRect(v * 16 + Math.sin(6 * v + i) * 8, -12 - v * 39, 1.5 * (1 - v), 3 * (1 - v));
  }
}
export function drawStockade(camp) {
  const { x, y, style, id, fort, cleared } = camp;
  const { image, flagX, flagY, fireX, fireY } = tile(style, fort, (id >> 1) & 1);
  const t = state.time + id * 0.61,
    c = clans[style];
  ctx.save();
  ctx.translate(x, y);
  if (id & 1) ctx.scale(-1, 1);
  ctx.drawImage(image, -184, -276, 368, 420);
  if (!cleared) {
    ctx.save();
    ctx.translate(flagX, flagY - 85);
    pennant(c, t);
    ctx.restore();
    ctx.translate(fireX, fireY - 26);
    coals(c, t);
  }
  ctx.restore();
}
