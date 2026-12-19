// Skybreak Isle's tileable ground cover, cut stone and hand-drawn details. These never consume the simulation RNG.
import { hash2 as n } from '../core/math.js';

export function tint(g, x, y, u, v, ...colors) {
  const gradient = g.createLinearGradient(x, y, u, v);
  colors.forEach((c, i) => gradient.addColorStop(i / (colors.length - 1), c));
  return gradient;
}
export function stroke(g, width, color, ...xy) {
  g.beginPath();
  for (let k = 0; k < xy.length; k += 2) g.lineTo(xy[k], xy[k + 1]);
  g.lineWidth = width;
  g.strokeStyle = color;
  g.stroke();
}
export function plane(g, color, ...xy) {
  g.beginPath();
  for (let k = 0; k < xy.length; k += 2) g.lineTo(xy[k], xy[k + 1]);
  g.closePath();
  g.fillStyle = color;
  g.fill();
}
export function box(g, x, y, w, h, color) {
  g.fillStyle = color;
  g.fillRect(x, y, w, h);
}
export function spot(g, x, y, w, h, color) {
  g.fillStyle = color;
  g.beginPath();
  g.ellipse(x, y, w, h, 0, 0, Math.PI * 2);
  g.fill();
}
export function gem(g, x, y, w, h, color) {
  plane(g, color, x - w, y, x, y - h, x + w, y, x, y + h);
}
export function pebble(g, x, y, s, seed) {
  const t = (n(seed, 88) - 0.5) * s;
  spot(g, x + 1, y + 1, s * 1.06, s * 0.36, '#16253566');
  plane(
    g,
    '#3e3944',
    x - s,
    y,
    x - 0.7 * s,
    y - 0.52 * s,
    x + t,
    y - 0.72 * s,
    x + s,
    y - 0.21 * s,
    x + 0.56 * s,
    y + s * 0.18,
    x - 0.4 * s,
    y + s * 0.17,
  );
  plane(g, '#998377', x - s, y, x - 0.7 * s, y - 0.52 * s, x + t, y - 0.72 * s, x + s, y - 0.21 * s, x + t * 0.4, y - 0.08 * s);
  plane(g, '#dfc699', x - s, y, x - 0.7 * s, y - 0.52 * s, x + t, y - 0.72 * s, x + t * 0.4, y - 0.4 * s);
}
export function grass(g, x, y, s, seed) {
  const light = n(seed, 150) < 0.38;
  spot(g, x, y + 1, s * 0.97, s * 0.34, '#10263357');
  for (let i = -2; i <= 2; i++) {
    const u = x + s * i * (0.34 + n(seed + i, 55) * 0.11);
    const v = y - s * (1.08 - 0.26 * Math.abs(i) + n(seed + i, 44) * 0.44);
    plane(g, '#1b423d', x - 2, y, u, v, x + 4, y - 2, x + 1, y + 1);
    plane(g, light ? '#c5c762' : '#72c5a0', x - 1, y - 3, u, v, x + 2, y - 5);
  }
  if (n(seed, 2) < 0.28)
    for (let i = -1; i <= 1; i++) {
      const u = x + i * s * 0.39,
        v = y - s * (0.52 + n(seed + i, 9) * 0.65);
      spot(g, u, v, 2.1, 1.9, light ? '#ef8a36' : '#59b7d4');
      spot(g, u - 0.38, v - 0.85, 1.6, 1.18, light ? '#ffe379' : '#cffff8');
    }
}

// Fields of little windblown tufts. Wrap decorations across all four seams before caching the pattern.
let cover;
export function heather(g) {
  if (cover) return cover;
  const sheet = document.createElement('canvas');
  const w = 640,
    h = 512;
  sheet.width = w;
  sheet.height = h;
  const c = sheet.getContext('2d');
  for (let i = 0; i < 1700; i++) {
    const a = n(i, 1) * w,
      b = n(i, 2) * h,
      d = i < 95 ? 14 + n(i, 9) * 40 : i < 220 ? 14 : i < 330 ? 11 : 1 + n(i, 11) * 5;
    function draw(x, y) {
      if (i < 95) {
        c.beginPath();
        for (let k = 0; k < 9; k++) {
          const q = k * 0.698,
            r = d * (0.5 + n(k, i) * 0.5);
          c.lineTo(x + Math.cos(q) * r, y + Math.sin(q) * r * 0.52);
        }
        c.fillStyle = i % 2 ? '#cde87210' : '#0b475019';
        c.fill();
      } else if (i < 220) grass(c, x, y, 3 + n(i, 4) * 6, i);
      else if (i < 330) pebble(c, x, y, 1.5 + n(i, 4) * 4, i);
      else stroke(c, 0.75 + n(i, 7), i % 4 ? '#1031384f' : '#d4ed9d55', x - d * 0.48, y, x, y - 1, x + d * 0.65, y - d * 0.6);
    }
    const sx = a < d ? w : a > w - d ? -w : 0,
      sy = b < d ? h : b > h - d ? -h : 0;
    draw(a, b);
    if (sx) draw(a + sx, b);
    if (sy) draw(a, b + sy);
    if (sx && sy) draw(a + sx, b + sy);
  }
  cover = g.createPattern(sheet, 'repeat');
  return cover;
}

