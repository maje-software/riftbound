// The walls and the gate of the Ashen Keep, overgrown, each painted once.
import { hash2 } from '../core/math.js';
import { paintWall, paintWallTower } from './battlements.js';
import { ctx, stillCanvas } from './canvas.js';
import { box, line, materials, oval, shape } from './masonry.js';

const mortar = {
  ...materials.sun,
  ink: '#161a2b',
  joint: '#242738',
  shade: '#3d4854',
  stone: '#617576',
  light: '#91a29a',
  white: '#cec69f',
  metal: '#bb9056',
  cloth: '#265549',
  deep: '#0d3235',
  glass: '#8ce3ca',
  tile: '#346b58',
  lip: '#578e6c',
};
const origin = { x: 0, y: 0 };
// A creeper that hangs down from (x, y).
function creeper(g, x, y, seed) {
  const leaves = 3 + Math.floor(hash2(seed, 35) * 10);
  for (let i = 0; i < leaves; i++, y += 4) {
    const long = (i % 2 ? 1 : -1) * (3 + hash2(seed, i) * 6),
      u = x + Math.sin(i * 0.68 + seed) * 4,
      green = hash2(i, seed) > 0.5 ? '#4e7245' : '#2e5943';
    line(g, '#1b3029', 1.6, u, y, u + long * 0.6, y + 6);
    shape(g, green, '#1c3730', u, y, u + long, y - 2, u + long * 1.4, y + 7, u + long * 0.4, y + 6);
    line(g, '#93a25d', 1, u, y, u + long * 0.74, y + 2);
  }
}
const LEFT = 80, // of the picture around the wall's own rectangle
  ABOVE = 200;
function paintKeepWall(site) {
  const canvas = stillCanvas(site.w + 2 * LEFT, site.h + 280),
    g = canvas.getContext('2d');
  g.translate(LEFT, ABOVE);
  if (site.type === 'gate') {
    const step = site.w / 12;
    for (let i = 0; i < 12; i++) {
      const x = i * step,
        y = hash2(i, 34) * 7 - 6;
      box(g, x, y, step - 2, 38, i % 2 ? '#4b595abb' : '#758074a8');
      line(g, '#bdc4979c', 1.5, x, y, x + step - 2, y);
    }
    for (const x of [-19, site.w + 19]) {
      paintWallTower(g, origin, { x, y: 34, gate: true }, mortar);
      creeper(g, x - 25, -52, x);
    }
    return canvas;
  }
  // The wall runs along the longer side, 17 from the edge.
  const across = site.w > site.h,
    long = across ? site.w : site.h,
    x = across ? 0 : 17,
    y = across ? 17 : 0;
  paintWall(g, origin, { x, y, x2: across ? long : x, y2: across ? y : long, r: 17 }, mortar);
  for (let i = 0; i < long; i += 18) {
    const u = across ? i : x + (i % 36 ? 16 : -16),
      v = across ? y : i;
    oval(g, u, v + 9, 10 + hash2(i, long) * 13, 6, '#1115293f');
    if (hash2(i, site.x) > 0.45) creeper(g, u, v - 60, i);
  }
  if (!across)
    for (const v of [20, long * 0.31, long * 0.66, long - 2]) {
      paintWallTower(g, origin, { x: 17, y: v }, mortar);
      creeper(g, 38, v - 78, Math.floor(v));
    }
  return canvas;
}
const pictures = new WeakMap();
export function drawKeepWall(site) {
  let picture = pictures.get(site);
  if (!picture) pictures.set(site, (picture = paintKeepWall(site)));
  ctx.drawImage(picture, site.x - LEFT, site.y - ABOVE);
}
