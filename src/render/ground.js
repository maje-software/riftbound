// Baked terrain, live scenery and blood world. Refine the preview without blocking character selection.
import { eastGround } from './eastGround.js';
import GroundWorker from './eastGround.js?worker&inline';
import { waypoints } from '../world/waypoints.js';
import TerrainWorker from './terrain.worker.js?worker&inline';
import { paintCorruption } from './terrain.js';
import { coverState, groundCover } from './landscape.js';
import { OVERWORLD_WIDTH, terrainStep as targetStep, world } from '../core/constants.js';
import { terrainSeed, worldSeed } from '../core/seed.js';
import { state } from '../core/state.js';
import { blood, worldBloodAmount } from '../encounters/blood.js';
import { H, W, cam, canvas, ctx } from './canvas.js';
import { bakeMap, prepareWater } from './riverbed.js';
import { shadowSprite } from './trees.js';
import { obstacles, plainsPlants, trees, respawnPoint } from '../world/map.js';
export let terrainStep = Math.max(48, targetStep);
let bloodStep = terrainStep;

export function terrainCanvas(w, h) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return c;
}
export let groundTextures;
// The ground under the view (terrain, detail veil, rocks) is painted once into a cache a little larger than the screen, at the
// screen's resolution, and each frame copies its part of it: one image copy instead of a texture, a full-screen pattern and
// every rock. It is painted again when the view nears its edge, the zoom or resolution changes, or what it shows changes.
const MARGIN = 320;
let cache, worker, pending, ready;
let canPrefetch =
  typeof Worker !== 'undefined' && typeof OffscreenCanvas !== 'undefined' && typeof createImageBitmap === 'function';
