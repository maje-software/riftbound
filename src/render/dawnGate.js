// Masonry follows the actual collision segments. Each homeland keeps its colours in the bronze fittings and embroidered silk.
import { wards } from '../world/dawnGate.js';
import { player, slots, state } from '../core/state.js';
import { clamp } from '../core/math.js';
import { ctx as g, inView } from './canvas.js';
import { startSprite, finishSprite, drawSprite } from './sprites.js';
import { spot, box, gem, plane, stroke, tint } from './travertine.js';
import { light } from './gradients.js';

const ink = '#201725',
  shadow = '#382a3b',
  gold = '#ecad52',
  sun = '#fff1ae';
const stone = ['#83665e', '#977563', '#84645d', '#765865', '#ad896b'];
const { sin, cos, PI } = Math;
const metal = (c, y, h) => tint(c, 0, y, 0, y + h, '#fff2a7', '#f3b751', '#964527', '#d28130');
// Fade above a traveller looking through masonry. Feet are in world coordinates.
function cutaway(x, y, width, height) {
  const d = y - player.y;
  const amount = Math.min((width - Math.abs(player.x - x)) / 50, (d - 10) / 65, (height - d) / 55);
  g.globalAlpha *= 1 - 0.72 * clamp(amount, 0, 1);
}
function battlement(s) {
  cutaway((s.x + s.x2) / 2, (s.y + s.y2) / 2, 115, 158);
  const dx = s.x2 - s.x,
    dy = s.y2 - s.z2 - s.y + s.z,
    wide = Math.abs(dx) > Math.abs(s.y2 - s.y);
  g.translate(s.x, s.y - s.z);
  if (!wide) {
    // Walkway seen end on. Two rows of solid parapet frame the worn flagstones.
    const h = Math.abs(dy);
    if (h < 1) return;
    // The side walk meets the cap of the neighbouring wall, 113 above the footing.
    // Close the lower return and expose a stone face wherever the bastion bends.
    const endX = dy > 0 ? dx : 0,
      endY = Math.max(0, dy);
    const side = dx * dy > 0 ? -1 : 1;
    const edge = 39 * side;
    plane(g, shadow, edge, 0, dx + edge, dy, dx + edge, dy - 114, edge, -114);
    for (let row = 0; row < 7; row++) {
      const dy0 = 14 - 18 * row;
      plane(g, stone[row % 4], edge, dy0, dx + edge, dy + dy0, dx + edge, dy + dy0 - 16, edge, dy0 - 16);
    }
    box(g, endX - 40, endY - 115, 80, 133, ink);
    for (let row = 0; row < 7; row++) {
      const yy = endY - 109 + 18 * row;
      box(g, endX - 37, yy, 74, 16, stone[row % 4]);
      box(g, endX - 37, yy, 74, 2, '#c99d74');
      for (let j = 0; j < 2; j++) box(g, endX - 29 + j * 33 + (row % 2) * 12, yy, 2, 16, shadow);
    }
    box(g, endX - 41, endY - 115, 82, 7, '#e7bc86');
    box(g, endX - 41, endY + 6, 82, 11, shadow);
    g.translate(0, -113);
    g.transform(1, 0, dx / h, dy / h, 0, 0);
    box(g, -43, -1, 84, h + 3, ink);
    box(g, -37, -1, 72, h + 3, '#5f4250');
    for (const x of [-42, 37]) {
      box(g, x, 0, 6, h, '#bc916b');
      box(g, x, 1, 7, 14, ink);
      box(g, x, 3, 6, 8, gold);
    }
    box(g, -32, -1, 62, h + 3, ink);
    box(g, -24, -1, 49, h + 2, shadow);
    for (let i = 0; i < 6; i++) {
      const y = (i * h) / 6;
      box(g, -20, y, 40, h / 6 - 1, stone[(i + 2) % 5]);
      box(g, -20, y, 40, 1, '#b79576');
      for (const j of [-30, 19]) {
        box(g, j, y, 12, h / 6 - 1, '#725451');
        box(g, j, y, 10, h / 6 - 5, '#ceac84');
        box(g, j, y, 3, h / 6 - 5, '#ffe7b8');
      }
    }
    return;
  }
  const w = Math.abs(dx);
  g.transform(Math.sign(dx), dy / w, 0, 1, 0, 0);
  box(g, -2, -126, w + 4, 147, ink);
  for (let i = 0; i < 7; i++) {
    const y = -106 + i * 17;
    for (let j = 0; j < 4; j++) {
      const n = j ? (w * (j - (i % 2) * 0.5)) / 3 : 0;
      const end = Math.min(w, (w * (j + 1 - (i % 2) * 0.5)) / 3);
      if (end <= n) continue;
      box(g, n, y, end - n - 1, 16, stone[(j + 2 * i) % 5]);
      stroke(g, 1, '#ffe5ac80', n, y, n, y + 1, end - 2, y + 1);
    }
  }
  box(g, -1, -108, w + 2, 128, tint(g, 0, -108, 0, 19, '#180f2a9c', '#4f3c5812', '#221832c9'));
  for (const y of [-110, -6]) {
    box(g, -1, y, w + 2, 10, shadow);
    box(g, -1, y, w + 2, 4, '#b68e71');
    box(g, -1, y, w + 2, 1, '#f3d5a4');
  }
  box(g, -1, -124, w + 2, 13, '#b38b70');
  for (let j = 0; j < 3; j++) {
    const x = (j * w) / 3;
    box(g, x, -141, w * 0.22, 29, ink);
    box(g, x + 2, -139, w * 0.22 - 4, 23, '#825d54');
    box(g, x + 2, -139, w * 0.22 - 4, 10, '#e0bb85');
    box(g, x + 2, -139, w * 0.22 - 4, 2, '#ffe4ae');
  }
  // Base buttress, archery slit, ivy.
  plane(g, shadow, -9, 17, -6, -111, 7, -111, 13, 17);
  plane(g, '#aa8161', -7, 14, -5, -111, 1, -111, 1, 14);
  const x = w * 0.5;
  box(g, x - 4, -81, 8, 29, ink);
  box(g, x - 9, -74, 18, 5, ink);
  stroke(g, 2, '#c99972', x - 5, -52, x + 5, -52, x + 5, -80);
  if (Math.floor(s.x) % 3)
    for (let i = 0; i < 9; i++) {
      const a = w * 0.2 + sin(i * 3) * 6,
        y = -103 + i * 5;
      gem(g, a, y, 6, 8, i % 2 ? '#3c4940' : '#526444');
      gem(g, a - 1, y - 2, 3, 5, i % 2 ? '#80a557' : '#94b367');
    }
}
function bakeTower(w) {
  const c = startSprite();
  spot(c, 0, 6, 68, 24, '#1e142880');
  plane(c, ink, -63, 12, -43, -179, 44, -179, 64, 12, 25, 27, -25, 27);
  for (let j = 0; j < 10; j++) {
    const y = 4 - j * 18,
      r = 60 - j * 1.75;
    plane(c, stone[(j + 1) % 4], -r, y, -r + 2, y - 16, -26, y - 5, -26, y + 11);
    plane(c, shadow, r, y, r - 2, y - 16, 26, y - 5, 26, y + 11);
    box(c, -25, y - 5, 50, 16, stone[(j + 3) % 5]);
    stroke(c, 1.6, '#c99c73', -r + 2, y - 16, -25, y - 5, 24, y - 5);
    stroke(c, 2, '#4d3840', j % 2 ? -10 : 13, y - 5, j % 2 ? -10 : 13, y + 11);
  }
  for (const y of [4, -55, -154, -166]) {
    plane(c, ink, -59, y - 15, 59, y - 15, 59, y, -25, y + 14, -59, y + 3);
    plane(c, '#64414a', -56, y - 16, 56, y - 16, 56, y - 6, 25, y + 6, -25, y + 6, -56, y - 6);
    stroke(c, 4, '#e5bb83', -56, y - 14, -24, y - 3, 25, y - 3, 56, y - 14);
  }
  // Lantern gallery.
  box(c, -46, -212, 92, 41, ink);
  for (let i = -2; i <= 2; i++) {
    const x = i * 18;
    plane(c, '#af5d34', x - 6, -177, x - 6, -196, x, -203, x + 6, -196, x + 6, -177);
    plane(c, w.light, x - 4, -178, x - 4, -196, x, -201, x + 4, -196, x + 4, -178);
    box(c, x - 4, -191, 8, 2, '#65353a');
  }
  for (let k = 0; k < 4; k++) {
    const y = -203 - k * 16,
      r = 66 - k * 15;
    plane(c, ink, -r, y - 4, -r + 21, y - 22, r - 21, y - 22, r, y - 4, 15, y + 8, -15, y + 8);
    plane(c, '#254057', -r + 4, y - 6, -r + 22, y - 21, r - 22, y - 21, r - 4, y - 6, 15, y + 3, -15, y + 3);
    plane(c, '#45627a', -r + 4, y - 6, -r + 22, y - 21, -2, y - 21, -13, y + 3);
    stroke(c, 2, k ? '#7591a1' : gold, -r + 4, y - 6, -14, y + 4, 16, y + 4, r - 4, y - 6);
  }
  stroke(c, 5, ink, 0, -268, 0, -304);
  stroke(c, 2, gold, 0, -268, 0, -304);
  gem(c, 0, -282, 8, 16, gold);
  gem(c, 0, -282, 3, 10, sun);
  return finishSprite();
}
function standard(w, x, y, phase, scale) {
  g.save();
  g.translate(x, y);
  g.scale(scale, scale);
  const wave = sin(state.time * 2.6 + phase) * 5;
  for (const [r, t, c] of [
    [24, 94, ink],
    [21, 90, gold],
    [18, 86, w.banner],
  ]) {
    plane(g, c, -r, 0, r, 0, r + wave, t - 14, wave, t, -r + wave, t - 14);
  }
  plane(g, '#360f315e', 0, 0, 18, 0, 18 + wave, 71, wave, 86);
  gem(g, wave * 0.4, 38, 14, 24, gold);
  gem(g, wave * 0.4, 38, 10, 17, ink);
  gem(g, wave * 0.4, 38, 6, 12, w.light);
  stroke(g, 5, ink, -30, 0, 30, 0);
  stroke(g, 2, sun, -30, -2, 30, -2);
  g.restore();
}
const towers = new Map();
function turret(o) {
  const w = o.ward;
  if (!o.high) cutaway(o.x, o.y, 100, 242);
  if (!towers.has(w.home)) towers.set(w.home, bakeTower(w));
  g.translate(o.x, o.y);
  const k = o.high ? 1.16 : 0.82;
  drawSprite(towers.get(w.home), 0, 0, k);
  standard(w, 0, -149 * k, o.x, k);
  light(g, 0, -189 * k, 62 * k, w.light + '55');
  const wave = sin(state.time * 3 + o.x);
  plane(g, w.banner, 2, -300 * k, 41 * k, (-302 + wave * 5) * k, 65 * k, (-290 + wave * 8) * k, 26 * k, -281 * k, 2, -282 * k);
  stroke(g, 2, gold, 2, -300 * k, 41 * k, (-302 + wave * 5) * k, 65 * k, (-290 + wave * 8) * k);
}
function bakeArch() {
  const c = startSprite();
  for (const d of [-1, 1]) {
    c.save();
    c.scale(d, 1);
    plane(c, ink, -2, -201, 136, -196, 136, -44, 90, -60, 78, -123, 51, -141, -2, -159);
    plane(c, '#765261', -2, -195, 134, -192, 134, -47, 92, -64, 82, -126, 54, -146, -2, -165);
    for (let i = 0; i < 5; i++) {
      const u = i * 0.27;
      c.save();
      c.translate(Math.sin(u) * 95, -71 - Math.cos(u) * 101);
      c.rotate(u);
      box(c, -12, -18, 24, 31, ink);
      box(c, -10, -17, 21, 27, stone[i]);
      box(c, -9, -15, 2, 24, '#f5c78c');
      c.restore();
    }
    stroke(c, 5, gold, 0, -158, 52, -141, 80, -122, 91, -60);
    stroke(c, 9, ink, 0, -210, 64, -192, 139, -219);
    stroke(c, 5, gold, 0, -210, 64, -192, 139, -219);
    for (let i = 0; i < 5; i++) {
      const y = -186 - i * 16;
      plane(c, ink, 10, y + 6, 52, y, 129 - i * 4, y - 59, 109 - i * 6, y - 16, 65, y + 12, 25, y + 11);
      plane(c, metal(c, y - 54, 64), 12, y + 3, 54, y - 2, 123 - i * 4, y - 52, 106 - i * 6, y - 17, 65, y + 9, 26, y + 8);
      stroke(c, 2, sun, 15, y + 3, 63, y + 2, 118 - i * 4, y - 47);
    }
    c.restore();
  }
  for (const [r, col] of [
    [52, ink],
    [48, gold],
    [43, '#874134'],
    [40, ink],
    [36, '#562f3a'],
  ])
    spot(c, 0, -218, r, r, col);
  for (let i = 0; i < 12; i++) {
    const a = (i * PI) / 6;
    gem(c, 46 * cos(a), -218 + 46 * sin(a), 3, 4, sun);
  }
  gem(c, 0, -218, 24, 56, metal(c, -274, 110));
  gem(c, 0, -218, 17, 40, '#773232');
  gem(c, 0, -218, 13, 31, '#ff8a2b');
  gem(c, 0, -218, 8, 23, sun);
  return finishSprite();
}
let arch;
function archway(w) {
  const { x, y } = w.gate,
    t = state.time;
  cutaway(x, y, 248, 343);
  g.translate(x, y);
  let dist = Infinity;
  for (const s of slots) dist = Math.min(dist, Math.hypot(x - s.avatar.x, y - s.avatar.y));
  const open = clamp((425 - dist) / 230, 0, 1);
  g.save();
  g.translate(0, -110 * open);
  g.beginPath();
  g.rect(-96, -93, 192, 104);
  g.clip();
  for (let i = -5; i <= 5; i++) {
    const u = i * 17;
    box(g, u - 5, -104, 10, 96, ink);
    box(g, u - 3, -100, 4, 93, '#665260');
    gem(g, u, 0, 6, 10, gold);
  }
  for (const v of [-60, -24]) {
    box(g, -91, v, 182, 9, ink);
    box(g, -90, v, 180, 3, '#928284');
  }
  g.restore();
  drawSprite((arch ??= bakeArch()), 0, 0);
  for (const side of [-1, 1]) {
    g.save();
    g.translate(side * 147, 0);
    turret({ x: 0, y: 0, ward: w, high: true });
    g.restore();
    const u = side * 87;
    box(g, u - 6, -73, 12, 78, ink);
    box(g, u - 3, -73, 4, 75, '#986146');
    plane(g, ink, u - 20, -84, u + 20, -84, u + 8, -62, u - 8, -62);
    stroke(g, 4, gold, u - 20, -83, u + 20, -83);
    light(g, u, -95, 76, w.light + 'a0');
    for (let i = -2; i <= 2; i++) {
      const h = 17 + 10 * sin(6 * t + i + side * 4);
      plane(g, i % 2 ? sun : w.light, u + i * 5 - 6, -85, u + i * 5 + 4, -85, u + i * 5 + sin(6 * t + i) * 5, -88 - h);
    }
  }
  light(g, 0, -218, 100 + open * 72, w.light + '85');
  gem(g, 0, -218, 6 + open * 3, 20 + open * 6, '#fffadc');
  g.textAlign = 'center';
  g.font = 'bold 14px Georgia';
  box(g, -75, -145, 150, 23, ink);
  stroke(g, 1, gold, -72, -144, 72, -144);
  g.fillStyle = sun;
  g.fillText('D A W N   G A T E', 0, -128);
  for (let i = 0; i < 24; i++) {
    const u = sin(i * 76) * 74,
      v = (i * 17 + t * 44) % 150;
    gem(g, u, -v, 1.4, 2 + open * 1.4, '#ffe693bb');
  }
}
export function dawnRoads() {
  for (const w of wards) {
    const { x, y } = w.gate;
    if (!inView(x, y, 450)) continue;
    g.save();
    g.translate(x, y);
    spot(g, 0, 0, 172, 83, '#1b10293f');
    for (let j = -11; j <= 11; j++) {
      g.globalAlpha = 1 - Math.pow(Math.abs(j) / 12, 2);
      for (let i = -3; i <= 3; i++) {
        const u = i * 32 + 8 * (j % 2),
          v = j * 23;
        box(g, u - 15, v - 11, 31, 22, ink);
        box(g, u - 14, v - 10, 29, 20, stone[Math.abs(i + j * 7) % 5]);
        box(g, u - 14, v - 10, 29, 2, '#d9b393');
        if (Math.abs(i) === 3) gem(g, u, v, 6, 9, gold);
        if (!i && j % 3 === 0) stroke(g, 3, sun, u - 10, v - w.dir * 5, u, v + w.dir * 4, u + 10, v - w.dir * 5);
      }
    }
    g.restore();
  }
}
export function dawnWalls(add) {
  for (const w of wards) {
    if (!inView(w.x, w.y, w.width + 350, Math.max(w.north, w.south) + 500)) continue;
    for (const s of w.sections) if (inView(s.x, s.y, 350)) add(Math.max(s.y, s.y2), battlement, s);
    for (const o of w.towers) if (inView(o.x, o.y, 430)) add(o.y + 123, turret, o, o.z);
    const { x, y, z } = w.gate;
    if (inView(x, y, 560)) add(y + 20, archway, w, z);
  }
}
