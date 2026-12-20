// Periodic veins of onyx and lapis, light grey calcite inclusions, one world-space tile.
import { execFileSync } from 'node:child_process';
const { floor, abs, sin, cos, min, max, exp } = Math;
const n = 640;
let s = 1228;
const v = Float64Array.from({ length: 65536 }, () => (s = (Math.imul(s, 1664525) + 1013904223) >>> 0) / 2147483648 - 1);
function field(x, y, p) {
  x *= p;
  y *= p;
  const i = floor(x),
    j = floor(y),
    ii = i & (p - 1),
    jj = j & (p - 1),
    u = (i + 1) & (p - 1),
    w = (j + 1) & (p - 1);
  const a = x - i,
    b = y - j,
    m = a * a * (3 - 2 * a),
    r = b * b * (3 - 2 * b);
  return (1 - r) * ((1 - m) * v[256 * ii + jj] + m * v[u * 256 + jj]) + r * ((1 - m) * v[ii * 256 + w] + m * v[u * 256 + w]);
}
function cloud(x, y) {
  let sample = 0;
  for (let k = 0; k < 6; k++) sample += field(x, y, 4 << k) * 0.52 ** k;
  return sample;
}
const image = Buffer.alloc(n * n * 3);
for (let j = 0; j < n; j++)
  for (let i = 0; i < n; i++) {
    const x = i / n,
      y = j / n,
      z = cloud(x, y);
    const u = x + z * 0.072,
      v = y + cloud(0.58 + x, y + 0.439) * 0.077;
    const k = cloud(u, v),
      q = cloud(0.7 + u + 0.056 * k, 0.427 + v + 0.057 * k);
    const shadow = 9 * exp(-abs(q) * 12),
      calcite = 23 * exp(-abs(q + 0.1) * 48) + 11 * exp(-abs(k) * 25);
    const m = 14 * k + 9 * q + 7 * z + 8 * field(x, y, 256) - shadow + calcite;
    for (let c = 0; c < 3; c++) image[3 * (i + j * n) + c] = max(0, min(255, [77, 83, 100][c] + m + [12, 3, -12][c] * z));
  }
execFileSync(
  'convert',
  ['-size', n + 'x' + n, '-depth', '8', 'rgb:-', '-quality', '88', '../../public/assets/choir-agate.webp'],
  { input: image },
);
