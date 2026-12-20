// Starfang's tail flames. Project each moving strand into its own heat field and advect a pair of eddies up it.
// All animation follows simulation time. No frame history or per-frame random draws.
const { sin, cos, max, min, floor } = Math;
const saturate = (v) => min(1, max(0, v));
const fade = (v) => v * v * (3 - 2 * v);
const tile = new Float32Array(256 * 256);
let seeded = false;
function prepare() {
  // Three tileable octaves of smooth value noise. Keep the table independent of the game's RNG.
  let seed = 41325;
  for (const [n, weight] of [
    [12, 0.55],
    [24, 0.32],
    [48, 0.13],
  ]) {
    const f = Float32Array.from(
      { length: n * n },
      () => ((seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) / 2147483648 - 1) * weight,
    );
    for (let y = 0; y < 256; y++) {
      const b = (y * n) / 256,
        j = floor(b),
        row = j * n,
        next = ((j + 1) % n) * n,
        v = fade(b - j);
      for (let x = 0; x < 256; x++) {
        const a = (x * n) / 256,
          i = floor(a),
          ii = (i + 1) % n,
          u = fade(a - i);
        tile[(y << 8) + x] +=
          ((1 - u) * f[row + i] + u * f[row + ii]) * (1 - v) + ((1 - u) * f[next + i] + u * f[next + ii]) * v;
      }
    }
  }
  seeded = true;
}
function flow(x, y) {
  const X = floor(x),
    Y = floor(y),
    a = X & 255,
    b = (X + 1) & 255,
    j = (Y & 255) << 8,
    k = ((Y + 1) & 255) << 8;
  const u = x - X,
    v = y - Y;
  return (tile[j + a] * (1 - u) + tile[j + b] * u) * (1 - v) + (tile[k + a] * (1 - u) + tile[k + b] * u) * v;
}
const ramp = [
  [191, 25, 11],
  [242, 49, 6],
  [254, 69, 8],
  [255, 114, 9],
  [255, 164, 13],
  [255, 209, 42],
  [255, 231, 94],
  [255, 243, 165],
];
const fire = Uint32Array.from({ length: 256 }, (_, i) => {
  const p = (i / 256) * (ramp.length - 1),
    k = floor(p),
    f = p - k;
  const c = ramp[k].map((v, j) => v + (ramp[k + 1][j] - v) * f);
  return c[0] | 0 | (c[1] << 8) | (c[2] << 16);
});
const grid = new Float32Array(256 * 256),
  depth = new Float32Array(256 * 256);
