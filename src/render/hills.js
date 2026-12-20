// Paint the sloping ground and its decals together, then draw upright scenery and creatures at their feet.
import { sunlight, hour } from '../world/day.js';
import { beginGround, finishGround, canvas, ctx, cam, W, H } from './canvas.js';
import { landZ as ground } from '../world/landforms.js';
import { shelfZ } from '../world/scarps.js';
import { layerOf } from '../world/layers.js';
import { pocketAt } from '../core/constants.js';

function landZ(x, y) {
  return shelfZ(x, y, ground(x, y), true);
}
const tiles = new Map();
const pitch = 9,
  size = 64,
  span = size * pitch;
// One padded height grid serves the local normal and the longer ridge sample.
// Matching the offsets to the texel pitch lets adjacent pixels share their work.
const pad = 12,
  grid = size + pad * 2,
  heights = new Float32Array(grid * grid);
const local = 3,
  ridge = 11 + grid * 9;
// A cached sunlight pass follows the actual surface normal. Cool hollows and warm crests are
// painted under the silhouettes so hero colours stay readable on both sides of a ridge.
function lightTile(tx, ty) {
  const key = tx + 512 * ty;
  if (tiles.has(key)) return tiles.get(key);
  const tile = document.createElement('canvas');
  const west = document.createElement('canvas');
  tile.width = tile.height = size + 2;
  west.width = west.height = tile.width;
  const c = tile.getContext('2d'),
    im = c.createImageData(tile.width, tile.height),
    second = c.createImageData(tile.width, tile.height);
  function pixel(out, i, exposure) {
    const bright = exposure > 0;
    out[i] = bright ? 255 : 17;
    out[i + 1] = bright ? 228 : 27;
    out[i + 2] = bright ? 148 : 58;
    out[i + 3] = Math.min(bright ? 81 : 117, Math.abs(exposure) * (bright ? 195 : 278));
  }
  for (let j = -pad, n = 0; j < size + pad; j++) {
    const y = ty * span + (j + 0.5) * pitch;
    for (let k = -pad; k < size + pad; k++) heights[n++] = landZ(tx * span + (k + 0.5) * pitch, y);
  }
  for (let j = -1, i = 0; j <= size; j++)
    for (let k = -1; k <= size; k++, i += 4) {
      const n = (j + pad) * grid + k + pad,
        z = heights[n];
      const a = heights[n - local],
        b = heights[n + local],
        d = heights[n - local * grid],
        e = heights[n + local * grid];
      const slope = ((b - a) * 0.7 + (e - d) * 0.85) / (2 * local * pitch);
      const hollow = (4 * z - a - b - d - e) / 32;
      const relief = Math.max(-1, Math.min(1, (z - 66) / 68));
      const broad = (heights[n + ridge] - heights[n - ridge]) / 256;
      const ao = hollow + relief * 0.114;
      const broadWest = (heights[n + ridge - 22] - heights[n - ridge + 22]) / 256;
      const evening = ((-b + a) * 0.7 + (e - d) * 0.85) / (2 * local * pitch);
      pixel(im.data, i, slope * 1.03 + broad * 0.57 + ao);
      pixel(second.data, i, evening * 1.03 + broadWest * 0.57 + ao);
    }
  c.putImageData(im, 0, 0);
  if (tiles.size >= 140) tiles.delete(tiles.keys().next().value);
  west.getContext('2d').putImageData(second, 0, 0);
  const pair = [tile, west];
  tiles.set(key, pair);
  return pair;
}
export function illuminate(g) {
  g.save();
  const zone = layerOf(cam.y);
  const underground =
    zone === 'deep' || (pocketAt(cam.x + W / 2, cam.y + H / 2) && pocketAt(cam.x + W / 2, cam.y + H / 2) !== 'tide');
  const daylight = sunlight(),
    k = underground ? 0.79 : zone === 'sky' ? 0.58 : 0.66 + 0.34 * daylight;
  const direction = Math.sin(((hour() - 12.55) * Math.PI) / 12) * (2 * daylight - 1);
  const mix = underground ? 0 : Math.max(0, Math.min(1, 0.5 + direction * 0.93));
  const matrix = g.getTransform(), sx = matrix.a, sy = matrix.d;
  // The slope gradients vary across nine world units. Cache the expanded, blended
  // sun map at device resolution and scroll it by whole pixels. Rebuild before
  // either sunlight coefficient can change an opacity by one byte.
  const steady = sx === lastSx && sy === lastSy;
  lastSx = sx;
  lastSy = sy;
  if (steady && !matrix.b && !matrix.c && sx > 0 && sy > 0 && canvas.width * canvas.height < 3500000) {
    const x = Math.round(-matrix.e), y = Math.round(-matrix.f);
    const w = Math.ceil(W * sx), h = Math.ceil(H * sy);
    const dawn = mix < 0.99 ? k * (1 - mix) : 0, dusk = mix > 0.01 ? k * mix : 0;
    if (!light || light.sx !== sx || light.sy !== sy || x < light.x || y < light.y ||
        x + w > light.x + light.c.width || y + h > light.y + light.c.height ||
        Math.abs(light.dawn - dawn) + Math.abs(light.dusk - dusk) > 1 / 120) {
      const c = light?.c ?? document.createElement('canvas');
      const margin = 128;
      const left = x - margin, top = y - margin;
      if (c.width !== w + 2 * margin || c.height !== h + 2 * margin) {
        c.width = w + 2 * margin;
        c.height = h + 2 * margin;
      }
      const l = c.getContext('2d');
      l.resetTransform();
      l.clearRect(0, 0, c.width, c.height);
      l.setTransform(sx, 0, 0, sy, -left, -top);
      lights(l, left / sx, top / sy, c.width / sx, c.height / sy, k, mix);
      light = { c, x: left, y: top, sx, sy, dawn, dusk };
    }
    g.resetTransform();
    g.drawImage(light.c, light.x - x, light.y - y);
  } else lights(g, cam.x, cam.y, W, H, k, mix);
  g.restore();
}
let light, lastSx, lastSy;
function lights(g, x, y, w, h, k, mix) {
  for (let iy = Math.floor(y / span); iy <= (y + h) / span; iy++)
    for (let ix = Math.floor(x / span); ix <= (x + w) / span; ix++) {
      const [dawn, dusk] = lightTile(ix, iy);
      if (mix < 0.99) {
        g.globalAlpha = k * (1 - mix);
        g.drawImage(dawn, 1, 1, size, size, ix * span, iy * span, span, span);
      }
      if (mix > 0.01) {
        g.globalAlpha = k * mix;
        g.drawImage(dusk, 1, 1, size, size, ix * span, iy * span, span, span);
      }
    }
}
let sheet,
  layer,
  active = false;
