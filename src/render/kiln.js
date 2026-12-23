// Cover the full view with the lava lake. Separate shards fall into the lower chamber.
import { hash2 } from '../core/math.js';
import { slots, state } from '../core/state.js';
import { drawMember } from './actors.js';
import { H, W, cam, ctx, stillCanvas } from './canvas.js';
import { keep } from './gradients.js';
import { glow } from './landscape.js';
import { CRACKS, LANDING, SEAL_FALL, aerie, denAt, onBellFloor } from '../world/bellCaves.js';

const { cos, sin, PI, min, max, abs, sqrt } = Math;
const tau = PI * 2;
const unit = (k) => min(1, max(0, k));
function ease(k) {
  k = unit(k);
  return k * k * (3 - 2 * k);
}
// How far the fall has come: 0 above, 1 below. The feet touch the ground at LANDED.
const descended = () => (aerie.mode === 'fall' ? 1 - aerie.clock / SEAL_FALL : aerie.below ? 1 : 0);
const LANDED = 1 - LANDING / SEAL_FALL;
export const inKiln = (p) => denAt(p.x, p.y)?.index === 2;

// ---- The lake -----------------------------------------------------------------------------------------------------------
const LAKE = { w: 1774, h: 887 }; // the picture, in its own pixels
let lake;
// The falls of lava painted in that picture: from, to, width.
const falls = [
  [306, 62, 351, 235, 54],
  [381, 69, 392, 210, 19],
  [196, 194, 196, 290, 11],
  [674, 148, 688, 245, 35],
  [1032, 192, 1020, 253, 23],
  [1249, 105, 1227, 255, 44],
  [1197, 104, 1183, 208, 9],
  [1637, 92, 1608, 267, 63],
];
function ripple(x, y, radius, colour, width) {
  ctx.beginPath();
  ctx.ellipse(x, y, radius, radius * 0.23, 0, 0, tau);
  ctx.strokeStyle = colour;
  ctx.lineWidth = width;
  ctx.stroke();
}
function cascade(x, y, endX, endY, width, time) {
  const lean = endX - x,
    drop = endY - y;
  for (let i = 0; i < 14; i++) {
    const k = (time * (0.87 + 0.46 * hash2(i, x)) + i * 0.287) % 1,
      sx = x + lean * k + (hash2(i, 19) - 0.5) * width,
      sy = y + drop * k;
    ctx.globalAlpha = 0.77 * sin(k * PI);
    ctx.beginPath();
    ctx.moveTo(sx - 1, sy);
    ctx.quadraticCurveTo(sx + lean * 0.06 + 2 * sin(time * 6 + i), sy + drop * 0.062, sx + lean * 0.14, sy + drop * 0.15);
    ctx.lineWidth = 1.3 + (i % 5);
    ctx.strokeStyle = i % 3 === 0 ? '#ff7b08' : '#fff67a';
    ctx.stroke();
  }
  for (let i = 0; i < 3; i++) {
    const k = (time * 0.6 + i / 3) % 1;
    ctx.globalAlpha = 0.72 * (1 - k);
    ripple(endX, endY + 5, width * 0.58 + k * 53, '#ffe955', 3 - k);
  }
  ctx.globalAlpha = 1;
  glow(endX, endY, width + 43, '#ffb10d', 0.35 + 0.12 * sin(time * 7 + x));
}
// It moves a little against the camera, and comes closer as the floor falls towards it.
function lakeOfFire(den, time, progress) {
  if (!lake) {
    lake = new Image();
    lake.decoding = 'async';
    lake.src = globalThis.__riftArt?.['kiln-lake'] || './assets/kiln-lake.webp';
  }
  const near = ease((progress - 0.12) / 0.82),
    scale = max((W + 8) / LAKE.w, (H + 8) / LAKE.h) * (1.105 + 0.23 * near),
    x = cam.x + W / 2,
    y = cam.y + H / 2;
  // The share of the way to the den's centre, never so much that an edge of the picture shows.
  const shiftX = min(0.14, ((LAKE.w * scale - W) * 0.42) / (abs(x - den.x) || 1)),
    shiftY = min(0.077, ((LAKE.h * scale - H) * 0.33) / (abs(y - den.y) || 1));
  ctx.save();
  ctx.translate(x - (x - den.x) * shiftX, y - (y - den.y) * shiftY - near * 0.053 * H);
  ctx.scale(scale, scale);
  ctx.translate(-LAKE.w / 2, -LAKE.h / 2);
  ctx.fillStyle = keep('kiln lake', () => {
    const heat = ctx.createLinearGradient(0, 0, 0, LAKE.h);
    heat.addColorStop(0, '#69162a');
    heat.addColorStop(0.42, '#fa6c0c');
    heat.addColorStop(1, '#b93110');
    return heat;
  });
  ctx.fillRect(-10, -10, LAKE.w + 20, LAKE.h + 20);
  if (lake.complete && lake.naturalWidth) ctx.drawImage(lake, 0, 0, LAKE.w, LAKE.h);
  for (const fall of falls) cascade(...fall, time);
  // Bubbles that open on its surface.
  for (let i = 0; i < 59; i++) {
    const k = (hash2(34, i) + time * (0.17 + 0.18 * hash2(i, 8))) % 1,
      bx = hash2(99, i) * LAKE.w + 37 * k,
      by = 303 + hash2(13, i) * 590 + sin(time + 5 * i) * 3;
    ctx.globalAlpha = sin(PI * k) * 0.54;
    ctx.beginPath();
    ctx.ellipse(bx, by, 12 + 66 * k, 2 + 10 * k, 0.2 * sin(i * 13), i * 9, i * 9 + 1.7);
    ctx.strokeStyle = i % 4 ? '#ffdc48' : '#b13511';
    ctx.lineWidth = 2.6;
    ctx.stroke();
    if (i % 3 === 0) glow(bx, by, 37, '#ffb211', 0.9);
  }
  ctx.globalAlpha = 0.34 - 0.14 * near;
  ctx.fillStyle = '#49081b';
  ctx.fillRect(0, 0, LAKE.w, LAKE.h);
  ctx.restore();
}

