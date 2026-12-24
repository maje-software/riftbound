// Vesperra. Saltwater washes, sandbars and graded paths sit beneath independent upright silhouettes.
import { islandWater } from './littoral.js';
import { drawChasms } from './chasms.js';
import { nearChasm } from '../world/chasms.js';
import { drawBanks } from './terraceArt.js';
import { ctx as g, cam, inView, W, H, stillCanvas } from './canvas.js';
import { hash2, terrainNoise as noise, terrainHash as grain, terrainSmooth as smooth } from '../core/math.js';
import { state } from '../core/state.js';
import { land, gate, inlandDistance, coast } from '../world/tide.js';
import { townGround, roads, coastTrails } from '../world/coast.js';
import { terrainZ } from '../world/elevation.js';
import { rockFace, nearPath } from '../world/scarps.js';
import { drawGrove } from './coastGroves.js';
import { drawScarps } from './scarps.js';
import { drawPilots } from './pilots.js';
import { harbourGround } from '../world/harbours.js';
import { patrols, stations } from '../world/pilots.js';
import { illuminate } from './hills.js';
import { tileStore } from './tiles.js';

const span = 480,
  pitch = 3,
  size = span / pitch;
const soil = [
  [69, 118, 97],
  [167, 117, 60],
  [44, 99, 93],
  [76, 98, 117],
  [144, 73, 79],
  [81, 65, 95],
];

