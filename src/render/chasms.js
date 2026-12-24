// Projected fracture walls, abyss lights and timber crossings. Only nearby chasms are baked and cached.
import { carveWatchers, stirRift } from './riftEyes.js';
import { chartShelves } from './riftGardens.js';
import { launchLights, paintPlatforms } from './launch.js';
import { fault } from '../world/faults.js';
import { cavePitAt, chasms } from '../world/chasms.js';
import { terrainZ } from '../world/elevation.js';
import { hash2, terrainHash } from '../core/math.js';
import { state } from '../core/state.js';
import { ctx, cam, W, H, stillCanvas, inView } from './canvas.js';
import { tinted } from './gradients.js';
import { box, gem, plane, spot, stroke, tint } from './travertine.js';

// Turf, lip, sunward stone, shale, cold shadow, stream, sparks.
const palette = {
  plains: ['#94a947', '#f8db78', '#ad8864', '#71524b', '#453850', '#41bddd', '#a4fffb'],
  forest: ['#58894f', '#b9cf72', '#847869', '#54515a', '#35324a', '#31aeae', '#b6ffe9'],
  abyss: ['#9b3a51', '#fea6b2', '#98607e', '#513154', '#261d3d', '#f22f50', '#ffb68a'],
  shadow: ['#523f79', '#cc91ff', '#775992', '#432d65', '#251d46', '#9238ff', '#f4acff'],
  pale: ['#c3daee', '#ffffff', '#8baabf', '#47618d', '#263658', '#4cd3ff', '#d6ffff'],
  spore: ['#488a80', '#a6ecd4', '#5e8a8c', '#395063', '#1e2843', '#16d399', '#efff9a'],
  glass: ['#d59360', '#ffdd94', '#b57658', '#804250', '#4d2d48', '#f37339', '#fff3a0'],
  cinder: ['#79383e', '#ff8550', '#99505a', '#5d3447', '#291f39', '#ff411f', '#ffe073'],
  march: ['#586860', '#cdd0a2', '#686473', '#413b55', '#222339', '#6de7cd', '#fbffca'],
  isle: ['#88ad55', '#f4e18f', '#ac896b', '#68544e', '#313250', '#28c1ed', '#d5fff3'],
  ashfall: ['#83483b', '#ffb55b', '#8c5d5a', '#61424b', '#342338', '#ff6329', '#ffe790'],
  cairn: ['#867a65', '#e6c399', '#827779', '#504863', '#27293f', '#9f74ff', '#ffebbf'],
  glade: ['#689e40', '#e1f676', '#897452', '#545142', '#323047', '#5ccb87', '#ebff9c'],
  claw: ['#dd8249', '#ffec9a', '#ad6f53', '#643744', '#341d3a', '#de5e28', '#ffdc62'],
};
const night = '#151323';
const point = ([x, y]) => [x, y - terrainZ(x, y)];
const mix = ([x, y], [u, v], t) => [x + t * (u - x), y + t * (v - y)];
const shift = ([x, y], u, v) => [x + u, y + v];
const HALO = [
  [0, '85'],
  [0.5, '33'],
  [1, '00'],
];
const glow = (g, x, y, w, h, c) => tinted(g, x, y, w, c, HALO, h / w);
function outline(points) {
  const area = new Path2D();
  for (const [x, y] of points) area.lineTo(x, y);
  area.closePath();
  return area;
}
function edge(g, path, w, color) {
  g.strokeStyle = color;
  g.lineWidth = w;
  g.stroke(path);
}

