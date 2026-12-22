// Baked terrain, live scenery and blood world. Refine the preview without blocking character selection.
import TerrainWorker from './terrain.worker.js?worker&inline';
import { paintTerrain, paintCorruption } from './terrain.js';
import { coverState, groundCover } from './landscape.js';
import { GROW, NORTH_EXPANSION, OVERWORLD_WIDTH, far, terrainStep as targetStep, world } from '../core/constants.js';
import { terrainSmooth } from '../core/math.js';
import { terrainSeed } from '../core/seed.js';
import { state } from '../core/state.js';
import { blood, worldBloodAmount } from '../encounters/blood.js';
import { H, W, cam, canvas, ctx, liveCanvas, stillCanvas } from './canvas.js';
import { paintRivers, paintRoadMask } from './rivers.js';
import { shadowSprite } from './trees.js';
import { obstacles, plainsPlants, trees } from '../world/map.js';
export let terrainStep = Math.max(48, targetStep);
let bloodStep = terrainStep;

// The older name of stillCanvas(), which many files import from here.
export function terrainCanvas(w, h) {
  return stillCanvas(w, h);
}
function roadMask(terrainStep) {
  const tw = Math.ceil(OVERWORLD_WIDTH / terrainStep),
    th = Math.ceil(world.h / terrainStep),
    mask = terrainCanvas(tw, th),
    mc = mask.getContext('2d');
  // Feathered roads baked into the same texture; no outlined bands or dash marks.
  mc.save();
  mc.scale(1 / terrainStep, 1 / terrainStep);
  mc.scale(GROW, GROW);
  mc.translate(1500, NORTH_EXPANSION);
  mc.lineCap = 'round';
  mc.lineJoin = 'round';
  mc.strokeStyle = '#fff';
  const route = (n) => {
    mc.beginPath();
    if (n === 0) {
      mc.moveTo(270, 810);
      mc.bezierCurveTo(520, 790, 690, 850, 870, 810);
      mc.bezierCurveTo(1050, 760, 1160, 700, 1310, 570);
      mc.bezierCurveTo(1450, 450, 1570, 470, 1760, 670);
      mc.bezierCurveTo(1910, 840, 1800, 1080, 1710, 1220);
    } else if (n === 1) {
      mc.moveTo(1320, 570);
      mc.bezierCurveTo(1540, 420, 1720, 420, 1900, 520);
      mc.bezierCurveTo(2070, 620, 2180, 650, 2380, 610);
    } else {
      mc.moveTo(1710, 1220);
      mc.bezierCurveTo(1930, 1330, 2200, 1370, 2500, 1580);
    }
    mc.stroke();
  };
  for (let n = 0; n < 3; n++)
    for (let k = 0; k < 6; k++) {
      mc.globalAlpha = 0.16;
      mc.lineWidth = ((n === 0 ? 105 : 78) - k * 9) / 2.6;
      route(n);
    }
  mc.restore();
  mc.save();
  mc.scale(1 / terrainStep, 1 / terrainStep);
  paintRoadMask(mc);
  mc.restore();
  const pixels = mc.getImageData(0, 0, tw, th).data;
  mask.width = mask.height = 1;
  return { width: tw, height: th, step: terrainStep, seed: terrainSeed, pixels, blood: false };
}
function texture({ width, height, pixels }) {
  const c = terrainCanvas(width, height);
  c.getContext('2d').putImageData(new ImageData(pixels, width, height), 0, 0);
  return c;
}
export let groundTextures;
// The ground under the view (terrain, detail veil, rocks) is painted once into a cache a little larger than the screen, at the
// screen's resolution, and each frame copies its part of it: one image copy instead of a texture, a full-screen pattern and
// every rock. It is painted again when the view nears its edge, the zoom or resolution changes, or what it shows changes.
const MARGIN = 320; // world units of ground painted beyond each edge of the view
let cache = null; // { canvas, g, x, y, w, h, s, tex, cover }
function paintCache(x, y, w, h, s) {
  const cx = Math.max(0, x - MARGIN),
    cy = Math.max(0, y - MARGIN),
    cw = Math.min(OVERWORLD_WIDTH, x + w + MARGIN) - cx,
    ch = Math.min(world.h, y + h + MARGIN) - cy,
    pw = Math.ceil(cw * s),
    ph = Math.ceil(ch * s);
  cache ??= { canvas: liveCanvas(1, 1, { alpha: false }) };
  const c = cache.canvas;
  if (c.width !== pw || c.height !== ph) {
    c.width = pw;
    c.height = ph;
    cache.g = c.getContext('2d', { alpha: false });
  }
  const g = (cache.g ??= c.getContext('2d', { alpha: false }));
  g.setTransform(s, 0, 0, s, -cx * s, -cy * s);
  g.imageSmoothingEnabled = true;
  g.imageSmoothingQuality = 'low';
  g.drawImage(groundTextures[0], cx / terrainStep, cy / terrainStep, cw / terrainStep, ch / terrainStep, cx, cy, cw, ch);
  groundCover(cx, cy, cw, ch, g);
  Object.assign(cache, { x: cx, y: cy, w: cw, h: ch, s, tex: groundTextures[0], cover: coverState() });
}
export function drawContinuousGround() {
  const x = Math.max(0, cam.x - 24),
    y = Math.max(0, cam.y - 24),
    w = Math.min(OVERWORLD_WIDTH, cam.x + W + 24) - x,
    h = Math.min(world.h, cam.y + H + 24) - y;
  if (w <= 0 || h <= 0) return;
  const corruption = worldBloodAmount();
  // A second, corrupted texture is needed only for the Blood God encounter.
  if (refineBlood && terrainStep === targetStep && (blood.state === 'summoning' || corruption > 0)) {
    refineBlood = false;
    setTimeout(() => refine(true), 0);
  }
  if (corruption === 0) {
    const s = canvas.width / W;
    if (
      !cache?.g ||
      cache.s !== s ||
      cache.tex !== groundTextures[0] ||
      cache.cover !== coverState() ||
      x < cache.x ||
      y < cache.y ||
      x + w > cache.x + cache.w ||
      y + h > cache.y + cache.h
    )
      paintCache(x, y, w, h, s);
    ctx.drawImage(cache.canvas, (x - cache.x) * s, (y - cache.y) * s, w * s, h * s, x, y, w, h);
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
  if (corruption < 1) {
    ctx.fillStyle = `rgba(78,85,148,${(1 - corruption) * (0.025 + 0.035 * (0.5 + 0.5 * Math.sin(state.time * 0.19)))})`;
    ctx.fillRect(x, y, w, h);
  }
  if (corruption > 0) {
    ctx.fillStyle = `rgba(150,0,27,${corruption * (0.025 + 0.015 * blood.phase + 0.025 * (0.5 + 0.5 * Math.sin(state.time * 2)))})`;
    ctx.fillRect(x, y, w, h);
  }
}
function bakeGroundDetails() {
  const ctx = groundTextures[0].getContext('2d');
  ctx.save();
  ctx.scale(1 / terrainStep, 1 / terrainStep);
  ctx.save();
  ctx.translate(0, NORTH_EXPANSION);
  const smoothBlend = terrainSmooth;
  // Soft, sparse grasses; much of the ground has been drowned out by the storm.
  for (let i = 0; i < 1080; i++) {
    const gx = ((i * 197) % far(1450)) + 18,
      gy = ((i * 313) % far(3560)) + 20;
    const fade = 1 - smoothBlend(far(960), far(1820), gx);
    ctx.globalAlpha = 0.1 + 0.36 * fade;
    ctx.strokeStyle = i % 3 === 0 ? '#81886a' : '#72795f';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(gx, gy + 5);
    ctx.lineTo(gx - 3, gy - 3);
    ctx.moveTo(gx, gy + 5);
    ctx.lineTo(gx + 4, gy - 4);
    ctx.stroke();
  }
  ctx.globalAlpha = 1;

  // Meadow grasses, dead reeds and low scrub, fading out toward the drowned forest seam.
  for (const plant of plainsPlants) {
    const fade = 1 - smoothBlend(far(1030), far(1460), plant.x);
    if (fade <= 0.02) continue;
    ctx.save();
    ctx.translate(plant.x, plant.y);
    ctx.globalAlpha = fade * 0.82;
    if (plant.type <= 1) {
      ctx.strokeStyle = plant.type === 0 ? '#9a9876' : '#7d8365';
      ctx.lineWidth = 2;
      for (let k = -1; k <= 1; k++) {
        ctx.beginPath();
        ctx.moveTo(k * 3, 5);
        ctx.quadraticCurveTo(k * 5, -3, k * 4 - 2, -9);
        ctx.stroke();
      }
    } else if (plant.type <= 3) {
      ctx.fillStyle = plant.type === 2 ? '#44583d' : '#4e5f42';
      ctx.beginPath();
      ctx.ellipse(0, 1, 7 * plant.scale, 4 * plant.scale, plant.phase, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = plant.type === 2 ? '#d1c08e' : '#b99d90';
      ctx.beginPath();
      ctx.arc(0, -3, 2.1 * plant.scale, 0, Math.PI * 2);
      ctx.fill();
    } else {
      ctx.fillStyle = '#44563c';
      ctx.beginPath();
      ctx.arc(-3, 1, 6 * plant.scale, 0, Math.PI * 2);
      ctx.arc(3, -1, 6 * plant.scale, 0, Math.PI * 2);
      ctx.arc(0, -5, 6 * plant.scale, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  ctx.restore();
  paintRivers(ctx);
  for (const t of trees) {
    const q = t.scale;
    ctx.drawImage(shadowSprite, t.x - 35 * q, t.y - 20 * q, 110 * q, 67 * q);
  }
  // rocks slick with rain.
  for (const o of obstacles) {
    ctx.fillStyle = '#1c262d';
    ctx.beginPath();
    ctx.ellipse(o.x, o.y + 4, o.r * 1.06, o.r * 0.76, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#394853';
    ctx.beginPath();
    ctx.arc(o.x - 3, o.y - 2, o.r * 0.66, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 0.22;
    ctx.fillStyle = '#83929b';
    ctx.beginPath();
    ctx.arc(o.x - o.r * 0.18, o.y - o.r * 0.24, o.r * 0.26, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 1;
  }

  ctx.restore();
}
let bloodWorldTexture;
function bloodSource() {
  const c = groundTextures[0],
    { width, height } = c;
  return {
    width,
    height,
    step: terrainStep,
    seed: terrainSeed,
    blood: true,
    pixels: c.getContext('2d').getImageData(0, 0, width, height).data,
  };
}
let refineBlood = false;
// The loading screen stays until the fine ground is there (or, where it cannot be painted, a quarter of a minute at most):
// begun behind the title screen, it still arrived seconds after a quick start, and the ground snapped from coarse to fine.
let arrived = null,
  fine = Promise.resolve();
export function groundReady() {
  return Promise.race([fine, new Promise((resolve) => setTimeout(resolve, 15000))]);
}
// The fine ground is painted by several workers, a band of rows each: one alone took some ten seconds, and whoever
// started to play before that saw the coarse ground first and then the fine one snap in. The Blood God's needs one.
function refine(corrupt) {
  // Keep the preview in constrained browsers without blob workers, including offline file viewers.
  const workers = [];
  const stop = () => {
    workers.forEach((w) => w.terminate());
    arrived?.();
  };
  try {
    const mask = corrupt ? bloodSource() : roadMask(targetStep),
      { width, height } = mask,
      count = corrupt ? 1 : Math.max(1, Math.min(6, (navigator.hardwareConcurrency || 2) - 2)),
      rows = Math.ceil(height / count);
    let left = count;
    for (let k = 0; k < count; k++) {
      const row = k * rows,
        tall = Math.min(rows, height - row);
      if (tall <= 0) {
        left--;
        continue;
      }
      const worker = new TerrainWorker(),
        pixels = count === 1 ? mask.pixels : mask.pixels.slice(row * width * 4, (row + tall) * width * 4);
      workers.push(worker);
      worker.onerror = stop;
      worker.onmessage = ({ data }) => {
        worker.terminate();
        if (count > 1) mask.pixels.set(data.pixels, row * width * 4);
        else mask.pixels = data.pixels;
        if (--left) return;
        if (corrupt) {
          bloodWorldTexture = texture(mask);
          bloodStep = mask.step;
          return;
        }
        groundTextures[0] = texture(mask);
        terrainStep = mask.step;
        bakeGroundDetails();
        arrived?.();
      };
      worker.postMessage({ ...mask, height: tall, row, pixels }, [pixels.buffer]);
    }
  } catch {
    stop();
  }
}
export function setupGround() {
  const mask = roadMask(terrainStep);
  paintTerrain(mask);
  groundTextures = [texture(mask)];
}
export function setupGroundDetails() {
  bakeGroundDetails();
  const red = bloodSource();
  paintCorruption(red);
  bloodWorldTexture = texture(red);
  refineBlood = terrainStep !== targetStep && typeof Worker !== 'undefined';
  // The fine ground is painted from startup on, behind the title screen: begun at the first step in the field, it
  // arrived a quarter of a minute into play, where swapping it in was a freeze and a ground that changed colour.
  if (refineBlood) {
    fine = new Promise((resolve) => (arrived = resolve));
    setTimeout(() => refine(false), 0);
  }
}
