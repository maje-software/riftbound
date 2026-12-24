// The same profiles cut the wild cave floor, minimap and atlas. Keep repeated geometry on the shapes.
import { DEEP, OVERWORLD_WIDTH, world } from '../core/constants.js';
import { galleries, roofs, contour, nearbyRock, lakes } from '../world/underlands.js';
import { ribbon } from './ribbon.js';
import { W, H, ctx, cam, inView } from './canvas.js';
import { light } from './gradients.js';
import { spot } from './travertine.js';

// Cartography, reflected light, bright tips and the material of the local growth.
export const palette = {
  Rootsea: ['#375c60', '#31cda3', '#beffcd', '#26736d'],
  'Furnace Deeps': ['#834438', '#ff672a', '#ffdf7e', '#a73340'],
  'Frost Cathedral': ['#4d728b', '#57bfef', '#edfaff', '#34639a'],
  'Lantern Fen': ['#495478', '#ff7adb', '#ffe9a0', '#984fc4'],
  'Violet Halls': ['#62477c', '#ae68ff', '#f0c3ff', '#733ba3'],
  'Amber Fault': ['#805d49', '#ffa02a', '#fff9a2', '#ab532b'],
  Bonefields: ['#586872', '#96d3b8', '#fff7ce', '#578489'],
  'Drowned Coast': ['#295775', '#3de4e4', '#cefff4', '#3571ae'],
};
const shapes = new WeakMap();
function shape(h) {
  let p = shapes.get(h);
  if (p) return p;
  p = new Path2D();
  if (h.line) ribbon(p, h.line, h.half);
  else {
    for (let i = 0; i < 96; i++) {
      const a = (i * Math.PI) / 48,
        u = contour(h, a);
      p.lineTo(h.x + Math.cos(a) * h.rx * u, h.y + Math.sin(a) * h.ry * u);
    }
    p.closePath();
  }
  shapes.set(h, p);
  return p;
}
function reserve(g) {
  g.beginPath();
  g.rect(0, DEEP, OVERWORLD_WIDTH, world.h);
  for (const q of roofs) {
    g.moveTo(q.x + q.r, q.y);
    g.arc(q.x, q.y, q.r, 0, Math.PI * 2);
  }
  g.clip('evenodd');
}
export function layGalleries(pattern) {
  const selected = nearbyRock(cam.x - 90, cam.y - 90, W + 180, H + 180);
  ctx.save();
  reserve(ctx);
  ctx.lineCap = ctx.lineJoin = 'round';
  for (const [w, color, dy] of [
    [94, '#0c0b19', -26],
    [64, '#373147', -24],
    [44, '#564763', -15],
    [34, '#231c36', -10],
  ]) {
    ctx.save();
    ctx.translate(0, dy);
    ctx.strokeStyle = color;
    ctx.lineWidth = w;
    for (const q of selected) ctx.stroke(shape(q));
    ctx.restore();
  }
  ctx.fillStyle = pattern;
  for (const q of selected) ctx.fill(shape(q));
  ctx.restore();
}
// A thin rim of light on the upward face, then darkness toward the middle.
export function drawPools(lights, time) {
  for (const p of lakes) {
    const { x, y, rx, ry } = p;
    if (!inView(x, y, rx + 250)) continue;
    const hot = p.biome === 'Furnace Deeps';
    const [, lit, tip] = palette[p.biome];
    spot(ctx, x, y, rx + 20, ry + 15, '#110f20');
    spot(ctx, x, y - 2, rx + 13, ry + 9, hot ? '#9e342b' : '#326181');
    spot(ctx, x, y, rx + 4, ry + 3, hot ? '#ff954a' : '#7edce7');
    spot(ctx, x, y, rx, ry, hot ? '#a4251a' : '#19384d');
    light(ctx, x, y, rx, hot ? '#ff7928' : '#0c142d', ry / rx, 0.6);
    lights.push([x, y, 1.58 * rx]);
    for (let i = 0; i < 16; i++) {
      const a = i * 2.399 + time * 0.15;
      const xx = x + Math.cos(a) * rx * (0.19 + (i % 5) * 0.14),
        yy = y + Math.sin(a) * ry * 0.74;
      const k = (time * 0.37 + i * 0.41) % 1;
      ctx.globalAlpha = 1 - k;
      ctx.beginPath();
      ctx.ellipse(xx, yy, 6 + k * 35, 2 + k * 13, 0, 0, Math.PI * 2);
      ctx.strokeStyle = hot ? '#ffd366' : '#79fce9';
      ctx.lineWidth = 2;
      ctx.stroke();
      if (hot) spot(ctx, xx, yy - k * 43, 2, 3, tip);
      else {
        spot(ctx, xx, yy, 7, 2.8, '#76d0d9');
        spot(ctx, xx + 10 * Math.sign(Math.sin(a)), yy + Math.sin(time * 7 + i) * 2, 3, 2, '#76d0d9');
      }
    }
    ctx.globalAlpha = 1;
    light(ctx, x, y, rx * 1.8, lit + '38', 0.7);
  }
}
export function chartGalleries(g, w, h, X, Y, s) {
  const all = s < 0.024;
  const selected = all ? galleries : nearbyRock(-X(0) / s, -Y(0) / s, w / s, h / s);
  g.save();
  g.translate(X(0), Y(0));
  g.scale(s, s);
  reserve(g);
  for (const q of selected) {
    const [l, t, r, b] = q.box;
    if (X(l) > w || X(r) < 0 || Y(t) > h || Y(b) < 0) continue;
    g.fillStyle = palette[q.biome][0];
    g.fill(shape(q));
  }
  for (const p of lakes) {
    const [l, t, r, b] = p.box;
    if (X(l) > w || X(r) < 0 || Y(t) > h || Y(b) < 0) continue;
    spot(g, p.x, p.y, p.rx, p.ry, p.biome === 'Furnace Deeps' ? '#f98d3e' : '#499bc3');
  }
  g.restore();
}
