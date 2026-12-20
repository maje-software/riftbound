// Painted landscape atlases, ground detail and animated lights. All variation is anchored in world space.
import { structure } from './masonry.js';
import { weather } from './weather.js';
import { boulder } from './heath.js';
import { paintCrown } from './pines.js';
import { atSea, districtAt } from '../world/relief.js';
import { ctx } from './canvas.js';
import { player, state } from '../core/state.js';
import { hash2 } from '../core/math.js';
import { speciesId, spread, outcrop, stoneState, plant } from './silva.js';
import { embankments } from './rivers.js';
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
export function setupLandscape() {
  // Let asset decoding overlap the initial map bake. The vector scenery is also an offline fallback.
  return Promise.allSettled([atlas('grove', 0), atlas('realm', 9)]);
}
export function stamp(g, id, x, y, w, h) {
  if (!sprites[id]) return false;
  g.drawImage(sprites[id], x - w / 2, y - h, w, h);
  return true;
}
// A soft round light: one 96 × 96 tile per CSS colour, painted once and kept. Every colour must stay cached: a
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
    // Apply falloff as a mask. Appending alpha bytes breaks shorthand hit flashes (#fff) and translucent colours.
    gr.addColorStop(0, '#ffffff');
    gr.addColorStop(0.34, '#ffffff72');
    gr.addColorStop(1, '#ffffff00');
    g.fillStyle = gr;
    g.fillRect(0, 0, 96, 96);
    g.globalCompositeOperation = 'source-in';
    g.fillStyle = c;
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
  if (g !== ctx) {
    embankments(g, x, y, w, h);
  }
  if (!sprites[6] || worldBloodAmount() > 0.7) return;
  // Small details get full screen resolution, rather than the 8 world units per pixel of the biome sheet.
  for (const o of obstacles) {
    if (o.x < x - 55 || o.x > x + w + 55 || o.y < y - 55 || o.y > y + h + 65) continue;
    const r = o.r;
    shade(o.x, o.y + 3, r * 1.12, r * 0.5, g);
    const n = hash2(o.x, o.y),
      reg = regionAt(o.x, o.y).id;
    if (outcrop(g, o.x, o.y, r, reg, n)) continue;
    if (reg === 'forest' && n < 0.18) stamp(g, 6, o.x, o.y + r * 0.5, r * 2.15, r * 1.72);
    else boulder(g, o.x, o.y, r, reg, n);
  }
}
// Changes when groundCover() would paint something different (the art arrived, the blood took the rocks): repaint caches.
export const coverState = () => stoneState() + (sprites[6] ? 2 : 0) + (worldBloodAmount() > 0.7 ? 4 : 0);
// Painted shade under foliage, with a soft contact core and scattered flecks below the outer leaves.
const treeShades = [];
function rootedShade(x, y, w, seed) {
  const v = Math.floor(seed * 27) % 4;
  let tile = treeShades[v];
  if (!tile) {
    tile = treeShades[v] = surface(192, 96);
    const g = tile.getContext('2d');
    g.translate(78, 52);
    g.scale(1, 0.51);
    const pool = g.createRadialGradient(0, 0, 0, 0, 0, 76);
    pool.addColorStop(0, '#03071696');
    pool.addColorStop(0.29, '#090c1a65');
    pool.addColorStop(1, '#07132100');
    g.fillStyle = pool;
    g.fillRect(-76, -76, 152, 152);
    for (let j = 0; j < 76; j++) {
      const a = hash2(j, 3 + v) * 6.283,
        r = Math.sqrt(hash2(j, 5 + v)),
        s = 3 + (1 - r) * 25;
      const u = 70 * r * Math.cos(a) + 24,
        offset = 54 * r * Math.sin(a) - 5;
      g.fillStyle = '#0e13271a';
      g.beginPath();
      g.ellipse(u, offset, s, s * 0.68, a, 0, 6.284);
      g.fill();
    }
  }
  ctx.drawImage(tile, x - w * 0.52, y - w * 0.346, w * 1.28, w * 0.64);
}

