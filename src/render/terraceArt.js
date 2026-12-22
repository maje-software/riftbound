// Colour and cache soil banks along height contours, leaving roads and water open.
import { hash2, terrainNoise } from '../core/math.js';
import { H, W, cam, ctx } from './canvas.js';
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

const stone = {
  forest: `moss`,
  fen: `autumn`,
  reach: `crystal`,
  abyss: `lava`,
  cinder: `lava`,
  ashfall: `lava`,
  march: `bone`,
  pale: `snow`,
  cairn: `slate`,
  glade: `moss`,
  claw: `ochre`,
  glass: `ochre`,
  shadow: `dusk`,
  spore: `spore`,
  isle: `coast`,
  salt: `coast`,
};
function palette({ x: e, y: t }, n, r) {
  return n
    ? n === 1
      ? paints.crystal
      : paints.slate
    : r
      ? e > west + 11300
        ? paints.coral
        : paints.coast
      : paints[stone[districtAt(e, t)?.id || regionAt(e, t).id] || `meadow`];
}
function available(x, y, layer, coastal) {
  return layer === 1
    ? islandAt(x, y, 64)
    : layer === 2
      ? inCave(x, y, 66)
      : (coastal ? !coast(x, y, 83) : atSea(x, y, 48) || inWater(x, y, 44)) || inChasm(x, y, 44) || spanAt(x, y, 46)
        ? false
        : ![`wood`, `path`, `cobble`].includes(footing({ x: x, y: y }).ground);
}
// Every shape is kept with the box around it: [path, colour, opacity, left, top, right, bottom]. A cell's shapes outside
// the view are not drawn (a cell is 768 wide, and each that touched the view was drawn whole).
function boxed(points, colour, alpha) {
  let path = new Path2D(),
    x0 = Infinity,
    y0 = Infinity,
    x1 = -Infinity,
    y1 = -Infinity;
  for (let [x, y] of points) {
    path.lineTo(x, y);
    if (x < x0) x0 = x;
    if (x > x1) x1 = x;
    if (y < y0) y0 = y;
    if (y > y1) y1 = y;
  }
  path.closePath();
  return [path, colour, alpha, x0, y0, x1, y1];
}
function contour(points, dx, dy, colour, alpha) {
  let r = [];
  for (let n of points) r.push([n.x + n.nx * dx * n.width, n.y + n.ny * dx * n.width]);
  for (let t = points.length - 1; t >= 0; t--) {
    let i = points[t];
    r.push([i.x + i.nx * dy * i.width, i.y + i.ny * dy * i.width]);
  }
  return boxed(r, colour, alpha);
}
function bands(e, t, n, ...r) {
  e.push(boxed(r, t, n));
}
function paint(paths, start, end, shades) {
  let [i, a, o, s, c, l, u] = shades,
    d = Math.hypot(end.x - start.x, end.y - start.y),
    f = (start.strength + end.strength) / 2,
    p = (e) => hash2(start.x + e * 35.3, start.y - e * 23.8);
  if (d < 6 || f < 0.13 || p(0) > 0.11 + d * 0.026) return;
  let m = 0.25 + p(1) * 0.5,
    h = start.x + (end.x - start.x) * m,
    g = start.y + (end.y - start.y) * m,
    _ = (5 + p(2) * 12) * (0.5 + 0.5 * f) * (p(9) < 0.5 ? 1 : -1),
    v = (6 + p(3) * 14) * (0.45 + 0.55 * f),
    y = p(10) - 0.5,
    b = (e, n) => {
      let r = (e + y * n) * _;
      return [h + start.ny * r + start.nx * n * v, g - start.nx * r + start.ny * n * v];
    },
    x = start.ny * 0.7 + start.nx * 0.48 < 0.25,
    S = b(-0.3, -0.32),
    C = b(0.25 + p(4) * 0.42, 0.03),
    ee = b(-0.2 + p(5) * 0.5, 1.04),
    te = b(-0.88, 0.45),
    ne = b(0.43, 0.46),
    re = b(-1, -0.12);
  bands(paths, i, 0.27 * f, te, b(-0.74, 1.1), b(0.34, 1.32), b(0.88, 0.66), C);
  bands(paths, a, 0.82 * f, re, S, C, b(0.79, 0.63), ee, te);
  bands(paths, x ? o : a, 0.88 * f, re, S, ne, ee, te);
  bands(paths, x ? s : o, 0.77 * f, re, S, C, ne, b(-0.58, 0.23));
  bands(paths, l, 0.53 * f, re, b(-0.24, -0.42), C, b(-0.14, -0.14));
  p(7) < 0.54 &&
    (bands(paths, s, 0.75 * f, b(0.2, 1.45), b(0.46, 1.21), b(0.8, 1.37), b(0.67, 1.52)),
    bands(paths, a, 0.72 * f, b(0.2, 1.45), b(0.67, 1.52), b(0.8, 1.37), b(0.65, 1.68), b(0.3, 1.66)));
  (shades === paints.lava || shades === paints.dusk) && p(11) < 0.63
    ? bands(paths, l, 0.74 * f, b(-0.25, -0.32), b(0.06, 0.23), b(-0.18, 0.49), b(0.02, 0.86), b(-0.29, 0.52), b(-0.08, 0.2))
    : shades !== paints.lava &&
      p(8) < 0.31 &&
      (bands(paths, c, 0.68 * f, b(-0.64, -0.15), b(-0.94, -0.68), b(-0.35, -0.33), b(-0.18, -0.91), b(-0.05, -0.24)),
      bands(paths, u, 0.5 * f, b(-0.94, -0.68), b(-0.36, -0.27), b(-0.69, -0.31)));
}
function trace(column, row, layer, coast) {
  let i = [],
    a = isolines(column, row, layer, coast, (e, t) => available(e, t, layer, coast));
  for (let e of a) {
    let t = palette(e[e.length >> 1], layer, coast),
      [a, o, s, , c, l] = t;
    for (let t = 0; t < e.length; t++) {
      let n = e[t];
      (t > 0 && n === e[0]) ||
        ((n.width =
          (t === 0 || t === e.length - 1) && !n.continues && e[0] !== e.at(-1)
            ? 0
            : (11 + 14 * terrainNoise(n.x, n.y, 73, 17)) * n.strength),
        coast && (n.y -= n.z));
    }
    i.push(
      contour(e, -0.69, 1.6, a, 0.088),
      contour(e, -0.37, 1.2, o, 0.19),
      contour(e, -0.16, 0.74, a, 0.21),
      contour(e, -0.13, 0.34, s, 0.31),
      contour(e, -0.75, -0.18, c, 0.16),
      contour(e, -0.27, -0.12, l, 0.24),
    );
    for (let n = 1; n < e.length; n++) paint(i, e[n - 1], e[n], t);
  }
  return i;
}
const cache = new Map();
export function drawBanks(layer = 0, coastal = false) {
  ctx.save();
  const left = cam.x - 4,
    right = cam.x + W + 4,
    top = cam.y - 4,
    bottom = cam.y + H + 4;
  for (let n = Math.floor((cam.y - 65) / 768); n * 768 <= cam.y + H + 65 + (coastal ? 155 : 0); n++)
    for (let r = Math.floor((cam.x - 65) / 768); r * 768 <= cam.x + W + 65; r++) {
      let i = r + n * 256 + (coastal ? 3 : layer) * 65536,
        a = cache.get(i);
      a || ((a = trace(r, n, layer, coastal)), cache.size >= 128 && cache.delete(cache.keys().next().value), cache.set(i, a));
      for (let e of a)
        if (e[5] > left && e[3] < right && e[6] > top && e[4] < bottom)
          ((ctx.globalAlpha = e[2]), (ctx.fillStyle = e[1]), ctx.fill(e[0]));
    }
  ctx.restore();
}
