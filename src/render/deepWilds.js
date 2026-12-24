// Underground ecology. The ground and sprites use the same fixed sites. Only wings, fire and motes move.
import { terrainHash as rand } from '../core/math.js';
import { state, player } from '../core/state.js';
import { worldSeed } from '../core/seed.js';
import { reaches } from '../world/shafts.js';
import { camps, ropes, underRegion, localRock, inPool, wildFloor } from '../world/underlands.js';
import { terrainZ } from '../world/elevation.js';
import { W, H, ctx, cam, inView } from './canvas.js';
import { SHAFT_DEPTH } from '../world/air.js';
import { ropeSeal, braid } from './spiritRope.js';
import { pitCrew } from './pitCrew.js';
import { palette } from './galleries.js';
import { still } from './battlePaint.js';
import { light } from './gradients.js';
import { stroke, plane, spot, gem, tint } from './travertine.js';

const ink = '#171327';
const patches = new Map();
function patch(i, j) {
  const key = i + j * 512;
  if (patches.has(key)) return patches.get(key);
  const list = [];
  for (let n = 0; n < 16; n++) {
    const k = key * 17 + n,
      r = (a) => rand(k, a, worldSeed);
    const x = (i * 4 + (n % 4) + r(1)) * 205,
      y = (j * 4 + Math.floor(n / 4) + r(2)) * 205;
    const cell = localRock(x, y);
    if (
      !cell ||
      !wildFloor(cell, x, y, 30) ||
      inPool(cell, x, y, 52) ||
      cell.old.some((o) => !o.line && Math.hypot(o.x - x, o.y - y) < o.r * 0.89)
    )
      continue;
    if (
      camps.some((h) => Math.abs(h.x - x) < 355 && Math.abs(h.y - y) < 217) ||
      ropes.some((h) => Math.hypot(h.x - x, h.y - y) < 142)
    )
      continue;
    const biome = underRegion(x, y);
    list.push({ x, y, biome, seed: k, variant: Math.floor(8 * r(3)), size: 0.48 + 0.91 * r(4), tall: r(5) < 0.58 });
  }
  if (patches.size >= 150) patches.delete(patches.keys().next().value);
  patches.set(key, list);
  return list;
}
let shown = [];
export function caveGarden(lights) {
  shown = [];
  for (let i = Math.floor((cam.x - 340) / 820); i <= Math.floor((cam.x + W + 340) / 820); i++)
    for (let j = Math.floor((cam.y - 340) / 820); j <= Math.floor((cam.y + H + 480) / 820); j++)
      for (const p of patch(i, j)) {
        const { x, y, biome, size: s, variant } = p;
        const [stone, lit] = palette[biome];
        if (!inView(x, y, 376)) continue;
        light(ctx, x, y, 224 * s, stone + 'bc', 0.72);
        if (p.tall && variant !== 1) lights.push([x, y, 162 + 110 * s]);
        if (!inView(x, y, 222)) continue;
        shown.push(p);
        spot(ctx, x, y, 47 * s, 14 * s, '#100d207a');
        if (p.tall) light(ctx, x, y, 126 * s, lit + '60', 0.65);
        for (let k = 0; k < 13; k++) {
          const dx = rand(k, p.seed, 19) - 0.5,
            dy = rand(k, p.seed, 38) - 0.5;
          const u = x + dx * 159,
            v = y + dy * 85;
          const width = 3 + rand(k, p.seed, 13) * 12;
          plane(ctx, '#14112a70', u - width, v, u - 3, v - width * 0.55, u + width, v - 1, u + width * 0.4, v + width * 0.32);
          stroke(ctx, 1.6, k % 3 ? stone : lit + '99', u - width, v, u - 3, v - width * 0.55, u + width * 0.8, v - 1);
        }
      }
}
function crystal(g, x, y, h, w, lean, lit, tip, base) {
  const u = x + lean,
    v = y - h;
  plane(g, ink, x - w - 2, y, x - w + lean * 0.72 - 2, v + 17, u, v - 5, x + w + lean * 0.8 + 2, v + 16, x + w + 2, y, x, y + 6);
  plane(
    g,
    tint(g, x, y, u, v, base, lit),
    x - w,
    y - 1,
    x - w + lean * 0.72,
    v + 17,
    u,
    v,
    x + w + lean * 0.8,
    v + 16,
    x + w,
    y,
    x,
    y + 4,
  );
  plane(g, '#17163879', u, v + 25, x + w + lean * 0.8, v + 16, x + w, y, x, y + 4);
  plane(g, tip, x - w + lean * 0.72, v + 17, u, v, u, v + 25);
  stroke(g, 1.6, tip, x, y + 1, u, v + 25, x + w + lean * 0.8, v + 16);
  gem(g, x + lean * 0.64 - 3, y - h * 0.62, 2.5, 5, tip);
}
function cap(g, x, y, h, w, k, lit, tip, base) {
  const lean = (k % 2 ? -1 : 1) * h * 0.17;
  const u = x + lean,
    v = y - h;
  for (const [width, colour] of [
    [w * 0.49, ink],
    [w * 0.36, '#b792aa'],
    [w * 0.16, tip],
  ]) {
    stroke(g, width, colour, x, y, x - lean * 0.31, y - h * 0.33, u, v);
  }
  spot(g, u, v + 3, w + 2, w * 0.31, ink);
  spot(g, u, v + 3, w - 1, w * 0.27, tip);
  for (let i = -4; i <= 4; i++) stroke(g, 1.2, base, u, v + 5, u + w * 0.21 * i, v + 2);
  g.beginPath();
  g.moveTo(u - w, v);
  g.bezierCurveTo(u - w * 0.65, v - w * 0.91, u + w * 0.54, v - w * 0.99, u + w, v);
  g.quadraticCurveTo(u, v + 5, u - w, v);
  g.fillStyle = tint(g, u, v - w * 0.69, u, v, tip, lit, base);
  g.fill();
  g.strokeStyle = ink;
  g.lineWidth = 2.4;
  g.stroke();
  for (let i = -2; i <= 2; i++) spot(g, u + i * w * 0.28, v - w * (0.22 + (i % 2) * 0.075), w * 0.068, w * 0.048, tip);
  for (const s of [-1, 1]) {
    stroke(g, 1.2, lit, u + s * w * 0.62, v + 6, u + s * w * 0.62, v + 18);
    gem(g, u + s * w * 0.62, v + 18, 1.8, 4, tip);
  }
}
function tuft(g, biome, k, tall) {
  const [, lit, tip, base] = palette[biome];
  const coral = ['Rootsea', 'Drowned Coast', 'Lantern Fen'].includes(biome);
  if (k === 5 && tall) {
    // Old striated columns, broken down on the side toward the passage.
    for (let j = -2; j <= 2; j++) {
      const x = j * 19,
        h = (3 - Math.abs(j)) * 32 + 16 * Math.sin(j * 5);
      plane(g, ink, x - 14, 0, x - 10, -h - 9, x + 9, -h - 6, x + 14, 0);
      plane(g, '#39334c', x - 11, 0, x - 9, -h, x, -h + 6, x + 3, 0);
      plane(g, '#50465e', x + 2, 1, x, -h + 6, x + 7, -h + 1, x + 11, -1);
      plane(g, base, x - 9, -h, x - 6, -h - 6, x + 8, -h - 4, x + 7, -h + 1, x, -h + 6);
      stroke(g, 1.8, lit, x - 9, -h, x, -h + 6, x + 7, -h + 1);
      if (j % 2) stroke(g, 2, lit, x + 2, -h + 6, x + 1, -h + 17, x + 3, -h + 22, x + 3, -h + 29);
    }
    return;
  }
  if (k === 6 || (!tall && k % 2)) {
    for (let j = 0; j < 13; j++) {
      const x = rand(j, k, 8) * 91 - 43,
        y = rand(j, k, 9) * 28 - 14;
      const h = (tall ? 25 : 12) * (0.4 + rand(j, k, 24));
      plane(g, ink, x - h, y, x - 0.3 * h, y - h, x + h * 0.65, y - h * 0.87, x + h, y, x + h * 0.3, y + h * 0.18);
      plane(
        g,
        '#393553',
        x - 0.88 * h,
        y - 1,
        x - 0.25 * h,
        y - h * 0.95,
        x + h * 0.52,
        y - h * 0.76,
        x + h * 0.23,
        y - h * 0.26,
      );
      plane(g, '#6e6478', x - h * 0.77, y - h * 0.22, x - 0.25 * h, y - h * 0.95, x + h * 0.5, y - h * 0.74);
      if (j % 4 === 0) gem(g, x, y - h * 0.7, 2.4, 5, lit);
    }
    return;
  }
  for (let j = 0; j < 14; j++) {
    const a = (j - 7) * 0.19,
      h = 7 + rand(j, k, 61) * (tall ? 30 : 15);
    const x = 4 * (j - 7),
      u = x + Math.sin(a) * h,
      v = -Math.cos(a) * h;
    plane(g, base, x - 6, 2, u, v, x + 6, 2);
    stroke(g, 1.3, lit, x, 2, u, v);
    if (j % 3 === 0) spot(g, u, v, 1.8, 3, tip);
  }
  if (!tall) return;
  if (k === 7 || (coral && k === 2)) {
    for (const side of [-1, 1]) {
      // Two forking roots with pendant bioluminescent seed cases.
      for (const [width, col] of [
        [17, ink],
        [11, base],
        [2, lit],
      ]) {
        stroke(g, width, col, 27 * side, 0, side * 12, -23, side * 20, -54, side * 16, -73, side * 33, -104);
        stroke(g, width * 0.6, col, side * 20, -54, side * 47, -70, side * 54, -93);
      }
      for (let i = 0; i < 3; i++) {
        const x = side * (31 + 12 * i),
          y = 45 + 18 * ((i + 1) % 3);
        stroke(g, 1.6, lit, x, -y - 25, x, -y);
        gem(g, x, -y, 7, 11, base);
        gem(g, x, -y, 4, 8, tip);
      }
    }
    return;
  }
  if (biome === 'Bonefields') {
    for (let i = 0; i < 6; i++) {
      const x = -36 + i * 13,
        y = -32 - 29 * Math.sin(i * 0.58);
      for (const [w, c] of [
        [11, ink],
        [7, '#dcc49a'],
        [3, '#fff2cc'],
      ])
        stroke(g, w, c, x, 1, x - 9, y * 0.52, x - 4, y, x + 11, y - 11);
    }
  } else
    for (const j of k === 3 ? [0] : k === 4 ? [0, 1] : [0, -1, 1]) {
      const h = j ? 29 + rand(k, j, 64) * 25 : 62 + k * 6;
      if (coral && (k !== 1 || j) && k !== 4) cap(g, 25 * j, 6 * Math.abs(j), h, h * 0.42, k + j, lit, tip, base);
      else crystal(g, j * 19, j ? 3 : 0, h, h * 0.19, 13 * j + k - 2, lit, tip, base);
    }
  for (let j = 0; j < 8; j++) {
    const x = -32 + j * 9,
      y = 1 + rand(j, k, 16) * 8;
    plane(g, ink, x - 9, y, x - 4, y - 9, x + 4, y - 7, x + 10, y + 2, x, y + 6);
    plane(g, base, x - 7, y - 1, x - 4, y - 8, x + 4, y - 6, x + 8, y);
    stroke(g, 1.7, lit, x - 6, y - 4, x - 3, y - 8, x + 4, y - 6);
  }
}
function tent(g, c) {
  spot(g, 0, 1, 78, 24, '#100e2388');
  plane(g, ink, -69, 3, -6, -92, 48, -81, 82, 8, 18, 18);
  plane(g, c, -4, -87, 45, -79, 78, 5, 30, 14);
  plane(g, '#26192d66', -4, -87, 22, -70, 44, 10, 30, 13);
  plane(g, '#ba8855', -65, 0, -4, -87, 30, 14);
  plane(g, '#613648', -55, 0, -4, -82, 26, 11);
  plane(g, ink, -38, 2, -11, -65, 7, 9);
  plane(g, '#ffa949', -29, 2, -11, -37, -2, 5);
  for (const x of [-60, 53]) stroke(g, 3, '#ebca83', x - 24, 14, x + 8, -12, -5, -88);
  stroke(g, 5, '#57302c', -6, -84, -6, -118);
  plane(g, c, -6, -116, 28, -108, 14, -102, 26, -95, -6, -100);
  gem(g, 5, -107, 4, 5, '#ffde8a');
}
function title(x, y, text) {
  ctx.lineWidth = 4;
  ctx.strokeStyle = ink;
  ctx.fillStyle = '#ffe5ad';
  ctx.textAlign = 'center';
  ctx.font = 'bold 15px Georgia';
  ctx.strokeText(text, x, y);
  ctx.fillText(text, x, y);
}
function daylight(o, lights) {
  if (!inView(o.x, o.y, 610)) return;
  const { x } = o,
    y = o.y - terrainZ(x, o.y);
  lights.push([x, o.y, 470]);
  light(ctx, x, y, 305, '#ffe8ac7a', 0.7);
  plane(
    ctx,
    tint(ctx, x, y - 360, x, y - 10, '#fae4b000', '#fff2c72a'),
    x - 22,
    y - 360,
    x + 54,
    y - 360,
    x + 105,
    y,
    x - 105,
    y,
  );
  ropeSeal(ctx, x, y + 10, state.time, true);
  if (player.ropeRide !== o.name) braid(ctx, x, y - SHAFT_DEPTH, state.time);
  title(x, y + 44, o.name.toUpperCase() + '  ·  ↑');
}
function camp(q, lights) {
  if (!inView(q.x, q.y, 750)) return;
  lights.push([q.x, q.y, 728]);
  const y = q.y - terrainZ(q.x, q.y),
    x = q.x;
  for (const [dx, dy] of [
    [-184, -74],
    [4, -134],
    [190, -42],
  ]) {
    ctx.save();
    ctx.translate(x + dx, y + dy);
    still('miners camp ' + q.biome, 188, 164, 130, () => tent(ctx, palette[q.biome][3]));
    ctx.restore();
  }
  const t = state.time;
  light(ctx, x, y, 187 + 10 * Math.cos(t * 8), '#ff8729bb');
  for (const k of [-1, 1]) stroke(ctx, 7, '#442331', x + k * 16, y - 7, x - k * 15, y + 6);
  for (let i = 0; i < 9; i++) {
    const v = (t * 1.2 + i * 0.35) % 1;
    gem(ctx, x + Math.cos(i * 3 + t * 5) * 10, y - 10 - 32 * v, 8 * (1 - v), 16 * (1 - v), v > 0.57 ? '#ff9d30' : '#fff39c');
  }
  pitCrew(x, y, t);
  title(x, y - 270, q.name.toUpperCase());
  if (reaches.has(q.name)) {
    for (let i = 0; i < 3; i++) {
      const v = y - 78 - i * 15 - 5 * Math.sin(t * 3 - i);
      stroke(ctx, 4, '#150f24', x - 12, v, x, v - 8, x + 12, v);
      stroke(ctx, 2, '#ffd886', x - 12, v, x, v - 8, x + 12, v);
    }
    title(x, y + 95, '↑ CRYSTAL SHELVES');
  }
}
function bats(x, y, t, k) {
  for (let i = 0; i < 5; i++) {
    const a = t * 0.68 + i * 0.11 + k;
    const u = x + Math.cos(a) * 206 + i * 20,
      v = y - 83 + Math.sin(a * 2) * 55 + 12 * Math.sin(i + t * 4);
    const lift = 9 * Math.cos(t * 16 + i * 3);
    spot(ctx, u, v + 94, 9, 3, '#12092450');
    for (const side of [-1, 1])
      plane(
        ctx,
        '#151028',
        u,
        v + 4,
        u + side * 6,
        v - 3 + lift * 0.3,
        u + side * 15,
        v + lift,
        u + side * 9,
        v + lift * 0.5 + 4,
        u + side * 6,
        v + 3,
        u + side * 4,
        v + 6,
      );
    spot(ctx, u, v + 2, 2, 4, ink);
  }
}
export function livingCaves(lights) {
  const t = state.time;
  shown.sort((a, b) => a.y - b.y);
  for (const p of shown) {
    const { x, biome, variant: k, seed, size: s, tall } = p,
      y = p.y - terrainZ(x, p.y);
    const [, lit, tip] = palette[biome];
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(s, s);
    if (seed % 2) ctx.scale(-1, 1);
    if (tall && Math.hypot(player.x - x, player.y - p.y) < 82) ctx.globalAlpha = 0.58;
    still('cave ' + biome + k + tall, 180, 178, 148, () => tuft(ctx, biome, k, tall));
    ctx.restore();
    if (tall && k !== 6) {
      light(ctx, x, y - s * 55, s * 74, lit + '59');
      for (let i = 0; i < 4; i++) {
        const f = (t * 0.23 + i * 0.26 + seed * 0.33) % 1;
        const u = x + Math.sin(i * 3 + t + seed) * 49,
          v = y - f * 137;
        ctx.globalAlpha = Math.sin(f * 3.14);
        spot(ctx, u, v, 1.4, 2.4, tip);
      }
      ctx.globalAlpha = 1;
      if (seed % 31 === 0) bats(x, y, t, seed);
    }
  }
  for (const o of ropes) daylight(o, lights);
  for (const q of camps) camp(q, lights);
}
