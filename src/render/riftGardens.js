// Walkable remnants of the upper world. Each shelf has the same centre line and radius on the chart and in combat.
import { terrainHash } from '../core/math.js';
import { terrainZ } from '../world/elevation.js';
import { light } from './gradients.js';
import { gem, plane, spot, stroke, pebble } from './travertine.js';

const ink = '#151127';
const herbs = {
  forest: ['#306255', '#62915d', '#b6d676', '#4bfede', '#267f73'],
  cinder: ['#763941', '#ae5544', '#ffbd62', '#ff9054', '#cd4442'],
  glass: ['#7b5360', '#b28363', '#ffde86', '#84f1ff', '#b05f80'],
};
const projected = ([x, y]) => [x, y - terrainZ(x, y)];
// Subdivide before projection. Tilting a whole shelf by the height at its centre
// would lift the ends off the bank on steep ground.
function sample(q, project) {
  const points = [];
  for (let i = 1; i < q.line.length; i++) {
    const [a, b] = q.line[i - 1],
      [x, y] = q.line[i];
    const n = Math.ceil(Math.hypot(x - a, y - b) / 22);
    for (let j = 0; j < n; j++) points.push(project([a + ((x - a) * j) / n, b + ((y - b) * j) / n]));
  }
  points.push(project(q.line.at(-1)));
  const path = new Path2D();
  for (const [x, y] of points) path.lineTo(x, y);
  return { ...q, path, points };
}
function pathLayer(g, paths, dy, inset, color) {
  g.save();
  g.translate(0, dy);
  g.strokeStyle = color;
  g.lineCap = g.lineJoin = 'round';
  for (const { r, path } of paths) {
    g.lineWidth = (r - inset) * 2;
    g.stroke(path);
  }
  g.restore();
}
export function chartShelves(g, c) {
  if (!c.shelves) return;
  const paths = c.shelves.map((q) => sample(q, (p) => p));
  pathLayer(g, paths, 0, -6, ink);
  pathLayer(g, paths, 0, 0, herbs[c.zone][2]);
}
function spray(g, x, y, k, colors, n) {
  const [, turf, rim, glow] = colors;
  spot(g, x, y, 12, 4, '#10082265');
  for (let i = -2; i <= 2; i++) {
    const h = 4 + n(k, i) * 9;
    plane(g, i % 2 ? turf : rim, x + i * 6 - 2, y, x + i * 8, y - h, x + i * 3 + 2, y + 1);
    if ((k + i) % 3 === 0) {
      stroke(g, 1, rim, x + i * 3, y, x + i * 4, y - h - 3);
      spot(g, x + i * 4, y - h - 3, 2, 2, glow);
    }
  }
}
function sentinel(g, x, y, colors, n) {
  const [, , edge, glow, deep] = colors;
  spot(g, x, y, 46, 12, '#1b152a73');
  for (const i of [-1, 1, 0]) {
    const h = i ? 31 + n(i, 45) * 14 : 76;
    const a = x + i * 22;
    plane(g, ink, a - 12, y, a - 16, y - h * 0.82, a + i * 10, y - h - 10, a + 12, y - h * 0.8, a + 11, y + 2);
    plane(g, deep, a - 10, y - 3, a - 13, y - h * 0.82, a + i * 10, y - h - 6, a + 9, y - h * 0.8, a + 8, y - 1);
    plane(g, '#21113088', a + 2, y - 3, a - 2, y - h * 0.72, a + 8, y - h * 0.81, a + 7, y - 4);
    stroke(g, 2, edge, a - 13, y - h * 0.82, a + i * 10, y - h - 6, a + 8, y - h * 0.8);
    if (!i) {
      light(g, a - 2, y - h + 22, 48, glow + '91');
      gem(g, a - 2, y - h + 22, 9, 16, ink);
      gem(g, a - 2, y - h + 22, 6, 12, glow);
      gem(g, a - 2, y - h + 22, 3, 8, '#ffffdd');
    }
  }
  spray(g, x, y, 213, colors, n);
}
export function shelfArt(g, c) {
  if (!c.shelves) return;
  const n = (k, i) => terrainHash(k, i, c.seed);
  const colors = herbs[c.zone];
  const [base, grass, rim, glow, deep] = colors;
  const paths = c.shelves.map((q) => sample(q, projected));
  g.save();
  // Angular masses and roots below the turf. Repaint all caps together to join the forks.
  pathLayer(g, paths, 25, -3, '#120e24');
  pathLayer(g, paths, 18, -1, '#45304a');
  for (const { r, points } of paths) {
    for (const [i, [x, y]] of points.entries()) {
      const v = y + r * 0.72,
        h = (c.maze ? 25 : 74) + n(i, 41) * (c.maze ? 27 : 87);
      const dx = n(i, 21) * 22 - 11;
      plane(g, '#161427', x - 24, v, x + 19, v - 9, x + dx + 11, v + h * 0.57, x + dx - 4, v + h, x - 21, v + h * 0.4);
      plane(g, i % 2 ? '#443551' : '#332841', x - 23, v, x + 10, v + 4, x + dx - 4, v + h - 4, x - 13, v + h * 0.46);
      plane(g, '#a7809b4d', x - 21, v, x + 9, v + 6, x - 13, v + h * 0.42);
      if (!c.maze && i % 2) {
        for (let s = 0; s < 2; s++) {
          const a = x + s * 8;
          stroke(g, 2, deep, a, v, a + 6, v + 29, a + dx, v + h * 0.71);
          gem(g, a + dx, v + h * 0.71, 2, 6, glow);
        }
      }
    }
  }
  pathLayer(g, paths, 0, -3, ink);
  pathLayer(g, paths, 0, 0, grass);
  pathLayer(g, paths, 2, 2, base);
  pathLayer(g, paths, 1, 7, grass + 'a1');
  pathLayer(g, paths, 0, 13, base + '57');
  for (const [j, { points, r }] of paths.entries()) {
    for (const [i, [x, y]] of points.entries()) {
      const k = i + j * 109;
      for (let s = 0; s < 10; s++) {
        const dx = n(k, s) * 36 - 18,
          dy = (n(k, s + 44) - 0.5) * r * 1.56;
        spot(g, x + dx, y + dy, 2 + n(k, s + 33) * 6, 2 + n(s, k) * 2, s % 3 ? '#16162a26' : '#f7ea9833');
      }
      // Let the ground break up at the edge of the trail, keeping its centre legible.
      const [ax, ay] = points[Math.max(i - 1, 0)],
        [bx, by] = points[Math.min(i + 1, points.length - 1)];
      const angle = Math.atan2(by - ay, bx - ax);
      const u = Math.cos(angle),
        v = Math.sin(angle);
      for (const side of [-1, 1]) {
        const z = k + side * 37;
        const dx = x + v * r * side,
          dy = y - u * r * side;
        const tip = 4 + n(z, 94) * 10;
        const mx = dx + v * tip * side,
          my = dy - u * tip * side;
        g.save();
        g.translate(dx, dy);
        g.rotate(angle + (side === 1 ? 0 : Math.PI));
        if (n(z, 77) > 0.14) {
          plane(g, ink, -15, 2, -2, -tip - 2, 13, 1, 4, 9);
          plane(g, n(z, 68) < 0.47 ? grass : base, -14, 4, -2, -tip, 12, 3, 3, 12);
          stroke(g, 2, rim, -13, 2, -2, -tip, 10, 1);
        }
        g.restore();
        if (n(z, 51) < 0.17) pebble(g, mx - v * side * 9, my + u * side * 9, 4 + n(i, k) * 5, k);
        if (n(z, 27) > 0.54) spray(g, dx - v * side * 5, dy + u * side * 5, z, colors, n);
        if (side > 0 && n(z, 52) > 0.84) spot(g, x, y, 4, 2, '#dcc59666');
      }
    }
    if (!c.maze || j % 2) {
      const [x, y] = points.at(-1);
      sentinel(g, x, y + 4, colors, n);
    }
  }
  g.restore();
}
