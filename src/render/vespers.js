// Linear-light materials for the Black Altar. GGX distribution, Smith visibility and Schlick Fresnel.
// Environment terms approximate diffuse sky, reflected ground light and a broad northern window.
const { max, min, sin, pow, sqrt, floor } = Math;
const sat = (x) => max(0, min(1, x));
export const palette = [null],
  idx = new Map();
// roughness, metallic fraction, dielectric F0, albedo modulation, roughness modulation, normal variation, transmission
const media = {
  s: [0.63, 0, 0.028, 0.078, 0.071, 0.031, 0.19],
  c: [0.86, 0, 0.036, 0.155, 0.081, 0.07, 0],
  l: [0.58, 0, 0.034, 0.144, 0.142, 0.061, 0],
  w: [0.72, 0, 0.035, 0.203, 0.111, 0.058, 0],
  b: [0.59, 0, 0.038, 0.119, 0.102, 0.042, 0.093],
  m: [0.51, 0.89, 0.041, 0.128, 0.156, 0.056, 0],
  p: [0.322, 0.964, 0.04, 0.078, 0.081, 0.024, 0],
  g: [0.85, 0.015, 0.042, 0.215, 0.11, 0.106, 0],
  '#': [0.71, 0, 0.04, 0.086, 0.08, 0.033, 0],
  '!': [0.44, 0, 0.04, 0, 0, 0, 0],
};
media['*'] = media.m;
const toLinear = Array.from({ length: 256 }, (_, i) => (i < 11 ? i / 3294.6 : pow((i / 255 + 0.055) / 1.055, 2.4)));
const tone = Uint8Array.from({ length: 8192 }, (_, i) => {
  const x = i / 1750,
    a = x < 0.58 ? x : 0.58 + 0.398 * (1 - Math.exp(-2.51 * (x - 0.58)));
  return min(255, Math.round(255 * (a < 0.00313 ? 12.92 * a : 1.055 * pow(a, 1 / 2.4) - 0.055)));
});
const encode = (x) => tone[min(8191, max(0, (x * 1750) | 0))];
// The texture is deterministic and sampled in surface coordinates, so it follows a moving limb.
const grain = new Float32Array(128 * 128),
  detail = new Float32Array(128 * 128);
