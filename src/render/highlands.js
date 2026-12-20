// Region-specific mountain faces and trees. Cached, deterministic art, independent of the simulation and map generator.
import { relief } from './silva.js';
import { easternSummit } from './easternCourt.js';
import { peaks as summits } from '../world/relief.js';
import { ridge, ridgeCount, ridgeGlyph } from './strata.js';
import { hash2 } from '../core/math.js';
import { regionAt } from '../world/regions.js';
const stone = {
  pine: ['#192634', '#28384a', '#475261', '#777971', '#b2a47b', '#5c8a55', '#a9c564'],
  ice: ['#17213e', '#293c62', '#425a80', '#698eb3', '#a2c5dc', '#cde3f4', '#fcfef7'],
  fire: ['#291523', '#441e2d', '#6f3436', '#9c523a', '#d98b56', '#ee5325', '#ffd468'],
  moon: ['#191934', '#312749', '#51406b', '#706491', '#a483be', '#8256ae', '#e6bfff'],
  spore: ['#102231', '#1a3641', '#235858', '#42746b', '#739a76', '#249886', '#8effcb'],
  glass: ['#342035', '#593653', '#8b5269', '#bd7567', '#e8ac80', '#fdc865', '#fff2b8'],
};
const geology = {
  pale: 'ice',
  abyss: 'ice',
  cairn: 'moon',
  cinder: 'fire',
  ashfall: 'fire',
  glade: 'pine',
  shadow: 'moon',
  march: 'moon',
  spore: 'spore',
  glass: 'glass',
};
const peaks = new Map();
function brush(g) {
  return {
    fill(c, ...points) {
      g.beginPath();
      for (let i = 0; i < points.length; i += 2) g.lineTo(points[i], points[i + 1]);
      g.closePath();
      g.fillStyle = c;
      g.fill();
    },
    trail(c, w, ...points) {
      g.beginPath();
      for (let i = 0; i < points.length; i += 2) g.lineTo(points[i], points[i + 1]);
      g.strokeStyle = c;
      g.lineWidth = w;
      g.stroke();
    },
    oval(c, x, y, w, h, a = 0) {
      g.beginPath();
      g.ellipse(x, y, w, h, a, 0, 6.284);
      g.fillStyle = c;
      g.fill();
    },
  };
}
function summit(kind, n) {
  const c = document.createElement('canvas');
  c.width = 424;
  c.height = 472;
  const g = c.getContext('2d');
  g.translate(212, 308);
  g.scale(1.46, 1.46);
  const [ink, dusk, dark, face, lit, mid, bright] = stone[kind],
    { fill, trail, oval } = brush(g);
  let i = 0;
  const random = () => hash2(192 + n, ++i);
  g.lineJoin = 'round';
  // An uneven apron joins overlapping summits, with shaded scree collecting on the lee side.
  oval('#060c2344', 9, 21, 123, 63, 0.13);
  oval('#060c2360', 3, 14, 109, 59, 0.03);
  const gradient = (a, b, y1, y2) => {
    const ramp = g.createLinearGradient(0, y1, 14, y2);
    ramp.addColorStop(0, a);
    ramp.addColorStop(1, b);
    return ramp;
  };
  function peak(x, y, w, h, lean, table) {
    g.save();
    g.translate(x, y);
    g.scale(w / 100, h / 150);
    // Asymmetric shoulders, stepped scarps and a summit which may be a blade, a broken crag or a plateau.
    const tip = lean,
      top = table,
      ledge = -(57 + random() * 37),
      lip = -(58 + random() * 39);
    const shoulder = tip + top + (92 - tip - top) * 0.56;
    const crest = [
      -104,
      -5,
      -89,
      ledge * 0.58,
      -77,
      ledge * 0.64,
      -65,
      ledge,
      tip - top - (65 + tip - top) * 0.5,
      ledge - 9,
      tip - top,
      -145,
      tip + top,
      -150,
      shoulder,
      lip,
      shoulder + 16,
      lip + 7,
      85,
      lip * 0.42,
      104,
      -9,
      74,
      12,
      17,
      19,
      -42,
      16,
      -77,
      11,
    ];
    fill(gradient(face, dark, -140, -4), ...crest);
    g.strokeStyle = ink;
    g.lineWidth = 5;
    g.stroke();
    g.clip();
    const fork = tip * 0.36 + random() * 24 - 9;
    fill(
      gradient(dark, dusk, -140, -10),
      tip + 3,
      -154,
      121,
      -154,
      116,
      27,
      fork - 18,
      24,
      fork + 2,
      -35,
      fork - 6,
      -71,
      tip + 9,
      -109,
    );
    fill(
      gradient(lit, face, -148, -63),
      -89,
      -29,
      -85,
      -170,
      tip + top,
      -160,
      tip - 13,
      -123,
      -19,
      -84,
      -25,
      -90,
      -55,
      -44,
      -55,
      -65,
    );
    // Split the planes into exposed buttresses. Vary the amount of bare rock between cuts.
    for (const d of [-1, 1]) {
      for (let j = 0; j < 3; j++) {
        const u = fork + d * (25 + j * 28 + random() * 14),
          v = -86 + 19 * j + random() * 17;
        const crestX = u * 0.61 + tip * 0.48,
          b = u - d * (10 + random() * 12);
        fill(d === 1 ? ink + '8b' : dark, crestX, v - 26, u, v + 11, u + d * 17, -6, b, 12, b - d * 12, -17);
        fill(d === 1 ? face + 'b5' : lit + 'aa', crestX, v - 26, b, -24, b - d * 12, -17, crestX + d * 2, v + 3);
        fill(d === 1 ? dark : face, b, -24, b + 8, -38, u + 3, -1, u - 14, 5);
        if (random() < 0.61) continue;
        const shelfY = v + 7 + random() * 27;
        fill(dusk + 'ab', crestX - 12, shelfY, crestX + 10, shelfY - 5, crestX + 18, shelfY, crestX - 7, shelfY + 4);
        fill(lit + '74', crestX - 12, shelfY, crestX + 7, shelfY - 6, crestX + 15, shelfY - 4, crestX + 1, shelfY - 1);
      }
    }
    // Talus striations on each side of the central spine.
    for (let k = 0; k < 36; k++) {
      const u = random() * 167 - 80,
        v = -17 - random() * 113;
      const shift = (u - tip) * 0.22;
      fill((u < 0 ? lit : ink) + '41', u, v, u + 1 + random() * 5, v - 4, u + shift, v + random() * 18 + 4);
    }
    if (kind === 'fire' && (n % 2 === 0 || w > 79)) {
      const end = -40 + random() * 76;
      const fissure = [tip, -148, tip - 4, -122, tip + 4, -101, fork - 10, -89, fork - 3, -72, end + 9, -53, end, -21];
      trail(ink, 12, ...fissure);
      trail(mid, 7, ...fissure);
      trail(bright, 2, ...fissure);
      fill(mid, tip - top - 10, -151, tip + top + 6, -154, tip + top + 18, -134, tip, -127, tip - top - 11, -131);
      oval(bright, tip, -142, top + 3, 5, -0.09);
    } else if (kind !== 'fire') {
      const line = kind === 'ice' ? -91 : kind === 'pine' ? -135 : -124;
      const cap = [-96, -166, 105, -168];
      for (let k = 0; k < 13; k++) {
        const u = tip + 78 - 13 * k,
          v = line + Math.abs(u - tip) * 0.18 + random() * 14;
        cap.push(u, v, u - 5, v + (k % 3 === 0 ? 20 : 7) * random());
      }
      fill(mid, ...cap);
      g.save();
      g.clip();
      fill(bright, tip - 96, -181, tip + top, -160, tip - 5, -129, tip + 4, -111, tip - 23, -57, -118, -35);
      for (let j = 0; j < 10; j++) {
        const u = tip - 43 + random() * 96,
          v = -144 + random() * 32;
        fill(ink + '36', u, v, u + random() * 12, v + 9, u + (u - tip) * 0.4, v + 24);
      }
      g.restore();
    }
    g.restore();
  }
  // Low shelves are separate from the summit, so a wide cliff can give way to a narrow pinnacle.
  const landforms = [
    [
      [-43, 0, 64, 116, -20, 11],
      [29, 10, 83, 180, 4, 7],
    ],
    [
      [39, -8, 74, 137, 9, 11],
      [-35, 7, 77, 125, -8, 28],
    ],
    [[5, -10, 102, 148, -23, 17]],
    [
      [-40, -3, 63, 122, -13, 14],
      [18, 10, 84, 188, 25, 6],
      [-37, 18, 67, 91, 8, 9],
    ],
    [
      [-12, -4, 91, 162, 7, 26],
      [49, 12, 60, 95, 2, 18],
    ],
    [
      [-15, -8, 100, 111, -10, 26],
      [23, 20, 79, 104, 20, 19],
    ],
  ];
  if (n >= landforms.length) ridge(g, n - landforms.length, stone[kind], kind, random, brush(g));
  else
    for (const [x, y, w, h, lean, table] of landforms[n]) peak(x, y, w, h, lean, kind === 'fire' ? Math.max(table, 19) : table);
  function slab(x, y, r, h, moss) {
    g.save();
    g.translate(x, y);
    g.rotate(random() * 0.52 - 0.26);
    g.scale(r * (random() < 0.38 ? -1 : 1), h);
    const tilt = random() * 0.37 - 0.18;
    oval('#090b1e5a', 0.08, 0.15, 1.14, 0.44);
    fill(ink, -1, 0, -0.76, -0.72, -0.15, -1.12, 0.55, -0.89, 1, -0.08, 0.38, 0.28, -0.63, 0.23);
    fill(dusk, -0.93, -0.03, -0.65, -0.74, 0.5, -0.8, 0.91, -0.08, 0.38, 0.22, -0.57, 0.16);
    fill(dark, -0.93, -0.03, -0.65, -0.74, 0.24, -0.65, tilt + 0.05, 0.08, -0.58, 0.16);
    fill(face, -0.93, -0.03, -0.71, -0.71, -0.08, -1, 0.09, -0.74, -0.52, -0.49, -0.6, -0.17);
    fill(moss ? mid : face, -0.76, -0.68, -0.18, -1.08, 0.56, -0.88, 0.71, -0.5, 0.17, -0.55, -0.03, -0.43);
    fill(moss ? bright : lit, -0.76, -0.68, -0.18, -1.08, 0.48, -0.89, -0.06, -0.8, -0.28, -0.63);
    g.restore();
  }
  const snow = kind === 'ice',
    grove = kind === 'pine' || kind === 'spore';
  const apron = 5 + (n % 5);
  for (let j = 0; j < apron; j++) {
    const x = -98 + (188 / (apron - 1)) * j + random() * 12,
      y = 19 + random() * 26 - x * x * 0.0024;
    const size = 11 + random() * (n % 3 === 1 ? 13 : 20);
    slab(x, y, size, size * (0.53 + random() * 1.16), snow || (grove && random() < 0.35));
  }
  for (let j = 0; j < 5; j++) {
    const x = -100 + 44 * j + random() * 25,
      y = 57 + random() * 8 - x * x * 0.003;
    if (kind === 'spore' && (n + j) % 3 === 0) {
      // Bioluminescent bracket fungi growing between wet boulders.
      for (let k = 0; k < 3; k++) {
        const u = x + k * 13 - 13,
          v = y - 10 + random() * 10,
          h = 12 + random() * 27;
        trail(ink, 7, u + 6, v, u, v - 14, u + 1, v - h);
        trail(mid, 4, u + 5, v, u - 1, v - 14, u + 1, v - h);
        oval(ink, u, v - h, 13, 7);
        oval(mid, u, v - h - 2, 12, 5);
        oval(bright, u - 2, v - h - 4, 8, 2);
      }
    } else if (grove && random() < 0.51) {
      // Little stands of trees break the silhouette and give the escarpment a sense of scale.
      for (let k = 0; k < 3; k++) {
        const h = 24 + random() * 32,
          u = x + k * 10 - 10,
          v = y - random() * 14;
        for (let s = 0; s < 3; s++) {
          const a = v - h * s * 0.23,
            r = (1 - 0.16 * s) * h * 0.28;
          fill(ink, u - r, a, u, a - h * 0.56, u + r, a, u + 2, a - 2, u, a + 2);
          fill('#1a4940', u - r * 0.85, a - 1, u, a - h * 0.52, u + r * 0.66, a - 5, u, a - 8);
          fill('#58904c', u - r * 0.85, a - 1, u, a - h * 0.52, u - r * 0.28, a - 7);
        }
      }
    }
    const num = 1 + random() * (n % 2 ? 5 : 3);
    for (let k = 0; k < num; k++) {
      const r = 3 + random() * 13;
      slab(x + random() * 39 - 21, y + random() * 24 - 14, r, r * (0.42 + random() * 0.52), snow || (grove && random() < 0.68));
    }
  }
  return c;
}
// Select before baking or drawing, so a different route through the world cannot change a silhouette.
const faces = new WeakMap();
function planSummits(sites) {
  const total = 6 + ridgeCount;
  for (let i = 0; i < sites.length; i++) {
    const p = sites[i],
      kind = geology[regionAt(p.x, p.y).id] || 'pine';
    const near = new Set();
    // buildRelief sorts by Y. Avoid the same shape on neighbouring summits, even across a biome border.
    for (let j = i - 1; j >= 0 && sites[j].y > p.y - 620; j--)
      if (Math.abs(sites[j].x - p.x) < 620) near.add(faces.get(sites[j]).v);
    let v = Math.floor(hash2(p.x, p.y) * total);
    for (let step = 0; step < total && near.has(v); step++) v = (v + 7) % total;
    faces.set(p, { kind, v });
  }
}
export function paintSummit(g, p, chart = false) {
  if (!faces.has(p)) planSummits(summits);
  const { kind, v } = faces.get(p);
  const r = p.r * (chart ? 1.37 : 1.08);
  if (!chart && ((v % 3 === 1 && easternSummit(p, v, kind, r)) || relief(g, kind, v, p, r))) return;
  g.save();
  g.translate(p.x, p.y);
  if (v % 4 === 3) g.scale(-1, 1);
  if (chart) {
    g.scale(r / 100, r / 100);
    const { fill, oval } = brush(g);
    const [ink, dusk, dark, , lit, mid, bright] = stone[kind];
    oval('#08111e66', 10, 14, 121, 64, 0.2);
    g.lineJoin = 'round';
    if (v >= 6) ridgeGlyph(g, v - 6, stone[kind]);
    else {
      const tip = (p.seed - 0.5) * 59,
        y = -125 - p.seed * 42;
      fill(ink, -111, 12, -75, -62, tip - 29, y + 9, tip, y, tip + 21, y + 8, 76, -67, 112, 9, 39, 63, -61, 49);
      fill(dusk, -101, 9, -61, -62, tip, y + 10, 61, -63, 98, 4, 37, 50, -64, 41);
      fill(lit, -96, 8, -64, -62, tip, y + 10, -19, -31, -52, 34);
      fill(dark, tip, y + 10, 65, -63, 83, 2, 22, -16);
      fill(
        mid,
        tip - 52,
        y + 65,
        tip - 24,
        y + 13,
        tip,
        y + 5,
        tip + 18,
        y + 12,
        tip + 49,
        y + 55,
        tip + 19,
        y + 49,
        tip + 11,
        y + 81,
        tip - 7,
        y + 50,
      );
      fill(bright, tip - 52, y + 65, tip - 24, y + 13, tip, y + 5, tip - 6, y + 39, tip - 22, y + 35);
    }
  } else {
    const k = kind + v;
    if (!peaks.has(k)) {
      // At most 36 baked sprites (the previous six-by-six budget), even after touring the world.
      if (peaks.size >= 36) peaks.delete(peaks.keys().next().value);
      peaks.set(k, summit(kind, v));
    }
    g.drawImage(peaks.get(k), -1.45 * r, -2.11 * r, 2.9 * r, 3.23 * r);
  }
  g.restore();
}

