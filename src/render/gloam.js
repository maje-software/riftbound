// The Gloamspine: angular basalt, pools of ultraviolet light and two lantern roads, painted from the collision traces.
import { ridge, ridgeGlyph, ridgeCount } from './strata.js';
import { spines, passes, crags } from '../world/gloam.js';
import { arch } from '../world/umbrage.js';
import { ctx, cam, W, H } from './canvas.js';
import { SKY } from '../core/constants.js';
import { state } from '../core/state.js';
import { glow, plaque } from './landscape.js';
const ink = '#110f26',
  gold = '#ffca6e',
  tiles = [];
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
// Eighteen painted spires and nine eroded rock forms. Keep the top edge well inside the sprite even on the longest spear.
function tile(n) {
  const canvas = document.createElement('canvas');
  canvas.width = 396;
  canvas.height = 600;
  const g = canvas.getContext('2d');
  g.translate(198, 438);
  g.scale(1.18, 1.18);
  const p = (c, ...q) => shape(g, c, ...q),
    l = (c, w, ...q) => line(g, c, w, ...q);
  let i = 0;
  const rand = () => 0.5 + 0.5 * Math.sin(++i * 2.355 + n * 23.957);
  const [dark, mid, lit, light, fire] = [
    ['#241c3d', '#49345e', '#765281', '#bc89b7', '#d263ee'],
    ['#1b1b3b', '#392d57', '#5e5290', '#9d98cc', '#ab80fa'],
    ['#242241', '#43416c', '#79699d', '#dab1dd', '#ea75cf'],
  ][n % 3];
  const mist = g.createRadialGradient(0, 0, 12, 0, 0, 163);
  mist.addColorStop(0, '#0d0b1df0');
  mist.addColorStop(0.63, '#110a22dc');
  mist.addColorStop(1, '#190a2400');
  g.save();
  g.scale(1, 0.81);
  lake(g, mist, 0, 0, 164, 164);
  g.restore();
  g.lineJoin = 'round';
  g.lineCap = 'round';
  p(ink, -139, 3, -110, -75, -20, -134, 99, -81, 133, 10, 107, 47, 34, 79, -67, 75, -118, 48);
  function stone(x, y, w, h, top, slope, vein) {
    g.save();
    g.translate(x, y);
    g.scale(w / 100, h / 180);
    const d = top,
      t = -184 + rand() * 10,
      s = slope;
    p(
      ink,
      -106,
      -13,
      -83,
      -91,
      -66,
      -102,
      s - d,
      t + 15,
      s + d * 0.6,
      t,
      s + d + 12,
      t + 11,
      73,
      -81,
      79,
      -75,
      110,
      -15,
      62,
      16,
      15,
      32,
      -61,
      16,
    );
    p(
      dark,
      -98,
      -12,
      -79,
      -88,
      -62,
      -99,
      s - d + 3,
      t + 19,
      s + d * 0.6 - 2,
      t + 5,
      s + d + 8,
      t + 15,
      68,
      -77,
      77,
      -71,
      100,
      -17,
      62,
      12,
      16,
      26,
      -60,
      11,
    );
    p(
      mid,
      -98,
      -12,
      -77,
      -86,
      -62,
      -98,
      s - d + 3,
      t + 19,
      s + d * 0.6 - 2,
      t + 5,
      s - 6,
      -116,
      5,
      -87,
      -8,
      -56,
      -9,
      15,
      -61,
      11,
    );
    p(
      lit,
      -98,
      -12,
      -78,
      -86,
      -62,
      -98,
      s - d + 3,
      t + 19,
      s + d * 0.6 - 2,
      t + 5,
      s - 20,
      -118,
      -26,
      -68,
      -41,
      -44,
      -53,
      -6,
      -53,
      -62,
      -64,
      -31,
      -73,
      -37,
    );
    p(light, s - d + 2, t + 19, s + d * 0.6 - 2, t + 5, s + d + 8, t + 15, s + 1, t + 21, s - 17, -132, s - 21, -151, -57, -100);
    p(ink, s + 10, -94, s + 22, -141, 39, -96, 32, -92, 56, -36, 78, -17, 46, -23, 23, -73);
    p(mid, s + 25, -132, 54, -84, 49, -75, 66, -43, 37, -81);
    p(light, -94, -15, -78, -86, -62, -98, -75, -71);
    p(dark, -57, -12, -41, -37, -29, -68, -20, -74, -29, -19, -1, -2, -34, 8);
    if (vein) {
      const side = rand() * 15;
      l('#5b1b73', 9, s - 5, -145, side, -94, -5, -77, 13, -43, 18, -5);
      l(fire, 3, s - 5, -145, side, -94, -5, -77, 13, -43, 18, -5);
      l('#ffdefd', 1.2, side, -94, -5, -77, 12, -45);
      l(fire, 1.9, 9, -57, 29, -63, 39, -48);
    }
    g.restore();
  }
  const tall = 190 + rand() * 109;
  if (n >= 18) {
    g.save();
    g.scale(1.05, 1.46);
    ridge(g, n - 18, [ink, dark, mid, lit, light, fire, '#ffe1ff'], 'gloam', rand, {
      fill: p,
      trail: l,
      oval: (c, x, y, w, h) => lake(g, c, x, y, w, h),
    });
    g.restore();
  } else
    switch (n % 5) {
      case 0:
        stone(-33, 2, 86, tall, 5, -12, true);
        stone(62, 8, 63, 176, 25, 12, false);
        break;
      case 1:
        stone(46, -21, 68, 220, 22, 10, false);
        stone(-30, -4, 89, 174, 50, 6, true);
        break;
      case 2:
        stone(-42, -17, 68, 148, 31, -17, false);
        stone(18, 0, 76, tall, 17, -8, true);
        break;
      case 3:
        stone(5, -4, 108, tall * 0.74, 47, -14, false);
        break;
      default:
        for (const j of [-1, 1, 0]) stone(j * 60, -6, 52, 200 + (j ? rand() * 54 : 99), 10, j * 22, !j);
    }
  for (let k = 0; k < 8; k++) {
    const x = k * 30 - 105,
      y = 61 - 0.0033 * x * x + rand() * 8;
    stone(x, y, 25 + rand() * 14, 42 + rand() * 72, 12 + rand() * 31, rand() * 38 - 19, k === 5 && n % 2);
  }
  // A shelf of talus, black spruce and lavender crystal at the snow line.
  for (let k = 0; k < 29; k++) {
    const a = k * 0.099 + 0.18,
      x = Math.cos(a) * 128,
      y = 81 * Math.sin(a) + rand() * 11,
      w = 4 + rand() * 12;
    lake(g, '#130a23a8', x, y, w * 1.48, w * 0.49);
    p(dark, x - w, y, x - w * 0.4, y - w, x + w * 0.7, y - w * 0.9, x + w, y + 1, x, y + w * 0.2);
    p(mid, x - w, y, x - w * 0.4, y - w, x + w * 0.7, y - w * 0.9, x, y - w * 0.32);
    p(lit, x - w + 1, y, x - w * 0.4, y - w, x + w * 0.5, y - w * 0.9, x - w * 0.5, y - w * 0.55);
  }
  for (let j = 0; j < 5; j++) {
    const x = (n % 2 ? 1 : -1) * (53 + j * 18),
      y = 72 - j * 11 + rand() * 16;
    g.save();
    g.translate(x, y);
    const h = 18 + rand() * 41;
    if (n % 3 === 0) {
      p(ink, -9, 0, -5, -h * 0.87, 5, -h, 11, -h * 0.21, 0, 5);
      p(fire, -6, -3, -4, -h * 0.79, 4, -h * 0.92, 1, -5);
      p('#ffe3ff', -4, -h * 0.79, 4, -h * 0.92, -3, -h * 0.5);
    } else {
      g.scale(h / 65, h / 65);
      l(ink, 6, 0, -1, 0, -37);
      for (let u = 0; u < 3; u++) {
        const w = 16 - u * 3,
          v = -7 - u * 16;
        p(ink, -w, v, 0, v - 34, w, v, 7, v - 4, 0, v + 3, -8, v - 4);
        p(mid, -w + 3, v - 4, 0, v - 34, -2, v - 10);
      }
    }
    g.restore();
  }
  return canvas;
}
// Bodies, map glyphs and flight warnings share the same footprint.
function vista(x, y) {
  return x > cam.x - 290 && x < cam.x + W + 290 && y > cam.y - 220 && y < cam.y + H + 730;
}
const variant = (p) => Math.floor(p.seed * (18 + ridgeCount));
function peak(g, p, y, t, air) {
  const n = variant(p),
    s = p.r / 116;
  tiles[n] ??= tile(n);
  g.drawImage(tiles[n], p.x - 168 * s, y - 371 * s, 336 * s, 508 * s);
  if (Math.sin(p.x * 0.867 + p.y * 0.3) < 0.81) return;
  const u = p.x - 51 * s,
    v = y - (236 + 70 * p.seed) * s + 6 * Math.sin(t * 1.83 + p.x);
  const c = air ? '#80eeff' : '#c965f4';
  glow(u, v, 46, c, 0.56 + 0.24 * Math.cos(t * 2 + p.y));
  shape(g, ink, u - 12, v - 2, u + 5, v - 33, u + 12, v, u - 5, v + 24);
  shape(g, c, u - 9, v - 1, u + 4, v - 26, u + 9, v, u - 5, v + 19);
  shape(g, '#ffe8fe', u - 9, v - 1, u + 4, v - 26, u - 2, v + 4);
  for (let k = 0; k < 3; k++) {
    const a = k * 2.09 + t * 1.05;
    lake(g, '#ffe3ff', u + Math.cos(a) * 19, v + 5 * Math.sin(a), 1.7, 1.7);
  }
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
const rock = (p) => peak(ctx, p, p.y, state.time, false);
const pennants = (q) => markers(ctx, q, state.time);
// Ground scenery stands square on its local elevation. Only the sky version uses the storm layer.
export function groundSpine(add) {
  if (cam.x + W < 21600 || cam.x > 38200 || cam.y + H < 1500 || cam.y > 34000) return;
  for (const p of crags) if (vista(p.x, p.y)) add(p.y, rock, p);
  for (const q of passes) if (vista(q.x, q.y)) add(q.y, pennants, q);
}
export function drawGloam(air = false) {
  const z = air ? SKY : 0;
  if (cam.x + W < 21600 || cam.x > 38200 || cam.y + H < z + 1500 || cam.y > z + 34000) return;
  const t = state.time;
  ctx.save();
  ctx.lineJoin = 'round';
  for (const h of crags) {
    const y = h.y + z;
    if (vista(h.x, y)) peak(ctx, h, y, t, air);
  }
  if (air) {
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
  } else for (const p of passes) if (vista(p.x, p.y)) markers(ctx, p, t);
  ctx.restore();
}
// A continuous inked spine lies under the teeth, with lit western facets. Bake once at terrain-sheet resolution.
export function chartGloam(g) {
  g.save();
  g.lineCap = g.lineJoin = 'round';
  g.beginPath();
  for (const arm of spines) {
    g.moveTo(arm[0].x, arm[0].y);
    for (const p of arm) g.lineTo(p.x, p.y);
  }
  for (const [w, c] of [
    [480, '#21143666'],
    [336, '#140e28'],
    [280, '#312345'],
    [185, '#785887'],
  ]) {
    g.lineWidth = w;
    g.strokeStyle = c;
    g.stroke();
  }
  const chosen = new Set();
  for (const arm of spines) {
    let last;
    for (const q of arm) {
      if (last && Math.hypot(q.x - last.x, q.y - last.y) < 188) continue;
      chosen.add(q);
      last = q;
    }
  }
  for (const q of crags) {
    if (!chosen.has(q)) continue;
    const x = q.x,
      y = q.y + 112,
      r = q.r * 1.49;
    if (variant(q) >= 18) {
      g.save();
      g.translate(x, y);
      g.scale(r / 100, r / 73);
      ridgeGlyph(g, variant(q) - 18, [ink, '#251839', '#38295a', '#756688', '#9781b9', '#cc84ed', '#eedbff']);
      g.restore();
      continue;
    }
    const tip = x + Math.cos(q.x) * r * 0.43,
      top = y - (q.inner ? 1.4 : 1.32 + 0.9 * q.seed) * r;
    const shelf = Math.sin(x * 0.03) > 0.2 ? 60 : 14;
    const shade = q.seed < 0.38 ? '#241e40' : '#38295a';
    shape(
      g,
      ink,
      x - r,
      y - 12,
      x - r * 0.68,
      y - 141,
      tip - 72,
      top + 36,
      tip,
      top - 37,
      tip + shelf,
      top - 42,
      x + r,
      y - 10,
      x,
      y + 35,
    );
    shape(g, shade, x - r + 19, y - 23, tip - 49, top + 43, tip, top - 16, tip + shelf, top - 22, x + r - 21, y - 18, x, y + 14);
    shape(
      g,
      q.seed > 0.45 ? '#9477ac' : '#76698b',
      x - r + 19,
      y - 23,
      tip - 49,
      top + 43,
      tip,
      top - 16,
      x - 8,
      y - 74,
      x - r * 0.52,
      y - 40,
    );
    shape(
      g,
      q.inner ? '#e5a3fd' : '#eedbff',
      tip - 74,
      top + 102,
      tip,
      top - 19,
      tip + shelf,
      top - 22,
      tip + shelf + 14,
      top + 35,
      tip + 6,
      top + 13,
      tip - 17,
      top + 112,
      tip - 35,
      top + 69,
    );
    shape(g, '#65528b', tip + 29, top + 78, x + r - 25, y - 29, x + 52, y - 92);
    if (q.seed < 0.54) {
      shape(g, ink, x - 110, y - 3, x - 68, y - 130, x - 20, y - 166, x + 30, y - 30);
      shape(g, '#a08ebe', x - 110, y - 12, x - 68, y - 119, x - 29, y - 143, x - 74, y - 43);
    } else line(g, '#664a73', 17, x - 58, y - 79, x - 22, y - 144, x - 10, y - 132, x + 7, y - 171);
  }
  g.restore();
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
