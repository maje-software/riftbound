// Spell materials follow their combat geometry. The two outer rails never move.
// The brighter centre arrives at zero on the combat timer, then the material disintegrates.
import { keep } from './gradients.js';
import { ctx as g } from './canvas.js';
import { state } from '../core/state.js';
const { sin, cos, PI, max, min, ceil, floor, abs, sqrt } = Math;
const themes = {
  void: ['#090719', '#362275', '#8746ef', '#55eaff', '#f3e3ff'],
  kiln: ['#270f1c', '#971c14', '#ff5216', '#ffb531', '#fff7b7'],
  magma: ['#351128', '#a62952', '#fb6041', '#ffbd44', '#fffade'],
  blood: ['#270617', '#781631', '#f01348', '#ff5d6f', '#ffebc4'],
  dawn: ['#402139', '#bd5736', '#ffc443', '#ffed9d', '#fffdf2'],
  rose: ['#38162c', '#a43e61', '#ff6f96', '#ffd987', '#fff8eb'],
  clock: ['#311933', '#9c4325', '#ffa842', '#ffe894', '#f7ffff'],
  lantern: ['#31132b', '#a24123', '#ff8c23', '#ffd138', '#fffcd4'],
  abyss: ['#100e2e', '#302966', '#9061f4', '#59eadb', '#fff1fd'],
  tide: ['#071d33', '#125686', '#14b4c9', '#8affdf', '#f4fff2'],
  archive: ['#1b081d', '#721c43', '#fc325a', '#ffc195', '#fff9c9'],
  winter: ['#0c183a', '#22448f', '#43aeff', '#83faff', '#fcfeff'],
  thorn: ['#192023', '#365443', '#88bc39', '#d1fc73', '#ffffc5'],
};
// Only what crosses the screen is worked out: most of a long beam or a wide ring lies outside it.
// The stretch of a strip along the x axis, `r` to each side: [from, to] or null.
function stretchInView(length, r) {
  const m = g.getTransform(),
    pad = (r + 8) * Math.hypot(m.a, m.b);
  let from = 0,
    to = length;
  for (const [step, at, size] of [
    [m.a, m.e, g.canvas.width],
    [m.b, m.f, g.canvas.height],
  ]) {
    if (abs(step) < 1e-6) {
      if (at < -pad || at > size + pad) return null;
      continue;
    }
    const p = (-pad - at) / step,
      q = (size + pad - at) / step;
    from = max(from, min(p, q));
    to = min(to, max(p, q));
  }
  return to > from ? [from, to] : null;
}
// The part of an arc from angle 0 to `span`: [from, to] or null. pad: how far its picture reaches past the line.
function arcInView(r, span, pad) {
  const m = g.getTransform(),
    { width, height } = g.canvas,
    edge = (pad + 45) * Math.hypot(m.a, m.b),
    n = max(4, ceil((r * span) / 90)); // looked at every 90 units
  let first = -1,
    last = -1;
  for (let i = 0; i <= n; i++) {
    const x = r * cos((span * i) / n),
      y = r * sin((span * i) / n),
      px = m.a * x + m.c * y + m.e,
      py = m.b * x + m.d * y + m.f;
    if (px < -edge || py < -edge || px > width + edge || py > height + edge) continue;
    if (first < 0) first = i;
    last = i;
  }
  return first < 0 ? null : [(max(0, first - 1) * span) / n, (min(n, last + 1) * span) / n];
}
function stroke(colour, w) {
  g.lineWidth = w;
  g.strokeStyle = colour;
  g.stroke();
}
function diamond(x, y, rx, ry, c, inner) {
  g.beginPath();
  g.moveTo(x - rx, y);
  g.lineTo(x, y - ry);
  g.lineTo(x + rx, y);
  g.lineTo(x, y + ry);
  g.closePath();
  g.fillStyle = c;
  g.fill();
  if (inner) {
    g.beginPath();
    g.moveTo(x - rx, y);
    g.lineTo(x + rx, y);
    g.lineTo(x, y + ry);
    g.fillStyle = inner;
    g.fill();
  }
}
function seal(kind, x, r, t, c) {
  const [dark, , hue, shine, white] = c;
  g.save();
  g.translate(x, 0);
  const size = min(13, r * 0.58);
  g.scale(size / 10, size / 10);
  if (kind === 'clock' || kind === 'lantern') {
    g.rotate(t * 2.1);
    g.beginPath();
    g.arc(0, 0, 8, 0, 2 * PI);
    g.fillStyle = dark;
    g.fill();
    stroke(hue, 2.4);
    for (let j = 0; j < 8; j++) {
      g.rotate(PI / 4);
      g.fillStyle = shine;
      g.fillRect(-1.45, 7.5, 2.9, 3.8);
    }
    if (kind === 'lantern') diamond(0, 0, 4, 6, white, shine);
    else {
      g.beginPath();
      g.moveTo(0, -6);
      g.lineTo(0, 0);
      g.lineTo(5, 0);
      stroke(white, 1.8);
    }
  } else if (kind === 'dawn' || kind === 'rose') {
    for (let i = 0; i < 2; i++) {
      g.scale(1, -1);
      for (let j = 0; j < 3; j++) diamond(-j * 4 - 3, 4 + j * 2, 7 - j * 1.3, 1.65, shine, white);
    }
    diamond(0, 0, 4, 12, white, shine);
    diamond(0, 0, 2.4, 5, hue);
  } else if (kind === 'archive' || kind === 'void' || kind === 'abyss') {
    diamond(0, 0, 15, 8, shine, hue);
    diamond(0, 0, 12, 6, dark);
    diamond(0, 0, 3, 6, white, shine);
    for (let i = 0; i < 2; i++) {
      g.scale(1, -1);
      g.fillStyle = shine;
      g.fillRect(-0.9, 7, 1.8, 5);
    }
  } else if (kind === 'winter') {
    for (let i = 0; i < 3; i++) {
      g.rotate(PI / 3);
      diamond(0, 0, 2, 11, white, shine);
    }
  } else {
    // Embers, droplets, foam and leaves travel on the current.
    for (let i = 0; i < 3; i++) {
      const y = sin(x * 0.08 + i * 2.1 + t * 4) * 7;
      g.fillStyle = i ? shine : white;
      g.beginPath();
      g.ellipse(-11 * i, y, i ? 3 : 6, i ? 1.5 : 2.7, 0.24 * cos(i + x), 0, 2 * PI);
      g.fill();
    }
  }
  g.restore();
}
// Where a strip through (x, y) at angle `a`, `r` to each side, crosses a round floor: [start, length], for beam().
export function acrossFloor(x, y, a, r, floor) {
  const dx = floor.x - x,
    dy = floor.y - y,
    along = dx * cos(a) + dy * sin(a),
    off = max(0, abs(dy * cos(a) - dx * sin(a)) - r),
    half = sqrt(max(0, floor.r * floor.r - off * off));
  return [along - half, 2 * half];
}
// The heights of one strand, for its edge and for the way back along it; and the directions of the points of an arc.
const crest = new Float32Array(216),
  dirX = new Float32Array(216),
  dirY = new Float32Array(216);
