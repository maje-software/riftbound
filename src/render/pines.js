// Cached cut-paper boughs and leaf clusters, built around each tree's trunk and sunlit side.
import { drawSpecies, paintedSpecies } from './silva.js';
import { species } from './heath.js';
import { grove } from './highlands.js';
import { hash2 } from '../core/math.js';
import { W, canvas } from './canvas.js';
const cache = new Map();
const inks = [
  ['#172727', '#234236', '#416732', '#679138', '#a5bf48', '#e2db69'],
  ['#11202a', '#15373a', '#1e5350', '#32765d', '#66a568', '#ace293'],
  ['#171f32', '#1d3444', '#25506a', '#487f90', '#76aba8', '#bae5c9'],
  ['#182632', '#244039', '#4d702f', '#899c35', '#cabc4c', '#f8da70'],
  ['#211630', '#412459', '#673781', '#9b549c', '#d486c1', '#ffc4d4'],
  ['#1f1b28', '#282239', '#363556', '#534775', '#8f6e9e', '#d3a2ba'],
  ['#172536', '#2e485b', '#4c7483', '#88a6b9', '#c3dbe8', '#f3fffa'],
  ['#251d21', '#633121', '#983d1f', '#c86927', '#f49f37', '#ffdc78'],
  ['#120c0d', '#26130f', '#3f1a12', '#5f2414', '#a8421c', '#ff9a45'], // 8: Ashfall Vale, charred and ember-lit
  ['#0c1a12', '#123020', '#1c4a2a', '#2c6b34', '#5a9a3c', '#b6e07a'], // 9: Thornglade, deep old green
];
function build(id, v) {
  const c = document.createElement('canvas');
  c.width = c.height = 410;
  const g = c.getContext('2d');
  g.scale(2.05, 2.05);
  g.translate(100, 193);
  let i = 1;
  const random = () => hash2(17 + v * 47, i++),
    ink = inks[id];
  g.lineJoin = 'round';
  if (id >= 15) {
    species(g, id, v, random);
    return c;
  }
  if (id >= 10) {
    grove(g, id, v, random);
    return c;
  }
  function poly(color, xy, edge, width = 1.5) {
    g.beginPath();
    for (let j = 0; j < xy.length; j += 2) g.lineTo(xy[j], xy[j + 1]);
    g.closePath();
    g.fillStyle = color;
    g.fill();
    if (edge) {
      g.strokeStyle = edge;
      g.lineWidth = width;
      g.stroke();
    }
  }
  const lean = (random() - 0.5) * 22;
  const trunk = '#211921';
  for (const d of [1, -1])
    for (let j = 0; j < 3; j++) {
      const w = d * (14 + random() * 19),
        y = random() * 7 - 2;
      poly('#5b3926', [-6, -26, w * 0.44, -10, w, y, w * 0.51, y - 1, -5, 0], trunk);
      poly('#98633a', [-1, -20, w * 0.49, -8, w * 0.77, y - 2, w * 0.49, -4], null);
    }
  poly('#513229', [-13, 0, -8, -27, lean - 7, -99, lean + 8, -100, 7, -43, 13, -13, 16, 1, 2, -4, -4, 3], trunk, 3);
  poly('#926039', [-12, 0, -8, -32, lean - 6, -88, -1, -47, 0, -26, -7, -15], null);
  poly('#c38a4a', [-8, -30, lean - 6, -83, -5, -30, -9, -13], null);
  poly('#362526', [3, -4, 0, -36, lean + 3, -61, 6, -40, 10, -14], null);
  if (id === 3 || id === 4 || id === 7 || id === 5) {
    const lumps = [];
    for (let k = 0; k < 9; k++) {
      const d = k % 2 ? 1 : -1,
        x = d * (29 + random() * 28),
        y = -67 - k * 8 - random() * 12;
      poly('#54332b', [0, -26, x * 0.75, y + 26, x, y - 4, x * 0.64, y + 13, 2, -52], trunk, 2.5);
      poly('#966242', [1, -46, x * 0.63, y + 18, x * 0.8, y + 7, x * 0.61, y + 20], null);
      lumps.push([x, y, 25 + random() * 14]);
    }
    lumps.push([lean, -146, 38], [-10, -110, 34], [8, -76, 35]);
    const clump = (x, y, r, b) => {
      const a = Array.from({ length: 16 }, () => r * (0.8 + random() * 0.23));
      for (let h = 0; h < 3; h++) {
        const pts = [];
        for (let j = 0; j < 16; j++) {
          const t = (j * Math.PI) / 8;
          pts.push(x + Math.cos(t) * a[j] * (1 - h * 0.13) - h * 3, y + Math.sin(t) * a[j] * (0.78 - h * 0.125) - h * 5);
        }
        poly(ink[b + h], pts, h === 0 ? ink[0] : null, 2.2);
      }
      for (let j = 0; j < 44; j++) {
        const t = random() * 6.283,
          s = Math.sqrt(random()),
          dx = r * s * Math.cos(t) * 0.87,
          dy = r * s * Math.sin(t) * 0.7;
        const l = 3 + random() * 5,
          m = Math.min(5, Math.max(1, Math.round(b + 1.8 - ((dy + dx * 0.45) / r) * 2 + random() * 1.6 - 0.8)));
        poly(
          ink[m],
          [
            x + dx - l,
            y + dy,
            x + dx - l * 0.46,
            y + dy - l * 0.68,
            x + dx + l * 0.48,
            y + dy - l * 0.27,
            x + dx + l,
            y + dy + l * 0.67,
            x + dx,
            y + dy + l * 0.35,
          ],
          null,
        );
      }
    };
    for (const [x, y, r] of lumps) clump(x, y, r, x > 24 ? 1 : 2);
  } else {
    // Build a crown from individual fans of needles. The lower limbs droop under their own weight,
    // while a much narrower leader bends with the prevailing wind. Keep the anchored trunk visible.
    const tiers = [5, 6, 5, 6, 5][v],
      wind = [-4, 6, 14, -11, 4][v],
      width = [1, 0.78, 0.9, 1.06, 0.94][v];
    const root = [-40, -31, -29, -52, -33][v],
      tip = lean + wind;
    const snowy = id === 6;
    function bough(x, y, w, h, tone, snow) {
      g.save();
      g.translate(x, y);
      g.scale(w / 50, h / 43);
      // Scalloped silhouette and a dark underside where the next limb tucks beneath this one.
      g.beginPath();
      g.moveTo(-5, 0);
      g.quadraticCurveTo(10, 2, 22, 17);
      g.quadraticCurveTo(37, 37, 52, 33);
      g.lineTo(43, 41);
      g.lineTo(31, 39);
      g.lineTo(36, 45);
      g.lineTo(19, 41);
      g.lineTo(22, 47);
      g.quadraticCurveTo(-8, 40, -5, 0);
      g.closePath();
      g.fillStyle = ink[1];
      g.strokeStyle = ink[0];
      g.lineWidth = 2;
      g.fill();
      g.stroke();
      poly(ink[tone], [-3, 2, 14, 11, 30, 27, 48, 35, 40, 38, 21, 33, 25, 39, 10, 35, 0, 25]);
      poly(ink[tone + 1], [-3, 2, 10, 8, 22, 19, 31, 29, 46, 34, 28, 32, 18, 27, 21, 33, 6, 21]);
      poly(ink[tone + 2], [-2, 2, 11, 9, 25, 24, 35, 31, 23, 27, 15, 19, 15, 23, 5, 13]);
      for (let j = 0; j < 4; j++) {
        const a = 7 + j * 6,
          b = 13 + j * 5 + random() * 3;
        poly(ink[tone + 2], [a, b, a + 8, b + 6, a + 6, b + 8, a + 9, b + 13, a + 3, b + 9]);
      }
      if (snow) {
        poly(ink[4], [-3, 0, 11, 6, 29, 25, 49, 35, 35, 35, 31, 39, 18, 30, 17, 36, 3, 25]);
        poly(ink[5], [-3, 0, 11, 6, 29, 25, 48, 35, 29, 31, 18, 22, 17, 27, 6, 19]);
      }
      g.restore();
    }
    for (let j = 0; j < tiers; j++) {
      const s = j / (tiers - 1),
        x = s * lean + wind * s * s;
      const y = root + (-145 - root) * s;
      const w = (62 - s * 35) * width * (0.93 + random() * 0.16),
        h = 45 - random() * 7;
      for (const d of [1, -1]) {
        const span = d * w * (1 + (d * wind) / 100) * (0.84 + random() * 0.27);
        bough(x, y - h * 0.91 + random() * 9, span, h, d === 1 ? 1 : 2, snowy);
        bough(
          x,
          y - h * 0.76 + random() * 6,
          span * (0.48 + random() * 0.14),
          h * 1.03,
          d === 1 ? 1 : 2,
          snowy && random() > 0.25,
        );
      }
      bough(x - 3, y - h * 0.52, (j % 2 ? -1 : 1) * (15 + random() * 9), h * 0.82, 2, snowy);
    }
    bough(tip, -182, -21 + random() * 6, 30, 3, snowy);
    bough(tip, -180, 19 + random() * 3, 26, 2, snowy);
    poly(ink[3], [tip, -189, tip + 3, -177, tip + 10, -168, tip - 1, -175, tip - 12, -164, tip - 5, -177], ink[1], 1.2);
    poly(ink[5], [tip, -189, tip, -178, tip - 10, -168, tip - 4, -179]);
  }
  return c;
}
// Smaller copies of each tree, made once from the 410 px painting: a tree is drawn from the smallest one that still has a
// pixel for each pixel on screen. Less for the GPU to read each frame, and no shimmer from shrinking a big image a lot.
const SIZES = [160, 288, 410];
function shrink(src, n) {
  const c = document.createElement('canvas');
  c.width = c.height = n;
  const g = c.getContext('2d');
  g.imageSmoothingEnabled = true;
  g.imageSmoothingQuality = 'high';
  g.drawImage(src, 0, 0, n, n);
  return c;
}
function crown(id, v, px) {
  const k = id * 10 + v;
  let tiers = cache.get(k);
  if (!tiers) cache.set(k, (tiers = [null, null, build(id, v)]));
  let i = SIZES.findIndex((n) => n >= px);
  if (i < 0) i = SIZES.length - 1;
  // Made from the next size up, so each step shrinks by less than half (sharper than one big step).
  for (let j = SIZES.length - 2; j >= i; j--) tiers[j] ??= shrink(tiers[j + 1], SIZES[j]);
  return tiers[i];
}
export function paintCrown(g, id, seed, h) {
  if (id >= 20 && drawSpecies(g, id, h)) return;
  id = paintedSpecies(id) ?? 0;
  const v = Math.floor(seed * 31) % 5,
    px = (h * canvas.width) / W; // the tree's height in screen pixels (g is the game canvas, scaled world → screen)
  g.drawImage(crown(id, v, px), -h * 0.5, -h * 0.965, h, h);
}
