// A living breadcrumb trail, a travelling firebird, and the lantern challenges drawn from the host's targets.
import { terrainZ } from '../world/elevation.js';
import { collides } from '../world/collision.js';
import { progress } from '../core/record.js';
import { player, state } from '../core/state.js';
import { dawnWard, separation } from '../world/dawnGate.js';
import { campaignHome } from '../world/homelands.js';
import { beatRadius, noteAt, noteRadius } from '../player/firstFlight.js';
import { ctx as g, inView } from './canvas.js';
import { light } from './gradients.js';
import { plane, spot, gem, stroke, chevron } from './travertine.js';

export const trail = { guiding: false, target: null, wake: -Infinity, farewell: -Infinity };
const { PI, sin, cos } = Math,
  tau = PI * 2;
const ink = '#2c1629',
  coral = '#ff7034',
  gold = '#ffbf50',
  sun = '#fff1a8';
const turquoise = '#8affeb';
function circle(x, y, r, color, width = 2, sweep = tau) {
  g.beginPath();
  g.arc(x, y, r, -PI * 0.5, sweep - PI * 0.5);
  g.strokeStyle = color;
  g.lineWidth = width;
  g.stroke();
}

// Limit the search to a few nearby bends. Reuse a route until we walk off it or the objective moves.
const stride = 36;
let route = [],
  last,
  checked = -1;
