// Cache the stonework around passes and gate towers.
import { hash2 } from '../core/math.js';
import { paintWall, paintWallTower } from './battlements.js';
import { ctx, stillCanvas } from './canvas.js';
import { box, line, materials, oval, shape } from './masonry.js';

const mortar = {
  ...materials.sun,
  ink: `#161a2b`,
  joint: `#242738`,
  shade: `#3d4854`,
  stone: `#617576`,
  light: `#91a29a`,
  white: `#cec69f`,
  metal: `#bb9056`,
  cloth: `#265549`,
  deep: `#0d3235`,
  glass: `#8ce3ca`,
  tile: `#346b58`,
  lip: `#578e6c`,
};
const origin = { x: 0, y: 0 };
const atlas = new WeakMap();
function post(g, x, y, seed) {
  let i = 3 + Math.floor(hash2(seed, 35) * 10);
  for (let a = 0; a < i; a++) {
    let i = (a % 2 ? 1 : -1) * (3 + hash2(seed, a) * 6),
      o = x + Math.sin(a * 0.68 + seed) * 4;
    line(g, `#1b3029`, 1.6, o, y, o + i * 0.6, y + 6);
    shape(g, hash2(a, seed) > 0.5 ? `#4e7245` : `#2e5943`, `#1c3730`, o, y, o + i, y - 2, o + i * 1.4, y + 7, o + i * 0.4, y + 6);
    line(g, `#93a25d`, 1, o, y, o + i * 0.74, y + 2);
    y += 4;
  }
}
function makeBridge(site) {
  let t = site.w > site.h,
    n = t ? site.w : site.h,
    r = stillCanvas(site.w + 160, site.h + 280),
    i = r.getContext(`2d`);
  i.translate(80, 200);
  if (site.type === `gate`) {
    for (let t = 0; t < 12; t++) {
      let n = (t * site.w) / 12,
        r = hash2(t, 34) * 7;
      (box(i, n, -6 + r, site.w / 12 - 2, 38, t % 2 ? `#4b595abb` : `#758074a8`),
        line(i, `#bdc4979c`, 1.5, n, -6 + r, n + site.w / 12 - 2, -6 + r));
    }
    for (let t of [-19, site.w + 19]) (paintWallTower(i, origin, { x: t, y: 34, gate: true }, mortar), post(i, t - 25, -52, t));
  } else {
    let r = t ? 0 : 17,
      a = t ? 17 : 0;
    paintWall(i, origin, { x: r, y: a, x2: t ? n : r, y2: t ? a : n, r: 17 }, mortar);
    for (let o = 0; o < n; o += 18) {
      let s = t ? o : r + (o % 36 ? 16 : -16),
        c = t ? a : o;
      (oval(i, s, c + 9, 10 + hash2(o, n) * 13, 6, `#1115293f`), hash2(o, site.x) > 0.45 && post(i, s, c - 60, o));
    }
    if (!t)
      for (let e of [20, n * 0.31, n * 0.66, n - 2])
        (paintWallTower(i, origin, { x: 17, y: e }, mortar), post(i, 38, e - 78, Math.floor(e)));
  }
  return r;
}
export function drawBridge(site) {
  atlas.has(site) || atlas.set(site, makeBridge(site));
  ctx.drawImage(atlas.get(site), site.x - 80, site.y - 200);
}