// New silhouettes share the same 200 unit painting frame and wind pivot as the existing pine atlas.
export function grove(g, id, v, random) {
  const { fill, trail, oval } = brush(g),
    ink = '#1e172b',
    bark = '#603342',
    gold = '#c58556';
  const x = 6 - v * 3;
  g.lineCap = 'round';
  const limb = (w, ...pts) => {
    trail(ink, w + 3, ...pts);
    trail(bark, w, ...pts);
    trail(gold, w * 0.23, ...pts.map((n, i) => n - (i % 2 ? 2 : 3)));
  };
  limb(16, 0, -5, x - 6, -45, x + 10, -88, x, -132);
  for (const d of [-1, 1])
    for (const m of [1, 2]) fill(bark, d * 9, -21, d * (13 + m * 5), -8, d * (18 + m * 8), -4 * m, d * 9, -6);
  if (id === 12) {
    // Gulf palms
    g.translate(x, -110);
    g.scale(0.86, 0.86);
    for (let j = 0; j < 7; j++) {
      const a = j * 0.63 - 1.85;
      g.save();
      g.rotate(a);
      const h = 63 + random() * 20;
      fill(ink, 0, 6, 7, -39, 25, -55, 55, -h, 19, -33, 24, -39, 5, -3);
      fill(j % 2 ? '#1c7260' : '#15535b', 0, 4, 9, -38, 25, -52, 54, -h, 31, -39, 28, -43, 19, -23, 16, -28, 12, -11);
      trail('#8bcf68', 2, 0, 0, 14, -34, 26, -48, 48, -h + 7);
      g.restore();
    }
    for (const d of [0, 1, 2]) {
      oval(ink, -11 + 11 * d, (d % 2) * 7, 8, 10);
      oval('#efac43', -12 + 11 * d, (d % 2) * 7 - 2, 6, 8);
    }
    return;
  }
  const ghost = id === 11,
    winter = id === 13;
  const palette = ghost
    ? ['#27203f', '#513d70', '#ae70c4', '#efadfa']
    : winter
      ? ['#1d3953', '#387497', '#95bbd0', '#fff6ea']
      : id === 14
        ? ['#321633', '#8f2939', '#e05c37', '#ffca56']
        : ['#142e39', '#1e5e59', '#419858', '#bbcf5c'];
  for (let j = 0; j < 5; j++) {
    const d = j % 2 ? 1 : -1,
      u = j === 4 ? x : x + d * (43 + random() * 12 - j * 3),
      y = -83 - j * 16 + random() * 8;
    limb(8, x, -44 - j * 10, u * 0.72, y + 30, u, y + 4);
    if (ghost) {
      for (const k of [-1, 1]) limb(3, u, y + 9, u + k * 13, y - 6, u + k * 11, y - 24);
      trail('#82647f', 1.6, u, y, u, y + 37);
      fill('#be76e2', u - 6, y + 42, u, y + 30, u + 6, y + 42, u, y + 53);
      oval('#fdc6ff', u - 1, y + 41, 2, 5);
    } else {
      const [rim, b, light, shine] = palette;
      for (let k = -3; k <= 3; k++) {
        const dx = u + k * 8,
          dy = y - 6 + Math.abs(k) * 4;
        const len = id === 10 ? 30 + random() * 46 : 10 + random() * 17;
        fill(rim, dx - 9, dy, dx + 8, dy + 8, dx + 5, dy + len, dx - 3, dy + len - 12);
        fill(k < 1 ? light : b, dx - 7, dy, dx + 7, dy, dx + 3, dy + len - 6, dx - 2, dy + len - 16);
      }
      oval(rim, u, y - 4, 36, 21);
      oval(b, u - 1, y - 7, 34, 18);
      for (let k = -2; k <= 2; k++) {
        const dx = u + k * 10,
          dy = y - 18 + Math.abs(k) * 3;
        oval(light, dx, dy, 14, 10);
        oval(shine, dx - 4, dy - 4, 10, 6);
      }
      if (id === 14) for (let k = 0; k < 8; k++) oval('#ffb756', u - 20 + random() * 45, y + random() * 15, 2.5, 3);
    }
  }
}