function plan(to) {
  const open = [{ x: player.x, y: player.y, cost: 0, weight: 0 }],
    seen = new Set();
  let best = open[0],
    d = separation(best, to);
  for (let n = 0; open.length && n < 280; n++) {
    let at = 0;
    for (let i = 1; i < open.length; i++) if (open[i].weight < open[at].weight) at = i;
    const a = open[at];
    open[at] = open[open.length - 1];
    open.pop();
    const r = separation(a, to);
    if (r < d) {
      d = r;
      best = a;
    }
    if (r < 45) break;
    for (let i = 0; i < 8; i++) {
      const dx = Math.round(cos((i * PI) / 4)) * stride,
        dy = Math.round(sin((i * PI) / 4)) * stride;
      const x = a.x + dx,
        y = a.y + dy,
        k = Math.round(x) * 100000 + Math.round(y);
      if (seen.has(k)) continue;
      seen.add(k);
      if (collides(x, y, 20) || collides(x - dx * 0.5, y - dy * 0.5, 16)) continue;
      const cost = a.cost + Math.hypot(dx, dy);
      open.push({ x, y, cost, prev: a, weight: cost + Math.hypot(x - to.x, y - to.y) * 1.32 });
    }
  }
  route = [];
  for (let a = best; a; a = a.prev) route.push({ x: a.x, y: a.y, z: terrainZ(a.x, a.y) });
  route.reverse();
  last = { x: to.x, y: to.y };
}
function lead(to, t) {
  const dist = separation(to, player);
  if (t >= checked || t < checked - 0.5) {
    checked = t + 0.23;
    if (dist > 115 && (!last || separation(last, to) > 75 || !route.length || separation(player, route[0]) > 100)) plan(to);
    while (route.length > 1 && separation(route[0], player) < 55) route.shift();
  }
  if (!last || separation(last, to) > 85 || dist < 100) return to;
  for (let i = 0; i < Math.min(12, route.length); i++) {
    const { x, y, z } = route[i];
    const pulse = (1 + cos(i * 1.1 - t * 5)) * 0.5;
    g.globalAlpha = 0.85 - i * 0.06;
    light(g, x, y - z, 13, gold + '80');
    gem(g, x, y - z, 2.7 + pulse, 4 + pulse * 2, sun);
    if (i === 2 && route[3]) chevron(g, x, y - z, Math.atan2(route[3].y - y, route[3].x - x) - PI / 2, gold);
  }
  g.globalAlpha = 1;
  return route[0] || to;
}
function feather(x, y, scale, t) {
  g.save();
  g.translate(x, y);
  g.scale(scale, scale);
  g.rotate(0.46 + 0.21 * sin(t * 3));
  light(g, 0, 0, 48, '#ffb348a0');
  plane(g, ink, 0, -29, 11, -13, 9, 7, 0, 21, -9, 9, -10, -8);
  plane(g, coral, 0, -27, 9, -13, 9, -4, 3, 2, 9, -1, 8, 7, 0, 19, -1, -1);
  plane(g, sun, 0, -27, -8, -6, -3, 1, -8, -1, -7, 7, 0, 17);
  stroke(g, 2, gold, 0, 28, -1, -3, 0, -21);
  g.restore();
}
function lantern(o, f) {
  const lit = f.feathers > o.index,
    active = f.feathers === o.index,
    col = lit ? turquoise : active ? gold : '#948595';
  const t = state.time + o.index;
  g.save();
  g.translate(o.x, o.y - o.z);
  spot(g, 0, 4, 48, 18, '#230f2866');
  for (let i = 0; i < 3; i++) {
    const k = 39 - 6 * i,
      h = i * 9;
    plane(g, ink, -k, -h - 8, k, -h - 8, k, -h, k - 12, 8 - h, 12 - k, 8 - h, -k, -h);
    plane(g, i % 2 ? '#645164' : '#917366', -k, -8 - h, 0, -16 - h, k, -8 - h, k - 11, 3 - h, 11 - k, 3 - h);
    stroke(g, 2, col, -k, -h - 6, 0, 4 - h, k, -h - 6);
  }
  for (const d of [-1, 1]) {
    g.save();
    g.scale(d, 1);
    plane(g, ink, 0, -9, 29, -32, 41, -84, 19, -69, 13, -40, 0, -33);
    plane(g, '#985342', 4, -15, 26, -35, 38, -79, 21, -66, 18, -40, 5, -32);
    stroke(g, 3, col, 0, -19, 20, -38, 36, -76);
    for (let i = 0; i < 3; i++) gem(g, 23 + i * 4, -38 - i * 10, 2, 6, sun);
    g.restore();
  }
  gem(g, 0, -23, 11, 16, ink);
  gem(g, 0, -23, 6, 10, col);
  if (lit || active) {
    light(g, 0, -60, 90 + sin(t * 3) * 10, col + '7e');
    for (let i = 0; i < 9; i++) {
      const y = (i * 25 + t * 27) % 104;
      gem(g, 28 * sin(5 * i + t), -26 - y, 1.5, 3, col);
    }
    if (!lit) feather(0, -69 + sin(t * 3) * 5, 0.9, t);
    else {
      for (let i = -2; i <= 2; i++)
        plane(g, i % 2 ? sun : col, i * 5 - 7, -44, i * 5 + 7, -44, i * 7 + 6 * sin(t * 4 + i), -88 + 10 * sin(t * 6 + i));
      gem(g, 0, -65, 6, 23, '#ffffe3');
    }
  }
  g.restore();
}
function lesson(w, trial) {
  const post = w.lanterns[trial.index],
    t = state.time;
  const q = noteAt(post, trial.note),
    y = q.y - terrainZ(q.x, q.y);
  if (trial.beat) {
    const px = trial.x,
      py = trial.y - terrainZ(trial.x, trial.y);
    const k = Math.max(0, Math.min(1, 1 - (trial.beat - t) / 1.35));
    spot(g, px, py, beatRadius, beatRadius, '#a01b4b59');
    spot(g, px, py, beatRadius * k, beatRadius * k, '#fb385c93');
    circle(px, py, beatRadius, '#491d38', 6);
    circle(px, py, beatRadius, '#ff6583', 3);
    circle(px, py, beatRadius - 6, '#ffddc3', 3, k * tau);
    for (let i = 0; i < 4; i++) {
      const a = t + (i * PI) / 2;
      gem(g, px + beatRadius * cos(a), py + beatRadius * sin(a), 4, 7, '#fff3d5');
    }
  }
  spot(g, q.x, y, noteRadius, noteRadius, '#ffcb4f54');
  circle(q.x, y, noteRadius, ink, 6);
  circle(q.x, y, noteRadius, sun, 3);
  for (let i = 0; i < 8; i++) {
    const a = (i * PI) / 4 - t;
    gem(g, q.x + noteRadius * cos(a), y + noteRadius * sin(a), 4, 7, gold);
  }
  if (trial.index === 1) {
    for (let i = 0; i < 4; i++) gem(g, q.x, y - 13 - i * 14, 2, 4, sun);
  }
  feather(q.x, y - (trial.index === 1 ? 89 : 42) + sin(4 * t) * 6, 1.1, t);
}
// A single pass over the camp hints at the thief before Lark asks for her feathers.
export function passingShadow() {
  const age = state.time - trail.wake;
  if (!trail.guiding || age < 1.8 || age > 4.1) return;
  const k = (age - 1.8) / 2.3;
  const fire = trail.fire;
  g.save();
  g.translate(fire.x - 1050 + 2150 * k, fire.y - terrainZ(fire.x, fire.y) - 210 + 650 * k);
  g.rotate(1.89);
  g.globalAlpha = 0.25 * sin(PI * k);
  g.scale(1.32 + 0.14 * sin(age * 4), 1.12);
  // One silhouette so overlapping feathers cast a single shadow.
  g.beginPath();
  for (const d of [1, -1]) {
    g.moveTo(0, -108);
    g.lineTo(25 * d, -54);
    g.lineTo(103 * d, -102);
    g.lineTo(80 * d, -58);
    for (let i = 0; i < 8; i++) {
      g.lineTo((205 - i * 16) * d, -128 + i * 24);
      g.lineTo((143 - i * 15) * d, -62 + i * 14);
    }
    g.lineTo(18 * d, 46);
    g.lineTo(52 * d, 135);
    g.lineTo(0, 116);
    g.closePath();
  }
  g.fillStyle = '#120b21';
  g.fill();
  g.restore();
}
export function drawLanterns() {
  const f = progress().firstFlight;
  if (!f || f.left) return;
  const w = dawnWard(campaignHome());
  if (!w) return;
  g.save();
  for (const o of w.lanterns) if (inView(o.x, o.y - o.z, 230)) lantern(o, f);
  if (player.flightTest && !state.dead) lesson(w, player.flightTest);
  if (player.hp < player.max && separation(player, w.fire) < 185) {
    const { x, y } = w.fire;
    for (let i = 0; i < 9; i++) {
      const u = x + sin(i * 78) * 72,
        v = y - terrainZ(x, y) - ((state.time * 30 + 39 * i) % 105);
      stroke(g, 2, turquoise, u, v - 4, u, v + 4);
      stroke(g, 2, turquoise, u - 4, v, u + 4, v);
    }
  }
  g.restore();
}
function firebird(x, y, t, k, side) {
  g.save();
  g.translate(x, y);
  g.scale(side * k, k);
  light(g, 0, 0, 67, '#fcb3348a');
  // Three flame-tail streamers wave independently, lagging the wingbeat.
  for (let i = -1; i <= 1; i++) {
    const sway = sin(t * 6 + i) * 7;
    plane(g, coral, 5, 0, -9, 4, -23 + i * 7, 13, -38 + i * 12, 22 + sway, -18 + i * 6, 18 + sway * 0.6, 1, 10);
    stroke(g, 2, sun, -6, 6, -17 + i * 6, 14, -35 + i * 12, 21 + sway);
  }
  for (const d of [1, -1]) {
    g.save();
    g.translate(-1, 1);
    g.scale(d, 1);
    const flap = sin(t * 10);
    g.rotate(-0.43 + flap * 0.56);
    for (let i = 0; i < 5; i++) {
      const u = 30 - i * 3,
        v = -24 + i * 8;
      plane(g, ink, -3, 3, 12, -12 + i * 4, u + 5, v - 2, u - 3, v + 7, 9, 10, 0, 9);
      plane(g, i % 2 ? coral : gold, -3, 1, 11, -10 + i * 4, u + 2, v, u - 4, v + 6, 8, 9, 0, 8);
      stroke(g, 1.6, sun, 3, 1, u - 2, v + 3);
    }
    g.restore();
  }
  spot(g, 0, 2, 10, 12, ink);
  spot(g, 0, 2, 8, 11, coral);
  gem(g, 2, 4, 6, 9, sun);
  plane(g, ink, 0, -8, -11, -23, 0, -17, -1, -27, 10, -15, 12, -8);
  plane(g, gold, 1, -9, -7, -19, 3, -14, 1, -23, 10, -12, 11, -9);
  spot(g, 6, -8, 10, 10, ink);
  spot(g, 6, -8, 8.4, 8, gold);
  plane(g, ink, 13, -10, 22, -7, 13, -4);
  plane(g, sun, 13, -9, 20, -7, 13, -6);
  spot(g, 9, -9, 4.1, 4.8, ink);
  spot(g, 10, -10, 1.8, 2.1, '#fff');
  g.restore();
}
let dx = 56,
  dy = 0,
  clock = 0;
