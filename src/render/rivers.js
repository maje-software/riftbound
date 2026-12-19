// How rivers, bridges and road lanterns look. Their course: world/rivers.js and world/city.js (roads).
import { shadowBorder } from '../core/constants.js';
import { hash2 } from '../core/math.js';
import { state } from '../core/state.js';
import { worldBloodAmount } from '../encounters/blood.js';
import { H, W, cam, ctx } from './canvas.js';
import { roadLanterns, roads } from '../world/city.js';
import { regionWeights } from '../world/regions.js';
import { bridges, rivers } from '../world/rivers.js';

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
function waterColors(x, y) {
  const weights = regionWeights(x, y),
    sum = weights.reduce((a, b) => a + b) || 1;
  return [0, 1, 2, 3].map((part) =>
    [0, 1, 2].map((c) => Math.round(weights.reduce((v, w, i) => v + w * WATER[i][part][c], 0) / sum)),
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
  for (const river of rivers) for (const p of river.points) p.colors = waterColors(p.x, p.y);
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

const visible = (x, y, pad) => x > cam.x - pad && x < cam.x + W + pad && y > cam.y - pad && y < cam.y + H + pad;
// Glints that drift downstream.
function drawFlow() {
  const t = state.time,
    blood = worldBloodAmount();
  ctx.lineCap = 'round';
  ctx.lineWidth = 2;
  for (const { points } of rivers)
    for (let i = 1; i < points.length - 2; i++) {
      if (!visible(points[i].x, points[i].y, 90)) continue;
      const lane = hash2(i, 51) * 1.6 - 0.8,
        life = (t * 0.32 + hash2(i, 52)) % 1,
        a = points[i],
        b = points[i + 1],
        x = a.x + (b.x - a.x) * life * 2.2 - a.dy * a.w * lane,
        y = a.y + (b.y - a.y) * life * 2.2 + a.dx * a.w * lane,
        long = 9 + hash2(i, 53) * 13;
      if (a.x < 12400 && a.y > 9570 && a.y < 12130) {
        ctx.save();
        ctx.globalAlpha = 0.64;
        ctx.lineWidth = 3.8;
        for (const sign of [1, -1]) {
          ctx.strokeStyle = sign === 1 ? '#ff984f' : '#66deef';
          ctx.beginPath();
          for (let j = 0; j < 16; j++) {
            const swirl = sign * a.w * 0.28 * Math.sin(i * 0.19 + t + j * 0.26);
            ctx.lineTo(a.x + j * a.dx * 9 - a.dy * swirl, a.y + j * a.dy * 9 + a.dx * swirl);
          }
          ctx.stroke();
        }
        if (i % 3 === 0) {
          ctx.globalAlpha = 0.19 * (1 - life);
          ctx.fillStyle = '#eee2c7';
          ctx.beginPath();
          ctx.arc(x, y - life * 42, 6 + life * 13, 0, 6.29);
          ctx.fill();
        }
        ctx.restore();
      }
      ctx.globalAlpha = Math.sin(life * Math.PI) * 0.5;
      ctx.strokeStyle = blood > 0.5 ? '#ff7d92' : rgb(a.colors[3]);
      ctx.beginPath();
      ctx.moveTo(x - a.dx * long, y - a.dy * long);
      ctx.quadraticCurveTo(x - a.dy * 4, y + a.dx * 4, x + a.dx * long, y + a.dy * long);
      ctx.stroke();
    }
  ctx.globalAlpha = 1;
}
function drawBridge(b) {
  const stone = b.x > shadowBorder, // timber in the west, stone in the cold east
    [beam, plank, light, dark] = stone
      ? ['#3b4152', '#7f8799', '#b4bccb', '#555d70']
      : ['#2e1f17', '#84603f', '#b48a5c', '#59402b'],
    { long, wide } = b,
    step = stone ? 26 : 13;
  ctx.save();
  ctx.translate(b.x, b.y);
  ctx.fillStyle = '#04080f66'; // shadow on the water, straight below
  ctx.save();
  ctx.translate(0, 13);
  ctx.transform(b.ax, b.ay, -b.ay, b.ax, 0, 0);
  ctx.fillRect(-long, -wide - 3, long * 2, wide * 2 + 6);
  ctx.restore();
  ctx.transform(b.ax, b.ay, -b.ay, b.ax, 0, 0);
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
      for (let y = -wide + 28 - (i % 2) * 14; y < wide; y += 28) ctx.fillRect(x, y, step, 2);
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
  ctx.restore();
}
export function drawLantern(x, y, seed = 0) {
  const glow = 0.8 + 0.12 * Math.sin(state.time * 5 + seed) + 0.08 * Math.sin(state.time * 13 + seed * 3);
  ctx.save();
  ctx.translate(x, y);
  ctx.fillStyle = '#0006';
  ctx.beginPath();
  ctx.ellipse(2, 1, 9, 4, 0, 0, 6.283);
  ctx.fill();
  ctx.fillStyle = '#2b231f';
  ctx.fillRect(-2.5, -50, 5, 51);
  ctx.fillRect(-7, -66, 14, 3);
  ctx.globalCompositeOperation = 'lighter';
  const light = ctx.createRadialGradient(0, -56, 2, 0, -56, 62);
  light.addColorStop(0, `rgba(255,190,96,${0.42 * glow})`);
  light.addColorStop(1, 'rgba(255,150,60,0)');
  ctx.fillStyle = light;
  ctx.fillRect(-62, -118, 124, 124);
  ctx.globalCompositeOperation = 'source-over';
  ctx.fillStyle = '#ffdc8f';
  ctx.fillRect(-4.5, -63, 9, 13);
  ctx.strokeStyle = '#2b231f';
  ctx.lineWidth = 2;
  ctx.strokeRect(-5, -63, 10, 13);
  ctx.restore();
}
export function drawRivers() {
  ctx.save();
  drawFlow();
  for (const b of bridges) if (visible(b.x, b.y, 200)) drawBridge(b);
  roadLanterns.forEach((l, i) => visible(l.x, l.y, 120) && drawLantern(l.x, l.y, i));
  ctx.restore();
}
