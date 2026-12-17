// Baked terrain textures and the blood world.
import {
  ABYSS_BORDER,
  GROW,
  NORTH_EXPANSION,
  OVERWORLD_WIDTH,
  TRANSITION,
  far,
  glassBorder,
  marchBorder,
  shadowBorder,
  southBorder,
  sporeBorder,
  terrainStep,
  whiteBorder,
  world,
} from '../core/constants.js';
import { clamp, terrainHash, terrainNoise, terrainSmooth } from '../core/math.js';
import { terrainSeed } from '../core/seed.js';
import { state } from '../core/state.js';
import { blood, worldBloodAmount } from '../encounters/blood.js';
import { H, W, cam, ctx } from './canvas.js';
import { paintRivers, paintRoadMask } from './rivers.js';
import { shadowSprite } from './trees.js';
import { obstacles, plainsPlants, trees } from '../world/map.js';
import { FOREST_FROM, FOREST_TO, NORTH_BLEND, SOUTH_BLEND, regionWarp } from '../world/regions.js';

export function terrainCanvas(w, h) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return c;
}
function createGround() {
  const tw = Math.ceil(world.w / terrainStep),
    th = Math.ceil(world.h / terrainStep),
    a = terrainCanvas(tw, th),
    mask = terrainCanvas(tw, th);
  const ac = a.getContext('2d'),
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
      mc.lineWidth = ((n === 0 ? 105 : 78) - k * 9) / 1.3;
      route(n);
    }
  mc.restore();
  mc.save();
  mc.scale(1 / terrainStep, 1 / terrainStep);
  paintRoadMask(mc);
  mc.restore();
  const roads = mc.getImageData(0, 0, tw, th).data,
    ia = ac.createImageData(tw, th),
    A = ia.data;
  for (let j = 0; j < th; j++)
    for (let i = 0; i < tw; i++) {
      const x = i * terrainStep,
        y = j * terrainStep,
        idx = (j * tw + i) * 4;
      const n = terrainNoise(x, y, 390, terrainSeed),
        m = terrainNoise(x, y, 135, terrainSeed + 23),
        f = terrainNoise(x, y, 39, terrainSeed + 37),
        d = terrainNoise(x, y, 10, terrainSeed + 71),
        grain = terrainHash(i, j, terrainSeed + 97) - 0.5;
      const warp = terrainNoise(x + 180 * m, y - 140 * n, 220, terrainSeed + 127),
        mix = 0.44 * n + 0.29 * m + 0.19 * f + 0.08 * d;
      const forest = terrainSmooth(FOREST_FROM, FOREST_TO, x + regionWarp(x, y) + 180 * (n - 0.5));
      const abyss =
        1 - terrainSmooth(ABYSS_BORDER - NORTH_BLEND, ABYSS_BORDER + NORTH_BLEND, y + 150 * Math.sin(x / 860) + 100 * (m - 0.5));
      // Saturated earth, mineral blue pools and violet mud blend without boundaries.
      const wet = terrainSmooth(0.47, 0.72, 0.56 * warp + 0.3 * m + 0.14 * f),
        mud = terrainSmooth(0.3, 0.65, mix),
        ridge = (d - 0.5) * 5 + grain * 7;
      let fr = 13 + 17 * mud + 12 * warp - 9 * wet,
        fg = 21 + 18 * mud + 7 * n - 8 * wet,
        fb = 29 + 18 * wet + 12 * warp + 5 * f;
      const sheen = Math.pow(wet, 2) * Math.max(0, d - 0.48) * 27;
      fr += sheen;
      fg += sheen;
      fb += sheen * 1.4;
      let r = (79 + 33 * mix + 13 * m) * (1 - forest) + fr * forest,
        g = (95 + 32 * mix + 10 * n) * (1 - forest) + fg * forest,
        bl = (50 + 27 * mix + 10 * f) * (1 - forest) + fb * forest;
      // Old trails are white on the mask, the paved road network red.
      const anyRoad = terrainSmooth(0.07, 0.62, roads[idx + 3] / 255) * (0.56 + 0.23 * f + 0.14 * d),
        trail = roads[idx + 1] / 255,
        road = anyRoad * trail,
        paved = anyRoad * (1 - trail);
      r = r * (1 - road) + (66 + 23 * mix + 9 * d) * road;
      g = g * (1 - road) + (53 + 18 * mix + 7 * d) * road;
      bl = bl * (1 - road) + (48 + 20 * wet + 9 * d) * road;
      const red = terrainSmooth(0.28, 0.72, warp),
        vein = Math.pow(1 - Math.abs(m - 0.5) * 2, 12) * (0.25 + 0.75 * f);
      const hr = 24 + 55 * red + vein * 15,
        hg = 19 + 12 * mix + vein * 13,
        hb = 36 + 43 * (1 - red) + vein * 15;
      r = r * (1 - abyss) + hr * abyss;
      g = g * (1 - abyss) + hg * abyss;
      bl = bl * (1 - abyss) + hb * abyss;
      const xx = x + regionWarp(x, y) + 230 * (n - 0.5),
        taint = terrainSmooth(shadowBorder - TRANSITION, shadowBorder + TRANSITION, xx),
        darkVein = Math.pow(Math.max(0, 1 - Math.abs(warp - 0.5) * 2), 13) * (0.4 + 0.6 * f);
      r = r * (1 - taint) + (12 + 16 * mix + darkVein * 23) * taint;
      g = g * (1 - taint) + (8 + 9 * mix + darkVein * 5) * taint;
      bl = bl * (1 - taint) + (23 + 25 * mix + darkVein * 47) * taint;
      const pale = terrainSmooth(whiteBorder - TRANSITION, whiteBorder + TRANSITION, xx),
        ash = 197 + 43 * mix + 12 * f - 31 * darkVein;
      r = r * (1 - pale) + (ash + 6) * pale;
      g = g * (1 - pale) + (ash + 5) * pale;
      bl = bl * (1 - pale) + (ash + 12) * pale;
      const sp = terrainSmooth(sporeBorder - TRANSITION, sporeBorder + TRANSITION, xx),
        gl = terrainSmooth(glassBorder - TRANSITION, glassBorder + TRANSITION, xx),
        ci =
          terrainSmooth(southBorder - SOUTH_BLEND, southBorder + SOUTH_BLEND, y + 150 * Math.sin(x / 860) + 140 * (n - 0.5)) *
          (1 - taint);
      const vein2 = Math.pow(Math.max(0, 1 - Math.abs(warp - 0.5) * 2), 16),
        glassRidge = Math.pow(Math.max(0, 1 - Math.abs(m - 0.45) * 2), 20);
      r = r * (1 - sp) + (10 + 25 * mix + vein2 * 15) * sp;
      g = g * (1 - sp) + (36 + 54 * mix + vein2 * 40) * sp;
      bl = bl * (1 - sp) + (42 + 43 * wet + vein2 * 35) * sp;
      r = r * (1 - gl) + (110 + 49 * mix + glassRidge * 55) * gl;
      g = g * (1 - gl) + (70 + 43 * mix + glassRidge * 37) * gl;
      bl = bl * (1 - gl) + (62 + 52 * wet + glassRidge * 36) * gl;
      const ma = terrainSmooth(marchBorder - TRANSITION, marchBorder + TRANSITION, xx); // the March: grave dust and pale green mist
      r = r * (1 - ma) + (34 + 30 * mix + vein2 * 30) * ma;
      g = g * (1 - ma) + (42 + 34 * mix + vein2 * 78) * ma;
      bl = bl * (1 - ma) + (48 + 32 * mix + vein2 * 66) * ma;
      r = r * (1 - ci) + (44 + 66 * mix + vein2 * 100) * ci;
      g = g * (1 - ci) + (20 + 23 * mix + vein2 * 30) * ci;
      bl = bl * (1 - ci) + (24 + 19 * mix) * ci;
      const shelf = terrainNoise(x, y, 1100, terrainSeed + 321),
        stream = Math.pow(Math.max(0, 1 - Math.abs(warp - 0.43) * 13), 4),
        strata = Math.sin(y / 115 + 4 * n + 3 * shelf) * 0.5 + 0.5;
      r += 7 * (shelf - 0.5) - stream * 9 + gl * strata * 9;
      g += 12 * (shelf - 0.5) - stream * 6 + sp * stream * 16;
      bl += 14 * (shelf - 0.5) + stream * 13 + gl * strata * 7;
      r = r * (1 - paved) + (0.25 * r + 84 + 22 * mix + 16 * d) * paved;
      g = g * (1 - paved) + (0.25 * g + 72 + 19 * mix + 14 * d) * paved;
      bl = bl * (1 - paved) + (0.25 * bl + 56 + 16 * mix + 12 * d) * paved;
      const tint = (forest * (1 - abyss) + abyss * 0.75) * (1 - taint) * (1 - pale),
        shift = (n - 0.25) * 12;
      A[idx] = r + ridge + 0.24 * tint * (7 + shift);
      A[idx + 1] = g + ridge + 0.24 * tint * (5 - 6 * warp);
      A[idx + 2] = bl + ridge + 0.24 * tint * (12 + 5 * m);
      A[idx + 3] = 255;
    }
  ac.putImageData(ia, 0, 0);
  return [a];
}
export let groundTextures;
export function drawContinuousGround() {
  const x = Math.max(0, cam.x - 24),
    y = Math.max(0, cam.y - 24),
    w = Math.min(OVERWORLD_WIDTH, cam.x + W + 24) - x,
    h = Math.min(world.h, cam.y + H + 24) - y;
  if (w <= 0 || h <= 0) return;
  const corruption = worldBloodAmount();
  if (corruption < 1)
    ctx.drawImage(groundTextures[0], x / terrainStep, y / terrainStep, w / terrainStep, h / terrainStep, x, y, w, h);
  if (corruption > 0) {
    ctx.save();
    ctx.globalAlpha = corruption;
    ctx.drawImage(bloodWorldTexture, x / terrainStep, y / terrainStep, w / terrainStep, h / terrainStep, x, y, w, h);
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
// Alternate blood-corrupted world texture, baked once from the exact same terrain.
// No per-frame pixel reads, filters, or random texture regeneration.
function createBloodWorld() {
  const src = groundTextures[0],
    w = src.width,
    h = src.height,
    c = terrainCanvas(w, h),
    g = c.getContext('2d');
  g.drawImage(src, 0, 0);
  const im = g.getImageData(0, 0, w, h),
    d = im.data;
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      const k = (y * w + x) * 4,
        wx = x * terrainStep,
        wy = y * terrainStep;
      const lum = d[k] * 0.28 + d[k + 1] * 0.52 + d[k + 2] * 0.2;
      const n = terrainNoise(wx, wy, 180, terrainSeed + 921),
        m = terrainNoise(wx, wy, 47, terrainSeed + 923);
      const pool = terrainSmooth(0.44, 0.73, n * 0.68 + m * 0.32),
        edge = Math.pow(Math.max(0, 1 - Math.abs(n - 0.47) * 15), 3) * (0.2 + 0.8 * m);
      const grit = terrainHash(x, y, terrainSeed + 925) - 0.5,
        shine = Math.pow(pool, 3) * Math.max(0, m - 0.5) * 40;
      d[k] = clamp(24 + lum * 1.08 + pool * 36 + edge * 52 + grit * 9 + shine, 0, 255);
      d[k + 1] = clamp(3 + lum * 0.13 + pool * 4 + edge * 5 + grit * 3 + shine * 0.36, 0, 255);
      d[k + 2] = clamp(9 + lum * 0.22 + pool * 11 + edge * 12 + grit * 4 + shine * 0.42, 0, 255);
    }
  g.putImageData(im, 0, 0);
  return c;
}
let bloodWorldTexture;

// Runs once at startup, called by main.js.
export function setupGround() {
  groundTextures = createGround();
}

// Runs once at startup, called by main.js.
export function setupGroundDetails() {
  bakeGroundDetails();
  bloodWorldTexture = createBloodWorld();
}