const overscan = 235;
export function beginLandscape() {
  if (!sheet) {
    sheet = document.createElement('canvas');
    layer = sheet.getContext('2d', { alpha: false });
  }
  const w = canvas.width,
    h = canvas.height,
    sy = h / H;
  const extended = h + Math.ceil(overscan * sy);
  if (sheet.width !== w || sheet.height !== extended) {
    sheet.width = w;
    sheet.height = extended;
  }
  layer.save();
  layer.setTransform(w / W, 0, 0, sy, 0, 0);
  layer.fillStyle = '#112738';
  layer.fillRect(0, 0, W, H + overscan + 1);
  active = true;
  beginGround(layer, overscan);
}
export function recoverLandscape() {
  if (!active) return;
  layer.restore();
  finishGround();
  active = false;
}
let previous = new Float32Array(0),
  row = new Float32Array(0);
// Each cell shares corner heights with its neighbours. Its transform is the local tangent
// plane. The overlap bound follows the difference of opposing slopes, avoiding hairline gaps.
function drape(g) {
  const w = canvas.width,
    h = sheet.height,
    sx = w / W,
    sy = canvas.height / H;
  const step = Math.max(32, Math.round(Math.max(1, sx) * 44)),
    cols = Math.ceil(w / step);
  if (row.length <= cols) {
    previous = new Float32Array(cols + 1);
    row = new Float32Array(cols + 1);
  }
  for (let k = 0; k <= cols; k++) previous[k] = landZ(cam.x + (k * step) / sx, cam.y) * sy;
  for (let y = 0; y < h; y += step) {
    for (let k = 0; k <= cols; k++) row[k] = landZ(cam.x + (k * step) / sx, cam.y + (y + step) / sy) * sy;
    // Most of a meadow shares one plane. Coalesce cells only when every sampled
    // corner (including the interior ones) fits within a pixel of the displayed
    // surface. Keep the fine mesh on ledges, overhangs and sharply curved slopes.
    for (let k = 0; k < cols;) {
      const a = previous[k],
        d = row[k];
      let end = k + 1;
      if (y - Math.max(a, previous[end]) > canvas.height + 4) {
        k++;
        continue;
      }
      for (let j = end + 1; j <= Math.min(k + 10, cols); j++) {
        const twist = (a - previous[j] - d + row[j]) * 0.25;
        if (Math.abs(twist) > 0.65) break;
        const rise = (previous[j] - a + row[j] - d) / (2 * (j - k));
        let fits = true;
        for (let u = k + 1; u < j; u++) {
          const z = rise * (u - k) - twist;
          if (Math.abs(previous[u] - a - z) > 0.65 || Math.abs(row[u] - d - z - 2 * twist) > 0.65) {
            fits = false;
            break;
          }
        }
        if (!fits) break;
        end = j;
      }
      const x = k * step,
        width = (end - k) * step,
        b = previous[end],
        e = row[end];
      const shear = (a - b + d - e) / (2 * width),
        scale = 1 + (a + b - d - e) / (2 * step);
      const twist = (a - b - d + e) * 0.25,
        overlap = 1 + Math.ceil(Math.abs(twist) * 1.6);
      g.setTransform(1, shear, 0, scale, x, y - a + twist);
      g.drawImage(sheet, x, y - overlap, width, step + overlap * 2, 0, -overlap, width, step + overlap * 2);
      k = end;
    }
    const swap = previous;
    previous = row;
    row = swap;
  }
}
// Called once per scene inside its outer world-space save/translate. Leave that same transform
// on the display canvas so the rest of each scene keeps its original camera and restore pair.
export function projectLandscape() {
  if (!active) return;
  const matrix = layer.getTransform();
  illuminate(layer);
  layer.restore();
  recoverLandscape();
  ctx.save();
  drape(ctx);
  ctx.setTransform(matrix);
}
