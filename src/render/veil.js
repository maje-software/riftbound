// Nightgate, basalt rim, and local weather.
import { paintGate } from './doorways.js';
import { flake } from './drift.js';
import { ctx as g, cam, W, H } from './canvas.js';
import { shape as p, oval as o, line as l } from './horses.js';
import { arch, watch, depth, throne, ruins } from '../world/umbrage.js';
import { state, player } from '../core/state.js';
import { groundSpine } from './gloam.js';
import { glow, plaque } from './landscape.js';
import { liftOf } from './depth.js';
import { still } from './battlePaint.js';
const see = (h) => h.x > cam.x - 350 && h.x < cam.x + W + 350 && h.y > cam.y - 210 && h.y < cam.y + H + 650;
function paintRoad() {
  for (let i = -13; i < 22; i++) {
    const y = i * 42;
    g.globalAlpha = Math.min(1, (i + 14) * 0.17, (22 - i) * 0.17);
    g.fillStyle = '#221832';
    g.fillRect(-104, y, 208, 42);
    for (let j = 0; j < 3; j++) {
      g.fillStyle = (i + j) % 2 ? '#514460' : '#413952';
      g.fillRect(j * 68 - 100, y + 2, 65, 38);
    }
    for (const d of [-1, 1]) {
      g.fillStyle = i % 3 ? '#a79370' : '#ecb97a';
      g.fillRect(d * 94 - 2, y, 4, 39);
    }
  }
}
export function nightRoad() {
  if (Math.abs(cam.x + W / 2 - arch.x) > W / 2 + 130 || Math.abs(cam.y + H / 2 - arch.y) > H / 2 + 980) return;
  g.save();
  g.translate(arch.x, arch.y);
  still('night road', 208, 1470, 546, paintRoad);
  g.restore();
}
export function gates(add) {
  groundSpine(add);
  if (see(arch)) add(arch.y, gatehouse, arch, liftOf(arch));
  for (const h of ruins) if (see(h)) add(h.y, shrine, h, liftOf(h));
  if (see(throne)) add(throne.y, shrine, throne, liftOf(throne));
}
function paintGatehouse() {
  for (const d of [-1, 1]) {
    const x = d * 176;
    const ink = '#141322',
      gold = '#edaf68';
    o(x, 59, 77, 48, '#100a21ad');
    p(ink, [x - 61, 77], [x - 49, -136], [x, -262], [x + 49, -136], [x + 61, 77], [x, 102]);
    for (let j = 0; j < 7; j++) {
      const y = 54 - j * 31,
        w = 53 - j * 1.5;
      p(j % 2 ? '#493056' : '#614369', [x - w, y], [x - w + 2, y - 29], [x, y - 10], [x, y + 20]);
      p(j % 2 ? '#332747' : '#281e3c', [x, y + 20], [x, y - 10], [x + w - 2, y - 29], [x + w, y]);
      l('#8c7184', 2, [x - w + 1, y - 26], [x - 1, y - 8]);
    }
    for (const y of [58, -34, -122]) {
      l(ink, 15, [x - 53, y], [x, y + 20], [x + 53, y]);
      l(gold, 3, [x - 52, y - 2], [x, y + 18], [x + 52, y - 2]);
    }
    p(ink, [x - 63, -116], [x - 25, -194], [x, -264], [x + 25, -194], [x + 63, -116], [x, -83]);
    p('#77467f', [x - 56, -118], [x - 23, -191], [x, -256], [x, -90]);
    p('#c1778b', [x - 55, -117], [x - 23, -191], [x, -256], [x - 9, -160]);
    l(gold, 4, [x - 58, -118], [x, -90], [x + 58, -118]);
    for (const k of [-1, 1]) {
      const u = x + k * 45;
      p(ink, [u - 10, -109], [u, -173], [u + 10, -109], [u, -85]);
      l('#bb7c66', 3, [u, -153], [u, -104]);
    }
    for (const [size, c] of [
      [39, ink],
      [33, gold],
      [29, '#462458'],
      [20, watch.open ? '#7bfac2' : '#f098ff'],
      [10, '#fffdd6'],
    ]) {
      p(c, [x, -86 - size * 1.65], [x - size, -86], [x, -86 + size * 1.65], [x + size, -86]);
    }
    l(ink, 9, [x, -24], [x, 39]);
    l(gold, 2, [x, -22], [x, 39]);
  }
  l('#151124', 31, [-140, -106], [0, -183], [140, -106]);
  l('#724c79', 14, [-140, -106], [0, -183], [140, -106]);
  l('#efaa70', 4, [-140, -116], [0, -193], [140, -116]);
  if (!watch.open) {
    for (let j = -5; j <= 5; j++) {
      const x = j * 24,
        y = -169 + Math.abs(j) * 13;
      l('#130e25', 13, [x, y], [x, 57]);
      l('#9769c8', 4, [x - 2, y], [x - 2, 57]);
      p('#b896d3', [x - 8, 47], [x, 73], [x + 8, 47], [x, 36]);
    }
    for (const y of [-60, 21]) {
      l('#130e25', 15, [-128, y], [128, y]);
      l('#b07369', 3, [-128, y - 4], [128, y - 4]);
    }
  }
  o(0, -181, 41, 34, '#151124');
  o(0, -181, 35, 26, '#efaa70');
  o(0, -181, 32, 23, '#482456');
}
function gatehouse() {
  const t = state.time;
  g.save();
  g.translate(arch.x, arch.y);
  still(watch.open ? 'nightgate open' : 'nightgate shut', 516, 390, 270, paintGatehouse);
  for (const x of [-176, 176]) glow(x, -86, 70, watch.open ? '#67f5b4' : '#ec67f5', 0.64 + 0.18 * Math.sin(2 * t));
  // A slit pupil tracks the traveller. The watch closes its eye when defeated.
  const h = watch.open ? 1 : 13 + 3 * Math.cos(t * 2);
  p('#ffc8ff', [-31, -181], [0, -181 - h], [31, -181], [0, -181 + h]);
  if (!watch.open) o(10 * Math.tanh((player.x - arch.x) / 125), -181, 4, h, '#330f38');
  plaque(watch.open ? 'NIGHTGATE · OPEN' : 'NIGHTGATE · DEFEAT THE WATCH', 0, -230, '#ffdf8c');
  g.restore();
}
function shrine(h) {
  if (h === throne && paintGate('crown', h)) return;
  const t = state.time;
  g.save();
  g.translate(h.x, h.y);
  const boss = h === throne;
  glow(0, -21, boss ? 140 : 58, '#a750e6', 0.73);
  if (boss) {
    o(0, -52, 66, 90, '#0c0b21');
    g.strokeStyle = '#f4b16b';
    g.lineWidth = 7;
    g.stroke();
  }
  for (let j = 0; j < (boss ? 11 : 1); j++) {
    const a = (j * 6.28) / 11,
      x = Math.sin(a) * 82,
      y = -42 + Math.cos(a) * 88 + Math.sin(t * 2 + j) * 5;
    p('#764890', [x, y - 42], [x + 19, y - 9], [x, y + 25], [x - 17, y - 10]);
    l('#ffcdb3', 3, [x, y - 31], [x + 7, y - 11], [x, y + 9], [x - 7, y - 11], [x, y - 31]);
  }
  if (boss) plaque('THE SUNKEN CROWN · RAID', 0, 76, '#ffd078');
  g.restore();
}
// The depth-dependent darkening happens under combat in sunlight.js. This pass adds ash in the basin.
export function nightAir() {
  const d = depth(cam.x + W / 2, cam.y + H / 2),
    strength = Math.min(1, (1.24 - d) * 4);
  if (strength <= 0) return;
  const t = state.time;
  g.save();
  for (let i = 0; i < 42; i++) {
    g.globalAlpha = strength * (0.31 + 0.22 * Math.sin(t * 2 + i));
    flake(i, 714, 539, 23 * t, -t * (21 + (i % 13)), (x, y) => o(x, y, 1.1, 1 + (i % 3), '#efabff', i + t));
  }
  g.restore();
}