// The caller supplies the local left edge, exact length and HALF width of the damaging strip.
export function beam(kind, x, length, r, f, live, fade = 1) {
  if (!(length > 0 && r > 0 && fade > 0)) return;
  const c = themes[kind] || themes.void;
  const [ink, deep, hue, light, white] = c,
    t = state.time;
  g.save();
  g.translate(x, 0);
  const view = stretchInView(length, r);
  if (!view) {
    g.restore();
    return;
  }
  const [from, to] = view;
  g.shadowBlur = 0;
  g.lineCap = 'butt';
  const alpha = g.globalAlpha * min(1, fade);
  const flame = kind === 'kiln' || kind === 'magma',
    tide = kind === 'tide' || kind === 'abyss',
    organic = kind === 'blood' || kind === 'thorn';
  const speed = flame ? 248 : tide ? 119 : organic ? 143 : 92;
  // Each colour and half-width has exactly the same cross-section through every sweep.
  const hot = keep('beam ' + ink + ' ' + r, () => {
    const hot = g.createLinearGradient(0, -r, 0, r);
    for (const [p, q] of [
      [0, ink],
      [0.08, deep],
      [0.36, hue],
      [0.47, light],
      [0.5, white],
      [0.53, light],
      [0.7, hue],
      [0.93, deep],
      [1, ink],
    ])
      hot.addColorStop(p, q);
    return hot;
  });
  g.globalAlpha = alpha * (live ? 0.95 : 0.24 + 0.15 * f);
  g.fillStyle = hot;
  g.fillRect(0, -r, length, 2 * r);
  // Filaments and travelling symbols can cross an end or a side. Keep the full
  // mask for them. The six straight rails already fit, except on very narrow
  // lanes or when a caller sends a charge outside its usual range. Masking
  // those long rotated rectangles again softens both edges and is costly.
  const contained = r >= 4 && f >= 0 && f <= 1;
  if (contained) g.save();
  g.beginPath();
  g.rect(0, -r, length, 2 * r);
  g.clip();
  const count = min(210, ceil(length / (flame ? 10 : 16))),
    first = floor((from * count) / length),
    last = min(count, ceil((to * count) / length));
  for (let j = 0; j < (live ? 4 : 2); j++) {
    const side = j % 2 ? 1 : -1,
      p = j * 4.7;
    const y = (u) => {
      const a = u * 0.039 - t * 5 + p;
      return sin(a) * 0.53 + sin(a * 1.79 + t * 3) * 0.27 + sin(a * 3.2 + p) * 0.2;
    };
    // Curl breaking foam, whips of blood, spines of fire and straight shafts of light.
    g.beginPath();
    for (let i = first; i <= last; i++) {
      const u = (i * length) / count,
        v = y(u);
      crest[i] = v;
      const k = flame ? 0.22 + 0.68 * abs(v) : organic || tide ? 0.43 + 0.34 * v : 0.44 + 0.14 * v;
      g.lineTo(u, r * side * (j >= 2 ? k * 0.42 : k) * (live ? 1 : 0.7 + 0.24 * f));
    }
    if (flame || tide) {
      for (let i = last; i >= first; i--) g.lineTo((i * length) / count - 5, r * side * (0.17 + crest[i] * 0.12));
      g.fillStyle = j < 2 ? light : white;
      g.globalAlpha = alpha * (live ? 0.65 : 0.12 + 0.19 * f);
      g.fill();
    } else {
      g.globalAlpha = alpha * (live ? 0.85 : 0.27 + 0.34 * f);
      stroke(j < 2 ? light : white, j < 2 ? 2.1 : 3.4);
    }
  }
  if (live) {
    g.globalAlpha = alpha * 0.87;
    g.fillStyle = white;
    g.fillRect(0, -r * 0.064, length, r * 0.128);
    for (let j = 0; j < length / 48; j++) {
      const u = (j * 53 + t * speed * 1.72) % length;
      if (u < from - 14 || u > to + 14) continue;
      diamond(u, r * 0.81 * sin(j * 15.4 + t * 3), 5 + (j % 9), 1.6, j % 3 ? light : white);
    }
  }
  const spacing = flame ? 92 : tide ? 114 : 128;
  g.globalAlpha = alpha * (live ? 0.78 : 0.56 + 0.37 * f);
  for (let u = (t * speed) % spacing; u < length; u += spacing) if (u > from - 40 && u < to + 40) seal(kind, u, r, t, c);
  if (contained) g.restore();
  for (const s of [-1, 1]) {
    g.globalAlpha = alpha;
    g.fillStyle = ink;
    g.fillRect(0, s * r - (s > 0 ? 4 : 0), length, 4);
    g.fillStyle = live ? white : light;
    g.fillRect(0, s * (r - 1.8) - 1.2, length, 2.4);
    if (!live) {
      g.globalAlpha = alpha * (0.6 + 0.32 * f);
      g.fillStyle = white;
      g.fillRect(0, s * (r - 3) * (1 - f) - 0.85, length, 1.7);
    }
  }
  g.restore();
}

