// The wild scenery: trees, bushes, rocks and curiosities of every region, the props strewn around the three expedition sites,
// the relics and the waystones.
import { worked } from '../world/earthworks.js';
import {
  SOUTHLANDS,
  decorBuckets,
  decorCell,
  glassBorder,
  shadowBorder,
  southBorder,
  sporeBorder,
  world,
} from '../core/constants.js';
import { terrainHash } from '../core/math.js';
import { frontArtRng, terrainSeed } from '../core/seed.js';
import { player, state } from '../core/state.js';
import { worldBloodAmount } from '../encounters/blood.js';
import { frontierSites } from '../encounters/frontier.js';
import { progress } from '../player/progress.js';
import { prettyKey } from '../ui/bindings.js';
import { nearChasm } from '../world/chasms.js';
import { landClear } from '../world/city.js';
import { discovered, discoveries, wildDecor } from '../world/discoveries.js';
import { terrainZ } from '../world/elevation.js';
import { onSpine } from '../world/gloam.js';
import { regionAt, regions } from '../world/regions.js';
import { atSea, onPeak } from '../world/relief.js';
import { reservedCrossing } from '../world/spans.js';
import { strongholds } from '../world/strongholds.js';
import { arch } from '../world/umbrage.js';
import { waypoints } from '../world/waypoints.js';
import { H, W, cam, ctx } from './canvas.js';
import { depthSource, liftOf } from './depth.js';
import { atGate } from '../world/expeditions.js';
import { species } from './heath.js';
import { curioRegions, curios } from './highlands.js';
import { canopy, waystone } from './landscape.js';
import { paintMarch } from './marchland.js';
import { paintBasalt, paintRuin, paintThorns } from './outcrops.js';
import { paintSouthern, southern } from './southlands.js';
import { drawSprite, finishSprite, spriteFrom, startSprite } from './sprites.js';
import { trailPiece } from './trailcraft.js';
import { drift, paintUnderstory, wooded } from './understory.js';

// ---- The pictures: nine for every region, and two props for each expedition site -------------------------
const VARIANTS = 9;
export const deepSprites = {}; // region -> its pictures
const siteSprites = {}; // site -> { 3: ..., 4: ... }; the first three of its five props are the region's own (o.local below)
// Random numbers for the brush, the same for the same picture in the same world.
function brushStrokes(id, v) {
  let n = 0;
  return () => terrainHash((v + 1) * 97, ++n, terrainSeed + id.charCodeAt(0));
}
function regionSprite(id, v) {
  const g = startSprite('brush'),
    r = brushStrokes(id, v);
  g.lineJoin = 'round';
  g.lineCap = 'round';
  if (v >= 6) {
    trailPiece(g, id, v - 6);
    return finishSprite();
  }
  if (paintUnderstory(g, id, v)) return finishSprite();
  g.fillStyle = '#0708124f';
  g.beginPath();
  g.ellipse(0, 6, wooded(id) ? 52 : 65, 14, 0, 0, 6.283);
  g.fill();
  if (v === 4 && curioRegions.has(id)) curios(g, id);
  else if (id === 'march') paintMarch(g, v, r);
  else if (wooded(id)) species(g, { plains: 15, forest: 16, shadow: 17, pale: 18 }[id], v, r);
  else if (id === 'cinder') paintBasalt(g, v, r);
  else if (southern(id)) paintSouthern(g, id, v, r);
  else if (id === 'abyss') paintThorns(g, v, r);
  else if (id === 'glass') paintRuin(g, v, r);
  return finishSprite();
}
function siteSprite(id, variant) {
  const g = startSprite('brush'),
    r = brushStrokes(id, variant + 20);
  g.lineCap = 'round';
  g.lineJoin = 'round';
  g.fillStyle = '#080b1655';
  g.beginPath();
  g.ellipse(0, 4, 72, 18, 0, 0, 6.283);
  g.fill();
  if (id === 'spore') {
    for (let i = 0; i < 5; i++) {
      const x = (i - 2) * 23 + variant * 2,
        h = 54 + (i === 2 ? 91 : 0) + r() * 43,
        w = 18 + r() * 17;
      g.strokeStyle = '#163f40';
      g.lineWidth = 12;
      g.beginPath();
      g.moveTo(x * 0.4, 0);
      g.quadraticCurveTo(x - 12, -h * 0.5, x, -h);
      g.stroke();
      g.strokeStyle = '#478d7d';
      g.lineWidth = 3;
      g.stroke();
      const gr = g.createLinearGradient(x, -h - w, x, -h + 12);
      gr.addColorStop(0, '#abffe0');
      gr.addColorStop(0.45, '#347a83');
      gr.addColorStop(1, '#183345');
      g.fillStyle = gr;
      g.beginPath();
      g.moveTo(x - w, -h + 4);
      g.bezierCurveTo(x - w * 0.7, -h - w * 1.3, x + w * 0.7, -h - w * 1.3, x + w, -h + 4);
      g.quadraticCurveTo(x, -h + 16, x - w, -h + 4);
      g.fill();
      g.strokeStyle = '#82eaca';
      g.lineWidth = 1.6;
      g.stroke();
      for (let j = -2; j <= 2; j++) {
        g.strokeStyle = '#66c6ae88';
        g.beginPath();
        g.moveTo(x + j * w * 0.3, -h + 9);
        g.lineTo(x + j * w * 0.25, -h + 24 + r() * 16);
        g.stroke();
      }
    }
  } else if (id === 'cinder') paintBasalt(g, variant % 4, r);
  else if (variant < 4) paintRuin(g, variant, r);
  else {
    for (let i = 0; i < 6; i++) {
      const x = (i - 2.5) * 20,
        h = 50 + r() * 115,
        w = 10 + r() * 12;
      g.fillStyle = i % 2 ? '#ca8f75' : '#7f6c91';
      g.strokeStyle = '#f4d7af';
      g.lineWidth = 1.4;
      g.beginPath();
      g.moveTo(x - w, 0);
      g.lineTo(x - w * 0.6, -h * 0.7);
      g.lineTo(x + w * 0.45, -h);
      g.lineTo(x + w, -h * 0.55);
      g.lineTo(x + w * 0.5, 0);
      g.closePath();
      g.fill();
      g.stroke();
      g.strokeStyle = '#f9dfc6aa';
      g.beginPath();
      g.moveTo(x, 0);
      g.lineTo(x + w * 0.45, -h);
      g.stroke();
    }
  }
  return finishSprite();
}
// The same picture in blood, while Amathis is awake. Made when it first comes into view: most sessions never see one.
const bloody = new Map();
function inBlood(img) {
  let red = bloody.get(img);
  if (!red) {
    red = spriteFrom(img, (g, w, h) => {
      g.drawImage(img, 0, 0);
      g.globalCompositeOperation = 'source-atop';
      g.fillStyle = '#a90038a6';
      g.fillRect(0, 0, w, h);
    });
    bloody.set(img, red);
  }
  return red;
}

