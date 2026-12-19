// Nightgate, basalt rim, and local weather.
import { ctx as g, cam, W, H } from './canvas.js';
import { shape as p, oval as o, line as l } from './horses.js';
import { arch, watch, depth, ridges, throne, ruins } from '../world/umbrage.js';
import { state, player } from '../core/state.js';
import { regionAt } from '../world/regions.js';
import { paintSummit } from './highlands.js';
import { glow, plaque } from './landscape.js';
const see = (h) => h.x > cam.x - 350 && h.x < cam.x + W + 350 && h.y > cam.y - 210 && h.y < cam.y + H + 430;
export function gates() {
  const t = state.time;
  if (Math.abs(cam.x + W / 2 - arch.x) < W / 2 + 130 && Math.abs(cam.y + H / 2 - arch.y) < H / 2 + 980) {
    g.save();
    g.translate(arch.x, arch.y);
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
    g.restore();
  }
  for (const h of ridges) {
    if (!see(h)) continue;
    // Broken ridgeline and lingering star shards. Stay inside the rim footprint near the gate.
    const a = h.seed,
      b = 108 + a * 146;
    paintSummit(g, { x: h.x, y: h.y + 8, r: 88 + 20 * a, seed: a }, 'moon');
    if (a < 0.35) continue;
    g.save();
    g.translate(h.x, h.y);
    const x = 64 * (a - 0.7),
      top = -b;
    p('#161129', [x - 51, 43], [x - 30, top + 61], [x + 7, top], [x + 23, top + 29], [x + 47, 26], [x, 68]);
    p('#423264', [x - 45, 32], [x - 27, top + 62], [x + 7, top + 6], [x - 3, -46], [x + 9, 18]);
    p('#7564a4', [x - 27, top + 62], [x + 7, top + 6], [x + 16, top + 34], [x - 7, top + 70], [x - 11, top + 49]);
    l('#8743bc', 5, [x + 2, 24], [x - 8, top * 0.41], [x + 7, top * 0.56], [x, top * 0.77]);
    l('#f6bdff', 1.4, [x + 2, 24], [x - 8, top * 0.41], [x + 7, top * 0.56], [x, top * 0.77]);
    if (a > 0.7) {
      const y = top - 25 + 6 * Math.sin(t * 2 + 15 * a);
      glow(x, y, 32, '#a24de9', 0.67);
      p('#f5bbff', [x - 8, y], [x + 7, y - 21], [x + 12, y - 3], [x, y + 15]);
      p('#8326ce', [x - 5, y], [x + 6, y - 16], [x, y + 10]);
    }
    g.restore();
  }
  if (see(arch)) {
    g.save();
    g.translate(arch.x, arch.y);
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
      glow(x, -86, 70, watch.open ? '#67f5b4' : '#ec67f5', 0.64 + 0.18 * Math.sin(2 * t));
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
    // A slit pupil tracks the traveller. The watch closes its eye when defeated.
    o(0, -181, 41, 34, '#151124');
    o(0, -181, 35, 26, '#efaa70');
    o(0, -181, 32, 23, '#482456');
    const h = watch.open ? 1 : 13 + 3 * Math.cos(t * 2);
    p('#ffc8ff', [-31, -181], [0, -181 - h], [31, -181], [0, -181 + h]);
    if (!watch.open) o(10 * Math.tanh((player.x - arch.x) / 125), -181, 4, h, '#330f38');
    plaque(watch.open ? 'NIGHTGATE · OPEN' : 'NIGHTGATE · DEFEAT THE WATCH', 0, -230, '#ffdf8c');
    g.restore();
  }
  for (const h of [...ruins, throne]) {
    if (!see(h)) continue;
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
}
export function nightAir() {
  const x = cam.x + W / 2,
    y = cam.y + H / 2,
    d = depth(x, y),
    id = regionAt(x, y).id,
    t = state.time;
  if (d < 1.22) {
    const v = g.createRadialGradient(
      player.x - cam.x,
      player.y - cam.y,
      42,
      player.x - cam.x,
      player.y - cam.y,
      Math.max(350, W * 0.53),
    );
    v.addColorStop(0, '#23174112');
    v.addColorStop(0.7, '#200c5266');
    v.addColorStop(1, '#09081aae');
    g.fillStyle = v;
    g.fillRect(0, 0, W, H);
  }
  const c =
    d < 1.24
      ? '#eea6ff'
      : {
          pale: '#e8f7ff',
          cinder: '#ffae45',
          spore: '#8dffdc',
          abyss: '#7ee9ff',
          ashfall: '#ffd54b',
          glade: '#bcff5d',
          glass: '#ffa9cc',
        }[id];
  if (!c) return;
  const snow = id === 'pale',
    n = snow ? 102 : 39;
  for (let j = 0; j < n; j++) {
    const u = (j * 1361 + t * 18 + 45 * Math.sin(j + t * 0.84) + W) % W,
      v = (((j * 639 + (snow ? 1 : -1) * t * (25 + (j % 54))) % H) + H) % H;
    g.globalAlpha = 0.46 + 0.32 * Math.sin(j + t * 2);
    o(u, v, 1 + (j % 3), snow ? 2 : 1 + (j % 4), c, j + t);
  }
  g.globalAlpha = 1;
}
