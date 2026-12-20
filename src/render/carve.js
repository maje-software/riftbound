// A small orthographic mesh renderer. Local coordinates are forward, right and height.
// Depth-tested geometry allows hands, bowstring and cloak to pass behind the body.
const tables = new Map(),
  pigments = new Map();
const ring = (n) => {
  if (!tables.has(n))
    tables.set(
      n,
      Array.from({ length: n + 1 }, (_, i) => [Math.cos((2 * Math.PI * i) / n), Math.sin((2 * Math.PI * i) / n)]),
    );
  return tables.get(n);
};
export const add = (a, b, t = 1) => [a[0] + t * b[0], a[1] + t * b[1], a[2] + t * b[2]];
export const lerp = (a, b, t) => [a[0] * (1 - t) + b[0] * t, a[1] * (1 - t) + b[1] * t, a[2] * (1 - t) + b[2] * t];
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const unit = (a) => {
  const r = 1 / (Math.hypot(...a) || 1);
  return [a[0] * r, a[1] * r, a[2] * r];
};
const clamp = (n) => Math.min(255, Math.max(0, n)) | 0;
// A directional key, cool ambient and a painted half-tone on the far side of rounded forms.
// Only metal gets a narrow specular lobe. Keep natural whites below the point of clipping.
function color(c, nx, ny, nz) {
  let p = pigments.get(c);
  if (!p) {
    let h = c.slice(1);
    if (h.length === 3)
      h = h
        .split('')
        .map((x) => x + x)
        .join('');
    const rgb = parseInt(h, 16);
    p = [rgb >> 16, (rgb >> 8) & 255, rgb & 255, c[0] === '*' ? 1 : c[0] === '!' ? 2 : 0];
    pigments.set(c, p);
  }
  let r = p[0],
    g = p[1],
    b = p[2];
  if (p[3] !== 2) {
    const key = -0.46 * nx - 0.755 * ny + 0.457 * nz;
    const half = Math.max(0, Math.min(1, (key + 0.075) * 3.25));
    const sun = Math.max(0, key);
    const lit = 0.349 + 0.212 * half * half * (3 - 2 * half) + 0.382 * sun + 0.044 * nz;
    const cool = 1 - sun;
    const k = Math.max(0, 0.867 * nx - 0.475 * ny);
    const rim = k * k * k * k * (0.34 + 0.42 * k);
    const h = Math.max(0, -0.269 * nx - 0.442 * ny + 0.855 * nz);
    const h4 = h * h * h * h,
      h8 = h4 * h4,
      h16 = h8 * h8,
      h32 = h16 * h16;
    const shine = p[3] ? 19 * h16 + 78 * h32 * h32 : 4.0 * h16;
    const reflected = Math.max(0, ny);
    r = clamp(r * (lit + 0.044 * sun) + 3 + rim * 29 + shine + reflected * 10);
    g = clamp(g * (lit + 0.038 * cool) + 4 + rim * 58 + shine * 0.96 + reflected * 2);
    b = clamp(b * (lit + 0.159 * cool - 0.049 * sun) + 9 + rim * 84 + shine * 0.83);
  } else {
    // Keep runes and irises saturated without a bloom pass.
    r = clamp(0.963 * r + 3);
    g = clamp(0.936 * g + 4);
    b = clamp(0.951 * b + 4);
  }
  // Use near-opaque alpha 254 to distinguish emissive surfaces from reflective ones during compositing.
  return (p[3] === 2 ? 0xfe000000 : 0xff000000) | (b << 16) | (g << 8) | r;
}
// Project the moving silhouette along the stone floor. Use a small reusable mask;
// flattening it at full display resolution would mostly shade the same pixels.
let shade;
function castShadow(g, canvas, L, T, W, H, x, y, sx, sy, strength) {
  if (!shade) {
    const mask = typeof document === 'undefined' ? new OffscreenCanvas(1, 1) : document.createElement('canvas');
    mask.width = 256;
    mask.height = 192;
    shade = mask.getContext('2d');
  }
  const sw = Math.min(256, Math.ceil(sx * 1.44)),
    sh = Math.min(192, Math.ceil(sy * 1.44));
  shade.clearRect(0, 0, 256, 192);
  shade.globalCompositeOperation = 'source-over';
  shade.drawImage(canvas, L, T, W, H, 0, 0, sw, sh);
  shade.globalCompositeOperation = 'source-in';
  shade.fillStyle = '#010613';
  shade.fillRect(0, 0, sw, sh);
  g.save();
  g.transform(1, 0, -0.44, 0.214, 0, 0.6);
  g.globalAlpha *= strength;
  g.drawImage(shade.canvas, 0, 0, sw, sh, x, y, sx, sy);
  g.restore();
}
const surfaces = new Map();
export function carve(g, face = 0, elev = 0.34, detail = 0) {
  const scale = Math.hypot(g.getTransform().a, g.getTransform().b);
  const fine = scale > 2.2 || detail >= 4;
  const q = detail || Math.max(2, Math.min(7, Math.ceil(scale * (fine ? 1.31 : 1.64))));
  let triangles = 0;
  const w = Math.ceil(q * 202),
    h = Math.ceil(q * 156),
    top = Math.ceil(q * 106),
    mid = w >> 1;
  if (!surfaces.has(q)) {
    const canvas = typeof document === 'undefined' ? new OffscreenCanvas(1, 1) : document.createElement('canvas');
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext('2d'),
      image = ctx.createImageData(w, h);
    surfaces.set(q, { canvas, ctx, image, pix: new Uint32Array(image.data.buffer), z: new Float32Array(w * h) });
  }
  const buffer = surfaces.get(q);
  const { canvas, ctx, image, pix, z } = buffer;
  if (!buffer.range) z.fill(-999);
  else {
    const [x, y, ww, hh] = buffer.range;
    for (let i = y * w + x; i < (y + hh) * w + x; i += w) {
      pix.fill(0, i, i + ww);
      z.fill(-999, i, i + ww);
    }
  }
  const cf = Math.cos(face),
    sf = Math.sin(face),
    cv = Math.cos(elev),
    sv = Math.sin(elev);
  const project = ([x, y, height]) => [
    cf * x - sf * y,
    sv * (sf * x + cf * y) - cv * height,
    cv * (sf * x + cf * y) + sv * height,
  ];
  function point(v) {
    const x = cf * v[0] - sf * v[1],
      z = sf * v[0] + cf * v[1];
    return [mid + q * x, top + q * (sv * z - cv * v[2]), cv * z + sv * v[2]];
  }
  let x0 = w,
    x1 = 0,
    y0 = h,
    y1 = 0;
  function raster(a, b, c, dye, smooth = false) {
    triangles++;
    const u = b[0] - a[0],
      v = b[1] - a[1],
      s = c[0] - a[0],
      t = c[1] - a[1],
      det = u * t - s * v;
    if (Math.abs(det) < 0.001) return;
    const L = Math.max(0, Math.ceil(Math.min(a[0], b[0], c[0]))),
      R = Math.min(w - 1, Math.max(a[0], b[0], c[0]) | 0);
    const T = Math.max(0, Math.ceil(Math.min(a[1], b[1], c[1]))),
      B = Math.min(h - 1, Math.max(a[1], b[1], c[1]) | 0);
    if (T > B || L > R) return;
    x0 = Math.min(x0, L);
    x1 = Math.max(x1, R);
    y0 = Math.min(y0, T);
    y1 = Math.max(y1, B);
    const dz = b[2] - a[2],
      ez = c[2] - a[2];
    let rgba,
      r0 = 0,
      g0 = 0,
      b0 = 0,
      ru = 0,
      gu = 0,
      bu = 0,
      rv = 0,
      gv = 0,
      bv = 0;
    if (smooth) {
      const p = a[3],
        l = b[3],
        r = c[3];
      rgba = p;
      if (p === l && p === r) smooth = false;
      else {
        r0 = p & 255;
        g0 = (p >> 8) & 255;
        b0 = (p >> 16) & 255;
        ru = (l & 255) - r0;
        gu = ((l >> 8) & 255) - g0;
        bu = ((l >> 16) & 255) - b0;
        rv = (r & 255) - r0;
        gv = ((r >> 8) & 255) - g0;
        bv = ((r >> 16) & 255) - b0;
      }
    } else {
      const nx = q * (v * ez - t * dz),
        ny = q * (s * dz - u * ez),
        norm = Math.sign(det) / Math.sqrt(nx * nx + ny * ny + det * det);
      rgba = color(dye, nx * norm, ny * norm, det * norm);
    }
    const ix = t / det,
      iy = -s / det,
      jx = -v / det,
      jy = u / det;
    // Restrict long, thin triangles (shield, bowstring and cloak) to their scanline spans.
    const large = (R - L) * (B - T) > 420;
    const kx = ix + jx;
    for (let y = T; y <= B; y++) {
      let i = (L - a[0]) * ix + (y - a[1]) * iy,
        j = (L - a[0]) * jx + (y - a[1]) * jy;
      let start = L,
        end = R;
      if (large) {
        let lo = 0,
          hi = R - L;
        if (ix > 0) lo = Math.max(lo, (-0.00021 - i) / ix);
        else if (ix < 0) hi = Math.min(hi, (-0.00021 - i) / ix);
        if (jx > 0) lo = Math.max(lo, (-0.00021 - j) / jx);
        else if (jx < 0) hi = Math.min(hi, (-0.00021 - j) / jx);
        if (kx < 0) lo = Math.max(lo, (1.00021 - i - j) / kx);
        else if (kx > 0) hi = Math.min(hi, (1.00021 - i - j) / kx);
        if (lo > hi) continue;
        start += Math.ceil(lo);
        end = L + Math.floor(hi);
        i += ix * (start - L);
        j += jx * (start - L);
      }
      for (let x = start, index = y * w + start; x <= end; x++, index++, i += ix, j += jx) {
        if (i < -0.0002 || j < -0.0002 || i + j > 1.0002) continue;
        const depth = a[2] + dz * i + ez * j;
        if (depth >= z[index]) {
          pix[index] = smooth
            ? 0xff000000 |
              ((r0 + ru * i + rv * j + 0.5) | 0) |
              ((g0 + gu * i + gv * j + 0.5) << 8) |
              ((b0 + bu * i + bv * j + 0.5) << 16)
            : rgba;
          z[index] = depth;
        }
      }
    }
  }
  function tri(a, b, c, dye) {
    raster(point(a), point(b), point(c), dye);
  }
  function facePoly(v, dye) {
    const pts = v.map(point);
    for (let i = 2; i < pts.length; i++) raster(pts[0], pts[i - 1], pts[i], dye);
  }
  // Project a normal into the same basis as its vertex, before applying the light.
  function tint(nx, ny, nz, dye) {
    const front = sf * nx + cf * ny;
    const u = cf * nx - sf * ny,
      v = sv * front - cv * nz,
      w = cv * front + sv * nz;
    return color(dye, u, v, w);
  }
  function smoothQuad(a, b, c, d) {
    raster(a, b, c, null, true);
    raster(c, d, a, null, true);
  }
  // The rows follow the spine, lathed profile, fabric or crest. Central differences
  // share normals through bends, but each material keeps its own colour at a seam.
  function shade(v, dye, sign) {
    if (v[7] === sign && v.fillColor === dye) return;
    v[7] = sign;
    v.fillColor = dye;
    v[3] = color(dye, v[4] * sign, v[5] * sign, v[6] * sign);
  }
  function surface(rows, dyes, closed = true) {
    const n = rows[0].length,
      last = rows.length - 1;
    let prev;
    for (let k = 0; k <= last; k++) {
      const row = rows[k],
        next = rows[Math.min(last, k + 1)],
        prior = rows[Math.max(0, k - 1)];
      const cells = [];
      for (let j = 0; j < n; j++) {
        const left = row[j ? j - 1 : closed ? n - 1 : 0],
          right = row[j + 1 < n ? j + 1 : closed ? 0 : n - 1];
        const u = add(right, left, -1),
          v = add(next[j], prior[j], -1);
        const normal = project(unit(cross(u, v)));
        const p = point(row[j]);
        p.push(0, normal[0], normal[1], normal[2], 0);
        cells.push(p);
      }
      if (prev)
        for (let j = 0; j < (closed ? n : n - 1); j++) {
          const jj = (j + 1) % n,
            a = prev[j],
            b = prev[jj],
            c = cells[jj],
            d = cells[j];
          const dye = typeof dyes === 'function' ? dyes(k - 1, j) : dyes;
          const side = (b[0] - a[0]) * (d[1] - a[1]) - (b[1] - a[1]) * (d[0] - a[0]) < 0 ? -1 : 1;
          shade(a, dye, side);
          shade(b, dye, side);
          shade(c, dye, side);
          shade(d, dye, side);
          smoothQuad(a, b, c, d);
        }
      prev = cells;
    }
  }
  function ball([x, y, zp], r, dye, n = 9, k = 6) {
    const [dx, dy, dz] = typeof r === 'number' ? [r, r, r] : r;
    const size = Math.max(dx, dy, dz);
    n = Math.max(n, Math.min(fine ? 30 : 14, Math.ceil((fine ? 6 : 4) * Math.sqrt(size))));
    k = Math.max(k, Math.ceil(n * 0.59));
    const circle = ring(n);
    let prev;
    for (let i = 0; i <= k; i++) {
      const a = (Math.PI * i) / k,
        Z = Math.cos(a),
        rad = Math.sin(a),
        ht = zp + dz * Z,
        cur = [];
      for (let j = 0; j <= n; j++) {
        const X = rad * circle[j][0],
          Y = rad * circle[j][1],
          nx = X / dx,
          ny = Y / dy,
          nz = Z / dz;
        const inv = 1 / Math.sqrt(nx * nx + ny * ny + nz * nz);
        const v = point([x + dx * X, y + dy * Y, ht]);
        v.push(tint(nx * inv, ny * inv, nz * inv, dye), (sf * nx + cf * ny) * cv + nz * sv);
        cur.push(v);
        if (prev && j && Math.max(prev[j - 1][4], prev[j][4], v[4], cur[j - 1][4]) >= 0)
          smoothQuad(prev[j - 1], prev[j], cur[j], cur[j - 1]);
      }
      prev = cur;
    }
  }
  function rod(a, b, ra, rb, dye, n = 8) {
    const delta = add(b, a, -1),
      len = Math.hypot(...delta);
    if (len < 0.00001) return;
    const dir = unit(delta),
      p = unit(cross(dir, Math.abs(dir[2]) > 0.92 ? [1, 0, 0] : [0, 0, 1])),
      r = cross(dir, p);
    const slope = (ra - rb) / len,
      inv = 1 / Math.sqrt(1 + slope * slope);
    n = Math.max(n, Math.min(fine ? 24 : 12, Math.ceil((fine ? 7.2 : 4.6) * Math.sqrt(Math.max(ra, rb)))));
    const depth = (sf * dir[0] + cf * dir[1]) * cv + dir[2] * sv;
    let previousDepth = 0;
    const circle = ring(n),
      l = [],
      u = [];
    for (let j = 0; j <= n; j++) {
      const s = circle[j][0],
        t = circle[j][1],
        v = [s * p[0] + t * r[0], s * p[1] + t * r[1], s * p[2] + t * r[2]];
      const col = tint((v[0] + dir[0] * slope) * inv, (v[1] + dir[1] * slope) * inv, (v[2] + dir[2] * slope) * inv, dye);
      const va = point(add(a, v, ra)),
        vb = point(add(b, v, rb));
      va.push(col);
      vb.push(col);
      l.push(va);
      u.push(vb);
      const view = (sf * v[0] + cf * v[1]) * cv + sv * v[2] + slope * depth;
      if (j && (view >= 0 || previousDepth >= 0)) smoothQuad(l[j - 1], l[j], u[j], u[j - 1]);
      previousDepth = view;
    }
    for (let j = 2; j < n; j++) {
      if (depth < 0 && ra > 0) raster(l[0], l[j - 1], l[j], dye);
      if (depth >= 0 && rb > 0) raster(u[0], u[j - 1], u[j], dye);
    }
  }
  function finish(flash = 0, effect, ground = 0) {
    if (x0 > x1) return;
    const edge = Math.max(1, Math.round(0.55 * q)),
      mw = edge * w;
    const L = Math.max(edge, x0 - edge),
      R = Math.min(w - edge - 1, x1 + edge),
      T = Math.max(edge, y0 - edge),
      B = Math.min(h - edge - 1, y1 + edge);
    // Look back toward the light along three short rays in the local depth buffer.
    // Neighbouring plates, locks of hair and tufts cast contact shadows without
    // a full extra render. The small slope bias protects surfaces facing the key.
    const delta1 = Math.round(0.76 * q) + Math.round(1.21 * q) * w;
    const delta2 = Math.round(1.58 * q) + Math.round(2.54 * q) * w;
    const delta3 = Math.round(2.76 * q) + Math.round(4.53 * q) * w;
    for (let y = T; y <= B; y++)
      for (let i = y * w + L, end = y * w + R; i <= end; i++) {
        const d = z[i],
          near = Math.max(z[i - edge], z[i + edge], z[i - mw], z[i + mw]);
        if (d === -999) {
          if (near > -999) {
            const j = z[i - edge] === near ? i - edge : z[i + edge] === near ? i + edge : z[i - mw] === near ? i - mw : i + mw;
            if (!effect || pix[j] >>> 24 !== 254) pix[i] = 0xff1c101b;
          }
          continue;
        }
        const p = pix[i];
        if (p >>> 24 === 254) continue;
        const line = 0.46 * Math.min(1, Math.max(0, (near - d - 0.91) * 0.23));
        let occlusion = 0;
        if (i >= delta3) {
          const close = z[i - delta1] - d;
          const mid = z[i - delta2] - d;
          const far = z[i - delta3] - d;
          occlusion =
            0.131 * Math.max(0, Math.min(1, (close - 1.08) * 0.59)) +
            0.127 * Math.max(0, Math.min(1, (mid - 2.26) * 0.39)) +
            0.107 * Math.max(0, Math.min(1, (far - 3.82) * 0.26));
        }
        if (!line && !occlusion && !flash) continue;
        const ink = 1 - line,
          f = flash * 0.65;
        pix[i] =
          0xff000000 |
          clamp(ink * (1 - occlusion) * (p & 255) + f * 102) |
          (clamp(ink * (1 - 0.916 * occlusion) * ((p >> 8) & 255) + f * 64) << 8) |
          (clamp(ink * (1 - 0.68 * occlusion) * ((p >> 16) & 255) + f * 40) << 16);
      }
    // Effects can extend beyond the mesh. Include their footprint in both the blit and next clear.
    const rect = [Math.max(0, L - edge), Math.max(0, T - edge), Math.min(w - 1, R + edge), Math.min(h - 1, B + edge)];
    if (effect) effect({ pix, z, w, h, mid, top, q, project }, rect);
    const [left, up, right, bottom] = rect,
      width = right - left + 1,
      height = bottom - up + 1;
    buffer.range = [left, up, width, height];
    ctx.putImageData(image, 0, 0, left - 3, up - 3, width + 6, height + 6);
    g.save();
    g.imageSmoothingEnabled = true;
    g.imageSmoothingQuality = 'low';
    const x = (left - mid) / q,
      y = (up - top) / q;
    if (ground > 0) castShadow(g, canvas, left, up, width, height, x, y, width / q, height / q, ground);
    g.drawImage(canvas, left, up, width, height, x, y, width / q, height / q);
    g.restore();
  }
  return {
    ball,
    rod,
    tri,
    face: facePoly,
    project,
    finish,
    fine,
    surface,
    get triangles() {
      return triangles;
    },
  };
}
