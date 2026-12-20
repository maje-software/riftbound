// The drowned Crown: patinated relief, saltwater shafts, a three-beat floor rupture, and the eye under the seals.
import { ctx as g, cam, W, H } from './canvas.js';
import { state } from '../core/state.js';
import { sea } from '../world/tide.js';
import { enemies } from '../world/map.js';
import { glow, plaque } from './landscape.js';
import { shape as p, line as l, oval as o } from './horses.js';
import { hash2 as hash } from '../core/math.js';
const { sin, cos, PI, max, min } = Math,
  tau = 2 * PI;
const floors = new Map();
const tones = ['#ffcf7b', '#71fbd8', '#ff8f74'];
const sat = (t) => min(1, max(0, t));
const visible = (x, y, w) => x + w > cam.x && x - w < cam.x + W && y + w > cam.y && y - w < cam.y + H;
function request(i) {
  let entry = floors.get(i);
  if (!entry) {
    const plate = new Image(),
      key = 'crown-' + i;
    entry = { plate };
    floors.set(i, entry);
    plate.src = globalThis.__riftArt?.[key] || './assets/' + key + '.webp';
    plate
      .decode()
      .then(() => (entry.ready = true))
      .catch(() => {
        /* The hand-drawn fallback is kept below. */
      });
  }
  return entry;
}
// Stream only visible halls. The original mosaic is fully playable while the plate decodes.
export function floorOfTides(i, h) {
  request('span');
  request('lantern');
  const art = request(i);
  if (!art.ready) return false;
  const { x, y, r } = h;
  g.drawImage(art.plate, x - r, y - r, r * 2, r * 2);
  const t = state.time,
    c = tones[i];
  g.save();
  g.translate(x, y);
  // Diffuse submerged light, tightly anchored to the stone.
  const X = sin(0.55 * t + i) * 230,
    Y = cos(t * 0.38) * 180;
  const d = g.createRadialGradient(X, Y, 20, X, Y, 760);
  d.addColorStop(0, '#9dd3ca0f');
  d.addColorStop(0.45, '#78fffd06');
  d.addColorStop(1, '#02001000');
  g.fillStyle = d;
  g.fillRect(-r, -r, 2 * r, 2 * r);
  for (let j = 0; j < 32; j++) {
    const a = (j * tau) / 32,
      rim = 0.925 * r,
      u = sin(a) * rim,
      v = -cos(a) * rim;
    if (!visible(x + u, y + v, 55)) continue;
    const wave = 0.5 + 0.5 * sin(t * 1.3 - j * 0.8);
    if (j % 4 === 0) glow(u, v, 46, c, 0.21 + wave * 0.22);
    if (sea.stage > i || j % 4 === 0) {
      o(u, v, 4.5, 4.5, c);
      o(u - 1, v - 1, 2, 2, '#fff2dd');
    }
  }
  // Flecks of plankton rising from joints in the floor.
  for (let j = 0; j < 48; j++) {
    const f = t * 0.23 * (0.63 + 0.062 * (j % 5)) + hash(j, 14),
      q = f - Math.floor(f);
    const a = j * 2.399,
      rad = r * (0.31 + 0.24 * (j % 3)),
      u = cos(a) * rad,
      v = sin(a) * rad;
    if (!visible(x + u, y + v, 80)) continue;
    const a1 = u + 7 * sin(t + j),
      b = v - q * 65;
    g.globalAlpha = sin(q * PI) * 0.57;
    o(a1, b, 1.3, 1.7, c);
    if (j % 5 === 0) glow(a1, b, 7, c, 0.5);
  }
  g.restore();
  return true;
}
// A fast advance of branching fractures. The same seeded chips fall back as dusky rubble.
const fissures = Array.from({ length: 17 }, (_, i) => {
  const reach = 441 + 452 * hash(i, 63),
    branch = hash(i, 42) > 0.35;
  const points = [[0, 0]];
  for (let k = 1; k < 10; k++) points.push([(k * reach) / 9, (hash(i * 12 + k, 49) - 0.5) * 80 + sin(k + i) * 13]);
  return { angle: (i * tau) / 17 + (hash(i, 721) - 0.5) * 0.18, reach, branch, points };
});
function bust(f) {
  if (f <= 0) return;
  const fresh = 1 - sat((f - 0.76) * 4.2);
  g.lineJoin = 'round';
  for (const [i, vein] of fissures.entries()) {
    const { angle, branch, points } = vein;
    g.save();
    g.rotate(angle);
    const length = 9 * sat((f - 0.08 - 0.13 * hash(i, 99)) * 2.26),
      n = Math.floor(length);
    if (!length) {
      g.restore();
      continue;
    }
    const path = points.slice(0, n + 1);
    if (n < 9) {
      const d = length - n;
      path.push([points[n][0] * (1 - d) + points[n + 1][0] * d, points[n][1] * (1 - d) + points[n + 1][1] * d]);
    }
    for (let j = 1; j < path.length; j++) {
      const [x, y] = path[j],
        A = path[j - 1],
        w = 1.6 + (10 - j) * (i % 3 === 0 ? 2.2 : 1.2);
      l('#9c6758', w + 3, A, [x, y]);
      l('#0a0918', w + 1, A, [x, y]);
      l(fresh > 0.4 ? '#ff7f87' : '#8d284c', max(1, w * 0.24), A, [x, y]);
      if (j === 5 && branch) {
        const d = (length - n) * 0.05 + 0.22;
        l('#0b0b1d', 6, A, [x - 18, y + 34], [x + 37, y + 46], [x + 36, y + 91 + d]);
      }
    }
    g.restore();
  }
  for (let i = 0; i < 108; i++) {
    const a = i * 2.399,
      d = 132 + hash(i, 194) * 500,
      age = sat((f - d * 0.0006 - 0.14 - hash(i, 136) * 0.17) * 3.35);
    if (!age) continue;
    const leap = 4 * age * (1 - age),
      x = cos(a) * (d + age * 63),
      y = sin(a) * (d + age * 63),
      u = 2 + hash(i, 146) * 14;
    g.save();
    g.translate(x, y);
    o(2, 2, u * 0.91, u * 0.47, '#0b071992');
    g.translate(0, -leap * (40 + hash(i, 61) * 98));
    g.rotate(a + age * 4);
    p('#16101f', [-u, -2], [u * 0.35, -u], [u, 2], [0, u]);
    p(leap > 0.57 ? '#9b7368' : '#574551', [-u, -2], [u * 0.35, -u], [u * 0.14, u * 0.44]);
    p(leap > 0.49 ? '#dc9872' : '#905655', [u * 0.35, -u], [u * 0.14, u * 0.44], [u, 2]);
    g.restore();
  }
}
let opening = -Infinity;
export function rising(t) {
  return sat((t - opening) / 0.67);
}
// Nhal looks through the broken seal just before emerging. The shattered disc remains traversable.
export function unseal(h) {
  if (sea.mode === 'break') opening = state.time + sea.breakTime;
  // Replicas can round the final break timer to zero. Resolve the current fight from the most recently summoned captain.
  let broken = sea.mode === 'break' || sea.mode === 'clear';
  if (sea.mode === 'battle' && sea.stage === 2) {
    for (let j = enemies.length - 1; j >= 0; j--) {
      const e = enemies[j];
      if (e.kind !== 'brine' || e.index < 0 || e.hp <= 0) continue;
      broken = e.index === 3;
      break;
    }
  }
  if (!broken) {
    opening = -Infinity;
    return;
  }
  const f = sea.mode === 'break' ? sat(1 - sea.breakTime / 3.8) : 1,
    t = state.time;
  g.save();
  g.translate(h.x, h.y);
  bust(f);
  const iris = sat((f - 0.26) * 2.1);
  if (iris > 0) {
    g.save();
    g.scale(iris, iris);
    glow(0, 0, 278, '#ea4270', sea.mode === 'break' ? 0.52 : 0.23);
    o(0, 0, 159, 131, '#180f25');
    const d = g.createRadialGradient(0, 10, 19, 0, 0, 151);
    d.addColorStop(0, '#040516');
    d.addColorStop(0.59, '#180e32');
    d.addColorStop(0.82, '#41173e');
    d.addColorStop(1, '#111126');
    o(0, 0, 152, 123, d);
    for (let j = 0; j < 26; j++) {
      const a = (j * tau) / 26,
        x = 153 * cos(a),
        y = 123 * sin(a);
      g.save();
      g.translate(x, y);
      g.rotate(a);
      const k = 15 * hash(j, 49);
      p('#161322', [-25 - k, 10], [-15 - k, -16], [11, -11], [4, 12]);
      p('#81575e', [-17 - k, -12], [11, -11], [4, 12]);
      p('#ca795d', [-6, -12], [18, -7], [8, -3]);
      g.restore();
    }
    for (let k = 0; k < 4; k++) {
      g.beginPath();
      g.ellipse(0, 0, 107 - k * 14, 72 - k * 8, 0, t * 0.7 + k, t * 0.7 + k + 3);
      g.lineWidth = 1 + 2 * hash(k, 441);
      g.strokeStyle = '#e351805e';
      g.stroke();
    }
    if (sea.mode === 'break') {
      const blink = sin(PI * sat((f - 0.57) / 0.42));
      g.scale(1, blink + 0.01);
      glow(0, 0, 117, '#ff933e', 0.62);
      o(0, 0, 78, 45, '#ed7657');
      o(0, 0, 41, 42, '#ffb553');
      o(10 * sin(t * 2), 0, 16, 43, '#160b25');
      o(-10, -17, 6, 6, '#fffcd8');
    }
    g.restore();
  }
  if (sea.mode === 'clear') plaque('E · SHADOW WASTES', 0, 40, '#80ffe6');
  g.restore();
}
// A hidden shaft crosses the palace, entirely below the walkable stone.
export function tideVeil() {
  const t = state.time;
  g.save();
  for (let i = 0; i < 6; i++) {
    const x = cam.x + 30 + (i * W) / 5 + 51 * sin(i * 5 + t * 0.38),
      w = 55 + 56 * (1 + cos(i * 4.88 + t * 0.16));
    g.save();
    g.translate(x, cam.y);
    g.transform(1, 0, 0.35, 1, 0, 0);
    const d = g.createLinearGradient(-w, 0, w, 0);
    d.addColorStop(0, '#7fdedf00');
    d.addColorStop(0.5, '#7fdedf19');
    d.addColorStop(1, '#7fdedf00');
    g.fillStyle = d;
    g.fillRect(-w, 0, w * 2, H);
    g.restore();
  }
  // A shoal passes behind the causeway for scale.
  for (let i = 0; i < 27; i++) {
    const q = 1 + (i % 4) * 0.2;
    const u = cam.x + ((i * 167 + t * (36 + 3 * q) + 120) % (W + 240)) - 120,
      v = cam.y + 0.38 * H + sin(t * 0.9 + i * 1.3) * 77 + (i % 6) * 53;
    g.save();
    g.translate(u, v);
    g.scale(q, q);
    o(0, 0, 7, 2.1, '#102536a8');
    const k = sin(t * 5 + i) * 1.55;
    p('#102536a8', [-3, 0], [-10, -3 - k], [-10, 3 + k]);
    g.restore();
  }
  g.restore();
}

