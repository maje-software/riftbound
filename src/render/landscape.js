// Painted landscape atlases, ground detail and animated lights. All variation is anchored in world space.
import { boulder } from './heath.js';
import { paintCrown } from './pines.js';
import { atSea, districtAt } from '../world/relief.js';
import { ctx } from './canvas.js';
import { player, state } from '../core/state.js';
import { hash2 } from '../core/math.js';
import { regionAt } from '../world/regions.js';
import { obstacles } from '../world/map.js';
import { worldBloodAmount } from '../encounters/blood.js';

const cuts = [
  [12, 0, 395, 408],
  [438, 0, 378, 408],
  [864, 0, 380, 408],
  [2, 418, 414, 406],
  [420, 417, 414, 408],
  [839, 417, 414, 408],
  [2, 842, 410, 408],
  [423, 841, 408, 410],
  [839, 841, 414, 410],
  [12, 0, 400, 371],
  [440, 38, 384, 308],
  [855, 38, 383, 329],
  [0, 399, 416, 393],
  [421, 350, 415, 435],
  [842, 389, 412, 410],
  [6, 825, 410, 422],
  [421, 787, 415, 459],
  [840, 837, 414, 410],
];
export let realmReady = false;
const sprites = [];
let detail, detailTile;
const patterns = new WeakMap(); // context -> the ground detail pattern made for it
function surface(w, h) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return c;
}
async function load(name) {
  const img = new Image();
  img.src = globalThis.__riftArt?.[name] || './art/' + name + '.webp';
  await img.decode();
  return img;
}
async function atlas(name, first) {
  const source = await load(name);
  for (let i = first; i < first + 9; i++) {
    const [x, y, w, h] = cuts[i],
      c = surface(w, h);
    c.getContext('2d').drawImage(source, x, y, w, h, 0, 0, w, h);
    sprites[i] = c;
  }
  if (name === 'realm') realmReady = true;
}
async function weave() {
  const source = await load('meadow'),
    n = 640,
    tile = surface(n, n),
    g = tile.getContext('2d');
  g.drawImage(source, 0, 0, n, n);
  // Encode highlights and shadows as a translucent veil so the map's rivers, trails and biome colours survive.
  const pixels = g.getImageData(0, 0, n, n),
    d = pixels.data;
  for (let i = 0; i < d.length; i += 4) {
    const v = d[i] * 0.32 + d[i + 1] * 0.58 + d[i + 2] * 0.1 - 92;
    d[i] = v > 0 ? 220 : 9;
    d[i + 1] = v > 0 ? 222 : 16;
    d[i + 2] = v > 0 ? 150 : 29;
    d[i + 3] = Math.min(135, Math.abs(v) * (v > 0 ? 1.92 : 3));
  }
  g.putImageData(pixels, 0, 0);
  const c = surface(n * 2, n * 2),
    out = c.getContext('2d');
  for (const a of [1, -1])
    for (const b of [1, -1]) {
      out.setTransform(a, 0, 0, b, a < 0 ? n * 2 : 0, b < 0 ? n * 2 : 0);
      out.drawImage(tile, 0, 0);
    }
  detailTile = c;
  detail = ctx.createPattern(c, 'repeat');
}
export function setupLandscape() {
  // Let asset decoding overlap the initial map bake. The vector scenery is also an offline fallback.
  return Promise.allSettled([atlas('grove', 0), atlas('realm', 9), weave()]);
}
export function stamp(g, id, x, y, w, h) {
  if (!sprites[id]) return false;
  g.drawImage(sprites[id], x - w / 2, y - h, w, h);
  return true;
}
// A soft round light: one 96 × 96 tile per colour ('#rrggbb'), painted once and kept. Every colour must stay cached: a
// tile made per call is a new canvas and a new GPU texture, and with hundreds of glows a frame (the Mycelium's mushrooms,
// Ashfall's embers) that once dropped the game to 20 fps. The cap only stops colours made on the fly from piling up.
const halos = new Map(),
  HALOS = 256;