// A small bleed keeps the tiles continuous at fractional zoom. Blend neighbouring watersheds
// inland, but trace the actual walkable shoreline for the surf and sand.
function* paint(tx, ty) {
  const tile = stillCanvas(size + 2, size + 2);
  const c = tile.getContext('2d'),
    im = c.createImageData(size + 2, size + 2);
  const lobes = land
    .map((h, i) => [h, soil[i]])
    .filter(
      ([h]) =>
        Math.abs(h.x - span * (tx + 0.5)) < h.rx * 1.2 + span / 2 + 420 &&
        Math.abs(h.y - span * (ty + 0.5)) < h.ry * 1.2 + span / 2 + 420,
    );
  for (let row = -1; row <= size; row += SHARE) {
    if (row > 0) yield;
    paintRows(im.data, lobes, tx, ty, row, Math.min(size, row + SHARE - 1));
  }
  c.putImageData(im, 0, 0);
  return tile;
}
const SHARE = 16; // rows of pixels, a millisecond or two
function paintRows(out, lobes, tx, ty, from, to) {
  for (let row = from, k = (from + 1) * (size + 2) * 4; row <= to; row++) {
    const y = ty * span + (row + 0.5) * pitch;
    for (let col = -1; col <= size; col++, k += 4) {
      const x = tx * span + (col + 0.5) * pitch;
      let depth = -999,
        r = 0,
        b = 0,
        a = 0,
        weight = 0;
      for (const [h, p] of lobes) {
        const margin = inlandDistance(h, x, y);
        depth = Math.max(depth, margin);
        if (margin < -35) continue;
        const w = (35 + margin) ** 2;
        r += p[0] * w;
        a += p[1] * w;
        b += p[2] * w;
        weight += w;
      }
      const detail = noise(x, y, 24, 387) - 0.5,
        broad = noise(x, y, 148, 168) - 0.5,
        chip = grain(x, y, 32) - 0.5;
      const d = depth + detail * 9 + chip * 2;
      let t;
      if (d < 0) {
        const foam =
          smooth(-12, -2, d) +
          0.46 * (1 - smooth(1, 6, Math.abs(d + 24 + detail * 23))) +
          0.22 * (1 - smooth(1, 5, Math.abs(d + 52 + detail * 15 + broad * 50)));
        const shallow = smooth(-308, -16, d + broad * 56);
        r = 13 + shallow * 20 + foam * 155;
        a = 57 + shallow * 96 + foam * 75;
        b = 84 + shallow * 74 + foam * 54;
        t = broad * 26 + chip * 6 + detail * 11 + (noise(x * 0.28, y, 13, 167) - 0.5) * 10;
      } else {
        const f = smooth(18, 94, d + detail * 36 + broad * 52);
        r = 210 * (1 - f) + (r / weight) * f;
        a = 177 * (1 - f) + (a / weight) * f;
        b = 113 * (1 - f) + (b / weight) * f;
        const wet = 1 - smooth(0, 20, d);
        t =
          chip * 17 +
          Math.max(0, noise(x, y, 45, 271) - 0.61) * 32 +
          (noise(x * 1.3, y, 8, 388) - 0.5) * 10 +
          detail * 22 +
          broad * 40 +
          (noise(x, y, 61, 63) - 0.5) * 27 -
          wet * 47 +
          Math.max(0, detail + broad * 0.6 - 0.25) * 21;
      }
      out[k] = r + t;
      out[k + 1] = a + t;
      out[k + 2] = b + t * 0.78;
      out[k + 3] = 255;
    }
  }
}
const tiles = tileStore(span, 72, paint);
export function seabed() {
  // Each reaches half a dot under the next one. Edge to edge the background shone through as a thin line.
  const more = 0.5;
  tiles.draw((tile, x, y) => g.drawImage(tile, 1, 1, size + more, size + more, x, y, span + more * pitch, span + more * pitch));
  tiles.ahead();
}
let paths;
// Exclude the same roadside strip as before without scanning the whole island's
// path list for every tuft of grass in the camera.
const trailCells = new Map();
const keyAt = (x, y) => (x >> 7) + 1024 * (y >> 7);
function buildTrails() {
  return coastTrails().map((path) => {
    const points = path.map((p) => {
      for (let i = (p.x - 49) >> 7; i <= (p.x + 49) >> 7; i++)
        for (let j = (p.y - 49) >> 7; j <= (p.y + 49) >> 7; j++) {
          const key = i + 1024 * j;
          if (!trailCells.has(key)) trailCells.set(key, []);
          trailCells.get(key).push(p);
        }
      return { x: p.x, z: p.y - terrainZ(p.x, p.y) };
    });
    // (nx, nz) points across the trail, as it is seen on the slope.
    for (const [i, p] of points.entries()) {
      const a = points[Math.max(0, i - 1)],
        b = points[Math.min(points.length - 1, i + 1)],
        len = Math.hypot(b.x - a.x, b.z - a.z);
      p.nx = (a.z - b.z) / len;
      p.nz = (b.x - a.x) / len;
    }
    return points;
  });
}
const onTrack = (x, y) => trailCells.get(keyAt(x, y))?.some((p) => Math.abs(p.x - x) < 49 && Math.abs(p.y - y) < 49);
// The layers of a trail: [width, colour]. Each is one shape for all trails in view. Where two meet their colours do not add up, so
// a path opens into the road instead of lying across it.
const LAYERS = [
  [86, '#3423371c'],
  [72, '#62453176'],
  [60, '#c9915587'],
  [46, '#d9ab6a72'],
];
// The parts of a trail in view, [first, last], each with a point outside at both ends.
function stretches(path) {
  const runs = [];
  let from = -1;
  for (let i = 0; i <= path.length; i++) {
    const seen = i < path.length && inView(path[i].x, path[i].z, 80);
    if (seen && from < 0) from = i;
    else if (!seen && from >= 0) {
      runs.push([Math.max(0, from - 1), Math.min(path.length - 1, i)]);
      from = -1;
    }
  }
  return runs;
}
// The grit on sixteen points of a trail as two paths, a dark and a pale one.
const grit = new Map();
function gritOf(key, path, part, scale) {
  const id = key >> 10;
  let paths = grit.get(key);
  if (paths) return paths;
  grit.set(key, (paths = [new Path2D(), new Path2D()]));
  for (let i = part * 16; i < Math.min(path.length, part * 16 + 16); i++) {
    const p = path[i];
    for (let j = 0; j < 8; j++) {
      const side = (hash2(i + j * 777, id) - 0.5) * 86 * scale,
        along = (hash2(id + i, j) - 0.5) * 25,
        x = p.x + side * p.nx + along * p.nz,
        y = p.z + side * p.nz - along * p.nx,
        r = 1 + hash2(j, i) * 4,
        turn = 0.3 * side;
      paths[(j + 1) % 2].moveTo(x + r * Math.cos(turn), y + r * Math.sin(turn));
      paths[(j + 1) % 2].ellipse(x, y, r, 1.6, turn, 0, Math.PI * 2);
    }
  }
  return paths;
}
// Adds the outline of a stretch of trail to the path: `half` to either side of its middle, round at both ends. All of them turn the
// same way round, so that shapes that overlap fill as one.
function ribbon(points, from, to, half) {
  const { atan2, PI } = Math,
    a = points[from],
    b = points[to],
    start = atan2(a.nz, a.nx),
    end = atan2(b.nz, b.nx);
  g.moveTo(a.x + a.nx * half, a.z + a.nz * half);
  for (let i = from + 1; i <= to; i++) g.lineTo(points[i].x + points[i].nx * half, points[i].z + points[i].nz * half);
  g.arc(b.x, b.z, half, end, end - PI, true);
  for (let i = to - 1; i >= from; i--) g.lineTo(points[i].x - points[i].nx * half, points[i].z - points[i].nz * half);
  g.arc(a.x, a.z, half, start + PI, start, true);
}
function trails() {
  const seen = []; // [number, points, scale, first, last]
  for (const [id, points] of paths.entries())
    for (const run of stretches(points)) seen.push([id, points, id < roads.length ? 1 : 0.62, ...run]);
  if (!seen.length) return;
  for (const [width, colour] of LAYERS) {
    g.beginPath();
    for (const [, points, scale, from, to] of seen) ribbon(points, from, to, (width * scale) / 2);
    g.fillStyle = colour;
    g.fill();
  }
  // Two wheel ruts.
  g.beginPath();
  for (const [, points, scale, from, to] of seen)
    for (const off of [-13 * scale, 13 * scale])
      for (let i = from; i <= to; i++) {
        const { x, z, nx, nz } = points[i];
        if (i === from) g.moveTo(x + nx * off, z + nz * off);
        else g.lineTo(x + nx * off, z + nz * off);
      }
  g.save();
  g.lineCap = g.lineJoin = 'round';
  g.strokeStyle = '#74513442';
  g.lineWidth = 4;
  g.stroke();
  g.restore();
  let done = -1; // two stretches of one trail can share a part
  for (const [id, points, scale, from, to] of seen)
    for (let part = from >> 4; part <= to >> 4; part++) {
      const key = id * 1024 + part;
      if (key <= done) continue;
      done = key;
      const [dark, pale] = gritOf(key, points, part, scale);
      g.fillStyle = '#43273642';
      g.fill(dark);
      g.fillStyle = '#fee39278';
      g.fill(pale);
    }
}
const groundCover = new Map();
function undergrowth(k, x, y, i, j) {
  const v = Math.floor(grain(i, j, 376) * 15),
    id = k * 15 + v;
  let sprite = groundCover.get(id);
  if (!sprite) {
    sprite = stillCanvas(182, 128);
    const c = sprite.getContext('2d'),
      next = (() => {
        let n = 0;
        return () => grain(id, n++, 770);
      })();
    c.translate(90, 85);
    const hue = vegetation[k];
    for (let q = 0; q < 28; q++) {
      const a = next() * 6.283,
        r = Math.sqrt(next()),
        d = 48 * r * Math.cos(a),
        f = 27 * r * Math.sin(a);
      c.fillStyle = q % 3 === 0 ? hue + '28' : '#14112b22';
      c.beginPath();
      c.ellipse(d, f, 6 + next() * 18, 1 + next() * 4, a * 0.04, 0, 6.283);
      c.fill();
      if (q % 4 === 0) {
        c.fillStyle = q % 8 ? '#322234b3' : '#edce8b91';
        c.beginPath();
        c.ellipse(d - 3, f - 4, 3 + next() * 5, 1 + next() * 2, -0.3, 0, 6.283);
        c.fill();
      }
      if (q < 19) continue;
      for (let n = -1; n <= 1; n++) {
        const dx = 10 * n + next() * 6,
          h = 6 + next() * 19;
        c.fillStyle = '#150f2b8c';
        c.beginPath();
        c.moveTo(d - 3, f + 2);
        c.lineTo(d + dx, f - h);
        c.lineTo(d + 4, f);
        c.fill();
        c.fillStyle = hue + 'd2';
        c.beginPath();
        c.moveTo(d - 1, f - 4);
        c.lineTo(d + dx, f - h);
        c.lineTo(d + 3, f - 1);
        c.fill();
        if (v % 4 === 2 && n % 2) {
          c.fillStyle = n === 1 ? '#f8daa5' : '#f7886c';
          c.beginPath();
          c.ellipse(d + dx, f - h, 3, 2.2, -0.16, 0, 6.283);
          c.fill();
        }
      }
    }
    groundCover.set(id, sprite);
  }
  const ratio = 0.53 + grain(i, j, 844) * 0.49;
  g.drawImage(sprite, x - 90 * ratio, y - 85 * ratio, 182 * ratio, 128 * ratio);
}
const vegetation = ['#9cce6c', '#ffd277', '#86ca99', '#a3beca', '#ff9064', '#cc85ee'];
// Leave a few paces of clean beach on either side of an old wreck.
function isolated(i, j, seed) {
  for (let u = i - 1; u <= i + 1; u++)
    for (let v = j - 1; v <= j + 1; v++) {
      if ((u !== i || v !== j) && grain(u, v, 24) < seed) return false;
    }
  return true;
}
// What one cell of the grid holds. It never changes, so it is worked out once: null for nothing, { wave } on open water, or
// what grows there: cover (undergrowth), groves ([variety, x, z, littoral]) and fly (the phase of a glowing insect).
const GRID = 63,
  CELLS = 12000; // a view shows about eight hundred
