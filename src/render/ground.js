// The ground of the mainland: painted by workers while the world is built, with roads, rivers, grass and shadows baked in; and
// the blood world that replaces it while the Blood God is awake.
import TerrainWorker from './terrain.worker.js?worker&inline';
import { paintTerrain, paintCorruption } from './terrain.js';
import { isBreached } from '../world/breach.js';
import { brokenSoil } from './breachedEarth.js';
import { groundCover } from './landscape.js';
import { GROW, NORTH_EXPANSION, OVERWORLD_WIDTH, far, terrainStep, world } from '../core/constants.js';
import { clamp, terrainSmooth } from '../core/math.js';
import { terrainSeed } from '../core/seed.js';
import { state } from '../core/state.js';
import { blood, worldBloodAmount } from '../encounters/blood.js';
import { H, W, cam, canvas, ctx, stillCanvas } from './canvas.js';
import { paintRivers, paintRoadMask, paintRoadStones } from './rivers.js';
import { scrolled } from './scrolled.js';
import { drawBanks } from './terraceArt.js';
import { shadowSprite } from './trees.js';
import { obstacles, plainsPlants, trees } from '../world/map.js';

// Units of the world per pixel of a ground that this thread can paint itself in about a second. The real one is nine times as
// fine and comes from the workers; the tests ask for a coarser one from the start (__fastGround) and need none.
const COARSE = 48,
  quick = terrainStep >= COARSE;
export let mainland = null; // { canvas, step }: the finished ground and how many units one of its pixels is wide

function roadMask(step) {
  const tw = Math.ceil(OVERWORLD_WIDTH / step),
    th = Math.ceil(world.h / step),
    mask = stillCanvas(tw, th),
    mc = mask.getContext('2d');
  // Feathered roads baked into the same texture; no outlined bands or dash marks.
  mc.save();
  mc.scale(1 / step, 1 / step);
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
  mc.scale(1 / step, 1 / step);
  paintRoadMask(mc);
  mc.restore();
  const pixels = mc.getImageData(0, 0, tw, th).data;
  mask.width = mask.height = 1;
  return { width: tw, height: th, step, seed: terrainSeed, pixels, blood: false };
}
function texture({ width, height, pixels }) {
  const c = stillCanvas(width, height);
  c.getContext('2d').putImageData(new ImageData(pixels, width, height), 0, 0);
  return c;
}

// ---- Drawing it ----------------------------------------------------------------------------------------------------------
// The ground under the view (texture, brush, banks) is kept as a picture a little larger than the screen, at the screen's
// resolution, and each frame copies its part of it: one copy instead of a texture, every patch of brush and every bank.
const MARGIN = 320, // units of the world beyond each edge of the view
  EDGE = 24; // the view itself reaches this far beyond the screen, for a shaking camera
const land = scrolled({ alpha: false }),
  ashen = scrolled({ alpha: false }); // the blood world, laid over the first while it comes and goes