export function glow(x, y, r, c, alpha = 1) {
  let tile = halos.get(c);
  if (!tile) {
    tile = surface(96, 96);
    const g = tile.getContext('2d'),
      gr = g.createRadialGradient(48, 48, 0, 48, 48, 48);
    gr.addColorStop(0, c);
    gr.addColorStop(0.34, c + '72');
    gr.addColorStop(1, c + '00');
    g.fillStyle = gr;
    g.fillRect(0, 0, 96, 96);
    if (halos.size >= HALOS) halos.delete(halos.keys().next().value);
    halos.set(c, tile);
  }
  const a = ctx.globalAlpha;
  ctx.globalAlpha = a * alpha;
  ctx.drawImage(tile, x - r, y - r, 2 * r, 2 * r);
  ctx.globalAlpha = a;
}
export function shade(x, y, w, h, g = ctx) {
  g.fillStyle = '#09101b48';
  g.beginPath();
  g.ellipse(x + w * 0.14, y, w, h, -0.12, 0, 6.284);
  g.fill();
  g.fillStyle = '#080c1570';
  g.beginPath();
  g.ellipse(x, y, w * 0.62, h * 0.65, 0, 0, 6.284);
  g.fill();
}
// The detail veil and the rocks over the ground. g: the context to paint into (render/ground.js paints it into its cache).
export function groundCover(x, y, w, h, g = ctx) {
  let pattern = g === ctx ? detail : patterns.get(g);
  if (!pattern && detailTile) patterns.set(g, (pattern = g.createPattern(detailTile, 'repeat')));
  if (pattern) {
    g.fillStyle = pattern;
    g.fillRect(x, y, w, h);
  }
  if (!sprites[6] || worldBloodAmount() > 0.7) return;
  // Small details get full screen resolution, rather than the 8 world units per pixel of the biome sheet.
  for (const o of obstacles) {
    if (o.x < x - 55 || o.x > x + w + 55 || o.y < y - 55 || o.y > y + h + 65) continue;
    const r = o.r;
    shade(o.x, o.y + 3, r * 1.12, r * 0.5, g);
    const n = hash2(o.x, o.y),
      reg = regionAt(o.x, o.y).id;
    if (reg === 'forest' && n < 0.18) stamp(g, 6, o.x, o.y + r * 0.5, r * 2.15, r * 1.72);
    else boulder(g, o.x, o.y, r, reg, n);
  }
}
// Changes when groundCover() would paint something different (the art arrived, the blood took the rocks): repaint caches.
export const coverState = () => (detailTile ? 1 : 0) + (sprites[6] ? 2 : 0) + (worldBloodAmount() > 0.7 ? 4 : 0);
const types = {
  plains: [0, 0, 3, 0, 1, 3],
  forest: [1, 1, 2, 1, 4, 0],
  shadow: [2, 4, 5, 5, 4, 2],
  pale: [2, 2, 1, 2, 5, 1],
  march: [5, 5, 4, 5, 2, 5],
  abyss: [5, 2, 5, 4, 5, 5],
  spore: [4, 4, 1, 4, 2, 4],
  isle: [3, 1, 3, 0, 1, 3],
  ashfall: [8, 8, 5, 8, 8, 8],
  cairn: [2, 0, 2, 3, 0, 2],
  glade: [9, 9, 1, 9, 0, 9],
  claw: [7, 7, 7, 3, 7, 7],
};
// crown: which crown to paint (render/pines.js), instead of the biome's choice.
export function canopy(o, scale, biome, crown) {
  if (atSea(o.x, o.y)) return true;
  const { x, y } = o,
    seed = hash2(Math.floor(x), Math.floor(y)),
    t = state.time,
    kind = biome || regionAt(x, y).id;
  const id = (types[kind] || types.forest)[Math.floor(seed * 6) % 6];
  const h = (132 + seed * 58) * scale,
    w = h * (id <= 2 ? 0.64 + seed * 0.13 : 1);
  const wind = Math.sin(t * 1.4 + x * 0.02 + y * 0.003) + 0.5 * Math.sin(t * 2.45 + x * 0.01);
  shade(x, y, w * 0.53, w * 0.16);
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(wind * 0.016);
  if (seed > 0.53) ctx.scale(-1, 1);
  if (Math.abs(x - player.x) < w * 0.5 && y - player.y > 12 && y - player.y < h) ctx.globalAlpha *= 0.4;
  const area = districtAt(x, y);
  const own = localCrown(area?.id, kind, id, hash2(Math.floor(y) + 31, Math.floor(x) - 28));
  paintCrown(ctx, crown ?? own, seed, h);
  ctx.restore();
  if (seed < 0.36 && ['plains', 'forest', 'glade', 'isle', 'claw'].includes(kind)) {
    const d = scale * (14 + seed * 30);
    stamp(ctx, seed < 0.14 ? 8 : 7, x - w * 0.19, y + 9, d * 1.25, d);
  }
  if (id === 4 || seed < 0.26) {
    const k = (t * 0.21 + seed * 13) % 1,
      px = x + Math.cos(t * 1.8 + y) * w * 0.35,
      py = y - 8 - k * h * 0.64;
    glow(px, py, 10, id === 4 ? '#6efbff' : '#fff46b', 0.64 * Math.sin(k * 3.14));
    ctx.fillStyle = '#fff7aa';
    ctx.fillRect(px, py, 2, 2);
  }
  return true;
}
export function building(g, b, side, n) {
  if (!sprites[12] || !['house', 'inn', 'smithy', 'keep', 'alchemist'].includes(b.kind)) return false;
  const moon = side === 'moon',
    keep = b.kind === 'keep';
  const id = keep
    ? moon
      ? 16
      : 13
    : moon
      ? b.kind === 'alchemist' || (b.kind === 'house' && n % 3 === 0)
        ? 15
        : 17
      : b.kind === 'smithy' || (b.kind === 'house' && n % 4 === 0)
        ? 14
        : 12;
  g.save();
  g.fillStyle = '#150c2099';
  g.beginPath();
  g.ellipse(6, 0, b.w * 0.55, 14, 0, 0, 6.29);
  g.fill();
  if (!b.sign && n % 2) g.scale(-1, 1);
  stamp(g, id, 0, 5, b.w, b.h + 5);
  g.restore();
  return true;
}
export function motes(x, y, c, n, r) {
  for (let i = 0; i < n; i++) {
    const p = (state.time * 0.52 + i * 0.381) % 1,
      a = i * 2.4 + p;
    const px = x + r * Math.cos(a),
      py = y + r * 0.43 * Math.sin(a) - p * 55;
    ctx.save();
    ctx.globalAlpha *= Math.sin(p * Math.PI);
    glow(px, py, 7, c, 0.8);
    ctx.fillStyle = '#fff6c6';
    ctx.fillRect(px - 1, py - 1, 1.8, 2.5);
    ctx.restore();
  }
}
export function plaque(text, x, y, color = '#ffe6a4') {
  ctx.save();
  ctx.textAlign = 'center';
  ctx.font = '700 13px Barlow, sans-serif';
  ctx.textBaseline = 'middle';
  const w = ctx.measureText(text).width + 18;
  ctx.fillStyle = '#090d18df';
  ctx.strokeStyle = '#c698637d';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.roundRect(x - w / 2, y - 10, w, 20, 3);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = color;
  ctx.fillText(text, x, y);
  ctx.restore();
}
export function wagon(n) {
  if (!sprites[9]) return false;
  const t = state.time;
  shade(0, 6, 53, 16);
  stamp(ctx, 9, -10, 6, 102, 94);
  for (const x of [-54, 31]) glow(x, -34, 20 + 3 * Math.sin(t * 5), '#ffaf32', 0.64);
  plaque(n.name + '  ·  TRADER', -6, -96);
  return true;
}
export function seal(isHidden) {
  if (!sprites[10]) return false;
  const pulse = 0.5 + 0.5 * Math.sin(state.time * 3);
  shade(0, 17, 61, 22);
  stamp(ctx, 10, 0, 47, 130, 105);
  glow(0, -3, 50, '#ff1a35', 0.12 + 0.2 * pulse);
  motes(0, -4, '#ff1f3b', 11, 34);
  if (isHidden) {
    plaque('BLOOD ALTAR', 0, -67, '#ffaaa1');
  }
  return true;
}
export function waystone(w, lit) {
  if (!sprites[11]) return false;
  const y = -34 + Math.sin(state.time * 2.4) * 4;
  shade(0, 12, 48, 18);
  stamp(ctx, 11, 0, 30, 102, 74);
  if (lit) {
    glow(0, 0, 48, '#40ffdd', 0.4);
    motes(0, 4, '#3affdf', 9, 31);
  }
  if (Math.hypot(player.x - w.x, player.y - w.y) > 61) {
    ctx.save();
    ctx.translate(0, y);
    glow(0, 0, 29, lit ? '#42ffcf' : '#bdd2f2', 0.64);
    for (const sign of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(0, -20);
      ctx.lineTo(11 * sign, 0);
      ctx.lineTo(0, 17);
      ctx.fillStyle = lit ? (sign > 0 ? '#0daeb5' : '#c2fffc') : sign > 0 ? '#8a8a94' : '#ffffff';
      ctx.fill();
    }
    ctx.restore();
  }
  plaque(w.name, 0, 43, lit ? '#a6ffec' : '#fff3de');
  return true;
}
function localCrown(area, kind, id, n) {
  if (area === 'salt' || kind === 'isle') return n < 0.43 ? 12 : n < 0.7 ? 15 : 3;
  if (area === 'fen' || kind === 'claw') return n < 0.27 ? 14 : n < 0.64 ? 19 : 7;
  if (kind === 'march' || kind === 'shadow' || kind === 'abyss') return n < 0.21 ? 11 : n < 0.57 ? 17 : id;
  if (kind === 'pale' || kind === 'cairn') return n < 0.18 ? 13 : n < 0.51 ? 18 : 6;
  if (kind === 'cinder' || kind === 'ashfall') return n < 0.51 ? 8 : n < 0.83 ? 19 : 14;
  if (kind === 'forest' || kind === 'glade' || kind === 'spore') return n < 0.11 ? 10 : n < 0.39 ? 16 : id;
  return n < 0.1 ? 14 : n < 0.49 ? 15 : id;
}
