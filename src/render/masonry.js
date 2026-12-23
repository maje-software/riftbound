// Reusable masonry, glazing, silk and roof shapes for the two capitals. Coordinates are local to the footprint.
import { seal } from './heraldry.js';

export const materials = {
  sun: {
    side: 'sun',
    sun: true,
    ink: '#0d0e16',
    joint: '#1a1a25',
    shade: '#242534',
    stone: '#414351',
    light: '#9d906e',
    white: '#fff1bd',
    metal: '#e3a441',
    cloth: '#10111b',
    deep: '#252432',
    glass: '#ffbe54',
    slate: '#0f111b',
    tile: '#272938',
    lip: '#afa173',
  },
  moon: {
    side: 'moon',
    sun: false,
    ink: '#111935',
    joint: '#2b4160',
    shade: '#506987',
    stone: '#829eb5',
    light: '#bbd9df',
    white: '#e9ffff',
    metal: '#84d7d3',
    cloth: '#14627e',
    deep: '#152e58',
    glass: '#89ffff',
    slate: '#182343',
    tile: '#187895',
    lip: '#43b3b6',
  },
};
export function wash(g, x, y, u, v, ...colors) {
  const f = g.createLinearGradient(x, y, u, v);
  colors.forEach((c, i) => f.addColorStop(i / (colors.length - 1), c));
  return f;
}
export function paint(g, col, line, n = 1.7) {
  g.fillStyle = col;
  g.fill();
  if (line) {
    g.lineWidth = n;
    g.strokeStyle = line;
    g.stroke();
  }
}
export function shape(g, col, edge, ...points) {
  g.beginPath();
  for (let i = 0; i < points.length; i += 2) g.lineTo(points[i], points[i + 1]);
  g.closePath();
  paint(g, col, edge);
}
// A polygon from a list of points.
export function poly(g, col, points, edge) {
  g.beginPath();
  for (const [x, y] of points) g.lineTo(x, y);
  g.closePath();
  paint(g, col, edge, 1.5);
}
export function line(g, c, w, ...points) {
  g.beginPath();
  for (let i = 0; i < points.length; i += 2) g.lineTo(points[i], points[i + 1]);
  g.lineWidth = w;
  g.strokeStyle = c;
  g.stroke();
}
export function box(g, x, y, w, h, col, edge) {
  g.fillStyle = col;
  g.fillRect(x, y, w, h);
  if (edge) {
    g.lineWidth = 1.6;
    g.strokeStyle = edge;
    g.strokeRect(x, y, w, h);
  }
}
export function oval(g, x, y, w, h, col, edge) {
  g.beginPath();
  g.ellipse(x, y, w, h, 0, 0, Math.PI * 2);
  paint(g, col, edge);
}
export function gem(g, x, y, r, c, edge) {
  shape(g, c, edge, x, y - r * 1.5, x + r, y, x, y + 1.5 * r, x - r, y);
}
export function arch(g, x, y, r, h, col, edge) {
  const top = y - h;
  g.beginPath();
  g.moveTo(x - r, y);
  g.lineTo(x - r, top + r * 1.32);
  g.quadraticCurveTo(x - r, top + r * 0.56, x, top);
  g.quadraticCurveTo(x + r, top + r * 0.56, x + r, top + r * 1.32);
  g.lineTo(x + r, y);
  g.closePath();
  paint(g, col, edge);
}
export function light(g, m, x, y, r, h, lit) {
  arch(g, x, y, r + 2, h + 3, m.shade, m.joint);
  arch(g, x, y, r, h, m.ink);
  arch(g, x, y - 2, r * 0.66, h - 6, lit ? wash(g, x, y - h, x, y, m.cloth, m.glass, m.white) : m.deep);
  line(g, m.joint, 1.6, x, y - h, x, y);
  line(g, m.joint, 1.5, x - r, y - h * 0.48, x + r, y - h * 0.48);
  box(g, x - r - 3, y, 2 * r + 6, 2, m.light);
}
export function ledge(g, m, x, y, w, lit = m.light) {
  box(g, x - w / 2 + 1, y + 2, w - 2, 7, '#130d244d');
  box(g, x - w / 2, y - 4, w, 7, m.shade, m.ink);
  box(g, x - w / 2, y - 4, w, 3, lit);
}
export function pier(g, m, x, y, w, h) {
  box(g, x - w / 2, y - h, w, h, wash(g, x - w * 0.5, y, x + w * 0.5, y, m.white, m.stone, m.shade, m.joint), m.joint);
  ledge(g, m, x, y - 2, w + 7);
  ledge(g, m, x, y - h + 3, w + 7, m.metal);
}
export function pennon(g, m, x, y, w, h) {
  const r = w / 2;
  shape(
    g,
    wash(g, x - r, y, x + r, y, m.deep, m.cloth, m.cloth, m.deep, m.cloth),
    m.ink,
    x - r,
    y,
    x + r,
    y,
    x + r,
    y + h - r * 0.7,
    x,
    y + h,
    x - r,
    y + h - r * 0.7,
  );
  line(g, m.metal, 1.7, x - r + 3, y, x - r + 3, y + h - r * 0.7 - 3, x, y + h - 5, x + r - 3, y + h - r * 0.7 - 3, x + r - 3, y);
  seal(g, m.side, x, y + h * 0.4, w * 0.76);
  line(g, m.ink, 5, x - r - 4, y, x + r + 4, y);
  line(g, m.metal, 2, x - r - 4, y - 1, x + r + 4, y - 1);
}
// Chamfered foundation with quoin courses and shaded undercroft.
export function facade(g, m, x, y, w, h) {
  const l = x - w * 0.5,
    r = x + w * 0.5,
    top = y - h,
    face = wash(g, x, top, x, y, m.shade, m.light, m.stone, m.shade);
  box(g, l, top, w, h, face, m.ink);
  g.save();
  g.beginPath();
  g.rect(l, top, w, h);
  g.clip();
  for (let i = 0; i < h; i += 10) {
    box(g, l, top + i, w, 1, m.joint + '53');
    for (let j = i % 20 ? 12 : 0; j < w; j += 24) {
      box(g, l + j, top + i, 1, 10, m.joint + '53');
      if ((i + 2 * j) % 13 < 3) box(g, l + j, top + i + 1, 23, 8, m.white + '25');
    }
  }
  g.restore();
  const d = Math.min(16, w * 0.17);
  box(g, l, top, d, h, m.white + '37');
  box(g, r - d, top, d, h, m.ink + '49');
  line(g, m.shade, 2, l + d, top, l + d, y);
  line(g, m.joint, 2, r - d, top, r - d, y);
  ledge(g, m, x, y - 2, w + 6);
  ledge(g, m, x, top, w + 6, m.metal);
}
// Slated hipped roofs in Highcrown, swept copper ridges in Lumenfall.
export function roof(g, m, x, y, r, h, tip = 0.42) {
  const a = r * tip,
    q = m.sun ? 0 : Math.min(11, h * 0.19),
    top = y - h;
  shape(
    g,
    wash(g, x, top, x, y, m.tile, m.lip, m.tile, m.slate),
    m.ink,
    x - r,
    y - q,
    x - a,
    top,
    x + a,
    top,
    x + r,
    y - q,
    x + r,
    y + 3,
    x,
    y + 7,
    x - r,
    y + 3,
  );
  const count = Math.floor(h / 8);
  for (let j = 1; j < count; j++) {
    const t = j / count,
      d = a + (r - a) * t;
    line(g, m.slate + '89', 2, x - d, top + (h - q) * t, x, top + (h + 4) * t, x + d, top + (h - q) * t);
    line(g, m.white + '32', 1, x - d + 1, top + (h - q) * t + 2, x, top + (h + 4) * t + 2, x + d - 1, top + (h - q) * t + 2);
  }
  for (const s of [-1, 1]) {
    shape(g, s === 1 ? m.slate + '97' : m.white + '2c', null, x + s * r, y - q, x + s * a, top, x + s * r * 0.53, y + 3);
    line(g, m.metal, 2, x + s * a, top, x + s * r * 0.53, y + 3);
  }
  line(g, m.ink, 6, x - r, y - q, x - r * 0.62, y + 2, x, y + 6, x + r * 0.62, y + 2, x + r, y - q);
  line(g, m.metal, 2, x - r, y - q - 1, x - r * 0.62, y, x, y + 4, x + r * 0.62, y, x + r, y - q - 1);
  if (tip > 0) {
    line(g, m.ink, 6, x - a - 2, top, x + a + 2, top);
    line(g, m.metal, 3, x - a - 2, top - 1, x + a + 2, top - 1);
  }
}
// Curved ribs meet a raised lantern, with pearl tesserae on the largest cupolas.
export function dome(g, m, x, y, r, h, pearl) {
  const top = y - h,
    f = g.createRadialGradient(x - r * 0.35, y - 0.59 * h, 0, x, y, r * 1.21);
  const colors = pearl ? [m.white, m.light, m.stone, m.joint] : [m.metal, m.tile, m.deep, m.slate];
  colors.forEach((c, i) => f.addColorStop(i / 3, c));
  g.beginPath();
  g.moveTo(x, y - h);
  g.bezierCurveTo(x + r * 0.43, y - h * 0.62, x + r * 1.05, y - h * 0.77, x + r, y);
  g.quadraticCurveTo(x, y + r * 0.28, x - r, y);
  g.bezierCurveTo(x - r * 1.05, y - h * 0.77, x - r * 0.43, y - h * 0.62, x, top);
  paint(g, f, m.ink);
  for (let j = -4; j <= 4; j++) {
    const k = j / 4;
    g.beginPath();
    g.moveTo(x, top);
    g.bezierCurveTo(x + k * r * 0.44, y - h * 0.62, x + k * r * 1.05, y - h * 0.77, x + k * r, y + r * 0.14 * (1 - k * k));
    g.strokeStyle = pearl ? m.cloth + 'ad' : m.metal + 'c1';
    g.lineWidth = r > 40 ? 2 : 1;
    g.stroke();
    if (r > 36) gem(g, x + k * r * 0.92, y - h * 0.21, Math.max(2.5, r * 0.055), pearl ? m.deep : m.light, m.ink);
  }
  g.beginPath();
  g.moveTo(x - r, y);
  g.quadraticCurveTo(x, y + r * 0.28, x + r, y);
  g.strokeStyle = m.ink;
  g.lineWidth = 7;
  g.stroke();
  g.strokeStyle = m.metal;
  g.lineWidth = 3;
  g.stroke();
  gem(g, x, top - 3, 5, m.white, m.ink);
}
export function sign(g, m, x, y, text, large = false) {
  g.save();
  const fs = large ? 15 : 12;
  g.font = 'bold ' + fs + 'px Georgia,serif';
  g.textAlign = 'center';
  const r = Math.ceil(g.measureText(text).width / 2) + 12,
    h = fs * 0.8;
  shape(g, m.ink, m.ink, x - r, y - h, x + r, y - h, x + r + 7, y, x + r, y + h, x - r, y + h, x - r - 7, y);
  shape(
    g,
    m.deep,
    m.metal,
    x - r + 2,
    y - h + 2,
    x + r - 2,
    y - h + 2,
    x + r + 4,
    y,
    x + r - 2,
    y + h - 2,
    x - r + 2,
    y + h - 2,
    x - r - 4,
    y,
  );
  g.fillStyle = m.white;
  g.fillText(text, x, y + fs * 0.33);
  g.restore();
}
