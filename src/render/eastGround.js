// The eastern court and its old stone roads. All coordinates are world-locked, painted into the terrain cache.
import { far, marchBorder, glassBorder, SOUTHLANDS, MAW_GATE } from '../core/constants.js';
import { terrainHash as hash, terrainSmooth as fade, terrainNoise } from '../core/math.js';
import { soilBeds, causeways } from './traverse.js';
import { inWater } from '../world/rivers.js';
import { regionWarp, crossWarp, enableBorders } from '../world/regions.js';
const { min, max, abs, sqrt, cos, sin, floor, PI } = Math;
const TAU = PI * 2;
const originalGate = { x: marchBorder + 700, y: far(4330) };
function series(a, b, s) {
  let v = (hash(a, b, s) * 4294967296) | 0;
  return () => ((v = (Math.imul(v, 1664525) + 1013904223) | 0) >>> 0) / 4294967296;
}
function outline(g, points) {
  g.beginPath();
  for (const p of points) g.lineTo(p[0], p[1]);
  g.closePath();
}
function line(g, color, w, ...points) {
  g.beginPath();
  for (const p of points) g.lineTo(p[0], p[1]);
  g.strokeStyle = color;
  g.lineWidth = w;
  g.stroke();
}
function fill(g, color, ...points) {
  outline(g, points);
  g.fillStyle = color;
  g.fill();
}
function ellipse(g, x, y, a, b, c) {
  g.fillStyle = c;
  g.beginPath();
  g.ellipse(x, y, a, b, 0, 0, TAU);
  g.fill();
}
function wash(g, x, y, r, col) {
  const t = g.createRadialGradient(x, y, 0, x, y, r);
  t.addColorStop(0, col);
  t.addColorStop(1, col.slice(0, 7) + '00');
  g.fillStyle = t;
  g.fillRect(x - r, y - r, 2 * r, 2 * r);
}
// Periodic, band-limited micro-relief. The same material can be turned and stretched over slabs and loam.
let stone;
function surface() {
  if (stone) return stone;
  const s = 512,
    n = s * s,
    c = typeof document === 'undefined' ? new OffscreenCanvas(s, s) : document.createElement('canvas');
  c.width = c.height = s;
  const g = c.getContext('2d'),
    img = g.createImageData(s, s),
    height = new Float32Array(n),
    lim = s - 1;
  for (const [pitch, amount] of [
    [128, 1.8],
    [64, 0.98],
    [32, 0.78],
    [16, 0.46],
    [8, 0.24],
    [4, 0.155],
    [2, 0.068],
  ]) {
    const cells = s / pitch,
      grid = Float32Array.from({ length: cells * cells }, (_, i) => hash(i, pitch, 157) - 0.5);
    const wt = Float32Array.from({ length: pitch }, (_, i) => fade(0, pitch, i));
    for (let j = 0; j < s; j++) {
      const row = floor(j / pitch) * cells,
        next = (row + cells) % grid.length,
        v = wt[j % pitch];
      let left = 0;
      for (let col = 0; col < cells; col++) {
        const right = (col + 1) % cells,
          m = grid[row + col] * (1 - v) + grid[next + col] * v,
          d = grid[row + right] * (1 - v) + grid[next + right] * v - m;
        for (let i = 0; i < pitch; i++) height[j * s + left++] += amount * (m + d * wt[i]);
      }
    }
  }
  for (let i = 0; i < n; i++) {
    const h = height[i],
      off = i & ~lim;
    const dx = height[off | ((i - 1) & lim)] - height[off | ((i + 1) & lim)];
    const dy = height[(i - s) & (n - 1)] - height[(i + s) & (n - 1)];
    const edge = max(0, 1 - abs(h - 0.36) * 12);
    const shade = 128 + 24 * h - 132 * dx - 95 * dy - edge * 10;
    img.data[4 * i] = shade + 0.8;
    img.data[4 * i + 1] = shade;
    img.data[4 * i + 2] = shade + 1;
    img.data[4 * i + 3] = 255;
  }
  g.putImageData(img, 0, 0);
  stone = c;
  return c;
}
function patina(g, cx, cy, w, h, angle, k, opacity) {
  g.save();
  g.globalCompositeOperation = 'overlay';
  g.globalAlpha = opacity;
  g.translate(cx + w / 2, cy + h / 2);
  g.rotate(angle);
  g.scale(k, k * 0.71);
  const d = (w + h) / k;
  const pat = g.createPattern(surface(), 'repeat');
  const tx = (cos(angle) * (cx + w / 2) + sin(angle) * (cy + h / 2)) / k;
  const ty = (-sin(angle) * (cx + w / 2) + cos(angle) * (cy + h / 2)) / (k * 0.71);
  pat.setTransform(new DOMMatrix().translate(-(tx % 512), -(ty % 512)));
  g.fillStyle = pat;
  g.fillRect(-d, -d, 2 * d, 2 * d);
  g.restore();
}
const slate = ['#505863', '#576473', '#596471', '#5b6975', '#666f79', '#4c5865', '#566273'];
const dune = ['#93765d', '#a28263', '#927361', '#947563', '#887058', '#806552', '#a48a6e'];
function block(g, x, y, w, h, rng, metal = false, warm = false, chip = 1) {
  const inset = 0.46 + rng() * 0.46;
  x += inset;
  y += inset;
  w -= inset * 2;
  h -= inset * 2;
  const k = min(w, h) * 0.19 * chip,
    a = 1 + rng() * k,
    b = 0.5 + rng() * k,
    d = 1 + rng() * k,
    e = 1 + rng() * k;
  const face = [
    [x, y + a],
    [x + a, y],
    [x + w - b, y],
    [x + w, y + b],
    [x + w, y + h - d],
    [x + w - d, y + h],
    [x + e, y + h],
    [x, y + h - e],
  ];
  const c = metal ? (rng() < 0.5 ? '#897152' : '#7a654d') : (warm ? dune : slate)[floor(rng() * 7)];
  g.save();
  g.translate(1, 2.5);
  fill(g, metal ? '#352f29' : warm ? '#392a23' : '#151d26', ...face);
  g.restore();
  fill(g, c, ...face);
  line(g, '#151b216d', 1.45, ...face.slice(3, 8));
  line(g, metal ? '#edd897c9' : '#e7e5cd75', 1.1, face[7], face[0], face[1], face[2]);
  if (w > 18 && h > 10) {
    const seam = x + w * (0.12 + rng() * 0.7);
    fill(g, '#f6dfb51c', face[0], face[1], face[2], [seam, y + 1.4], [x + 1, y + h * 0.54]);
    if (rng() < 0.24 * chip) {
      const bend = rng() < 0.5 ? -1 : 1;
      const q = [
        [seam, y],
        [seam + bend * (1 + rng() * 4), y + h * (0.1 + 0.2 * rng())],
        [seam - bend * 1.7, y + h * 0.36],
        [seam + w * (rng() - 0.49) * 0.38, y + h * (0.52 + rng() * 0.4)],
      ];
      line(g, '#202530bd', 0.96, ...q);
      line(g, '#e7e5c94e', 0.85, ...q.map(([x, y]) => [x + 1, y]));
    }
    if (rng() < 0.2) fill(g, '#2526348d', [x + w * 0.44, y + h], [x + w * 0.54, y + h - 2], [x + w * 0.61, y + h]);
  }
}
function recess(g, x, y, w, h) {
  g.fillStyle = '#0b101969';
  g.fillRect(x - 1, y + 1, w + 3, h + 2);
  g.fillStyle = '#242c35';
  g.fillRect(x, y, w, h);
}
function diamond(g, x, y, r) {
  fill(g, '#322821', [x - r - 1, y], [x, y - r * 1.48], [x + r + 1, y], [x, y + r * 1.48]);
  fill(g, '#b89863', [x - r, y], [x, y - r * 1.26], [x + r, y], [x, y + r * 1.26]);
  fill(g, '#755a3b', [x - r * 0.72, y], [x, y - r], [x + r * 0.72, y], [x, y + r * 0.89]);
  line(g, '#ddbe88a1', 0.9, [x - r * 0.65, y], [x, y - r], [x + r * 0.65, y]);
}
function kerb(g, x, y, w, h, rng, s, warm) {
  block(g, x, y, w, h, rng, false, warm, 0.62);
  const k = x + w * 0.5;
  line(g, '#252429b0', 4, [k, y], [k, y + h]);
  line(g, '#94784b', 2.6, [k, y], [k, y + h]);
  line(g, '#eac67db8', 0.72, [k - 0.8, y], [k - 0.8, y + h]);
  if (s % 4 === 0) diamond(g, k, y + h / 2, 4.5);
  else for (const dy of [3, h - 3]) ellipse(g, k, dy + y, 1.4, 1.45, '#3e3528');
}
function oldRoad(g, ox, oy, start, end, viewMin, viewMax, horizontal, variant, warm) {
  const width = horizontal ? 54 : 89,
    pitch = horizontal ? 36 : 23;
  const tilt = (t) =>
    horizontal
      ? -60 * fade(650, 2380, t) + 19 * sin(t / 268) * fade(670, 1400, t) + 29 * sin(t / 302) * fade(435, 1170, -t)
      : 44 * sin(t / 164) * fade(437, 1140, abs(t));
  const low = max(floor(start / pitch), floor(viewMin / pitch) - 1),
    high = min(floor(end / pitch), floor(viewMax / pitch) + 1);
  if (low > high) return;
  g.save();
  g.translate(ox, oy);
  if (horizontal) g.transform(0, 1, 1, 0, 0, 0);
  for (let i = low; i <= high; i++) {
    const s = i * pitch,
      r = series(i, variant, 547),
      offset = tilt(s),
      d = (tilt(s + pitch) - offset) / pitch;
    const strength = fade(start, start + 265, s) * (1 - fade(end - 375, end, s));
    if (strength < 0.015) continue;
    g.save();
    g.transform(1, 0, d, 1, offset, s);
    g.globalAlpha = strength;
    const dark = g.createLinearGradient(-width - 34, 0, width + 34, 0);
    for (const [t, c] of [
      [0, '#090f1700'],
      [0.15, '#090f179e'],
      [0.85, '#090f179e'],
      [1, '#090f1700'],
    ])
      dark.addColorStop(t, c);
    g.fillStyle = dark;
    g.fillRect(-width - 34, -0.5, width * 2 + 68, pitch + 1);
    const bold = horizontal ? abs(s) < 747 : abs(s) < 494;
    const intact = bold || r() > 0.24;
    if (intact) recess(g, -width, 0, 2 * width, pitch);
    const curb = horizontal ? 12 : 16;
    for (const sign of [-1, 1]) {
      if (!intact && r() < 0.48) continue;
      const x = sign > 0 ? width - curb : -width;
      kerb(g, x, 0, curb, pitch, r, i + variant, warm);
      if (r() < 0.61) block(g, sign > 0 ? width : -width - 13, 0, 13, pitch * 0.82, r, false, warm);
    }
    const cols = horizontal ? (i % 2 === 0 ? 3 : 4) : i % 2 === 0 ? 4 : 5;
    let x = -width + curb;
    for (let j = 0; j < cols; j++) {
      const remain = cols - j,
        left = width - curb - x;
      const w = remain === 1 ? left : (left / remain) * (0.78 + 0.44 * r());
      if (intact || r() < 0.72) block(g, x, 0, w, pitch, r, false, warm, bold ? 0.7 : 1.3);
      x += w;
    }
    if (i % 8 === 0) {
      for (const u of [-1, 1]) line(g, '#b99a5c80', 1, [u * 14, 1], [u * (width - curb), 1]);
    }
    g.restore();
  }
  g.restore();
}
function court(g, x, y, size, ring = 0) {
  g.save();
  g.translate(x, y);
  g.scale(size, 0.66 * size);
  const rng = series(x, y, 87);
  const tile = ring === 1 ? dune : slate;
  wash(g, 1, 6, 174, '#080f18ce');
  ellipse(g, 1, 4, 143, 143, '#101b25');
  ellipse(g, 0, 0, 144, 144, '#242c35');
  const annulus = (r, R, count, offset) => {
    const point = (a, v) => [cos(a) * v, sin(a) * v];
    for (let i = 0; i < count; i++) {
      const angle = ((i + offset) * TAU) / count,
        extent = TAU / count;
      const pad = 0.73 / R,
        lo = angle + pad,
        hi = angle + extent - pad;
      const pts = [
        point(lo, R - 2),
        point(lo + pad * 1.9, R - 0.5),
        point((lo + hi) / 2, R),
        point(hi - pad * 1.6, R - 0.5),
        point(hi, R - 2),
        point(hi - pad * 0.85, r + 1),
        point((hi + lo) / 2, r),
        point(lo + pad * 0.85, r + 1),
      ];
      fill(g, tile[floor(rng() * tile.length)], ...pts);
      line(g, '#c7c2b269', 1.15, pts[0], pts[1], pts[2], pts[3]);
      line(g, '#12182194', 1.13, pts[4], pts[5], pts[6], pts[7]);
    }
  };
  annulus(120, 144, 42, 0);
  for (const r of [118.5, 79, 32.5]) {
    ellipse(g, 0, 0, r + 2.7, r + 2.7, '#27231f');
    ellipse(g, 0, 0, r + 1.5, r + 1.5, '#d3b171');
    ellipse(g, 0, 0, r + 0.5, r + 0.5, '#967647');
    ellipse(g, 0, 0, r - 1, r - 1, '#25272b');
    if (r > 100) annulus(81, 116, 24, 0.5);
    if (r === 79) annulus(34, 76, 16, 0);
  }
  if (ring === 2) {
    for (let i = 0; i < 12; i++) {
      g.rotate(TAU / 12);
      fill(g, '#382b1e', [-13, -64], [0, -109], [13, -64], [0, -44]);
      fill(g, '#b39c6d', [-10, -64], [0, -101], [10, -64], [0, -49]);
      fill(g, '#534737', [0, -100], [8, -64], [0, -51]);
      fill(g, '#4f6065', [-6, -64], [0, -85], [6, -64], [0, -55]);
      diamond(g, 0, -132, 4);
    }
  } else
    for (let i = 0; i < 64; i++) {
      g.save();
      g.rotate((i * TAU) / 64);
      if (!(i % 8)) {
        const tip = i % 16 === 0 ? 135 : 104;
        fill(g, '#302920', [-15, -57], [0, -tip], [15, -57], [0, -32]);
        fill(g, '#b89b61', [-12, -58], [0, -tip + 5], [12, -58], [0, -36]);
        fill(g, '#56462f', [0, -tip + 9], [9, -57], [0, -39]);
        fill(g, '#3a444e', [-6, -57], [0, -tip + 16], [6, -57], [0, -46]);
      } else if (!(i % 4)) diamond(g, 0, -98, 5);
      if (i % 2 === 0) line(g, '#b6975e', 1.5, [0, -115], [0, -(i % 4 ? 110 : 105)]);
      else line(g, '#7a603e', 1, [0, -115], [0, -112]);
      g.restore();
    }
  ellipse(g, 0, 0, 27, 27, '#435058');
  for (let i = 0; i < 8; i++) {
    g.rotate(PI / 4);
    diamond(g, 0, -25, 2.2);
  }
  g.restore();
}
// The edge of each moss bank contains bent blades, flecks of limestone and dry leaves.
function scree(g, rng, warm) {
  const size = 3.2 + rng() * 8;
  for (let i = 0; i < 4; i++) {
    const x = (rng() - 0.5) * 65,
      y = (rng() - 0.5) * 31,
      w = size * (0.24 + rng() * 0.78),
      h = w * (0.3 + rng() * 0.47);
    ellipse(g, x + 1, y + 2, w + 1, h * 0.93, '#17171988');
    const points = [
      [x - w, y - h * 0.39],
      [x - w * 0.4, y - h],
      [x + w * 0.77, y - h * 0.98],
      [x + w, y + h * 0.14],
      [x + w * 0.52, y + h * 0.64],
      [x - w * 0.63, y + h * 0.48],
    ];
    fill(g, warm ? '#6e5440' : '#39464e', ...points);
    fill(g, warm ? '#ac8761' : '#647079', points[0], points[1], points[2], [x + w * 0.6, y], [x - w * 0.3, y + h * 0.15]);
    line(g, warm ? '#dfab76a8' : '#d2dec490', 0.8, points[0], points[1], points[2]);
  }
}
function tussock(g, rng, warm) {
  const wide = rng() * 13 + 7,
    bend = rng() - 0.5,
    high = 5 + 14 * rng();
  ellipse(g, 0, 1, wide, wide * 0.26, '#0e141966');
  for (let n = 0; n < 18; n++) {
    const v = rng() - 0.5,
      x = v * wide * 1.62,
      y = (rng() - 0.5) * wide * 0.35;
    const h = high * (0.3 + rng() * 0.73),
      lean = (3.4 * v + bend) * h * 0.59;
    const color = n < 6 ? (warm ? '#4d3b2c' : '#1f302c') : n < 13 ? (warm ? '#a48a59' : '#495c47') : warm ? '#d0ad6e' : '#8b986b';
    fill(
      g,
      color,
      [x - 1, y],
      [x + lean * 0.3 - 1, y - h * 0.55],
      [x + lean, y - h],
      [x + lean * 0.3 + 1, y - h * 0.46],
      [x + 1, y],
    );
  }
}
function leavings(g, r, warm) {
  for (let i = 0; i < 7; i++) {
    const x = (r() - 0.5) * 52,
      y = (r() - 0.5) * 29,
      h = r() * 4 + 1,
      a = r() * TAU;
    const dx = cos(a) * h,
      dy = sin(a) * 0.62 * h;
    const color = warm ? (i % 2 ? '#f7cb798a' : '#885431bd') : i % 2 ? '#b06b4fc9' : '#663a37ca';
    line(g, '#141b239a', 1.6, [x - dx, y - dy + 1], [x + dx, y + dy + 1]);
    fill(g, color, [x - dx, y - dy], [x + dy * 0.61, y - dx * 0.44], [x + dx, y + dy], [x - dy * 0.55, y + dx * 0.41]);
  }
}
function formations(g, cx, cy, w, h, gate, fine) {
  const pitch = fine ? 44 : 123;
  for (let j = floor((cy - 140) / pitch); j < (cy + h + 140) / pitch; j++)
    for (let i = floor((cx - 140) / pitch); i < (cx + w + 140) / pitch; i++) {
      const r = series(i, j, fine ? 163 : 613),
        x = (i + r()) * pitch,
        y = (j + r()) * pitch;
      const px = x - gate.x,
        py = y - gate.y,
        xx = x + regionWarp(x, y);
      const strength =
        fade(glassBorder - 840, glassBorder + 580, xx) * (1 - fade(SOUTHLANDS - 700, SOUTHLANDS + 500, y + crossWarp(x)));
      if (strength < 0.05 || inWater(x, y, 36)) continue;
      const nearGate = abs(px) < 950 && abs(py) < 865;
      const warm = xx < marchBorder && !nearGate;
      const u = x - MAW_GATE.x,
        v = y - MAW_GATE.y;
      const inRoad =
        (abs(px) < 121 && abs(py) < 1030) ||
        (px > -1230 && px < 2460 && abs(py + 60 * fade(650, 2380, px)) < 79) ||
        Math.hypot(px, py * 1.5) < 170 ||
        Math.hypot(px - 620, py * 1.5) < 145 ||
        (abs(u) < 120 && v > -300 && v < 1100) ||
        (abs(u) < 720 && abs(v) < 81) ||
        Math.hypot(u, v * 1.5) < 162;
      const roll = r();
      if (fine && roll > (inRoad ? 0.072 : 0.33 + terrainNoise(x, y, 95, 502) * 0.31)) continue;
      g.save();
      g.translate(x, y);
      g.globalAlpha = strength;
      if (fine) {
        const k = 0.47 + r() * 0.78;
        g.scale(k, k);
        if (inRoad || roll < 0.11) leavings(g, r, warm);
        else if (roll < 0.24) scree(g, r, warm);
        else {
          const tufts = 1 + floor(r() * 3);
          for (let n = 0; n < tufts; n++) {
            g.translate((r() - 0.5) * 40, (r() - 0.55) * 13);
            tussock(g, r, warm);
            if (r() < 0.19) {
              const height = 10 + r() * 13;
              line(g, warm ? '#645b36' : '#415946', 1.25, [2, 1], [0, -height * 0.44], [-2, -height]);
              for (let k = 0; k < 4; k++) {
                const h = -height + 2.25 * k;
                ellipse(g, k % 2 ? -3 : 0, h, 1.7, 1.4, warm ? '#d49656' : '#979ab2');
                ellipse(g, k % 2 ? -4 : -1, h - 0.4, 0.9, 0.8, warm ? '#f0ca8f' : '#c6c7d3');
              }
            }
          }
        }
      } else {
        g.rotate((r() - 0.5) * 0.74);
        g.scale(1, 0.44 + 0.36 * r());
        const color = warm
          ? roll < 0.22
            ? '#d6aa7281'
            : roll < 0.52
              ? '#572e2b68'
              : '#443a2f57'
          : roll < 0.27
            ? '#85948e70'
            : roll < 0.56
              ? '#4b623ead'
              : '#101d27a8';
        const radius = 52 + r() * 106;
        wash(g, 0, 0, radius, color);
        for (let n = 0; n < 10; n++) {
          const q = (r() - 0.5) * radius * 1.4,
            t = (r() - 0.5) * radius * 0.82;
          wash(g, q, t, (0.1 + r() * 0.28) * radius, color);
        }
        if (roll > 0.726 && roll < 0.84 && !inRoad) {
          g.globalAlpha *= 0.5;
          if (r() < 0.5) {
            for (let n = 0; n < 4; n++) block(g, 0, n * 23, 44 + r() * 19, 23, r, false, warm, 1.5);
          } else {
            const start = (r() - 0.5) * TAU;
            for (let n = 0; n < 9; n++) {
              g.rotate(n === 0 ? start : TAU / 36);
              block(g, -6, -90, 13, 19, r, n === 4, warm);
            }
          }
        }
      }
      g.restore();
    }
}
export function eastGround(g, cx, cy, w, h, gate = originalGate, seed = 1205) {
  const scale = g.getTransform().a;
  const eastern = cx + w > glassBorder - 4900 && cy < SOUTHLANDS + 2000;
  g.save();
  if (cx < glassBorder + 5000 || cy + h > SOUTHLANDS - 2400) soilBeds(g, cx, cy, w, h, seed, scale);
  if (eastern) formations(g, cx, cy, w, h, gate, false);
  causeways(g, cx, cy, w, h, seed, scale);
  const paths = (o, warm) => {
    const x = cx - o.x,
      y = cy - o.y,
      ax = warm ? 710 : 1460;
    if (x < -ax - w || x > ax + 1200 || y < -1450 - h || y > 1410) return;
    if (abs(y + h * 0.5) < h * 0.5 + 174) oldRoad(g, o.x, o.y, -ax, warm ? ax : 2530, x, x + w, true, warm ? 118 : 735, warm);
    if (abs(x + w * 0.5) < w * 0.5 + 180) oldRoad(g, o.x, o.y, warm ? -360 : -1280, 1310, y, y + h, false, warm ? 87 : 93, warm);
    if (x < 150 && x + w > -150 && y < 110 && y + h > -110) court(g, o.x, o.y, warm ? 0.86 : 1, warm ? 1 : 0);
    if (!warm && x < 750 && x + w > 485 && y < 100 && y + h > -100) court(g, o.x + 620, o.y, 0.79, 2);
  };
  paths(gate, false);
  paths(MAW_GATE, true);
  if (eastern) {
    // Pavers under the old shrines stay fixed to the ground with the terrain cache.
    for (const [x, y, ring, size, road] of [
      [64000, 12340, 1, 0.82, 1],
      [71000, 23800, 2, 0.96, 1],
      [far(16800), far(5350), 1, 1.26, 0],
      [72238, 15144, 2, 0.61, 0],
    ]) {
      if (cx > x + 210 || cy > y + 700 || cx + w < x - 210 || cy + h < y - 700) continue;
      if (road) oldRoad(g, x, y, -580, 660, cy - y, cy + h - y, false, 234, ring === 1);
      if (cy < y + 165 && cy + h > y - 165) court(g, x, y, size, ring);
    }
  }
  patina(g, cx, cy, w, h, 0.19, 1.71, 0.39);
  patina(g, cx, cy, w, h, -0.76, 0.76, 0.47);
  if (eastern && scale > 0.4) formations(g, cx, cy, w, h, gate, true);
  g.restore();
}

// Same deterministic painter in the inline worker and on the display thread.
if (typeof WorkerGlobalScope !== 'undefined' && globalThis instanceof WorkerGlobalScope) {
  enableBorders();
  self.onmessage = ({ data }) => {
    const { x, y, w, h, s, step, left, top, gate, source, seed } = data;
    const c = new OffscreenCanvas(Math.ceil(w * s), Math.ceil(h * s));
    const g = c.getContext('2d', { alpha: false });
    g.setTransform(s, 0, 0, s, -x * s, -y * s);
    g.drawImage(source, x / step - left, y / step - top, w / step, h / step, x, y, w, h);
    source.close();
    eastGround(g, x, y, w, h, gate, seed);
    const result = c.transferToImageBitmap();
    self.postMessage(result, [result]);
  };
}
