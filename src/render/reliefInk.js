// Hillshade for the atlas. Each range grows from the same crags that stop travellers on the ground.
import { stillCanvas } from './canvas.js';
import { peaks } from '../world/relief.js';
import { crags, passes } from '../world/gloam.js';
import { hash2 } from '../core/math.js';
import { regionAt } from '../world/regions.js';
import { scarps, lip } from '../world/scarps.js';

// Valley, lit rock, summit. The pass through Pale Exile reads differently from the black basalt of the Spine.
const shadow = [
  [20, 14, 37],
  [140, 119, 163],
  [243, 213, 191],
];
const ice = [
  [36, 53, 81],
  [146, 181, 198],
  [255, 249, 218],
];
const ochre = [
  [58, 34, 43],
  [183, 113, 72],
  [255, 219, 146],
];
const pine = [
  [20, 37, 46],
  [111, 137, 124],
  [238, 216, 165],
];
const stone = [
  [44, 38, 48],
  [148, 114, 91],
  [246, 216, 166],
];
function palette(p) {
  const id = regionAt(p.x, p.y).id;
  if (id === 'pale' || id === 'abyss') return ice;
  if (id === 'cinder' || id === 'glass') return ochre;
  if (id === 'shadow' || id === 'march') return shadow;
  if (id === 'forest' || id === 'glade' || id === 'spore') return pine;
  return stone;
}

// Small overlapping fields let the close-up minimap sample a much finer relief without allocating
// a continent-sized texture. Absolute coordinates keep the folds continuous across tile boundaries.
const span = 3072,
  grain = new Float32Array(256 * 256);
let first, tiles;
const details = new Map();
const sat = (v) => Math.max(0, Math.min(1, v));
function noise(x, y) {
  const i = Math.floor(x),
    j = Math.floor(y),
    u = x - i,
    v = y - j,
    a = i & 255,
    b = (i + 1) & 255,
    c = (j & 255) * 256,
    d = ((j + 1) & 255) * 256;
  return (1 - v) * (grain[c + a] * (1 - u) + grain[c + b] * u) + v * (grain[d + a] * (1 - u) + grain[d + b] * u);
}
function plan() {
  if (tiles && first === peaks[0]) return;
  first = peaks[0];
  tiles = new Map();
  details.clear();
  for (let i = 0; i < grain.length; i++) grain[i] = hash2(i % 256, i >> 8) - 0.5;
  function add(p, spine) {
    const r = p.r * (spine ? 5.6 : 4.3),
      extent = r + 280,
      summit = {
        x: p.x,
        y: p.y,
        r,
        z: 0.72 + 0.22 * p.seed + 0.18 * noise(p.x / 990, p.y / 990),
        colors: spine ? shadow : palette(p),
      };
    for (let i = Math.floor((p.x - extent) / span); i <= Math.floor((p.x + extent) / span); i++)
      for (let j = Math.floor((p.y - extent) / span); j <= Math.floor((p.y + extent) / span); j++) {
        const key = i * 1000 + j;
        if (!tiles.has(key)) tiles.set(key, { x: i * span, y: j * span, points: [] });
        tiles.get(key).points.push(summit);
      }
  }
  for (const p of peaks) add(p, false);
  for (const p of crags) add(p, true);
}
// The picture of a tile, `step` units to a pixel. It pauses after every few rows: see finish() and advance().
const ROWS = 12;
function* hillshade(tile, step) {
  const width = span / step,
    n = width + 2,
    field = new Float32Array(n * n),
    colors = new Array(n * n),
    im = stillCanvas(width, width),
    g = im.getContext('2d'),
    pic = g.createImageData(width, width);
  const cuts = passes.filter(
    (p) => Math.abs(p.x - tile.x - span / 2) < span / 2 + 600 && Math.abs(p.y - tile.y - span / 2) < span / 2 + 600,
  );
  // Reject flat pixels before evaluating either noise or hill slopes.
  const block = 16,
    blocks = Math.ceil(n / block),
    grid = Array.from({ length: blocks * blocks }, () => []);
  for (const p of tile.points) {
    const x = (p.x - tile.x) / step + 0.5,
      y = (p.y - tile.y) / step + 0.5,
      r = (p.r + 136) / step;
    for (let j = Math.max(0, Math.floor((y - r) / block)); j < blocks && j <= (y + r) / block; j++)
      for (let i = Math.max(0, Math.floor((x - r) / block)); i < blocks && i <= (x + r) / block; i++)
        grid[j * blocks + i].push(p);
  }
  for (let j = 0, k = 0; j < n; j++) {
    if (j % ROWS === ROWS - 1) yield;
    for (let i = 0; i < n; i++, k++) {
      const near = grid[Math.floor(j / block) * blocks + Math.floor(i / block)];
      if (!near.length) continue;
      const x = tile.x + (i - 0.5) * step,
        y = tile.y + (j - 0.5) * step;
      // Warp the valleys but keep summit positions grounded. The smaller folds branch down the flanks.
      const lean = noise(x / 330, y / 330),
        tilt = noise(x / 295 + 39, y / 295),
        u = x + lean * 164 + noise(x / 104, y / 104) * 77,
        v = y + tilt * 164 + noise(x / 92, y / 92) * 73;
      let z = 0;
      for (const p of near) {
        const dx = u - p.x,
          dy = v - p.y,
          d = dx * dx + dy * dy;
        if (d >= p.r * p.r) continue;
        const h = (1 - Math.sqrt(d) / p.r) * p.z;
        if (h > z) {
          z = h;
          colors[k] = p.colors;
        }
      }
      if (!z) continue;
      const fold = noise(u / 184 + 9, v / 184) + noise(u / 87, v / 87) * 0.42 + noise(x / 47 + 2, y / 47) * 0.17;
      z += Math.min(0.3, z, 0.98 - z) * (0.14 - Math.abs(fold)) * 1.15;
      for (const gate of cuts) z *= sat((Math.hypot(gate.x - x, gate.y - y) - 168) / 240);
      field[k] = z;
    }
  }
  // Northwest light, with a thin warm crest where two steep faces meet. Alpha feathers into the biome below.
  const f = field;
  for (let j = 1, m = 0; j <= width; j++) {
    if (j % ROWS === 0) yield;
    for (let i = 1; i <= width; i++, m += 4) {
      const k = j * n + i,
        h = f[k];
      if (!h) continue;
      const dx = f[k + 1] - f[k - 1],
        dy = f[k + n] - f[k - n],
        steep = Math.sqrt(dx * dx + dy * dy + step * step * 0.000004),
        slope = (0.73 * dx + 0.68 * dy) / steep,
        edge = (4 * h - f[k + 1] - f[k - 1] - f[k + n] - f[k - n]) / step,
        [dark, rock, cap] = colors[k],
        lit = sat(0.3 + 0.72 * slope + 0.48 * h + edge * 45),
        snow = sat((h - (rock === ice[1] ? 0.53 : 0.68)) * 3 + 0.45 * slope + edge * 54);
      for (let ch = 0; ch < 3; ch++) pic.data[m + ch] = (dark[ch] + lit * (rock[ch] - dark[ch])) * (1 - snow) + cap[ch] * snow;
      pic.data[m + 3] = 255 * sat(h * 2.4);
    }
  }
  g.putImageData(pic, 0, 0);
  return im;
}
function finish(job) {
  let step;
  do step = job.next();
  while (!step.done);
  return step.value;
}
// Goes on with a picture for about two milliseconds. Returns it once it is done.
function advance(job) {
  const until = performance.now() + 2;
  let step;
  do step = job.next();
  while (!step.done && performance.now() < until);
  return step.value;
}

