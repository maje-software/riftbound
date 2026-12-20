// Vesperra. Saltwater washes, sandbars and graded paths sit beneath independent upright silhouettes.
import { islandWater } from './littoral.js';
import { course, underbrush } from './traverse.js';
import { drawChasms } from './chasms.js';
import { nearChasm } from '../world/chasms.js';
import { drawBanks } from './terraceArt.js';
import { ctx as g, cam, W, H } from './canvas.js';
import { hash2, terrainNoise as noise, terrainHash as grain, terrainSmooth as smooth } from '../core/math.js';
import { state } from '../core/state.js';
import { land, gate, inlandDistance, coast } from '../world/tide.js';
import { townGround, roads, coastTrails } from '../world/coast.js';
import { terrainZ } from '../world/elevation.js';
import { rockFace, nearPath } from '../world/scarps.js';
import { drawGrove } from './coastGroves.js';
import { plant, outcrop } from './silva.js';
import { drawScarps } from './scarps.js';
import { drawPilots } from './pilots.js';
import { harbourGround } from '../world/harbours.js';
import { outposts, patrols } from '../world/pilots.js';
import { illuminate } from './hills.js';

const tiles = new Map(),
  span = 480,
  pitch = 3,
  size = span / pitch;
const soil = [
  [78, 115, 86],
  [159, 120, 69],
  [48, 93, 85],
  [78, 95, 108],
  [139, 78, 77],
  [78, 67, 94],
];

