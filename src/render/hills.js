// Paint the sloping ground and its decals together, then draw upright scenery and creatures at their feet.
import { beginGround, finishGround, canvas, ctx, cam, W, H } from './canvas.js';
import { landZ } from '../world/landforms.js';
import { layerOf } from '../world/layers.js';
import { pocketAt } from '../core/constants.js';

const tiles = new Map();
const pitch = 9,
  size = 64,
  span = size * pitch;
// A cached sunlight pass follows the actual surface normal. Cool hollows and warm crests are
// painted under the silhouettes so hero colours stay readable on both sides of a ridge.
function lightTile(tx, ty) {
  const key = tx + 512 * ty;
  if (tiles.has(key)) return tiles.get(key);
  const tile = document.createElement('canvas');
  tile.width = tile.height = size + 2;
  const c = tile.getContext('2d'),
    im = c.createImageData(tile.width, tile.height);
  for (let j = -1, i = 0; j <= size; j++)
    for (let k = -1; k <= size; k++, i += 4) {
      const x = tx * span + (k + 0.5) * pitch,
        y = ty * span + (j + 0.5) * pitch,
        z = landZ(x, y);
      const a = landZ(x - 26, y),
        b = landZ(x + 26, y),
        d = landZ(x, y - 26),
        e = landZ(x, y + 26);
      const slope = ((b - a) * 0.7 + (e - d) * 0.85) / 52;
      const hollow = (4 * z - a - b - d - e) / 30;
      const exposure = slope * 1.17 + hollow + (z - 57) * 0.001;
      const bright = exposure > 0;
      im.data[i] = bright ? 255 : 17;
      im.data[i + 1] = bright ? 228 : 27;
      im.data[i + 2] = bright ? 148 : 58;
      im.data[i + 3] = Math.min(bright ? 67 : 113, Math.abs(exposure) * (bright ? 184 : 315));
    }
  c.putImageData(im, 0, 0);
  if (tiles.size >= 140) tiles.delete(tiles.keys().next().value);
  tiles.set(key, tile);
  return tile;
}
function illuminate(g) {
  g.save();
  const zone = layerOf(cam.y);
  g.globalAlpha = zone === 'sky' ? 0.52 : zone === 'deep' ? 0.85 : pocketAt(cam.x + W / 2, cam.y + H / 2) ? 0.76 : 1;
  for (let iy = Math.floor(cam.y / span); iy <= (cam.y + H) / span; iy++)
    for (let ix = Math.floor(cam.x / span); ix <= (cam.x + W) / span; ix++)
      g.drawImage(lightTile(ix, iy), 1, 1, size, size, ix * span, iy * span, span, span);
  g.restore();
}
let sheet,
  layer,
  active = false;
const overscan = 170;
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
    for (let k = 0, x = 0; k < cols; k++, x += step) {
      const a = previous[k],
        b = previous[k + 1],
        d = row[k],
        e = row[k + 1];
      if (y - Math.max(a, b) > canvas.height + 4) continue;
      const shear = (a - b + d - e) / (2 * step),
        scale = 1 + (a + b - d - e) / (2 * step);
      const twist = (a - b - d + e) * 0.25,
        overlap = 1 + Math.ceil(Math.abs(twist) * 1.6);
      g.setTransform(1, shear, 0, scale, x, y - a + twist);
      g.drawImage(sheet, x, y - overlap, step, step + overlap * 2, 0, -overlap, step, step + overlap * 2);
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