// Stamp the centreline radii into a small local buffer. Flames stretch in the wake of a lunge.
function plume(buf, points, n, pose, bounds) {
  const { mid, top, w, h, pix, z, q, project } = buf;
  const { time: t, face, run, wind, snap, down } = pose;
  const speed = run * 0.63 + snap * 0.58;
  const drift = -cos(face) * (0.22 + speed * 0.77 + 0.13 * sin(2.7 * t + n));
  const rise = 1 + 0.32 * wind - 0.22 * speed;
  const shine = 1 - down;
  const quality = q >= 4 ? 3 : 2;
  const samples = [];
  let L = 1e4,
    R = -1e4,
    T = 1e4,
    B = -1e4;
  for (let j = 0; j < 7; j++) {
    const pt = project(points[j === 6 ? 'tail' + n : 't' + n + '_' + (j + 4)]);
    const [x, y] = pt;
    const r = [5, 6.5, 7.5, 7.1, 6.4, 5.7, 5.1][j] * (0.92 + wind * 0.08);
    const ht = rise * (6 + j * 1.28 + 2.73 * sin(t * 8 + n * 3 + j)) * shine;
    const dx = ht * drift;
    const bias = 0.83 + 0.055 * j;
    samples.push([x, y, pt[2], r, ht, bias]);
    L = min(L, x - r * 1.63 + min(0, dx * 1.35));
    R = max(R, x + r * 1.63 + max(0, dx * 1.35));
    T = min(T, y - ht * 1.33 - r * 1.4);
    B = max(B, y + r * 1.53);
  }
  const res = min(quality, 244 / (R - L), 244 / (B - T)),
    W = Math.ceil((R - L) * res) + 3,
    H = Math.ceil((B - T) * res) + 3;
  grid.fill(0, 0, H * W);
  for (const [x, y, d, r, ht, bias] of samples) {
    const radius = r * 1.29,
      drop = 0.98 * r,
      height = ht + radius;
    const from = max(0, Math.ceil((y - T - height) * res)),
      to = min(H - 1, floor((y - T + drop) * res));
    for (let j = from; j <= to; j++) {
      const dy = y - T - j / res;
      const b = dy / (dy > 0 ? height : drop);
      const centre = (x - L + max(0, dy) * drift) * res;
      const inv = 1 / (radius * res * (1 - 0.4 * max(0, b)));
      const left = max(0, Math.ceil(centre - 1 / inv)),
        right = min(W - 1, floor(centre + 1 / inv));
      const heat = bias - b * b;
      for (let i = left, k = j * W + i; i <= right; i++, k++) {
        const u = (i - centre) * inv;
        const power = heat - u * u;
        if (power > grid[k]) {
          grid[k] = power;
          depth[k] = d + 2 + 2.5 * power;
        }
      }
    }
  }
  const x0 = max(0, floor(mid + L * q)),
    x1 = min(w - 1, Math.ceil(mid + R * q));
  const y0 = max(0, floor(top + T * q)),
    y1 = min(h - 1, Math.ceil(top + B * q));
  bounds[0] = min(bounds[0], x0);
  bounds[1] = min(bounds[1], y0);
  bounds[2] = max(bounds[2], x1);
  bounds[3] = max(bounds[3], y1);
  const phase = t * (59 + 6.7 * n + 10 * run),
    xOff = 54 * n + sin(t * 2 + n) * 3,
    yOff = 120 * n;
  const startX = mid + samples[3][0] * q,
    startY = top + samples[3][1] * q;
  const invQ = 1 / q;
  for (let y = y0; y <= y1; y++) {
    const v = ((y - top) * invQ - T) * res;
    const j = floor(v),
      f = v - j,
      row = j * W;
    if (j < 0 || j >= H - 1) continue;
    const a = (y - startY) * invQ;
    for (let x = x0, i = y * w + x; x <= x1; x++, i++) {
      const u = ((x - mid) * invQ - L) * res;
      const ix = floor(u),
        du = u - ix,
        k = row + ix;
      if (ix < 0 || ix >= W - 1) continue;
      const heat = (grid[k] * (1 - du) + grid[k + 1] * du) * (1 - f) + (grid[k + W] * (1 - du) + grid[k + W + 1] * du) * f;
      if (heat < 0.07) continue;
      const surface = z[i] > -998;
      const prior = pix[i];
      const onFlame = prior >>> 24 === 254 && (prior & 255) > 223;
      if (surface && z[i] > depth[k] + (onFlame ? 5.4 : 0.8)) continue;
      const dx = (x - startX) * invQ + a * drift;
      const eddy = flow(dx * 3.65 + xOff, a * 1.78 + phase + yOff);
      const curl = flow(xOff + dx * 5.56 + eddy * 13.1, a * 2.28 + phase * 1.46 + 61);
      const density = heat + eddy * 0.55 + curl * 0.47 - 0.424;
      if (density <= 0) continue;
      const shade = fire[min(255, floor(148 * density + 18 * max(0, curl) + floor(density * 6) * 18 + 9))];
      const alpha = shine * saturate(density * 21) * (0.74 + 0.26 * saturate(density * 3));
      if (surface) {
        const prev = pix[i];
        if (!onFlame && ((prev & 255) < 108 || ((prev >> 16) & 255) > 135)) continue;
        const mix = alpha * (onFlame ? 0.78 : 0.53),
          keep = 1 - mix;
        pix[i] =
          0xff000000 |
          (((prev & 255) * keep + (shade & 255) * mix) | 0) |
          ((((prev >> 8) & 255) * keep + ((shade >> 8) & 255) * mix) << 8) |
          ((((prev >> 16) & 255) * keep + ((shade >> 16) & 255) * mix) << 16);
      } else if (pix[i] >>> 24 < alpha * 255 || pix[i] === 0xff1c101b) {
        pix[i] = (min(253, alpha * 255) << 24) | shade;
      }
    }
  }
}
export function tailFire(buf, points, pose, bounds) {
  if (!seeded) prepare();
  for (let i = 0; i < 3; i++) plume(buf, points, i, pose, bounds);
}
// Small embers detach at different ages, curling upwind as they cool.
export function sparks(g, m, points, p) {
  g.save();
  const c = cos(p.face);
  const alpha = g.globalAlpha * (1 - p.down);
  for (let n = 0; n < 3; n++) {
    const [x, y] = m.project(points['tail' + n]);
    for (let i = 0; i < (m.fine ? 10 : 3); i++) {
      const seed = n * 17.985 + i * 9.718;
      const t = (p.time * (1.18 + 0.27 * sin(seed)) + 0.371 * i + 0.3 * n) % 1;
      const X = x + sin(t * 6.6 + seed) * (4 + 6 * t) - c * (1 + 12 * t + t * p.run * 16);
      const Y = y - t * (19 + 10 * cos(seed * 2) + 15 * p.wind + 8) - 2 * cos(t * 3.8 + seed);
      const r = (1 - t) * (0.83 + 0.29 * cos(seed * 7));
      g.globalAlpha = alpha * min(1, t * 8) * (1 - t * t);
      g.fillStyle = t > 0.61 ? '#fa5513' : i % 3 ? '#ffb11a' : '#ffe1a1';
      g.beginPath();
      g.ellipse(X, Y, r, 1.99 * r, -c * 0.41, 0, Math.PI * 2);
      g.fill();
    }
  }
  g.restore();
}
