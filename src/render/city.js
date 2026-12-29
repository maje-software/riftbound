// How Hearthmere looks: cobbles, walls, houses, fountain, people. Where everything stands: world/city.js.
import { pavement, avenuesOf, streetBounds } from './wardStreets.js';
import { building, realmReady } from './landscape.js';
import { GRAND, paintGrand } from './townhouses.js';
import { hash2 } from '../core/math.js';
import { state } from '../core/state.js';
import { worldBloodAmount } from '../encounters/blood.js';
import { ctx, inView } from './canvas.js';
import { drawLantern } from './rivers.js';
import { CITY, WALL_HEIGHT, buildings, cityTowers, cityWalls, fountain, gates } from '../world/city.js';

const SCALE = 1.12,
  frame = streetBounds('home');

function polygon(g, points, color, line) {
  g.fillStyle = color;
  g.beginPath();
  points.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y)));
  g.closePath();
  g.fill();
  if (!line) return;
  g.strokeStyle = line;
  g.lineWidth = 1.5;
  g.stroke();
}
// The ground, as a list of jobs of about the same length.
function groundJobs(g) {
  const { r } = CITY,
    rows = Math.ceil((2 * r + 40) / 13),
    half = Math.ceil(rows / 2);
  const paved = (x, y, pad = 0) =>
    Math.hypot(x, y) < 158 + pad || (Math.hypot(x, y) < r + 24 && Math.min(Math.abs(x), Math.abs(y)) < 44 + pad);
  function grass() {
    const green = g.createRadialGradient(0, 0, r * 0.5, 0, 0, r + 30);
    green.addColorStop(0, '#75805a');
    green.addColorStop(0.9, '#5d6b49');
    green.addColorStop(1, '#5d6b4900');
    g.fillStyle = green;
    g.beginPath();
    g.arc(0, 0, r + 30, 0, 6.283);
    g.fill();
    for (let i = 0; i < 900; i++) {
      const a = hash2(i, 1) * 6.283,
        d = Math.sqrt(hash2(i, 2)) * (r - 20),
        x = Math.cos(a) * d,
        y = Math.sin(a) * d;
      g.strokeStyle = i % 3 ? '#4f5f3b88' : '#93a06a88';
      g.lineWidth = 1.5;
      g.beginPath();
      g.moveTo(x, y);
      g.lineTo(x - 2, y - 6);
      g.moveTo(x, y);
      g.lineTo(x + 3, y - 5);
      g.stroke();
    }
    // The square and the streets to the four gates.
    g.fillStyle = '#4d4842';
    g.beginPath();
    g.arc(0, 0, 164, 0, 6.283);
    g.fill();
    g.fillRect(-r - 24, -48, 2 * r + 48, 96);
    g.fillRect(-48, -r - 24, 96, 2 * r + 48);
  }
  function cobbles(from, to) {
    for (let row = from; row < to; row++) {
      const y = -r - 18 + row * 13;
      for (let x = -r - 18 + (row % 2) * 9; x < r + 22; x += 18) {
        if (!paved(x, y)) continue;
        const tone = 104 + hash2(x + 900, y + 900) * 46;
        g.fillStyle = `rgb(${tone + 8},${tone},${tone - 14})`;
        g.beginPath();
        g.roundRect(x - 8 + hash2(x, y) * 2, y - 5.5, 15, 11, 4);
        g.fill();
      }
    }
  }
  // Flower beds around the square.
  function beds() {
    for (let i = 0; i < 130; i++) {
      const a = hash2(i, 5) * 6.283,
        d = 172 + hash2(i, 6) * 18,
        x = Math.cos(a) * d,
        y = Math.sin(a) * d;
      if (paved(x, y, 8)) continue;
      g.fillStyle = ['#e8c15a', '#d9738a', '#c9d6f2', '#b184d6'][i % 4];
      g.beginPath();
      g.arc(x, y, 2.6, 0, 6.283);
      g.fill();
    }
  }
  return [grass, () => cobbles(0, half), () => cobbles(half, rows), beds];
}
const WALL_COLORS = ['#d9c7a2', '#c9b69a', '#d3bda6', '#cdb892'],
  ROOF_COLORS = [
    ['#a5523d', '#7f3a2c'],
    ['#5a7391', '#415672'],
    ['#8a6d43', '#684f2f'],
    ['#6f4a78', '#523358'],
  ];
