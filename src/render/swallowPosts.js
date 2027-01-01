// Brass swallows mark the public road to Hearthmere. Pennants and lanterns follow the campaign clock.
import { state, player } from '../core/state.js';
import { hearthHighway } from '../world/hearthRoad.js';
import { collides } from '../world/collision.js';
import { terrainZ } from '../world/elevation.js';
import { sunlight } from '../world/day.js';
import { ctx as g, inView } from './canvas.js';
import { light } from './gradients.js';
import { addLamp } from './sunlight.js';
import { gem, plane, spot, stroke } from './travertine.js';

let sites;
function shoulders() {
  const { points, fork, crossing, farBank } = hearthHighway();
  const posts = [];
  function mark(index, side, arch = false) {
    const p = points[index];
    posts.push({ x: p.x + side * p.dy * 74, y: p.y - side * p.dx * 74, side, arch });
  }
  // Keep sight lines through the inn junction, leave the bridge itself entirely clear.
  mark(fork - 37, 1);
  mark(fork - 19, -1);
  mark(fork + 6, -1, true);
  for (let i = fork + 24; i < crossing - 12; i += 18) mark(i, posts.length % 2 ? 1 : -1);
  for (const side of [-1, 1]) mark(crossing - 2, side, true);
  mark(farBank + 6, -1);
  return posts;
}
const ink = '#241c29',
  gold = '#d99846',
  pale = '#fff1a1';
function pennant(t) {
  // The hoist stays under the wing. The two tails move out of phase in the wind.
  const a = Math.sin(t) * 2,
    b = 4 + Math.sin(t - 0.9) * 4,
    c = 7 + Math.sin(t - 1.6) * 5;
  plane(g, ink, 6, -54, 24, -54, 24 + a, -40, 24 + b, -26, 23 + c, -8, 15 + c, -17, 9 + b, -10, 6 + b, -29, 6 + a, -40);
  plane(g, '#145061', 8, -53, 22, -53, 22 + a, -40, 22 + b, -26, 21 + c, -13, 15 + c, -20, 10 + b, -15, 8 + b, -29, 8 + a, -40);
  plane(g, '#208789', 9, -53, 17, -53, 17 + a, -40, 14 + b, -26, 10 + b, -15, 8 + b, -29, 8 + a, -40);
  stroke(g, 1.4, '#f5ca6e', 10, -51, 10 + a, -40, 10 + b, -29, 12 + b, -20);
  gem(g, 16 + a, -39, 4, 7, pale);
  gem(g, 16 + a, -39, 2, 4, '#368081');
}
function swallow() {
  for (const side of [-1, 1]) {
    g.save();
    g.scale(side, 1);
    plane(g, ink, -2, -65, 8, -74, 27, -81, 24, -70, 17, -66, 22, -66, 16, -59, 5, -57, -2, -54);
    plane(g, gold, 0, -63, 10, -73, 24, -78, 22, -71, 9, -64, 18, -64, 14, -61, 0, -57);
    plane(g, pale, 4, -66, 10, -73, 24, -78, 20, -74);
    stroke(g, 1, '#8a4a2e', 6, -65, 18, -72);
    g.restore();
  }
  gem(g, 0, -64, 9, 15, ink);
  gem(g, 0, -64, 7, 12, gold);
  gem(g, 0, -64, 5, 9, '#255665');
  gem(g, 0, -64, 3.5, 6, '#91ffeb');
  gem(g, -1, -67, 1.4, 2.7, '#fffde0');
}
function paint(p) {
  const t = state.time * 3.1 + p.x,
    night = 1 - sunlight();
  g.translate(p.x, p.y);
  g.scale(p.side, 1);
  if (Math.abs(player.x - p.x) < 38 && player.y < p.y && player.y > p.y - 112) g.globalAlpha *= 0.4;
  spot(g, 4, 1, 22, 6, '#170f2068');
  plane(g, ink, -13, -9, -7, -14, 7, -14, 14, -5, 12, 1, -6, 3, -14, 0);
  plane(g, '#796157', -11, -8, -5, -12, 6, -12, 11, -5, 5, -2, -11, -1);
  plane(g, '#ceb082', -11, -8, -5, -12, 6, -12, 1, -7);
  stroke(g, 11, ink, 0, -7, 0, -62);
  stroke(g, 7, '#684238', 0, -8, 0, -62);
  stroke(g, 2, '#ab6c45', -2, -10, -2, -58);
  for (const y of [-13, -47, -54]) {
    stroke(g, 5, ink, -6, y, 6, y);
    stroke(g, 2, gold, -5, y - 1, 5, y - 1);
  }
  stroke(g, 6, ink, -20, -55, 27, -55);
  stroke(g, 2, gold, -18, -56, 26, -56);
  pennant(t);
  if (p.arch) {
    const sway = Math.sin(t * 0.6) * 1.6;
    stroke(g, 2, ink, -16, -54, -16 + sway, -44);
    gem(g, -16 + sway, -36, 10, 15, ink);
    gem(g, -16 + sway, -36, 7, 12, gold);
    gem(g, -16 + sway, -36, 5, 9, '#ffe397');
    gem(g, -16 + sway, -37, 2.8, 6, '#ffffdf');
    if (night > 0.08) light(g, -16 + sway, -36, 40, '#ffc15192', night);
  }
  swallow();
  if (night > 0.08) light(g, 0, -64, 33, '#70fdf5a0', night);
}
export function swallowPosts(enqueue) {
  sites ??= shoulders();
  for (const p of sites) {
    if (!inView(p.x, p.y, 270)) continue;
    const z = terrainZ(p.x, p.y);
    if (!inView(p.x, p.y - z, 118) || collides(p.x, p.y, 18)) continue;
    if (p.arch && sunlight() < 0.9) addLamp(p.x, p.y - z);
    enqueue(p.y - z, paint, p, z);
  }
}
