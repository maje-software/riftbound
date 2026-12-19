// Nightgate, basalt rim, and local weather.
import { ctx as g, cam, W, H } from './canvas.js';
import { shape as p, oval as o, line as l } from './horses.js';
import { arch, watch, depth, ridges, throne, ruins } from '../world/umbrage.js';
import { state, player } from '../core/state.js';
import { regionAt } from '../world/regions.js';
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
    g.save();
    g.translate(h.x, h.y);
    const a = h.seed,
      b = 115 + a * 165;
    o(0, 25, 126, 81, '#100f25b7');
    for (let j = -1; j <= 1; j++) {
      const x = 59 * j,
        top = -b * (j ? 0.59 + 0.29 * Math.sin(a * 32 + j) : 1),
        tip = x + 63 * (a - 0.5);
      p('#191531', [x - 72, 58], [tip - 16, top + 38], [tip, top], [x + 57, 27], [x + 18, 79]);
      p('#483b69', [x - 68, 52], [tip - 14, top + 39], [tip, top + 5], [x - 8, -27]);
      p('#8870b1', [tip, top], [tip + 15, top + 47], [tip - 2, top + 28], [tip - 26, top + 73]);
      if (a > 0.56) l('#b274ee', 2, [x, 22], [tip - 8, top * 0.42], [tip + 9, top * 0.57], [tip, top * 0.84]);
    }
    g.restore();
  }
  if (see(arch)) {
    g.save();
    g.translate(arch.x, arch.y);
    for (const d of [-1, 1]) {
      const x = d * 176;
      p('#141322', [x - 54, 88], [x - 43, -144], [x, -242], [x + 43, -144], [x + 57, 88]);
      for (let j = 0; j < 6; j++) {
        g.fillStyle = j % 2 ? '#382548' : '#594364';
        g.fillRect(x - 38, 42 - j * 35, 76, 30);
      }
      l('#ffba73', 5, [x, 65], [x, -152]);
      glow(x, -112, 67, '#ec67f5', 0.77);
      o(x, -115, 10, 25, '#ffd3ff');
    }
    l('#151124', 30, [-160, -103], [0, -190], [160, -103]);
    l('#efaa70', 4, [-160, -117], [0, -204], [160, -117]);
    if (!watch.open) for (let j = -5; j <= 5; j++) l('#9769c8', 10, [j * 25, -140], [j * 25, 68]);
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