const cells = new Map();
function cellAt(i, j) {
  const key = i * 65536 + j;
  let cell = cells.get(key);
  if (cell === undefined) {
    if (cells.size >= CELLS) cells.clear();
    cells.set(key, (cell = plan(i, j)));
  }
  return cell;
}
function plan(i, j) {
  const x = (i + grain(i, j, 10)) * GRID,
    y = (j + grain(i, j, 9)) * GRID,
    seed = grain(i, j, 24);
  const h = coast(x, y);
  if (!h) return seed > 0.57 ? null : { wave: true, x, y, seed };
  if (rockFace(x, y, 18) || nearPath(x, y, 6) || nearChasm(x, y, 34) || onTrack(x, y)) return null;
  if (harbourGround(x, y, 45) || stations.some((v) => Math.hypot(v.x - x, v.y - y) < 249)) return null;
  const k = land.indexOf(h),
    z = y - terrainZ(x, y);
  const cluster = noise(x, y, 193, 112);
  // The littoral has broken spars and weathered arches. Higher ground
  // alternates between quiet clearings and stands of related trees.
  const inlet = inlandDistance(h, x, y);
  if (inlet > 43 && inlet < 124 && seed < 0.102 && isolated(i, j, seed) && !townGround(x, y) && !nearChasm(x, y, 78))
    return { k, x, z, groves: [[grain(i, j, 142), x, z, true]] };
  const cell = { k, x, z, cover: seed > 0.59 || cluster > 0.67, groves: [] };
  if (
    seed < 0.046 + 0.53 * cluster * cluster &&
    !townGround(x, y) &&
    !patrols.some((p) => Math.hypot(p.x - x, p.y - y) < 128) &&
    !nearChasm(x, y, 87) &&
    !rockFace(x, y, 76) &&
    !nearPath(x, y, 44) &&
    coast(x, y, 56) &&
    !land.some((p) => Math.hypot(p.x - x, p.y - y) < 151) &&
    Math.hypot(gate.x - x, gate.y - y) > 221
  ) {
    const woodland = cluster > 0.62;
    const variety = grain(i, j, 146);
    cell.groves.push([woodland && variety < 0.72 ? variety * 0.32 : variety, x, z]);
    const xx = x + 61,
      yy = y + 19;
    if (
      woodland &&
      grain(i, j, 921) > 0.6 &&
      coast(xx, yy, 65) &&
      !onTrack(xx, yy) &&
      !nearChasm(xx, yy, 85) &&
      !rockFace(xx, yy, 68) &&
      !townGround(xx, yy)
    )
      cell.groves.push([grain(i, j, 896), xx, yy - terrainZ(xx, yy)]);
  } else if (seed > 0.82 && coast(x, y, 74)) cell.fly = grain(i, j, 516) * 7;
  return cell.cover || cell.groves.length || cell.fly !== undefined ? cell : null;
}
// The glint on the water in eight strengths, so that all of one strength are one stroke: hundreds are in view at sea.
const swell = Array.from({ length: 8 }, (_, n) => ({ ink: `rgba(148,238,248,${(0.05 + (0.22 * n) / 7).toFixed(3)})`, at: [] }));
function scatter() {
  const grown = [];
  for (let j = Math.floor((cam.y - 84) / GRID); j <= (cam.y + H + 336) / GRID; j++)
    for (let i = Math.floor((cam.x - 102) / GRID); i <= (cam.x + W + 102) / GRID; i++) {
      const cell = cellAt(i, j);
      if (!cell) continue;
      if (!cell.wave) {
        grown.push(cell, i, j);
        continue;
      }
      const wave = Math.sin(state.time * 1.24 + cell.seed * 80);
      swell[Math.round((wave + 1) * 3.5)].at.push(cell.x + 5 * wave, cell.y, cell.seed);
    }
  g.lineWidth = 2;
  for (const { ink, at } of swell) {
    if (!at.length) continue;
    g.strokeStyle = ink;
    g.beginPath();
    for (let n = 0; n < at.length; n += 3) {
      const u = at[n],
        y = at[n + 1];
      g.moveTo(u - 16, y);
      g.quadraticCurveTo(u, y - 4, u + 6 + at[n + 2] * 18, y);
    }
    g.stroke();
    at.length = 0;
  }
  for (let n = 0; n < grown.length; n += 3) {
    const { k, x, z, cover, groves, fly } = grown[n];
    if (cover) undergrowth(k, x, z, grown[n + 1], grown[n + 2]);
    for (const [variety, u, v, littoral] of groves) drawGrove(k, variety, u, v, littoral);
    if (fly === undefined) continue;
    const t = state.time * 0.6 + fly;
    g.globalAlpha = 0.4 + 0.29 * Math.sin(t);
    g.fillStyle = vegetation[k];
    g.beginPath();
    g.ellipse(x + 18 * Math.sin(t), z - 18 + 9 * Math.cos(t * 2.3), 2, 2.1, 0, 0, 6.283);
    g.fill();
    g.globalAlpha = 1;
  }
}
export function drawCoast() {
  paths ??= buildTrails();
  seabed();
  islandWater(state.time);
  drawBanks(g, cam.x, cam.y, W, H, 0, true);
  trails();
  illuminate(g);
  drawScarps(true);
  drawChasms();
  scatter();
  drawPilots();
}
