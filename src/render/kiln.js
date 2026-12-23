// Cover the full view with the lava lake. Separate shards fall into the lower chamber.
import { hash2 } from '../core/math.js';
import { slots, state } from '../core/state.js';
import { drawParty } from './actors.js';
import { H, W, cam, ctx, stillCanvas } from './canvas.js';
import { glow } from './landscape.js';
import { SEAL_FALL, aerie, denAt, onBellFloor } from '../world/aerie.js';

const { cos, sin, PI, min, max, abs } = Math;
const tau = PI * 2;
const unit = (e) => min(1, max(0, e));
function ease(value) {
  return (value = unit(value)) * value * (3 - 2 * value);
}
const falling = () => (aerie.mode === `fall` ? 1 - aerie.clock / SEAL_FALL : +!!aerie.below);
export const inKiln = (e) => denAt(e.x, e.y)?.index === 2;
let lake;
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
function lens(x, y, radius, colour, width) {
  ctx.beginPath();
  ctx.ellipse(x, y, radius, radius * 0.23, 0, 0, tau);
  ctx.strokeStyle = colour;
  ctx.lineWidth = width;
  ctx.stroke();
}
function cascade(x, y, endX, endY, width, time) {
  let o = endY - y;
  for (let r = 0; r < 14; r++) {
    let s = (time * (0.87 + 0.46 * hash2(r, x)) + r * 0.287) % 1,
      c = (hash2(r, 19) - 0.5) * width,
      l = x + (endX - x) * s + c,
      u = y + o * s;
    ctx.globalAlpha = 0.77 * sin(s * PI);
    ctx.beginPath();
    ctx.moveTo(l - 1, u);
    ctx.quadraticCurveTo(l + (endX - x) * 0.06 + 2 * sin(time * 6 + r), u + o * 0.062, l + (endX - x) * 0.14, u + o * 0.15);
    ctx.lineWidth = 1.3 + (r % 5);
    ctx.strokeStyle = r % 3 == 0 ? `#ff7b08` : `#fff67a`;
    ctx.stroke();
  }
  for (let e = 0; e < 3; e++) {
    let t = (time * 0.6 + e / 3) % 1;
    ctx.globalAlpha = 0.72 * (1 - t);
    lens(endX, endY + 5, width * 0.58 + t * 53, `#ffe955`, 3 - t);
  }
  ctx.globalAlpha = 1;
  glow(endX, endY, width + 43, `#ffb10d`, 0.35 + 0.12 * sin(time * 7 + x));
}
function lakeOfFire(den, time, progress) {
  lake ||
    ((lake = new Image()),
    (lake.decoding = `async`),
    (lake.src = globalThis.__riftArt?.[`kiln-lake`] || `./assets/kiln-lake.webp`));
  let r = ease((progress - 0.12) / 0.82),
    i = max((W + 8) / 1774, (H + 8) / 887) * (1.105 + 0.23 * r),
    a = cam.x + W / 2,
    o = cam.y + H / 2;
  ctx.save();
  ctx.translate(
    a - (a - den.x) * min(0.14, ((1774 * i - W) * 0.42) / (abs(a - den.x) || 1)),
    o - (o - den.y) * min(0.077, ((887 * i - H) * 0.33) / (abs(o - den.y) || 1)) - r * 0.053 * H,
  );
  ctx.scale(i, i);
  ctx.translate(-887, -443.5);
  let s = ctx.createLinearGradient(0, 0, 0, 887);
  s.addColorStop(0, `#69162a`);
  s.addColorStop(0.42, `#fa6c0c`);
  s.addColorStop(1, `#b93110`);
  ctx.fillStyle = s;
  ctx.fillRect(-10, -10, 1794, 907);
  lake.complete && lake.naturalWidth && ctx.drawImage(lake, 0, 0, 1774, 887);
  for (let e of falls) cascade(...e, time);
  for (let e = 0; e < 59; e++) {
    let n = (hash2(34, e) + time * (0.17 + 0.18 * hash2(e, 8))) % 1,
      r = hash2(99, e) * 1774 + 37 * n,
      i = 303 + hash2(13, e) * 590 + sin(time + 5 * e) * 3;
    ctx.globalAlpha = sin(PI * n) * 0.54;
    ctx.beginPath();
    ctx.ellipse(r, i, 12 + 66 * n, 2 + 10 * n, 0.2 * sin(e * 13), e * 9, e * 9 + 1.7);
    ctx.strokeStyle = e % 4 ? `#ffdc48` : `#b13511`;
    ctx.lineWidth = 2.6;
    ctx.stroke();
    e % 3 == 0 && glow(r, i, 37, `#ffb211`, 0.9);
  }
  ctx.globalAlpha = 1;
  ctx.globalAlpha = 0.34 - 0.14 * r;
  ctx.fillStyle = `#49081b`;
  ctx.fillRect(0, 0, 1774, 887);
  ctx.restore();
}
function outline(g, x, y, radius, seed, fill) {
  g.beginPath();
  for (let a = 0; a < 7; a++) {
    let o = ((a + seed) * tau) / 7,
      s = radius * (0.73 + hash2(a, seed) * 0.3);
    g.lineTo(x + cos(o) * s, y + sin(o) * s * 0.75);
  }
  g.closePath();
  g.fillStyle = fill;
  g.fill();
}
let floor;
let upper;
function bake(den, intact, stone, shades) {
  let i = stillCanvas(1680, 1880),
    a = i.getContext(`2d`);
  a.scale(1.25, 1.25);
  a.translate(672, 724);
  if (intact) return (stone(a, den, shades), i);
  let o = a.createRadialGradient(0, -45, 0, 0, 0, 570);
  o.addColorStop(0, `#4c3643`);
  o.addColorStop(0.72, `#35202c`);
  o.addColorStop(0.871, `#1f1321`);
  o.addColorStop(0.89, `#fa6217`);
  o.addColorStop(1, `#ff431400`);
  a.fillStyle = o;
  a.fillRect(-580, -580, 1160, 1160);
  for (let e = 0; e < 174; e++) {
    let t = e * 2.39996,
      n = 494 + hash2(25, e) * 45,
      r = cos(t) * n,
      i = sin(t) * n;
    outline(a, r, i + 9, 20 + hash2(31, e) * 27, e, `#ff8122`);
    outline(a, r, i + 6, 20 + hash2(31, e) * 27, e, `#5d2022`);
    outline(a, r, i, 20 + hash2(31, e) * 27, e, e % 3 ? `#1e1420` : `#39232a`);
  }
  for (let e = 0; e < 1450; e++) {
    let t = e * 2.39996,
      n = Math.sqrt(hash2(e, 14)) * 485;
    outline(a, cos(t) * n, sin(t) * n, 6 + hash2(e, 25) * 57, e, e % 3 ? `#100f1f2b` : `#d8987320`);
  }
  a.lineJoin = `round`;
  for (let e = 0; e < 89; e++) {
    let t = 0,
      n = 0,
      r = e * 2.4;
    a.beginPath();
    for (let i = 0; i < 11; i++) {
      let o = 507 - i * (8 + 27 * hash2(e, 34)),
        s = r + 0.115 * hash2(e, i);
      t = cos(s) * o;
      n = sin(s) * o;
      a.lineTo(t, n);
    }
    for (let [t, n] of [
      [11, `#100b1573`],
      [5, `#120e18`],
      [2, e % 4 ? `#e562312d` : `#ff5e1680`],
    ])
      ((a.strokeStyle = n), (a.lineWidth = t), a.stroke());
  }
  for (let e = 0; e < 2780; e++) {
    let t = e * 2.39,
      n = 490 * Math.sqrt(hash2(71, e));
    a.fillStyle = e % 3 ? `#0b091431` : `#f8b8943a`;
    a.fillRect(cos(t) * n, sin(t) * n, hash2(e, 81) * 6, 2);
  }
  a.beginPath();
  a.arc(0, 0, den.r, 0, tau);
  a.strokeStyle = `#ffab4b`;
  a.lineWidth = 3;
  a.stroke();
  for (let e = 0; e < 12; e++)
    (outline(a, 0, 623 - e * 11, e === 0 ? 116 : 86, 3, `#2b1826`),
      (a.fillStyle = e % 2 ? `#503038` : `#40232b`),
      a.fillRect(-74, 618 - e * 11, 148, 9));
  return i;
}
function fragment(index, ring) {
  let n = (index * tau) / 19 + (hash2(index % 19, ring) - 0.5) * 0.118;
  return [cos(n) * ring * 71, sin(n) * ring * 71];
}
function fracture(progress) {
  for (let t = 0; t < 19; t++) {
    let n = ((t + 0.5) * tau) / 19;
    ctx.save();
    if (progress > 0) {
      let r = unit((progress - hash2(t, 4) * 0.16) * 1.92);
      if (((ctx.globalAlpha = 1 - ease((r - 0.65) / 0.35)), r === 1)) {
        ctx.restore();
        continue;
      }
      (ctx.translate(cos(n) * r * 245, sin(n) * r * 235 + r * r * (170 + hash2(t, 82) * 590)),
        ctx.rotate((hash2(t, 12) - 0.5) * r * 1.87),
        ctx.scale(1 - 0.35 * r, cos(r * (1.8 + hash2(7, t)))),
        ctx.beginPath());
      for (let e = 0; e < 15; e++) ctx.lineTo(...fragment(t, e));
      for (let e = 14; e >= 0; e--) ctx.lineTo(...fragment(t + 1, e));
      (ctx.closePath(), ctx.clip(), ctx.drawImage(floor, -672, -724, 1344, 1504));
    }
    ctx.beginPath();
    for (let e = 0; e <= 7; e++) ctx.lineTo(...fragment(t, e));
    ctx.strokeStyle = `#ff380a`;
    ctx.lineWidth = 9;
    ctx.stroke();
    ctx.strokeStyle = `#ffd75a`;
    ctx.lineWidth = 2.5;
    ctx.stroke();
    ctx.restore();
  }
}
export function kilnFloor(den, stone, shades) {
  let r = state.time,
    i = falling();
  lakeOfFire(den, r, i);
  ctx.save();
  ctx.translate(den.x, den.y - 28);
  // The chamber below is painted on the second frame in the Kiln, long before the floor breaks.
  if (i > 0 || floor) upper ??= bake(den, false);
  if (i > 0) {
    let t = ease((i - 0.26) / 0.56);
    (ctx.save(),
      (ctx.globalAlpha = ease((i - 0.21) / 0.41)),
      ctx.translate(0, 294 * (1 - t)),
      ctx.scale(0.28 + 0.72 * t, 0.28 + 0.72 * t),
      ctx.drawImage(upper, -672, -724, 1344, 1504),
      ctx.restore());
    for (let e = 0; e < 44; e++) {
      let n = 2.4 * e,
        i = 506 + 25 * sin(e * 51);
      glow(cos(n) * i, sin(n) * i, 39 + 12 * sin(3 * r + e), `#ff4812`, t * (0.43 + 0.25 * sin(4 * r + e)));
    }
  }
  i === 0
    ? ((floor ??= bake(den, true, stone, shades)),
      ctx.save(),
      ctx.translate(0, 191),
      ctx.scale(1, 0.73),
      glow(0, 0, 722, `#260d22`, 0.97),
      ctx.restore(),
      ctx.drawImage(floor, -672, -724, 1344, 1504),
      aerie.mode === `dead` && ((ctx.globalAlpha = ease(Math.max(0, 1 - aerie.clock / 2.15))), fracture(0)))
    : i < 0.71 && ((floor ??= bake(den, true, stone, shades)), fracture(i));
  ctx.restore();
  ctx.save();
  let a = sin(i * PI);
  for (let e = 0; e < 142; e++) {
    let t = (hash2(e, 7) + r * (0.08 + 0.16 * hash2(e, 11)) + i * 2.2) % 1,
      n = cam.x + W * hash2(e, 12) + 11 * sin(e + t * 5),
      o = cam.y + H * (1 - t);
    ctx.globalAlpha = 0.86 * sin(t * PI);
    ctx.fillStyle = e % 4 ? `#ffcd61` : `#ff6310`;
    ctx.fillRect(n, o, 1.6 + (e % 3), 3 + a * 96);
    e % 6 == 0 && glow(n, o, 13, `#ffa535`, 0.74);
  }
  ctx.restore();
}
export function descent(den) {
  let t = falling(),
    n = unit(t / 0.82);
  for (let r of slots) {
    let i = r.avatar;
    if (denAt(i.x, i.y) !== den) continue;
    let a = i.x,
      o = i.y - 28;
    ctx.save();
    if (onBellFloor(den, i)) {
      let e = 1 + 0.215 * sin(PI * n),
        r = sin(PI * n);
      for (let e = 0; e < 9; e++) {
        let n = (24 + hash2(e, 8) * 25) * (e % 2 ? -1 : 1),
          i = -110 * r - 160 * ((e * 0.31 + t * 3.8) % 1);
        ((ctx.globalAlpha = 0.52 * r),
          (ctx.fillStyle = e % 3 ? `#ffed95` : `#ff771d`),
          ctx.fillRect(a + n, o + i, 1.8, 12 + 27 * hash2(e, 8)));
      }
      ((ctx.globalAlpha = 1),
        ctx.translate(a, o - 110 * sin(PI * n) + 16 * sin(((t - 0.82) * PI) / 0.18) * (t > 0.82)),
        ctx.scale(e, e),
        ctx.rotate(-0.42 * sin(n * PI * 2)),
        ctx.translate(-a, -o));
    }
    drawParty(false, r);
    ctx.restore();
    if (t > 0.82 && onBellFloor(den, i)) {
      let e = unit((t - 0.82) / 0.18);
      (ctx.save(),
        (ctx.globalAlpha = 1 - e),
        lens(a, o, 12 + e * 183, `#ffe681`, 10 - 8 * e),
        glow(a, o, 132, `#ff8b17`, 0.88),
        ctx.restore());
    }
  }
}