export function drawFlight() {
  const t = state.time,
    age = t - trail.farewell;
  if (state.dead || player.fallT || player.voyage || (!trail.guiding && !(age >= 0 && age < 5))) return;
  const x = player.x,
    y = player.y - (player.z || 0),
    target = trail.target;
  g.save();
  if (age >= 0 && age < 5) {
    g.globalAlpha = Math.min(1, (5 - age) * 1.6);
    const u = x + sin(age * 2) * 95,
      v = y - 80 - age * age * 17;
    const scale = 1 + Math.min(2.6, age);
    for (let i = 0; i < 24; i++) {
      const a = i * 2.4 + t;
      gem(g, u + cos(a) * i * 6, v + ((i * 17 + t * 120) % 240), 2, 6, gold);
    }
    firebird(u, v, t, scale, cos(age * 2) > 0 ? 1 : -1);
  } else {
    let px = 60,
      py = 0;
    if (target) {
      const q = lead(target, t),
        dir = Math.atan2(q.y - player.y, q.x - x);
      px = cos(dir) * 75;
      py = sin(dir) * 39;
      // A vertical route would cover the hero's hands and weapon. Fly at their shoulder instead.
      if (py > 0 && Math.abs(px) < 60) px = dx < 0 ? -60 : 60;
      const r = separation(player, target);
      if (r < 560 && !player.flightTest) {
        const v = target.y - terrainZ(target.x, target.y);
        spot(g, target.x, v + 5, 34, 10, '#ffbf4528');
        g.strokeStyle = '#ffe98b';
        g.lineWidth = 2;
        g.beginPath();
        g.ellipse(target.x, v + 5, 32 + 3 * sin(t * 4), 10, 0, 0, tau);
        g.stroke();
      }
    }
    const ease = 1 - Math.exp(-Math.max(0, t - clock) * 8);
    clock = t;
    dx += (px - dx) * ease;
    dy += (py - dy) * ease;
    const u = x + dx,
      v = y - 70 + dy + sin(t * 4) * 5;
    const birth = (t - trail.wake) / 2;
    if (birth >= 0 && birth < 1) {
      const fire = trail.fire,
        startY = fire.y - terrainZ(fire.x, fire.y) - 18;
      for (let i = 16; i >= 0; i--) {
        const b = Math.max(0, birth - i * 0.018),
          ease = b * b * (3 - 2 * b);
        const xx = fire.x + (u - fire.x) * ease,
          yy = startY + (v - startY) * ease - 92 * sin(PI * b);
        if (!i) firebird(xx, yy, t, 0.28 + 0.6 * b, xx < u ? 1 : -1);
        else {
          g.globalAlpha = (1 - i / 17) * Math.min(1, (1 - birth) * 6);
          gem(g, xx + sin(i * 4 + t * 9) * i, yy + cos(i * 3 + t * 9) * i, 2, 5, i % 3 ? gold : sun);
          g.globalAlpha = 1;
        }
      }
    } else firebird(u, v, t, 0.88, dx >= 0 ? 1 : -1);
  }
  g.restore();
}