// Bake a continental view under roads. At close range, refine just the visible tiles.
export function printRanges(g) {
  plan();
  for (const t of tiles.values()) g.drawImage(finish(hillshade(t, 32)), t.x, t.y, span, span);
}
let making = null; // the fine picture in progress: { tile, job }
export function inkRanges(g, X, Y, k, w, h) {
  if (k <= 0.102) return;
  plan();
  const alpha = sat((k - 0.102) * 18);
  g.save();
  g.globalAlpha = alpha;
  let shown = 0,
    wanted = null; // until its picture is made a tile shows the coarse sheet below
  for (const t of tiles.values()) {
    const x = X(t.x),
      y = Y(t.y),
      r = k * span;
    if (x > w || y > h || x + r < 0 || y + r < 0) continue;
    const print = details.get(t);
    if (!print) {
      if (!wanted || making?.tile === t) wanted = t;
      continue;
    }
    details.delete(t);
    details.set(t, print);
    shown++;
    g.drawImage(print, x, y, r, r);
  }
  if (wanted) {
    if (making?.tile !== wanted) making = { tile: wanted, job: hillshade(wanted, 12) };
    const print = advance(making.job);
    if (print) {
      details.set(wanted, print);
      shown++;
      making = null;
    }
  }
  // Recycle distant tiles, even after a long journey with a zoomed-in minimap. The ones in view have all moved to the end.
  for (const t of details.keys()) {
    if (details.size <= Math.max(32, shown)) break;
    details.delete(t);
  }
  g.restore();
}
// Broken ink lines show the steep sides, leaving the actual openings blank.
export function printCliffs(g, coastal) {
  g.save();
  g.lineJoin = 'round';
  for (const s of scarps) {
    if (s.coastal !== coastal) continue;
    for (const side of [-1, 1]) {
      for (const [offset, col, w] of [
        [12, '#16162caa', 53],
        [-13, '#ffebb696', 23],
      ]) {
        g.beginPath();
        g.strokeStyle = col;
        g.lineWidth = w;
        for (let u = s.pass + 44; u < s.span - 30; u += 32) {
          const x = s.x + side * u;
          g.lineTo(x, lip(s, x) + offset);
        }
        g.stroke();
      }
    }
  }
  g.restore();
}
