// Animated surf, scree, gulls, and two small wilderness regions. The atlas uses these same silhouettes.
import { W, H, cam, ctx } from './canvas.js';
import { SOUTHLANDS, world, OVERWORLD_WIDTH as width } from '../core/constants.js';
import { hash2 } from '../core/math.js';
import { SEA_REACH, atSea, peaks, coastline, districts, districtAt } from '../world/relief.js';
import { state, player } from '../core/state.js';
import { frontSettings } from '../ui/frontierPanel.js';
import { glow } from './landscape.js';
import { depthSource } from './depth.js';
import { drawIsleLand } from './homelands.js';
const visible = (x, y, r) => x + r > cam.x && x - r < cam.x + W && y + r > cam.y && y - r < cam.y + H;
const poly = (g, c, pts) => {
  g.fillStyle = c;
  g.beginPath();
  for (const p of pts) g.lineTo(...p);
  g.closePath();
  g.fill();
};
function crag(g, x, y, r, v, map) {
  g.save();
  g.translate(x, y);
  const bias = Math.sin(x * 0.133 + y * 0.511);
  g.scale(r * (bias < -0.45 ? -1 : 1) * (0.97 + 0.12 * bias), r * (1 + 0.35 * bias));
  if (bias > 0.42) {
    for (const sign of [-1, 1]) {
      const X = sign * 0.57,
        tip = -1.6 + sign * bias * 0.58;
      poly(g, '#252839', [
        [X - 0.64, 0.16],
        [X + 0.12, tip],
        [X + 0.68, 0.16],
      ]);
      poly(g, '#737488', [
        [X - 0.63, 0.14],
        [X + 0.12, tip],
        [X - 0.09, -0.2],
      ]);
    }
  }
  // Ashfall Vale's peaks smoulder: a glowing ember crown instead of snow. No snow anywhere in the Southern Reaches.
  const ashen = y > SOUTHLANDS && x > 5000 && x < 12000,
    snowy = y < SOUTHLANDS && ((x > 17300 && x < 22650) || y < 2850 || v > 0.68);
  const apex = (v - 0.5) * 0.53,
    top = -1.26 - v * 0.31;
  g.fillStyle = '#08111e66';
  g.beginPath();
  g.ellipse(0.28, 0.14, 1.22, 0.88, 0.28, 0, 6.283);
  g.fill();
  poly(g, '#252839', [
    [-1.19, 0.33],
    [-0.74, -0.76],
    [apex, top - 0.04],
    [0.61, -0.98],
    [1.21, 0.46],
    [0.37, 0.99],
    [-0.48, 0.9],
  ]);
  poly(g, '#45495a', [
    [-1.09, 0.34],
    [-0.72, -0.72],
    [apex, top],
    [0.58, -0.93],
    [1.15, 0.45],
    [0.47, 0.74],
    [0.35, 0.91],
    [-0.44, 0.81],
  ]);
  poly(g, '#707375', [
    [apex, top],
    [-0.05, -0.25],
    [-0.42, 0.24],
    [-0.48, 0.73],
    [-1.07, 0.35],
    [-0.68, -0.7],
  ]);
  poly(g, '#a9987b', [
    [apex, top],
    [-0.29, -0.49],
    [-0.61, -0.24],
    [-0.76, 0.33],
    [-1.05, 0.33],
    [-0.66, -0.68],
  ]);
  poly(g, '#313442', [
    [apex, top],
    [0.42, -0.47],
    [0.7, -0.19],
    [1.16, 0.43],
    [0.63, 0.18],
    [0.39, 0.8],
    [0.19, 0.42],
  ]);
  if (!map) {
    for (let j = 0; j < 12; j++) {
      const k = hash2(x, j),
        l = hash2(y, j);
      const u = (k - 0.5) * 1.55,
        w = 0.71 - l * 0.69 - Math.abs(u) * 0.18;
      poly(g, u < 0 ? '#574e49' : '#2a2d39', [
        [u - 0.08, w],
        [u - 0.03, w - 0.29],
        [u + 0.02, w - 0.67],
        [u + 0.13, w - 0.13],
        [u + 0.06, w + 0.06],
      ]);
      poly(g, u < 0 ? '#b3a790' : '#666777', [
        [u - 0.1, w],
        [u - 0.03, w - 0.32],
        [u + 0.02, w - 0.67],
        [u, w - 0.22],
      ]);
    }
  }
  if (snowy)
    poly(g, '#c1d6e0', [
      [apex, top],
      [-0.66, -0.7],
      [-0.45, -0.79],
      [-0.38, -0.52],
      [-0.13, -0.78],
      [0.03, -0.53],
      [0.19, -0.83],
      [0.53, -0.7],
      [0.6, -0.89],
    ]);
  if (ashen)
    poly(g, '#5a2a20', [
      [apex, top],
      [-0.66, -0.7],
      [-0.45, -0.79],
      [-0.13, -0.78],
      [0.19, -0.83],
      [0.6, -0.89],
    ]);
  poly(g, snowy ? '#fffbeb' : ashen ? '#ff7a36' : '#cab695', [
    [apex, top],
    [-0.64, -0.71],
    [-0.41, -0.94],
    [-0.36, -0.73],
    [-0.14, -1.01],
    [0.04, -0.87],
  ]);
  g.restore();
}
function shore(g, map) {
  const t = state.time,
    R = SEA_REACH + 40;
  for (let j = 0; j < 4; j++) {
    if (!map && [cam.y > R, cam.y + H < world.h - R, cam.x > R, cam.x + W < width - R][j]) continue;
    const all = coastline[j];
    if (!all?.length) continue;
    const a = map ? 0 : Math.max(0, Math.floor((j < 2 ? cam.x : cam.y) / 55) - 5),
      pts = map ? all : all.slice(a, a + Math.ceil((j < 2 ? W : H) / 55) + 13);
    if (!pts.length) continue;
    const outside = (q) => (j < 2 ? [q[0], j === 0 ? -75 : world.h + 75] : [j === 2 ? -75 : width + 75, q[1]]);
    const base = [outside(pts[0]), ...pts, outside(pts[pts.length - 1])];
    g.save();
    g.lineJoin = 'round';
    g.lineCap = 'round';
    poly(g, '#112f43', base);
    for (const [line, c] of map
      ? [
          [158, '#1a1d2a'],
          [112, '#bfa879'],
          [75, '#448197'],
        ]
      : [
          [162, '#1b273955'],
          [126, '#866e50'],
          [98, '#c4a164'],
          [63, '#e5c78a'],
          [39, '#5eb3b1'],
        ]) {
      g.strokeStyle = c;
      g.lineWidth = line;
      g.stroke();
    }
    if (!map) {
      g.clip();
      for (const [w, c] of [
        [380, '#1c4b61'],
        [242, '#1a687c'],
        [136, '#258293'],
        [62, '#5eb3b1'],
      ]) {
        g.strokeStyle = c;
        g.lineWidth = w;
        g.stroke();
      }
      for (let i = 0; i < pts.length; i++) {
        const [x, y] = pts[i];
        g.strokeStyle = '#f8ffe2aa';
        g.lineWidth = 2.5;
        for (let k = 0; k < 5; k++) {
          const n = (a + i) * 5 + k,
            f = hash2(n, j),
            s = (f + t * 0.13) % 1,
            r = 200 * (1 - s) + 12,
            u = x + (j === 2 ? -r : j === 3 ? r : k * 10),
            v = y + (j === 0 ? -r : j === 1 ? r : k * 10);
          g.globalAlpha = 0.9 * Math.sin(s * 3.14);
          g.beginPath();
          g.moveTo(u, v);
          g.quadraticCurveTo(u + 12, v - 4, u + 29, v + 1);
          g.stroke();
        }
      }
      g.globalAlpha = 0.77;
      g.beginPath();
      for (const [x, y] of pts) g.lineTo(x + 6 * Math.cos(y * 0.03 + t * 2), y + 8 * Math.sin(x * 0.03 + t * 1.6));
      g.strokeStyle = '#ddfff2';
      g.lineWidth = 6;
      g.stroke();
    }
    g.restore();
  }
}
function district(g, o, map) {
  if (o.id === 'ember' && !map) return; // the starting area has its own looks (render/emberwatch.js)
  if (o.home) return; // the homelands' camps look like the regions around them (the Southern Reaches)
  if (!map && !visible(o.x, o.y, o.rx * 1.3)) return;
  g.save();
  g.translate(o.x, o.y);
  g.scale(1, o.ry / o.rx);
  const color = o.id === 'reach' ? '#654692' : o.id === 'fen' ? '#bf6b24' : o.id === 'ember' ? '#d9a04a' : '#409999',
    grad = g.createRadialGradient(0, 0, 10, 0, 0, o.rx * 1.14);
  grad.addColorStop(0, color + (map ? 'c4' : '62'));
  grad.addColorStop(1, color + '00');
  g.fillStyle = grad;
  g.fillRect(-o.rx * 1.2, -o.rx * 1.2, o.rx * 2.4, o.rx * 2.4);
  g.restore();
  if (map) return;
  for (let j = 0; j < 460; j++) {
    const x = o.x + (hash2(j, 9) - 0.5) * 2 * o.rx,
      y = o.y + (hash2(4, j) - 0.5) * 2 * o.ry;
    if (!visible(x, y, 22) || districtAt(x, y)?.id !== o.id) continue;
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
export function reliefAtlas(g, land) {
  for (const o of districts) district(g, o, true);
  for (const { x, y, r, seed } of peaks) crag(g, x, y, r * 1.37, seed, true);
  // Close the coastline once so that the four shore strips never cross on the chart.
  const [top, bottom, left, right] = coastline;
  if (!top) return;
  const pts = [...top, ...right, ...bottom.slice().reverse(), ...left.slice().reverse()].filter(([x, y]) => !atSea(x, y, -0.01));
  g.save();
  g.beginPath();
  for (const [x, y] of pts) g.lineTo(x, y);
  g.closePath();
  g.rect(-230, -230, width + 460, world.h + 460);
  g.fillStyle = '#133547';
  g.fill('evenodd');
  for (const [c, w] of [
    ['#071b27', 144],
    ['#caaa76', 91],
    ['#d9d3a2', 44],
  ]) {
    g.strokeStyle = c;
    g.lineWidth = w;
    g.stroke();
  }
  g.clip('evenodd');
  for (const [c, w] of [
    ['#1c4e60', 700],
    ['#286678', 400],
    ['#3c8190', 196],
    ['#8ebdba', 64],
  ]) {
    g.strokeStyle = c;
    g.lineWidth = w;
    g.stroke();
  }
  for (let k = 0; k < 1100; k++) {
    const x = hash2(k, 83) * width,
      y = hash2(k, 71) * world.h;
    g.strokeStyle = '#abbca572';
    g.lineWidth = 16;
    g.beginPath();
    g.moveTo(x, y);
    g.quadraticCurveTo(x + 55, y + 37, x + 114, y);
    g.quadraticCurveTo(x + 150, y + 38, x + 209, y);
    g.stroke();
  }
  g.restore();
  drawIsleLand(g, land);
}
const drawPeak = (p) => crag(ctx, p.x, p.y, p.r * 1.1, p.seed, false);
// Runs once at startup, called by main.js: mountains are drawn in the depth-sorted pass (render/depth.js), by their foot.
// Nothing stands inside one (world/passes.js), so whatever is drawn after a mountain really stands in front of it.
export function setupWilds() {
  depthSource((add) => {
    for (const p of peaks) if (visible(p.x, p.y, p.r * 2)) add(p.y, drawPeak, p);
  });
}
export function drawRelief() {
  for (const o of districts) district(ctx, o, false);
  shore(ctx, false);
  drawIsleLand(ctx);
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
      if (visible(x, y, 260)) fn(x, y, a, seed, p);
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