// ---- Which picture, and where one gives way --------------------------------------------------------------
// The second crown is always the characteristic broad tree. Pair it with narrow evergreens or a different silhouette.
const companions = { forest: [1, 2, 10], plains: [0, 3, 1], shadow: [2, 5, 11], pale: [6, 13, 6] };
// One-time art choice at bake time. Prefer a silhouette the neighbours haven't used yet.
// Keep the original scenery record intact for world hashes, placement, pathing and saves.
const artVariant = new WeakMap();
function chooseVariant(o) {
  const column = Math.floor(o.x / decorCell),
    row = Math.floor(o.y / decorCell),
    distances = Array(VARIANTS).fill(decorCell ** 2);
  for (let y = row - 1; y <= row + 1; y++)
    for (let x = column - 1; x <= column + 1; x++)
      for (const n of decorBuckets.get(x + ',' + y) || []) {
        if (n === o || n.hidden || n.region !== o.region || !artVariant.has(n)) continue;
        const v = artVariant.get(n);
        distances[v] = Math.min(distances[v], (n.x - o.x) ** 2 + (n.y - o.y) ** 2);
      }
  let best = Math.floor((o.phase * VARIANTS) / 6.283) % VARIANTS;
  for (let i = 0; i < distances.length; i++) if (distances[i] > distances[best]) best = i;
  artVariant.set(o, best);
}
// Both decoration passes share one placement budget. A different scale
// does not turn a repeated skeleton, sundial or pillar into a new silhouette.
const suppressed = new WeakSet(),
  seen = new Map(), // cell of 890 -> what stands there
  SPARSE = new Set(['glass', 'abyss', 'cairn', 'march']);
function crowded(o, id, type, trail) {
  const cx = Math.floor(o.x / 890),
    cy = Math.floor(o.y / 890),
    sparse = SPARSE.has(id),
    alike = trail ? 870 : sparse ? 660 : 520, // from the next one of the same kind
    others = sparse ? 195 : 118;
  for (let i = cx - 1; i <= cx + 1; i++)
    for (let j = cy - 1; j <= cy + 1; j++)
      for (const q of seen.get(i * 256 + j) || [])
        if (Math.hypot(q.x - o.x, q.y - o.y) < (type === q.type ? alike : others * (q.scale + o.scale) * 0.5)) return true;
  const key = cx * 256 + cy;
  if (!seen.has(key)) seen.set(key, []);
  seen.get(key).push({ x: o.x, y: o.y, type, scale: o.scale });
  return false;
}
function reserve(o) {
  const id = o.region || regionAt(o.x, o.y).id,
    v = artVariant.get(o) ?? o.variant,
    trail = o.region && v >= 6,
    look = !o.region ? 'scatter' : id === 'glass' && v < 2 ? 0 : v;
  const atStronghold = strongholds.some((s) => s.gates.some((g) => Math.abs(o.x - g.x) < 265 && Math.abs(o.y - g.y) < 276));
  if (atStronghold || crowded(o, id, id + (trail ? ':trail:' : ':') + look, trail)) suppressed.add(o);
}