// A trail of curling spray behind a void front. Clip by angle, so wisps never
// invade a dodge window. Hard contact stays on the two continuous rails.
function breakers(r, span, from, to, w, t, phase, hue, shine, deep) {
  const reach = min(w * 1.52, (r - w) * 0.81);
  if (reach < 5) return;
  g.save();
  g.beginPath();
  g.arc(0, 0, r + w, from, to);
  g.arc(0, 0, r - w - reach, to, from, true);
  g.closePath();
  g.clip();
  const n = min(60, ceil((r * span) / 42));
  for (let i = 0; i < n; i++) {
    const a = ((i + 0.5 + 0.19 * sin(3.95 * i - 4.5 * t)) * span) / n;
    if (a < from || a > to) continue;
    const b = i * 2.4 + t * 6 + phase;
    const l = reach * (0.63 + 0.26 * sin(b) + 0.11 * cos(t * 9 + i * 3));
    g.save();
    g.rotate(a);
    g.translate(r - w * 0.76, 0);
    g.beginPath();
    g.moveTo(2, -30);
    g.bezierCurveTo(-0.24 * l, -7, -1.14 * l, -13, -l, 13);
    g.bezierCurveTo(-0.92 * l, 5, -l * 0.61, -1, -0.54 * l, 8);
    g.quadraticCurveTo(-0.6 * l, 17, 3, 31);
    g.fillStyle = deep + 'a9';
    g.fill();
    stroke(hue + '85', 2.5);
    g.beginPath();
    g.moveTo(-l * 0.94, 8);
    g.bezierCurveTo(-l * 0.92, -8, -l * 0.34, -6, -l * 0.24, 6);
    g.quadraticCurveTo(-l * 0.2, 11, -l * 0.38, 11);
    stroke(i % 4 ? hue + 'af' : shine + 'b0', 1.25);
    diamond(-0.91 * l, -7 + sin(b) * 10, 1.6, 2.8, shine + 'a0', deep);
    g.restore();
  }
  g.restore();
}

