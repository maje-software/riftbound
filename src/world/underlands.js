// The wild Underroads. The world, both charts and the painter share each chamber and pass.
import { DEEP, OVERWORLD_WIDTH as width, world } from '../core/constants.js';
import { worldSeed } from '../core/seed.js';
import { clamp, terrainHash } from '../core/math.js';
import { deriveSeed } from '../rng.js';
import { regionAt } from './regions.js';
import { descents } from './crossings.js';
import { citadel } from './citadel.js';

const provinces = {
  forest: 'Rootsea',
  plains: 'Rootsea',
  glade: 'Rootsea',
  cinder: 'Furnace Deeps',
  ashfall: 'Furnace Deeps',
  abyss: 'Furnace Deeps',
  pale: 'Frost Cathedral',
  spore: 'Lantern Fen',
  shadow: 'Violet Halls',
  glass: 'Amber Fault',
  claw: 'Amber Fault',
  cairn: 'Bonefields',
  march: 'Bonefields',
  isle: 'Drowned Coast',
};
export const underRegion = (x, y) => provinces[regionAt(x, y).id];
export const galleries = [],
  lakes = [],
  roofs = [],
  camps = [],
  ropes = [];
const index = new Map(),
  size = 768;
const key = (i, j) => i + j * 256;
const sector = (v) => Math.floor(v / size);
export const localRock = (x, y) => index.get(key(sector(x), sector(y)));
function register(o, type, pad = 0) {
  const [l, t, r, b] = o.box;
  for (let i = sector(l - pad); i <= sector(r + pad); i++)
    for (let j = sector(t - pad); j <= sector(b + pad); j++) {
      const k = key(i, j);
      if (!index.has(k)) index.set(k, { rooms: [], lakes: [], old: [], roofs: [] });
      index.get(k)[type].push(o);
    }
}
export function nearbyRock(x, y, w, h) {
  const visible = new Set();
  for (let i = sector(x); i <= sector(x + w); i++)
    for (let j = sector(y); j <= sector(y + h); j++) {
      const cell = index.get(key(i, j));
      if (cell) for (const q of cell.rooms) visible.add(q);
    }
  return visible;
}

