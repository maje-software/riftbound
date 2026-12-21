// The snow mountain of the Pale Exile. Its place and solid outline: world/map.js (mountain).
import { hash2 } from '../core/math.js';
import { H, W, cam, ctx, liveCanvas } from './canvas.js';
import { terrainCanvas } from './ground.js';
import { terrainZ } from '../world/elevation.js';
import { mountain } from '../world/map.js';
import { faceCover, hasFace, paintFace, warmFace } from './ridgeArt.js';
import { cutaways } from './ridgeDepth.js';

const SCALE = 0.5; // baked at half size
let sprite = null;
function makeMountain() {
  const { w, h } = mountain,
    c = terrainCanvas(w * SCALE, (h + 90) * SCALE),
    g = c.getContext('2d');
  g.scale(SCALE, SCALE);
  g.translate(w / 2, h);
  const jag = (i, s) => (hash2(i, s) - 0.5) * 2;
  const fill = (points, color) => {
    g.fillStyle = color;
    g.beginPath();
    points.forEach((p, i) => (i ? g.lineTo(...p) : g.moveTo(...p)));
    g.closePath();
    g.fill();
  };
  // One summit: a lit west face, a shaded east face, cracks, and a snow cap with a ragged edge.
  const summit = (x, width, height, seed, lit, shade) => {
    const steps = 12,
      snow = 6,
      left = [],
      right = [],
      spine = [];
    for (let i = 0; i <= steps; i++) {
      const k = i / steps,
        y = -height * (1 - k),
        half = (width / 2) * Math.pow(k, 0.92),
        rough = i % steps ? 24 : 0;
      left.push([x - half + jag(i, seed) * rough, y]);
      right.push([x + half + jag(i, seed + 5) * rough, y]);
      spine.push([x + jag(i, seed + 9) * 30 * k + width * 0.07 * k, y]);
    }
    const ragged = (from, to) =>
      Array.from({ length: 6 }, (_, i) => [
        from[0] + ((to[0] - from[0]) * i) / 5,
        from[1] + (i % 2 ? height * 0.075 : -height * 0.02),
      ]);
    fill([...left, ...[...right].reverse()], shade);
    fill([...left, ...[...spine].reverse()], lit);
    g.lineWidth = 3;
    for (let i = 2; i < steps; i++) {
      g.strokeStyle = i % 2 ? '#55617c66' : '#e9effa55';
      g.beginPath();
      g.moveTo(...spine[i]);
      g.lineTo(spine[i][0] + (i % 2 ? 1 : -1) * width * 0.13, spine[i][1] + height * 0.11);
      g.stroke();
    }
    fill([...left.slice(0, snow), ...ragged(left[snow], spine[snow]), ...spine.slice(0, snow).reverse()], '#fbfdff');
    fill([...spine.slice(0, snow), ...ragged(spine[snow], right[snow]), ...right.slice(0, snow).reverse()], '#cfdcf0');
  };
  g.fillStyle = '#5f6c8855';
  g.beginPath();
  g.ellipse(30, -6, w * 0.47, 74, 0, 0, 6.283);
  g.fill();
  summit(-w * 0.27, w * 0.42, h * 0.6, 3, '#8e9ab3', '#67738f');
  summit(w * 0.29, w * 0.4, h * 0.52, 21, '#8793ad', '#616d89');
  summit(0, w * 0.62, h * 0.97, 11, '#98a4bd', '#6d7995');
  summit(-w * 0.14, w * 0.3, h * 0.36, 33, '#a3aec5', '#76829d');
  summit(w * 0.17, w * 0.28, h * 0.3, 41, '#9ca8c0', '#707c98');
  // Snowdrifts and snow-covered pines at the foot.
  for (let i = 0; i < 26; i++) {
    const x = (hash2(i, 61) - 0.5) * w * 0.88;
    g.fillStyle = i % 3 ? '#f3f7fd' : '#dfe8f5';
    g.beginPath();
    g.ellipse(x, -8 + hash2(i, 67) * 26, 46 + hash2(i, 71) * 45, 15 + hash2(i, 73) * 12, 0, 0, 6.283);
    g.fill();
  }
  for (let i = 0; i < 22; i++) {
    const x = (hash2(i, 81) - 0.5) * w * 0.9,
      y = 4 + hash2(i, 83) * 34,
      s = 0.8 + hash2(i, 87) * 0.7;
    g.fillStyle = '#3a3038';
    g.fillRect(x - 3 * s, y - 14 * s, 6 * s, 14 * s);
    for (let k = 0; k < 3; k++) {
      const top = y - (34 + k * 22) * s,
        half = (27 - k * 6) * s;
      fill(
        [
          [x, top - 18 * s],
          [x + half, top + 22 * s],
          [x - half, top + 22 * s],
        ],
        '#2f4a52',
      );
      fill(
        [
          [x, top - 20 * s],
          [x + half * 0.7, top + 10 * s],
          [x, top + 5 * s],
          [x - half * 0.7, top + 10 * s],
        ],
        '#f5f9ff',
      );
    }
  }
  return c;
}
// ---- Whoever is behind the mountain is seen through it, as behind the ranges (render/ridgeDepth.js): a soft round window
// around every player and creature that the picture covers and that is north of its foot. The mountain is painted on the
// ground, so before this a hero who flew over it hung in front of its face.
const FOOT = 22, // its solid boxes begin this far above its y (world/map.js): south of that one stands in front of it
  BASE = 54, // the painted face reaches this far below its y,
  RISE = 64; // and this much higher than its h
