// Extra site silhouettes. All the paths are drawn into the wilderness atlas at bake time.
import { brush } from './understory.js';

const ink = '#1b172a',
  brass = '#cf8e49',
  gold = '#ffe190',
  ivory = '#fff3cb';
const cold = ['#24263f', '#405371', '#7ca2b7', '#d9f6ff'];
const wild = ['#202b2d', '#31624a', '#7baa40', '#e3d351'];
const marsh = ['#152337', '#175353', '#32a384', '#b8ed94'];
const dark = ['#20172d', '#543153', '#aa4360', '#ff8091'];
const rust = ['#341a2b', '#6e3336', '#be6333', '#ffc156'];
const violet = ['#1b1533', '#3a3161', '#8563ab', '#ceb4ff'];
const sands = ['#382637', '#91553b', '#d59854', '#ffe397'];
const districts = {
  plains: [wild, cart, hives, hay],
  forest: [wild, stump, cart, bracken],
  glade: [wild, hives, stump, bracken],
  claw: [marsh, fishrack, canoe, bracken],
  spore: [marsh, bracken, stump, lantern],
  isle: [sands, canoe, fishrack, lantern],
  pale: [cold, stump, cairn, sled],
  cairn: [cold, sled, lantern, geode],
  glass: [sands, arch, orrery, cairn],
  march: [violet, arch, lantern, geode],
  abyss: [dark, geode, effigy, ribcage],
  shadow: [violet, effigy, ribcage, lantern],
  ashfall: [rust, cairn, furnace, effigy],
  cinder: [rust, geode, furnace, arch],
};
export function trailPiece(g, id, i) {
  const [f, ...shapes] = districts[id] ?? districts.forest;
  const b = brush(g);
  b.dot(1, 1, 58, 12, '#0c0b2159');
  b.dot(0, 2, 39, 7, '#08091b6f');
  shapes[i](b, f);
}