// Cache the tree species and silhouette identity together. The shadow and the crown share the same model and wind.
const treeInfo = new WeakMap();
export function canopyInfo(o, biome) {
  const old = treeInfo.get(o);
  if (old && old.biome === biome) return old;
  const { x, y } = o;
  const seed = hash2(Math.floor(x), Math.floor(y));
  const kind = o.biome || biome || regionAt(x, y).id;
  const area = districtAt(x, y)?.id;
  const roll = hash2(Math.floor(y) + 31, Math.floor(x) - 28);
  const variety = speciesId(kind, area, o.crown, roll);
  const info = { seed, kind, area, variety, roll, biome };
  treeInfo.set(o, info);
  return info;
}
export function canopyWind(x, y, t) {
  const gust = weather.rain + weather.blizzard * 1.6 + weather.dust * 0.6;
  const wind = Math.sin(t * 1.4 + x * 0.02 + y * 0.003) + 0.5 * Math.sin(t * 2.45 + x * 0.01);
  return wind * (0.013 + 0.011 * gust) - 0.014 * gust;
}
// Sway pivots around a rooted trunk. Airborne litter follows wind across the foot of the tree.
const litter = {
  plains: '#f5d97c',
  glade: '#bdd484',
  forest: '#91baa6',
  isle: '#fadb8d',
  claw: '#eb8b51',
  shadow: '#c39fde',
  ashfall: '#ff8c45',
  cinder: '#ff7e37',
  pale: '#f0fcff',
  abyss: '#ff7192',
  cairn: '#c1daeb',
  spore: '#9cfcd7',
};
export function canopy(o, scale, biome, crown, corruption = 0) {
  const { x, y } = o;
  if (atSea(x, y)) return true;
  const info = canopyInfo(o, biome),
    { seed, kind, roll, area } = info;
  const variety = crown === undefined || crown === o.crown ? info.variety : speciesId(kind, area, crown, roll);
  const t = state.time,
    sway = canopyWind(x, y, t);
  const h = (132 + seed * 58) * scale,
    w = spread(variety, h);
  rootedShade(x, y, w * 0.91, seed);
  ctx.save();
  ctx.translate(x, y);
  ctx.transform(1, 0, -sway, 1, 0, 0);
  if (seed > 0.53) ctx.scale(-1, 1);
  const dx = Math.abs(player.x - x),
    dy = y - player.y;
  if (dx < w * 0.58 && dy > 0 && dy < h) {
    const coverage = Math.min(1, dy / 14, (h - dy) / 21, (w * 0.58 - dx) / 22);
    ctx.globalAlpha *= 1 - 0.67 * coverage;
  }
  if (corruption < 1) {
    const opacity = ctx.globalAlpha;
    ctx.globalAlpha *= 1 - corruption;
    paintCrown(ctx, variety, seed, h);
    ctx.globalAlpha = opacity;
  }
  if (corruption > 0) {
    ctx.globalAlpha *= corruption;
    const scar = speciesId('abyss', null, roll < 0.62 ? 17 : 5, 0.4);
    paintCrown(ctx, scar, seed, h);
  }
  ctx.restore();
  if (seed < 0.22 && (kind === 'forest' || kind === 'plains' || kind === 'glade')) {
    const d = scale * (21 + seed * 40);
    plant(ctx, kind === 'plains' ? 'briar0' : 'marsh0', x - w * 0.15, y + 6, d);
  }
  const color = litter[kind];
  if (!color || (seed > 0.39 && kind !== 'spore')) return true;
  const rises = kind === 'spore' || kind === 'shadow' || kind === 'ashfall' || kind === 'cinder';
  const k = (t * (0.19 + 0.083 * roll) + seed * 13) % 1;
  const px = x + w * (0.29 * Math.cos(6.28 * k + x) + sway * 2 + 0.21 * (k - 0.5));
  const py = y - 8 - (rises ? k : 1 - k) * h * 0.73;
  const alpha = ctx.globalAlpha;
  ctx.globalAlpha *= 0.84 * Math.sin(k * Math.PI);
  if (rises) glow(px, py, 8, color, 0.44);
  ctx.fillStyle = color;
  ctx.fillRect(px, py, rises ? 1.9 : 1.7 + 1.6 * Math.sin(k * 20), rises ? 1.9 : 1.46);
  ctx.globalAlpha = alpha;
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
  if (!structure(ctx, 'cart', -10, 6, 117, 91)) stamp(ctx, 9, -10, 6, 102, 94);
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
  if (!structure(ctx, 'beacon', 0, 2, 95, 71)) stamp(ctx, 11, 0, 30, 102, 74);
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