function add(q) {
  q.biome = underRegion(q.x, q.y);
  galleries.push(q);
  register(q, 'rooms');
  return q;
}
const bounds = (x, y, rx, ry) => [x - rx, y - ry, x + rx, y + ry];
function chamber(x, y, rx, ry, seed) {
  return add({ x, y, rx, ry, seed, box: bounds(x, y, rx, ry) });
}
export function contour(h, a) {
  return 0.87 + 0.069 * Math.sin(a * 3 + h.seed) + 0.046 * Math.cos(a * 7 - h.seed) + 0.015 * Math.sin(a * 17 + h.seed * 3);
}
function bore(a, b, half, seed) {
  const dx = b.x - a.x,
    dy = b.y - a.y;
  const line = [];
  const count = Math.max(2, Math.ceil(Math.hypot(dx, dy) / 405));
  for (let k = 0; k <= count; k++) {
    const f = k / count;
    const bend = Math.sin(Math.PI * f) * (Math.sin(seed + f * 5.5) * 0.128 + 0.03 * Math.sin(11 * f));
    line.push([a.x + dx * f + dy * bend, a.y + dy * f - dx * bend]);
  }
  const xx = line.map((p) => p[0]),
    yy = line.map((p) => p[1]);
  add({
    line,
    half,
    seed,
    x: (a.x + b.x) / 2,
    y: (a.y + b.y) / 2,
    box: [Math.min(...xx) - half, Math.min(...yy) - half, Math.max(...xx) + half, Math.max(...yy) + half],
  });
}
export function insidePass(t, x, y, r) {
  const [l, top, right, b] = t.box;
  if (x < l + r || x > right - r || y < top + r || y > b - r || r >= t.half) return false;
  for (let i = 1; i < t.line.length; i++) {
    const [ax, ay] = t.line[i - 1],
      u = t.line[i][0] - ax,
      v = t.line[i][1] - ay;
    const f = clamp(((x - ax) * u + (y - ay) * v) / (u * u + v * v), 0, 1);
    if ((x - ax - u * f) ** 2 + (y - ay - v * f) ** 2 < (t.half - r) ** 2) return true;
  }
  return false;
}
export function wildFloor(cell, x, y, r) {
  for (const q of cell.roofs) if ((x - q.x) ** 2 + (y - q.y) ** 2 < (q.r + r) ** 2) return false;
  for (const h of cell.rooms) {
    if (h.line) {
      if (insidePass(h, x, y, r)) return true;
      continue;
    }
    const u = (x - h.x) / h.rx,
      v = (y - h.y) / h.ry;
    const d = u * u + v * v;
    if (d > 1.05) continue;
    const pad = r / Math.min(h.rx, h.ry);
    if (pad > 0.73) continue;
    if (d < (0.73 - pad) ** 2 || d < (contour(h, Math.atan2(v, u)) - pad) ** 2) return true;
  }
  return false;
}
export function inPool(cell, x, y, r) {
  for (const p of cell.lakes) if (((x - p.x) / (p.rx + r)) ** 2 + ((y - p.y) / (p.ry + r)) ** 2 < 1) return true;
  return false;
}
// Preserve the locked vault rings. Only the authored tunnels cross them and the Blackwake apron.
function protect(x, y, r) {
  const q = { x, y, r, box: bounds(x, y, r, r) };
  roofs.push(q);
  register(q, 'roofs', 128);
}
const stops = [
  [2, 4, 'Lantern Rest'],
  [6, 7, 'Briarhold'],
  [2, 17, 'The Pearl Wharf'],
  [8, 13, 'Coalsong'],
  [11, 3, 'Gloam Crossing'],
  [13, 15, 'The Ossuary'],
  [16, 5, 'Winter Market'],
  [18, 12, 'The Lower Kilns'],
  [21, 8, 'Glowcap Colony'],
  [24, 3, 'The Honey Vault'],
  [26, 16, 'Brass Harbour'],
  [28, 10, 'Last Light'],
];
export function carveUnderlands(halls, tunnels, mouths) {
  for (const h of halls) {
    register({ ...h, box: bounds(h.x, h.y, h.r, h.r) }, 'old', 96);
    if (h.kind === 'vault') protect(h.x, h.y, 636);
  }
  protect(citadel.x, citadel.y, 3330);
  for (const t of tunnels) register(t, 'old', 96);
  const seed = deriveSeed(worldSeed, 'underroads:roots');
  const cols = 30,
    rows = 20,
    nodes = [];
  const rand = (id, k) => terrainHash(id, k, seed);
  function closest(q, filter) {
    let winner,
      distance = Infinity;
    for (const h of nodes) {
      const d = (q.x - h.x) ** 2 + (q.y - h.y) ** 2;
      if (d < distance && (!filter || filter(h))) {
        winner = h;
        distance = d;
      }
    }
    return winner;
  }
  // Warp the rows along two different fault lines. A branch from every cell
  // leads north or west, with more ways around the protected vaults and basin.
  for (let j = 0; j < rows; j++)
    for (let i = 0; i < cols; i++) {
      const id = i + j * cols;
      const u = i + 0.5 + 0.64 * (rand(id, 0) - 0.5) + Math.sin(1.26 * j + 0.27 * i) * 0.39;
      const v = j + 0.5 + 0.66 * (rand(id, 1) - 0.5) + Math.sin(0.97 * i - 0.36 * j) * 0.36;
      let x = (width * clamp(u, 0.3, cols - 0.3)) / cols;
      let y = DEEP + (world.h * clamp(v, 0.3, rows - 0.3)) / rows;
      // Never use a sealed treasure room or the middle of the citadel as a junction.
      for (const q of roofs) {
        const dx = x - q.x,
          dy = y - q.y,
          d = Math.hypot(dx, dy);
        if (d >= q.r + 550) continue;
        const angle = Math.atan2(dy, dx);
        x = q.x + (q.r + 550) * Math.cos(angle);
        y = q.y + (q.r + 550) * Math.sin(angle);
      }
      const h = chamber(x, y, 752 + rand(id, 2) * 1040, 701 + rand(id, 3) * 807, rand(id, 4) * 6.28);
      h.id = id;
      nodes.push(h);
      const branch = roofs.some((o) => Math.hypot(x - o.x, y - o.y) < o.r + 4400) ? 0.5 : rand(id, 15);
      if (i && (!j || branch < 0.82)) bore(h, nodes[id - 1], 256 + rand(id, 5) * 437, h.seed);
      if (j && (!i || branch > 0.18)) bore(h, nodes[id - cols], 253 + rand(id, 6) * 394, h.seed + 2);
      const diag = rand(id, 7);
      if (i && j && diag < 0.17) bore(h, nodes[id - cols - 1], 238, h.seed + 3);
      if (i < cols - 1 && j && diag > 0.84) bore(h, nodes[id - cols + 1], 257, h.seed + 4);
    }
  for (const m of descents) {
    const rope = { x: m.target.x, y: DEEP + m.target.y, name: m.name };
    ropes.push(rope);
    // The entire footprint of the opening has a floor, including the far tips.
    const h = chamber(m.cx, DEEP + m.cy, m.rx * 1.86 + 250, m.ry * 1.9 + 290, rand(m.x, 11) * 6.28);
    bore(rope, closest(rope), 356, h.seed);
  }
  for (const m of mouths) {
    const h = { x: m.x, y: m.y + DEEP };
    bore(h, closest(h), 176, rand(m.x, 14) * 6.28);
  }
  // Move a stop to the nearest free hollow when its grid cell falls in a protected hall.
  const free = (h) =>
    !h.name &&
    !roofs.some((o) => Math.hypot(o.x - h.x, o.y - h.y) < o.r + 510) &&
    !halls.some((o) => Math.hypot(o.x - h.x, o.y - h.y) < o.r + 520) &&
    !ropes.some((o) => Math.hypot(o.x - h.x, o.y - h.y) < 600);
  for (const [i, j, name] of stops) {
    const h = closest(nodes[i + j * cols], free);
    h.name = name;
    camps.push(h);
  }
  // Seeded pools stay clear of the old passages, vaults and all daylight landings.
  for (const h of nodes) {
    if (h.name || rand(h.id, 10) > 0.39) continue;
    const x = h.x + (rand(h.id, 11) > 0.5 ? 1 : -1) * h.rx * 0.33,
      y = h.y;
    if (
      halls.some((q) => Math.hypot(q.x - x, q.y - y) < q.r + 600) ||
      roofs.some((q) => Math.hypot(q.x - x, q.y - y) < q.r + 600) ||
      descents.some((q) => Math.abs(q.cx - x) < q.rx + 740 && Math.abs(q.cy + DEEP - y) < q.ry + 740) ||
      tunnels.some((q) => insidePass(q, x, y, -480))
    )
      continue;
    const rx = 204 + rand(h.id, 12) * 157,
      ry = rx * 0.64;
    if (
      x < rx + 60 ||
      x > width - rx - 60 ||
      nodes.some((q) => q !== h && Math.hypot(q.x - x, q.y - y) < rx + (q.name ? 380 : 110))
    )
      continue;
    const p = { x, y, rx, ry, biome: h.biome, box: bounds(x, y, rx, ry) };
    lakes.push(p);
    register(p, 'lakes', 112);
  }
  return nodes;
}
