// Broken rock and soil banks follow the local slope, leaving the paths and gentle approaches open.
import { hash2, terrainSmooth as smooth } from '../core/math.js';
import { OVERWORLD_WIDTH as border } from '../core/constants.js';
import { terraces, terracePoint } from '../world/terraces.js';
import { landZ } from '../world/landforms.js';
import { coast, west } from '../world/tide.js';
import { atSea, districtAt } from '../world/relief.js';
import { inCave } from '../world/caves.js';
import { islandAt } from '../world/sky.js';
import { regionAt } from '../world/regions.js';
import { footing } from '../world/footing.js';
import { cam, W, H, ctx as g } from './canvas.js';
import { paints } from './scarps.js';
import { line, shape, oval } from './horses.js';

const stone = {
  forest: 'moss',
  fen: 'autumn',
  reach: 'crystal',
  abyss: 'lava',
  cinder: 'lava',
  ashfall: 'lava',
  march: 'bone',
  pale: 'snow',
  cairn: 'slate',
  glade: 'moss',
  claw: 'ochre',
  glass: 'ochre',
  shadow: 'dusk',
  spore: 'spore',
  isle: 'coast',
  salt: 'coast',
};
const tau = 2 * Math.PI;
const cache = new WeakMap();
function pigments(t) {
  if (t.layer) return t.layer === 1 ? paints.crystal : paints.slate;
  if (t.x > border) return t.x > west + 11300 ? paints.coral : paints.coast;
  const id = districtAt(t.x, t.y)?.id || regionAt(t.x, t.y).id;
  return paints[stone[id] || 'meadow'];
}
function open(t, x, y) {
  if (t.layer === 1) return islandAt(x, y, 64);
  if (t.layer === 2) return inCave(x, y, 66);
  if (t.x > border ? !coast(x, y, 83) : atSea(x, y, 48)) return false;
  return !['wood', 'path', 'cobble'].includes(footing({ x, y }).ground);
}
// Derive the facing, weathered stone colour and length of a run from the final slope.
// A town, a river or a newer terrace can erase part of an earlier contour.
function trace(t) {
  const runs = [],
    n = Math.ceil((Math.PI * (t.rx + t.ry + 260)) / 48);
  const c = pigments(t);
  for (let band = 0; band < 2; band++) {
    const point = (i) => {
      const a = (tau * i) / n;
      const grain = 0.065 * Math.sin(a * 8 + t.seed) + 0.05 * Math.cos(a * 15 - t.seed);
      const u = terracePoint(t, a, 0.27 + band * 0.37 + grain);
      const top = terracePoint(t, a, 0.03),
        toe = terracePoint(t, a, 0.96);
      const h = landZ(top.x, top.y) - landZ(toe.x, toe.y);
      const sign = h > 0 ? 1 : -1;
      const q = a + t.angle;
      const tx = sign * Math.cos(q),
        ty = sign * Math.sin(q);
      const slope = (landZ(u.x - 65 * tx, u.y - 65 * ty) - landZ(u.x + 65 * tx, u.y + 65 * ty)) / 130;
      const strong = smooth(0.06, 0.195, slope) * smooth(12, 43, Math.abs(h));
      const fan = 1 - smooth(0.78, 0.97, Math.cos(a - t.ramp));
      // Broken runs with broad gaps. The easy approach has none of the rock bands.
      const seam = 0.55 + 0.29 * Math.cos(7 * a + (band ? 2 : 0) + t.seed) + 0.24 * Math.sin(15 * a + t.seed + band);
      const light = 0.5 - (0.26 * tx + 0.32 * ty);
      return { x: u.x, y: u.y - (t.x > border ? landZ(u.x, u.y) : 0), tx, ty, h: strong * fan, light, seam, ground: u };
    };
    let a = point(0);
    for (let i = 1; i <= n; i++) {
      const b = point(i),
        d = (a.h + b.h) / 2;
      if (d > 0.015 && open(t, a.ground.x, a.ground.y) && open(t, b.ground.x, b.ground.y)) {
        const seed = t.seed + band * 31 + i;
        const s = smooth(0.2, 0.85, (a.seam + b.seam) * 0.5);
        const width = (band ? 17 : 29) * (0.65 + 0.65 * hash2(seed, 3)) * s * Math.sqrt(d);
        runs.push({ a, b, d, width, seed, c, band });
      }
      a = b;
    }
  }
  cache.set(t, runs);
  return runs;
}
const point = (v, f) => [v.x + f * v.tx, v.y + f * v.ty];
function bank({ a, b, d, width: w, seed, c, band }) {
  const [ink, shade, stone, sun, soil, grass, glint] = c;
  const mid = { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2, tx: a.tx, ty: a.ty };
  const u = hash2(seed, 8),
    v = hash2(seed, 29);
  const back = point(a, -5),
    front = point(b, -5),
    lip = point(mid, -9 * v);
  // Watercolour wash at the foot of the bank, following its actual aspect.
  const face = a.light > 0.55;
  const wash = face ? glint : ink;
  // Shared end points avoid bright dots where translucent strokes overlap.
  g.globalAlpha = d * (band ? 0.08 : 0.12);
  shape(wash, point(a, -22), point(b, -22), point(b, 16), point(a, 16));
  shape(wash, point(a, -12), point(b, -12), point(b, 4), point(a, 4));
  if (w < 2.7) return;
  const p = point(a, w * 0.68),
    q = point(b, w * 0.81),
    r = point(mid, w * (1.23 + u * 0.52));
  g.globalAlpha = Math.min(0.84, d + 0.22);
  shape('#12132a74', p, point(a, w * 1.62), point(mid, w * 2.08), point(b, w * 1.7), q);
  shape(ink, back, lip, front, q, r, p);
  const edge = point(mid, w * 0.61);
  shape(face ? stone : shade, back, lip, front, edge, point(a, w * 0.51));
  shape(face ? sun : stone, lip, front, point(b, w * 0.62), edge);
  shape(u > 0.46 ? stone : shade, point(a, w * 0.55), edge, point(mid, w * 0.99), p);
  line(soil, 6, back, lip, front);
  line(grass, 2.8, back, lip, front);
  if (v > 0.47) line(glint, 1.5, back, lip);
  const [x, y] = point(a, w * 1.8 + 5);
  for (let j = 0; j < 3; j++) {
    const dx = x + hash2(seed, 10 + j) * 25 - 11,
      dy = y + hash2(seed, 23 + j) * 17,
      sz = 1 + hash2(seed, 32 + j) * 4;
    oval(dx, dy, sz * 1.4, sz * 0.78, ink, 0.21);
    oval(dx - 1, dy - 1.5, sz, sz * 0.58, j ? stone : sun, 0.21);
  }
  if (!band && v > 0.45) {
    const [x, y] = point(mid, -13);
    shape(soil, [x - 8, y - 6], [x - 3, y - 2], [x + 1, y - 11], [x + 2, y - 2], [x + 10, y - 5], [x + 5, y + 3], [x - 3, y + 2]);
    line(grass, 1.6, [x - 6, y - 4], [x - 1, y + 1], [x + 1, y - 9]);
  }
}
export function drawBanks(layer = 0, coastal = false) {
  g.save();
  g.lineJoin = 'round';
  g.lineCap = 'round';
  for (const t of terraces) {
    if (t.layer !== layer || coastal !== t.x > border || !near(t.x, t.y, t.radius + 220)) continue;
    for (const r of cache.get(t) || trace(t)) if (near(r.a.x, r.a.y, 155)) bank(r);
  }
  g.restore();
}
function near(x, y, pad) {
  return x + pad >= cam.x && x - pad <= cam.x + W && y + pad >= cam.y && y - pad <= cam.y + H;
}
