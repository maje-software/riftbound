// Colour and cache soil banks along height contours, leaving roads and water open.
import { hash2, terrainNoise } from '../core/math.js';
import { isolines } from './contours.js';
import { paints } from './scarps.js';
import { inCave } from '../world/caves.js';
import { inChasm } from '../world/chasms.js';
import { footing } from '../world/footing.js';
import { regionAt } from '../world/regions.js';
import { atSea, districtAt } from '../world/relief.js';
import { inWater } from '../world/rivers.js';
import { islandAt } from '../world/sky.js';
import { spanAt } from '../world/spans.js';
import { coast, west } from '../world/tide.js';

const soils = {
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
// layer: 0 the ground, 1 the sky, 2 the caves. coastal: on Vesperra.
function soilAt(x, y, layer, coastal) {
  if (layer) return layer === 1 ? paints.crystal : paints.slate;
  if (coastal) return x > west + 11300 ? paints.coral : paints.coast;
  return paints[soils[districtAt(x, y)?.id || regionAt(x, y).id] || 'meadow'];
}
function available(x, y, layer, coastal) {
  if (layer === 1) return islandAt(x, y, 64);
  if (layer === 2) return inCave(x, y, 66);
  const wet = coastal ? !coast(x, y, 83) : atSea(x, y, 48) || inWater(x, y, 44);
  if (wet || inChasm(x, y, 44) || spanAt(x, y, 46)) return false;
  return !['wood', 'path', 'cobble'].includes(footing({ x, y }).ground);
}
// Every shape is kept with the box around it: [path, colour, opacity, left, top, right, bottom]. A cell's shapes outside
// the view are not drawn (a cell is 768 wide, and each that touched the view was drawn whole).
function boxed(points, colour, alpha) {
  const path = new Path2D();
  let left = Infinity,
    top = Infinity,
    right = -Infinity,
    bottom = -Infinity;
  for (const [x, y] of points) {
    path.lineTo(x, y);
    left = Math.min(left, x);
    right = Math.max(right, x);
    top = Math.min(top, y);
    bottom = Math.max(bottom, y);
  }
  path.closePath();
  return [path, colour, alpha, left, top, right, bottom];
}
// A strip along a line, between two shares of its width: below 0 lies uphill of it.
function strip(line, from, to, colour, alpha) {
  const edge = (k) => line.map((p) => [p.x + p.nx * k * p.width, p.y + p.ny * k * p.width]);
  return boxed([...edge(from), ...edge(to).reverse()], colour, alpha);
}
// Now and then a stone breaks out of the bank between two points of its line.
function outcrop(shapes, from, to, soil) {
  const [ink, shade, stone, sun, turf, edge, fleck] = soil,
    apart = Math.hypot(to.x - from.x, to.y - from.y),
    strength = (from.strength + to.strength) / 2,
    rand = (n) => hash2(from.x + n * 35.3, from.y - n * 23.8);
  if (apart < 6 || strength < 0.13 || rand(0) > 0.11 + apart * 0.026) return;
  const along = 0.25 + rand(1) * 0.5,
    x = from.x + (to.x - from.x) * along,
    y = from.y + (to.y - from.y) * along,
    wide = (5 + rand(2) * 12) * (0.5 + 0.5 * strength) * (rand(9) < 0.5 ? 1 : -1),
    deep = (6 + rand(3) * 14) * (0.45 + 0.55 * strength),
    lean = rand(10) - 0.5;
  // u along the line, v down the slope.
  const at = (u, v) => {
    const side = (u + lean * v) * wide;
    return [x + from.ny * side + from.nx * v * deep, y - from.nx * side + from.ny * v * deep];
  };
  const add = (colour, alpha, ...points) => shapes.push(boxed(points, colour, alpha * strength));
  const lit = from.ny * 0.7 + from.nx * 0.48 < 0.25,
    back = at(-1, -0.12),
    peak = at(-0.3, -0.32),
    brow = at(0.25 + rand(4) * 0.42, 0.03),
    knee = at(0.43, 0.46),
    foot = at(-0.2 + rand(5) * 0.5, 1.04),
    heel = at(-0.88, 0.45);
  add(ink, 0.27, heel, at(-0.74, 1.1), at(0.34, 1.32), at(0.88, 0.66), brow);
  add(shade, 0.82, back, peak, brow, at(0.79, 0.63), foot, heel);
  add(lit ? stone : shade, 0.88, back, peak, knee, foot, heel);
  add(lit ? sun : stone, 0.77, back, peak, brow, knee, at(-0.58, 0.23));
  add(edge, 0.53, back, at(-0.24, -0.42), brow, at(-0.14, -0.14));
  if (rand(7) < 0.54) {
    // A smaller one at its foot.
    add(sun, 0.75, at(0.2, 1.45), at(0.46, 1.21), at(0.8, 1.37), at(0.67, 1.52));
    add(shade, 0.72, at(0.2, 1.45), at(0.67, 1.52), at(0.8, 1.37), at(0.65, 1.68), at(0.3, 1.66));
  }
  if ((soil === paints.lava || soil === paints.dusk) && rand(11) < 0.63)
    add(edge, 0.74, at(-0.25, -0.32), at(0.06, 0.23), at(-0.18, 0.49), at(0.02, 0.86), at(-0.29, 0.52), at(-0.08, 0.2));
  else if (soil !== paints.lava && rand(8) < 0.31) {
    add(turf, 0.68, at(-0.64, -0.15), at(-0.94, -0.68), at(-0.35, -0.33), at(-0.18, -0.91), at(-0.05, -0.24));
    add(fleck, 0.5, at(-0.94, -0.68), at(-0.36, -0.27), at(-0.69, -0.31));
  }
}
// All the shapes of a cell.
function shapesOf(column, row, layer, coastal) {
  const shapes = [];
  for (const line of isolines(column, row, layer, coastal, (x, y) => available(x, y, layer, coastal))) {
    const middle = line[line.length >> 1],
      soil = soilAt(middle.x, middle.y, layer, coastal),
      [ink, shade, stone, , turf, edge] = soil,
      ring = line[0] === line.at(-1);
    for (const [i, p] of line.entries()) {
      if (i > 0 && p === line[0]) continue; // a ring ends with the point it began with
      const ends = !ring && !p.continues && (i === 0 || i === line.length - 1);
      p.width = ends ? 0 : (11 + 14 * terrainNoise(p.x, p.y, 73, 17)) * p.strength;
      if (coastal) p.y -= p.z;
    }
    shapes.push(
      strip(line, -0.69, 1.6, ink, 0.088),
      strip(line, -0.37, 1.2, shade, 0.19),
      strip(line, -0.16, 0.74, ink, 0.21),
      strip(line, -0.13, 0.34, stone, 0.31),
      strip(line, -0.75, -0.18, turf, 0.16),
      strip(line, -0.27, -0.12, edge, 0.24),
    );
    for (let i = 1; i < line.length; i++) outcrop(shapes, line[i - 1], line[i], soil);
  }
  return shapes;
}
const cache = new Map();
// The banks within a rectangle of the world: into the kept picture of the mainland's ground (ground.js), or straight into the
// view in the sky (layer 1), in the caves (2) and on Vesperra (coastal), where they stand at the height of their ground.
export function drawBanks(g, x, y, w, h, layer = 0, coastal = false) {
  g.save();
  for (let j = Math.floor((y - 65) / 768); j * 768 <= y + h + 65 + (coastal ? 155 : 0); j++)
    for (let i = Math.floor((x - 65) / 768); i * 768 <= x + w + 65; i++) {
      const key = i + j * 256 + (coastal ? 3 : layer) * 65536;
      let shapes = cache.get(key);
      if (!shapes) {
        shapes = shapesOf(i, j, layer, coastal);
        if (cache.size >= 128) cache.delete(cache.keys().next().value);
        cache.set(key, shapes);
      }
      for (const [path, colour, alpha, left, top, right, bottom] of shapes)
        if (right > x - 4 && left < x + w + 4 && bottom > y - 4 && top < y + h + 4) {
          g.globalAlpha = alpha;
          g.fillStyle = colour;
          g.fill(path);
        }
    }
  g.restore();
}