// Fifth sprites for the wilderness atlas. No new placement or simulation rolls.
export const curioRegions = new Set(['march', 'spore', 'glass', 'cinder', 'abyss']);
export function curios(g, id) {
  const { fill, trail, oval } = brush(g);
  const ink = '#141226';
  if (id === 'march') {
    // Black reliquary, flanked by broken lancet towers.
    for (let j of [-1, 1, 0]) {
      const x = j * 49,
        h = 115 - j * 21 + (j === 0 ? 31 : 0),
        w = j ? 22 : 34;
      fill(ink, x - w - 9, 1, x - w, -h + 11, x, -h - 53, x + w, -h + 9, x + w + 10, 1, x, -2 * j + 13);
      fill('#334055', x - w - 4, -2, x - w + 6, -h + 17, x + 6, -h + 13, x + 15, 5);
      fill('#617482', x - w - 4, -5, x - w + 6, -h + 18, x - w + 11, -h + 15, x - w + 6, -16);
      fill('#393252', x - w - 7, -h + 24, x, -h - 46, x + w + 6, -h + 24, x + 2, -h + 7);
      fill('#608c9c', x - w - 7, -h + 24, x, -h - 46, x + 2, -h + 7);
      fill('#a2c2bb', x - w - 7, -h + 24, x, -h - 46, x - 10, -h + 5);
      trail('#d3a365', 3, x - w - 5, -h + 20, x, -h + 6, x + w + 5, -h + 20);
      fill(ink, x - 11, -30, x - 12, -h + 39, x, -h + 19, x + 12, -h + 39, x + 11, -30);
      fill('#40c7c6', x - 6, -36, x - 8, -h + 41, x, -h + 25, x + 8, -h + 41, x + 6, -36);
      trail('#cdffdb', 2, x, -h + 30, x, -39);
      trail(ink, 4, x - 11, -h + 53, x + 11, -h + 53);
      oval('#8cfbea26', x, -h + 45, 25, 42);
    }
    for (let j = 0; j < 3; j++) {
      const w = 31 + 7 * j,
        y = -20 + 11 * j;
      trail(ink, 12, -w, y, w, y);
      trail('#7995a0', 4, -w, y - 4, w, y - 4);
    }
  } else if (id === 'spore') {
    // A giant unopened moonflower.
    for (let k = 0; k < 3; k++)
      for (let j of [-1, 1]) {
        const x = j * (101 - k * 24),
          y = -59 - k * 37;
        fill(ink, 0, 9, x * 0.79, y * 0.47, x, y, x * 0.28, y * 0.7, 0, -27);
        fill('#27888a', 0, 5, x * 0.72, y * 0.49, x * 0.96, y * 0.95, x * 0.24, y * 0.62, 0, -43);
        fill('#6bd7a0', 0, -6, x * 0.94, y * 0.94, x * 0.24, y * 0.62, 0, -43);
        trail('#217580', 2, x * 0.89, y * 0.91, x * 0.25, y * 0.36, 0, 0);
      }
    for (let k = -2; k <= 2; k++) {
      const x = k * 31,
        y = -106 + Math.abs(k) * 21;
      trail(ink, 11, 0, -9, x * 0.75, y * 0.4, x, y);
      trail('#33b096', 6, 0, -9, x * 0.75, y * 0.4, x, y);
      oval('#8affeb33', x, y - 22, 30, 36);
      oval('#42365b', x, y - 21, 17, 26);
      oval('#c060af', x - 1, y - 23, 14, 23);
      oval('#ffa8c4', x - 5, y - 29, 9, 15, 0.2);
      oval('#fff5b3', x - 7, y - 34, 4, 7, 0.3);
      fill('#155361', x - 20, y - 23, x - 4, y - 9, x + 3, y - 20, x + 7, y - 11, x + 21, y - 21, x + 3, y + 6, x - 9, y + 3);
    }
  } else if (id === 'glass') {
    // Weathered brass orrery.
    fill(ink, -52, 6, -48, -17, -26, -23, -11, -93, 11, -93, 26, -23, 48, -17, 52, 6);
    fill('#985249', -43, -8, -21, -19, -6, -83, 3, -86, 8, -9);
    trail('#e7a256', 7, -42, -14, -1, -9, 45, -15);
    for (let a of [0, -0.8, 0.8]) {
      for (let [c, w] of [
        [ink, 10],
        ['#ba7242', 7],
        ['#ffdc85', 2],
      ]) {
        g.strokeStyle = c;
        g.lineWidth = w;
        g.beginPath();
        g.ellipse(0, -109, 64, a ? 20 : 64, a, 0, 6.284);
        g.stroke();
      }
    }
    for (let [x, y, r] of [
      [0, -109, 25],
      [-45, -155, 9],
      [54, -74, 14],
    ]) {
      oval(ink, x, y, r + 4, r + 4);
      oval('#ee8137', x, y, r, r);
      oval('#ffce6f', x - r * 0.22, y - r * 0.26, r * 0.75, r * 0.7);
      oval('#fff4ad', x - r * 0.32, y - r * 0.37, r * 0.44, r * 0.46);
    }
  } else if (id === 'cinder' || id === 'abyss') {
    const cold = id === 'abyss';
    const [, , dark, face, lit] = stone[cold ? 'ice' : 'fire'];
    oval(ink, 0, -12, 86, 32);
    oval(cold ? '#ab1546' : '#f45220', 0, -12, 77, 24);
    for (let j of [-3, -2, 1, 3, 0, -1, 2]) {
      const x = j * 22,
        y = -13 + 6 * Math.sin(j * 5),
        u = x * 1.42,
        h = y - 37 - 121 / (1 + Math.abs(j)) + 12 * j;
      fill(ink, x - 22, y, u - 11, h + 24, u, h, u + 17, h + 14, x + 21, y, x, y + 10);
      fill(dark, x - 18, y, u - 8, h + 24, u, h + 4, u + 13, h + 18, x + 17, y, x, y + 5);
      fill(face, x - 18, y, u - 8, h + 24, u, h + 4, x, y + 4);
      fill(lit, u - 10, h + 24, u, h + 4, u + 13, h + 18, u - 4, h + 33);
      trail(cold ? '#ff518a' : '#ff8733', 4, u - 3, h + 35, x + 3, h * 0.42, x - 4, y - 4);
      oval(cold ? '#f7075b40' : '#ffa23156', x, y - 7, 14, 19);
    }
  }
}