let lastScale = 0, broken = false;
function paintPart(g, { canvas: tex, step }, x, y, w, h) {
  // Two pixels of the texture more on every side, which the clip cuts off: at its edge a picture is not blended with what
  // lies beyond, and the strips would show.
  const x0 = Math.max(0, x - 2 * step),
    y0 = Math.max(0, y - 2 * step),
    across = Math.min(OVERWORLD_WIDTH, x + w + 2 * step) - x0,
    down = Math.min(world.h, y + h + 2 * step) - y0;
  g.imageSmoothingEnabled = true;
  g.imageSmoothingQuality = 'low';
  g.drawImage(tex, x0 / step, y0 / step, across / step, down / step, x0, y0, across, down);
  if (broken && tex === mainland.canvas) brokenSoil(g, x, y, w, h);
  groundCover(x, y, w, h, g);
  drawBanks(g, x, y, w, h);
}
function lay(picture, sheet, x, y, w, h) {
  const s = canvas.width / W;
  let c = picture.shown();
  const covers = c?.of === sheet && x >= c.x && y >= c.y && x + w <= c.x + c.w && y + h <= c.y + c.h;
  // While the zoom moves, the picture is drawn larger or smaller; it is painted again when the zoom has come to rest.
  if (!covers || (c.scale !== s && s === lastScale)) {
    const across = Math.min(OVERWORLD_WIDTH, W + 2 * (EDGE + MARGIN)),
      down = Math.min(world.h, H + 2 * (EDGE + MARGIN)),
      left = clamp(x - MARGIN, 0, OVERWORLD_WIDTH - across),
      top = clamp(y - MARGIN, 0, world.h - down);
    c = picture.renew(left, top, across, down, s, sheet, (g, ...part) => paintPart(g, sheet, ...part));
  }
  const k = c.scale;
  ctx.drawImage(c.canvas, (x - c.x) * k, (y - c.y) * k, w * k, h * k, x, y, w, h);
}
export function drawContinuousGround() {
  const x = Math.max(0, cam.x - EDGE),
    y = Math.max(0, cam.y - EDGE),
    w = Math.min(OVERWORLD_WIDTH, cam.x + W + EDGE) - x,
    h = Math.min(world.h, cam.y + H + EDGE) - y;
  if (w <= 0 || h <= 0) return;
  const corruption = worldBloodAmount(),
    ash = corruption * bloodWorld(corruption);
  if (isBreached() !== broken) {
    broken = isBreached();
    land.drop();
  }
  if (ash < 1) lay(land, mainland, x, y, w, h);
  if (ash > 0) {
    ctx.save();
    ctx.globalAlpha = ash;
    lay(ashen, red, x, y, w, h);
    ctx.restore();
  }
  lastScale = canvas.width / W;
  if (corruption < 1) {
    ctx.fillStyle = `rgba(78,85,148,${(1 - corruption) * (0.025 + 0.035 * (0.5 + 0.5 * Math.sin(state.time * 0.19)))})`;
    ctx.fillRect(x, y, w, h);
  }
  if (corruption > 0) {
    ctx.fillStyle = `rgba(150,0,27,${corruption * (0.025 + 0.015 * blood.phase + 0.025 * (0.5 + 0.5 * Math.sin(state.time * 2)))})`;
    ctx.fillRect(x, y, w, h);
  }
}
// The blood world is painted when the god is called, which takes six seconds, and let go when the last of it has faded: most
// games never see it. Returns how much of it there is to show, from 0 to 1: whoever joins in the middle of the fight sees
// the land turn a few seconds later.
let red = null; // { canvas, step, since }; without a canvas while a worker paints it
function bloodWorld(corruption) {
  if (!corruption && blood.state !== 'summoning') {
    if (red) ashen.drop();
    red = null;
    return 0;
  }
  if (!red) {
    const { canvas: ground, step } = mainland,
      { width, height } = ground,
      pixels = ground.getContext('2d').getImageData(0, 0, width, height).data,
      mask = { width, height, step, seed: terrainSeed, blood: true, pixels },
      turned = (red = { canvas: null, step, since: 0 });
    const show = () => {
      turned.canvas = texture(mask);
      turned.since = performance.now();
    };
    if (step >= COARSE) {
      paintCorruption(mask);
      show();
    } else inWorkers(mask, 1, show, () => {}); // failing that, the land keeps its colours under the red light
  }
  return red.canvas ? clamp((performance.now() - red.since) / 1500, 0, 1) : 0;
}

// ---- Making it -----------------------------------------------------------------------------------------------------------
function bakeDetails(ground, step) {
  const ctx = ground.getContext('2d');
  ctx.save();
  ctx.scale(1 / step, 1 / step);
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
  paintRoadStones(ctx);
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
// Paints the picture `mask` in `count` workers, a band of rows each, and calls done(mask) or, without workers, failed().
function inWorkers(mask, count, done, failed) {
  const { width, height } = mask,
    rows = Math.ceil(height / count),
    workers = [];
  let left = 0;
  const giveUp = () => {
    for (const w of workers) w.terminate();
    if (left >= 0) failed();
    left = -1;
  };
  try {
    for (let row = 0; row < height; row += rows) {
      const tall = Math.min(rows, height - row),
        pixels = count === 1 ? mask.pixels : mask.pixels.slice(row * width * 4, (row + tall) * width * 4),
        worker = new TerrainWorker();
      workers.push(worker);
      left++;
      worker.onerror = giveUp;
      worker.onmessage = ({ data }) => {
        worker.terminate();
        if (count > 1) mask.pixels.set(data.pixels, row * width * 4);
        else mask.pixels = data.pixels;
        if (!--left) done(mask);
      };
      worker.postMessage({ ...mask, height: tall, row, pixels }, [pixels.buffer]);
    }
  } catch {
    giveUp(); // a browser without workers from a blob, such as a viewer for files on a disk
  }
}
// The texture waits for the trees and rocks whose shadows are baked into it, or they for the texture.
let bare = null,
  grown = false,
  arrived;
const ready = new Promise((resolve) => (arrived = resolve));
function settle() {
  if (!bare || !grown) return;
  const { step } = bare,
    ground = texture(bare);
  bare = null;
  bakeDetails(ground, step);
  mainland = { canvas: ground, step };
  arrived();
}
function paintHere(step) {
  bare = roadMask(step);
  paintTerrain(bare);
  settle();
}
export function setupGround() {
  if (quick) return paintHere(terrainStep);
  // One worker alone took some ten seconds.
  const count = Math.max(1, Math.min(6, (navigator.hardwareConcurrency || 2) - 2));
  const done = (mask) => {
    bare = mask;
    settle();
  };
  inWorkers(roadMask(terrainStep), count, done, () => paintHere(COARSE));
}
export function setupGroundDetails() {
  grown = true;
  settle();
}
// The loading screen stays until the ground is there. After a quarter of a minute the game begins on a coarse one, and the
// real one takes its place when it comes.
export async function groundReady() {
  await Promise.race([ready, new Promise((resolve) => setTimeout(resolve, 15000))]);
  if (!mainland) paintHere(COARSE);
}
