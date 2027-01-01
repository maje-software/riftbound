// Animated surf, scree, gulls, and two small wilderness regions. The atlas uses simplified peak silhouettes.
import { drawTravellers } from './war.js';
import { roadLife } from './caravan.js';
import { gates, nightRoad } from './veil.js';
import { crag, rockAt } from './crags.js';
import { groundRanges } from './ranges.js';
import { W, H, cam, ctx, inView } from './canvas.js';
import { light } from './gradients.js';
import { world, OVERWORLD_WIDTH as width } from '../core/constants.js';
import { hash2 } from '../core/math.js';
import { drawShore, seaChart } from './tidewater.js';
import { peakRuns, districts, districtAt, isles } from '../world/relief.js';
import { state } from '../core/state.js';
import { glow } from './landscape.js';
import { depthSource } from './depth.js';
import { drawIsleLand } from './homelands.js';
import { frontSettings } from '../save/settings.js';
// Where things grow in a district: [x, y, number]. That never changes, and most of the 460 tries fall outside it.
const growth = new Map();
function growthOf(o) {
  let list = growth.get(o);
  if (list) return list;
  list = [];
  for (let j = 0; j < 460; j++) {
    const x = o.x + (hash2(j, 9) - 0.5) * 2 * o.rx,
      y = o.y + (hash2(4, j) - 0.5) * 2 * o.ry;
    if (districtAt(x, y)?.id === o.id) list.push([x, y, j]);
  }
  growth.set(o, list);
  return list;
}
function district(g, o, map) {
  if (o.id === 'ember' && !map) return; // the starting area has its own looks (render/emberwatch.js)
  if (o.home) return; // the homelands' camps look like the regions around them (the Southern Reaches)
  if (!map && !inView(o.x, o.y, o.rx * 1.3)) return;
  const color = o.id === 'reach' ? '#654692' : o.id === 'fen' ? '#bf6b24' : o.id === 'ember' ? '#d9a04a' : '#409999',
    r = o.rx * 1.14;
  light(g, o.x, o.y, r, color + (map ? 'c4' : '62'), o.ry / o.rx, 10 / r);
  if (map) return;
  for (const [x, y, j] of growthOf(o)) {
    if (!inView(x, y, 22)) continue;
    const b = o.id === 'fen';
    if (j % 3) {
      g.save();
      g.translate(x, y);
      if (o.id === 'reach') {
        for (let i = -1; i < 2; i++) {
          const u = i * 6,
            v = (i ? -7 : -14) + 2 * Math.sin(j + state.time);
          g.fillStyle = i ? '#7963af' : '#d2aafe';
          g.beginPath();
          g.moveTo(0, 0);
          g.lineTo(u - 4, v);
          g.lineTo(u, v - 6);
          g.lineTo(u + 4, v);
          g.fill();
        }
      } else if (b) {
        for (let i = -1; i <= 1; i++) {
          const u = i * 7 + Math.sin(j + state.time),
            v = -12 + i * 4;
          g.strokeStyle = '#643628';
          g.lineWidth = 1.6;
          g.beginPath();
          g.moveTo(0, 0);
          g.lineTo(u, v);
          g.stroke();
          g.fillStyle = '#f29231';
          g.beginPath();
          g.ellipse(u, v, 2.5, 5, i * 0.5, 0, 6.29);
          g.fill();
        }
      } else {
        g.rotate(j);
        for (let i = 0; i < 6; i++) {
          g.fillStyle = i % 2 ? '#f2d8a4' : '#cf9374';
          g.beginPath();
          g.ellipse(0, -5, 2.4, 6, 0, 0, 6.29);
          g.fill();
          g.rotate(0.32);
        }
      }
      g.restore();
      continue;
    }
    for (let k = 0; k < 6; k++) {
      const a = j + k * 2.39,
        dx = Math.cos(a) * k * 2,
        dy = Math.sin(a) * k;
      g.fillStyle =
        o.id === 'reach'
          ? ['#7274c6', '#ffc7ce', '#baffee'][k % 3]
          : b
            ? ['#ae5629', '#dc973e', '#ffca59'][k % 3]
            : ['#bda784', '#dfd9bf', '#fbf7da'][k % 3];
      g.beginPath();
      g.ellipse(x + dx, y + dy, 3.7, 1.6, a, 0, 6.283);
      g.fill();
    }
    if (b && j % 6 === 0)
      glow(x + Math.cos(j + state.time) * 13, y - 25 + 12 * Math.sin(state.time * 1.4 + j), 10, '#ffad32', 0.83);
  }
}
// land(g): paints the atlas's land inside the current clip (render/minimap.js), for the isles.
export function* reliefAtlas(g, land) {
  for (const o of districts) {
    district(g, o, true);
    yield;
  }
  yield* seaChart(g);
  for (const isle of isles) {
    drawIsleLand(g, land, [isle]);
    yield;
  }
}
const drawPeak = (p) => crag(rockAt(p.x, p.y), p.x, p.y, p.r * 1.08); // until its sheet is there
// Runs once at startup, called by main.js: mountains are drawn in the depth-sorted pass (render/depth.js), by their foot.
// Each painted formation shares the elevation and draw order of its foot.
export function setupWilds() {
  depthSource(gates);
  depthSource(roadLife);
  depthSource(drawTravellers);
  depthSource((add) => groundRanges(add, peakRuns, drawPeak));
}
export function drawRelief() {
  for (const o of districts) district(ctx, o, false);
  drawShore(ctx);
  drawIsleLand(ctx);
  nightRoad();
}
// Flocks fly fixed paths through the world (never with the camera): each cell of the map may hold one flock that
// crosses it in its own direction and rhythm. fn(x, y, angle, seed) gets the leader of every flock near the view.
export function forEachFlock(cell, chance, fn, t = state.time) {
  const x0 = Math.floor((cam.x - cell) / cell),
    y0 = Math.floor((cam.y - cell) / cell),
    x1 = Math.floor((cam.x + W + cell) / cell),
    y1 = Math.floor((cam.y + H + cell) / cell);
  for (let cx = x0; cx <= x1; cx++)
    for (let cy = y0; cy <= y1; cy++) {
      const seed = hash2(cx * 7 + 3, cy * 13 + 5);
      if (seed > chance) continue;
      const a = hash2(cx, cy + 99) * Math.PI * 2,
        period = 34 + hash2(cx + 41, cy) * 22,
        p = ((((t + seed * 997) % period) + period) % period) / period,
        mx = (cx + 0.5) * cell,
        my = (cy + 0.5) * cell,
        span = cell * 1.6;
      const x = mx + Math.cos(a) * span * (p - 0.5),
        y = my + Math.sin(a) * span * (p - 0.5);
      if (inView(x, y, 260)) fn(x, y, a, seed, p);
    }
}
export function wildlife() {
  if (!frontSettings.scenery) return;
  const t = state.time;
  ctx.save();
  ctx.lineWidth = 2.2;
  ctx.shadowColor = '#010b19';
  ctx.shadowOffsetY = 2;
  forEachFlock(2400, 0.32, (lx, ly, a, seed, p) => {
    const bySea = lx < 2150 || ly < 2100 || lx > width - 1900 || ly > world.h - 2400,
      fade = Math.min(1, p * 8, (1 - p) * 8);
    if (!bySea && seed > 0.16) return;
    ctx.globalAlpha = fade;
    ctx.strokeStyle = bySea ? '#eee6cc' : '#2a2335';
    const ux = Math.cos(a),
      uy = Math.sin(a);
    for (let i = 0; i < 5; i++) {
      const back = Math.ceil(i / 2) * 34,
        side = (i % 2 ? 1 : -1) * Math.ceil(i / 2) * 26,
        x = lx - ux * back - uy * side + Math.sin(t * 0.7 + i) * 6,
        y = ly - uy * back + ux * side + Math.sin(t * 0.5 + i * 0.56) * 8;
      const h = 3 + Math.sin(t * 5 + i * 2 + seed * 9) * 5;
      ctx.beginPath();
      ctx.moveTo(x - 12, y - h);
      ctx.quadraticCurveTo(x - 6, y - h - 2, x, y + 1);
      ctx.quadraticCurveTo(x + 7, y - h - 2, x + 13, y - h);
      ctx.stroke();
    }
  });
  ctx.restore();
}