let seed = 1701;
const random = () => (seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) / 2147483648 - 1;
for (let i = 0; i < detail.length; i++) detail[i] = random();
for (const n of [5, 12, 32, 64]) {
  const points = Float32Array.from({ length: n * n }, random);
  for (let y = 0; y < 128; y++)
    for (let x = 0; x < 128; x++) {
      const u = (x * n) / 128,
        v = (y * n) / 128,
        a = u | 0,
        b = v | 0,
        i = u - a,
        j = v - b,
        ii = (a + 1) % n,
        jj = (b + 1) % n;
      grain[y * 128 + x] +=
        ((points[b * n + a] * (1 - i) + points[b * n + ii] * i) * (1 - j) +
          (points[jj * n + a] * (1 - i) + points[jj * n + ii] * i) * j) *
        (n < 20 ? 0.52 : n < 50 ? 0.145 : 0.027);
    }
}
export const textures = new Map();
function mapFor(kind) {
  if (textures.has(kind)) return textures.get(kind);
  const tex = new Float32Array(128 * 128);
  for (let y = 0; y < 128; y++)
    for (let x = 0; x < 128; x++) {
      const k = x + 128 * y,
        f = grain[k],
        p = detail[k];
      const weave = kind === 'c' ? 0.34 * sin(x * 1.571) * sin(y * 1.571) + 0.15 * sin((x + y) * 0.785) : 0;
      const wood = kind === 'w' ? 0.57 * sin(x * 0.67 + 3.6 * grain[x + 128 * (y >> 2)] + 0.37 * f) : 0;
      const streak = kind === 'm' || kind === 'p' ? -0.47 * max(0, detail[(x >> 3) + y * 128] - 0.73) * 3.5 : 0;
      const pore = kind === 'l' && p < -0.72 ? -0.41 : 0;
      tex[k] = 0.71 * f + 0.046 * p + 0.21 * weave + 0.7 * wood + 0.31 * streak + 0.21 * pore;
    }
  // Band-limit the height field before lighting so subpixel fibres do not twinkle.
  const a = tex.slice();
  for (let i = 0; i < a.length; i++) {
    const row = i & ~127;
    tex[i] =
      0.45 * a[i] +
      0.1375 * (a[row | ((i + 1) & 127)] + a[row | ((i + 127) & 127)] + a[(i + 128) & 16383] + a[(i - 128) & 16383]);
  }
  textures.set(kind, tex);
  return tex;
}
export function pigment(c) {
  if (idx.has(c)) return idx.get(c);
  if (!c || typeof c !== 'string') throw Error('Missing surface material');
  const h =
    c.length === 4
      ? c
          .slice(1)
          .split('')
          .map((n) => n + n)
          .join('')
      : c.slice(1, 7);
  const n = parseInt(h, 16),
    kind = c[0];
  const [rough, metal, f0, grainPower, worn, bump, skin] = media[kind] || media['#'];
  const r = toLinear[n >> 16],
    g = toLinear[(n >> 8) & 255],
    b = toLinear[n & 255];
  const record = {
    r,
    g,
    b,
    rough,
    metal,
    f0,
    grainPower: grainPower * 0.72,
    worn: worn * 0.67,
    bump: bump * 0.255,
    skin,
    kind,
    emits: kind === '!',
    tex: mapFor(kind),
    base: 1 - metal,
    fr: f0 * (1 - metal) + metal * r,
    fg: f0 * (1 - metal) + metal * g,
    fb: f0 * (1 - metal) + metal * b,
  };
  const i = palette.length;
  idx.set(c, i);
  palette.push(record);
  return i;
}
export function resolve(b, rect, p) {
  const { material, uv, nx, ny, pix, w, q, z, top, mid, shadow, ls, sm } = b;
  const [L, T, R, B] = rect;
  const o = max(1, Math.round(q * 0.7)),
    far = max(2, Math.round(q * 2.06)),
    oy = o * w,
    fy = far * w;
  const bright = (p.hit || 0) * 0.16,
    key = p.key ?? 1;
  const inv = 1 / q,
    texStrength = min(1, q * 0.23);
  const point = p.light,
    local = point?.[3] || 0;
  for (let y = T; y <= B; y++)
    for (let i = y * w + L, last = y * w + R; i <= last; i++) {
      const d = z[i];
      if (d < -500) continue;
      const m = palette[material[i]],
        k = uv[i];
      if (m.emits) {
        pix[i] = 0xff000000 | encode(m.r * 1.13) | (encode(m.g * 1.13) << 8) | (encode(m.b * 1.13) << 16);
        continue;
      }
      const dry = m.tex[k] * texStrength;
      let x = nx[i] + m.bump * grain[k] * texStrength,
        yN = ny[i] + m.bump * grain[(k + 157) & 16383] * texStrength;
      let nz = sqrt(max(0.00025, 1 - nx[i] * nx[i] - ny[i] * ny[i]));
      const len = 1 / sqrt(x * x + yN * yN + nz * nz);
      x *= len;
      yN *= len;
      nz *= len;
      const a = 1 + dry * m.grainPower,
        rough = max(0.24, min(0.97, m.rough + dry * m.worn));
      const X = (i - y * w - mid) * inv,
        Y = (y - top) * inv;
      // Four short and four wide horizon samples for local occlusion under plates and fabric.
      const h0 = max(z[i - o], z[i + o]) - d,
        h1 = max(z[i - oy], z[i + oy]) - d;
      const h2 = max(z[i - far], z[i + far]) - d,
        h3 = max(z[i - fy], z[i + fy]) - d;
      const cavity =
        0.114 * (sat((h0 - 1.02) * 0.6) + sat((h1 - 1.02) * 0.6)) +
        0.113 * (sat((h2 - 2.75) * 0.28) + sat((h3 - 2.75) * 0.28));
      const ao = 1 - cavity;
      // Orthographic shadow map reprojected from the key light. Filter four depth comparisons.
      const sx = (X + 0.927 * d) * ls + sm * 0.5,
        sy = (Y + 1.31 * d + 39) * ls + sm * 0.5;
      const j = (sx | 0) + (sy | 0) * sm,
        u = sx - floor(sx),
        v = sy - floor(sy);
      const nl = -0.486 * x - 0.689 * yN + 0.526 * nz;
      const bias = d + 0.49 + 0.62 * (1 - max(nl, 0));
      let occ = 0;
      if (nl > -0.21 && sx >= 0 && sx < sm - 1 && sy >= 0 && sy < sm - 1) {
        occ =
          (1 - v) * ((1 - u) * sat((shadow[j] - bias) * 0.53) + u * sat((shadow[j + 1] - bias) * 0.53)) +
          v * ((1 - u) * sat((shadow[j + sm] - bias) * 0.53) + u * sat((shadow[j + sm + 1] - bias) * 0.53));
      }
      const sun = key * (1 - 0.86 * occ) * max(0, nl);
      const scatter = m.skin * max(0, 0.46 + nl) * (1 - 0.46 * occ);
      const sky = 0.5 - 0.46 * yN;
      const hemi = 0.158 + 0.278 * sky;
      const refl = -yN * (0.42 + 0.58 * nz);
      const env = (0.105 + 0.64 * sat(refl + 0.49) + 0.31 * max(0, -x) * sky) * (1 - 0.45 * rough);
      // Trowbridge-Reitz microfacets with a non-zero roughness floor for the large soft light.
      const nh = sat(-0.278 * x - 0.394 * yN + 0.874 * nz),
        r2 = rough * rough,
        a2 = r2 * r2 + 0.013;
      const m0 = 1 + nh * nh * (a2 - 1),
        N = max(0.06, nz),
        K = (rough + 1) * (rough + 1) * 0.125;
      const spec = (sun * 0.42 * a2) / (m0 * m0 * (N * (1 - K) + K) * (max(0, nl) * (1 - K) + K));
      const f = 1 - N,
        fr = f * f * f * f * f * (1 - rough) * 0.42;
      const frD = 0.000032;
      const df = m.base * (1 - m.f0) * (1 - fr) * a;
      const direct = sun * 1.21;
      const bounce = 1 - 0.52 * cavity;
      let rr = m.r * df * (hemi * 0.82 * ao + direct * 1.045 * bounce + scatter * 0.98 + 0.031 * max(0, yN));
      let gg = m.g * df * (hemi * 0.938 * ao + direct * 0.974 * bounce + scatter * 0.53 + 0.017 * max(0, yN));
      let bb = m.b * df * (hemi * 1.21 * ao + direct * 0.84 * bounce + scatter * 0.35);
      const envPower = env * ao * (0.36 + 0.64 * m.metal);
      rr += (m.fr + (1 - m.fr) * fr) * envPower * 0.85 + (m.fr + (1 - m.fr) * frD) * spec * 1.02;
      gg += (m.fg + (1 - m.fg) * fr) * envPower + (m.fg + (1 - m.fg) * frD) * spec * 0.96;
      bb += (m.fb + (1 - m.fb) * fr) * envPower * 1.17 + (m.fb + (1 - m.fb) * frD) * spec * 0.87;
      if (local > 0) {
        const dx = point[0] - X,
          dy = point[1] - Y,
          dz = point[2] - d;
        const dd = dx * dx + dy * dy + dz * dz + 36,
          illum = (local * (0.1 + max(0, (dx * x + dy * yN + dz * nz) / sqrt(dd))) * 115) / (dd + 16);
        rr += illum * (m.r + 0.061) * point[4];
        gg += illum * (m.g + 0.061) * point[5];
        bb += illum * (m.b + 0.061) * point[6];
      }
      pix[i] =
        0xff000000 | encode(rr + bright) | (encode(gg + 0.47 * bright) << 8) | (encode(bb + 0.21 * bright) << 16);
    }
}

