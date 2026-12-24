// How rivers, bridges and road lanterns look. Their course: world/rivers.js and world/city.js (roads).
import { fish } from './seaLife.js';
import { addLamp } from './sunlight.js';
import { sunlight } from '../world/day.js';
import { shadowBorder } from '../core/constants.js';
import { hash2 } from '../core/math.js';
import { state } from '../core/state.js';
import { worldBloodAmount } from '../encounters/blood.js';
import { still } from './battlePaint.js';
import { ctx, inView } from './canvas.js';
import { orb } from './gradients.js';
import { roadLanterns, roads } from '../world/city.js';
import { regionWeights, regions } from '../world/regions.js';
import { bridges, rivers, inWater, tidalSpans } from '../world/rivers.js';

// Per region: bank, shallow water, deep water, glint.
const WATER = {
  plains: [
    [92, 80, 54],
    [86, 146, 148],
    [44, 101, 124],
    [214, 240, 236],
  ],
  forest: [
    [25, 31, 40],
    [48, 92, 112],
    [23, 56, 80],
    [160, 214, 228],
  ],
  abyss: [
    [38, 24, 42],
    [92, 92, 158],
    [47, 40, 98],
    [186, 196, 255],
  ],
  shadow: [
    [22, 16, 36],
    [74, 50, 122],
    [34, 22, 70],
    [190, 160, 250],
  ],
  pale: [
    [158, 172, 196],
    [150, 200, 226],
    [88, 146, 190],
    [250, 254, 255],
  ],
  spore: [
    [14, 48, 48],
    [52, 164, 142],
    [20, 92, 92],
    [190, 255, 226],
  ],
  glass: [
    [104, 76, 62],
    [196, 150, 116],
    [116, 84, 96],
    [255, 232, 196],
  ],
  // lava
  cinder: [
    [30, 17, 21],
    [206, 66, 26],
    [255, 142, 48],
    [255, 226, 150],
  ],
  march: [
    [40, 48, 54],
    [86, 148, 140],
    [38, 74, 78],
    [190, 255, 236],
  ],
  // clear sea-green water over sand
  isle: [
    [180, 160, 112],
    [72, 170, 168],
    [30, 110, 132],
    [228, 255, 246],
  ],
  // the Rimeflow still runs as lava
  ashfall: [
    [34, 22, 22],
    [210, 72, 28],
    [255, 140, 44],
    [255, 222, 140],
  ],
  // peaty moor water
  cairn: [
    [70, 60, 46],
    [92, 112, 96],
    [44, 58, 54],
    [200, 216, 198],
  ],
  // dark forest water
  glade: [
    [30, 40, 24],
    [52, 112, 84],
    [22, 66, 50],
    [180, 236, 196],
  ],
  claw: [
    [92, 60, 34],
    [96, 140, 120],
    [48, 84, 80],
    [255, 226, 170],
  ],
};
function waterColors(x, y) {
  const weights = regionWeights(x, y),
    sum = weights.reduce((a, b) => a + b) || 1;
  return [0, 1, 2, 3].map((part) =>
    [0, 1, 2].map((c) => Math.round(weights.reduce((v, w, i) => v + w * WATER[regions[i].id][part][c], 0) / sum)),
  );
}
const rgb = (c, light = 1) => `rgb(${c.map((v) => Math.min(255, Math.round(v * light))).join(',')})`;
const between = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);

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
// The stones along the roads, painted once into the ground.
export function paintRoadStones(g) {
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
}
// The rivers, painted once into the ground.
export function paintRivers(g) {
  g.save();
  g.lineCap = 'round';
  for (const river of rivers)
    for (const p of river.points) {
      p.colors = waterColors(p.x, p.y);
      p.glint = rgb(p.colors[3]);
    }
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

// Fine marks follow the actual road and river tangents. Draw once per ground-cache rebuild, above the low-res terrain.
function ripple(g, x, y, dx, dy, width, bend, color, opacity) {
  g.globalAlpha = opacity;
  g.fillStyle = color;
  g.beginPath();
  g.moveTo(x - dx, y - dy);
  g.quadraticCurveTo(x - dy * bend, y + dx * bend, x + dx, y + dy);
  const curve = bend + width / (Math.hypot(dx, dy) || 1);
  g.quadraticCurveTo(x - dy * curve, y + dx * curve, x - dx, y - dy);
  g.fill();
}
function pebble(g, x, y, r, shadow, face, rim) {
  g.fillStyle = '#050d205a';
  g.beginPath();
  g.ellipse(x + r * 0.25, y + r * 0.3, r * 1.2, r * 0.55, -0.16, 0, 6.29);
  g.fill();
  g.fillStyle = shadow;
  g.beginPath();
  g.moveTo(x - r, y);
  g.lineTo(x - r * 0.42, y - r * 0.64);
  g.lineTo(x + r * 0.5, y - r * 0.56);
  g.lineTo(x + r, y);
  g.lineTo(x + r * 0.22, y + r * 0.52);
  g.lineTo(x - r * 0.8, y + r * 0.38);
  g.fill();
  ripple(g, x, y - r * 0.3, r * 0.9, -r * 0.15, r * 0.96, -0.65, face, 1);
  ripple(g, x - r * 0.32, y - r * 0.4, r * 0.54, -r * 0.2, r * 0.42, -0.42, rim, 1);
}
function towpath(g, p, w, seed, alpha = 1) {
  const { x, y, dx, dy } = p;
  let k = 0;
  const rand = () => hash2(seed, ++k);
  g.save();
  g.translate(x, y);
  g.transform(dx, dy, -dy, dx, 0, 0);
  for (const side of [-1, 1]) {
    const u = side * (w * 0.39 + 4 * Math.sin(seed * 0.28) + rand() * 3);
    ripple(g, 0, u, 34, rand() * 3, 20, 0, '#efd297', 0.21 * alpha);
    ripple(g, 0, u - 6, 20 + rand() * 10, rand() * 2, 6, 0.1, '#482f21', 0.3 * alpha);
    for (let i = 0; i < 5; i++) {
      const a = rand() * 30 - 15,
        b = side * w * (rand() * 0.86 + 0.22);
      ripple(g, a, b, 2 + rand() * 6, rand() * 2 - 1, 1 + rand() * 5, 0.28, rand() < 0.6 ? '#f9e6ba' : '#251414', 0.47 * alpha);
      if (i === 1 && rand() < 0.48) {
        g.globalAlpha = alpha;
        pebble(g, a, side * w * (0.7 + rand() * 0.4), 2 + rand() * 5, '#483835', '#b1987d', '#f3dca3');
      }
    }
  }
  g.restore();
}
function waterside(g, p, seed, side) {
  let i = 0;
  const { dx, dy, w } = p,
    rand = () => hash2(seed + side * 1453, ++i);
  const [bank, shallow, deep, glint] = p.colors;
  const hot = deep[0] > deep[1] * 1.25,
    ice = bank[2] > 155;
  const shore = w - 2 + Math.sin(seed * 0.58) * 4;
  const x = p.x - dy * side * shore,
    y = p.y + dx * side * shore;
  // Tint the shallows and leave streaks inside the channel, even where a tributary meets the river.
  const crest = rgb(glint),
    trough = rgb(deep);
  for (let j = 0; j < 7; j++) {
    const lane = side * w * rand(),
      len = rand() * 22 + 7;
    const a = p.x - dy * lane,
      b = p.y + dx * lane;
    ripple(g, a, b, len * dx, len * dy, rand() * 7 + 1, 0.26, rand() < 0.52 ? crest : trough, 0.07 + rand() * 0.18);
  }
  if (inWater(x - dy * side * 12, y + dx * side * 12)) return;
  g.save();
  g.translate(x, y);
  g.transform(dx, dy, -dy * side, dx * side, 0, 0);
  const foam = rgb(between(shallow, glint, 0.52));
  ripple(g, 0, -14, 42, -3, 33, rand() * 0.3, foam, 0.39);
  ripple(g, 0, -6, 24, 0, 7 + rand() * 4, rand() * 0.45, crest, 0.46);
  ripple(g, 0, 12, 35, rand() * 6, 16, -0.4, rgb(bank, 1.36), 0.65);
  for (let j = 0; j < 6; j++) {
    const a = rand() * 35 - 16,
      b = -rand() * 14;
    ripple(g, a, b, rand() * 6 + 1, 1, rand() * 5, 0.04, crest, 0.72);
  }
  g.restore();
  const light = rgb(between(bank, glint, 0.49)),
    dark = rgb(bank, 0.71),
    mid = rgb(between(bank, glint, 0.24));
  const cluster = rand();
  if (cluster < 0.47) {
    const count = 1 + Math.floor(rand() * 4);
    for (let k = 0; k < count; k++) {
      const along = rand() * 27 - 11,
        across = (rand() * 26 - 8) * side,
        r = (4 + rand() * 10) / (1 + k * 0.53);
      g.globalAlpha = 1;
      pebble(g, x + dx * along - dy * across, y + dy * along + dx * across, r, dark, mid, light);
    }
  } else if (cluster < 0.78 && !hot && !ice) {
    // Rushes grow out of the silt, straight up irrespective of river direction.
    const a = x - dy * side * 13,
      b = y + dx * side * 13;
    for (let k = 0; k < 11; k++) {
      const dx = rand() * 20 - 9,
        h = 9 + rand() * 19;
      g.fillStyle = ['#173f36', '#407747', '#9aaa54'][k % 3];
      g.globalAlpha = 0.84;
      g.beginPath();
      g.moveTo(a + dx - 2, b);
      g.quadraticCurveTo(a + dx, b - h * 0.68, a + dx * 2, b - h);
      g.lineTo(a + dx + 2, b);
      g.fill();
    }
  }
}
export function embankments(g, x, y, w, h) {
  const nearby = (p, pad = 190) => p.x > x - pad && p.x < x + w + pad && p.y > y - pad && p.y < y + h + pad;
  g.save();
  for (const road of roads)
    for (const [i, p] of road.points.entries()) if (nearby(p) && !inWater(p.x, p.y, 24)) towpath(g, p, road.w, i);
  // Worn, tapering approaches make crossings readable in wild country far from the road network.
  for (const b of bridges)
    if (nearby(b, b.long + 205))
      for (const side of [-1, 1]) {
        const dx = b.ax * side,
          dy = b.ay * side;
        for (let j = 0; j < 6; j++) {
          const dist = b.long + 27 * j - 8,
            a = b.x + dist * dx,
            v = b.y + dist * dy;
          if (inWater(a, v)) break;
          g.save();
          g.translate(a, v);
          g.transform(dx, dy, -dy, dx, 0, 0);
          for (let i = 0; i < 4; i++) {
            const half = 47 - i * 6 + Math.cos(i * 2 + j) * 5;
            ripple(g, 0, -half, 59, Math.sin(j) * 7, 4 * half, 0, '#b79768', 0.093 - j * 0.015);
          }
          g.restore();
          towpath(g, { x: a, y: v, dx, dy }, 38, j, 1 - j * 0.16);
        }
      }
  for (const { points } of rivers)
    for (const [i, p] of points.entries())
      if (nearby(p) && p.colors) {
        waterside(g, p, i, 1);
        waterside(g, p, i, -1);
      }
  g.restore();
}

// The Rimeflow runs hot from y 19140 to 24260. Two ribbons of meltwater and molten rock braid through that zone.
const inMixing = (p) => p.x < 24800 && p.y > 19140 && p.y < 24260;
// Bands of a ribbon: its share of the width, its opacity, its colour in the meltwater and in the rock.
const BANDS = [
  [1.35, 0.21, '#38ccea', '#ff682d'],
  [0.71, 0.48, '#38ccea', '#ff682d'],
  [0.24, 0.74, '#d2ffff', '#fff5b4'],
];
// pieces: the numbers of the points in view, each with the next one. A band is one path, so its pieces meet without a seam.
function confluence(points, pieces, t) {
  for (const side of [-1, 1]) {
    const edge = (i) => {
      const p = points[i],
        phase = i * 0.235 - t * 1.18,
        offset = p.w * (side * 0.32 * Math.sin(phase) + 0.085 * Math.cos(phase * 2.8)),
        fade = Math.max(0, Math.min(1, (p.y - 19140) / 380, (24260 - p.y) / 390)),
        width = fade * (14 + 6 * Math.sin(phase * 0.72 + side * 0.9));
      return { x: p.x - p.dy * offset, y: p.y + p.dx * offset, dx: -p.dy * width, dy: p.dx * width };
    };
    const ends = pieces.map((i) => [edge(i), edge(i + 1)]);
    for (const [share, alpha, cold, hot] of BANDS) {
      ctx.globalAlpha = alpha;
      ctx.fillStyle = side === 1 ? hot : cold;
      ctx.beginPath();
      for (const [a, b] of ends) {
        ctx.moveTo(a.x - a.dx * share, a.y - a.dy * share);
        ctx.lineTo(a.x + a.dx * share, a.y + a.dy * share);
        ctx.lineTo(b.x + b.dx * share, b.y + b.dy * share);
        ctx.lineTo(b.x - b.dx * share, b.y - b.dy * share);
      }
      ctx.fill();
    }
  }
}

// Glints that drift downstream.
function drawFlow() {
  const t = state.time,
    blood = worldBloodAmount();
  ctx.lineCap = 'round';
  ctx.lineWidth = 2;
  for (const { points } of rivers) {
    const seen = [];
    for (let i = 1; i < points.length - 2; i++) if (inView(points[i].x, points[i].y, 90)) seen.push(i);
    for (const i of seen) {
      const a = points[i],
        b = points[i + 1];
      if (i % 6 || a.w < 25 || inMixing(a)) continue;
      const seed = hash2(i, a.x),
        life = (t * 0.192 + seed) % 1;
      ctx.save();
      ctx.globalAlpha = 0.83 * Math.sin(life * Math.PI);
      for (let j = -1; j <= 1; j++) {
        const lane = j * a.w * 0.22 + Math.sin(i + t * 2) * 6;
        fish(
          ctx,
          a.x + (b.x - a.x) * life - a.dy * lane,
          a.y + (b.y - a.y) * life + a.dx * lane,
          0.48 + 0.24 * seed,
          Math.atan2(b.y - a.y, b.x - a.x),
          t * 9 + j,
          Math.floor(seed * 5),
        );
      }
      ctx.restore();
    }
    const mixed = seen.filter((i) => inMixing(points[i]));
    if (mixed.length) confluence(points, mixed, t);
    for (const i of seen) {
      const lane = hash2(i, 51) * 1.6 - 0.8,
        life = (t * 0.32 + hash2(i, 52)) % 1,
        a = points[i],
        b = points[i + 1],
        x = a.x + (b.x - a.x) * life * 2.2 - a.dy * a.w * lane,
        y = a.y + (b.y - a.y) * life * 2.2 + a.dx * a.w * lane,
        long = 9 + hash2(i, 53) * 13;
      if (i % 3 === 0 && inMixing(a)) {
        ctx.globalAlpha = 0.19 * (1 - life);
        ctx.fillStyle = '#eee2c7';
        ctx.beginPath();
        ctx.arc(x, y - life * 42, 6 + life * 13, 0, 6.29);
        ctx.fill();
      }
      ctx.globalAlpha = Math.sin(life * Math.PI) * 0.5;
      ctx.strokeStyle = blood > 0.5 ? '#ff7d92' : a.glint;
      ctx.beginPath();
      ctx.moveTo(x - a.dx * long, y - a.dy * long);
      ctx.quadraticCurveTo(x - a.dy * 4, y + a.dx * 4, x + a.dx * long, y + a.dy * long);
      ctx.stroke();
    }
  }
  ctx.globalAlpha = 1;
}
function drawBridge(b) {
  const { long, wide } = b,
    stone = b.x > shadowBorder; // timber in the west, stone in the cold east
  ctx.save();
  ctx.translate(b.x, b.y);
  ctx.save();
  ctx.translate(0, 13);
  ctx.transform(b.ax, b.ay, -b.ay, b.ax, 0, 0);
  ctx.fillStyle = '#04080f66'; // shadow on the water, straight below
  ctx.fillRect(-long, -wide - 3, long * 2, wide * 2 + 6);
  ctx.restore();
  ctx.transform(b.ax, b.ay, -b.ay, b.ax, 0, 0);
  still(`bridge ${stone} ${long} ${wide}`, long * 2 + 20, wide * 2 + 20, wide + 10, () => deck(stone, long, wide));
  ctx.restore();
}
// A bridge that runs to the right, around its middle.
function deck(stone, long, wide) {
  const [beam, plank, light, dark] = stone
      ? ['#3b4152', '#7f8799', '#b4bccb', '#555d70']
      : ['#2e1f17', '#84603f', '#b48a5c', '#59402b'],
    step = stone ? 26 : 13;
  ctx.fillStyle = beam;
  ctx.fillRect(-long, -wide - 5, long * 2, wide * 2 + 10);
  for (let x = -long, i = 0; x < long - 1; x += step, i++) {
    const uneven = stone ? 0 : hash2(i, 61) * 5 - 2;
    ctx.fillStyle = hash2(i, 62) < 0.3 ? dark : plank;
    ctx.fillRect(x + 1, -wide + uneven, Math.min(step, long - x) - 2, wide * 2);
    ctx.fillStyle = light + '66';
    ctx.fillRect(x + 1, -wide + uneven, 2, wide * 2);
    if (stone) {
      ctx.fillStyle = beam;
      for (let y = -wide + 28 - (i % 2) * 14; y < wide; y += 28) ctx.fillRect(x, y, Math.min(step, long - x), 2);
    } else if (x + step < long) {
      ctx.fillStyle = '#401f1666';
      ctx.fillRect(x + 6, -wide + 9 + hash2(i, 65) * 32, 1, 25 + hash2(i, 66) * 32);
      for (const y of [-wide + 11, wide - 14]) {
        ctx.fillStyle = beam;
        ctx.fillRect(x + 4, y, 4, 4);
        ctx.fillStyle = '#e6c992';
        ctx.fillRect(x + 4, y, 2, 1);
      }
    }
  }
  for (const side of [-1, 1]) {
    ctx.fillStyle = '#0005';
    ctx.fillRect(-long, side * wide - 1, long * 2, 8);
    ctx.fillStyle = dark;
    ctx.fillRect(-long, side * wide - 5, long * 2, 9);
    ctx.fillStyle = light;
    ctx.fillRect(-long, side * wide - 5, long * 2, 3);
    for (let x = -long; x <= long + 1; x += long / 3) {
      ctx.fillStyle = beam;
      ctx.fillRect(x - 7, side * wide - 8, 14, 15);
      ctx.fillStyle = light;
      ctx.fillRect(x - 5, side * wide - 7, 10, 10);
    }
  }
}
const LANTERN_LIGHT = [
  [2 / 62, 'rgba(255,190,96,0.42)'],
  [1, 'rgba(255,150,60,0)'],
];
export function drawLantern(x, y, seed = 0) {
  const power = 1 - sunlight();
  if (power > 0.05) addLamp(x, y);
  const glow = power * (0.8 + 0.12 * Math.sin(state.time * 5 + seed) + 0.08 * Math.sin(state.time * 13 + seed * 3));
  ctx.save();
  ctx.translate(x, y);
  ctx.fillStyle = '#0006';
  ctx.beginPath();
  ctx.ellipse(2, 1, 9, 4, 0, 0, 6.283);
  ctx.fill();
  ctx.fillStyle = '#2b231f';
  ctx.fillRect(-2.5, -50, 5, 51);
  ctx.fillRect(-7, -66, 14, 3);
  if (glow > 0.02) {
    ctx.globalCompositeOperation = 'lighter';
    ctx.globalAlpha = Math.min(1, glow);
    orb(ctx, 0, -56, 62, LANTERN_LIGHT);
    ctx.globalAlpha = 1;
    ctx.globalCompositeOperation = 'source-over';
  }
  ctx.fillStyle = '#7f7962';
  ctx.fillRect(-4.5, -63, 9, 13);
  ctx.globalAlpha = power;
  ctx.fillStyle = '#ffdc8f';
  ctx.fillRect(-4.5, -63, 9, 13);
  ctx.globalAlpha = 1;
  ctx.strokeStyle = '#2b231f';
  ctx.lineWidth = 2;
  ctx.strokeRect(-5, -63, 10, 13);
  ctx.restore();
}
export function drawRivers() {
  ctx.save();
  drawFlow();
  for (const b of bridges) if (!b.tidal && inView(b.x, b.y, 200)) drawBridge(b);
  roadLanterns.forEach((l, i) => inView(l.x, l.y, 120) && drawLantern(l.x, l.y, i));
  ctx.restore();
}

// The five stone piers under a long span, with a light on each.
function piers(long, wide) {
  for (let i = -2; i <= 2; i++) {
    const x = (long * i) / 2.65;
    ctx.fillStyle = '#14213688';
    ctx.fillRect(x - 30, -wide - 38, 66, wide * 2 + 96);
    for (const side of [-1, 1]) {
      const y = side * (wide + 10);
      ctx.fillStyle = '#282b40';
      ctx.fillRect(x - 22, y - 24, 44, 56);
      ctx.fillStyle = '#706e83';
      ctx.fillRect(x - 18, y - 23, 36, 44);
      ctx.fillStyle = '#e3d7b6';
      ctx.fillRect(x - 21, y - 22, 42, 9);
      ctx.fillStyle = '#b3faff';
      ctx.fillRect(x - 4, y - 7, 8, 15);
    }
  }
}
// The sound covers the old riverbed. Lay the causeways back over the water, including the long-span stone piers.
export function drawTidalSpans() {
  for (const b of tidalSpans) {
    const { long, wide } = b;
    if (!inView(b.x, b.y, long + 140)) continue;
    if (long > 250) {
      ctx.save();
      ctx.translate(b.x, b.y);
      ctx.transform(b.ax, b.ay, -b.ay, b.ax, 0, 0);
      still(`piers ${long} ${wide}`, long * 2, wide * 2 + 100, wide + 40, () => piers(long, wide));
      ctx.restore();
    }
    drawBridge(b);
  }
}