function bounds(x, y, w, h, s, margin = MARGIN) {
  const left = Math.max(0, Math.floor((x - margin) * s) / s),
    top = Math.max(0, Math.floor((y - margin) * s) / s),
    width = Math.min(OVERWORLD_WIDTH, x + w + margin) - left,
    height = Math.min(world.h, y + h + margin) - top;
  return { x: left, y: top, w: width, h: height, s, margin, tex: groundTextures[0], cover: coverState() };
}
function contains(box, x, y, w, h) {
  return box && x >= box.x && y >= box.y && x + w <= box.x + box.w + 0.001 && y + h <= box.y + box.h + 0.001;
}
function paintCache(box, bitmap) {
  const { x, y, w, h, s, tex } = box;
  const c = cache?.canvas ?? terrainCanvas(1, 1),
    pw = Math.ceil(w * s),
    ph = Math.ceil(h * s);
  if (c.width !== pw || c.height !== ph) {
    c.width = pw;
    c.height = ph;
  }
  const g = c.getContext('2d', { alpha: false });
  if (bitmap) {
    g.resetTransform();
    g.drawImage(bitmap, 0, 0);
    bitmap.close();
  }
  g.setTransform(s, 0, 0, s, -x * s, -y * s);
  if (!bitmap) {
    g.drawImage(tex, x / terrainStep, y / terrainStep, w / terrainStep, h / terrainStep, x, y, w, h);
    eastGround(
      g,
      x,
      y,
      w,
      h,
      waypoints?.find((p) => p.id === 'march'),
      terrainSeed,
    );
  }
  groundCover(x, y, w, h, g);
  cache = { ...box, canvas: c };
}
// The expensive road, garden and patina passes are static. Paint ahead of travel
// off the game thread. After a teleport the lower-resolution atlas is already
// available. Browsers without workers use the identical synchronous painter. A stale response must never displace a newer view.
function stopPrefetch() {
  worker?.terminate();
  canPrefetch = false;
  pending = worker = null;
}
async function prefetch(box) {
  pending = box;
  try {
    if (!worker) {
      worker = new GroundWorker();
      worker.onerror = stopPrefetch;
      worker.onmessage = ({ data }) => {
        ready = { ...pending, bitmap: data };
        pending = null;
      };
    }
    const { x, y, w, h, s, tex } = box,
      step = terrainStep;
    const left = Math.max(0, Math.floor(x / step) - 1),
      top = Math.max(0, Math.floor(y / step) - 1);
    const source = await createImageBitmap(
      tex,
      left,
      top,
      Math.min(tex.width - left, Math.ceil(w / step) + 3),
      Math.min(tex.height - top, Math.ceil(h / step) + 3),
    );
    if (!worker) return source.close();
    const gate = waypoints?.find((p) => p.id === 'march');
    worker.postMessage({ x, y, w, h, s, step, left, top, source, gate: gate && { x: gate.x, y: gate.y }, seed: terrainSeed }, [
      source,
    ]);
  } catch {
    stopPrefetch();
  }
}
export function drawContinuousGround() {
  const x = Math.max(0, cam.x - 24),
    y = Math.max(0, cam.y - 24),
    w = Math.min(OVERWORLD_WIDTH, cam.x + W + 24) - x,
    h = Math.min(world.h, cam.y + H + 24) - y;
  if (w <= 0 || h <= 0) return;
  const corruption = worldBloodAmount();
  if (corruption === 0) {
    // Keep the overscan and texture within one moderate backing store, even on
    // a 4K monitor with maximum zoom. The display and actors remain full size.
    const ratio = canvas.width / W;
    const s = Math.min(ratio, Math.sqrt(12500000 / ((w + MARGIN * 2) * (h + MARGIN * 2))));

    if (ready) {
      const { bitmap, ...box } = ready;
      if (
        contains(box, x, y, w, h) &&
        (!cache || (box.tex === groundTextures[0] && (box.s === s || !contains(cache, x, y, w, h))))
      )
        paintCache(box, bitmap);
      else bitmap.close();
      ready = null;
    }
    const dirty = cache && (cache.s !== s || cache.tex !== groundTextures[0] || cache.cover !== coverState());
    const resizing = canPrefetch && cache && cache.s !== s && contains(cache, x + w / 2, y + h / 2, 0, 0);
    const outside = !contains(cache, x, y, w, h);
    if (!canPrefetch && (outside || dirty)) paintCache(bounds(x, y, w, h, s));
    if (canPrefetch && outside && !resizing) {
      if (!pending) prefetch(bounds(x, y, w, h, s));
      // Preserve rocks, riverbanks and ground contrast before the new tile arrives.
      ctx.drawImage(groundTextures[0], x / terrainStep, y / terrainStep, w / terrainStep, h / terrainStep, x, y, w, h);
      groundCover(x, y, w, h);
      return;
    }
    if (canPrefetch && !pending) {
      const dx = x - cache.x - cache.margin,
        dy = y - cache.y - cache.margin;
      const threshold = 105;
      if (
        cache.s !== s ||
        cache.tex !== groundTextures[0] ||
        cache.cover !== coverState() ||
        (dx > threshold && cache.x + cache.w < OVERWORLD_WIDTH) ||
        (dx < -threshold && cache.x > 0) ||
        (dy > threshold && cache.y + cache.h < world.h) ||
        (dy < -threshold && cache.y > 0)
      ) {
        const lead = (d) => (Math.abs(d) > 30 ? Math.sign(d) * 84 : 0);
        prefetch(bounds(x + lead(dx), y + lead(dy), w, h, s));
      }
    }
    // Copy at native pixel resolution. Drape does the filtered reprojection;
    // a second full-screen bilinear sample softens grass and stone unnecessarily.
    const matrix = ctx.getTransform();
    if (cache.s === s && Math.abs(matrix.a - s) < 0.00001 && Math.abs(matrix.d - s) < 0.00001 && !matrix.b && !matrix.c) {
      ctx.save();
      ctx.resetTransform();
      ctx.drawImage(cache.canvas, Math.round(cache.x * s + matrix.e), Math.round(cache.y * s + matrix.f));
      ctx.restore();
    } else {
      // During a large zoom-out the new margins can overtake the old detail
      // sheet. Use the same underlying world texture until the worker catches up.
      if (resizing && outside)
        ctx.drawImage(groundTextures[0], x / terrainStep, y / terrainStep, w / terrainStep, h / terrainStep, x, y, w, h);
      const q = cache.s;
      ctx.drawImage(cache.canvas, (x - cache.x) * q, (y - cache.y) * q, w * q, h * q, x, y, w, h);
    }
    ctx.fillStyle = `rgba(78,85,148,${0.025 + 0.035 * (0.5 + 0.5 * Math.sin(state.time * 0.19))})`;
    ctx.fillRect(x, y, w, h);
    return;
  }
  // While the blood covers the world it fades in and out: painted live, as before.
  if (corruption < 1)
    ctx.drawImage(groundTextures[0], x / terrainStep, y / terrainStep, w / terrainStep, h / terrainStep, x, y, w, h);
  if (corruption > 0) {
    ctx.save();
    ctx.globalAlpha = corruption;
    ctx.drawImage(bloodWorldTexture, x / bloodStep, y / bloodStep, w / bloodStep, h / bloodStep, x, y, w, h);
    ctx.restore();
  }
  groundCover(x, y, w, h);
  if (corruption < 1) {
    ctx.fillStyle = `rgba(78,85,148,${(1 - corruption) * (0.025 + 0.035 * (0.5 + 0.5 * Math.sin(state.time * 0.19)))})`;
    ctx.fillRect(x, y, w, h);
  }
  if (corruption > 0) {
    ctx.fillStyle = `rgba(150,0,27,${corruption * (0.025 + 0.015 * blood.phase + 0.025 * (0.5 + 0.5 * Math.sin(state.time * 2)))})`;
    ctx.fillRect(x, y, w, h);
  }
}
// Atlas and terrain consumers keep using the preview until a whole replacement is ready.
// Transfer the backing stores directly. No full-resolution readbacks on the game thread.
let bloodWorldTexture;
function adopt(bitmap) {
  const tile = terrainCanvas(bitmap.width, bitmap.height);
  const renderer = tile.getContext('bitmaprenderer');
  if (renderer) renderer.transferFromImageBitmap(bitmap);
  else {
    tile.getContext('2d').drawImage(bitmap, 0, 0);
    bitmap.close();
  }
  return tile;
}
let printer;
function printMap(step, scenery) {
  return new Promise((resolve, reject) => {
    printer ??= new TerrainWorker();
    const timer = setTimeout(() => reject(Error('Terrain worker stalled')), scenery ? 60000 : 9000);
    printer.onerror = () => {
      clearTimeout(timer);
      reject(Error('Terrain worker unavailable'));
    };
    printer.onmessage = ({ data }) => {
      clearTimeout(timer);
      try {
        if (data.error) throw Error(data.error);
        const [land, red] = data.layers.map(adopt);
        groundTextures = [land];
        bloodWorldTexture = red;
        terrainStep = bloodStep = step;
        resolve();
      } catch (e) {
        reject(e);
      }
    };
    printer.postMessage(
      {
        step,
        seed: terrainSeed,
        scenery,
        width: Math.ceil(OVERWORLD_WIDTH / step),
        height: Math.ceil(world.h / step),
      },
      scenery ? [scenery.shadowSprite] : [],
    );
  });
}
// A snapshot of art coordinates, not full game entities. Tree positions and colours may change during play.
async function refine() {
  try {
    const shadow = await createImageBitmap(shadowSprite);
    await printMap(targetStep, {
      shadowSprite: shadow,
      trees: trees.map(({ x, y, scale }) => ({ x, y, scale })),
      obstacles: obstacles.map(({ x, y, r }) => ({ x, y, r })),
      plainsPlants: plainsPlants.map(({ x, y, type, scale, phase }) => ({ x, y, type, scale, phase })),
    });
  } catch {
    // A constrained browser may refuse the larger atlas. Keep the complete playable preview.
  } finally {
    printer?.terminate();
    printer = null;
  }
}
// The portable eastern playtest always uses the same island seed. Decode both full-resolution
// ground layers once so the first fights never race a second world bake or a GPU readback.
let suppliedGround = false;
async function baseLayer(name) {
  const image = new Image();
  image.decoding = 'async';
  image.src = globalThis.__riftArt[name];
  await image.decode();
  if (image.naturalWidth !== Math.ceil(OVERWORLD_WIDTH / targetStep) || image.naturalHeight !== Math.ceil(world.h / targetStep))
    throw Error('Terrain dimensions differ');
  return typeof createImageBitmap === 'function' ? await createImageBitmap(image) : image;
}
export async function setupGround() {
  prepareWater();
  if (
    globalThis.__eastTest &&
    worldSeed === 12345 &&
    targetStep === 16 &&
    globalThis.__riftArt?.['east-terrain'] &&
    globalThis.__riftArt?.['east-corruption']
  ) {
    try {
      const [normal, red] = await Promise.all([baseLayer('east-terrain'), baseLayer('east-corruption')]);
      groundTextures = [normal];
      bloodWorldTexture = red;
      terrainStep = bloodStep = targetStep;
      suppliedGround = true;
      return;
    } catch {
      /* Use the normal terrain generator in browsers without an appropriate WebP decoder. */
    }
  }

  if (targetStep < terrainStep && canPrefetch) {
    try {
      await printMap(terrainStep, null);
      return;
    } catch {
      printer?.terminate();
      printer = null;
    }
  }
}
export function setupGroundDetails() {
  if (suppliedGround) return;
  if (groundTextures && printer) {
    // The starter clearing is common to the initial selection. Warm the material
    // code and its canvas while the player is reading the character screen.
    if (!globalThis.__eastTest && respawnPoint && canvas.width > 0 && W > 0 && H > 0) {
      const w = W + 48,
        h = H + 48 + 235;
      const s = Math.min(canvas.width / W, Math.sqrt(12500000 / ((w + 2 * MARGIN) * (h + 2 * MARGIN))));
      prefetch(bounds(respawnPoint.x - w / 2, respawnPoint.y - H / 2 - 24, w, h, s));
    }
    setTimeout(refine, 0);
    return;
  }
  // Tests and browsers blocking workers keep a complete, smaller map. The same local painter
  // adds the sharp detail at display resolution when the camera visits an area.
  const step = terrainStep,
    width = Math.ceil(OVERWORLD_WIDTH / step),
    height = Math.ceil(world.h / step);
  const normal = terrainCanvas(width, height);
  bakeMap(normal, step, terrainSeed, { trees, obstacles, plainsPlants, shadowSprite });
  groundTextures = [normal];
  const image = normal.getContext('2d').getImageData(0, 0, width, height);
  paintCorruption({ width, height, pixels: image.data, step, seed: terrainSeed });
  bloodWorldTexture = terrainCanvas(width, height);
  bloodWorldTexture.getContext('2d').putImageData(image, 0, 0);
}
// Release graphics on permanent navigation. A cached page can be restored intact.
if (typeof window !== 'undefined')
  window.addEventListener('pagehide', ({ persisted }) => {
    if (persisted) return;
    stopPrefetch();
    printer?.terminate();
    ready?.bitmap.close();
    if (cache) cache.canvas.width = 0;
    for (const tile of [...(groundTextures || []), bloodWorldTexture]) {
      if (tile?.close) tile.close();
      else if (tile) tile.width = 0;
    }
  });
