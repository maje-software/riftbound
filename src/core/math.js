// Small pure helpers: clamp, distance, hash, segment/circle test. Imports nothing.

export function clamp(v, a, b) {
  return Math.max(a, Math.min(b, v));
}
function dist(a, b) {
  return Math.hypot(a.x - b.x, a.y - b.y);
}
export function hash2(x, y) {
  const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453123;
  return s - Math.floor(s);
}
export function segmentHitsCircle(x1, y1, x2, y2, cx, cy, r) {
  const dx = x2 - x1,
    dy = y2 - y1,
    len2 = dx * dx + dy * dy;
  const t = len2 ? clamp(((cx - x1) * dx + (cy - y1) * dy) / len2, 0, 1) : 0;
  return Math.hypot(x1 + dx * t - cx, y1 + dy * t - cy) <= r;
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
