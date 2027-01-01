// Painted landscape atlases, ground detail and animated lights. All variation is anchored in world space.
import { taken } from '../world/earthworks.js';
import { weather } from './weather.js';
import { boulder } from './heath.js';
import { paintCrown } from './pines.js';
import { graftAt, paintGraft } from './riftGrafts.js';
import { atSea, districtAt } from '../world/relief.js';
import { ctx, stillCanvas } from './canvas.js';
import { player, state } from '../core/state.js';
import { hash2, terrainNoise, terrainHash } from '../core/math.js';
import { inWater } from '../world/rivers.js';
import { embankments } from './rivers.js';
import { regionAt } from '../world/regions.js';
import { terrainZ } from '../world/elevation.js';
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
const surface = stillCanvas;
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
// Small transparent washes with broken edges. Each biome has its own shadows, highlights and accents.
const pigments = {
  plains: ['#234520', '#d2e974', '#fff2a0'],
  forest: ['#092b35', '#76b988', '#b2efff'],
  glade: ['#1d2719', '#a9ce5a', '#d1e99b'],
  isle: ['#385a2b', '#e2ef83', '#fffacd'],
  cairn: ['#2d2933', '#c9be84', '#f5a4e2'],
  claw: ['#5e291b', '#f9ba4c', '#ffe17e'],
  spore: ['#011f2c', '#57cba9', '#79fff3'],
  shadow: ['#09051d', '#665386', '#c288ff'],
  march: ['#0e1921', '#8ca99a', '#bbfff5'],
  glass: ['#522f47', '#f4b76a', '#fff5cb'],
  pale: ['#688fb9', '#ffffff', '#ffffff'],
  abyss: ['#130827', '#815677', '#fa918f'],
  ashfall: ['#1d1825', '#aea398', '#ffb05c'],
  cinder: ['#180e1a', '#bb5239', '#ff9841'],
};
const patches = new Map();
function brushPatch(kind, variant) {
  const key = kind + variant;
  if (patches.has(key)) return patches.get(key);
  const tile = surface(156, 108),
    g = tile.getContext('2d');
  patches.set(key, tile);
  const [shade, light, bloom] = pigments[kind] || pigments.plains;
  let i = 1;
  const next = () => terrainHash(++i, variant, 1867);
  const snow = kind === 'pale',
    rock = ['glass', 'ashfall', 'abyss', 'cinder', 'march', 'shadow'].includes(kind);
  const lean = next() - 0.38;
  g.translate(78, 54);
  // Baking opacity into the brush lets the cache copy it at native size, even in software rendering.
  g.globalAlpha = (snow ? 0.53 : 0.73) * (0.83 + 0.34 * next());
  function slash(x, y, w, h, k, color) {
    g.fillStyle = color;
    g.beginPath();
    g.moveTo(x - w, y);
    g.quadraticCurveTo(x - w, y - h * 0.64, x + k, y - h);
    g.quadraticCurveTo(x + 1, y - h * 0.4, x + w, y);
    g.fill();
  }
  // Wind drifts, fault lines and grassy hummocks all cast their shadow on the lower edge.
  for (let j = 0; j < 6; j++) {
    const x = (next() - 0.5) * 70,
      y = (next() - 0.5) * 45,
      w = 10 + next() * 26,
      h = w * (snow ? 0.22 : 0.38);
    const shadow = next() < 0.54;
    g.fillStyle = shadow ? shade + '1f' : light + '19';
    g.beginPath();
    g.ellipse(x, y, w, h, -0.42 + next() * 0.6, 0, 6.284);
    g.fill();
    if (snow) {
      slash(x, y - 2, w, h, -w * 0.66, light + '54');
      slash(x + w * 0.3, y - 1, w * 0.65, h * 0.54, -w * 0.1, light + '72');
    } else if (rock) {
      g.fillStyle = shade + '65';
      g.beginPath();
      g.moveTo(x - w, y);
      g.lineTo(x, y + h * 0.44);
      g.lineTo(x + w, y - h * 0.47);
      g.lineTo(x, y + h * 0.68);
      g.fill();
      slash(x, y + h * 0.33, w * 0.84, h * 0.2, -w * 0.95, light + '36');
    }
  }
  for (let j = 0; j < 71; j++) {
    const x = (next() + next() - 1) * 65,
      y = (next() + next() - 1) * 41,
      h = (3 + next() * 10) * (j < 23 ? 1 : 0.6),
      tint = next() > 0.53 ? light : shade;
    if (snow || rock || j > 51) {
      const w = h * (snow ? 1.45 : 0.68);
      slash(x, y, w, h * 0.37, -w * 0.76, tint + '60');
      if (j < 8) slash(x - 1, y - h * 0.12, w * 0.8, h * 0.31, -w * 0.65, light + '73');
    } else {
      slash(x + 2, y + 1, h * 0.73, h * 0.3, h * 0.83, shade + '63');
      for (let n = -1; n <= 1; n++) {
        const len = h * (0.67 + next() * 0.6);
        slash(x + n * h * 0.1, y, h * 0.21, len, (n * 0.62 + lean) * len, tint + (n === 0 ? 'a5' : '6d'));
      }
      slash(x - 1, y - 1, h * 0.1, h * 0.81, h * (lean - 0.43), light + '8c');
    }
    if (variant === 2 && j % 4 === 0) {
      slash(x, y, h * 0.25, h * 0.48, -h * 0.13, bloom + 'ed');
      slash(x + 3, y + 1, h * 0.17, h * 0.31, h * 0.16, bloom + 'ca');
    }
  }
  return tile;
}
// Scatter only when rebuilding the ground cache. World-space sampling keeps patches fixed under scrolling and zoom.
function groundBrush(g, x, y, w, h) {
  g.save();
  const pitch = 88;
  g.imageSmoothingEnabled = false;
  for (let j = Math.floor((y - 90) / pitch); j * pitch < y + h + 90; j++)
    for (let i = Math.floor((x - 120) / pitch); i * pitch < x + w + 120; i++) {
      const u = (i + terrainHash(i, j, 225)) * pitch,
        v = (j + terrainHash(i, j, 714)) * pitch;
      const density = terrainNoise(u + v * 0.63, v, 160, 1488);
      if (terrainHash(i, j, 36) > 0.59 + density * 0.78 || inWater(u, v, 45)) continue;
      const style = regionAt(u, v).id;
      const tile = brushPatch(style, Math.floor(terrainHash(i, j, 158) * 9));
      g.drawImage(tile, Math.round(u) - 78, Math.round(v) - 54);
    }
  g.restore();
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
// The shadow under whatever stands on the ground, w to the sides and h up and down. Up to 60 wide it is one picture, stretched.
let blot;
function shadow(g, x, y, w, h) {
  g.fillStyle = '#09101b48';
  g.beginPath();
  g.ellipse(x + w * 0.14, y, w, h, -0.12, 0, 6.284);
  g.fill();
  g.fillStyle = '#080c1570';
  g.beginPath();
  g.ellipse(x, y, w * 0.62, h * 0.65, 0, 0, 6.284);
  g.fill();
}
export function shade(x, y, w, h, g = ctx) {
  if (w > 60) return shadow(g, x, y, w, h);
  if (!blot) {
    blot = stillCanvas(140, 56);
    shadow(blot.getContext('2d'), 60, 28, 64, 24);
  }
  g.drawImage(blot, x - (60 / 64) * w, y - (28 / 24) * h, (140 / 64) * w, (56 / 24) * h);
}
// Brush and banks, for the caches of the ground (render/ground.js). Nothing here may change while playing.
export function groundCover(x,y,w,h,g){
  groundBrush(g,x,y,w,h);
  embankments(g,x,y,w,h);
}
// Soil follows the hill. A rock touches it at one point and retains its outline.
const outcrops=new Map();
const settled = new WeakMap(); // rock -> what never changes about it, worked out when it is first drawn
function settle(o) {
  const spot = { py: o.y - terrainZ(o.x, o.y), n: hash2(o.x, o.y), region: regionAt(o.x, o.y).id };
  settled.set(o, spot);
  return spot;
}
let indexed=0;
const cell=(x,y)=>x*4096+y;
export function drawOutcrops(x,y,w,h){
  if(worldBloodAmount()>.7)return;
  if(indexed!==obstacles.length){
    indexed=obstacles.length;
    outcrops.clear();
    for(const o of obstacles){
      const k=cell(Math.floor(o.x/512),Math.floor(o.y/512));
      if(!outcrops.has(k))outcrops.set(k,[]);
      outcrops.get(k).push(o);
    }
  }
  for(let j=Math.floor((y-110)/512);j<=Math.floor((y+h+400)/512);j++)
    for(let i=Math.floor((x-110)/512);i<=Math.floor((x+w+110)/512);i++){
      for(const o of outcrops.get(cell(i,j))||[]){
        if(o.hidden||taken(o.rockId)||o.x<x-100||o.x>x+w+100||o.y<y-100||o.y>y+h+400)continue;
        const r = o.r,
          { py, n, region } = settled.get(o) || settle(o);
        shade(o.x,py+3,r*1.12,r*.5);
        if(sprites[6]&&region==='forest'&&n<.18)stamp(ctx,6,o.x,py+r*.5,r*2.15,r*1.72);
        else boulder(ctx,o.x,py,r,region,n);
      }
    }
}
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

const LEAFY = new Set(['plains', 'forest', 'glade', 'isle', 'claw']); // where bushes grow at the foot of a tree
// Cache the tree species and silhouette identity together. The shadow and the crown share the same model and wind.
const treeInfo = new WeakMap();
// Balance neighbouring trunks once in generation order. Both the midday shadow and the
// animated crown use this choice. No new draws from the map's random stream.
const picked=new WeakMap();
export function arrangeCanopies(trees){
  const buckets=new Map();
  for(const o of trees){
    const {x,y}=o;
    const cx=Math.floor(x/340),cy=Math.floor(y/340);
    const info=canopyInfo(o),local=districtAt(x,y)?.id;
    const choices=[o.crown??info.variant];
    for(let j=0;j<8;j++){
      const id=(types[info.kind]||types.forest)[j%6];
      const v=localCrown(local,info.kind,id,((j+.5)/8+info.seed)%1);
      if(!choices.includes(v))choices.push(v);
    }
    const scores=choices.map(()=>340*340);
    for(let i=cx-1;i<=cx+1;i++)for(let j=cy-1;j<=cy+1;j++){
      for(const prev of buckets.get(cell(i,j))||[]){
        const n=choices.indexOf(picked.get(prev));
        if(n>=0)scores[n]=Math.min(scores[n],(prev.x-x)**2+(prev.y-y)**2);
      }
    }
    const selected=choices[scores.indexOf(Math.max(...scores))];
    picked.set(o,selected);
    const key=cell(cx,cy);
    if(!buckets.has(key))buckets.set(key,[]);
    buckets.get(key).push(o);
  }
}
export const canopyModel=(tree,fallback)=>picked.get(tree)??fallback;
export function canopyInfo(o, biome) {
  const old = treeInfo.get(o);
  if (old && old.biome === biome) return old;
  const { x, y } = o;
  const seed = hash2(Math.floor(x), Math.floor(y));
  const kind = biome || regionAt(x, y).id;
  const id = (types[kind] || types.forest)[Math.floor(seed * 6) % 6];
  const area = districtAt(x, y);
  const variant = localCrown(area?.id, kind, id, hash2(Math.floor(y) + 31, Math.floor(x) - 28));
  const info = { seed, kind, id, variant, biome, leafy: LEAFY.has(kind) };
  treeInfo.set(o, info);
  return info;
}
export function canopyWind(x, y, t) {
  const gust = weather.rain + weather.blizzard * 1.6 + weather.dust * 0.6;
  const wind = Math.sin(t * 1.4 + x * 0.02 + y * 0.003) + 0.5 * Math.sin(t * 2.45 + x * 0.01);
  return wind * (0.013 + 0.011 * gust) - 0.014 * gust;
}
export function canopy(o, scale, biome, crown) {
  const { x, y } = o;
  if (atSea(x, y)) return;
  const { seed, id, variant, leafy, kind } = canopyInfo(o, biome);
  const t = state.time;
  const h = (132 + seed * 58) * scale,
    w = h * (id <= 2 ? 0.64 + seed * 0.13 : 1);
  rootedShade(x, y, w, seed);
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(canopyWind(x, y, t));
  if (seed > 0.53) ctx.scale(-1, 1);
  if (Math.abs(x - player.x) < w * 0.5 && y - player.y > 12 && y - player.y < h) ctx.globalAlpha *= 0.4;
  const graft = graftAt(o, kind, seed);
  if (graft === undefined) paintCrown(ctx, canopyModel(o, crown ?? variant), seed, h);
  else paintGraft(ctx, kind, graft, h, seed, player.x - x);
  ctx.restore();
  if (seed < 0.36 && leafy) {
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
}
const PAINTED = new Set(['house', 'inn', 'smithy', 'keep', 'alchemist']);
export function building(g, b, side, n) {
  if (!sprites[12] || !PAINTED.has(b.kind)) return false;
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
export function plaque(text, x, y, color = '#ffe6a4', labels, originX, originY) {
  ctx.save();
  ctx.textAlign = 'center';
  ctx.font = '700 13px Barlow, sans-serif';
  ctx.textBaseline = 'middle';
  const w = ctx.measureText(text).width + 18;
  if (labels) {
    const { dx, dy } = labels.place(originX + x, originY + y, w, 12, 12, true);
    ctx.translate(dx, dy);
  }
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
export function wagon(n, labels, y) {
  if (!sprites[9]) return false;
  const t = state.time;
  shade(0, 6, 53, 16);
  stamp(ctx, 9, -10, 6, 102, 94);
  for (const x of [-54, 31]) glow(x, -34, 20 + 3 * Math.sin(t * 5), '#ffaf32', 0.64);
  plaque(n.name + '  ·  TRADER', -6, -96, undefined, labels, n.x, y);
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
    if (lit) {
      ctx.strokeStyle = '#9cfff3';
      ctx.lineWidth = 1.4;
      for (let i = 0; i < 3; i++) {
        const a = state.time * 1.4 + (i * Math.PI * 2) / 3;
        ctx.beginPath();
        ctx.ellipse(0, 0, 27, 12, -0.46, a, a + 1.56);
        ctx.stroke();
        ctx.save();
        ctx.rotate(-0.46);
        ctx.translate(Math.cos(a) * 27, Math.sin(a) * 12);
        ctx.rotate(0.78);
        ctx.fillStyle = '#fff2a3';
        ctx.fillRect(-2, -2, 4, 4);
        ctx.restore();
      }
    }
    for (const sign of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(0, -20);
      ctx.lineTo(11 * sign, 0);
      ctx.lineTo(0, 17);
      ctx.fillStyle = lit ? (sign > 0 ? '#0daeb5' : '#c2fffc') : sign > 0 ? '#8a8a94' : '#ffffff';
      ctx.fill();
    }
    ctx.beginPath();
    ctx.moveTo(0, -12);
    ctx.lineTo(6, 0);
    ctx.lineTo(0, 10);
    ctx.lineTo(-6, 0);
    ctx.closePath();
    ctx.fillStyle = lit ? '#174669' : '#55546b';
    ctx.fill();
    ctx.strokeStyle = lit ? '#eaffd6' : '#ffe7ad';
    ctx.lineWidth = 1.5;
    ctx.stroke();
    ctx.fillStyle = lit ? '#66fff9' : '#bbc0cf';
    ctx.fillRect(-1, -5, 2, 8);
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
