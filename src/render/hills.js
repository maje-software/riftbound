// Paint the sloping ground and its decals together, then draw upright scenery and creatures at their feet.
import { viewCache } from './viewCache.js';
import { sunlight, hour } from '../world/day.js';
import { beginGround, finishGround, canvas, ctx, cam, W, H, liveCanvas, stillCanvas } from './canvas.js';
import { landZ as ground } from '../world/landforms.js';
import { shelfZ } from '../world/scarps.js';
import { layerOf } from '../world/layers.js';
import { pocketAt } from '../core/constants.js';
import { debugOn } from '../debug/console.js';
import { drapeGl } from './drapeGl.js';
import { tileStore } from './tiles.js';

function landZ(x, y) {
  return shelfZ(x, y, ground(x, y), true);
}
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
  const tile = stillCanvas(size + 2, size + 2);
  const west = stillCanvas(size + 2, size + 2);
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
  west.getContext('2d').putImageData(second, 0, 0);
  return [tile, west];
}
const lights = tileStore(span, 140, function* (tx, ty) {
  return lightTile(tx, ty); // about a millisecond
});
const lightView = viewCache();
export function illuminate(g) {
  const zone = layerOf(cam.y);
  const underground =
    zone === 'deep' || (pocketAt(cam.x + W / 2, cam.y + H / 2) && pocketAt(cam.x + W / 2, cam.y + H / 2) !== 'tide');
  const daylight = sunlight(),
    k = underground ? 0.79 : zone === 'sky' ? 0.58 : 0.66 + 0.34 * daylight;
  const direction = Math.sin(((hour() - 12.55) * Math.PI) / 12) * (2 * daylight - 1);
  const mix = underground ? 0 : Math.max(0, Math.min(1, 0.5 + direction * 0.93));
  // In full daylight a single fixed tile set can stay in use for many frames.
  // During a blend, keep both original draws and their continuously varying opacity.
  if (k === 1 && (mix === 0 || mix === 1) && g === layer) lightView(g, mix, (target) => paintLight(target, k, mix));
  else paintLight(g, k, mix);
  lights.ahead();
}
function paintLight(g, k, mix) {
  g.save();
  lights.draw(([dawn, dusk], x, y) => {
    if (mix < 0.99) {
      g.globalAlpha = k * (1 - mix);
      g.drawImage(dawn, 1, 1, size, size, x, y, span, span);
    }
    if (mix > 0.01) {
      g.globalAlpha = k * mix;
      g.drawImage(dusk, 1, 1, size, size, x, y, span, span);
    }
  });
  g.restore();
}
let sheet,
  layer,
  extended = 0, // the rows of the sheet in use. It only grows: at another zoom it needs a few more or fewer
  active = false;
const overscan = 235;
export function beginLandscape() {
  if (!sheet) {
    sheet = liveCanvas(1, 1, { alpha: false });
    layer = sheet.getContext('2d');
  }
  const w = canvas.width,
    h = canvas.height,
    s = w / W; // one scale for both directions: setZoom() in render/canvas.js
  extended = h + Math.ceil(overscan * s);
  if (sheet.width !== w || sheet.height < extended) {
    sheet.width = w;
    sheet.height = extended;
  }
  layer.save();
  layer.setTransform(s, 0, 0, s, 0, 0);
  layer.fillStyle = '#112738';
  layer.fillRect(0, 0, W, extended / s + 1);
  active = true;
  beginGround(layer, overscan);
}
// For a painter that failed before it had projected its ground: what it left on the sheet (save()s, a clip, an opacity) goes
// with a new size, or the ground would stay broken.
export function recoverLandscape() {
  if (!active) return;
  sheet.width = 1;
  finishGround();
  active = false;
}
// The lattice is fixed to the map. Retain a small apron so walking across a
// cell edge doesn't require sampling the whole hillside again. Keep raw heights
// at full precision until zoom is applied, just like the original row buffers.
let patch;
function heightPatch(col, north, cell, cols, rows) {
  if (
    patch &&
    patch.cell === cell &&
    col >= patch.col &&
    north >= patch.north &&
    col + cols <= patch.col + patch.cols &&
    north + rows * cell <= patch.north + patch.rows * cell
  )
    return patch;
  const pad = 6;
  col -= pad;
  north -= pad * cell;
  cols += 2 * pad;
  rows += 2 * pad;
  const values = new Float64Array((cols + 1) * (rows + 1));
  for (let j = 0, i = 0; j <= rows; j++) for (let k = 0; k <= cols; k++) values[i++] = landZ((col + k) * cell, north + j * cell);
  return (patch = { col, north, cell, cols, rows, values });
}
let previous = new Float32Array(0),
  row = new Float32Array(0);
