// Seeded map bake shared between the background worker and the portable offline fallback.
import { roads } from '../world/city.js';
import { regionWeights } from '../world/regions.js';
import { rivers } from '../world/rivers.js';
import { GROW, NORTH_EXPANSION, far } from '../core/constants.js';
import { hash2, terrainSmooth } from '../core/math.js';
import { paintTerrain } from './terrain.js';
// Per region (order of world/regions.js): bank, shallow water, deep water, glint.
const WATER = [
  [
    [92, 80, 54],
    [86, 146, 148],
    [44, 101, 124],
    [214, 240, 236],
  ], // plains
  [
    [25, 31, 40],
    [48, 92, 112],
    [23, 56, 80],
    [160, 214, 228],
  ], // forest
  [
    [38, 24, 42],
    [92, 92, 158],
    [47, 40, 98],
    [186, 196, 255],
  ], // abyss
  [
    [22, 16, 36],
    [74, 50, 122],
    [34, 22, 70],
    [190, 160, 250],
  ], // shadow
  [
    [158, 172, 196],
    [150, 200, 226],
    [88, 146, 190],
    [250, 254, 255],
  ], // pale
  [
    [14, 48, 48],
    [52, 164, 142],
    [20, 92, 92],
    [190, 255, 226],
  ], // spore
  [
    [104, 76, 62],
    [196, 150, 116],
    [116, 84, 96],
    [255, 232, 196],
  ], // glass
  [
    [30, 17, 21],
    [206, 66, 26],
    [255, 142, 48],
    [255, 226, 150],
  ], // cinder: lava
  [
    [40, 48, 54],
    [86, 148, 140],
    [38, 74, 78],
    [190, 255, 236],
  ], // march
  [
    [180, 160, 112],
    [72, 170, 168],
    [30, 110, 132],
    [228, 255, 246],
  ], // isle: clear sea-green water over sand
  [
    [34, 22, 22],
    [210, 72, 28],
    [255, 140, 44],
    [255, 222, 140],
  ], // ashfall: the Rimeflow still runs as lava
  [
    [70, 60, 46],
    [92, 112, 96],
    [44, 58, 54],
    [200, 216, 198],
  ], // cairn: peaty moor water
  [
    [30, 40, 24],
    [52, 112, 84],
    [22, 66, 50],
    [180, 236, 196],
  ], // glade: dark forest water
  [
    [92, 60, 34],
    [96, 140, 120],
    [48, 84, 80],
    [255, 226, 170],
  ], // claw
];
// Animated current and foam use the same palette, even when the static water was painted on a worker.
export function prepareWater() {
  if (rivers[0].points[0].colors) return;
  for (const river of rivers) for (const p of river.points) p.colors = waterColors(p.x, p.y);
}
function waterColors(x, y) {
  const weights = regionWeights(x, y),
    sum = weights.reduce((a, b) => a + b) || 1;
  return [0, 1, 2, 3].map((part) =>
    [0, 1, 2].map((c) => Math.round(weights.reduce((v, w, i) => v + w * WATER[i][part][c], 0) / sum)),
  );
}
export const rgb = (c, light = 1) => `rgb(${c.map((v) => Math.min(255, Math.round(v * light))).join(',')})`;
export const between = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);

// The road network as soft strokes on the ground's road mask (red marks it as paved: see createGround()).
export function paintRoadMask(g) {
  g.save();
  g.lineCap = g.lineJoin = 'round';
  g.strokeStyle = '#f00';
  g.globalAlpha = 0.19;
  for (const road of roads)
    for (let k = 0; k < 6; k++) {
      g.lineWidth = road.w * 2 - k * 8;
      g.beginPath();
      road.points.forEach((p, i) => (i ? g.lineTo(p.x, p.y) : g.moveTo(p.x, p.y)));
      g.stroke();
    }
  g.restore();
}
// The rivers and the stones along the roads, painted once into the ground.
export function paintRivers(g) {
  g.save();
  g.lineCap = 'round';
  for (const road of roads)
    road.points.forEach((p, i) => {
      for (const side of [-1, 1]) {
        if (hash2(i, side + 7) < 0.35) continue;
        const out = side * (road.w - 4 + hash2(i, side + 3) * 12);
        g.fillStyle = hash2(i, side) < 0.5 ? '#8a7f70aa' : '#5c554daa';
        g.beginPath();
        g.ellipse(p.x - p.dy * out, p.y + p.dx * out, 5 + hash2(i, side + 1) * 6, 4 + hash2(i, side + 2) * 4, i, 0, 6.283);
        g.fill();
      }
    });
  prepareWater();
  // Wide to narrow: wet bank, shallows, deep water.
  const layers = [
    [(p, i) => p.w + 15 + hash2(i, 21) * 12, ([bank]) => rgb(bank, 0.8)],
    [(p, i) => p.w + 5 + hash2(i, 22) * 7, ([bank]) => rgb(bank, 1.2)],
    [(p) => p.w, ([, shallow]) => rgb(shallow)],
    [(p, i) => p.w * 0.84 + hash2(i, 23) * 5, ([, shallow, deep]) => rgb(between(shallow, deep, 0.4))],
    [(p, i) => p.w * 0.64 + hash2(i, 24) * 7, ([, shallow, deep]) => rgb(between(shallow, deep, 0.75))],
    [(p, i) => p.w * 0.4 + hash2(i, 25) * 7, ([, , deep]) => rgb(deep)],
  ];
  // Layer by layer over ALL rivers, so a side river flows into the other without a bank in between.
  for (const [width, color] of layers)
    for (const { points } of rivers)
      for (let i = 1; i < points.length; i++) {
        g.strokeStyle = color(points[i].colors);
        g.lineWidth = 2 * width(points[i], i);
        g.beginPath();
        g.moveTo(points[i - 1].x, points[i - 1].y);
        g.lineTo(points[i].x, points[i].y);
        g.stroke();
      }
  g.restore();
}

function roadCanvas(mask, terrainStep) {
  const mc = mask.getContext('2d', { willReadFrequently: true });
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
  return mask;
}
function bakePasses(c, step, { trees, obstacles, plainsPlants, shadowSprite }) {
  const ctx = c.getContext('2d');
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

// Never touch simulation RNG or the viewport. A preview only needs the coast, roads and rivers.
export function bakeMap(c, step, seed, scenery) {
  const g = roadCanvas(c, step).getContext('2d');
  const { width, height } = c;
  const im = g.getImageData(0, 0, width, height);
  paintTerrain({ width, height, step, seed, pixels: im.data });
  g.putImageData(im, 0, 0);
  if (scenery) bakePasses(c, step, scenery);
  else {
    g.save();
    g.scale(1 / step, 1 / step);
    paintRivers(g);
    g.restore();
  }
}