// The walls throw four successively darker ledges down into the opening. Faults line up across seams.
function rockWall(g, art) {
  const { north, south, rnd, c } = art;
  const [, , sun, shale, shade, light] = palette[c.zone];
  const depth = north.map(([x, y], i) => Math.max(0, south[i][1] - y));
  const ledge = (i, layer) => {
    const [x, y] = north[i],
      height = depth[i];
    if (!layer) return [x, y];
    const cut = [0, 0.145, 0.3, 0.54, 0.8][layer];
    return [x + (rnd(i + 160) - 0.5) * 7 * layer, y + Math.min(475, height) * (cut + 0.09 * (rnd(i + 310 * layer) - 0.45))];
  };
  for (let layer = 4; layer > 0; --layer) {
    for (let i = 0; i < c.n; i++) {
      const a = ledge(i, layer - 1),
        b = ledge(i + 1, layer - 1);
      const d = ledge(i, layer),
        e = ledge(i + 1, layer);
      const cap = mix(a, b, 0.2 + 0.6 * rnd(i * 8 + layer));
      const split = mix(d, e, 0.16 + 0.63 * rnd(i * 80 + layer));
      const tip = mix(cap, split, 0.17 + 0.59 * rnd(i + 260 * layer));
      const left = rnd(i * 7 + layer) > 0.29;
      plane(g, shade, ...shift(a, -1, -1), ...shift(b, 1, -1), ...shift(e, 1, 1), ...shift(d, -1, 1));
      plane(g, left ? sun : shale, ...a, ...cap, ...tip, ...d);
      plane(g, left ? shale : shade, ...cap, ...b, ...e, ...tip);
      plane(g, left ? shade : shale, ...tip, ...split, ...d);
      plane(g, '#f6f1bc55', ...a, ...mix(a, b, 0.36), ...mix(a, d, 0.35));
      plane(g, '#11122b70', ...mix(d, a, 0.24), ...split, ...mix(b, e, 0.71), ...e, ...d);
      stroke(g, 1.65, night, ...a, ...d, ...split);
      if (rnd(i * 20 + layer) > 0.72) stroke(g, 1.4, shade, ...cap, ...tip, ...mix(tip, d, 0.47));
      if (layer > 1) plane(g, ['', '', '#0d091d6b', '#090621b8', '#030216ee'][layer], ...a, ...b, ...e, ...d);
      if (layer > 1 && rnd(i * 51 + layer) > 0.7) stroke(g, 1.7, light + '91', ...a, ...mix(a, cap, 0.7));
      if (layer === 1) plane(g, '#130c217a', ...a, ...b, ...shift(b, 0, 9), ...shift(a, 0, 11));
    }
  }
  // Sharp distant spires behind mist give a sense of the drop without implying a reachable lower floor.
  for (let i = 2; i < c.n - 1; i++) {
    const [x, y] = mix(north[i], south[i], 0.74 + 0.15 * rnd(i + 53)),
      h = depth[i] * (0.09 + 0.3 * rnd(i + 514)),
      w = 13 + rnd(i + 92) * 28;
    const t = x + w * (rnd(i + 8) - 0.4);
    plane(g, '#080818', x - w, y + 140, t - 7, y - h * 0.67, t, y - h, t + 10, y - h * 0.64, x + w, y + 134);
    plane(g, shade + 'aa', x - w * 0.55, y, t - 7, y - h * 0.67, t, y - h, t + 1, y - h * 0.4, x - w * 0.32, y);
    if (i % 3 === 1) glow(g, x, y, w * 4, h * 0.62 + 8, light);
  }
  edge(g, art.path, 32, '#0f081c36');
  edge(g, art.path, 15, '#0b071d72');
}
function scree(g, art) {
  const { north, south, rnd, c } = art;
  const [turf, rim, stone, shale, shade, flow, bright] = palette[c.zone];
  const frost = c.zone === 'pale',
    moss = ['plains', 'forest', 'glade', 'isle', 'spore'].includes(c.zone);
  for (const bank of [north, south]) {
    const top = bank === north,
      side = top ? -1 : 1;
    for (let i = 0; i < c.n; i++) {
      const a = bank[i],
        b = bank[i + 1],
        k = i + (top ? 127 : 64);
      const cap = shift(mix(a, b, 0.47), 0, side * (9 + 18 * rnd(k)));
      const face = shift(cap, -4, side * (-5 - rnd(k + 1) * 14));
      const pad = shift(a, -5, side * (11 + 18 * rnd(k + 40)));
      plane(g, shale, ...pad, ...cap, ...b, ...face, ...a);
      plane(g, rnd(k + 10) > 0.25 ? turf : stone, ...pad, ...cap, ...b, ...a);
      const mid = shift(mix(a, b, 0.54), rnd(k + 42) * 7 - 2, side * (rnd(k + 5) - 0.5) * 7);
      plane(g, rim, ...a, ...shift(mid, 0, side * 5), ...b, ...shift(b, 0, 2), ...shift(mid, 0, 2), ...shift(a, 0, 2));
      stroke(g, 1.7, top ? night : shade, ...shift(a, 0, 2), ...shift(mid, 0, 3), ...shift(b, 0, 2));
      if (top && rnd(k + 30) > 0.58) {
        const [x, y] = mid;
        for (let n = 0; n < 4; ++n) {
          const u = x + 13 * n - 18,
            len = (frost ? 52 : 26) * (0.45 + rnd(k * n + 7)),
            w = frost ? 6 : 3;
          if (frost || moss) {
            plane(g, frost ? '#9eedff' : turf, u - w, y - 4, u + w, y - 3, u - w * 0.66, y + len);
            stroke(g, 1.2, rim, u - w + 1, y, u - w * 0.63, y + len * 0.72);
          } else if (n === 1) stroke(g, 2.1, flow, u, y, u + 4, y + 8, u - 2, y + 15, u + 1, y + len);
        }
      }
      if (rnd(k + 22) > 0.38) {
        const [x, y] = shift(cap, 12 + 12 * rnd(k + 23), side * (7 + 22 * rnd(k + 44)));
        const w = 4 + 14 * rnd(k + 47);
        spot(g, x + 3, y + 6, w * 1.22, w * 0.52, '#09061959');
        plane(g, shale, x - w, y + 2, x - w * 0.34, y - w * 0.55, x + w * 0.48, y - w * 0.4, x + w, y + 4, x + 2, y + 6);
        plane(g, stone, x - w, y + 2, x - w * 0.34, y - w * 0.55, x + w * 0.48, y - w * 0.4, x + 1, y);
        stroke(g, 1.6, rim, x - w + 2, y, x - w * 0.34, y - w * 0.55, x + 1, y - w * 0.45);
        if (moss)
          for (let s = -2; s <= 2; s++)
            plane(g, s % 2 ? turf : rim, x - 5, y + 4, x - 5 + s * 6, y - 10 - rnd(k + 13 * s) * 16, x + 2, y + 4);
      }
      if (!top && rnd(k + 3) > 0.76) {
        const [x, y] = mid;
        for (const j of [-1, 0, 1]) {
          const w = 3 + 4 * rnd(k + 6 * j),
            u = x + 7 * j,
            v = y + 5,
            h = 10 + (j === 0 ? 22 : 9) * rnd(k + 8);
          plane(g, shade, u - w, v, u + 4 * j, v - h, u + w, v - 5, u + 2, v + 3);
          plane(g, flow, u - w + 1, v - 2, u + 4 * j, v - h + 1, u + 1, v - 6);
          stroke(g, 1.4, bright, u - w + 1, v - 3, u + 4 * j, v - h + 1);
        }
      }
    }
  }
}
// A fragment of trapped sky where groundwater or magma spills over the far rim.
function spring(g, art, i) {
  const { north, south, c, rnd } = art;
  const [, , , , , flow, foam] = palette[c.zone];
  const [x, y] = mix(north[i], north[i + 1], 0.5);
  const h = Math.min(304, (south[i][1] - y) * 0.74),
    w = 10 + 14 * rnd(i + 31);
  if (h < 77 || (c.bridge && Math.abs(x - c.x) < 140)) return;
  art.springs.push({ x, y, h, w });
  glow(g, x, y + h * 0.38, 3 * w, h * 0.68, flow);
  const fall = tint(g, x, y, x, y + h, foam, flow, flow + 'a0', flow + '00');
  for (const side of [-1, 1]) {
    const u = x + side * w;
    plane(g, fall, x - 3 * side, y - 5, u, y - 7, u + side * 4, y + 26, u + side * 0.63 * w, y + h, x - 6 * side, y + h);
    plane(g, fall, u + side * 7, y - 4, u + side * 14, y + 1, u + side * 19, y + h * 0.86, u + side * 12, y + h);
  }
  for (let k = -3; k < 4; k++) spot(g, x + (k * w) / 3, y - 4 + rnd(k + i) * 7, w * 0.34, w * 0.18, foam);
}
function lantern(g, x, y) {
  stroke(g, 5, night, x, y, x, y - 15);
  gem(g, x, y - 20, 9, 15, night);
  gem(g, x, y - 20, 6, 10, '#ffc655');
  gem(g, x, y - 20, 3, 7, '#fffddb');
  stroke(g, 2, night, x - 7, y - 24, x + 7, y - 24);
  stroke(g, 2, night, x - 7, y - 16, x + 7, y - 16);
}
// Masonry spans are set out in alternating courses. The last row of inlaid keystones leads to the far gate.
function viaduct(g, art, board, n) {
  const { c, rnd } = art;
  const [, rim, stone, shale, shade, flow, spark] = palette[c.zone];
  for (let i = 0; i < n; ++i) {
    const blocks = i % 2 ? [-1, -0.57, 0.33, 1] : [-1, -0.26, 0.62, 1];
    plane(g, night, ...board(i, -1.08), ...board(i, 1.08), ...board(i + 1, 1.08), ...board(i + 1, -1.08));
    for (let k = 0; k < 3; k++) {
      const a = board(i, blocks[k]),
        b = board(i, blocks[k + 1]),
        d = board(i + 1, blocks[k]),
        e = board(i + 1, blocks[k + 1]);
      plane(g, rnd(3 * i + k) > 0.5 ? shale : shade, ...a, ...b, ...e, ...d);
      plane(g, rnd(6 * i + k) > 0.3 ? stone : shale, ...a, ...b, ...shift(e, -2, -6), ...shift(d, 2, -6));
      stroke(g, 1.7, rim, ...a, ...mix(a, b, 0.76));
      stroke(g, 1.4, night, ...a, ...d, ...e);
    }
    if (i % 2 === 0) {
      const [x, y] = board(i + 0.45);
      gem(g, x, y, 13, 15, night);
      gem(g, x, y, 9, 11, flow);
      gem(g, x, y, 5, 7, shade);
      gem(g, x, y, 2, 5, spark);
    }
    for (const side of [-1, 1]) {
      const a = board(i, side * 0.93),
        b = board(i + 1, side * 0.93);
      stroke(g, 17, night, ...a, ...b);
      stroke(g, 12, shade, ...a, ...b);
      stroke(g, 3, flow, ...a, ...b);
      stroke(g, 1.3, spark, ...a, ...mix(a, b, 0.52));
    }
  }
  for (const i of [0, n / 2, n])
    for (const side of [-1, 1]) {
      const [x, y] = board(i, side * 1.02);
      spot(g, x, y, 20, 9, '#100b21b9');
      plane(g, night, x - 19, y + 6, x - 20, y - 7, x - 11, y - 31, x + 11, y - 31, x + 20, y - 7, x + 19, y + 6);
      plane(g, shade, x - 14, y - 8, x - 9, y - 26, x + 9, y - 26, x + 15, y - 9, x + 14, y + 2, x - 13, y + 2);
      plane(g, stone, x - 14, y - 8, x - 9, y - 26, x - 1, y - 26, x - 5, y - 3, x - 13, y + 2);
      box(g, x - 12, y - 28, 24, 4, rim);
      gem(g, x, y - 40, 13, 22, night);
      gem(g, x, y - 40, 10, 18, flow);
      gem(g, x - 2, y - 44, 5, 12, spark);
      art.lamps.push([x, y - 40, flow]);
    }
}
function walkway(g, art) {
  const { c, rnd } = art;
  const { x, top, bottom, wide: w } = c.bridge;
  const stone = c.bridge.material === 'cobble';
  const n = 2 * Math.ceil((bottom - top) / (stone ? 70 : 34)),
    winter = c.zone === 'pale';
  function board(i, side = 0) {
    const y = top + ((bottom - top) * i) / n;
    return point([x + w * side, y]);
  }
  if (stone) return viaduct(g, art, board, n);
  for (const u of [-0.88, 0.88]) {
    for (let i = 0; i < n; i++) stroke(g, 9, night, ...board(i, u), ...board(i + 1, u));
  }
  for (let i = 0; i < n; i++) {
    const a = board(i, -1),
      b = board(i, 1),
      d = board(i + 1, -1),
      e = board(i + 1, 1);
    const l = shift(a, -rnd(i) * 8, 0),
      r = shift(b, rnd(i + 11) * 9, 0);
    plane(g, night, ...l, ...r, ...shift(e, 6, 2), ...shift(d, -6, 2));
    plane(g, rnd(i + 20) > 0.45 ? '#bc8556' : '#9e6945', ...l, ...r, ...shift(e, 2, -3), ...shift(d, -2, -3));
    stroke(g, 2, '#ebbd7b', ...l, ...r);
    const f = rnd(i + 31) * 0.52;
    stroke(g, 1.3, '#75442b', ...shift(mix(l, r, f), 0, 6), ...shift(mix(l, r, f + 0.35), 0, 7));
    for (const u of [-0.85, 0.85]) {
      const [x, y] = shift(board(i, u), 0, 6);
      if (winter) {
        spot(g, x, y, 7 + 12 * rnd(2 * i), 10, '#abc9e9');
        spot(g, x - 1, y - 2, 6 + 12 * rnd(2 * i), 7, '#f6faff');
      }
      spot(g, x, y, 2.6, 2.1, night);
      spot(g, x - 1, y - 0.5, 1.4, 1, '#ecd79d');
    }
  }
  const posts = 2 * Math.ceil(n / 13);
  for (const side of [-1, 1]) {
    let last;
    for (let i = 0; i <= posts; i++) {
      const [x, y] = board((i * n) / posts, side);
      if (last) {
        const bend = shift(mix(last, [x, y], 0.5), 0, 11);
        for (const h of [-19, -34]) {
          const p = [...shift(last, 0, h), ...shift(bend, 0, h), x, y + h];
          stroke(g, 5, night, ...p);
          stroke(g, 2.5, '#d8b076', ...p);
        }
      }
      box(g, x - 7, y - 42, 14, 47, night);
      box(g, x - 5, y - 40, 9, 42, '#70402e');
      box(g, x - 5, y - 39, 3, 38, '#ca8d52');
      for (const h of [-38, -32, -15]) box(g, x - 7, y + h, 14, 3, '#e1bb77');
      if (i === 0 || i === posts) {
        lantern(g, x, y - 37);
        art.lamps.push([x, y - 57]);
      }
      last = [x, y];
    }
  }
}
// Both edges of a chasm on their slopes, and the opening between them. Also needed where no picture of it was made.
const openings = new WeakMap();
function openingOf(c) {
  let o = openings.get(c);
  if (!o) {
    const north = c.north.map(point),
      south = c.south.map(point),
      points = north.concat(south.slice().reverse());
    openings.set(c, (o = { north, south, ys: points.map((p) => p[1]), path: outline(points) }));
  }
  return o;
}
function bake(c) {
  const rnd = (i) => terrainHash(c.seed, i, 771),
    { north, south, ys, path } = openingOf(c);
  const left = Math.floor(c.x - c.rx - 100),
    top = Math.floor(Math.min(...ys) - 224);
  const wide = 2 * c.rx + 200,
    high = Math.ceil(Math.max(...ys) + 175 - top);
  const scale = Math.min(1, 3200 / wide);
  const tile = stillCanvas(Math.ceil(wide * scale), Math.ceil(high * scale));
  const g = tile.getContext('2d');
  const art = { c, tile, left, top, wide, high, north, south, path, rnd, springs: [], lamps: [], stars: [] };
  g.scale(tile.width / wide, tile.height / high);
  g.translate(-left, -top);
  g.lineJoin = g.lineCap = 'round';
  for (let i = 5; i > 0; i--) edge(g, path, i * 18, '#140e2616');
  g.fillStyle = '#080a19';
  g.fill(path);
  g.save();
  g.clip(path);
  rockWall(g, art);
  carveWatchers(g, art, palette[c.zone][5]);
  for (let i = 0; i < c.n * 2; i++) {
    const k = 1 + Math.floor(rnd(i + 340) * Math.max(1, c.n - 3));
    const [x, y] = mix(mix(north[k], south[k], 0.74), mix(north[k + 1], south[k + 1], 0.62), rnd(i + 109));
    if (!c.bridge || Math.abs(x - c.x) > 113) art.stars.push([x, y, rnd(i + 611)]);
  }
  g.restore();
  scree(g, art);
  if (!c.pit || c.ridge) {
    const a = Math.floor(c.n * (0.26 + 0.065 * rnd(6)));
    spring(g, art, a);
    if (c.ridge && !c.pit) spring(g, art, c.n - a - 1);
  }
  if (c.bridge) walkway(g, art);
  paintPlatforms(g, c);
  return art;
}
function diamond(path, x, y, w, h) {
  path.moveTo(x, y - h);
  path.lineTo(x + w, y);
  path.lineTo(x, y + h);
  path.lineTo(x - w, y);
  path.closePath();
}
function shimmer(g, art, t) {
  const { stars, springs, c } = art;
  const [, , , , , flow, spark] = palette[c.zone];
  if (stars.length) {
    const bright = new Path2D(),
      dim = new Path2D();
    for (const [x, y, seed] of stars) {
      const v = (t * 0.23 + seed) % 1;
      const h = 1.7 * Math.sin(v * Math.PI),
        u = x + 6 * Math.sin(t * 1.6 + seed * 75);
      if (inView(u, y + 24 - 70 * v, 170)) diamond(seed < 0.56 ? bright : dim, u, y + 24 - 70 * v, h, h * 1.78);
    }
    g.save();
    g.clip(art.path);
    g.fillStyle = spark;
    g.fill(bright);
    g.fillStyle = flow;
    g.fill(dim);
    g.restore();
  }
  for (const { x, y, h, w } of springs) {
    for (let j = 0; j < 10; j++) {
      const p = (t * (1.06 + j * 0.045) + j * 0.323) % 1;
      const u = x + Math.cos(j * 4.25) * w * (0.81 + p * 0.52);
      const v = y + p * p * h;
      stroke(g, 1.2 + Math.cos(j) * 0.71, spark + 'ac', u, v, u + Math.sin(j) * 2, v + 6 + 14 * p);
    }
    glow(g, x, y + 2, 2.1 * w, 13 + 3 * Math.sin(5 * t + x), spark);
  }
  stirRift(g, art, t);
  for (const [x, y, color = '#ffaf35'] of art.lamps)
    glow(g, x, y, 38 + 4 * Math.sin(t * 7 + x), 39 + 3 * Math.cos(t * 8 + y), color);
}
const cache = new Map(), // chasm -> its picture; the one drawn last comes last
  SPARE = 3; // so many stay when fewer are in view: one can be 2100 pixels wide