function cart({ p, l, dot, at }, f) {
  p('M-64 -56L40 -48L29 -13L-47 -18Z', '#89472d', ink, 4);
  p('M-62 -54Q-59 -107 -25 -105L32 -94Q61 -91 46 -47L29 -32L-40 -36Z', '#d2a769', ink, 3);
  p('M-60 -61Q-55 -103 -24 -101L25 -93Q4 -81 8 -54L-30 -56Z', ivory);
  p('M15 -43Q14 -88 33 -87Q57 -84 45 -45L44 -38Z', '#482732', ink, 3);
  l('M-38 -103Q-57 -93 -48 -44M-6 -98Q-27 -88 -20 -40M26 -93Q6 -83 9 -39', '#744930', 4);
  p('M-70 -49L41 -41L36 -32L-66 -38Z', '#b96e35', ink, 3);
  l('M27 -25L82 -6M4 -21L63 3', ink, 7);
  l('M27 -26L82 -7M4 -22L63 2', brass, 3);
  at(-26, -19, 1, 0, () => {
    dot(0, 0, 25, 24, '#443039', 0, ink, 3);
    dot(0, 0, 20, 19, null, 0, brass, 4);
    for (let i = 0; i < 8; i++) at(0, 0, 1, (i * Math.PI) / 4, () => l('M0 0V-18', brass, 3));
    dot(0, 0, 6, 6, gold, 0, ink, 2);
  });
  p('M-63 -68L-13 -63L-14 -39L-37 -28L-60 -42Z', f[1], ink);
  p('M-44 -52L-37 -60L-30 -50L-38 -40Z', gold);
}
function hives({ at, dot, p, l }) {
  for (const [x, y, h] of [
    [17, -17, 1],
    [-29, 0, 0.82],
    [44, 4, 0.63],
  ])
    at(x, y, h, 0, () => {
      p('M-31 0Q-32 -66 0 -65Q31 -66 31 0Z', '#9a5323', ink, 3);
      for (let i = 0; i < 6; i++) dot(0, -6 - i * 10, 30 - i * i * 0.55, 6.6, i < 2 ? '#ca7437' : '#eca239', 0, '#6d3c31', 2);
      for (let i = 0; i < 5; i++) l('M-20 -' + (i * 10 + 8) + 'l11 -1', gold, 2);
      dot(5, -13, 8, 10, ink);
    });
}
function hay({ p, l, dot, at }) {
  for (const [x, y, k] of [
    [-22, -7, 1],
    [25, 1, 0.79],
  ])
    at(x, y, k, 0, () => {
      p('M-35 0Q-19 -23 -18 -47L-25 -81L-9 -72L-8 -94L2 -82L21 -90L15 -46L34 -3L17 -6L9 2L-5 -4L-21 4Z', '#af622e', ink, 3);
      for (let n = -3; n <= 3; n++)
        l('M' + n * 7 + ' -6 Q' + n * 2 + ' -41 ' + n * 5 + ' ' + (-72 - (n % 3) * 3), n % 2 ? gold : brass, 3);
      p('M-23 -51L20 -47L18 -36L-22 -40Z', '#6e402b', ink, 2);
      dot(5, -43, 5, 5, gold, 0, '#5d352b', 2);
    });
}
function stump({ p, l, dot, at }, f) {
  p('M-67 0L-33 -27L-29 -69L1 -73L4 -109L19 -86L30 -35L49 -43L36 -23L64 1L29 -4L9 6L-10 -7L-43 1Z', '#613938', ink, 4);
  p('M-54 -5L-26 -29L-24 -66L-8 -60L-18 -21L-6 -9L-29 -15Z', '#ad663e');
  dot(-5, -69, 29, 13, '#c6844c', -0.16, ink, 3);
  dot(-5, -69, 21, 8, '#e6ae68', -0.16, '#815035', 2);
  l('M1 -67Q-15 -64 -19 -70L-8 -73L-2 -70', '#754031', 2);
  for (let i = 0; i < 3; i++)
    at(18 + i * 10, -28 - i * 8, 0.6 + i * 0.1, 0, () => {
      dot(0, 4, 13, 6, f[0]);
      dot(1, 0, 15, 6, f[2], -0.16, f[0]);
      l('M-8 -2L4 -4', f[3], 2);
    });
}
function bracken({ at, p, l, dot }, f) {
  for (let i = -3; i < 4; i++)
    at(0, 1, 0.7 + 0.23 * Math.cos(i * 4), i * 0.44, () => {
      p('M0 0Q-42 -73 -8 -115Q23 -85 5 -37Z', f[1], f[0], 3);
      p('M-7 -109Q16 -76 2 -28L-5 -54L-17 -64L-5 -64Z', f[2]);
      l('M0 0Q-12 -72 -8 -101', f[3], 1.8);
    });
  for (const x of [-16, 4, 23]) {
    l('M0 0L' + x + ' -38', f[1], 4);
    dot(x, -38, 6, 12, '#ea9278', 0.32, ink, 2);
    dot(x - 2, -42, 2, 4, ivory);
  }
}
function fishrack({ l, p, dot, at }, f) {
  for (const x of [-40, 40])
    at(x, 1, 1, x / 480, () => {
      l('M0 0V-103', ink, 11);
      l('M-1 -2V-102', '#ab7043', 6);
    });
  l('M-60 -82L56 -91', ink, 11);
  l('M-60 -84L56 -93', brass, 5);
  for (let i = -1; i <= 1; i++)
    at(i * 23, -87 - i * 2, 0.9 + i * 0.07, 0.09 * i, () => {
      l('M0 0V18', gold, 2);
      p('M-9 9L0 16L9 10L3 25Q20 49 0 64Q-20 51 -3 25Z', '#427d88', ink, 3);
      p('M-1 26Q-9 48 1 61L-8 53L-8 39Z', ivory);
      dot(3, 51, 2, 2, ivory);
    });
}
function canoe({ p, l }, f) {
  p('M-88 -49Q-40 -25 50 -34L78 -52L66 -18Q45 6 -54 -1Z', '#894333', ink, 4);
  p('M-82 -44Q6 -67 76 -48Q13 -4 -82 -44Z', '#402a2f', ink, 3);
  l('M-65 -25Q12 -6 69 -36', f[3], 4);
  l('M-43 -45L-33 -33M13 -49L18 -31', brass, 6);
  p('M-42 -72L38 -28L51 -29L75 -14L65 -4L41 -15L34 -24L-46 -67Z', '#d5a359', ink, 2);
}
function lantern({ l, p, dot, halo }, f) {
  p('M-44 0L-28 -21L-34 -129L-25 -151L-16 -124L-13 -26L4 -1Z', '#58363b', ink, 3);
  p('M-45 -118L-36 -132L42 -121L51 -111L-28 -108Z', '#8c5635', ink, 3);
  l('M-26 -124L37 -117M-27 -109L-21 -30', brass, 3);
  l('M29 -112V-83M-14 -87L12 -111', ink, 6);
  p('M5 -75L28 -94L49 -74L39 -34L26 -26L13 -35Z', f[1], ink, 4);
  p('M13 -70L41 -70L35 -41L18 -41Z', gold, ink, 3);
  l('M27 -70V-40', f[1], 4);
  halo(26, -54, 36, '#ffb843');
  dot(-24, -120, 4, 4, gold);
}
function cairn({ p, l, at, dot }, f) {
  for (let i = 0; i < 5; i++)
    at([0, 5, -3, 4, 2][i], -i * 21 + 1, 1 - i * 0.13, i % 2 ? -0.08 : 0.04, () => {
      p('M-59 -2L-54 -18L-34 -28L33 -32L57 -17L51 0L-31 5Z', f[1], ink, 3);
      p('M-51 -17L-34 -27L32 -30L47 -22L26 -12L-21 -10Z', f[2]);
      l('M-44 -19L-23 -26L25 -29', f[3], 4);
    });
  dot(8, -76, 6, 6, gold, 0, ink);
}
function sled({ l, p, at }, f) {
  for (const i of [0, 1])
    at(-i * 12, -i * 14, 1, 0, () => {
      l('M-60 -5H39Q73 -5 69 -32', ink, 12);
      l('M-60 -6H39Q73 -6 69 -32', brass, 6);
      l('M-41 -4L-37 -31H23L27 -4', ink, 7);
    });
  p('M-67 -27L-57 -67L-20 -84L31 -62L47 -28Z', f[1], ink, 4);
  p('M-55 -67L-21 -85L32 -61L-9 -54Z', f[3]);
  l('M-38 -74L-37 -29M11 -65L23 -29', gold, 5);
}
function arch({ g, p, l, at }, f) {
  for (const side of [-1, 1])
    at(0, 0, 1, 0, () => {
      g.scale(side, 1);
      p('M-70 0L-58 -22L-51 -86L-13 -123L3 -124L0 -93L-27 -71L-29 -22L-18 -2Z', f[1], ink, 4);
      p('M-57 -22L-50 -84L-11 -120L-3 -114L-36 -72L-42 -23Z', f[2]);
      l('M-58 -23H-28M-50 -75L-28 -64M-34 -104L-18 -81', f[0], 4);
      l('M-51 -80L-13 -117', f[3], 3);
    });
  p('M-18 -131L18 -131L8 -91H-9Z', brass, ink, 3);
  p('M-6 -123L5 -123L0 -103Z', gold);
}
function orrery({ dot, p, l, at }, f) {
  p('M-51 0L-36 -17L-17 -18L-8 -42L10 -41L21 -19L42 -14L51 1Z', f[1], ink, 4);
  dot(0, -81, 46, 46, '#251b34', 0, ink, 9);
  dot(0, -81, 44, 44, null, 0, brass, 4);
  for (let j = 0; j < 12; j++) at(0, -81, 1, (j * Math.PI) / 6, () => l('M0 -40V-33', gold, 2));
  p('M-9 -116L12 -108Q-16 -73 20 -60Q-14 -37 -26 -79Z', gold, ink, 2);
  dot(16, -84, 8, 8, '#f79354', 0, ivory);
}
function geode({ p, l, dot, at, grad }, f) {
  p('M-69 -13L-51 -70L-15 -93L36 -85L69 -25L41 -1L-37 4Z', f[0], ink, 4);
  p('M-63 -24L-46 -68L-16 -91L36 -83L54 -54L3 -69L-24 -43Z', f[2]);
  dot(0, -37, 48, 32, grad(-63, -3, ink, f[1], f[3]), -0.14, f[0], 4);
  for (let j = -2; j <= 2; j++)
    at(j * 12, -25 - j * j, 0.8 + 0.23 * Math.cos(j * 4), j * 0.44, () => {
      p('M-8 0L-10 -26L0 -40L9 -28L6 0Z', f[2], ink, 2);
      p('M0 -40L8 -28L0 -17L-8 -27Z', f[3]);
      l('M0 -17V-5', f[3]);
    });
}
function effigy({ p, l, dot, halo }, f) {
  p('M-36 0L-19 -31L-27 -107L-2 -144L30 -107L19 -26L38 -2Z', f[1], ink, 4);
  p('M-2 -140L-7 -16L-24 -106Z', f[2]);
  p('M-57 -118L-34 -89L0 -70L35 -92L53 -122L45 -72L0 -42L-49 -70Z', f[0], ink, 3);
  l('M-44 -88L0 -56L41 -89', brass, 3);
  p('M-11 -86L-1 -114L10 -87L0 -73Z', f[3], ink, 2);
  halo(-1, -89, 24, f[3]);
  dot(0, -51, 4, 4, gold);
}
function ribcage({ p, l, at }, f) {
  for (let i = 0; i < 5; i++)
    at((i - 2) * 23, i % 2 ? 1 : -5, 1 - i * 0.088, i * 0.11, () => {
      p('M-14 0Q-44 -52 17 -89Q-20 -48 2 -4Z', '#a37565', ink, 3);
      p('M-17 -17Q-29 -53 14 -86Q-21 -48 -10 -20Z', ivory);
      l('M-24 -37L-14 -41', f[0], 2);
    });
}
function furnace({ p, l, dot, halo }, f) {
  p('M-58 0L-56 -49L-32 -93L-25 -126L24 -126L31 -86L59 -49L55 1Z', f[1], ink, 4);
  l('M-31 -115H29M-43 -66H42M-36 -83H35', f[0], 6);
  p('M-32 -4L-30 -34Q0 -72 31 -34L34 -4Z', ink, brass, 3);
  dot(0, -20, 21, 10, '#ff7223', 0, gold, 3);
  halo(0, -20, 46, '#ff7015');
  for (let j = -2; j <= 2; j++) l('M' + j * 10 + ' -32v28', ink, 4);
}
