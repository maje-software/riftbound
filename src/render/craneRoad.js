// Following a feather trail to the two post birds. Paths follow local ground and flight stays on the world clock.
import { state } from '../core/state.js';
import { progress } from '../core/record.js';
import {
  ashPost,
  chimes,
  cranePost as post,
  paperCrane,
  paths,
  postClock,
  roost,
  shears,
  snare,
  snowPost,
} from '../world/cranePost.js';
import { terrainZ } from '../world/elevation.js';
import { ctx as g, inView } from './canvas.js';
import { light } from './gradients.js';
import { line, oval } from './masonry.js';
import { herald } from './heraldry.js';
import { drawPostCrane } from './postCrane.js';
import { blades, catchWire, chime, folded, mailbox, nesting } from './postFixtures.js';

const { sin, cos, PI } = Math;
const ink = '#271e3a';
function pin(p, paint, arg, r = 120) {
  if (!inView(p.x, p.y, r, r + 380)) return;
  const y = p.y - terrainZ(p.x, p.y);
  if (!inView(p.x, y, r)) return;
  g.save();
  g.lineJoin = g.lineCap = 'round';
  g.translate(p.x, y);
  paint(arg);
  g.restore();
}
function feather(snow, glow) {
  if (glow > 0.05) light(g, 3, 0, 18, snow ? '#39edff93' : '#ffba7170', glow);
  herald(g, 'M-9 1Q-3 -6 12 -3L15 -2L9 2L6 1L7 3Q-4 6 -9 1Z', snow ? '#3c6aba' : '#fca942', ink, 1.3);
  line(g, snow ? '#c4fbff' : '#fff8c4', 1.7, -13, 3, 0, 0, 10, -2);
}
function trail(a, b, snow, wire = false) {
  const dx = b.x - a.x,
    dy = b.y - a.y;
  const d = Math.hypot(dx, dy);
  const n = Math.ceil(d / (wire ? 32 : 38));
  for (let i = 1; i < n; i++) {
    const u = i / n;
    const drift = sin(u * PI) * sin(1.6 * i) * 12;
    const x = a.x + u * dx - (dy / d) * drift,
      y = a.y + u * dy + (dx / d) * drift;
    if (!inView(x, y, 25, 385)) continue;
    const foot = y - terrainZ(x, y);
    if (!inView(x, foot, 25)) continue;
    g.save();
    g.translate(x, foot);
    g.rotate(Math.atan2(dy, dx) + 0.35 * sin(i * 5.4));
    g.lineCap = 'round';
    if (wire) {
      line(g, ink, 3, -10, 0, -4, -4, 1, 4, 11, -1);
      line(g, '#ffd8ab', 1.4, -10, 0, -4, -4, 1, 4, 11, -1);
    } else feather(snow, Math.max(0, cos(i * 0.83 - state.time * 3)) ** 4);
    g.restore();
  }
}
export function drawPostTrail() {
  for (let i = 0; i < 2; i++) {
    const [a, b, c] = paths[i];
    if (!inView(a.x, a.y, 700, 1020) || (i ? post.snow === 3 : post.ash)) continue;
    trail(a, b, !!i);
    trail(b, c, !!i);
    if (!i && !post.cut && !post.left) trail(b, shears, false, true);
  }
}
function bird({ snow, flying, flip, lift = 0, small = false }) {
  const t = state.time + (snow ? 3 : 0);
  if (flying) {
    oval(g, 0, 0, 21, 6, '#180d2342');
    g.translate(0, -lift);
  }
  drawPostCrane(g, t, { snow, flip, flying, small, bend: Math.max(0, sin(t * 1.94)) ** 8 });
}
// The first departure starts at the broken wire. The winter bird descends to
// the chick, then follows the road. Later the pair carries mail in both directions.
function rounds(snow) {
  const start = snow ? roost : snare,
    end = snow ? snowPost : ashPost;
  const clock = postClock(snow, state.time);
  if (snow && clock < 16) {
    const u = (16 - clock) / 2.2;
    pin({ x: start.x + 62 + u * 310, y: start.y - u * 145 }, bird, { snow, flip: true, flying: true, lift: 214 * u }, 360);
    return;
  }
  const lap = clock % 19;
  const home = lap > 10.5;
  const travel = home ? (lap - 10.5) / 3.7 : lap / 3.7;
  const flying = travel < 1;
  const u = Math.min(travel, 1);
  const v = u * u * (3 - 2 * u),
    along = home ? 1 - v : v;
  const lift = (114 + 23 * sin(PI * u)) * sin(PI * u);
  const x = start.x + (snow ? 62 : 0),
    y = start.y;
  const drift = (home ? 1 : -1) * 96 * sin(PI * v);
  const pos = { x: x + (end.x - 59 - x) * along + drift, y: y + (end.y + 8 - y) * along };
  const flip = flying ? (home ? u > 0.74 : u < 0.74) : home;
  pin(pos, bird, { snow, flip, flying, lift }, flying ? 262 : 100);
}
function letter() {
  pin(paperCrane, folded);
  if (progress().claimed.includes('post-fold')) return;
  const t = state.time;
  // A silent guide glides in over the road, leading eyes to the wax seal.
  const u = (t % 10) / 10;
  const x = paperCrane.x + 232 * (1 - u),
    y = paperCrane.y + 26 + 95 * (1 - u);
  if (!inView(x, y, 85, 485)) return;
  const foot = y - terrainZ(x, y);
  g.save();
  g.translate(x, foot - 42 - 70 * (1 - u) + 6 * sin(u * 4 * PI));
  g.globalAlpha *= Math.min(1, u * 7, (1 - u) * 7);
  g.scale(0.71, 0.71);
  drawPostCrane(g, t, { snow: true, flip: true, flying: true });
  g.restore();
}
export function drawPostActors() {
  if (inView(ashPost.x, ashPost.y, 790, 1100)) {
    pin(ashPost, mailbox, false);
    pin(snare, catchWire);
    if (post.ash) rounds(false);
    else if (!post.cut && !post.left) pin(shears, blades);
  }
  if (inView(snowPost.x, snowPost.y, 820, 1070)) {
    pin(snowPost, mailbox, true);
    for (let i = 0; i < chimes.length; i++) pin(chimes[i], chime, i, 154);
    pin(roost, nesting, undefined, 145);
    if (post.snow === 3) rounds(true);
  }
  if (post.cargo === 'home' && inView(paperCrane.x, paperCrane.y, 380, 610)) letter();
}