// ---- The two floors ---------------------------------------------------------------------------------------------------------
// Painted once each: 1344 x 1504 units, the middle of the room at (672, 724).
let upper, lower;
function plate(paint) {
  const c = stillCanvas(1680, 1880),
    g = c.getContext('2d');
  g.scale(1.25, 1.25);
  g.translate(672, 724);
  paint(g);
  return c;
}
const lay = (c) => ctx.drawImage(c, -672, -724, 1344, 1504);
// Called once the hero is out in the open again: together they take about 25 MB.
export function forgetKiln() {
  for (const c of [upper, lower]) if (c) c.width = 0;
  upper = lower = undefined;
}
function slab(g, x, y, radius, seed, fill) {
  g.beginPath();
  for (let i = 0; i < 7; i++) {
    const a = ((i + seed) * tau) / 7,
      r = radius * (0.73 + hash2(i, seed) * 0.3);
    g.lineTo(x + cos(a) * r, y + sin(a) * r * 0.75);
  }
  g.closePath();
  g.fillStyle = fill;
  g.fill();
}
// The chamber under the seal: an island of black rock with glowing cracks, and the stair out.
function lowerChamber(g, den) {
  const shine = g.createRadialGradient(0, -45, 0, 0, 0, 570);
  shine.addColorStop(0, '#4c3643');
  shine.addColorStop(0.72, '#35202c');
  shine.addColorStop(0.871, '#1f1321');
  shine.addColorStop(0.89, '#fa6217');
  shine.addColorStop(1, '#ff431400');
  g.fillStyle = shine;
  g.fillRect(-580, -580, 1160, 1160);
  // Boulders round the rim, lit from below.
  for (let i = 0; i < 174; i++) {
    const a = i * 2.39996,
      r = 494 + hash2(25, i) * 45,
      x = cos(a) * r,
      y = sin(a) * r,
      size = 20 + hash2(31, i) * 27;
    slab(g, x, y + 9, size, i, '#ff8122');
    slab(g, x, y + 6, size, i, '#5d2022');
    slab(g, x, y, size, i, i % 3 ? '#1e1420' : '#39232a');
  }
  for (let i = 0; i < 1450; i++) {
    const a = i * 2.39996,
      r = sqrt(hash2(i, 14)) * 485;
    slab(g, cos(a) * r, sin(a) * r, 6 + hash2(i, 25) * 57, i, i % 3 ? '#100f1f2b' : '#d8987320');
  }
  // Cracks that wander in from the rim.
  g.lineJoin = 'round';
  for (let i = 0; i < 89; i++) {
    g.beginPath();
    for (let j = 0; j < 11; j++) {
      const r = 507 - j * (8 + 27 * hash2(i, 34)),
        a = i * 2.4 + 0.115 * hash2(i, j);
      g.lineTo(cos(a) * r, sin(a) * r);
    }
    for (const [width, colour] of [
      [11, '#100b1573'],
      [5, '#120e18'],
      [2, i % 4 ? '#e562312d' : '#ff5e1680'],
    ]) {
      g.strokeStyle = colour;
      g.lineWidth = width;
      g.stroke();
    }
  }
  for (let i = 0; i < 2780; i++) {
    const a = i * 2.39,
      r = 490 * sqrt(hash2(71, i));
    g.fillStyle = i % 3 ? '#0b091431' : '#f8b8943a';
    g.fillRect(cos(a) * r, sin(a) * r, hash2(i, 81) * 6, 2);
  }
  g.beginPath();
  g.arc(0, 0, den.r, 0, tau);
  g.strokeStyle = '#ffab4b';
  g.lineWidth = 3;
  g.stroke();
  for (let i = 0; i < 12; i++) {
    slab(g, 0, 623 - i * 11, i === 0 ? 116 : 86, 3, '#2b1826');
    g.fillStyle = i % 2 ? '#503038' : '#40232b';
    g.fillRect(-74, 618 - i * 11, 148, 9);
  }
}
// The seal breaks along 19 jagged lines, from the middle to the rim. This is one point of one of them.
const WEDGES = 19;
function crackPoint(line, step) {
  const a = (line * tau) / WEDGES + (hash2(line % WEDGES, step) - 0.5) * 0.118;
  return [cos(a) * step * 71, sin(a) * step * 71];
}
// progress 0: only cracked. Above that the wedges fall away, each in its own time.
function fracture(progress) {
  for (let i = 0; i < WEDGES; i++) {
    const a = ((i + 0.5) * tau) / WEDGES,
      k = progress > 0 ? unit((progress - hash2(i, 4) * 0.16) * 1.92) : 0;
    if (k === 1) continue;
    ctx.save();
    if (progress > 0) {
      ctx.globalAlpha = 1 - ease((k - 0.65) / 0.35);
      ctx.translate(cos(a) * k * 245, sin(a) * k * 235 + k * k * (170 + hash2(i, 82) * 590));
      ctx.rotate((hash2(i, 12) - 0.5) * k * 1.87);
      ctx.scale(1 - 0.35 * k, cos(k * (1.8 + hash2(7, i))));
      ctx.beginPath();
      for (let j = 0; j < 15; j++) ctx.lineTo(...crackPoint(i, j));
      for (let j = 14; j >= 0; j--) ctx.lineTo(...crackPoint(i + 1, j));
      ctx.closePath();
      ctx.clip();
      lay(upper);
    }
    ctx.beginPath();
    for (let j = 0; j <= 7; j++) ctx.lineTo(...crackPoint(i, j));
    ctx.strokeStyle = '#ff380a';
    ctx.lineWidth = 9;
    ctx.stroke();
    ctx.strokeStyle = '#ffd75a';
    ctx.lineWidth = 2.5;
    ctx.stroke();
    ctx.restore();
  }
}
// `stone` paints the intact floor of a den with these `shades` (render/bellCaves.js).
export function kilnFloor(den, stone, shades) {
  const t = state.time,
    down = descended();
  lakeOfFire(den, t, down);
  ctx.save();
  ctx.translate(den.x, den.y - 28);
  // The chamber below is painted on the second frame in the Kiln, long before the floor breaks.
  if (down > 0 || upper) lower ??= plate((g) => lowerChamber(g, den));
  if (down < 0.71) upper ??= plate((g) => stone(g, den, shades));
  if (down > 0) {
    // It comes up out of the depth.
    const near = ease((down - 0.26) / 0.56);
    ctx.save();
    ctx.globalAlpha = ease((down - 0.21) / 0.41);
    ctx.translate(0, 294 * (1 - near));
    ctx.scale(0.28 + 0.72 * near, 0.28 + 0.72 * near);
    lay(lower);
    ctx.restore();
    for (let i = 0; i < 44; i++) {
      const a = 2.4 * i,
        r = 506 + 25 * sin(i * 51);
      glow(cos(a) * r, sin(a) * r, 39 + 12 * sin(3 * t + i), '#ff4812', near * (0.43 + 0.25 * sin(4 * t + i)));
    }
    if (down < 0.71) fracture(down);
  } else {
    ctx.save();
    ctx.translate(0, 191);
    ctx.scale(1, 0.73);
    glow(0, 0, 722, '#260d22', 0.97);
    ctx.restore();
    lay(upper);
    if (aerie.mode === 'dead') {
      ctx.globalAlpha = ease(1 - aerie.clock / CRACKS);
      fracture(0);
    }
  }
  ctx.restore();
  // Sparks over the whole view, drawn out into streaks during the fall.
  ctx.save();
  const rush = sin(down * PI);
  for (let i = 0; i < 142; i++) {
    const k = (hash2(i, 7) + t * (0.08 + 0.16 * hash2(i, 11)) + down * 2.2) % 1,
      x = cam.x + W * hash2(i, 12) + 11 * sin(i + k * 5),
      y = cam.y + H * (1 - k);
    ctx.globalAlpha = 0.86 * sin(k * PI);
    ctx.fillStyle = i % 4 ? '#ffcd61' : '#ff6310';
    ctx.fillRect(x, y, 1.6 + (i % 3), 3 + rush * 96);
    if (i % 6 === 0) glow(x, y, 13, '#ffa535', 0.74);
  }
  ctx.restore();
}
// The heroes during the fall: up with the shock, over once, and down onto the lower floor.
export function descent(den) {
  const down = descended(),
    air = unit(down / LANDED),
    lift = sin(PI * air),
    settled = unit((down - LANDED) / (1 - LANDED)); // 0 at the landing
  for (const slot of slots) {
    const p = slot.avatar;
    if (denAt(p.x, p.y) !== den) continue;
    const x = p.x,
      y = p.y - 28,
      falls = onBellFloor(den, p);
    ctx.save();
    if (falls) {
      ctx.globalAlpha = 0.52 * lift;
      for (let i = 0; i < 9; i++) {
        const dx = (24 + hash2(i, 8) * 25) * (i % 2 ? -1 : 1),
          dy = -110 * lift - 160 * ((i * 0.31 + down * 3.8) % 1);
        ctx.fillStyle = i % 3 ? '#ffed95' : '#ff771d';
        ctx.fillRect(x + dx, y + dy, 1.8, 12 + 27 * hash2(i, 8));
      }
      ctx.globalAlpha = 1;
      ctx.translate(x, y - 110 * lift + 16 * sin(settled * PI));
      ctx.scale(1 + 0.215 * lift, 1 + 0.215 * lift);
      ctx.rotate(-0.42 * sin(air * PI * 2));
      ctx.translate(-x, -y);
    }
    drawMember(slot);
    ctx.restore();
    if (!falls || down <= LANDED) continue;
    ctx.save();
    ctx.globalAlpha = 1 - settled;
    ripple(x, y, 12 + settled * 183, '#ffe681', 10 - 8 * settled);
    glow(x, y, 132, '#ff8b17', 0.88);
    ctx.restore();
  }
}
