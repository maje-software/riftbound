// Deterministic biome pigments for a road mask, and the scarlet version of the completed ground.
import {
  ABYSS_BORDER,
  SOUTHLANDS,
  TRANSITION,
  glassBorder,
  far,
  marchBorder,
  shadowBorder,
  southBorder,
  sporeBorder,
  whiteBorder,
} from '../core/constants.js';
import { clamp, terrainHash, terrainNoise, terrainSmooth } from '../core/math.js';
import {
  crossWarp,
  FOREST_FROM,
  FOREST_TO,
  NORTH_BLEND,
  SOUTH_BLEND,
  SOUTH_EDGE_BLEND,
  SOUTH_SPLIT_BLEND,
  SOUTH_SPLITS,
  regionWarp,
} from '../world/regions.js';

// Each pixel uses just its own road mask channels, so the buffer can be reused in place.
export function paintTerrain({ width: tw, height: th, step: terrainStep, seed: terrainSeed, pixels: roads }) {
  const A = roads;
  // Reuse column warps and avoid allocating a fresh palette and five weight arrays per southern texel.
  const heights = Float64Array.from({ length: tw }, (_, i) => crossWarp(i * terrainStep));
  const left = new Float64Array(3),
    right = new Float64Array(3);
  const gateY = far(4330);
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
      const bend = regionWarp(x, y);
      const forest = terrainSmooth(FOREST_FROM, FOREST_TO, x + bend + 180 * (n - 0.5));
      const abyss = 1 - terrainSmooth(ABYSS_BORDER - NORTH_BLEND, ABYSS_BORDER + NORTH_BLEND, y + heights[i] + 100 * (m - 0.5));
      // Saturated earth, mineral blue pools and violet mud blend without boundaries.
      const wet = terrainSmooth(0.47, 0.72, 0.56 * warp + 0.3 * m + 0.14 * f),
        mud = terrainSmooth(0.3, 0.65, mix),
        ridge = (d - 0.5) * 5 + grain * 7;
      let fr = 27 + 26 * mud + 8 * warp - 11 * wet,
        fg = 68 + 37 * mud + 12 * n - 18 * wet,
        fb = 66 + 24 * wet + 12 * warp + 5 * f;
      const sheen = wet * wet * Math.max(0, d - 0.48) * 27;
      fr += sheen;
      fg += sheen;
      fb += sheen * 1.4;
      let r = (64 + 48 * mix + 21 * m) * (1 - forest) + fr * forest,
        g = (98 + 61 * mix + 15 * n) * (1 - forest) + fg * forest,
        bl = (50 + 27 * mix + 10 * f) * (1 - forest) + fb * forest;
      // Old trails are white on the mask, the paved road network red.
      const anyRoad = terrainSmooth(0.07, 0.62, roads[idx + 3] / 255) * (0.7 + 0.18 * f + 0.12 * d),
        trail = roads[idx + 1] / 255,
        road = anyRoad * trail,
        paved = anyRoad * (1 - trail);
      r = r * (1 - road) + (139 + 28 * mix + 14 * d) * road;
      g = g * (1 - road) + (96 + 25 * mix + 9 * d) * road;
      bl = bl * (1 - road) + (62 + 20 * wet + 9 * d) * road;
      if (abyss > 0) {
        const red = terrainSmooth(0.28, 0.72, warp),
          vein = Math.pow(1 - Math.abs(m - 0.5) * 2, 12) * (0.25 + 0.75 * f);
        const hr = 24 + 55 * red + vein * 15,
          hg = 19 + 12 * mix + vein * 13,
          hb = 36 + 43 * (1 - red) + vein * 15;
        r = r * (1 - abyss) + hr * abyss;
        g = g * (1 - abyss) + hg * abyss;
        bl = bl * (1 - abyss) + hb * abyss;
      }
      const xx = x + bend + 230 * (n - 0.5),
        taint = terrainSmooth(shadowBorder - TRANSITION, shadowBorder + TRANSITION, xx),
        ridgeBase = Math.max(0, 1 - Math.abs(warp - 0.5) * 2),
        ridge4 = ridgeBase * ridgeBase * ridgeBase * ridgeBase,
        ridge8 = ridge4 * ridge4,
        darkVein = ridge8 * ridge4 * ridgeBase * (0.4 + 0.6 * f);
      r = r * (1 - taint) + (12 + 16 * mix + darkVein * 23) * taint;
      g = g * (1 - taint) + (8 + 9 * mix + darkVein * 5) * taint;
      bl = bl * (1 - taint) + (23 + 25 * mix + darkVein * 47) * taint;
      const pale = terrainSmooth(whiteBorder - TRANSITION, whiteBorder + TRANSITION, xx),
        ash = 178 + 61 * mix + 13 * f - 27 * darkVein,
        rime = terrainSmooth(0.32, 0.65, 0.5 * m + 0.3 * n + 0.2 * f);
      r = r * (1 - pale) + (ash - 12 + 23 * rime) * pale;
      g = g * (1 - pale) + (ash + 7 + 6 * rime) * pale;
      bl = bl * (1 - pale) + (ash + 26 - 7 * rime) * pale;
      const sp = terrainSmooth(sporeBorder - TRANSITION, sporeBorder + TRANSITION, xx),
        gl = terrainSmooth(glassBorder - TRANSITION, glassBorder + TRANSITION, xx),
        ci = terrainSmooth(southBorder - SOUTH_BLEND, southBorder + SOUTH_BLEND, y + heights[i] + 140 * (n - 0.5)) * (1 - taint);
      const vein2 = ridge8 * ridge8,
        glassRidge = gl === 0 ? 0 : Math.pow(Math.max(0, 1 - Math.abs(m - 0.45) * 2), 20);
      r = r * (1 - sp) + (10 + 25 * mix + vein2 * 15) * sp;
      g = g * (1 - sp) + (36 + 54 * mix + vein2 * 40) * sp;
      bl = bl * (1 - sp) + (42 + 43 * wet + vein2 * 35) * sp;
      // Sun-worn limestone gives way to cold slate. The old court at the Gate retains its blue stone.
      const dry = gl * (0.18 + 0.82 * terrainSmooth(0.27, 0.74, mix));
      r = r * (1 - gl) + (97 + 46 * mix + glassRidge * 19 + 12 * dry) * gl;
      g = g * (1 - gl) + (68 + 46 * mix + glassRidge * 15 + 12 * dry) * gl;
      bl = bl * (1 - gl) + (56 + 26 * wet + glassRidge * 9 + 8 * dry) * gl;
      const ma = terrainSmooth(marchBorder - TRANSITION, marchBorder + TRANSITION, xx);
      if (gl > 0 && x > marchBorder - 6600) {
        const court =
          Math.abs(y - gateY) > 1760 ? 0 : 1 - terrainSmooth(870, 1760, Math.hypot(x - (marchBorder + 700), y - gateY));
        const cold = Math.max(ma, court),
          lichen = terrainSmooth(0.42, 0.79, 0.66 * m + 0.34 * warp);
        r = r * (1 - cold) + (33 + 35 * mix + vein2 * 9 + 10 * lichen) * cold;
        g = g * (1 - cold) + (46 + 34 * mix + vein2 * 12 + 16 * lichen) * cold;
        bl = bl * (1 - cold) + (52 + 41 * mix + vein2 * 16 - 5 * lichen) * cold;
      }
      r = r * (1 - ci) + (44 + 66 * mix + vein2 * 100) * ci;
      g = g * (1 - ci) + (20 + 23 * mix + vein2 * 30) * ci;
      bl = bl * (1 - ci) + (24 + 19 * mix) * ci;
      // The Southern Reaches: each homeland its own ground (the order of SOUTH_SPLITS, west to east).
      const band = terrainSmooth(SOUTHLANDS - SOUTH_EDGE_BLEND, SOUTHLANDS + SOUTH_EDGE_BLEND, y + heights[i] + 150 * (n - 0.5));
      if (band > 0) {
        const xs = x + bend * 0.4 + 200 * (m - 0.5);
        let k = 0;
        while (k < SOUTH_SPLITS.length && xs > SOUTH_SPLITS[k] + SOUTH_SPLIT_BLEND) k++;
        southGround(left, k, mix, n, m, f, d, warp, wet, mud, vein2);
        if (k < SOUTH_SPLITS.length && xs > SOUTH_SPLITS[k] - SOUTH_SPLIT_BLEND) {
          southGround(right, k + 1, mix, n, m, f, d, warp, wet, mud, vein2);
          const t = terrainSmooth(SOUTH_SPLITS[k] - SOUTH_SPLIT_BLEND, SOUTH_SPLITS[k] + SOUTH_SPLIT_BLEND, xs);
          for (let ch = 0; ch < 3; ch++) left[ch] += t * (right[ch] - left[ch]);
        }
        r = r * (1 - band) + left[0] * band;
        g = g * (1 - band) + left[1] * band;
        bl = bl * (1 - band) + left[2] * band;
      }
      const north = 1 - band;
      const shelf = terrainNoise(x, y, 1100, terrainSeed + 321),
        channel = Math.max(0, 1 - Math.abs(warp - 0.43) * 13),
        stream = channel * channel * channel * channel,
        strata = gl === 0 ? 0 : Math.sin(y / 115 + 4 * n + 3 * shelf) * 0.5 + 0.5;
      r += 7 * (shelf - 0.5) - stream * 9 + north * gl * strata * 9;
      g += 12 * (shelf - 0.5) - stream * 6 + north * sp * stream * 16;
      bl += 14 * (shelf - 0.5) + stream * 13 + north * gl * strata * 7;
      // Warm gold on dry swards, cool jade in wet hollows. Reuse the ground noises in this map-wide loop.
      const meadow = north * (1 - taint) * (1 - abyss) * (1 - ci) * (1 - road),
        sward = meadow * (terrainSmooth(0.41, 0.66, m * 0.47 + f * 0.32 + warp * 0.21) - 0.45);
      r += 26 * sward - 10 * wet * meadow;
      g += 17 * sward + 4 * meadow;
      bl -= 13 * sward - 5 * wet * meadow;
      r = r * (1 - paved) + (0.25 * r + 84 + 22 * mix + 16 * d) * paved;
      g = g * (1 - paved) + (0.25 * g + 72 + 19 * mix + 14 * d) * paved;
      bl = bl * (1 - paved) + (0.25 * bl + 56 + 16 * mix + 12 * d) * paved;
      const tint = north * (forest * (1 - abyss) + abyss * 0.75) * (1 - taint) * (1 - pale),
        shift = (n - 0.25) * 12;
      // Reflect some cool skylight and compress saturated greens under the directional surface relief.
      const haze = 0.14 * (1 - gl * north),
        ambient = 0.27 * r + 0.58 * g + 0.15 * bl;
      A[idx] = r + haze * (ambient - r + 5) + ridge + 0.24 * tint * (7 + shift);
      A[idx + 1] = g + haze * (ambient - g - 10) + ridge + 0.24 * tint * (5 - 6 * warp);
      A[idx + 2] = bl + haze * (ambient - bl + 14) + ridge + 0.24 * tint * (12 + 5 * m);
      A[idx + 3] = 255;
    }
}
// The ground of each homeland of the Southern Reaches, from the same noises as the rest of the map: [r, g, b] for Gullrest
// Isle (sea meadow and sand), Ashfall Vale (grey ash, charcoal, ember veins), Cairnmoor (moor grass, heather and peat),
// Thornglade (deep moss and loam) and the Crooked Claw (autumn leaves).
function southGround(out, k, mix, n, m, f, d, warp, wet, mud, vein) {
  if (k === 0) {
    const sand = terrainSmooth(0.6, 0.78, warp * 0.7 + f * 0.3);
    out[0] = (66 + 44 * mix + 10 * f) * (1 - sand) + (196 + 22 * f) * sand;
    out[1] = (116 + 42 * mix + 12 * n) * (1 - sand) + (176 + 18 * f) * sand;
    out[2] = (50 + 20 * mix) * (1 - sand) + (126 + 16 * d) * sand;
    return;
  }
  if (k === 1) {
    const coal = terrainSmooth(0.38, 0.62, mud * 0.6 + m * 0.4),
      ember = Math.pow(vein, 1.4);
    out[0] = (88 + 34 * mix) * (1 - coal) + (40 + 14 * f) * coal + ember * 190;
    out[1] = (80 + 28 * mix) * (1 - coal) + (34 + 10 * f) * coal + ember * 60;
    out[2] = (78 + 24 * mix) * (1 - coal) + (38 + 10 * f) * coal + ember * 12;
    return;
  }
  if (k === 2) {
    const heather = terrainSmooth(0.52, 0.72, m * 0.55 + warp * 0.45),
      peat = terrainSmooth(0.5, 0.75, wet);
    out[0] = (92 + 30 * mix) * (1 - heather) + (112 + 26 * f) * heather - 34 * peat;
    out[1] = (100 + 26 * mix) * (1 - heather) + (70 + 14 * f) * heather - 40 * peat;
    out[2] = (62 + 16 * mix) * (1 - heather) + (98 + 20 * f) * heather - 28 * peat;
    return;
  }
  if (k === 3) {
    const loam = terrainSmooth(0.35, 0.65, mud),
      sun = terrainSmooth(0.62, 0.85, f * 0.6 + n * 0.4);
    out[0] = (30 + 20 * mix) * (1 - loam) + (52 + 12 * f) * loam + 34 * sun;
    out[1] = (66 + 42 * mix) * (1 - loam) + (44 + 10 * f) * loam + 44 * sun;
    out[2] = (34 + 16 * mix) * (1 - loam) + (30 + 8 * f) * loam + 10 * sun;
    return;
  }
  if (k === 4) {
    const gold = terrainSmooth(0.55, 0.75, warp * 0.5 + f * 0.5),
      green = terrainSmooth(0.66, 0.82, n);
    out[0] = (140 + 40 * mix) * (1 - gold) + (184 + 24 * f) * gold - 40 * green;
    out[1] = (76 + 26 * mix) * (1 - gold) + (132 + 20 * f) * gold + 14 * green;
    out[2] = (38 + 12 * mix) * (1 - gold) + (52 + 12 * d) * gold + 6 * green;
    return;
  }
}
export function paintCorruption({ width: w, height: h, step: terrainStep, seed: terrainSeed, pixels: d }) {
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      const k = (y * w + x) * 4,
        wx = x * terrainStep,
        wy = y * terrainStep;
      const lum = d[k] * 0.28 + d[k + 1] * 0.52 + d[k + 2] * 0.2;
      const n = terrainNoise(wx, wy, 180, terrainSeed + 921),
        m = terrainNoise(wx, wy, 47, terrainSeed + 923);
      const pool = terrainSmooth(0.44, 0.73, n * 0.68 + m * 0.32),
        channel = Math.max(0, 1 - Math.abs(n - 0.47) * 15),
        edge = channel * channel * channel * (0.2 + 0.8 * m);
      const grit = terrainHash(x, y, terrainSeed + 925) - 0.5,
        shine = pool * pool * pool * Math.max(0, m - 0.5) * 40;
      d[k] = clamp(24 + lum * 1.08 + pool * 36 + edge * 52 + grit * 9 + shine, 0, 255);
      d[k + 1] = clamp(3 + lum * 0.13 + pool * 4 + edge * 5 + grit * 3 + shine * 0.36, 0, 255);
      d[k + 2] = clamp(9 + lum * 0.22 + pool * 11 + edge * 12 + grit * 4 + shine * 0.42, 0, 255);
    }
}
