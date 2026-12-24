// Dark hollows in the distant wall, blinking eyes, windblown stone chips and drifting lantern moths.
import { terrainZ } from '../world/elevation.js';
import { onShelf } from '../world/crossings.js';
import { inView } from './canvas.js';
import { light } from './gradients.js';
import { gem, plane, spot, stroke } from './travertine.js';
import { player } from '../core/state.js';

const abyss = '#060617';
// Wall silhouettes are part of the cached cliff. Only their occupants move.
function hollow(g, x, y, s, tint, rnd, key) {
  g.save();
  g.translate(x, y);
  g.scale(s, s);
  light(g, 0, 0, 180, '#050419ce', 1.34);
  for (let i = -4; i < 5; i++) {
    const u = i * 17;
    const top = -84 - Math.cos(i * 0.53) * 51 - rnd(key + i * 7) * 65;
    const tail = 106 + rnd(key + i + 131) * 130;
    plane(g, '#111128', u - 16, 27, u - 14, top * 0.6, u + 3, top, u + 17, -49, u + 18, 44, u, tail);
    plane(g, tint + '47', u - 16, 27, u - 14, top * 0.6, u + 3, top, u + 1, 0, u, tail);
    plane(g, '#07081a86', u - 15, 19, u - 5, top * 0.64, u, tail);
  }
  plane(g, '#302645', -84, 33, -71, -29, -43, -58, -17, -68, 11, -84, 51, -59, 76, -19, 82, 31, 26, 44, -35, 45);
  plane(g, abyss, -75, 29, -58, -26, -26, -53, 12, -64, 47, -43, 65, -12, 72, 36, 16, 40, -42, 39);
  for (const side of [-1, 1]) {
    for (let j = 1; j <= 4; j++) {
      const u = side * j * 14;
      const y = -63 + Math.abs(u) * 0.65;
      plane(g, '#201a36', u - 10, y, u + 8, y - 9, u - 4, y + 10 + rnd(j, key + side) * 20);
      plane(g, tint + '77', u - 6, y - 2, u - 3, y - 5, u - 4, y + 9);
      const h = 15 + rnd(j, key + 41) * 31;
      plane(g, '#19152c', u - 6, 38, u, 44 - h, u + 9, 38);
    }
    stroke(g, 2, tint + '88', side * 74, 30, side * 76, -10, side * 52, -54, side * 34, -61);
  }
  plane(g, '#0d0c1f', -88, 32, -42, 27, 8, 35, 26, 24, 86, 32, 62, 60, 31, 55, 0, 100, -44, 62);
  stroke(g, 3, tint + '9c', -76, 32, -45, 27, 9, 35, 25, 25, 79, 32);
  for (let i = -2; i <= 2; i++) {
    const x = i * 29,
      h = 43 + rnd(key, i) * 77;
    stroke(g, 2, '#413953', x, 37, x + 6, h - 21, x - 5, h);
    gem(g, x - 5, h + 5, 3, 8, tint);
    light(g, x - 5, h + 5, 21, tint + '77');
  }
  g.restore();
}
export function carveWatchers(g, art, hue) {
  const { c, rnd } = art;
  if (!c.launch) return;
  art.hollows = [];
  art.shards = [];
  art.hue = hue;
  const broad = c.ry > 535;
  // Leave the route itself clear. Pick sites from the shape of the northern bank.
  for (const side of [-1, 1]) {
    for (let n = 0; n < (broad ? 4 : 1); n++) {
      if (broad && n === 1 && side > 0) continue;
      const offset = broad ? (n === 0 ? 240 : n === 1 ? 395 : n === 2 ? 311 : c.rx * 0.69) : c.rx * 0.53;
      const i = Math.max(1, Math.min(c.n - 1, Math.round(c.n / 2 + (side * offset) / c.step)));
      const [x, a] = c.north[i],
        b = c.south[i][1],
        d = b - a;
      const key = i + 87 * n;
      const v = a + d * ([0.19, 0.48, 0.76, 0.36][n] + 0.07 * side);
      if (d < 174 || onShelf(c, x, v, -98) || Math.hypot(x - c.launch.x, v - c.launch.target.y) < 127) continue;
      const y = v - terrainZ(x, v);
      const s = Math.min(1, d / 493) * (0.67 + rnd(key) * 0.48) * (n === 0 ? 1.24 : n === 2 ? 0.82 : 1);
      hollow(g, x, y, s, hue, rnd, key);
      art.hollows.push({ x, y, s, key });
    }
    if (broad)
      for (let j = 0; j < 24; j++) {
        const key = 25 * side + j;
        const x = c.x + side * (149 + 351 * rnd(key + 34));
        const i = Math.round((x - c.x + c.rx) / c.step);
        const top = c.north[i][1] + 74,
          bottom = c.south[i][1] - 90;
        const v = top + (bottom - top) * rnd(key + 59),
          y = v - terrainZ(x, v);
        if (onShelf(c, x, v, -57) || Math.hypot(x - c.launch.x, v - c.launch.target.y) < 108) continue;
        if (art.hollows.some((p) => Math.hypot(p.x - x, p.y - y) < 102)) continue;
        art.shards.push({ x, y, key, s: 0.4 + rnd(309 + key) * 0.81 });
      }
  }
}
function watch(g, p, t) {
  const { x, y, s, key } = p;
  const blink = Math.min(1, Math.max(0, Math.abs(((t + key * 0.73) % 4.3) - 2.15) * 9 - 0.25));
  const glance = Math.tanh((player.x - x) / 231);
  const rise = Math.tanh((player.y - player.z - y) / 282);
  const glow = key % 3 ? '#ff833f' : '#ff3e83';
  g.save();
  g.translate(x, y + 1.7 * Math.sin(1.9 * t + key));
  g.scale(s, s);
  for (const side of [-1, 1]) {
    const u = side * 16;
    g.save();
    g.translate(u, 0);
    g.rotate(-0.36 * side);
    g.scale(1, 0.04 + blink * 0.96);
    light(g, 0, 0, 39, glow + 'a8', 0.87);
    plane(g, glow, -12, -6, -3, -6, 12, -4, 7, 4, 0, 6, -8, 4);
    spot(g, 0, 0, 7.6, 4.5, '#ffe893');
    gem(g, 4 * glance, 1.5 * rise, 2.2, 5, abyss);
    spot(g, 4 * glance - 2, -2, 1.7, 1.6, '#fff');
    g.restore();
  }
  g.restore();
}
export function stirRift(g, art, t) {
  if (!art.hollows) return;
  g.save();
  g.clip(art.path);
  for (const p of art.hollows) if (inView(p.x, p.y, 125)) watch(g, p, t);
  for (const { x, y, key, s } of art.shards) {
    if (!inView(x, y, 125)) continue;
    const a = t * 0.77 + key * 12;
    g.save();
    g.translate(x + Math.cos(a) * 13, y + Math.sin(a * 1.4) * 14);
    g.scale(s, s);
    if (key % 3 === 0) {
      g.translate(31 * Math.cos(a * 1.4), 14 * Math.sin(4 * a));
      light(g, 0, 0, 35, art.hue + '77');
      const flap = Math.sin(16 * t + key);
      for (const side of [-1, 1]) plane(g, art.hue, 0, 2, side * (7 + flap * 4), -8 + flap * 3, side * 7, 0, side * 5, 5);
      spot(g, 0, 0, 2, 4, '#fff6b0');
    } else {
      g.rotate(0.47 * Math.cos(a));
      plane(g, '#0b0a22', -13, -11, -2, -22, 11, -8, 8, 4, -1, 21, -9, 10);
      plane(g, '#443353', -11, -11, -2, -20, 2, -5, -3, 13);
      plane(g, '#736388', -11, -11, -2, -20, 8, -8, 2, -5);
      stroke(g, 1.6, art.hue, -8, -4, 0, 0, 7, -1);
      gem(g, 0, 0, 2, 4, '#eaffff');
      if (key % 4 === 0) gem(g, 6, 34 + 4 * Math.sin(a), 3, 7, art.hue);
    }
    g.restore();
  }
  g.restore();
}
