// Animated surf, scree, gulls, and two small wilderness regions. The atlas uses these same silhouettes.
import { W, H, cam, ctx } from './canvas.js';
import { world, OVERWORLD_WIDTH as width } from '../core/constants.js';
import { hash2 } from '../core/math.js';
import { atSea, peaks, coastline, districts, districtAt } from '../world/relief.js';
import { state, player } from '../core/state.js';
import { frontSettings } from '../ui/frontierPanel.js';
import { glow } from './landscape.js';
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
  g.scale(r, r);
  const snowy = (x > 17300 && x < 22650) || y < 2850 || v > 0.68;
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
  poly(g, snowy ? '#fffbeb' : '#cab695', [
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
  const t = state.time;
  for (let j = 0; j < 4; j++) {
    if (!map && [cam.y > 3240, cam.y + H < world.h - 3240, cam.x > 3240, cam.x + W < width - 3240][j]) continue;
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
  if (!map && !visible(o.x, o.y, o.rx * 1.3)) return;
  g.save();
  g.translate(o.x, o.y);
  g.scale(1, o.ry / o.rx);
  const color = o.id === 'fen' ? '#bf6b24' : '#409999',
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
    if (!visible(x, y, 22) || !districtAt(x, y)) continue;
    const b = o.id === 'fen';
    for (let k = 0; k < 6; k++) {
      const a = j + k * 2.39,
        dx = Math.cos(a) * k * 2,
        dy = Math.sin(a) * k;
      g.fillStyle = b ? ['#ae5629', '#dc973e', '#ffca59'][k % 3] : ['#bda784', '#dfd9bf', '#fbf7da'][k % 3];
      g.beginPath();
      g.ellipse(x + dx, y + dy, 3.7, 1.6, a, 0, 6.283);
      g.fill();
    }
    if (b && j % 6 === 0)
      glow(x + Math.cos(j + state.time) * 13, y - 25 + 12 * Math.sin(state.time * 1.4 + j), 10, '#ffad32', 0.83);
  }
}
export function reliefAtlas(g) {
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
}
export function drawRelief() {
  for (const o of districts) district(ctx, o, false);
  for (const { x, y, r, seed } of peaks) if (visible(x, y, r * 2)) crag(ctx, x, y, r * 1.1, seed, false);
  shore(ctx, false);
}
export function wildlife() {
  if (!frontSettings.scenery) return;
  const t = state.time,
    bySea = player.x < 2150 || player.y < 2100 || player.x > width - 1900 || player.y > world.h - 2400;
  if (!bySea && Math.sin(t * 0.21) < 0.22) return;
  for (let i = 0; i < 5; i++) {
    const x = cam.x + ((t * 84 + i * 63) % (W + 420)) - 140,
      y = cam.y + H * 0.24 + Math.sin(t * 0.5 + i * 0.56) * 62 + Math.abs(i - 2) * 24;
    const h = 3 + Math.sin(t * 5 + i * 2) * 5;
    ctx.save();
    ctx.translate(x, y);
    ctx.lineWidth = 2.2;
    ctx.shadowColor = '#010b19';
    ctx.shadowOffsetY = 2;
    ctx.strokeStyle = bySea ? '#eee6cc' : '#2a2335';
    ctx.beginPath();
    ctx.moveTo(-12, -h);
    ctx.quadraticCurveTo(-6, -h - 2, 0, 1);
    ctx.quadraticCurveTo(7, -h - 2, 13, -h);
    ctx.stroke();
    ctx.restore();
  }
}
