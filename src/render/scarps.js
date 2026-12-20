// Paint the cut stone between the two physical lips. Both feet and the rim follow world elevations.
import { cam, ctx as g, W, H } from './canvas.js';
import { hash2 as hash } from '../core/math.js';
import { scarps, lip } from '../world/scarps.js';
import { terrainZ } from '../world/elevation.js';

function tools(g) {
  function path(points) {
    g.beginPath();
    for (const [x, y] of points) g.lineTo(x, y);
  }
  function polygon(c, ...pts) {
    path(pts);
    g.closePath();
    g.fillStyle = c;
    g.fill();
  }
  function line(c, w, ...pts) {
    path(pts);
    g.strokeStyle = c;
    g.lineWidth = w;
    g.stroke();
  }
  function oval(x, y, w, h, c, a = 0) {
    g.beginPath();
    g.ellipse(x, y, w, h, a, 0, 6.284);
    g.fillStyle = c;
    g.fill();
  }
  return { polygon, line, oval };
}

// Deep joint, shaded rock, lit rock, upper ledge, topsoil, sunlit grass or ice, fleck.
export const paints = {
  meadow: ['#302630', '#554036', '#987054', '#ac8856', '#659343', '#b3ca60', '#f6e393'],
  autumn: ['#281d2d', '#563735', '#976249', '#ca8252', '#a04d25', '#e3993a', '#ffdb79'],
  moss: ['#151e2d', '#24404a', '#4c6962', '#869771', '#356550', '#7eb454', '#d2ea7c'],
  crystal: ['#251743', '#413462', '#715284', '#b3a1ba', '#795696', '#e3a6ff', '#e8fdff'],
  lava: ['#21121f', '#43242c', '#773d36', '#ae5e41', '#6a3324', '#ef8033', '#ffe661'],
  dusk: ['#160f2a', '#2e203e', '#523764', '#9c6598', '#462758', '#b178d7', '#e3c7ff'],
  snow: ['#19223c', '#374967', '#627e9b', '#9ad0e4', '#b4d7e7', '#e4f9ff', '#ffffff'],
  spore: ['#0d2029', '#163240', '#2c5b67', '#699597', '#2b636c', '#50c3ae', '#83ffe2'],
  ochre: ['#381d2e', '#794438', '#be7048', '#dc9653', '#c7924e', '#ffd784', '#ffedaf'],
  bone: ['#131721', '#2b3441', '#526568', '#859288', '#505855', '#98b499', '#f1e3bf'],
  slate: ['#202236', '#3e4357', '#656f82', '#89989f', '#687261', '#bdbb85', '#f0da9e'],
  coast: ['#182237', '#31465c', '#597681', '#87a393', '#657d50', '#a5c979', '#ffdf95'],
  coral: ['#341932', '#673045', '#af5957', '#e88a66', '#8c4342', '#e9a35f', '#ffe6a0'],
};
const point = (x, y) => [x, y - terrainZ(x, y)];
const lerp = ([x, y], [u, v], t) => [x + (u - x) * t, y + (v - y) * t];
const shift = ([x, y], dx, dy) => [x + dx, y + dy];
const cache = new Map();
function rock(s, side, c, g) {
  const { polygon, line, oval } = tools(g);
  const [ink, shade, stone, sun, soil, edge, light] = c;
  const n = Math.ceil((s.span - s.pass) / 46);
  const joints = [];
  for (let i = 0; i <= n; i++) {
    const t = i / n,
      x = s.x + side * (s.pass + 26 + (s.span - s.pass - 48) * (t + (i === n || !i ? 0 : ((hash(i, s.seed) - 0.5) * 0.55) / n)));
    const v = lip(s, x);
    joints.push({ top: point(x, v - 11), toe: point(x, v + 11), back: point(x, v - 24 - hash(x, 52) * 20) });
  }
  if (side < 0) joints.reverse();
  for (let i = 0; i < n; i++) {
    const { toe: a, top: A } = joints[i],
      { toe: b, top: B } = joints[i + 1];
    const drop = (a[1] + b[1] - A[1] - B[1]) / 2;
    for (let j = 1; j <= 3; j++) {
      const dx = drop * 0.12 * j,
        dy = drop * 0.14 * j;
      polygon('#0b13202b', a, b, shift(b, dx, dy), shift(a, dx, dy));
    }
  }
  for (let i = 0; i < n; i++) {
    const { toe: a, top: A, back: backA } = joints[i],
      { toe: b, top: B, back: backB } = joints[i + 1];
    const rnd = (j) => hash(i * 35 + j + side * 17, s.seed * 17);
    const m = lerp(A, B, 0.18 + 0.55 * rnd(1)),
      root = lerp(a, b, 0.12 + 0.68 * rnd(2));
    const ridge = lerp(m, root, 0.3 + rnd(3) * 0.48),
      out = shift(root, 0, 3 + rnd(8) * 8);
    const cap = shift(m, 0, -1 - rnd(5) * 7);
    const lower = lerp(A, a, 0.47 + rnd(4) * 0.42);
    const night = rnd(7) < 0.36,
      basalt = s.kind === 'lava',
      snow = s.kind === 'snow';
    // Broad split faces, overhang and a smaller scree fan.
    polygon(ink, shift(A, -1, -1), shift(B, 1, -1), shift(b, 1, 1), out, shift(a, -1, 1));
    polygon(night ? shade : stone, A, m, ridge, shift(a, 2, -3));
    polygon(night ? ink : shade, m, B, shift(b, -1, -2), ridge);
    polygon(sun, A, lerp(A, m, 0.54), lower);
    polygon(shade, lower, ridge, shift(a, 1, -3));
    polygon(rnd(5) < 0.5 ? stone : shade, ridge, shift(b, -3, -5), out, shift(a, 3, -3));
    polygon('#110c2082', B, lerp(B, b, 0.78), lerp(ridge, b, 0.46));
    line(ink, 1.6, A, lower, a);
    if (rnd(4) > 0.46) line(ink, 1.8, lerp(B, b, 0.29), shift(ridge, 3, -6), lerp(ridge, root, 0.38));
    if (basalt && rnd(3) < 0.45) line('#ff732a', 2, m, ridge, lerp(ridge, b, 0.48), root);
    if (snow && rnd(2) < 0.6) polygon('#b7f6ff', m, shift(m, 4, 18 + rnd(5) * 21), shift(m, 8, 1));
    polygon('#19132466', A, B, shift(B, 0, 8), shift(m, 0, 14), shift(A, 0, 8));
    polygon(soil, backA, backB, B, cap, A);
    polygon(edge, A, cap, B, shift(B, 0, 4), shift(cap, 0, 6 + rnd(9) * 4), shift(A, 0, 3));
    line(ink, 1.65, shift(A, 0, 4), shift(cap, 0, 7), shift(B, 0, 4));
    line(light, 1.65, A, cap, lerp(cap, B, 0.48));
    for (let j = 0; j < 3; j++) {
      const [x, y] = lerp(backA, backB, rnd(13 + j));
      const w = 5 + rnd(j + 8) * 18;
      oval(x, y, w, w * 0.42, soil);
      if (j === 1) oval(x - 1, y + 2, w * 0.6, w * 0.15, edge, -0.1);
    }
    if (!snow && rnd(16) > 0.28) {
      const [x, y] = lerp(A, backA, 0.54);
      for (let j = -1; j <= 1; j++) polygon(j === 1 ? light : edge, [x - 3, y], [x + 7 * j, y - 5 - 13 * rnd(j + 9)], [x + 3, y]);
    }
    for (let j = 0; j < 4; j++) {
      const [x, y] = shift(lerp(a, b, rnd(j + 24)), rnd(j + 31) * 14, 4 + rnd(j + 37) * 22);
      const r = 2 + rnd(j + 45) * (j === 2 ? 13 : 6);
      oval(x + 2, y + 2, r * 1.4, r * 0.49, '#1c172a6e');
      polygon(shade, [x - r, y], [x - r * 0.6, y - r * 0.8], [x + r * 0.31, y - r], [x + r, y], [x + r * 0.28, y + r * 0.23]);
      polygon(sun, [x - r, y], [x - r * 0.6, y - r * 0.8], [x + r * 0.31, y - r], [x, y - r * 0.35]);
    }
  }
}
function footpath(s, c, g) {
  const { polygon, line, oval } = tools(g);
  const [ink, shade, stone, sun, soil, edge, light] = c;
  // A worn band of exposed earth or packed snow under the loose treads.
  if (!s.coastal) {
    const trail = g.createLinearGradient(0, s.y - s.rise - 326, 0, s.y + 326);
    trail.addColorStop(0, soil + '00');
    trail.addColorStop(0.35, soil + 'aa');
    trail.addColorStop(0.58, sun + '88');
    trail.addColorStop(1, soil + '00');
    for (const [w, alpha] of [
      [125, 0.21],
      [96, 0.32],
      [72, 0.54],
    ]) {
      g.globalAlpha = alpha;
      const path = [];
      for (let j = -15; j <= 15; j++) path.push(point(s.x + Math.sin(j * 0.3 + s.seed) * 13, s.y + 22 * j));
      line(trail, w, ...path);
    }
  }
  // Stone treads spread out in projection as the trail descends. Leave both ends soft.
  for (let i = -10; i <= 10; i++) {
    const y = s.y + 24 * i,
      middle = s.x + Math.sin(i * 0.3 + s.seed) * 13;
    g.globalAlpha = 1 - Math.pow(Math.abs(i) / 11, 1.5);
    for (let j = -1; j <= 1; j++) {
      const x = middle + j * 28 + hash(i, j) * 12 - 6;
      const [u, v] = point(x, y + hash(j, i) * 6);
      const r = 9 + hash(i * 4 + j, s.seed) * 7;
      if (hash(i - 1, j + s.seed) < 0.55) continue;
      oval(u, v + 3, r + 4, 6, '#110f263d');
      polygon(
        shade,
        [u - r, v + 1],
        [u - r * 0.6, v - 5],
        [u + 0.8 * r, v - 4],
        [u + r, v + 2],
        [u + r * 0.3, v + 6],
        [u - 0.8 * r, v + 5],
      );
      polygon(
        sun,
        [u - r, v - 1],
        [u - r * 0.6, v - 6],
        [u + 0.8 * r, v - 5],
        [u + r, v],
        [u + r * 0.3, v + 3],
        [u - 0.8 * r, v + 2],
      );
      line(light, 1, [u - r * 0.6, v - 6], [u + 0.8 * r, v - 5]);
    }
  }
  g.globalAlpha = 1;
  for (const d of [-1, 1]) {
    const [x, y] = point(s.x + d * (s.pass - 7), s.y + 57);
    oval(x, y, 22, 7, '#10162b88');
    for (let i = 0; i < 3; i++) {
      const w = 16 - i * 3,
        v = y - 10 * i;
      polygon(ink, [x - w, v], [x - w + 2, v - 11], [x + w - 3, v - 12], [x + w, v - 1], [x + 1, v + 3]);
      polygon(stone, [x - w + 2, v - 2], [x - w + 3, v - 10], [x + w - 4, v - 11], [x + 1, v + 1]);
      line(sun, 2, [x - w + 2, v - 8], [x + 2, v - 7], [x + w - 4, v - 10]);
    }
    polygon(ink, [x - 8, y - 26], [x - 6, y - 42], [x, y - 47], [x + 7, y - 41], [x + 8, y - 28]);
    polygon(light, [x - 5, y - 30], [x - 4, y - 40], [x, y - 44], [x + 5, y - 39], [x + 4, y - 30]);
    line(ink, 2, [x - 5, y - 37], [x, y - 41], [x + 5, y - 37]);
  }
}
// Cache short strips rather than a canvas the size of the continent. Never resample upright geometry with the ground.
function strip(s) {
  const left = Math.floor(s.x - s.span - 80),
    top = Math.floor(s.y - 495),
    w = s.span * 2 + 160,
    h = 820;
  const tile = document.createElement('canvas');
  const scale = 1.12;
  tile.width = Math.ceil(w * scale);
  tile.height = Math.ceil(h * scale);
  const ctx = tile.getContext('2d');
  ctx.scale(scale, scale);
  ctx.translate(-left, -top);
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';
  return { tile, ctx, left, top, w, h };
}
export function drawScarps(coastal = false) {
  for (const s of scarps) {
    if (
      s.coastal !== coastal ||
      s.x + s.span + 82 < cam.x ||
      s.x - s.span - 82 > cam.x + W ||
      s.y + 338 < cam.y ||
      s.y - 502 > cam.y + H
    )
      continue;
    let entry = cache.get(s);
    if (!entry) {
      entry = strip(s);
      const paint = paints[s.kind];
      rock(s, -1, paint, entry.ctx);
      rock(s, 1, paint, entry.ctx);
      footpath(s, paint, entry.ctx);
      if (cache.size >= 4) cache.delete(cache.keys().next().value);
      cache.set(s, entry);
    }
    g.drawImage(entry.tile, entry.left, entry.top, entry.tile.width / 1.12, entry.tile.height / 1.12);
  }
}