// Software fallback. Smooth only corners of high-contrast pixel staircases.
// A continuous vertical or horizontal seam (and the interior of a face) stays sharp.
export function edgeCoverage(b, L, T, R, B) {
  const { pix, w } = b;
  const luminance = (b.luma ??= new Int16Array(pix.length));
  for (let y = T - 1; y <= B + 1; y++) {
    for (let i = y * w + L - 1, last = y * w + R + 1; i <= last; i++) {
      const c = pix[i];
      luminance[i] = c ? (54 * (c & 255) + 183 * ((c >> 8) & 255) + 19 * ((c >> 16) & 255)) >> 8 : -192;
    }
  }
  const output = (b.aa ??= new Uint32Array(pix.length));
  for (let y = T; y <= B; y++) {
    for (let i = y * w + L, last = y * w + R; i <= last; i++) {
      const c = pix[i],
        center = luminance[i];
      output[i] = c;
      const ax = luminance[i - 1] - center,
        bx = luminance[i + 1] - center;
      if (Math.abs(ax - bx) < 34) continue;
      const ay = luminance[i - w] - center,
        by = luminance[i + w] - center;
      if (Math.abs(ay - by) < 34) continue;
      const x = Math.abs(ax) > Math.abs(bx) ? -1 : 1,
        yStep = Math.abs(ay) > Math.abs(by) ? -w : w;
      const across = luminance[i + x],
        along = luminance[i + yStep];
      if ((across - center) * (along - center) < 0) continue;
      const jump = Math.min(Math.abs(across - center), Math.abs(along - center));
      if (jump < 32 || Math.abs(across - along) > 0.65 * jump) continue;
      if (Math.abs(luminance[i - x] - center) + Math.abs(luminance[i - yStep] - center) > jump * 0.79) continue;
      const a = pix[i + x],
        d = pix[i + yStep];
      if (!c) output[i] = (a & 0xffffff) | 0x2c000000;
      else if (!a || !d) output[i] = (c & 0xffffff) | 0xd3000000;
      else
        output[i] =
          0xff000000 |
          ((((c & 0xff00ff) * 26 + (a & 0xff00ff) * 3 + (d & 0xff00ff) * 3) >>> 5) & 0xff00ff) |
          ((((c & 0xff00) * 26 + (a & 0xff00) * 3 + (d & 0xff00) * 3) >>> 5) & 0xff00);
    }
  }
  for (let i = T * w + L, end = B * w + L; i <= end; i += w) pix.set(output.subarray(i, i + R - L + 1), i);
}