// ---- Drawing, among everything that stands upright (depth.js) --------------------------------------------
function* nearbyDecor() {
  for (let y = Math.floor((cam.y - 100) / decorCell); y <= Math.floor((cam.y + H + 520) / decorCell); y++)
    for (let x = Math.floor((cam.x - 300) / decorCell); x <= Math.floor((cam.x + W + 300) / decorCell); x++)
      yield* decorBuckets.get(x + ',' + y) || [];
}
// What never changes about a piece of decor once the world is made: whether it stands in the sea or in a gate (then it is
// not drawn), and which way it faces.
const stands = new WeakMap();
function standOf(o) {
  let at = stands.get(o);
  if (!at) {
    at = {
      sea: atSea(o.x, o.y),
      gate: atGate(o.x, o.y),
      side: terrainHash(o.x, o.y, terrainSeed + 25) < 0.5 ? -1 : 1,
    };
    stands.set(o, at);
  }
  return at;
}
// One tree, bush or rock of the wild decor (world/discoveries.js).
function drawDecor(o) {
  if (suppressed.has(o) || worked(o.x, o.y)) return;
  const { sea, side } = standOf(o);
  if (sea) return;
  const variant = artVariant.get(o) ?? o.variant,
    q = Math.min(o.scale, variant === 0 && wooded(o.region) ? 1.44 : 1.18),
    red = worldBloodAmount(),
    img = deepSprites[o.region][variant];
  // A moving crown, another local species, then four different low silhouettes in each wood.
  const tree = wooded(o.region) && variant === 0;
  if (tree && red < 1) canopy(o, q, o.region, companions[o.region][Math.floor(o.x) % 3]);
  if (tree && !red) return;
  ctx.save();
  ctx.translate(o.x, o.y);
  const behind = o.y - player.y;
  if (behind > 10 && behind < img.footY * q && Math.abs(player.x - o.x) < img.w * 0.47 * q) ctx.globalAlpha *= 0.34;
  const opacity = ctx.globalAlpha;
  ctx.scale(side * q, q);
  if (wooded(o.region) && variant <= 1) ctx.rotate(Math.sin(state.time * 1.28 + o.phase) * 0.014);
  if (!tree && red < 1) {
    drawSprite(img, 0, 0, 1);
    drift(ctx, o.region, variant, state.time, o.phase);
  }
  if (red > 0) {
    ctx.globalAlpha = opacity * red;
    drawSprite(inBlood(img), 0, 0, 1);
  }
  ctx.restore();
}
const siteProps = []; // around the expedition sites, from north to south
function drawSiteProp(o) {
  if (suppressed.has(o)) return;
  o.hidden ??= atGate(o.x, o.y) || onPeak(o.x, o.y, 82) || onSpine(o.x, o.y, 84) || reservedCrossing(o.x, o.y, 40);
  if (o.hidden) return;
  if (o.local) drawDecor(o.local);
  else drawSprite(siteSprites[o.id][o.variant], o.x, o.y, o.scale);
}