// The falling silhouette goes behind the actual foreground lip, including slopes on a tilted plateau.
const shaftLips = new WeakMap();
export function chasmOutline(x, y) {
  const pit = cavePitAt(x, y);
  if (pit) {
    if (!shaftLips.has(pit)) {
      const loop = Array.from({ length: 72 }, (_, i) => {
        const a = Math.PI * i / 36;
        return point([pit.x + pit.r * Math.cos(a), pit.y + pit.r * Math.sin(a)]);
      });
      shaftLips.set(pit, outline(loop));
    }
    return shaftLips.get(pit);
  }
  const c = chasms.find((c) => Math.abs(c.x - x) <= c.rx && Math.abs(c.y - y) <= c.ry + 50);
  return c && openingOf(c).path;
}
export function drawChasms() {
  let shown = 0;
  for (const c of chasms) {
    if (c.x + c.rx + 100 < cam.x || c.x - c.rx - 100 > cam.x + W || c.y + c.ry + 205 < cam.y || c.y - c.ry - 500 > cam.y + H)
      continue;
    const art = cache.get(c) || bake(c);
    cache.delete(c);
    cache.set(c, art);
    shown++;
    ctx.drawImage(art.tile, art.left, art.top, art.wide, art.high);
    ctx.save();
    launchLights(ctx, c);
    ctx.restore();
    shimmer(ctx, art, state.time);
    warning(ctx, fault(c, state.time));
  }
  // Never one that is in view, or a wide view with four of them would paint them all anew in every frame.
  while (cache.size > Math.max(SPARE, shown)) cache.delete(cache.keys().next().value);
}
// The view from below sees the same rim, deck and stone piers, with a clear aperture.
export function overheadCut(g, c) {
  const { north, south, path } = openingOf(c);
  g.save();
  g.globalCompositeOperation = 'destination-out';
  g.fillStyle = '#000';
  g.fill(path);
  g.restore();
  edge(g, path, 28, '#181324');
  edge(g, path, 12, palette[c.zone][2]);
  const art = { c, north, south, path, lamps: [], rnd: (i) => terrainHash(c.seed, i, 771) };
  if (c.bridge) walkway(g, art);
  paintPlatforms(g, c);
}
export function chartChasms(g, coastal = false) {
  g.save();
  g.lineJoin = 'round';
  for (const c of chasms) {
    if (c.coastal !== coastal) continue;
    const p = outline(c.points);
    const [, rim, , , shade, flow] = palette[c.zone];
    edge(g, p, 72, rim + '94');
    edge(g, p, 44, shade);
    g.fillStyle = '#130e22';
    g.fill(p);
    edge(g, p, 15, flow + '86');
    chartShelves(g, c);
    if (c.steps) for (const a of c.steps) spot(g, a.x, a.y, a.r, a.r, '#8fffe5');
    if (c.bridge) {
      const { x, top, bottom } = c.bridge;
      stroke(g, 119, night, x, top, x, bottom);
      stroke(g, 70, '#d8ac6f', x, top, x, bottom);
    }
  }
  g.restore();
}

