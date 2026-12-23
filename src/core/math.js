// Small pure helpers: clamp, hash, segment/circle test. Imports nothing.

export function clamp(v, a, b) {
  return Math.max(a, Math.min(b, v));
}
export function hash2(x, y) {
  const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453123;
  return s - Math.floor(s);
}
// Random numbers from 0 to 1 that are the same every time, for artwork and sounds that are made once. The world and the game
// draw from the named streams of core/seed.js instead.
export function seeded(seed) {
  return () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
}
const numbers = new Intl.NumberFormat('en-US');
// A number for the screen: whole and with commas, the same in every browser.
export const count = (n) => numbers.format(Math.ceil(n));
export function segmentHitsCircle(x1, y1, x2, y2, cx, cy, r) {
  const dx = x2 - x1,
    dy = y2 - y1,
    len2 = dx * dx + dy * dy;
  const t = len2 ? clamp(((cx - x1) * dx + (cy - y1) * dy) / len2, 0, 1) : 0;
  return Math.hypot(x1 + dx * t - cx, y1 + dy * t - cy) <= r;
}
// Whether (x, y) lies inside a closed outline of points [x, y], at least r from every edge.
export function insideOutline(points, x, y, r = 0) {
  let inside = false;
  for (let i = 0, j = points.length - 1; i < points.length; j = i++) {
    const [ax, ay] = points[j],
      [bx, by] = points[i];
    if (ay > y !== by > y && x < ((bx - ax) * (y - ay)) / (by - ay) + ax) inside = !inside;
    if (!r || x < Math.min(ax, bx) - r || x > Math.max(ax, bx) + r || y < Math.min(ay, by) - r || y > Math.max(ay, by) + r)
      continue;
    const dx = bx - ax,
      dy = by - ay;
    const u = clamp(((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy), 0, 1);
    if ((ax + dx * u - x) ** 2 + (ay + dy * u - y) ** 2 < r * r) return false;
  }
  return inside;
}

export function terrainHash(x, y, s) {
  let n = (Math.imul(x, 374761393) + Math.imul(y, 668265263) + s) | 0;
  n = Math.imul(n ^ (n >>> 13), 1274126177);
  return ((n ^ (n >>> 16)) >>> 0) / 4294967295;
}

export function terrainSmooth(a, b, x) {
  const t = clamp((x - a) / (b - a), 0, 1);
  return t * t * (3 - 2 * t);
}

export function terrainNoise(x, y, scale, s) {
  const u = x / scale,
    v = y / scale,
    ix = Math.floor(u),
    iy = Math.floor(v),
    a = u - ix,
    b = v - iy,
    fx = a * a * (3 - 2 * a),
    fy = b * b * (3 - 2 * b);
  const n00 = terrainHash(ix, iy, s),
    n10 = terrainHash(ix + 1, iy, s),
    n01 = terrainHash(ix, iy + 1, s),
    n11 = terrainHash(ix + 1, iy + 1, s);
  return (n00 + (n10 - n00) * fx) * (1 - fy) + (n01 + (n11 - n01) * fx) * fy;
}
