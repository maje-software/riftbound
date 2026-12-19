// Skybreak from above. Draw the actual surface footprints, not the displaced cliff tops seen in the field.
import { causeway, shore, surfaces, walls, isTrial } from '../world/elevation.js';
import { clamp, hash2 } from '../core/math.js';

const mid = causeway.y + causeway.h / 2;
export const westLanding = { x: causeway.x + causeway.w - 90, y: mid };
// An atlas trail only. Adding this to the global roads would re-roll trees, chests and coast protection.
const path = [
  [27250, 21900],
  [27350, 22275], // Pass between the lodges, south of Foxholt's campfire.
  [27650, 22275],
  [28700, 22000],
  [29400, 21100],
  [29600, 19900],
  [30300, 18950],
  [31400, 18750],
  [32400, 19200],
  [causeway.x, mid],
].map(([x, y]) => ({ x, y }));

export function foxholtTrail(g) {
  g.save();
  g.beginPath();
  for (const p of path) g.lineTo(p.x, p.y);
  stroke(g, '#433426ba', 84);
  g.setLineDash([72, 66]);
  stroke(g, '#ffdf8f', 49);
  g.restore();
}

// Join the Southern Road on the mainland. Keep the pin line on the Claw's hook all the way from Foxholt.
let approach;
export function landingTrail(from, to, roads) {
  if (to.x !== westLanding.x || to.y !== westLanding.y || isTrial(from.x, from.y)) return [];
  if (!approach) {
    const road = roads.find(({ points }) => {
      const end = points.at(-1);
      return Math.hypot(end.x - path[0].x, end.y - path[0].y) < 40;
    });
    // Every tenth sample is roughly 300 world units. Never modify the road shared by world generation.
    approach = (road?.points.filter((_, i) => i % 10 === 0) || []).concat(path);
  }
  let best = Infinity,
    start = 0;
  for (let i = 1; i < approach.length; i++) {
    const a = approach[i - 1],
      b = approach[i],
      dx = b.x - a.x,
      dy = b.y - a.y;
    const t = clamp(((from.x - a.x) * dx + (from.y - a.y) * dy) / (dx * dx + dy * dy || 1), 0, 1);
    const d = Math.hypot(from.x - a.x - t * dx, from.y - a.y - t * dy);
    // A player on the coast north of the Claw still needs to go around the sea.
    if (d >= best || (i >= approach.length - path.length && d > 1150)) continue;
    best = d;
    start = d < 150 || t > 0.5 ? i : i - 1;
  }
  return approach.slice(start);
}
function stroke(g, color, width) {
  g.strokeStyle = color;
  g.lineWidth = width;
  g.stroke();
}
function fill(g, color) {
  g.fillStyle = color;
  g.fill();
}
function line(g, color, width, ...points) {
  g.beginPath();
  for (const p of points) g.lineTo(...p);
  stroke(g, color, width);
}
function box(g, color, x, y, w, h) {
  g.fillStyle = color;
  g.fillRect(x, y, w, h);
}
function block(g, o) {
  const { x, y, w, h, kind } = o;
  g.beginPath();
  g.rect(x, y, w, h);
  stroke(g, '#392542', 31);
  if (kind === 'bridge' || o === causeway) {
    fill(g, '#b4774e');
    box(g, '#f3cc81', x, y + 18, w, h - 36);
    for (let i = x + 31; i < x + w; i += 64) box(g, '#a66f4c', i, y + 18, 11, h - 36);
    for (const u of [x, x + w])
      for (const v of [y, y + h]) {
        box(g, '#482b3b', u - 24, v - 24, 48, 48);
        box(g, '#f8d787', u - 14, v - 14, 28, 28);
      }
  } else if (kind === 'plateau') {
    fill(g, '#783f43');
    box(g, '#bf6d42', x + 10, y + 10, w - 20, h - 50);
    box(g, '#e6af5d', x + 24, y + 24, w - 48, h - 78);
    for (let i = x + 40; i < x + w; i += 65) line(g, '#a65a47', 20, [i, y + h - 28], [i - 9, y + h - 4]);
  } else if (kind === 'scree') {
    fill(g, '#aa4143');
    for (const d of [-1, 1]) line(g, '#fff1bd', 18, [x + w / 2 - d * 41, y + 31], [x + w / 2 + d * 41, y + h - 31]);
  } else if (kind === 'stairs') {
    fill(g, '#735447');
    const step = h / o.steps;
    for (let i = 0; i < o.steps; i++) box(g, '#ffe3b2', x + 5, y + i * step, w - 10, step * 0.63);
  } else {
    const north = o.axis === 'N',
      east = o.axis === 'E';
    const grade = north ? g.createLinearGradient(x, y + h, x, y) : g.createLinearGradient(x, y, x + w, y);
    grade.addColorStop(0, north ? '#5b9f70' : east ? '#9d8361' : '#e9ac69');
    grade.addColorStop(1, north ? '#c5c76e' : east ? '#edc679' : '#b35935');
    fill(g, grade);
    const n = north ? 6 : 3;
    for (let i = 1; i <= n; i++) {
      g.save();
      g.translate(x + w * (north ? 0.5 : i / (n + 1)), y + h * (north ? i / (n + 1) : 0.5));
      if (!north) g.rotate(east ? Math.PI / 2 : -Math.PI / 2);
      const r = north ? 104 : 55;
      line(g, north ? '#537450' : '#86553c', 16, [-r, 18], [0, -15], [r, 18]);
      line(g, '#fff1bf', 10, [-r, 7], [0, -26], [r, 7]);
      g.restore();
    }
  }
}
function paint(g) {
  g.lineJoin = g.lineCap = 'round';
  g.beginPath();
  for (const p of shore) g.lineTo(...p);
  g.closePath();
  stroke(g, '#205a70', 362);
  stroke(g, '#2d8892', 221);
  stroke(g, '#7ac6ba', 120);
  stroke(g, '#f1d396', 64);
  const pigment = g.createLinearGradient(34200, 19000, 35700, 21500);
  pigment.addColorStop(0, '#447665');
  pigment.addColorStop(0.5, '#91ae6d');
  pigment.addColorStop(1, '#6e9663');
  fill(g, pigment);
  g.save();
  g.clip();
  for (let i = 0; i < 86; i++) {
    const x = 33800 + hash2(i, 1) * 2900,
      y = 18700 + hash2(i, 3) * 3300;
    g.beginPath();
    g.ellipse(x, y, 54 + hash2(i, 24) * 118, 18 + hash2(i, 8) * 46, -0.29, 0, Math.PI * 2);
    fill(g, i % 3 ? '#28544935' : '#f4df7f45');
  }
  const crossing = surfaces.find((o) => o.kind === 'bridge');
  const roadX = crossing.x + crossing.w / 2;
  line(g, '#417957', 87, [roadX, 19050], [roadX, 20750]);
  line(g, '#7fe4c2', 48, [roadX, 19050], [roadX, 20750]);
  g.setLineDash([48, 39]);
  line(g, '#154e51', 17, [roadX, 19050], [roadX, 20750]);
  g.setLineDash([]);
  g.restore();
  block(g, causeway);
  for (const o of surfaces) if (o.kind === 'plateau') block(g, o);
  for (const o of surfaces) if (o.kind !== 'plateau' && o.kind !== 'bridge') block(g, o);
  for (const { x, y, w, h } of walls) {
    box(g, '#4b3140', x - 7, y - 7, w + 14, h + 14);
    box(g, '#e8d3a5', x, y, w, h);
  }
  block(g, crossing);
}

// Keep the close inset sharp at atlas zoom. Only build it once, when the island comes into view.
let inset;
export function skybreakChart(g, X, Y, k, width, height) {
  const x = X(32700),
    y = Y(18400);
  if (x > width || y > height || x + 4100 * k < 0 || y + 3800 * k < 0) return;
  if (!inset) {
    inset = document.createElement('canvas');
    inset.width = 1640;
    inset.height = 1520;
    const ink = inset.getContext('2d');
    ink.scale(0.4, 0.4);
    ink.translate(-32700, -18400);
    paint(ink);
  }
  g.drawImage(inset, x, y, 4100 * k, 3800 * k);
}