import { cottage, tradeLights, chimneySmoke, flueOf } from './hamlets.js';
import { bigPicture } from './bigPicture.js';
import { outlines } from '../world/wards.js';
function innSign(g, y) {
  g.fillStyle = '#3a2619';
  g.fillRect(-54, y - 4, 108, 19);
  g.fillStyle = '#f3cf83';
  g.font = 'bold 10px Georgia';
  g.textAlign = 'center';
  g.fillText('LANTERN & LADLE', 0, y + 9);
}
const isCottage = (b, n) => n % 3 !== 0 || b.kind === 'inn';
function paintHouse(g, b, n) {
  const { w, h } = b,
    front = Math.min(62, h * 0.46), // height of the front wall
    [lit, shade] = ROOF_COLORS[b.roof];
  g.save();
  g.translate(b.x - CITY.x, b.y - CITY.y);
  if (isCottage(b, n)) {
    cottage(g, w, h, b.kind === 'inn' ? 0 : n, (n + b.roof + 1) % 6);
    if (b.kind === 'inn') innSign(g, -front);
    g.restore();
    return;
  }
  if (building(g, b, 'sun', n)) {
    g.restore();
    return;
  }
  g.fillStyle = '#0005';
  g.beginPath();
  g.ellipse(8, 0, w * 0.56, 13, 0, 0, 6.283);
  g.fill();
  const west = -w / 2 + 6,
    east = w / 2 - 6;
  polygon(
    g,
    [
      [west, 0],
      [west, -front],
      [east, -front],
      [east, 0],
    ],
    WALL_COLORS[n % 4],
    '#4a382b',
  );
  // Timber frame
  g.fillStyle = '#5b402c';
  for (const bx of [west, -w / 6 - 2, w / 6 - 2, east - 5]) g.fillRect(bx, -front, 5, front);
  g.fillRect(west, -front * 0.5, w - 12, 4);
  g.fillStyle = '#7b7367';
  g.fillRect(west - 1, -7, w - 10, 7);
  // Door and lit windows
  g.fillStyle = '#3a2619';
  g.beginPath();
  g.roundRect(-12, -38, 24, 38, [11, 11, 0, 0]);
  g.fill();
  g.fillStyle = '#8f6238';
  g.beginPath();
  g.roundRect(-9, -35, 18, 35, [9, 9, 0, 0]);
  g.fill();
  g.fillStyle = '#f0c869';
  g.fillRect(4, -18, 3, 3);
  for (const s of [-1, 1]) {
    const wx = s * w * 0.32,
      wy = -front * 0.5;
    g.fillStyle = '#4a3325';
    g.fillRect(wx - 11, wy - 13, 22, 20);
    g.fillStyle = '#ffd98a';
    g.fillRect(wx - 9, wy - 11, 18, 16);
    g.fillStyle = '#4a3325';
    g.fillRect(wx - 1, wy - 11, 2, 16);
    g.fillStyle = s * (n % 2 ? 1 : -1) > 0 ? '#c75d62' : '#e0b153';
    g.fillRect(wx - 11, wy + 7, 22, 4);
  }
  // Roof: the far slope, then the near slope with rows of shingles
  const ridge = -front - (h - front) * 0.62,
    eaves = -front + 9;
  polygon(
    g,
    [
      [-w / 2 + 8, ridge],
      [-w / 2 + 16, -h],
      [w / 2 - 16, -h],
      [w / 2 - 8, ridge],
    ],
    shade,
    '#2d1d1b',
  );
  polygon(
    g,
    [
      [-w / 2 - 3, eaves],
      [-w / 2 + 8, ridge],
      [w / 2 - 8, ridge],
      [w / 2 + 3, eaves],
    ],
    lit,
    '#2d1d1b',
  );
  g.strokeStyle = shade;
  g.lineWidth = 1.5;
  for (let ry = ridge + 9, row = 0; ry < eaves - 1; ry += 9, row++) {
    const half = w / 2 - 8 + (11 * (ry - ridge)) / (eaves - ridge);
    g.beginPath();
    g.moveTo(-half, ry);
    g.lineTo(half, ry);
    for (let sx = -half + 6 + (row % 2) * 7; sx < half; sx += 14) {
      g.moveTo(sx, ry);
      g.lineTo(sx, ry - 8);
    }
    g.stroke();
  }
  g.fillStyle = '#ffffff22';
  g.fillRect(-w / 2 + 9, ridge, w - 18, 3);
  // Chimney
  g.fillStyle = '#6d625b';
  g.fillRect(w * 0.24, -h - 2, 16, 24);
  g.fillStyle = '#45403d';
  g.fillRect(w * 0.24 - 2, -h - 5, 20, 5);
  g.restore();
}
function paintStall(g, b) {
  const { w, h } = b,
    fish = b.roof === 1,
    cloth = fish ? ['#3f7f86', '#e9e0c8'] : ['#b0443f', '#f0e2c0'],
    goods = fish ? ['#9fc3d1', '#c7d7dc', '#d98d6b'] : ['#e2a13f', '#b6d36b', '#c8506a', '#8fd1ff'];
  g.save();
  g.translate(b.x - CITY.x, b.y - CITY.y);
  g.fillStyle = '#0005';
  g.beginPath();
  g.ellipse(4, 0, w * 0.54, 10, 0, 0, 6.283);
  g.fill();
  g.fillStyle = '#2d211a';
  g.fillRect(-w / 2 + 4, -h + 12, w - 8, h - 14);
  g.fillStyle = '#7c5a3a';
  g.fillRect(-w / 2 + 2, -22, w - 4, 22);
  g.fillStyle = '#a27a50';
  g.fillRect(-w / 2 + 2, -26, w - 4, 6);
  for (let i = 0; i < 12; i++) {
    g.fillStyle = goods[i % goods.length];
    g.beginPath();
    g.ellipse(-w / 2 + 10 + (i * (w - 20)) / 11, -28, 4.5, fish ? 2.6 : 4, 0, 0, 6.283);
    g.fill();
  }
  const sw = w / 8;
  for (let i = 0; i < 8; i++) {
    const a = -w / 2 + i * sw;
    polygon(
      g,
      [
        [a * 0.94, -h],
        [(a + sw) * 0.94, -h],
        [a + sw, -h + 25],
        [a, -h + 25],
      ],
      cloth[i % 2],
    );
    g.beginPath();
    g.arc(a + sw / 2, -h + 25, sw / 2, 0, Math.PI);
    g.fill();
  }
  g.restore();
}
function paintWall(g, p) {
  const [x, y, x2, y2] = [p.x - CITY.x, p.y - CITY.y, p.x2 - CITY.x, p.y2 - CITY.y],
    up = WALL_HEIGHT,
    d = Math.hypot(x2 - x, y2 - y),
    nx = (-(y2 - y) / d) * 11,
    ny = ((x2 - x) / d) * 11,
    viewer = ny > 0 ? 1 : -1, // the side that faces the viewer
    [fx, fy, fx2, fy2] = [x + nx * viewer, y + ny * viewer, x2 + nx * viewer, y2 + ny * viewer];
  polygon(
    g,
    [
      [fx, fy],
      [fx2, fy2],
      [fx2, fy2 - up],
      [fx, fy - up],
    ],
    '#8b8378',
    '#4b4640',
  );
  g.strokeStyle = '#6a645b';
  g.lineWidth = 1;
  for (let row = 1; row < 4; row++) {
    const h = (row * up) / 4;
    g.beginPath();
    g.moveTo(fx, fy - h);
    g.lineTo(fx2, fy2 - h);
    for (let i = 0; i < 5; i++) {
      const t = (i + (row % 2) * 0.5) / 5,
        bx = fx + (fx2 - fx) * t,
        by = fy + (fy2 - fy) * t - h;
      g.moveTo(bx, by);
      g.lineTo(bx, by + up / 4);
    }
    g.stroke();
  }
  // Walkway on top, with battlements on both sides
  const top = [
    [x + nx, y + ny - up],
    [x2 + nx, y2 + ny - up],
    [x2 - nx, y2 - ny - up],
    [x - nx, y - ny - up],
  ];
  polygon(g, top, '#b0a797', '#5b554d');
  for (let i = 0; i < 5; i++)
    for (const s of [-1, 1]) {
      const t = (i + 0.5) / 5,
        bx = x + (x2 - x) * t + nx * s,
        by = y + (y2 - y) * t + ny * s - up;
      g.fillStyle = '#8f877b';
      g.fillRect(bx - 4, by - 8, 8, 9);
      g.fillStyle = '#c9c0ae';
      g.fillRect(bx - 4, by - 10, 8, 4);
    }
}
function paintTower(g, t) {
  const x = t.x - CITY.x,
    y = t.y - CITY.y;
  g.fillStyle = '#0005';
  g.beginPath();
  g.ellipse(x + 5, y + 10, 36, 13, 0, 0, 6.283);
  g.fill();
  const stone = g.createLinearGradient(x - 28, 0, x + 28, 0);
  stone.addColorStop(0, '#a39a8b');
  stone.addColorStop(0.6, '#8b8377');
  stone.addColorStop(1, '#5f5850');
  g.fillStyle = stone;
  g.beginPath();
  g.moveTo(x - 27, y - 58);
  g.lineTo(x - 27, y + 6);
  g.quadraticCurveTo(x, y + 19, x + 27, y + 6);
  g.lineTo(x + 27, y - 58);
  g.fill();
  g.strokeStyle = '#5d574f88';
  g.lineWidth = 1;
  for (let k = 0; k < 5; k++) {
    g.beginPath();
    g.moveTo(x - 27, y - 46 + k * 12);
    g.quadraticCurveTo(x, y - 33 + k * 12, x + 27, y - 46 + k * 12);
    g.stroke();
  }
  g.fillStyle = '#2b2522';
  g.fillRect(x - 3, y - 30, 6, 18);
  polygon(
    g,
    [
      [x - 36, y - 54],
      [x, y - 112],
      [x + 36, y - 54],
      [x, y - 42],
    ],
    '#5a7391',
    '#2c3a4d',
  );
  polygon(
    g,
    [
      [x, y - 112],
      [x + 36, y - 54],
      [x, y - 42],
    ],
    '#415672',
  );
}
const own = buildings.filter((b) => !b.ward); // render/wardArt.js draws the houses of the outer wards
function cityJobs(g) {
  // From north to south, so that what stands in front covers what is behind.
  const things = [
      ...own.map((b, i) => [
        b.y,
        () =>
          b.kind === 'stall'
            ? paintStall(g, b)
            : GRAND.includes(b.kind)
              ? paintGrand(g, { ...b, x: b.x - CITY.x, y: b.y - CITY.y }, i)
              : paintHouse(g, b, i),
      ]),
      ...cityWalls.map((w) => [(w.y + w.y2) / 2, () => paintWall(g, w)]),
      ...cityTowers.map((t) => [t.y + 8, () => paintTower(g, t)]),
    ].sort((a, b) => a[0] - b[0]),
    jobs = [() => pavement(g, 'home'), ...groundJobs(g), () => avenuesOf(g, 'home', { ...CITY, buildings })];
  for (let i = 0; i < things.length; i += 5) jobs.push(() => things.slice(i, i + 5).forEach(([, paint]) => paint()));
  return jobs;
}
const showCity = bigPicture(CITY, frame, SCALE, cityJobs, () => realmReady);
// Every second house has a fire going: [x, y, seed] of the mouth of its chimney.
const flues = own.flatMap((b, n) => {
  if (n % 2 || !['house', 'inn', 'townhouse'].includes(b.kind)) return [];
  if (b.kind === 'townhouse') return [[b.x + b.w * 0.26 + 7, b.y - b.h - 8, n]];
  return [[...(isCottage(b, n) ? flueOf(b) : [b.x + b.w * 0.24 + 8, b.y - b.h - 8]), n]];
});
function drawFountain() {
  const { x, y, r } = fountain,
    t = state.time,
    blood = worldBloodAmount() > 0.5;
  ctx.save();
  ctx.translate(x, y);
  const basin = (at, size, color) => {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.ellipse(0, at, size, size * 0.8, 0, 0, 6.283);
    ctx.fill();
  };
  basin(8, r + 2, '#0006');
  basin(4, r, '#6f6a62');
  basin(-2, r, '#a59c8d');
  basin(-1, r - 8, blood ? '#7d1830' : '#3c7f95');
  ctx.strokeStyle = blood ? '#ff8ba0aa' : '#d4f3f7aa';
  ctx.lineWidth = 1.5;
  for (let i = 0; i < 3; i++) {
    const k = (t * 0.5 + i / 3) % 1;
    ctx.globalAlpha = 1 - k;
    ctx.beginPath();
    ctx.ellipse(0, -1, 12 + k * 28, (12 + k * 28) * 0.8, 0, 0, 6.283);
    ctx.stroke();
  }
  ctx.globalAlpha = 1;
  ctx.fillStyle = '#8b8377';
  ctx.fillRect(-8, -38, 16, 38);
  ctx.fillStyle = '#b7ad9c';
  ctx.beginPath();
  ctx.ellipse(0, -38, 20, 8, 0, 0, 6.283);
  ctx.fill();
  ctx.strokeStyle = blood ? '#ff9aac' : '#d9f6fb';
  ctx.lineWidth = 2;
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * 6.283 + 0.2,
      far = 27 + 2 * Math.sin(t * 6 + i);
    ctx.globalAlpha = 0.55 + 0.25 * Math.sin(t * 9 + i * 2);
    ctx.beginPath();
    ctx.moveTo(0, -42);
    ctx.quadraticCurveTo(Math.cos(a) * far * 0.6, -66, Math.cos(a) * far, -4 + Math.sin(a) * far * 0.7);
    ctx.stroke();
  }
  ctx.restore();
}
const LANTERNS = [
  [-118, -118],
  [118, -118],
  [-112, 60],
  [102, 60],
  [-64, -420],
  [64, -420],
  [-64, 420],
  [64, 420],
];
export function drawCity() {
  if (!showCity()) return;
  const blood = worldBloodAmount(),
    t = state.time;
  if (blood > 0) {
    ctx.fillStyle = `rgba(90,0,18,${blood * 0.45})`;
    ctx.beginPath();
    for (const [x, y] of outlines.home) ctx.lineTo(CITY.x + x, CITY.y + y);
    ctx.fill();
  }
  if (inView(fountain.x, fountain.y, fountain.r + 40)) drawFountain();
  own.forEach((b, i) => {
    if (!GRAND.includes(b.kind) && b.kind !== 'stall' && isCottage(b, i) && inView(b.x, b.y, b.h + 40))
      tradeLights(ctx, b, b.kind === 'inn' ? 0 : i, t);
  });
  for (const [x, y, seed] of flues) if (inView(x + 8, y - 30, 45)) chimneySmoke(ctx, x, y, seed, t);
  for (const [dx, dy] of LANTERNS) if (inView(CITY.x + dx, CITY.y + dy, 130)) drawLantern(CITY.x + dx, CITY.y + dy, dx);
  // Banners on the gate towers
  for (const [i, { x, y, gate }] of cityTowers.entries()) {
    if (!gate || !inView(x, y - 125, 40)) continue;
    const wave = Math.sin(t * 4 + i);
    ctx.fillStyle = '#c9a24e';
    ctx.beginPath();
    ctx.moveTo(x, y - 138);
    ctx.quadraticCurveTo(x + 14, y - 141 + wave * 3, x + 30, y - 130 + wave * 5);
    ctx.lineTo(x, y - 122);
    ctx.fill();
    ctx.fillStyle = '#3b332c';
    ctx.fillRect(x - 1, y - 140, 2, 30);
  }
  const north = gates[3];
  if (!inView(north.x, north.y - 92, 200)) return;
  ctx.save();
  ctx.textAlign = 'center';
  ctx.font = 'bold 22px Georgia';
  ctx.lineWidth = 4;
  ctx.strokeStyle = '#1b1712cc';
  ctx.fillStyle = '#f5d492';
  ctx.strokeText(CITY.name, north.x, north.y - 92);
  ctx.fillText(CITY.name, north.x, north.y - 92);
  ctx.restore();
}
