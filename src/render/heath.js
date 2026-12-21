// Regional broadleaf, sapling, deadwood and rocky silhouettes for the tree and terrain caches.
import { brush } from './understory.js';
import { stillCanvas } from './canvas.js';
const ink = '#191527';
const leaves = [
  ['#242d2a', '#455323', '#8c9a36', '#c8c752', '#ffed8a'],
  ['#152a33', '#143d45', '#216358', '#3f9872', '#a0d885'],
  ['#18162b', '#2e2145', '#573465', '#8c5287', '#ee89b4'],
  ['#192d43', '#304762', '#5e859b', '#b3d0d8', '#fcfff9'],
  ['#30151d', '#612529', '#a43922', '#dd7326', '#ffbd4d'],
];
function crown(b, x, y, k, f, r, flowers = false) {
  const { at, p, dot, grad } = b;
  at(x, y, k, 0, () => {
    p(
      'M-47 3Q-59 -8 -43 -17Q-50 -31 -29 -34Q-22 -46 -10 -41C-2 -58 15 -45 18 -41Q38 -44 37 -27Q57 -22 50 -6Q56 2 42 8Q38 22 23 15Q17 32 -2 21Q-22 32 -28 15Q-41 18 -47 3Z',
      grad(-45, 20, f[2], f[1], f[0]),
      ink,
      3,
    );
    for (let i = 0; i < 40; i++) {
      const u = i * 2.4,
        d = Math.sqrt(i) * 6,
        dx = d * Math.sin(u),
        dy = -11 + d * Math.cos(u) * 0.69;
      const j = Math.min(4, Math.max(1, Math.round(1.25 - (dy + dx * 0.33) / 19 + r() * 0.53)));
      at(dx, dy, 0.48 + r() * 0.64, r() - 0.56, () => {
        p('M-13 2Q-8 -10 2 -7L5 -11L16 -3L9 -2L13 1L2 5L-6 4L-4 1', f[j]);
        p('M-13 2L-1 -1L8 3L1 5L-6 4L-4 1', f[Math.max(0, j - 1)]);
        if (j > 2) p('M-11 -1L-4 -7L3 -6L-3 -5', f[4]);
      });
      if (flowers && i % 4 === 0) {
        dot(dx - 3, dy + 5, 4.6, 5.7, '#b73539', 0.1, ink, 1.1);
        dot(dx - 4, dy + 3, 2, 2.5, '#ff9a48');
        dot(dx, dy - 1, 5, 2, f[4], -0.48);
      }
    }
  });
}
function oak(b, f, v, r) {
  const { g, p, l, dot, at } = b;
  const winter = f === leaves[3],
    apple = f === leaves[0] && v % 2;
  p(
    'M-43 0Q-24 -5 -15 -26L-23 -62L-17 -71L-11 -55L-8 -74L-15 -109L1 -134L14 -115L4 -83L16 -64L9 -35L19 -16L40 2L8 -5L-4 2L-3 -14L-19 2L-23 -4Z',
    winter ? '#594656' : '#613932',
    ink,
    3.2,
  );
  p('M-38 -1Q-19 -12 -15 -28L-20 -57L-12 -44L-6 -68L-10 -92L0 -98L3 -75L-5 -36L-19 -4L-20 -11Z', winter ? '#b9998f' : '#ad6f42');
  p('M-4 -12L4 -41L-4 -62L11 -65L6 -32L20 -10L6 -13', ink);
  l('M-26 -8Q-9 -22 -8 -48M-7 -51L-2 -76', winter ? '#f3d7c0' : '#dfa64f', 2.2);
  for (const side of [-1, 1]) {
    g.save();
    g.scale(side, 1);
    g.translate(0, side * 7);
    p(
      'M-3 -39Q18 -53 37 -74L37 -93L44 -102L49 -83L56 -84L69 -108L65 -71L40 -59L32 -51L4 -36',
      winter ? '#72606c' : '#654237',
      ink,
      3.1,
    );
    l('M4 -45L40 -69L43 -89', winter ? '#f6dbc8' : '#bf7940', 3.1);
    if (winter) p('M14 -56Q26 -80 39 -73L36 -66L29 -67L29 -59L24 -62L21 -56', '#fbf8ed');
    g.restore();
  }
  let spread = 5 * r();
  for (const [x, y, s] of [
    [-48 + spread, -89, 0.82],
    [50 - spread, -108, 0.8],
    [-29, -124, 0.91],
    [10, -139, 0.94],
    [14, -96, 0.77],
  ]) {
    crown(b, x, y, s, f, r, apple);
    if (winter) for (let j = -2; j <= 2; j++) dot(x + j * 11, y - 21 + j * j * 2, 14, 7, f[4], Math.sin(j * 0.94) * 0.5);
  }
}
function thorn(b, r, v) {
  const { at, g, p, l, dot, halo } = b;
  const f = leaves[2];
  p(
    'M-44 0L-16 -19L-3 -56L-20 -75L-11 -101L-23 -143L0 -110L0 -84L18 -66L8 -33L14 -24L10 -16L43 1L10 -6L-4 -2L-3 -17L-25 1Z',
    '#3d2949',
    ink,
    3,
  );
  p('M-39 -1L-14 -17L-2 -55L-19 -78L-12 -102L-18 -133L-7 -101L-9 -83L7 -57L-10 -14', '#90588a');
  p('M-24 -91L-45 -126L-44 -145L-53 -154L-52 -133L-76 -145L-49 -121L-28 -86L-15 -75L-13 -91L-18 -111', '#463353', ink, 3);
  for (const s of [-1, 1]) {
    g.save();
    g.scale(s, 1);
    g.translate(0, s === 1 ? -26 : 0);
    p(
      'M0 -44Q28 -53 38 -68L40 -87L53 -99L49 -76L68 -87L84 -115L78 -84L66 -77L87 -79L54 -65L34 -53L21 -37L5 -30Z',
      '#462d51',
      ink,
      3,
    );
    l('M5 -44L36 -61L45 -72L77 -85', '#95638c', 2.5);
    for (let i = 0; i < 7; i++) {
      const x = 40 + 5 * i,
        y = -57 - i * 3,
        h = 10 + r() * 27;
      l('M' + x + ' ' + y + 'l-2 ' + h, ink, 1.7);
      if (i % 2 === 0) dot(x - 2, y + h, 2, 4 + i * 0.2, f[4], 0.3);
    }
    g.restore();
  }
  l('M-7 -75L-2 -62L-12 -28M6 -26L1 -17L22 -5', '#bd75bd', 1.7);
  dot(-2, -28, 4, 7, '#db89d6', 0.27);
  halo(-1, -30, 21, '#f579dd');
  if (v % 2 === 0) crown(b, 30, -133, 0.68, f, r);
  crown(b, -19, -146, 0.78, f, r);
}
function cypress(b, v, r) {
  const { at, p, l, g } = b;
  const f = leaves[1];
  p('M-48 1Q-21 -8 -15 -45L-11 -141L5 -150L10 -48L30 -12L41 0L9 -11L0 -26L4 -2L-11 -13L-13 -4L-23 -9Z', '#593c37', ink, 3);
  p('M-42 0L-22 -14L-10 -52L-7 -103L-2 -56L-13 -21L-20 -7L-25 -11', '#b37640');
  for (let j = 0; j < 6; j++) {
    const s = j % 2 ? 1 : -1;
    g.save();
    g.scale(s, 1);
    g.translate(0, -30 - j * 16);
    const reach = 57 + v - j * 6 + 8 * r();
    p('M-3 -1L11 -22L' + reach + ' -37L' + (reach + 4) + ' -20L23 -16L0 0', '#754430', ink, 3);
    for (let k = 0; k < 6; k++)
      at(reach - k * 4, -30, 0.52 + r() * Math.min(0.63, 0.33 + 0.2 * j), 0, () => {
        p('M-8 0Q-10 21 -2 65L2 43L8 54L10 27L16 34L15 1', f[1], ink, 2);
        p('M-5 8L-3 53L1 28L6 45L10 10', f[2]);
        l('M-3 16L0 31', f[3], 1.4);
      });
    crown(b, reach - 11, -31, 0.63, f, r);
    g.restore();
  }
  crown(b, -5, -144, 0.91, f, r);
}
export function species(g, id, v, r) {
  const b = brush(g);
  if (id === 16) cypress(b, v, r);
  else if (id === 17) thorn(b, r, v);
  else oak(b, leaves[id - 15] || leaves[0], v, r);
}
// Each cluster fills the same collision footprint, with its accents on the sunlit edge.
const rocks = {
  forest: ['#182531', '#304549', '#567069', '#809592', '#a7c276'],
  pale: ['#223048', '#344466', '#6787a5', '#bdd6e6', '#fdfff9'],
  plains: ['#252430', '#5e5354', '#88796d', '#bea879', '#c2cb63'],
  shadow: ['#1c182f', '#322948', '#524072', '#8c6393', '#d685e2'],
  cinder: ['#271321', '#472439', '#754349', '#b36b56', '#ff963d'],
  glass: ['#3b2031', '#784246', '#a86959', '#da9f72', '#fcd48c'],
  spore: ['#102235', '#1a4151', '#256165', '#57a07d', '#aeffbb'],
};
const aliases = {
  march: 'shadow',
  abyss: 'pale',
  isle: 'plains',
  ashfall: 'cinder',
  glade: 'forest',
  claw: 'glass',
  cairn: 'pale',
};
const forms = [
  [
    [9, -8, 0.92],
    [-29, 7, 0.56],
    [35, 13, 0.42],
  ],
  [
    [18, -3, 0.76],
    [-17, 4, 0.82],
    [3, 18, 0.4],
  ],
  [
    [-15, -6, 0.92],
    [32, 4, 0.6],
    [-8, 17, 0.31],
  ],
  [
    [-18, -12, 0.63],
    [24, -13, 0.66],
    [-25, 15, 0.51],
    [12, 7, 0.72],
  ],
];
const rockCache = new Map();
function cluster(f, index) {
  const c = stillCanvas(240, 200);
  const g = c.getContext('2d');
  g.translate(120, 114);
  g.scale(2, 2);
  const { p, l, at, dot } = brush(g);
  if(index>=4){
    // A split slate ridge, a low shelf, and a broken standing stone.
    const silhouettes=[
      ['M-46 4L-21 -39L1 -46L-7 -18L21 -30L44 11L9 22L-22 20Z','M-46 4L-21 -39L1 -46L-18 -11L-29 4L-26 18Z','M-6 -17L21 -30L5 -4L-12 6Z'],
      ['M-51 1L-41 -24L-7 -34L37 -20L49 5L19 24L-25 19Z','M-45 -13L-6 -33L32 -20L14 -5L-23 1Z','M-37 -21L-6 -33L20 -25L-10 -19Z'],
      ['M-37 12L-28 -44L-4 -52L12 -36L6 -4L30 -19L47 12L13 21L-12 14Z','M-36 10L-27 -42L-5 -50L-15 -17L-13 12Z','M8 0L29 -17L13 7L1 12Z'],
    ][index-4];
    p(silhouettes[0],f[1],f[0],3);
    p(silhouettes[1],f[2]);p(silhouettes[2],f[3]);
    l('M-9 -12L-17 4L-14 11L-18 16',f[0],2);
    for(let j=-2;j<=1;j++)dot(9*j+12,15-2*j*j,5,2.5,f[4],-.1);
    return c;
  }
  for (const [x, y, s] of forms[index])
    at(x, y, s, 0, () => {
      p('M-39 0L-24 -31L-2 -41L26 -32L40 -9L35 10L16 18L-17 17L-33 9Z', f[1], f[0], 3);
      p('M-38 -1L-24 -31L-3 -39L19 -33L9 -23L-7 -17L-16 8L-32 7Z', f[2]);
      p('M-27 -24L-23 -30L-5 -39L21 -32L10 -24L-7 -20Z', f[3]);
      p('M11 -22L25 -31L37 -8L24 -12L15 -7L2 -12Z', f[2]);
      p('M-31 7L-11 11L10 8L23 1L31 -7L34 8L17 16L-17 16Z', f[0]);
      l('M-13 -6L-2 -14L-4 -22L9 -28', f[1], 2.2);
      if (f === rocks.pale)
        p(
          'M-34 -11Q-28 -35 -6 -43L8 -40L18 -43L28 -31L35 -14L24 -18L15 -14L16 -21L2 -16L-3 -11L-7 -17L-12 -16L-20 -11L-22 -17Z',
          f[4],
        );
      else if (f === rocks.cinder || f === rocks.shadow) l('M-29 0L-19 -13L-25 -20L-2 -34M-13 -25L-8 -22', f[4], 2.7);
      else for (let i = -2; i <= 2; i++) dot(7 * i - 5, -31 + 0.85 * i * i, 7, 4, f[4], -0.13);
    });
  return c;
}
export function boulder(g, x, y, r, id, n) {
  const kind = aliases[id] || id,
    variant = Math.floor(n * 7) % 7,
    key = kind + variant;
  let art = rockCache.get(key);
  if (!art) {
    art = cluster(rocks[kind] || rocks.forest, variant);
    rockCache.set(key, art);
  }
  g.drawImage(art, x - r * 1.3, y - r * 1.3, r * 2.6, r * 2.17);
}