// ---- Relics and waystones --------------------------------------------------------------------------------
export function drawRelics() {
  for (const o of discoveries) {
    if (o.x < cam.x - 250 || o.x > cam.x + W + 250 || o.y < cam.y - 180 || o.y > cam.y + H + 260) continue;
    const found = discovered().includes(o.id);
    ctx.save();
    ctx.translate(o.x, o.y - terrainZ(o.x, o.y));
    ctx.fillStyle = '#10101b88';
    ctx.strokeStyle = o.color + '99';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(0, 5, 92, 42, 0, 0, 6.283);
    ctx.fill();
    ctx.stroke();
    for (let i = 0; i < 6; i++) {
      const a = (i * 6.283) / 6;
      ctx.fillStyle = '#282333';
      ctx.fillRect(Math.cos(a) * 74 - 5, Math.sin(a) * 32 - 5, 10, 10);
    }
    drawSprite(deepSprites[o.region][o.kind === 'memory' ? 4 : o.kind === 'cache' ? 2 : 3], 0, -19, 2 / 3);
    ctx.strokeStyle = o.color;
    ctx.globalAlpha = found ? 0.4 : 0.8;
    ctx.beginPath();
    ctx.ellipse(0, -55, 40, 18, state.time * 0.2, 0, 6.283);
    ctx.stroke();
    ctx.globalAlpha = 1;
    ctx.fillStyle = found ? '#c2bbcb' : o.color;
    ctx.textAlign = 'center';
    ctx.font = 'bold 14px Georgia';
    ctx.fillText(o.name, 0, 47);
    ctx.font = '10px system-ui';
    ctx.fillText(found ? 'DISCOVERED' : o.kind.toUpperCase() + ' · ' + prettyKey('e'), 0, 62);
    ctx.restore();
  }
}
// In case the painted one has not arrived (landscape.js).
function plainWaystone(w, known) {
  ctx.strokeStyle = known ? '#76e8c9' : '#77848a';
  ctx.fillStyle = '#0c2027';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.ellipse(0, 4, 26, 13, 0, 0, 6.283);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = known ? '#94ffdc' : '#788b94';
  const bob = Math.sin(state.time * 2) * 4;
  ctx.beginPath();
  ctx.moveTo(0, -46 + bob);
  ctx.lineTo(12, -25 + bob);
  ctx.lineTo(0, -12 + bob);
  ctx.lineTo(-12, -25 + bob);
  ctx.closePath();
  ctx.fill();
  ctx.font = '10px system-ui';
  ctx.textAlign = 'center';
  ctx.fillText(w.name, 0, 29);
}
export function drawWaystones() {
  for (const w of waypoints) {
    if (Math.abs(w.x - cam.x - W / 2) > W / 2 + 80 || Math.abs(w.y - cam.y - H / 2) > H / 2 + 100) continue;
    const known = progress().waypoints.includes(w.id);
    ctx.save();
    ctx.translate(w.x, w.y - terrainZ(w.x, w.y));
    if (!waystone(w, known)) plainWaystone(w, known);
    ctx.restore();
  }
}

// ---- Runs once at startup, called by main.js -------------------------------------------------------------
// The land that belongs to a site: [west, east, north, south].
const landOf = {
  spore: () => [sporeBorder, glassBorder, 0, SOUTHLANDS],
  glass: () => [glassBorder, world.w, 0, SOUTHLANDS],
  cinder: () => [0, shadowBorder, southBorder, SOUTHLANDS],
};
function placeSiteProps() {
  for (const site of frontierSites) {
    const [west, east, north, south] = landOf[site.id]();
    for (let i = 0; i < 340; i++) {
      const x = west + 100 + frontArtRng() * (east - west - 200),
        y = north + 100 + frontArtRng() * (south - north - 200);
      if (Math.hypot(x - site.x, y - site.y) < 470 || nearChasm(x, y, 110) || !landClear(x, y, 45, true)) continue;
      siteProps.push({ x, y, id: site.id, variant: i % 5, scale: 0.7 + frontArtRng() * 0.85 });
    }
  }
  siteProps.sort((a, b) => a.y - b.y);
}
export function setupWildDecor() {
  // The southern props arrive after this setup. Pick in generation order, independent of camera movement.
  let prepared = wildDecor.length;
  depthSource((add) => {
    while (prepared < wildDecor.length) {
      const o = wildDecor[prepared++];
      chooseVariant(o);
      reserve(o);
    }
    for (const o of nearbyDecor())
      if (!o.hidden && o.x > cam.x - 300 && o.x < cam.x + W + 300 && o.y > cam.y - 100 && o.y < cam.y + H + 520)
        if (!standOf(o).gate) add(o.y, drawDecor, o, liftOf(o), true);
    for (const o of siteProps)
      if (o.x > cam.x - 220 && o.x < cam.x + W + 220 && o.y > cam.y - 40 && o.y < cam.y + H + 340)
        add(o.y, drawSiteProp, o, liftOf(o));
  });
  for (const { id } of frontierSites) siteSprites[id] = { 3: siteSprite(id, 3), 4: siteSprite(id, 4) };
  for (const { id } of regions) deepSprites[id] = Array.from({ length: VARIANTS }, (_, v) => regionSprite(id, v));
  placeSiteProps();
  for (const o of wildDecor) {
    if (o.hidden) continue;
    // Gate sightline. These decorative crowns are separate from the solid trunks cleared by passes.js.
    if (Math.abs(o.x - arch.x) < 285 && o.y > arch.y - 470 && o.y < arch.y + 335) continue;
    chooseVariant(o);
    reserve(o);
    const key = Math.floor(o.x / decorCell) + ',' + Math.floor(o.y / decorCell);
    if (!decorBuckets.has(key)) decorBuckets.set(key, []);
    decorBuckets.get(key).push(o);
  }
  for (const o of siteProps) {
    const region = regionAt(o.x, o.y).id;
    if (region === o.id && o.variant >= 3) reserve(o);
    else {
      o.local = { ...o, region, phase: o.x % 6.283 };
      chooseVariant(o.local);
      reserve(o.local);
    }
  }
}
