// The Gloamspine: angular basalt, pools of ultraviolet light and two lantern roads, painted from the collision traces.
import { spines, passes } from '../world/gloam.js';
import { groundRanges, cloudRanges } from './ranges.js';
import { arch } from '../world/umbrage.js';
import { ctx, cam, W, H } from './canvas.js';
import { SKY } from '../core/constants.js';
import { state } from '../core/state.js';
import { glow, plaque } from './landscape.js';
import { liftOf } from './depth.js';
import { crag } from './crags.js';
const ink = '#110f26',
  gold = '#ffca6e';
function shape(g, c, ...pts) {
  g.beginPath();
  for (let i = 0; i < pts.length; i += 2) g.lineTo(pts[i], pts[i + 1]);
  g.closePath();
  g.fillStyle = c;
  g.fill();
}
function line(g, c, w, ...pts) {
  g.beginPath();
  for (let i = 0; i < pts.length; i += 2) g.lineTo(pts[i], pts[i + 1]);
  g.lineWidth = w;
  g.strokeStyle = c;
  g.stroke();
}
function lake(g, c, x, y, w, h) {
  g.beginPath();
  g.ellipse(x, y, w, h, 0, 0, Math.PI * 2);
  g.fillStyle = c;
  g.fill();
}
// Bodies, map glyphs and flight warnings share the same footprint.
function vista(x, y) {
  return x > cam.x - 290 && x < cam.x + W + 290 && y > cam.y - 220 && y < cam.y + H + 730;
}
function markers(g, q, t) {
  // Tattered pennants are mounted off both verges, clear of mounts on the road.
  for (const d of [-1, 1]) {
    const x = q.x + Math.sin(q.a) * d * 172,
      y = q.y - Math.cos(q.a) * d * 172;
    lake(g, '#180e23aa', x, y, 32, 12);
    line(g, ink, 10, x, y, x, y - 114);
    line(g, '#926253', 5, x, y, x, y - 112);
    const w = Math.sin(t * 3 + q.x + 7 * d) * 7;
    shape(g, ink, x - 4, y - 104, x - 67, y - 109 + w, x - 54, y - 88 + w, x - 70, y - 65 + w, x - 4, y - 65);
    shape(
      g,
      q === passes[0] ? '#963c44' : '#49368e',
      x - 4,
      y - 101,
      x - 62,
      y - 105 + w,
      x - 49,
      y - 88 + w,
      x - 64,
      y - 69 + w,
      x - 4,
      y - 68,
    );
    shape(g, gold, x - 10, y - 85, x - 26, y - 97, x - 42, y - 85, x - 26, y - 72);
    shape(g, ink, x - 16, y - 85, x - 26, y - 93, x - 37, y - 85, x - 26, y - 79);
    line(g, gold, 3, x, y - 109, x, y - 18);
    for (const v of [0, -10, -19]) {
      const w = 23 + v * 0.55;
      shape(g, ink, x - w, y + v, x - w + 3, y + v - 12, x + w - 3, y + v - 12, x + w, y + v);
      line(g, '#806388', 4, x - w + 5, y + v - 9, x + w - 5, y + v - 9);
    }
    glow(x, y - 118, 64, '#ffaf37', 0.61);
    lake(g, gold, x, y - 118, 9, 9);
    shape(g, '#fff4d0', x - 6, y - 116, x + 3, y - 143 + 3 * Math.sin(t * 9 + d), x + 5, y - 117);
  }
  plaque(q.name.toUpperCase(), q.x, q.y - 118, gold);
}
const rock = (p) => crag('gloam', p.x, p.y, p.r);
const pennants = (q) => markers(ctx, q, state.time);
// Ground scenery stands square on its local elevation. Only the sky version uses the storm layer.
export function groundSpine(add) {
  if (cam.x + W < 21600 || cam.x > 38200 || cam.y + H < 1500 || cam.y > 34000) return;
  groundRanges(add, spines, rock);
  for (const q of passes) if (vista(q.x, q.y)) add(q.y, pennants, q, liftOf(q));
}
// The crests that stand out of the clouds.
export function drawGloam() {
  const z = SKY;
  if (cam.x + W < 21600 || cam.x > 38200 || cam.y + H < z + 1500 || cam.y > z + 34000) return;
  const t = state.time;
  ctx.save();
  ctx.lineJoin = 'round';
  cloudRanges(spines, z, (p) => crag('gloam', p.x, p.y + z, p.r));
  // A moving band of stormlight remains visible on the other side of a cloud transition.
  for (const arm of spines)
    for (let i = 1; i < arm.length; i++) {
      const p = arm[i],
        q = arm[i - 1];
      if (!vista(p.x, p.y + z)) continue;
      // A dry crest poking out above the clouds, with lightning running across its base.
      const y = p.y + z - 43,
        sway = 19 * Math.sin(t + 2 * i),
        u = (p.x + q.x) * 0.5;
      ctx.save();
      ctx.translate(p.x + sway, y + 119);
      ctx.scale(1, 0.6);
      glow(0, 0, 236, '#788cce', 0.85);
      glow(46, 6, 115, '#deedff', 0.72);
      glow(-56, 38, 122, '#b9cfed', 0.76);
      ctx.restore();
      const v = (y + q.y + z - 43) * 0.5;
      const light = [p.x, y, u + 7, v + sway, u - 8, v - sway * 0.25, q.x, q.y + z - 43];
      line(ctx, '#7a94ff44', 8, ...light);
      line(ctx, '#cdf7ffba', 2, ...light);
      glow(p.x, y, 49, '#87e5ff', 0.5 + 0.28 * Math.sin(t * 3 + i * 0.5));
    }
  if (vista(arch.x, arch.y + z)) line(ctx, '#abdfff', 7, arch.x - 245, arch.y + z - 51, arch.x + 245, arch.y + z - 51);
  ctx.restore();
}
export function passIcon(g, x, y, q, k) {
  g.save();
  g.translate(x, y);
  g.rotate(q.a);
  g.lineJoin = g.lineCap = 'round';
  for (const [size, c] of [
    [1.4, ink],
    [1, gold],
  ]) {
    const w = 5.5 * size * k;
    shape(g, c, -w, 0, 0, -w, w, 0, 0, w);
  }
  shape(g, ink, -3.4 * k, 0, 0, -3 * k, 3.4 * k, 0, 0, 3 * k);
  for (const d of [-1, 1]) {
    line(g, ink, 4, 6 * d * k, -3 * k, 9 * d * k, 0, 6 * d * k, 3 * k);
    line(g, '#fff3ad', 1.6, 6 * d * k, -3 * k, 9 * d * k, 0, 6 * d * k, 3 * k);
  }
  g.restore();
}
