// Inlaid tidal halls, captain silhouettes and high-contrast previews of the co-op seals.
import { ctx as g, cam, W, H } from '../render/canvas.js';
import { glow, plaque } from '../render/landscape.js';
import { line as l, shape as p, oval as o } from '../render/horses.js';
import { sea, rooms } from '../world/tide.js';
import { state, slots, player } from '../core/state.js';
import { sealSites } from './oaths.js';
const tau = Math.PI * 2,
  black = '#100f20',
  bronze = '#b87b4a',
  ivory = '#ffe7ad',
  mint = '#83ffdc';
const motifs = [
  ['#233d53', '#0d1a31', '#edae5a'],
  ['#20415a', '#171936', '#5ff6e0'],
  ['#4b2641', '#1d1128', '#ff785f'],
];
function arc(x, y, r, c, w = 2, f = 1) {
  g.beginPath();
  g.arc(x, y, r, -tau / 4, tau * (f - 0.25));
  g.lineWidth = w;
  g.strokeStyle = c;
  g.stroke();
}
export function deepWater() {
  const t = state.time;
  const gradient = g.createLinearGradient(0, 0, W, H);
  gradient.addColorStop(0, '#0c1226');
  gradient.addColorStop(0.58, '#1c2943');
  gradient.addColorStop(1, '#090919');
  g.fillStyle = gradient;
  g.fillRect(0, 0, W, H);
  for (let i = 0; i < 64; i++) {
    const d = i % 4,
      u = (((i * 1387 - cam.x * (0.05 + d * 0.09) + 15 * Math.sin(t + i)) % W) + W) % W,
      v = (((i * 493 - cam.y * 0.15 - t * (9 + d * 5)) % H) + H) % H;
    arc(u, v, 1 + d, '#5cd7ec44', 1);
  }
}
export function mosaic(i, h) {
  const [a, b, c] = motifs[i];
  g.save();
  g.translate(h.x, h.y);
  const grad = g.createRadialGradient(0, 0, 42, 0, 0, 650);
  grad.addColorStop(0, a);
  grad.addColorStop(0.9, b);
  grad.addColorStop(1, a);
  o(0, 0, 647, 647, grad);
  for (let k = 0; k < 24; k++) {
    g.rotate(tau / 24);
    const tint = k % 2 ? c + '12' : '#0d0b231c';
    p(tint, [0, 0], [-77, -588], [77, -588]);
    p(c + '32', [0, -539], [-24, -505], [0, -588], [24, -505]);
    p(b, [0, -565], [-8, -538], [0, -547], [8, -538]);
    if (k % 3 === 0) {
      l(c + '45', 2, [-70, -319], [0, -476], [70, -319]);
      p(c + '28', [0, -458], [-39, -295], [0, -206], [39, -295]);
      p(b, [0, -420], [-21, -278], [0, -302], [21, -278]);
    }
  }
  for (const r of [120, 130, 204, 322, 506, 517, 585, 625, 642]) arc(0, 0, r, c + (r > 580 ? '99' : '38'), r === 130 ? 5 : 2);
  g.save();
  g.rotate(Math.sin(state.time * 0.31) * 0.16);
  for (let a = 0; a < 8; a++) {
    g.rotate(tau / 8);
    p(c + '75', [0, -197], [-12, -149], [0, -156], [12, -149]);
    l(c + '58', 2, [-29, -122], [0, -73], [29, -122]);
  }
  g.restore();
  // Compass / gyre / branching coral at the three centres.
  g.lineCap = 'round';
  g.strokeStyle = c + '66';
  g.lineWidth = 6;
  if (i === 0) {
    for (let j = 0; j < 4; j++) {
      g.rotate(tau / 4);
      p(c + '66', [0, 0], [-20, -24], [0, -110], [20, -24]);
      p(b, [0, 0], [0, -110], [18, -24]);
    }
  } else if (i === 1) {
    for (let j = 0; j < 3; j++) {
      g.rotate(tau / 3);
      g.beginPath();
      g.moveTo(0, 0);
      g.bezierCurveTo(70, 30, 115, -57, 12, -112);
      g.stroke();
    }
  } else {
    for (const s of [-1, 1]) l(c + '70', 9, [s * 54, 48], [s * 77, -38], [s * 31, -8], [0, -66], [0, 46], [s * 54, 48]);
  }
  g.restore();
}
export function embellish(i, t, c, raised) {
  if (i === 0) {
    // Anchor shield bound with brass bands and a central spike.
    g.save();
    g.translate(-45, -4 - raised);
    p(black, [-35, -36], [-3, -53], [36, -37], [30, 11], [0, 56], [-30, 11]);
    p(bronze, [-30, -33], [-3, -47], [31, -34], [26, 10], [0, 48], [-26, 10]);
    p('#173453', [-25, -29], [-3, -40], [26, -30], [21, 8], [0, 39], [-21, 8]);
    p('#275978', [-25, -29], [0, -40], [0, 39], [-21, 8]);
    l(c, 5, [0, -21], [0, 21], [-16, 3]);
    l(c, 5, [0, 21], [16, 3]);
    arc(0, -18, 7, ivory, 4);
    g.restore();
  } else if (i === 1) {
    g.save();
    g.translate(0, -36);
    g.rotate(0.2 * Math.sin(t));
    for (const d of [-1, 1]) {
      p('#1c203e', [0, -61], [d * 45, -30], [d * 20, 14], [d * 31, 53], [d * 4, 15]);
      p('#69ddce', [0, -55], [d * 34, -30], [d * 20, -11], [d * 19, -32]);
      p('#22668a', [0, -38], [d * 22, -17], [d * 10, 11], [0, 19]);
      l(mint, 3, [d * 2, -5], [d * 16, -11]);
    }
    for (let k = 0; k < 3; k++) {
      const a = t * 1.6 + (tau * k) / 3,
        x = 90 * Math.cos(a),
        y = 57 * Math.sin(a);
      glow(x, y, 31, c, 0.38);
      p(black, [x, y - 24], [x - 12, y], [x, y + 22], [x + 12, y]);
      p(mint, [x, y - 18], [x - 7, y], [x, y + 13], [x + 7, y]);
    }
    g.restore();
  } else if (i === 2) {
    for (const d of [-1, 1]) {
      const x = d * 25,
        r = 4 * Math.sin(t * 2);
      for (const [w, col] of [
        [13, black],
        [8, '#ba4034'],
        [3, '#ffbb70'],
      ]) {
        l(col, w, [x, -49], [x * 2, -71], [x * 1.83, -92], [x * 2.6, -117 + r]);
        l(col, w, [x * 2, -71], [x * 3, -78], [x * 3.18, -101 + r]);
        l(col, w, [x * 1.83, -92], [x * 1.2, -110 + r]);
      }
      for (const k of [3.18, 1.2, 2.6]) o(x * k, -(k === 3.18 ? 101 : k === 1.2 ? 110 : 117) + r, 4, 5, ivory);
    }
  } else if (i === 3) {
    for (const d of [-1, 1]) {
      p('#47193e', [d * 40, -44], [d * 22, -93], [d * 8, -58], [0, -42]);
      l('#f386a7', 3, [d * 40, -44], [d * 22, -93], [d * 11, -62]);
      for (let k = 0; k < 3; k++) o(d * (12 + k * 7), -55 - 5 * Math.sin(t * 5 + k), 3, 3, ivory);
    }
    const tilt = 0.25 * Math.sin(t * 3);
    arc(0, -26, 36, '#ffe8c744', 1);
    o(0, -25, 28, 16, '#fc7275');
    o(0, -25, 13, 15, '#ffc458');
    o(Math.sin(t) * 5, -25, 5, 15, black, tilt);
    o(7, -32, 3, 3, '#fff');
  }
}
export function drawOath() {
  const h = rooms[sea.stage],
    t = state.time;
  if (!sea.oath || !h) return;
  g.save();
  if (sea.oath === 'scatter') {
    o(h.x, h.y, 174, 174, '#f0396050');
    arc(h.x, h.y, 174, '#ff8780', 4);
    for (const a of slots) {
      const u = a.avatar;
      if (!a.sim.dead && Math.hypot(u.x - h.x, u.y - h.y) < 720) arc(u.x, u.y, 97, sea.charge ? mint : '#ffe6a6', 3);
    }
  } else if (sea.oath !== 'exposed') {
    const points = sealSites();
    if (sea.oath !== 'mooring') l('#fff6c254', 4, ...points.map((a) => [a.x, a.y]));
    points.forEach(({ x, y }, i) => {
      const pair = sea.oath === 'mooring',
        on = pair ? sea.marks & (1 << i) : i < sea.steps,
        active = pair || i === sea.steps;
      const c = on ? mint : active ? '#ffcd56' : '#7da4b1',
        r = pair ? 89 : 85;
      if (active && !on) {
        const a = Math.atan2(y - player.y, x - player.x),
          u = player.x + 86 * Math.cos(a),
          v = player.y + 86 * Math.sin(a);
        if (Math.hypot(player.x - x, player.y - y) > 135) {
          g.save();
          g.translate(u, v);
          g.rotate(a);
          p(c, [13, 0], [-10, -9], [-4, 0], [-10, 9]);
          g.restore();
        }
      }
      o(x, y, r, r, c + '33');
      arc(x, y, r, c, 4);
      arc(x, y, 68 + Math.sin(t * 6) * 7, c + '98', 2);
      if (sea.charge) arc(x, y, r - 9, ivory, 7, Math.min(1, sea.charge / 0.65));
      plaque(on ? 'LIT' : pair ? 'HOLD' : String(i + 1), x, y, c);
    });
  }
  g.restore();
}
