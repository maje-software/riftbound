// Shared camera, painted environment and impact effects for both films and the hands-on duel.
import { drawFighter } from './src/render/forgeArt.js';
export const C = document.querySelector('#stage'),
  g = C.getContext('2d', { alpha: false });
export const clamp = (n, a = 0, b = 1) => Math.min(b, Math.max(a, n));
export const ease = (n) => clamp(n) ** 2 * (3 - 2 * clamp(n));
export const step = (t, a, b) => ease((t - a) / (b - a));
export const lerp = (a, b, n) => a + (b - a) * n;
const { sin, cos, PI } = Math,
  tau = PI * 2;
const sky = new Image();
sky.src = globalThis.assets?.sky || '/arenaSky.jpg';
export const ready = Promise.all([
  sky.decode(),
  ...['cinzel', 'barlow-condensed'].map(async (f, i) => {
    const face = new FontFace(i ? 'Body' : 'Title', 'url(' + (globalThis.assets?.[f] || '/art/' + f + '.woff2') + ')');
    document.fonts.add(await face.load());
  }),
]);
export const colors = { warrior: '#79e9ff', ranger: '#d1adff', wolf: '#ffab68' };
export const cream = '#ffe9b4';
export function text(str, x, y, size, fill = cream, font = 'Title', spacing = 0, align = 'center') {
  g.save();
  g.font = size + 'px ' + font;
  g.textAlign = align;
  g.fillStyle = fill;
  g.letterSpacing = spacing + 'px';
  g.shadowColor = '#040918';
  g.shadowBlur = 6;
  g.shadowOffsetY = 2;
  g.fillText(str, x, y);
  g.restore();
}
export function path(pts, col, edge = null, l = 1) {
  g.beginPath();
  for (const [x, y] of pts) g.lineTo(x, y);
  g.closePath();
  if (col) {
    g.fillStyle = col;
    g.fill();
  }
  if (edge) {
    g.lineWidth = l;
    g.strokeStyle = edge;
    g.stroke();
  }
}
export function gem(x, y, r, c) {
  path(
    [
      [x - r, y],
      [x, y - r],
      [x + r, y],
      [x, y + r],
    ],
    c,
  );
}
export function halo(x, y, r, c, v) {
  g.save();
  g.globalAlpha *= clamp(v);
  g.globalCompositeOperation = 'screen';
  let f = g.createRadialGradient(x, y, 0, x, y, r);
  f.addColorStop(0, c);
  f.addColorStop(0.3, c + '73');
  f.addColorStop(1, c + '00');
  g.fillStyle = f;
  g.fillRect(x - r, y - r, r * 2, r * 2);
  g.restore();
}
export function flash(x, y, r, c, angle = 0) {
  g.save();
  g.translate(x, y);
  g.rotate(angle);
  for (let j = 0; j < 2; j++) {
    path(
      [
        [-r, 0],
        [-r * 0.16, -r * 0.07],
        [0, -r * 0.2],
        [0.16 * r, -0.07 * r],
        [r, 0],
        [0, r * 0.13],
      ],
      c,
    );
    g.rotate(PI / 2);
    g.scale(0.75, 0.75);
  }
  g.restore();
}
export function back(t, compare = false) {
  const density = C.width / 1280;
  g.setTransform(density, 0, 0, density, 0, 0);
  g.globalAlpha = 1;
  g.drawImage(sky, 0, 0, 1280, 720);
  const grad = g.createLinearGradient(0, 0, 0, 720);
  grad.addColorStop(0, '#04091aed');
  grad.addColorStop(0.26, '#07152a47');
  grad.addColorStop(0.5, compare ? '#09142c85' : '#09173742');
  grad.addColorStop(0.74, '#0b17376e');
  grad.addColorStop(1, '#04071bfa');
  g.fillStyle = grad;
  g.fillRect(0, 0, 1280, 720);
  const v = g.createRadialGradient(640, 365, 170, 640, 360, 740);
  v.addColorStop(0, '#05142200');
  v.addColorStop(1, '#06091dac');
  g.fillStyle = v;
  g.fillRect(0, 0, 1280, 720);
  for (const x of [54, 1197]) {
    halo(x, 352, 96, '#ff7c29', 0.34 + 0.08 * sin(x + t * 7));
    for (let i = 0; i < 17; i++) {
      const u = (i * 0.618 + t * (0.87 + i * 0.023)) % 1;
      gem(x + 4 + sin(i * 2.5 + 4 * u) * 8 + 8 * u, 354 - u * 62, 2.4 * (1 - u), '#ffca68');
    }
  }

  for (let i = 0; i < 94; i++) {
    const u = (i * 0.674 + t * 0.089) % 1;
    const x = 1280 * (0.5 + 0.5 * sin(i * 72.2)) + 19 * cos(t * 0.8 + i * 42),
      y = 462 - 343 * u + 24 * cos(i + t * 0.55);
    g.globalAlpha = (0.23 + 0.15 * cos(t * 2.36 + i * 33)) * sin(PI * u);
    gem(x, y, 1.8 + sin(i * 4.7), i % 2 ? '#ffe29a' : '#99f8ff');
  }
  g.globalAlpha = 1;
}
export function floor(x, y, r, c, t, fancy = false) {
  g.save();
  g.translate(x, y);
  g.scale(1, 0.28);
  const fill = g.createRadialGradient(0, 0, r * 0.2, 0, 0, r);
  fill.addColorStop(0, '#020617c3');
  fill.addColorStop(0.65, '#02061771');
  fill.addColorStop(1, '#02061700');
  g.fillStyle = fill;
  g.fillRect(-r, -r, r * 2, r * 2);
  if (fancy) {
    for (const radius of [r, r + 9, r + 22]) {
      g.strokeStyle = c + '78';
      g.lineWidth = 1.5;
      g.beginPath();
      g.arc(0, 0, radius, 0, tau);
      g.stroke();
    }
    g.rotate(t * 0.12);
    for (let i = 0; i < 64; i++) {
      g.rotate(tau / 64);
      gem(0, r + 15, i % 4 ? 2.4 : 6.2, c + 'ac');
    }
  }
  g.restore();
}
export function actor(kind, x, y, k, pose) {
  g.save();
  g.translate(x, y);
  g.scale(k, k);
  const points = drawFighter(g, kind, pose);
  g.restore();
  return points;
}
export function arrow(x, y, dx, dy, power = 1) {
  g.save();
  g.translate(x, y);
  g.rotate(Math.atan2(dy, dx));
  const grad = g.createLinearGradient(-206, 0, 0, 0);
  grad.addColorStop(0, '#812aff00');
  grad.addColorStop(0.74, '#9770ff9c');
  grad.addColorStop(1, '#deffff');
  path(
    [
      [-221, 0],
      [-16, -9],
      [0, 0],
      [-16, 9],
    ],
    grad,
  );
  halo(-14, 0, 33, '#8664ff', 0.31 * power);
  for (let i = 0; i < 14; i++) gem(-14 * i, 13 * sin(i * 2.7 + x * 0.03), 2.4 - i * 0.13, '#e4cbff');
  path(
    [
      [0, 0],
      [-23, -8],
      [-17, -2],
      [-95, -1.5],
      [-95, 1.5],
      [-17, 2],
      [-23, 8],
    ],
    '#f3ffff',
  );
  flash(-7, 0, 17, '#bbf5ff');
  g.restore();
}
export function impact(x, y, age, c, mag = 1, seed = 0) {
  if (age < 0 || age > 0.63) return;
  g.save();
  g.translate(x, y);
  g.scale(mag, mag);
  g.globalCompositeOperation = 'screen';
  const p = age / 0.63,
    u = 1 - (1 - p) ** 3;
  const bright = clamp(1 - 4 * p);
  halo(0, 0, 84, c, bright * 0.4);
  if (bright) flash(0, 0, 82 * bright, '#fff8da', seed - 0.61);
  g.strokeStyle = c;
  g.lineWidth = (1 - p) * 3;
  g.globalAlpha = (1 - p) ** 4;
  g.beginPath();
  g.arc(0, 0, 10 + 109 * u, 0, tau);
  g.stroke();
  for (let i = 0; i < 34; i++) {
    const a = i * 2.39 + seed,
      d = 25 + (sin(i * 31.21) * 0.5 + 0.5) * 153;
    const f = clamp(1 - p * (1 + (i % 3) * 0.5));
    g.globalAlpha = f;
    const k = lerp(0.2, 1, d / 180) * f;
    const h = d * u,
      X = cos(a) * h,
      Y = sin(a) * h * 0.86 + 104 * p * p - 28 * p;
    const length = k * 25;
    path(
      [
        [X, Y],
        [X - cos(a) * length - sin(a) * k * 4, Y - sin(a) * length + cos(a) * k * 4],
        [X - 2.4 * length * cos(a), Y - 2.4 * length * sin(a)],
      ],
      i % 3 ? c : '#fff7d1',
    );
    if (i % 5 === 0) flash(X, Y, 9 * f, c);
  }
  g.restore();
}
export function dust(x, y, t, d, c = '#ffd9a2') {
  if (t < 0 || t > 0.54) return;
  g.save();
  for (let i = 0; i < 11; i++) {
    const a = i * 3.7,
      h = clamp(t * 2.13),
      u = 1 - (1 - h) ** 2;
    g.globalAlpha = 0.35 * (1 - h);
    const X = x + d * u * (13 + i * 7),
      Y = y - u * (6 + 21 * sin(a)) - (40 + i * 5) * h * (1 - h);
    g.fillStyle = c;
    g.beginPath();
    g.ellipse(X, Y, 2 + 8 * u, 1 + 4 * u, a, 0, tau);
    g.fill();
  }
  g.restore();
}