// A visible fracture builds for two beats before each impact. The flash and the hurt area share the same floor.
function warning(g,f){
  if(!f)return;
  const { x, y, age: a, warn, kind, active, r, w, h } = f;
  const time=state.time;
  g.save();g.translate(x,y-terrainZ(x,y));
  if(kind==='planks'){
    for(const s of [-1,1]){
      stroke(g,5,'#341a22',s*55,68,s*55,15);
      plane(g,'#bc3527',s*55,15,s*55-10,32,s*55+10,32);
      stroke(g,2,'#ffed93',s*55,20,s*55,28);
    }
    const row = h / 3; // six planks from edge to edge of the gap
    for (let j = 0; j < 6; j++) {
      const v = j * row - h;
      if (active) {
        box(g, -w, v, 2 * w, row + 1, '#0a0917');
        const shrink = Math.max(0, 1 - (a - warn) * 2.8 + j * 0.065);
        if(shrink>0)stroke(g,7*shrink,'#b68352',-52*shrink,v+28*(1-shrink),54*shrink,v+20*(1-shrink));
      }else{
        const k=hash2(j,x)*72-36;
        stroke(g,4,'#251819',k,v,k+9,v+8,k+3,v+13);
        if(f.warning)stroke(g,3+Math.sin(time*17),'#ff6240',-55,v,55,v);
      }
    }
    if(f.warning || active){
      g.textAlign='center';g.font='bold 14px Georgia';g.lineWidth=4;g.strokeStyle='#1b0d18';
      const msg=active?'BROKEN CROSSING':'GIVING WAY · '+Math.ceil(warn-a);
      g.strokeText(msg,0,-72);g.fillStyle='#ffdb76';g.fillText(msg,0,-72);
    }
  }else{
    const colour={lava:'#ff6930',curse:'#dd69ff',stone:'#ffbf60'}[kind];
    for(let j=0;j<7;j++){
      const d=j*2.4;
      stroke(g,5,'#27132c',0,0,19*Math.cos(d),24*Math.sin(d),42*Math.cos(d+.35),49*Math.sin(d+.35));
      stroke(g,2,colour,0,0,19*Math.cos(d),24*Math.sin(d),42*Math.cos(d+.35),49*Math.sin(d+.35));
    }
    if(f.warning||active){
      g.lineWidth=3;g.strokeStyle=colour;g.fillStyle=colour+'50';g.beginPath();g.arc(0,0,r,0,Math.PI*2);g.stroke();g.fill();
      g.beginPath();g.arc(0,0,r*Math.min(1,a/warn),0,Math.PI*2);g.stroke();
      if(kind==='stone'){
        const dy=-290*(1-Math.min(1,(a/warn)**2));
        gem(g,0,dy-21,28,29,'#382c3f');gem(g,-7,dy-29,15,18,'#ac9492');
      }
      if(active)for(let j=0;j<24;j++){
        const t=(a*2+hash2(j,12))%1;
        gem(g,Math.sin(j*24)*t*60,Math.cos(j*24)*t*52-88*Math.sin(t*3.14),4,11,colour);
      }
    }
  }
  g.restore();
}
