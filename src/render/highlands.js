// Region-specific mountain faces and trees. Cached, deterministic art, independent of the simulation and map generator.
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
  const random = () => 0.5 + 0.5 * Math.sin((n + 2) * 289.3 + ++i * 738.21);
  g.lineJoin = 'round';
  oval('#060c2380', 12, 19, 124, 65, 0.13);
  function peak(x, y, w, h, type) {
    g.save();
    g.translate(x, y);
    g.scale(w / 100, h / 150);
    const tip = -16 + random() * 32,
      flat = type === 'flat' ? 32 : type === 'tooth' ? 4 : 12;
    const slope = -75 - random() * 23,
      toe = 12 + random() * 13;
    fill(
      ink,
      -114,
      -15,
      -87,
      slope + 34,
      -72,
      slope + 32,
      -62,
      slope + 6,
      tip - flat,
      -150,
      tip + flat,
      -153,
      59,
      slope - 5,
      69,
      slope + 14,
      77,
      slope + 14,
      108,
      -7,
      76,
      12,
      15,
      toe,
      -65,
      15,
    );
    fill(
      dark,
      -107,
      -16,
      -85,
      slope + 40,
      -69,
      slope + 37,
      -59,
      slope + 9,
      tip - flat + 2,
      -146,
      tip + flat - 2,
      -148,
      55,
      slope - 3,
      66,
      slope + 18,
      74,
      slope + 18,
      102,
      -11,
      74,
      7,
      15,
      toe - 5,
      -64,
      10,
    );
    fill(
      dusk,
      tip,
      -146,
      tip + flat - 1,
      -146,
      55,
      slope - 3,
      63,
      slope + 18,
      72,
      slope + 19,
      99,
      -13,
      60,
      -27,
      84,
      2,
      34,
      -16,
      16,
      13,
      14,
      -52,
      1,
      -74,
    );
    fill(
      face,
      -100,
      -23,
      -84,
      slope + 40,
      -68,
      slope + 37,
      -56,
      slope + 10,
      tip - flat + 3,
      -145,
      tip + flat - 3,
      -147,
      tip + 1,
      -126,
      5,
      -79,
      -10,
      -87,
      -30,
      3,
      -49,
      -14,
      -58,
      -1,
      -67,
      -37,
    );
    fill(
      lit,
      tip - flat + 3,
      -145,
      tip + flat - 3,
      -147,
      tip - 9,
      -129,
      -23,
      -101,
      -26,
      -111,
      -49,
      -63,
      -46,
      -87,
      -59,
      -70,
      -56,
      slope + 10,
    );
    fill(dark, tip + 4, -121, 20, -92, 24, -76, 40, -66, 58, -21, 34, -59, 26, -54, 10, -85);
    for (let j = 0; j < 10; j++) {
      const u = -92 + j * 19,
        v = -13 + random() * 14,
        l = (24 + random() * 50) * (1 - Math.abs(u) * 0.0055),
        x = u * 0.78;
      fill(u < 0 ? dark : dusk, u - 17, v - 8, x - 4, v - l + 6, x + 4, v - l, u + 13, v, u - 2, v + 9);
      fill(u < 0 ? lit : face, u - 17, v - 7, x - 4, v - l + 6, x + 4, v - l, u - 8, v - 14);
      fill(u < 0 ? face : dark, u - 7, v - 12, x + 4, v - l, u - 2, v + 4);
    }
    if (kind === 'fire') {
      fill('#591c28', tip - flat - 6, -132, tip - flat, -150, tip + flat, -153, tip + flat + 8, -136);
      oval(mid, tip, -146, flat - 1, 5);
      oval(bright, tip, -148, flat * 0.8, 2);
      trail(mid, 5, tip - 3, -144, -5, -102, -20, -89, -24, -58, -42, -42, -44, -28);
      trail(bright, 1.6, tip - 2, -144, -5, -102, -20, -89, -24, -58, -42, -42);
    } else {
      const low = kind === 'ice' ? -69 : -102;
      fill(
        mid,
        tip - flat,
        -150,
        tip + flat,
        -153,
        55,
        slope - 5,
        31,
        -105,
        29,
        low,
        10,
        -102,
        0,
        low - 11,
        -17,
        -113,
        -27,
        low - 2,
        -41,
        -97,
        -62,
        slope + 5,
      );
      fill(
        bright,
        tip - flat + 2,
        -148,
        tip + flat - 1,
        -150,
        2,
        -112,
        -8,
        -120,
        -17,
        -116,
        -30,
        low - 12,
        -41,
        -101,
        -56,
        slope,
      );
      if (kind === 'ice')
        for (let j = 0; j < 6; j++) {
          const u = random() * 116 - 58,
            v = -33 - random() * 30;
          fill(mid, u - 13, v + 6, u, v - 3, u + 8, v - 2, u + 17, v + 6, u + 1, v + 2, u - 7, v + 10);
          fill(bright, u - 12, v + 5, u, v - 3, u + 8, v - 2, u + 2, v + 1);
        }
    }
    g.restore();
  }
  const type = kind === 'fire' ? 'flat' : ['flat', 'tooth', 'round'][n % 3];
  if (n % 3 === 0) {
    peak(42, -8, 66, 133, 'tooth');
    peak(-29, 12, 79, 159, type);
  } else if (n % 3 === 1) {
    peak(-45, -8, 56, 119, 'round');
    peak(14, 1, 89, 174, type);
  } else peak(-1, -8, 101, 139, type);
  for (let j = 0; j < 3; j++) peak((j - 1) * 64, 31 + (j === 1 ? 20 : 0), 38 + random() * 11, 42 + random() * 35, 'round');
  for (let j = 0; j < 25; j++) {
    const a = 0.3 + j * 0.102,
      x = 112 * Math.cos(a),
      y = 78 * Math.sin(a) + random() * 6,
      r = 4 + random() * 12;
    oval('#090b1e55', x, y, r * 1.2, r * 0.42);
    fill(ink, x - r, y, x - r * 0.5, y - r * 0.8, x + r * 0.2, y - r, x + r, y, x, y + r * 0.25);
    fill(face, x - r * 0.7, y - 1, x - r * 0.5, y - r * 0.7, x + r * 0.2, y - r * 0.8, x + 1, y - 2);
    if (kind === 'ice' || kind === 'pine')
      fill(
        bright,
        x - r * 0.65,
        y - r * 0.45,
        x - r * 0.45,
        y - r * 0.87,
        x + r * 0.19,
        y - r,
        x + r * 0.52,
        y - r * 0.5,
        x,
        y - r * 0.61,
      );
  }
  return c;
}
export function paintSummit(g, p, override) {
  const kind = override || geology[regionAt(p.x, p.y).id] || 'pine',
    v = Math.floor(p.seed * 103) % 6,
    k = kind + v;
  if (!peaks.has(k)) peaks.set(k, summit(kind, v));
  const r = p.r * 1.08;
  g.save();
  g.translate(p.x, p.y);
  if (v > 2) g.scale(-1, 1);
  g.drawImage(peaks.get(k), -1.45 * r, -2.11 * r, 2.9 * r, 3.23 * r);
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