// Patinated warning lamps on Vesperra, the Pearl Vault and the drowned spans.
export function tideLantern(x, y, h = 141, active = true) {
  const tag = request('lantern');
  if (!tag.ready) return false;
  const w = h * (236 / 460);
  g.save();
  if (!active) g.globalAlpha *= 0.78;
  g.drawImage(tag.plate, x - w * 0.5, y - h * 0.85832, w, h);
  g.restore();
  const t = state.time,
    lightY = y - h * 0.626,
    colour = active ? '#5fffe3' : '#ff994c';
  if (!active) {
    p('#f8a244', [x, lightY - h * 0.16], [x + h * 0.071, lightY], [x, lightY + h * 0.083], [x - h * 0.071, lightY]);
    o(x, lightY, 4, 9, '#fff6c5');
  }
  glow(x, lightY, h * 0.42, colour, 0.24 + 0.04 * sin(t * 3 + x));
  for (let k = 0; k < 5; k++) {
    const q = (t * 0.44 + k * 0.2) % 1;
    o(x + sin(t * 2 + x + k * 4) * h * 0.058, lightY - h * 0.24 * q, 1.4, 1.6, colour + '95');
  }
  return true;
}
export function stoneSpan(span, edge) {
  const tag = request('span');
  if (!tag.ready) return false;
  g.drawImage(tag.plate, -span * 0.0225, -129, span * 1.045, 260);
  for (let j = 1; j < 10; j++) {
    const x = (span * j) / 10;
    const wave = 0.5 + 0.5 * sin(state.time * 2 - j * 0.83);
    for (const y of [-116, 97]) {
      glow(x, y, 21, edge, 0.21 + wave * 0.18);
      o(x, y, 2.3, 2.4, edge);
    }
    if (j === 2 || j === 8) tideLantern(x, -108, 97);
  }
  return true;
}
