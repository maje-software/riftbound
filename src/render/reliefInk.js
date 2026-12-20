// The same footholds drive collision and each zoom of the atlas. Larger maps expose individual crags.
import { stillCanvas } from './canvas.js';
import { peaks } from '../world/relief.js';
import { crags, passes } from '../world/gloam.js';
import { hash2 } from '../core/math.js';
import { regionAt } from '../world/regions.js';

const colours = {
  shadow: ['#171629', '#332950', '#594673', '#9473a0', '#edc0bc', '#fbdcbf'],
  frost: ['#1f3447', '#375571', '#64839a', '#a0b4c0', '#fff6da', '#fffbee'],
  ochre: ['#402938', '#753e39', '#a6583c', '#d89259', '#ffdc93', '#ffefc4'],
  stone: ['#2a2933', '#524347', '#805c4d', '#ba8f6f', '#f0cb9e', '#fff1c9'],
  pine: ['#172832', '#364958', '#51706b', '#91a27b', '#e8ce94', '#fff4c9'],
};
function palette(p) {
  const id = regionAt(p.x, p.y).id;
  if (id === 'pale' || id === 'abyss') return 'frost';
  if (id === 'cinder' || id === 'glass') return 'ochre';
  if (id === 'shadow' || id === 'march') return 'shadow';
  if (id === 'forest' || id === 'glade' || id === 'spore') return 'pine';
  return 'stone';
}
const stamps = new Map();
function stamp(kind, n) {
  const key = kind + n;
  if (stamps.has(key)) return stamps.get(key);
  const img = stillCanvas(240, 220);
  const g = img.getContext('2d');
  const [ink, dark, slate, lit, rim, tip] = colours[kind];
  const random = (i) => hash2(n * 7 + 4, i);
  const path = (fill, width, stroke, ...points) => {
    g.beginPath();
    for (let i = 0; i < points.length; i += 2) g.lineTo(points[i], points[i + 1]);
    if (fill) {
      g.closePath();
      g.fillStyle = fill;
      g.fill();
    }
    if (width) {
      g.strokeStyle = stroke;
      g.lineWidth = width;
      g.stroke();
    }
  };
  g.translate(120, 158);
  g.lineCap = 'round';
  g.lineJoin = 'round';
  const rock = (x, y, r, h, lean, depth) => {
    const t = lean,
      a = -r,
      b = r,
      f = h * -0.42;
    g.save();
    g.translate(x, y);
    const snow = kind === 'frost' || (depth === 1 && n % 4 !== 2);
    const tL = t - r * (0.12 + random(11) * 0.27),
      tR = t + r * (0.18 + random(12) * 0.25);
    const l = -r * (0.5 + random(21) * 0.24),
      u = r * (0.5 + random(22) * 0.21);
    const shelf = n % 5 === 0 ? r * 0.15 : 1;
    path(
      dark,
      5,
      ink,
      a,
      0,
      l,
      f * 0.77,
      l + r * 0.1,
      f * 0.82,
      tL,
      -h * 0.68,
      t,
      -h,
      t + shelf,
      -h * 0.97,
      tR,
      -h * 0.59,
      u,
      f * 0.9,
      u + r * 0.11,
      f * 0.41,
      b,
      3,
      r * 0.46,
      9,
      r * 0.21,
      6,
      -r * 0.25,
      13,
      -r * 0.61,
      4,
    );
    path(
      slate,
      0,
      null,
      t,
      -h + 1,
      tR,
      -h * 0.59,
      u,
      f * 0.9,
      u + r * 0.1,
      f * 0.41,
      b - 5,
      1,
      r * 0.38,
      -h * 0.15,
      r * 0.13,
      f * 0.8,
    );
    path(
      lit,
      0,
      null,
      a + 4,
      -1,
      l,
      f * 0.77,
      l + r * 0.1,
      f * 0.82,
      tL,
      -h * 0.68,
      t,
      -h,
      t - r * 0.03,
      -h * 0.67,
      t + r * 0.13,
      -h * 0.52,
      t - r * 0.13,
      -h * 0.32,
      -r * 0.04,
      2,
      -r * 0.26,
      -h * 0.15,
      -r * 0.6,
      1,
    );
    path(rim, 0, null, t, -h, tL, -h * 0.68, l + r * 0.1, f * 0.82, t - r * 0.23, -h * 0.46, t - r * 0.06, -h * 0.77);
    if (snow) {
      const d = kind === 'frost' ? 0.34 : 0.19 + random(37) * 0.1;
      path(
        rim,
        0,
        null,
        tL,
        -h * 0.68,
        t,
        -h,
        t + shelf,
        -h * 0.976,
        tR,
        -h * 0.59,
        t + r * 0.16,
        -h * 0.72,
        t + r * 0.11,
        -h * (1 - d),
        t - r * 0.04,
        -h * 0.79,
        t - r * 0.22,
        -h * (1 - d * 0.93),
        t - r * 0.21,
        -h * 0.74,
      );
      path(tip, 0, null, tL, -h * 0.68, t, -h, t - r * 0.045, -h * 0.79, t - r * 0.085, -h * 0.82);
    }
    // Hachures follow the fracture lines on the shaded eastern face.
    for (let j = 0; j < 5; j++) {
      const y = -h * (0.2 + 0.08 * j),
        x = t * (0.28 + 0.086 * j) + r * (0.43 - 0.062 * j);
      path(null, 2.3, dark, x, y, x + r * 0.15, y + h * 0.138);
    }
    for (let j = 0; j < 3; j++) {
      const y = -h * (0.26 + 0.135 * j),
        x = t * (0.2 + 0.146 * j) - r * (0.554 - 0.125 * j);
      path(null, 1.7, dark, x, y, x - r * 0.08, y + h * 0.108);
    }
    g.restore();
  };
  const shadow = g.createRadialGradient(0, 0, 10, 0, 0, 119);
  shadow.addColorStop(0, '#080d1bcc');
  shadow.addColorStop(0.65, '#120e1e66');
  shadow.addColorStop(1, '#100e1d00');
  g.save();
  g.scale(1, 0.36);
  g.fillStyle = shadow;
  g.fillRect(-120, -120, 240, 240);
  g.restore();
  const s = random(1) > 0.5 ? -1 : 1;
  rock(s * 43, -16, 63, 54 + random(2) * 43, 13 * s, 0);
  rock(-9 * s, 3, 77 + random(3) * 16, 99 + random(4) * 48, random(5) * 60 - 30, 1);
  if (n % 4 !== 3) rock(54 * s, 10, 45 + random(6) * 9, 35 + random(7) * 37, random(8) * 29 - 14, 0);
  for (let j = 0; j < 7; j++) {
    const x = random(j + 43) * 157 - 77,
      y = 16 + random(j + 53) * 8;
    path(null, 1.7, ink + 'be', x, y, x + 4 + random(j + 63) * 11, y - 1);
  }
  stamps.set(key, img);
  return img;
}
let top, levels;
function plan() {
  top = peaks[0];
  const positions = [...peaks, ...crags]
    .map((p, i) => ({
      x: p.x,
      y: p.y,
      r: p.r,
      kind: i >= peaks.length ? 'shadow' : palette(p),
      n: Math.floor(hash2(p.x, p.y) * 12),
      score: p.seed + hash2(p.y, p.x) * 0.55,
      guard: passes.some((q) => Math.hypot(q.x - p.x, q.y - p.y) < 720),
    }))
    .sort((a, b) => b.score - a.score);
  // Keep a dominant summit in place as the reader zooms, adding smaller neighbours around it.
  levels = [750, 405, 215, 0].map((spacing) => {
    const out = [],
      buckets = new Map();
    for (const p of positions) {
      const x = Math.floor(p.x / 900),
        y = Math.floor(p.y / 900);
      let skip = false;
      if (spacing)
        for (let i = x - 1; i <= x + 1 && !skip; i++)
          for (let j = y - 1; j <= y + 1 && !skip; j++) {
            const row = buckets.get(i * 1000 + j);
            skip = row?.some((q) => (q.x - p.x) ** 2 + (q.y - p.y) ** 2 < spacing ** 2);
          }
      if (skip) continue;
      const k = x * 1000 + y;
      if (!buckets.has(k)) buckets.set(k, []);
      buckets.get(k).push(p);
      out.push(p);
    }
    return out.sort((a, b) => a.y - b.y);
  });
}
export function inkRanges(g, X, Y, k, w, h) {
  if (!levels || top !== peaks[0]) plan();
  const tier = k < 0.014 ? 0 : k < 0.033 ? 1 : k < 0.075 ? 2 : 3;
  const width = [580, 325, 197, 136][tier];
  g.save();
  g.imageSmoothingEnabled = true;
  // The minimap repaints frequently. Skip all mountain rows outside its small window.
  const rows = levels[tier],
    margin = k * (width * 1.4 + 100);
  let low = 0,
    high = rows.length;
  while (low < high) {
    const mid = (low + high) >> 1;
    if (Y(rows[mid].y) < -margin) low = mid + 1;
    else high = mid;
  }
  for (let i = low; i < rows.length; i++) {
    const p = rows[i],
      x = X(p.x),
      y = Y(p.y);
    if (y > h + margin) break;
    const r = k * Math.min(p.guard ? 194 : Infinity, width * (0.58 + 0.46 * p.score) + p.r * 0.41);
    if (x < -r || x > w + r || y < -r || y > h + r) continue;
    g.drawImage(stamp(p.kind, p.n), x - r, y - r * 1.11, r * 2, r * 1.83);
  }
  g.restore();
}
