// Orthographic triangle pass for the altar models. UVs follow the moving strips. Only visible fragments are lit.
import { pigment, resolve, edgeCoverage } from './vespers.js';
const { sin, cos, PI, sqrt, min, max, ceil, floor, abs } = Math;
const tau = PI * 2;
const diff = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
function unit(a) {
  const x = 1 / (sqrt(a[0] * a[0] + a[1] * a[1] + a[2] * a[2]) || 1);
  return [a[0] * x, a[1] * x, a[2] * x];
}
const rings = new Map();
function circle(n) {
  if (!rings.has(n))
    rings.set(
      n,
      Array.from({ length: n + 1 }, (_, i) => [cos((i * tau) / n), sin((i * tau) / n)]),
    );
  return rings.get(n);
}
const makeCanvas = () =>
  typeof document === 'undefined' ? new OffscreenCanvas(1, 1) : document.createElement('canvas');
let shade;
export function castShadow(g, canvas, L, T, W, H, x, y, sx, sy, strength) {
  if (!shade) {
    const mask = makeCanvas();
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
  g.transform(1, 0, -0.87, -0.161, 0, 0.6);
  g.globalAlpha *= strength;
  g.drawImage(shade.canvas, 0, 0, sw, sh, x, y, sx, sy);
  g.restore();
}
const sheets = new Map();
function sheet(q) {
  if (sheets.has(q)) return sheets.get(q);
  const canvas = makeCanvas(),
    w = (canvas.width = 228 * q),
    h = (canvas.height = 184 * q);
  const ctx = canvas.getContext('2d'),
    image = ctx.createImageData(w, h),
    size = w * h,
    sm = q < 3 ? 256 : 512;
  const b = {
    canvas,
    w,
    h,
    q,
    ctx,
    image,
    pix: new Uint32Array(image.data.buffer),
    z: new Float32Array(size).fill(-999),
    nx: new Float32Array(size),
    ny: new Float32Array(size),
    material: new Uint16Array(size),
    uv: new Uint16Array(size),
    mid: w >> 1,
    top: 129 * q,
    shadow: new Float32Array(sm * sm),
    sm,
    ls: sm / 348,
  };
  sheets.set(q, b);
  if (sheets.size > 5) sheets.delete(sheets.keys().next().value);
  return b;
}
export function reliquary(g, p) {
  const sc = Math.hypot(g.getTransform().a, g.getTransform().b);
  const q = p.detail || (sc > 4.25 ? 6 : sc > 2.45 ? 4 : sc > 1.36 ? 3 : 2);
  const painter = p.painter;
  const b = painter ? painter.begin() : sheet(q);
  const { w, h, top, mid, z, nx, ny, uv, material, shadow, sm, ls, pix, ctx, canvas, image } = b;
  const fine = sc > 2.1 || q >= 4;
  if (b.prev) {
    const [x, y, W, H] = b.prev;
    for (let i = y * w + x; i < (y + H) * w + x; i += w) {
      z.fill(-999, i, i + W);
      pix.fill(0, i, i + W);
    }
  }
  if (!painter) shadow.fill(-999);
  const cf = cos(p.face),
    sf = sin(p.face),
    cv = cos(p.elev ?? 0.25),
    sv = sin(p.elev ?? 0.25);
  const project = ([x, y, z]) => [cf * x - sf * y, sv * (sf * x + cf * y) - cv * z, cv * (sf * x + cf * y) + sv * z];
  let L = w,
    R = 0,
    T = h,
    B = 0;
  function at(v, n, u, t) {
    const a = project(v),
      r = project(n);
    if (painter) return [a[0], a[1], a[2], r[0], r[1], r[2], u, t];
    return [
      mid + q * a[0],
      top + q * a[1],
      a[2],
      r[0],
      r[1],
      r[2],
      u,
      t,
      (a[0] + 0.927 * a[2]) * ls + sm * 0.5,
      (a[1] + 1.31 * a[2] + 39) * ls + sm * 0.5,
    ];
  }
  function cast(a, b, c) {
    const x = a[8],
      y = a[9],
      e = b[8] - x,
      f = b[9] - y,
      h = c[8] - x,
      k = c[9] - y,
      det = e * k - h * f;
    if (abs(det) < 0.0001) return;
    const l = max(0, ceil(min(x, b[8], c[8]))),
      r = min(sm - 1, max(x, b[8], c[8]) | 0);
    const top = max(0, ceil(min(y, b[9], c[9]))),
      end = min(sm - 1, max(y, b[9], c[9]) | 0);
    const dx = k / det,
      dy = -f / det;
    for (let j = top; j <= end; j++) {
      let u = (l - x) * dx - ((j - y) * h) / det,
        v = (l - x) * dy + ((j - y) * e) / det;
      for (let i = l, s = j * sm + l; i <= r; i++, s++, u += dx, v += dy) {
        if (u < -0.0002 || v < -0.0002 || u + v > 1.0002) continue;
        const d = a[2] + (b[2] - a[2]) * u + (c[2] - a[2]) * v;
        if (d > shadow[s]) shadow[s] = d;
      }
    }
  }
  function triangle(a, b, c, id, closed = false) {
    if (painter) return painter.triangle(a, b, c, id, closed);
    cast(a, b, c);
    const x = a[0],
      y = a[1],
      e = b[0] - x,
      f = b[1] - y,
      hx = c[0] - x,
      k = c[1] - y,
      det = e * k - hx * f;
    if (abs(det) < 0.0003 || (closed && max(a[5], b[5], c[5]) <= 0)) return;
    const l = max(2, ceil(min(x, b[0], c[0]))),
      r = min(w - 3, max(x, b[0], c[0]) | 0),
      top = max(2, ceil(min(y, b[1], c[1]))),
      end = min(h - 3, max(y, b[1], c[1]) | 0);
    if (l > r || top > end) return;
    L = min(L, l);
    R = max(R, r);
    T = min(T, top);
    B = max(B, end);
    const dx = k / det,
      dy = -f / det,
      ix = -hx / det,
      iy = e / det;
    const Z = a[2],
      dZ = b[2] - Z,
      kZ = c[2] - Z;
    const ax = a[3],
      bx = b[3] - ax,
      cx = c[3] - ax,
      ay = a[4],
      by = b[4] - ay,
      cy = c[4] - ay,
      az = a[5],
      bz = b[5] - az,
      cz = c[5] - az;
    const U = a[6],
      jU = b[6] - U,
      kU = c[6] - U,
      V = a[7],
      jV = b[7] - V,
      kV = c[7] - V;
    const long = (r - l) * (end - top) > 330;
    for (let j = top; j <= end; j++) {
      let u = (l - x) * dx + (j - y) * ix,
        v = (l - x) * dy + (j - y) * iy;
      let ll = l,
        rr = r;
      if (long) {
        let start = 0,
          stop = r - l;
        if (dx > 0) start = max(start, (-0.0003 - u) / dx);
        else if (dx < 0) stop = min(stop, (-0.0003 - u) / dx);
        if (dy > 0) start = max(start, (-0.0003 - v) / dy);
        else if (dy < 0) stop = min(stop, (-0.0003 - v) / dy);
        if (dx + dy < 0) start = max(start, (1.0003 - u - v) / (dx + dy));
        else if (dx + dy > 0) stop = min(stop, (1.0003 - u - v) / (dx + dy));
        if (start > stop) continue;
        ll += ceil(start);
        rr = l + floor(stop);
        u += dx * (ll - l);
        v += dy * (ll - l);
      }
      for (let i = ll, s = j * w + ll; i <= rr; i++, s++, u += dx, v += dy) {
        if (u < -0.0002 || v < -0.0002 || u + v > 1.0002) continue;
        const depth = Z + dZ * u + kZ * v;
        if (depth <= z[s]) continue;
        const X = ax + bx * u + cx * v,
          Y = ay + by * u + cy * v,
          A = az + bz * u + cz * v;
        const inv = (A < 0 ? -1 : 1) / sqrt(X * X + Y * Y + A * A + 0.000001);
        z[s] = depth;
        nx[s] = X * inv;
        ny[s] = Y * inv;
        uv[s] = ((U + jU * u + kU * v) & 127) | (((V + jV * u + kV * v) & 127) << 7);
        material[s] = id;
      }
    }
  }
  function quad(a, b, c, d, id, closed = false) {
    triangle(a, b, c, id, closed);
    triangle(a, c, d, id, closed);
  }
  function tri(a, b, c, dye) {
    const n = unit(cross(diff(b, a), diff(c, a)));
    triangle(at(a, n, 0, 0), at(b, n, 35, 2), at(c, n, 13, 49), pigment(dye));
  }
  function face(pts, dye) {
    for (let j = 2; j < pts.length; j++) tri(pts[0], pts[j - 1], pts[j], dye);
  }
  function surface(rows, dyes, closed = true) {
    const n = rows[0].length,
      last = rows.length - 1,
      stop = closed ? n : n - 1;
    const id = typeof dyes === 'string' ? pigment(dyes) : 0;
    let prev;
    for (let i = 0; i <= last; i++) {
      const row = rows[i],
        up = rows[max(0, i - 1)],
        down = rows[min(i + 1, last)],
        cur = [];
      for (let j = 0; j <= stop; j++) {
        const k = j % n,
          l = k ? k - 1 : closed ? n - 1 : 0,
          r = k === n - 1 ? (closed ? 0 : k) : k + 1;
        cur.push(
          at(row[k], unit(cross(diff(row[r], row[l]), diff(down[k], up[k]))), (128 * j) / stop, (128 * i) / last),
        );
        if (i && j) quad(prev[j - 1], prev[j], cur[j], cur[j - 1], id || pigment(dyes(i - 1, j - 1)));
      }
      prev = cur;
    }
  }
  function ball(o, r, col, n = 9, k = 6) {
    const [x, y, h] = typeof r === 'number' ? [r, r, r] : r;
    const N = max(n, min(fine ? 24 : 12, ceil((fine ? 5.35 : 3.6) * sqrt(max(x, y, h))))),
      K = max(k, ceil(N * 0.6)),
      ring = circle(N),
      id = pigment(col);
    let prev;
    for (let i = 0; i <= K; i++) {
      const h0 = cos((i * PI) / K),
        r0 = sin((i * PI) / K),
        cur = [];
      for (let j = 0; j <= N; j++) {
        const a = ring[j][0] * r0,
          b = ring[j][1] * r0;
        cur.push(
          at([o[0] + x * a, o[1] + y * b, o[2] + h * h0], unit([a / x, b / y, h0 / h]), (j * 128) / N, (i * 96) / K),
        );
        if (i && j) quad(prev[j - 1], prev[j], cur[j], cur[j - 1], id, true);
      }
      prev = cur;
    }
  }
  function rod(a, b, ra, rb, col, n = 8) {
    const d = diff(b, a),
      length = Math.hypot(...d);
    if (length < 0.00001) return;
    const D = unit(d),
      P = unit(cross(D, abs(D[2]) > 0.92 ? [1, 0, 0] : [0, 0, 1])),
      Q = cross(D, P);
    n = max(n, min(fine ? 26 : 13, ceil((fine ? 5 : 3.5) * sqrt(max(ra, rb)))));
    const slope = (ra - rb) / length,
      ring = circle(n),
      lo = [],
      up = [],
      id = pigment(col);
    for (let j = 0; j <= n; j++) {
      const v = ring[j],
        r = [P[0] * v[0] + Q[0] * v[1], P[1] * v[0] + Q[1] * v[1], P[2] * v[0] + Q[2] * v[1]];
      const N = unit([r[0] + D[0] * slope, r[1] + D[1] * slope, r[2] + D[2] * slope]);
      lo.push(at([a[0] + ra * r[0], a[1] + ra * r[1], a[2] + ra * r[2]], N, (j * 128) / n, 0));
      up.push(at([b[0] + rb * r[0], b[1] + rb * r[1], b[2] + rb * r[2]], N, (j * 128) / n, length * 5));
      if (j) quad(lo[j - 1], lo[j], up[j], up[j - 1], id, true);
    }
    const normal = project(D),
      v = normal[2] > 0 ? up : lo;
    if (!(v === up ? rb : ra)) return;
    const centre = at(v === up ? b : a, D, 32, 32);
    for (let i = 1; i <= n; i++) {
      const a = v[i - 1],
        b = v[i];
      a[3] = b[3] = normal[0];
      a[4] = b[4] = normal[1];
      a[5] = b[5] = normal[2];
      triangle(centre, a, b, id);
    }
  }
  function finish() {
    if (painter) {
      const frame = painter.paint(p);
      const { surface, left, top, width, height } = frame;
      if (p.ground > 0)
        castShadow(g, surface, 0, 0, surface.width, surface.height, -left, -top, width, height, p.ground);
      g.drawImage(surface, -left, -top, width, height);
      return;
    }
    if (L > R) return;
    resolve(b, [L, T, R, B], p);
    if (q >= 3) edgeCoverage(b, L, T, R, B);
    const l = L - 1,
      t = T - 1,
      W = R - L + 3,
      H = B - T + 3;
    b.prev = [l, t, W, H];
    ctx.putImageData(image, 0, 0, l - 4, t - 4, W + 8, H + 8);
    if (p.capture) return p.capture(canvas, l, t, W, H, (mid - l) / q, (top - t) / q);
    if (p.ground > 0) castShadow(g, canvas, l, t, W, H, (l - mid) / q, (t - top) / q, W / q, H / q, p.ground);
    g.save();
    g.imageSmoothingEnabled = true;
    g.imageSmoothingQuality = q > sc * 1.75 ? 'medium' : 'low';
    g.drawImage(canvas, l, t, W, H, (l - mid) / q, (t - top) / q, W / q, H / q);
    g.restore();
  }
  return { surface, ball, rod, tri, face, project, finish, fine };
}