// A wide view has more cells: 3,300 copies a frame at the widest, a fifth of the frame. It gets a lattice half as fine, and
// under half the copies. By the width of the view in map units, not by the pixels: a large screen at full quality shows as
// much map as a small one and has as many cells.
const latticeCell = () => (W > 1800 ? 51 : 34);
// Each cell shares corner heights with its neighbours. Its transform is the local tangent
// plane. The overlap bound follows the difference of opposing slopes, avoiding hairline gaps.
function drape(g) {
  const w = canvas.width,
    h = extended,
    sx = w / W,
    sy = sx;
  // Sample a fixed lattice in map units. Screen-relative cells slide over a slope
  // as the camera pans, making textures and the crest of the cliff undulate.
  // On the coarser lattice a merged run may also leave the surface by two pixels instead of half a one: that halves the
  // copies again (1,280 to 600 in hilly country, a sixth of the frame), and no seam shows, not even on snow.
  const cell = latticeCell(),
    fit = cell > 34 ? 2 : Math.max(0.36 * sy, 0.5); // how far a merged run may leave the surface, in pixels
  const col = Math.floor(cam.x / cell),
    north = Math.floor(cam.y / cell) * cell;
  const left = (col * cell - cam.x) * sx,
    stepX = cell * sx,
    stepY = cell * sy;
  const cols = Math.ceil((w - left) / stepX);
  if (row.length <= cols) {
    previous = new Float32Array(cols + 1);
    row = new Float32Array(cols + 1);
  }
  const grid = heightPatch(col, north, cell, cols, Math.ceil((h / sy + cam.y - north) / cell) + 1);
  const stride = grid.cols + 1;
  let start = ((north - grid.north) / cell) * stride + col - grid.col;
  for (let k = 0; k <= cols; k++) previous[k] = grid.values[start + k] * sy;
  for (let j0 = 0; ; j0++) {
    const worldY = north + j0 * cell,
      y = (worldY - cam.y) * sy;
    if (y >= h) break;
    start += stride;
    for (let k = 0; k <= cols; k++) row[k] = grid.values[start + k] * sy;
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
      for (let j = end + 1; j <= Math.min(k + 12 - ((((k + col) % 12) + 12) % 12), cols); j++) {
        const twist = (a - previous[j] - d + row[j]) * 0.25;
        if (Math.abs(twist) > fit) break;
        const rise = (previous[j] - a + row[j] - d) / (2 * (j - k));
        let fits = true;
        for (let u = k + 1; u < j; u++) {
          const z = rise * (u - k) - twist;
          if (Math.abs(previous[u] - a - z) > fit || Math.abs(row[u] - d - z - 2 * twist) > fit) {
            fits = false;
            break;
          }
        }
        if (!fits) break;
        end = j;
      }
      const x = Math.round(left + k * stepX),
        width = Math.round(left + end * stepX) - x,
        b = previous[end],
        e = row[end];
      const shear = (a - b + d - e) / (2 * (end - k) * stepX),
        scale = 1 + (a + b - d - e) / (2 * stepY);
      const twist = (a - b - d + e) * 0.25,
        overlap = 1 + Math.ceil(Math.abs(twist) * 1.6);
      // Skip a completely hidden strip only after projecting both ends, including
      // the seam overlap and any reversed slopes on a cliff.
      const dy = y - a + twist + shear * (x - left - k * stepX);
      if (dy + Math.max(0, shear * width) + Math.max(-scale * overlap, scale * (stepY + overlap)) < -1) {
        k = end;
        continue;
      }
      g.setTransform(1, shear, 0, scale, x, dy);
      g.drawImage(sheet, x, y - overlap, width, stepY + overlap * 2, 0, -overlap, width, stepY + overlap * 2);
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
  layer.restore();
  finishGround();
  active = false;
  ctx.save();
  const s = canvas.width / W;
  if (!debugOn.gldrape || !drapeGl(ctx, sheet, canvas.width, canvas.height, cam.x, cam.y, s, latticeCell(), landZ)) drape(ctx);
  ctx.setTransform(matrix);
}