let buffer = null;
function windows() {
  const { x, y, w, h } = mountain,
    top = y + BASE - h - RISE,
    list = [];
  for (const a of cutaways()) {
    const behind = (y - FOOT - a.y) / 55;
    if (behind <= 0 || Math.abs(a.x - x) > w / 2 + a.radius) continue;
    // The ground is draped over the hills after it is painted: find the point of it that ends up behind the body.
    let v = a.ground - 14 + terrainZ(a.x, a.y);
    for (let k = 0; k < 3; k++) v = a.ground - 14 + terrainZ(a.x, v);
    const cover = faceCover('horn', (a.x - x) / w + 0.5, (v - top) / (h + RISE)),
      strength = Math.min(1, behind) * Math.min(1, Math.max(0, (cover - 0.3) / 0.45));
    if (strength > 0.01) list.push({ x: a.x, y: v, r: a.radius, strength });
  }
  return list;
}
// The squares around the windows, joined where they overlap: each is painted from a small buffer with its holes, and
// the rest of the mountain straight from its plate as always (a buffer for all of it would be four million pixels).
// Their edges lie on whole pixels of the sheet, so the cut in the mountain and the patch in it meet without a seam
// (two soft edges side by side showed as a line, and a patch laid over the edge darkened the mountain's soft shadow).
function patches(list) {
  const m = ctx.getTransform(),
    px = (v, grow) => (Math[grow > 0 ? 'ceil' : 'floor'](v * m.a + m.e) - m.e) / m.a,
    py = (v, grow) => (Math[grow > 0 ? 'ceil' : 'floor'](v * m.d + m.f) - m.f) / m.d;
  const rects = list.map((q) => ({ x: px(q.x - q.r, -1), y: py(q.y - q.r, -1), x2: px(q.x + q.r, 1), y2: py(q.y + q.r, 1) }));
  for (let joined = true; joined;) {
    joined = false;
    for (let i = 0; i < rects.length && !joined; i++)
      for (let j = i + 1; j < rects.length; j++) {
        const a = rects[i],
          b = rects[j];
        if (a.x >= b.x2 || b.x >= a.x2 || a.y >= b.y2 || b.y >= a.y2) continue;
        Object.assign(a, { x: Math.min(a.x, b.x), y: Math.min(a.y, b.y), x2: Math.max(a.x2, b.x2), y2: Math.max(a.y2, b.y2) });
        rects.splice(j, 1);
        joined = true;
        break;
      }
  }
  return rects;
}
function paintOpened(list) {
  const { x, y, w, h } = mountain,
    rects = patches(list);
  ctx.save();
  ctx.beginPath();
  ctx.rect(x - w, y - h - 500, w * 2, h + 1000);
  for (const r of rects) ctx.rect(r.x, r.y, r.x2 - r.x, r.y2 - r.y);
  ctx.clip('evenodd');
  paintFace(ctx, 'horn', x, y + BASE, w, h + RISE);
  ctx.restore();
  for (const r of rects) {
    const rw = r.x2 - r.x,
      rh = r.y2 - r.y,
      bw = Math.ceil(rw) + 1,
      bh = Math.ceil(rh) + 1;
    if (!buffer || buffer.width < bw || buffer.height < bh)
      buffer = liveCanvas(Math.max(bw, buffer?.width || 0), Math.max(bh, buffer?.height || 0));
    const g = buffer.getContext('2d');
    g.clearRect(0, 0, bw, bh);
    g.save();
    g.translate(-r.x, -r.y);
    g.save();
    paintFace(g, 'horn', x, y + BASE, w, h + RISE);
    g.restore();
    g.globalCompositeOperation = 'destination-out';
    for (const q of list) {
      if (q.x + q.r < r.x || q.x - q.r > r.x2 || q.y + q.r < r.y || q.y - q.r > r.y2) continue;
      g.globalAlpha = q.strength;
      const hole = g.createRadialGradient(q.x, q.y, q.r * 0.36, q.x, q.y, q.r);
      hole.addColorStop(0, '#000');
      hole.addColorStop(0.44, '#000b');
      hole.addColorStop(1, '#0000');
      g.fillStyle = hole;
      g.fillRect(q.x - q.r, q.y - q.r, q.r * 2, q.r * 2);
    }
    g.restore();
    ctx.drawImage(buffer, 0, 0, rw, rh, r.x, r.y, rw, rh);
  }
}
export function drawMountain() {
  const { x, y, w, h, name } = mountain;
  if (Math.abs(x - (cam.x + W / 2)) <= (w + W) / 2 + 880 && y + 1000 >= cam.y && y - h < cam.y + H + 880)
    warmFace('horn');
  if (x + w / 2 < cam.x || x - w / 2 > cam.x + W || y + 120 < cam.y || y - h > cam.y + H) return;
  if (hasFace('horn')) {
    const list = windows();
    ctx.save();
    if (list.length) paintOpened(list);
    else paintFace(ctx, 'horn', x, y + BASE, w, h + RISE);
    ctx.restore();
  } else {
    sprite ??= makeMountain();
    ctx.drawImage(sprite, x - w / 2, y - h, w, h + 90);
  }
  ctx.save();
  ctx.textAlign = 'center';
  ctx.font = 'bold 20px Georgia';
  ctx.fillStyle = '#3d4964';
  ctx.fillText(name, x, y + 108);
  ctx.restore();
}