// Flagstones bounded by four survey points, with a keyed corner and a fine sunlit lip.
export function pave(g, width, height, seed, mode = 'sun') {
  const pale = mode === 'sun',
    dark = mode === 'dark',
    stones = pale
      ? ['#ceae74', '#d5b77e', '#c4a374', '#c1a16d', '#ddc08d']
      : dark
        ? ['#484150', '#574e5d', '#4c4859', '#363647']
        : ['#93816d', '#a69779', '#ad9b7c', '#9e886f', '#b49c7d'];
  g.save();
  g.beginPath();
  g.rect(0, 0, width, height);
  g.clip();
  box(g, 0, 0, width, height, dark ? '#191c2a' : '#53494a');
  const rows = Math.max(1, Math.round(height / 23)),
    h = height / rows;
  for (let j = 0; j < rows; j++) {
    let x = -n(j, seed) * 46,
      i = 0;
    while (x < width) {
      const q = seed + 10 * i + j * 300,
        a = n(q, 1),
        y = j * h,
        w = 37 + n(q, 5) * 37,
        t = 1 + n(q, 3) * 5;
      g.save();
      g.translate(x, y);
      plane(
        g,
        stones[Math.floor(a * stones.length)],
        0,
        t,
        t + 1,
        0.5,
        w - t,
        0.5,
        w - 1,
        3,
        w - 1,
        h - 4,
        w - 3,
        h - 1,
        4,
        h - 1,
        0,
        h - 4,
      );
      stroke(g, 1.3, dark ? '#b4a9ae83' : '#ffe8aabd', 1, t, t + 1, 1.3, w - t, 1.3);
      plane(g, '#3a2b392c', 1, h - 5, w - 1, h - 7, w - 3, h - 1, 4, h - 1);
      if (a > 0.7) plane(g, '#f8ecd820', t + 2, 3, w - t, 2, w * 0.6, h * 0.61, 6, h * 0.73);
      if (n(q, 22) > 0.68) stroke(g, 1, '#43354695', w - 9, 0, w - 15, 5, w - 11, 7, w - 16, 10);
      if (n(q, 34) < 0.6) spot(g, w * 0.5, h * 0.57, 2, 1, '#3328343b');
      g.restore();
      x += w;
      i++;
    }
  }
  g.restore();
}
// A compass with four gilt wind feathers on the chapter stones.
export function star(g, x, y, r) {
  g.save();
  g.translate(x, y);
  g.scale(r / 45, r / 62);
  for (const [d, c] of [
    [46, '#423542'],
    [43, '#ffcf72'],
    [41, '#17344a'],
    [36, '#ba8956'],
    [34, '#27666a'],
    [27, '#1b4d55'],
  ])
    spot(g, 0, 0, d, d, c);
  for (let i = 0; i < 8; i++) {
    const l = i % 2 ? 24 : 37;
    plane(g, '#b97f42', -6, -9, 0, -l, 7, -9, 0, -2);
    plane(g, '#fff2b5', -6, -9, 0, -l, 0, -6);
    g.rotate(Math.PI * 0.25);
  }
  gem(g, 0, 0, 13, 13, '#162b3e');
  gem(g, 0, 0, 10, 10, '#eeb552');
  gem(g, 0, 0, 7, 7, '#52f7f6');
  plane(g, '#f2ffff', -6, 0, 0, -6, 3, -2, 0, 1);
  g.restore();
}
export function chevron(g, x, y, angle = 0, color = '#95f9e8') {
  g.save();
  g.translate(x, y);
  g.rotate(angle);
  for (let i = 0; i < 2; i++) {
    const d = 2 * i;
    plane(g, i ? color : '#152938', -14 + d, -13 + d, -14 + d, -4, 0, 9 - d, 14 - d, -4, 14 - d, -13 + d, 0, -3 - d);
  }
  g.restore();
}
export function bluff(g, x, y, w, h, seed) {
  // Basalt seams between warm angled strata. Contact shadows anchor the platforms to their lower path.
  g.save();
  g.translate(x, y);
  g.beginPath();
  g.rect(0, 0, w, h);
  g.clip();
  box(g, 0, 0, w, h, tint(g, 0, 0, 0, h, '#63494d', '#be855c', '#6b4948', '#372b3c'));
  for (let i = 0; i < Math.ceil(w / 38); i++) {
    const xx = i * 38,
      a = n(seed, i),
      ridge = xx + 10 + a * 18,
      yy = h * (0.34 + n(221, i) * 0.5);
    plane(g, '#322737', xx + 6, 0, xx + 32, 0, xx + 41, yy, xx + 45, h, xx + 3, h, xx - 4, yy);
    plane(
      g,
      ['#99705f', '#83525a', '#ab7156', '#c48760'][i % 4],
      xx + 6,
      0,
      xx + 29,
      0,
      ridge + 8,
      yy * 0.66,
      xx + 39,
      yy,
      xx + 28,
      h - 3,
      xx + 6,
      h,
      xx + 1,
      yy,
    );
    plane(g, '#402b456c', xx + 29, 0, ridge + 8, yy * 0.66, xx + 39, yy, xx + 28, h - 3, ridge - 7, h, ridge - 13, yy);
    plane(g, '#ffd59077', xx + 6, 0, ridge, 0, ridge - 8, yy * 0.5, xx + 2, yy);
    plane(g, '#3b2b4088', xx + 1, yy, xx + 39, yy - 6, xx + 22, yy + 1, xx + 7, yy + 7);
    if (a > 0.44) stroke(g, 1.8, '#57363e', ridge - 3, 10, ridge, 18, ridge - 5, 22, ridge + 2, 31);
  }
  box(g, 0, 0, w, h, tint(g, 0, 0, 0, h, '#2e2035cc', '#66505600', '#34213933', '#19182bbb'));
  for (let i = 0; i < w; i += 18) {
    pebble(g, i, h - 2, 8 + n(seed, i) * 15, seed + i);
    if (n(i, seed) > 0.5) grass(g, i + 7, h - 1, n(i, 5) * 11 + 5, i);
  }
  g.restore();
}