// A small bleed keeps the tiles continuous at fractional zoom. Blend neighbouring watersheds
// inland, but trace the actual walkable shoreline for the surf and sand.
function paint(tx, ty) {
  const tile = document.createElement('canvas');
  tile.width = tile.height = size + 2;
  const c = tile.getContext('2d'),
    im = c.createImageData(size + 2, size + 2);
  const lobes = land.filter(
    (h) =>
      Math.abs(h.x - span * (tx + 0.5)) < h.rx * 1.2 + span / 2 + 420 &&
      Math.abs(h.y - span * (ty + 0.5)) < h.ry * 1.2 + span / 2 + 420,
  );
  for (let row = -1, k = 0; row <= size; row++) {
    const y = ty * span + (row + 0.5) * pitch;
    for (let col = -1; col <= size; col++, k += 4) {
      const x = tx * span + (col + 0.5) * pitch;
      let depth = -999,
        r = 0,
        b = 0,
        a = 0,
        weight = 0;
      for (const h of lobes) {
        const margin = inlandDistance(h, x, y);
        depth = Math.max(depth, margin);
        if (margin < -35) continue;
        const w = (35 + margin) ** 2,
          p = soil[land.indexOf(h)];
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
          chip * 8 +
          Math.max(0, noise(x, y, 45, 271) - 0.61) * 32 +
          (noise(x * 1.3, y, 8, 388) - 0.5) * 10 +
          detail * 17 +
          broad * 40 +
          (noise(x, y, 61, 63) - 0.5) * 27 -
          wet * 47 +
          Math.max(0, detail + broad * 0.6 - 0.25) * 21;
      }
      im.data[k] = r + t;
      im.data[k + 1] = a + t;
      im.data[k + 2] = b + t * 0.78;
      im.data[k + 3] = 255;
    }
  }
  c.putImageData(im, 0, 0);
  return tile;
}
function seabed() {
  for (let j = Math.floor(cam.y / span); j <= (cam.y + H) / span; j++)
    for (let i = Math.floor(cam.x / span); i <= (cam.x + W) / span; i++) {
      const key = j * 1024 + i;
      let tile = tiles.get(key);
      if (!tile) {
        tile = paint(i, j);
        if (tiles.size >= 72) tiles.delete(tiles.keys().next().value);
        tiles.set(key, tile);
      }
      g.drawImage(tile, 1, 1, size, size, i * span, j * span, span, span);
    }
}
let paths;
// Exclude the same roadside strip as before without scanning the whole island's
// path list for every tuft of grass in the camera.
const trailCells = new Map();
const keyAt = (x, y) => (x >> 7) + 1024 * (y >> 7);
function buildTrails() {
  return coastTrails().map((path) =>
    path.map((p) => {
      for (let i = (p.x - 49) >> 7; i <= (p.x + 49) >> 7; i++)
        for (let j = (p.y - 49) >> 7; j <= (p.y + 49) >> 7; j++) {
          const key = i + 1024 * j;
          if (!trailCells.has(key)) trailCells.set(key, []);
          trailCells.get(key).push(p);
        }
      return { ...p, z: p.y - terrainZ(p.x, p.y) };
    }),
  );
}
const onTrack = (x, y) => trailCells.get(keyAt(x, y))?.some((p) => Math.abs(p.x - x) < 49 && Math.abs(p.y - y) < 49);
// Cache roads after projecting them onto the same vertical profile as the actor.
// A gutter on each strip prevents sampling transparent edges when the camera moves.
const trailsByTile = new Map();
const islandType = ['isle', 'plains', 'forest', 'pale', 'claw', 'shadow'];
const seen = (p, x, y) => p.x > x - 112 && p.x < x + span + 112 && p.z > y - 112 && p.z < y + span + 112;
function strip(x, y) {
  let tile, g;
  for (const [id, path] of paths.entries()) {
    if (!path.some((p) => seen(p, x, y))) continue;
    if (!tile) {
      tile = document.createElement('canvas');
      tile.width = tile.height = span + 4;
      g = tile.getContext('2d');
      g.translate(2 - x, 2 - y);
      g.lineCap = g.lineJoin = 'round';
    }
    drawTrail(g, path, id, x, y);
  }
  return tile || false;
}
function trails() {
  for (let j = Math.floor(cam.y / span); j <= (cam.y + H) / span; j++)
    for (let i = Math.floor(cam.x / span); i <= (cam.x + W) / span; i++) {
      const key = j * 1024 + i;
      if (!trailsByTile.has(key)) {
        if (trailsByTile.size >= 44) trailsByTile.delete(trailsByTile.keys().next().value);
        trailsByTile.set(key, strip(i * span, j * span));
      }
      const tile = trailsByTile.get(key);
      if (tile) g.drawImage(tile, 2, 2, span, span, i * span, j * span, span, span);
    }
}
function drawTrail(g, path, id, ox, oy) {
  g.save();
  g.lineCap = g.lineJoin = 'round';

  const scale = id < roads.length ? 1 : 0.62;
  for (const [w, col, offset] of [
    [86, '#3423371c', 0],
    [72, '#62453176', 0],
    [60, '#c9915587', 0],
    [46, '#d9ab6a72', 0],
    [5, '#74513442', -13],
    [5, '#74513442', 13],
  ]) {
    g.beginPath();
    g.strokeStyle = col;
    g.lineWidth = w * scale;
    for (const p of path) g.lineTo(p.x + p.nx * offset * scale, p.z + p.ny * offset * scale);
    g.stroke();
  }
  for (const [i, p] of path.entries()) {
    if (!seen(p, ox, oy)) continue;
    const q = path[i + 1];
    if (q && id < roads.length) {
      const biome = islandType[land.indexOf(coast(p.x, p.y))] || 'isle';
      course(g, { x: p.x, y: p.z }, { x: q.x, y: q.z }, biome, i, id, 878, 37);
    }
    for (let j = 0; j < (id < roads.length ? 3 : 8); j++) {
      const side = (hash2(i + j * 777, id) - 0.5) * 86 * scale,
        along = (hash2(id + i, j) - 0.5) * 25;
      const x = p.x + side * p.nx + along * p.ny,
        y = p.z + side * p.ny - along * p.nx;
      g.fillStyle = j % 2 ? '#43273642' : '#fee39278';
      g.beginPath();
      g.ellipse(x, y, 1 + hash2(j, i) * 4, 1.6, 0.3 * side, 0, Math.PI * 2);
      g.fill();
    }
  }
  g.restore();
}
function undergrowth(k, x, y, i, j) {
  const type = islandType[k],
    variant = Math.floor(grain(i, j, 376) * 19);
  const width = grain(i, j, 844) * 0.71 + 0.69;
  underbrush(g, type, x, y, variant, width);
  if (grain(i, j, 122) < 0.41) underbrush(g, type, x + 17, y + 6, (variant + 5) % 19, width * 0.76);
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
// Exposure changes from the sheltered quay to the high salt ridge. Keep the wrecks
// along the tideline and bend the living crowns around the foot of their trunks.
const groves = [
  ['coast', 'coconut', 'fan', 'willow', 'linden', 'oak'],
  ['aspen', 'beech', 'pear', 'hornbeam', 'redgum', 'linden'],
  ['spruce', 'fir', 'yew', 'cedar', 'willow', 'hornbeam'],
  ['cedar', 'spruce', 'fir', 'yew', 'blight', 'rime'],
  ['bloodFir', 'scarlet', 'redgum', 'blight', 'smoulder', 'aspen'],
  ['mourner', 'phantom', 'wraith', 'lich', 'violet', 'inkcap'],
];
const islandShrub = [1, 4, 0, 7, 5, 2];
function saltGrove(k, n, x, y) {
  const size = 96 + grain(x, y, 170) * 75;
  const drift = Math.sin(x * 0.013 + state.time * 1.83) + 0.58 * Math.cos(y * 0.012 + state.time * 2.45);
  const rock = n > 0.82 && n < 0.93,
    small = n >= 0.93;
  g.save();
  g.translate(x, y);
  const spread = size * (rock ? 0.25 : small ? 0.2 : 0.4);
  g.beginPath();
  g.ellipse(0.21 * spread, 2, spread, 0.24 * spread, -0.09, 0, Math.PI * 2);
  g.fillStyle = '#1a162b42';
  g.fill();
  g.beginPath();
  g.ellipse(0, 2, spread * 0.46, spread * 0.17, 0, 0, Math.PI * 2);
  g.fillStyle = '#11132170';
  g.fill();
  g.transform(grain(x, y, 231) < 0.5 ? -1 : 1, 0, rock ? 0 : 0.015 * drift, 1, 0, 0);
  const kind = small ? 'briar' + islandShrub[k] : groves[k][Math.floor((n * 6) / 0.82) % 6];
  const result = rock
    ? outcrop(g, 0, 0, spread * 0.88, islandType[k], (n * 8) % 1)
    : plant(g, kind, 0, 0, size * (small ? 0.34 : 1));
  if (result && grain(x, y, 84) > 0.6) plant(g, 'briar' + islandShrub[k], -spread * 0.36, 5, 15 + 23 * n);
  g.restore();
  if (!result) drawGrove(k, n, x, y);
}
function scatter() {
  const grid = 63;
  for (let j = Math.floor((cam.y - 84) / grid); j <= (cam.y + H + 336) / grid; j++)
    for (let i = Math.floor((cam.x - 102) / grid); i <= (cam.x + W + 102) / grid; i++) {
      const x = (i + grain(i, j, 10)) * grid,
        y = (j + grain(i, j, 9)) * grid,
        seed = grain(i, j, 24);
      const h = coast(x, y);
      if (!h) {
        if (seed > 0.57) continue;
        const t = state.time * 1.24 + seed * 80;
        const u = x + 5 * Math.sin(t);
        g.strokeStyle = 'rgba(148,238,248,' + (0.16 + 0.11 * Math.sin(t)) + ')';
        g.lineWidth = 2;
        g.beginPath();
        g.moveTo(u - 16, y);
        g.quadraticCurveTo(u, y - 4, u + 6 + seed * 18, y);
        g.stroke();
        continue;
      }
      if (rockFace(x, y, 18) || nearPath(x, y, 6) || nearChasm(x, y, 34) || onTrack(x, y)) continue;
      if (harbourGround(x, y, 45) || outposts.some((v) => Math.hypot(v.x - x, v.y - y) < 249)) continue;
      const k = land.indexOf(h),
        z = y - terrainZ(x, y);
      const cluster = noise(x, y, 193, 112);
      // The littoral has broken spars and weathered arches. Higher ground
      // alternates between quiet clearings and stands of related trees.
      const inlet = inlandDistance(h, x, y);
      if (inlet > 43 && inlet < 124 && seed < 0.102 && isolated(i, j, seed) && !townGround(x, y) && !nearChasm(x, y, 78)) {
        drawGrove(k, grain(i, j, 142), x, z, true);
        continue;
      }
      if (seed > 0.59 || cluster > 0.67) undergrowth(k, x, z, i, j);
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
        saltGrove(k, woodland && variety < 0.72 ? variety * 0.32 : variety, x, z);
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
        ) {
          saltGrove(k, grain(i, j, 896), xx, yy - terrainZ(xx, yy));
        }
        continue;
      }
      if (!coast(x, y, 74) || seed < 0.42) continue;
      if (seed > 0.82) {
        const t = state.time * 0.6 + grain(i, j, 516) * 7;
        const u = x + 18 * Math.sin(t),
          v = z - 18 + 9 * Math.cos(t * 2.3);
        g.globalAlpha = 0.4 + 0.29 * Math.sin(t);
        g.fillStyle = vegetation[k];
        g.beginPath();
        g.ellipse(u, v, 2, 2.1, 0, 0, 6.283);
        g.fill();
        g.globalAlpha = 1;
      }
    }
}
export function drawCoast() {
  paths ??= buildTrails();
  seabed();
  islandWater(g, state.time);
  drawBanks(0, true);
  trails();
  illuminate(g);
  drawScarps(true);
  drawChasms();
  scatter();
  drawPilots();
}