// Displace several filaments in polar coordinates inside a fixed annular sector.
// No arc is ever drawn across a gap, even when its start passes through 2π.
export function front(kind, r, start, end, half, live = true, charge = 1, phase = 0) {
  if (r < 1 || end <= start) return;
  const [ink, deep, hue, shine, white] = themes[kind] || themes.void;
  const t = state.time,
    span = end - start,
    w = min(half, r * 0.85);
  g.save();
  g.rotate(start);
  const view = arcInView(r, span, w * 2.6 + 32);
  if (!view) {
    g.restore();
    return;
  }
  const [from, to] = view;
  g.lineCap = 'butt';
  g.lineJoin = 'round';
  g.shadowBlur = 0;
  const alpha = g.globalAlpha,
    a = live ? 1 : 0.4 + charge * 0.4;
  g.globalAlpha = alpha * a;
  if (live && kind === 'void') breakers(r, span, from, to, w, t, phase, hue, shine, deep);
  const gradient = g.createRadialGradient(0, 0, r - w, 0, 0, r + w);
  for (const [p, c] of [
    [0, ink + '88'],
    [0.12, deep],
    [0.29, hue],
    [0.42, deep],
    [0.56, ink],
    [0.76, deep],
    [0.88, shine],
    [0.94, white],
    [1, hue],
  ])
    gradient.addColorStop(p, c);
  g.beginPath();
  g.arc(0, 0, r, from, to);
  stroke(ink + '87', w * 2 + 3);
  // The ring as a filled shape: a stroke with a gradient is painted by the processor in Firefox (render/canvas.js).
  g.beginPath();
  g.arc(0, 0, r + w, from, to);
  g.arc(0, 0, r - w, to, from, true);
  g.closePath();
  g.fillStyle = gradient;
  g.fill();
  g.clip();
  const band = kind === 'void' || kind === 'abyss',
    points = min(215, max(22, ceil((r * (to - from)) / 8))),
    angle = (i) => from + ((to - from) * i) / points;
  for (let i = 0; i <= points; i++) {
    dirX[i] = cos(angle(i));
    dirY[i] = sin(angle(i));
  }
  // Pairs of tips roll over each other as the wave travels. The violet backwash
  // and leading cyan lip run in counterpoint on the two sides of the portal.
  for (let k = 0; k < 4; k++) {
    const dir = k % 2 ? -1 : 1,
      b = k * 1.82 + phase;
    g.beginPath();
    for (let i = 0; i <= points; i++) {
      const s = angle(i) * (r + 34) * 0.049;
      const swell = sin(s + dir * t * 5 + b) + 0.45 * sin(2.67 * s - t * 9.4 + b) + 0.19 * cos(5.77 * s + t * 12 + b);
      const v = r + w * (0.19 * dir + 0.33 * swell + sin(s * 0.41 + dir * t * 3 + b) * 0.19);
      g.lineTo(dirX[i] * v, dirY[i] * v);
    }
    g.globalAlpha = alpha * a * (k < 2 ? 0.57 : 0.87);
    stroke(k < 2 ? hue : k === 2 ? shine : white, k < 2 ? w * 0.24 : k === 2 ? 1.95 : 1.1);
  }
  if (band) {
    const n = min(46, ceil((r * span) / 80));
    for (let i = 0; i < n; i++) {
      const theta = ((i + 0.41) * span) / n;
      if (theta < from || theta > to) continue;
      const k = t * 3.8 + i * 2.4,
        x = w / 20,
        y = ((1.4 + sin(k) * 0.57) * w) / 30;
      g.save();
      g.rotate(theta);
      g.translate(r, 0);
      g.globalAlpha = alpha * a;
      g.rotate(0.2 * cos(k));
      // Stretched point by point: a stroke under an uneven scale is painted by the processor in Firefox.
      g.beginPath();
      g.moveTo(-16 * x, -22 * y);
      g.bezierCurveTo(-21 * x, 8 * y, 18 * x, -19 * y, 11 * x, 19 * y);
      g.quadraticCurveTo(16 * x, -9 * y, 4 * x, -9 * y);
      g.quadraticCurveTo(-13 * x, -7 * y, -16 * x, -22 * y);
      g.fillStyle = ink;
      g.fill();
      stroke(hue, 1.2 * sqrt(x * y));
      diamond(-5 * x, 0, 4 * x, 6 * y, shine, deep);
      g.restore();
    }
  }
  for (let i = 0, n = min(72, ceil((r * span) / 26)); i < n; i++) {
    const p = (i * 0.75488 + t * 0.94) % 1,
      theta = ((i + 0.5) * span) / n;
    if (theta < from || theta > to) continue;
    const dist = r + (p - 0.5) * w * 1.93;
    g.globalAlpha = alpha * a * sin(p * PI);
    diamond(cos(theta) * dist, sin(theta) * dist, 1 + (i % 4), 1.5 + (i % 3), i % 2 ? white : shine, hue);
  }
  g.restore();
  if (span > 6.282) return;
  for (const angle of [start, end]) {
    g.save();
    g.rotate(angle);
    g.translate(r, 0);
    g.beginPath();
    g.moveTo(-w, 0);
    g.lineTo(w, 0);
    stroke(ink, 5);
    stroke(white, 2.1);
    diamond(0, 0, w * 0.71, 5, white, hue);
    diamond(0, 0, w * 0.38, 2.8, ink, shine);
    g.restore();
  }
}
