// Hand-cut ironwork for Blackwake Hold. Slates, stone ribs and gilding are cached, while fire and cloth stay live.
import { hash2 } from '../core/math.js';
const { sin, cos, PI, abs } = Math;
const sides = [-1, 1],
  night = '#090c18',
  shade = '#151629',
  slate = '#323651',
  edge = '#636484',
  brass = '#b57745',
  glint = '#f7bc70';
export function poly(g, ink, ...p) {
  g.beginPath();
  for (let i = 0; i < p.length; i += 2) g.lineTo(p[i], p[i + 1]);
  g.closePath();
  g.fillStyle = ink;
  g.fill();
}
function thread(g, colour, l, ...p) {
  g.beginPath();
  for (let i = 0; i < p.length; i += 2) g.lineTo(p[i], p[i + 1]);
  g.strokeStyle = colour;
  g.lineWidth = l;
  g.stroke();
}
export function aura(g, x, y, w, h, colour) {
  g.save();
  g.translate(x, y);
  g.scale(w, h);
  const l = g.createRadialGradient(0, 0, 0, 0, 0, 1);
  l.addColorStop(0, colour);
  l.addColorStop(1, colour.slice(0, 7) + '00');
  g.fillStyle = l;
  g.fillRect(-1, -1, 2, 2);
  g.restore();
}
export function gradient(g, y, h, ...inks) {
  const l = g.createLinearGradient(0, y, 0, y + h);
  inks.forEach((ink, i) => l.addColorStop(i / (inks.length - 1), ink));
  return l;
}
function sill(g, x, y, r, h, metal = false) {
  poly(g, night, x - r - 2, y, x + r + 2, y, x + r - 1, y + h + 3, x - r + 1, y + h + 3);
  poly(g, metal ? brass : slate, x - r, y, x + r, y, x + r - 2, y + h, x - r + 2, y + h);
  poly(g, metal ? glint : edge, x - r, y, x + r, y, x + r - 2, y + 1.8, x - r + 1, y + 1.4);
  poly(g, metal ? '#683523' : shade, x + r, y, x + r * 0.38, y + 1.4, x + r * 0.39, y + h, x + r - 2, y + h);
}
export function peak(g, ink, x, y, r, h) {
  poly(
    g,
    ink,
    x - r,
    y,
    x - r,
    y - h * 0.65,
    x - r * 0.62,
    y - h * 0.84,
    x,
    y - h,
    x + r * 0.62,
    y - h * 0.84,
    x + r,
    y - h * 0.65,
    x + r,
    y,
  );
}
function lancet(g, x, y, w, h, hot = 1) {
  peak(g, edge, x, y + 1, w + 2, h + 4);
  peak(g, night, x, y, w + 1, h + 2);
  if (!hot) return;
  peak(g, gradient(g, y - h, h, '#8e3340', '#ec5c2d', '#ffe58d', '#ff5c1c'), x, y - 1, w * 0.7, h - 3);
  thread(g, '#54222e', 1, x - w, y - 0.26 * h, x + w, y - 0.26 * h);
  if (w > 4) thread(g, night, 1, x, y - h, x, y);
  aura(g, x, y - h * 0.38, w * 3, h * 0.99, '#ff502b52');
}
// Tapered fluted ribs taper into a horn or finial. Metallic collars break long silhouettes.
function barb(g, x, y, dx, h, w, crowned = false) {
  const a = x + dx,
    b = y - h;
  poly(g, night, x - w, y, x - w * 0.82 + dx * 0.46, y - h * 0.34, a, b, x + w * 0.89 + dx * 0.46, y - h * 0.34, x + w, y);
  poly(g, '#595d7a', x - w * 0.86, y, x - w * 0.6 + dx * 0.46, y - h * 0.34, a, b, x + dx * 0.46, y - h * 0.36, x, y);
  poly(g, '#2c2c45', x + 0.6, y, x + dx * 0.46, y - h * 0.36, a, b, x + w * 0.45 + dx * 0.46, y - h * 0.34, x + w * 0.72, y);
  thread(g, brass, 1, x - w * 0.93, y - h * 0.1, x - w * 0.6 + dx * 0.46, y - h * 0.34, a, b);
  if (crowned) sill(g, x, y - 6, w + 1, 3, true);
}
function masonry(g, x, y, w, h, seed) {
  g.fillStyle = gradient(g, y, h, slate, shade, '#100f20');
  g.fillRect(x, y, w, h);
  for (let i = 0; i < h - 7; i += 10) {
    for (let k = 0; k < w; k += 23) {
      const off = i % 20 === 0 ? 0 : 10,
        v = hash2(k + seed, i - 51);
      g.fillStyle = v > 0.5 ? '#9581a220' : '#03081c34';
      g.fillRect(x + k + off, y + i, Math.min(21, w - k - off), 9);
    }
  }
}
function tower(g, x, y, r, h, style) {
  g.save();
  g.translate(x, y);
  const crown = style === 2,
    narrow = style === 1,
    wall = h * (crown ? 0.63 : narrow ? 0.55 : 0.72),
    v = -wall;
  masonry(g, -r, v, r * 2, wall, r + h);
  for (const s of sides) {
    poly(g, s === -1 ? '#7775934d' : '#090c1abd', s * r * 0.54, v, s * r, v, s * r, 0, s * r * 0.54, 0);
    poly(g, s === -1 ? '#605977' : '#301f38', s * (r + 6), 0, s * (r - 3), v + 4, s * r * 0.68, v + 5, s * r * 0.57, 0);
    thread(g, '#aa6c47', 1.6, s * r * 0.62, -4, s * r * 0.75, v + 4);
  }
  for (let j = 0; j < Math.floor(wall / 49); j++) {
    const bottom = v + 41 + j * 47;
    for (const k of [-1, 0, 1]) lancet(g, k * r * 0.38, bottom, r * 0.1, 28 + 5 * (k === 0), hash2(j * 91 + k, x) > 0.23);
    sill(g, 0, bottom + 4, r + 1, 2);
  }
  sill(g, 0, v - 1, r + 5, 7);
  sill(g, 0, v + 8, r + 1, 2, true);
  sill(g, 0, -7, r + 7, 6);
  for (const s of sides) {
    barb(g, s * (r - 2), v, s * (r * 0.52), r * (crown ? 2.33 : 1.36), r * 0.19, true);
    barb(g, s * r * 0.98, -10, s * (r * 0.22), wall * 0.51, r * 0.19);
  }
  const tip = -h;
  if (crown) {
    for (const d of sides) {
      barb(g, d * r * 0.49, v - 1, d * r * 0.61, h - wall, r * 0.33, true);
      barb(g, d * r * 0.21, v + 8, d * r * 0.22, (h - wall) * 0.59, r * 0.18);
    }
  } else {
    poly(g, night, -r - 2, v - 2, -r * 0.44, v - r * 0.65, 0, tip, r * 0.44, v - r * 0.65, r + 2, v - 2);
    poly(g, '#454765', -r + 2, v - 3, -r * 0.41, v - r * 0.69, 0, tip, 0, v - 3);
    poly(g, shade, 0, tip, r * 0.41, v - r * 0.69, r - 2, v - 3, 0, v - 3);
    for (let j = -2; j <= 2; j++)
      thread(g, j === 0 ? brass : '#151329', 1.7, j * 0.42 * r, v - 2, j * 0.2 * r, v - r * 0.56, 0, tip);
    thread(g, edge, 1.3, -r, v - 2, -r * 0.44, v - r * 0.64, 0, tip);
    sill(g, 0, v - 5, r + 2, 4, true);
    if (!narrow) barb(g, 0, tip + 11, 0, 24, 4, true);
  }
  g.restore();
}
function wall(g, x, y, w, h) {
  masonry(g, x, y - h, w, h, 724);
  const n = Math.round(w / 38);
  for (let j = 0; j < n; j++) {
    const X = x + ((j + 0.5) * w) / n;
    lancet(g, X, y - 25, 6, h - 49, j % 3);
    barb(g, X - 15, y, 0, h + 19, 8, true);
    poly(g, night, X - 8, y - h, X - 7, y - h - 13, X + 7, y - h - 13, X + 8, y - h);
    thread(g, edge, 2, X - 7, y - h - 13, X + 7, y - h - 13);
  }
  sill(g, x + w / 2, y - h + 2, w / 2, 5);
  sill(g, x + w / 2, y - h + 9, w / 2 - 1, 2, true);
  sill(g, x + w / 2, y - 10, w / 2 + 1, 6);
}
export function chain(g, x, y, u, v, hang, step = 11) {
  const n = Math.max(2, Math.floor(Math.hypot(x - u, y - v) / step));
  for (let k = 0; k <= n; k++) {
    const f = k / n;
    g.save();
    g.translate(x + (u - x) * f, y + (v - y) * f + 4 * hang * f * (1 - f));
    g.rotate(Math.atan2(v - y + (4 - 8 * f) * hang, u - x));
    g.beginPath();
    g.ellipse(0, 0, step * 0.68, step * (k % 2 ? 0.24 : 0.09), 0, 0, 2 * PI);
    g.lineWidth = step * 0.29;
    g.strokeStyle = '#080811';
    g.stroke();
    g.lineWidth = step * 0.08;
    g.strokeStyle = k % 2 ? '#76504a' : '#ac8057';
    g.stroke();
    g.restore();
  }
}
function portal(g) {
  for (const [w, h, c] of [
    [103, 201, night],
    [98, 196, edge],
    [94, 189, shade],
    [83, 177, brass],
    [78, 173, night],
    [69, 162, slate],
    [61, 151, '#663342'],
    [56, 146, '#f0884d'],
    [52, 143, '#180a1d'],
  ])
    peak(g, c, 0, 0, w, h);
  for (const s of sides) {
    barb(g, 85 * s, 0, 0, 125, 16, true);
    barb(g, 65 * s, -109, -39 * s, 77, 7);
    for (let i = 0; i < 5; i++) barb(g, (19 + 12 * i) * s, -168 + 12 * i, 6 * s, 29, 6, i === 4);
  }
  for (let i = -3; i <= 3; i++) g.fillRect(i * 13 - 1.4, -97, 2.8, 94);
  thread(g, brass, 2, 0, -176, 0, -152);
  poly(g, glint, 0, -171, -5, -163, 0, -154, 5, -163);
}
function palace(g) {
  g.save();
  g.translate(0, -52);
  for (const s of sides) {
    for (let i = 0; i < 12; i++) {
      const x = (61 + 38 * i) * s,
        h = 90 + hash2(i, s) * 133 + (12 - i) * 6;
      tower(g, x, -87, 14 + hash2(i, 3) * 13, h, i % 3);
    }
  }
  aura(g, 0, -196, 534, 263, '#c22b16b0');
  for (const s of sides) {
    g.save();
    g.scale(s, 1);
    wall(g, 56, -46, 419, 116);
    tower(g, 433, -58, 44, 191, 0);
    tower(g, 306, -85, 46, 245, 1);
    tower(g, 189, -49, 49, 251, 0);
    tower(g, 109, -82, 33, 283, 1);
    g.restore();
  }
  tower(g, 0, -87, 78, 316, 2);
  for (const s of sides) {
    chain(g, 42 * s, -316, 286 * s, -219, 75);
    chain(g, 209 * s, -244, 452 * s, -180, 77, 9);
    chain(g, 336 * s, -202, 501 * s, -109, 32, 7);
  }
  for (const s of sides) {
    g.save();
    g.scale(s, 1);
    wall(g, 0, -16, 485, 89);
    tower(g, 470, -11, 39, 170, 2);
    tower(g, 353, -13, 38, 192, 0);
    tower(g, 219, -11, 34, 183, 2);
    tower(g, 126, 0, 39, 241, 1);
    g.restore();
  }
  portal(g);
  g.restore();
}
export function turret(g) {
  tower(g, 0, 0, 34, 143, 2);
  for (const d of sides) barb(g, d * 33, -7, d * 16, 56, 9, true);
}
export function paintKeep(g) {
  palace(g);
}
// The king's last watch. Monuments cut into either side of the grand stair.
export function effigy(g) {
  for (let i = 0; i < 4; i++) sill(g, 0, -8 - i * 6, 43 - i * 5, 5, i === 2);
  poly(g, night, -23, -23, -14, -77, -3, -97, 19, -75, 27, -27);
  poly(g, '#43445d', -23, -25, -13, -83, 3, -91, -9, -39);
  poly(g, '#26263a', 10, -73, 17, -46, 27, -27, 6, -32);
  for (const d of sides) {
    thread(g, '#674047', 2, d * 22, -29, d * 9, -56, d * 10, -76);
    poly(g, '#4f495a', d * 3, -71, d * 15, -70, d * 21, -29, d * 4, -29);
    poly(g, '#29263c', d * 4, -53, d * 13, -61, d * 10, -31, d * 3, -31);
    poly(g, '#131425', d * 2, -81, d * 22, -79, d * 19, -64, d * 6, -57);
    thread(g, brass, 1.55, d * 18, -71, d * 5, -61);
  }
  poly(g, night, -20, -65, -26, -94, -13, -108, 4, -112, 23, -104, 25, -86, 12, -62);
  for (const d of sides) {
    g.save();
    g.scale(d, 1);
    poly(g, '#4b4a63', 0, -91, 22, -99, 13, -72, 0, -66);
    poly(g, '#22223a', 0, -91, 11, -92, 13, -72, 0, -66);
    poly(g, '#191728', 6, -98, 22, -111, 33, -106, 39, -87, 22, -76);
    poly(g, '#57566c', 7, -96, 20, -107, 30, -104, 34, -91, 19, -91);
    thread(g, brass, 1.6, 10, -94, 21, -101, 33, -94);
    barb(g, 28, -94, 8, 32, 5);
    poly(g, '#28253b', 23, -82, 27, -64, 19, -52, 11, -60, 17, -82);
    g.restore();
  }
  peak(g, night, -4, -96, 15, 33);
  peak(g, '#595269', -5, -99, 13, 29);
  peak(g, '#171328', -8, -97, 9, 26);
  peak(g, '#ab5033', -10, -101, 4, 13);
  thread(g, brass, 1.7, -18, -117, -8, -123, 7, -117);
  for (const s of sides) barb(g, -4 + s * 11, -114, s * 6, 25, 3.7);
  thread(g, '#0d0b16', 5, -30, -24, -15, -108);
  thread(g, '#9c6744', 1.7, -31, -24, -16, -108);
  poly(g, '#2a2835', -16, -110, -30, -123, -31, -104, -26, -88, -18, -99, -10, -97, -9, -103);
  thread(g, '#ca935d', 1, -31, -123, -32, -104, -26, -88);
  poly(g, '#080d1a', 2, -82, 33, -91, 37, -59, 27, -40, 16, -34, 2, -52);
  poly(g, '#b38152', 4, -81, 32, -87, 34, -60, 24, -42, 16, -37, 3, -54);
  poly(g, '#302339', 6, -79, 29, -84, 31, -61, 22, -44, 16, -40, 6, -55);
  poly(g, brass, 10, -73, 16, -65, 19, -77, 23, -65, 28, -75, 18, -49);
}
