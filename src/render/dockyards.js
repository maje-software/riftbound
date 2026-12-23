// Painted façades. Copper awnings and timber frames on the old shore, lapis vaults and carved limestone on the new.
import { ctx as display, stillCanvas } from './canvas.js';
import { hash2 as h } from '../core/math.js';
import { state } from '../core/state.js';
import { glow } from './landscape.js';
import { buildingStocks } from './packet.js';
import { still } from './battlePaint.js';

const ink = '#1a1526',
  shade = '#342138',
  oak = '#723627',
  copper = '#ce6835',
  brass = '#f4a533',
  lemon = '#ffe684',
  cream = '#fff1ba';
const roof = {
  russet: ['#5e202d', '#922637', '#c73733', '#ef6238', '#ff9b4b'],
  green: ['#103041', '#11505e', '#197680', '#2c9b93', '#51cda9'],
  blue: ['#1a214d', '#243c73', '#23609b', '#3386c6', '#93d5e0'],
  violet: ['#2e1949', '#492469', '#683383', '#9d54ad', '#d487c7'],
  plum: ['#311846', '#52204a', '#86244c', '#bf355e', '#ed6b78'],
  slate: ['#1b1e39', '#303455', '#474f6e', '#6c7692', '#a2b3bf'],
};
const granite = ['#272039', '#46405b', '#646584', '#9e9aaa', '#e5d3a5'];
const plaster = ['#3f2332', '#703b38', '#b9734d', '#eaad67', '#ffe5a0'];
let g;
function poly(c, ...pts) {
  g.beginPath();
  for (let i = 0; i < pts.length; i += 2) g.lineTo(pts[i], pts[i + 1]);
  g.closePath();
  g.fillStyle = c;
  g.fill();
}
function line(c, w, ...pts) {
  g.beginPath();
  for (let i = 0; i < pts.length; i += 2) g.lineTo(pts[i], pts[i + 1]);
  g.strokeStyle = c;
  g.lineWidth = w;
  g.stroke();
}
function box(c, x, y, w, h) {
  g.fillStyle = c;
  g.fillRect(x, y, w, h);
}
function disk(c, x, y, r, ry = r) {
  g.fillStyle = c;
  g.beginPath();
  g.ellipse(x, y, r, ry, 0, 0, Math.PI * 2);
  g.fill();
}
function inset(c, x, y, w, h, border = 3) {
  box(ink, x - border, y - border, w + border * 2, h + border * 2);
  box(c, x, y, w, h);
}
function arch(c, x, y, w, H, kind = 'round') {
  if (kind === 'point')
    poly(
      c,
      x - w / 2,
      y,
      x - w / 2,
      y - H + w * 0.62,
      x - w * 0.41,
      y - H + w * 0.36,
      x,
      y - H,
      x + w * 0.41,
      y - H + w * 0.36,
      x + w / 2,
      y - H + w * 0.62,
      x + w / 2,
      y,
    );
  else {
    disk(c, x, y - H + w * 0.5, w * 0.5);
    box(c, x - w / 2, y - H + w * 0.5, w, H - w * 0.5);
  }
}
function opening(x, y, w, H, door = false, glass = false) {
  const a = glass ? 'point' : 'round';
  arch(ink, x, y, w + 10, H + 9, a);
  arch(glass ? brass : '#865449', x, y, w + 6, H + 7, a);
  arch(ink, x, y, w + 2, H + 4, a);
  arch(door ? '#6e3026' : glass ? '#319eb9' : '#ff9831', x, y, w - 3, H, a);
  if (door) {
    for (let i = -2; i <= 2; i++)
      line(i === 0 ? ink : '#47212a', 2, x + (i * w) / 6, y - 1, x + (i * w) / 6, y - H + w * (0.14 + 0.08 * Math.abs(i)));
    for (const d of [-1, 1]) {
      disk(ink, x + d * 5, y - 13, 4);
      disk(brass, x + d * 5, y - 14, 2.8);
      for (const v of [6, 23]) line(shade, 3, x + d * (w * 0.5 - 2), y - v, x + d * w * 0.26, y - v);
    }
  } else {
    arch(glass ? '#8dffdd' : '#fff098', x, y - H * 0.18, w - 5, H * 0.78, a);
    line(ink, 2.4, x, y, x, y - H + 1);
    line(shade, 2, x - w / 2, y - H * 0.43, x + w / 2, y - H * 0.43);
    if (glass) poly(cream, x - 4, y - H * 0.42, x, y - H * 0.61, x + 4, y - H * 0.42, x, y - H * 0.23);
  }
  inset(door ? '#b09a82' : '#d89152', x - w * 0.5 - 5, y, w + 10, 4, 1.8);
}
function stone(x, y, w, H, palette = granite) {
  const [night, shade, mid, sun, light] = palette;
  const u = x - w / 2,
    v = y - H;
  inset(shade, u, v, w, H, 4);
  const rows = Math.max(2, Math.round(H / 13));
  const cols = Math.ceil(w / 27);
  for (let i = 0; i < rows; i++) {
    for (let j = 0; j <= cols; j++) {
      const left = Math.max(u, u + ((j - (i % 2) * 0.5) * w) / cols),
        wide = Math.min(u + w - left, u + ((j + 1 - (i % 2) * 0.5) * w) / cols - left);
      if (wide < 2) continue;
      const c = (left - u) / w + h(i + 31, j) * 0.18;
      box(c > 0.87 ? shade : c > 0.56 ? mid : sun, left + 1, v + (H / rows) * i + 1, wide - 1, H / rows - 1);
      box(c > 0.72 ? mid : light, left + 1, v + (H / rows) * i + 1, wide - 2, 1.5);
    }
  }
  box('#24132c64', u, v, w, 9);
  box('#21102e55', u, y - 6, w, 6);
}
function cornice(x, y, w, P = granite) {
  inset(P[2], x - w / 2, y - 8, w, 10, 2);
  box(P[4], x - w / 2, y - 8, w - 4, 3);
  box(P[1], x - w / 2, y - 1, w, 3);
}
function tiles(x, y, w, H, P, top = 0.46) {
  const span = w / 2;
  poly(ink, x - span - 6, y + 4, x - span * top - 2, y - H - 4, x + span * top + 3, y - H - 4, x + span + 6, y + 4);
  const rows = Math.ceil(H / 12);
  const radius = (t) => span * (top + (1 - top) * (0.68 * t + 0.32 * t * t));
  for (let j = rows - 1; j >= 0; j--) {
    const u = j / rows,
      v = (j + 1) / rows,
      r = radius(u),
      R = radius(v);
    const a = y - H * (1 - u),
      b = y - H * (1 - v);
    const count = Math.max(2, Math.ceil(R / 9));
    for (let i = 0; i < count; i++) {
      const k = (2 * i) / count - 1,
        K = (2 * (i + 1)) / count - 1;
      const C = P[k > 0.45 ? 1 : k > 0.04 ? 2 : k < -0.74 ? 2 : 3];
      poly(
        P[0],
        x + r * k - 1,
        a - 1,
        x + r * K + 1,
        a - 1,
        x + R * K + 0.3,
        b,
        x + R * (K + k) * 0.5,
        b + 2.8,
        x + R * k - 0.3,
        b,
      );
      poly(C, x + r * k, a - 2, x + r * K, a - 2, x + R * K - 1, b - 2, x + R * (K + k) * 0.5, b, x + R * k + 0.7, b - 2);
      if (h(j, i) > 0.33) line(k < 0.1 ? P[4] : P[3], 1.1, x + R * k + 1, b - 3, x + R * (K + k) * 0.5, b - 1);
    }
  }
  line(ink, 5, x - span - 3, y + 2, x + span + 3, y + 2);
  line(brass, 2.2, x - span - 2, y, x + span + 2, y);
  line(ink, 7, x - span * top - 3, y - H, x + span * top + 3, y - H);
  line(P[4], 3.4, x - span * top - 3, y - H - 1, x + span * top + 3, y - H - 1);
}
function pennon(x, y, c) {
  line(ink, 5, x, y + 5, x, y - 41);
  line(brass, 2, x, y, x, y - 38);
  poly(ink, x + 1, y - 38, x + 18, y - 35, x + 40, y - 38, x + 32, y - 27, x + 44, y - 21, x + 19, y - 18, x, y - 23);
  poly(c, x + 2, y - 36, x + 18, y - 33, x + 36, y - 36, x + 28, y - 27, x + 39, y - 22, x + 19, y - 20, x + 2, y - 24);
  disk(brass, x, y - 42, 4);
  disk(lemon, x - 1, y - 43, 2.1);
}
function lantern(x, y) {
  disk('#fc9c3428', x, y, 17);
  disk('#fc9c342b', x, y, 12);
  inset('#fe7923', x - 4, y - 7, 8, 13, 2);
  box(cream, x - 3, y - 6, 5, 9);
  poly(ink, x - 7, y - 8, x, y - 15, x + 7, y - 8);
  line(brass, 2, x - 5, y - 9, x + 4, y - 9);
}
function turret(x, y, w, H, cap, P = roof.blue, glazed = false) {
  stone(x, y, w, H);
  const cy = y - H;
  cornice(x, y - 7, w + 8);
  cornice(x, cy + 14, w + 10);
  cornice(x, cy + 6, w + 16);
  for (let i = 0; i < Math.floor((H - 22) / 50); i++) opening(x, cy + 58 + i * 50, Math.min(w * 0.25, 19), 31, false, glazed);
  if (cap) {
    tiles(x, cy, w + 24, cap, P, 0.055);
    disk(brass, x, cy - cap - 6, 6);
    disk(lemon, x - 2, cy - cap - 8, 2);
    if (w > 51) pennon(x, cy - cap - 6, P === roof.green ? '#fd7a3b' : '#cc3762');
  } else {
    for (let j = -1; j <= 1; j++) stone(x + w * 0.41 * j, cy, w * 0.26, 18);
  }
}
function goldBell(x, y, s) {
  g.save();
  g.translate(x, y);
  g.scale(s, s);
  disk(ink, 0, -3, 7);
  disk(lemon, 0, -5, 5);
  poly(ink, -29, -6, -27, -13, -21, -19, -17, -43, -10, -54, 0, -59, 12, -54, 18, -43, 22, -20, 29, -11, 30, -6);
  poly('#be5c1f', -26, -9, -18, -18, -14, -42, -8, -51, 1, -56, 9, -51, 15, -42, 18, -18, 26, -9);
  poly(brass, -20, -10, -15, -19, -11, -43, -6, -50, 4, -53, 6, -26, 11, -10);
  line(lemon, 4, -7, -27, -5, -42, -2, -47);
  line(lemon, 3, -22, -13, 22, -13);
  line('#5b2a2b', 2, -17, -21, 18, -21);
  g.restore();
}
function rose(x, y, r) {
  for (const [c, m] of [
    [ink, 1.18],
    [brass, 1.05],
    [shade, 0.91],
  ])
    disk(c, x, y, r * m);
  for (let i = 0; i < 8; i++) {
    g.save();
    g.translate(x, y);
    g.rotate((i * Math.PI) / 4);
    poly(i % 2 ? '#ffbb4d' : '#42b5cb', 0, -2, -r * 0.24, -r * 0.6, 0, -r * 0.86, r * 0.24, -r * 0.6);
    g.restore();
  }
  disk(cream, x, y, r * 0.2);
}
function steps(x, y, w) {
  for (let i = 0; i < 3; i++) {
    const W = w + i * 12;
    inset(granite[2], x - W / 2, y + 6 * i, W, 6, 1.5);
    box('#ddd1ac', x - W / 2, y + i * 6, W, 2);
  }
}
function citadel(b) {
  const w = b.w,
    k = b.kind;
  const palace = k === 'highkeep',
    hub = k === 'bellhall',
    guild = k === 'guild';
  const H = palace ? 176 : hub ? 111 : 126;
  const P = guild ? roof.green : palace ? roof.blue : roof.plum;
  const dx = w * 0.39;
  for (const d of [-1, 1]) {
    if (palace) turret(dx * d, -82, 52, 154, 82, P, true);
    else if (guild) turret(dx * d, -38, 52, 135, 0);
    else turret(dx * d, -64, 39, 109, 53, roof.blue);
  }
  stone(0, -20, w - 43, H);
  for (const i of [-2, -1, 0, 1, 2]) {
    const x = i * w * 0.156;
    opening(x, -H * 0.63, 19, 43, false, true);
    if (i) opening(x, -34, 21, 34);
  }
  cornice(0, -H * 0.55, w - 42);
  tiles(0, -H - 12, w - 21, 65, P, 0.71);
  if (palace || guild) {
    turret(0, -H - 37, 66, palace ? 104 : 68, palace ? 71 : 48, P, true);
    for (const d of [-1, 1]) turret(dx * d, -4, 60, palace ? 147 : 110, palace ? 0 : 49, P, true);
  }
  stone(0, -19, w * 0.31, H + 22);
  opening(0, -18, 41, 54, true);
  steps(0, -12, 45);
  for (const d of [-1, 1]) lantern(d * 35, -49);
  if (hub) {
    stone(0, -112, 87, 98);
    arch(ink, 0, -116, 66, 88, 'point');
    goldBell(0, -120, 1.14);
    tiles(0, -210, 121, 54, P, 0.15);
    rose(0, -230, 10);
    pennon(0, -264, '#47b9a6');
    for (const d of [-1, 1]) {
      turret(dx * d, -1, 43, 88, 40, roof.blue);
      line(brass, 2, d * 47, -121, d * 80, -113);
      poly('#b6354a', d * 50, -120, d * 73, -115, d * 73, -74, d * 64, -59, d * 50, -75);
      poly(lemon, d * 55, -98, d * 62, -108, d * 70, -97, d * 62, -86);
    }
  } else {
    rose(0, -110, 25);
    tiles(0, -H - 32, w * 0.37, 51, P, 0.21);
  }
}
function stall(kind, w) {
  const produce = kind === 'fish' ? '#76dcd1' : kind === 'spice' ? '#dd5946' : kind === 'bread' ? '#ffb74b' : '#c490e9';
  const canvas = kind === 'fish' ? roof.green : kind === 'spice' ? roof.russet : kind === 'bread' ? roof.plum : roof.violet;
  for (const d of [-1, 1]) inset(oak, d * w * 0.43 - 3, -97, 7, 93, 2);
  inset(oak, -w / 2, -37, w, 34);
  for (let j = 0; j < 5; j++) {
    box('#be6535', -w * 0.5 + 5 + w * j * 0.192, -27, w * 0.179, 16);
    for (let i = 0; i < 5; i++) {
      const x = w * (-0.4 + 0.193 * j) + (h(i * j, j) - 0.5) * 15,
        y = -38 - h(i, j * 19) * 15;
      disk(ink, x, y, 7, 5);
      disk(i === 4 ? '#ffda77' : produce, x, y - 1, 6, 3.5);
    }
  }
  for (let i = 0; i < 10; i++) {
    const x = (i / 10 - 0.5) * w,
      X = x + w * 0.1,
      c = i % 2 ? canvas[3] : cream;
    poly(ink, x * 0.81, -119, X * 0.81, -119, X, -78, X, -68, (x + X) * 0.5, -61, x, -68, x, -78);
    poly(c, x * 0.82 + 1, -116, X * 0.82, -116, X - 1, -78, X - 1, -69, (x + X) * 0.5, -64, x + 1, -69, x + 1, -78);
    line(i % 2 ? canvas[1] : brass, 4, x + 2, -79, X - 2, -79);
  }
  lantern(-w * 0.44, -52);
}
function building(b) {
  const { kind: k, w } = b;
  const half = w / 2;
  const [style, floors, top, wall] = {
    apothecary: ['green', 1, 57, 0],
    arsenal: ['slate', 2, 45, 1],
    chart: ['green', 1, 41, 1],
    chapel: ['blue', 2, 59, 1],
    forge: ['slate', 1, 40, 1],
    foundry: ['violet', 1, 42, 1],
    garden: ['green', 1, 43, 1],
    house: ['russet', 1, 40],
    inn: ['plum', 2, 60],
    longhouse: ['russet', 1, 52],
    sailmaker: ['slate', 1, 38],
    scribes: ['blue', 1, 40, 1],
    spinner: ['green', 1, 44],
    trell: ['blue', 1, 48, 1],
    stable: ['russet', 1, 50],
    works: ['slate', 2, 41],
    tavern: ['violet', 2, 55],
    boatyard: ['green', 1, 54],
    customs: ['plum', 1, 40],
    sanctum: ['blue', 1, 46, 1],
  }[k] || ['green', 1, 42];
  const P = roof[style],
    H = floors * 63 + 24;
  const col = wall ? granite : plaster;
  let flue = null; // [x, y] of the mouth of the chimney
  if (k === 'forge' || k === 'foundry' || k === 'works' || k === 'inn') {
    const x = w * 0.26;
    stone(x, -H, 30, top + 31);
    cornice(x, -H - top - 32, 39);
    flue = [x, -H - top - 40];
  }
  stone(0, -4, w, H, col);
  for (let f = 0; f < floors; f++) {
    const n = 2 * Math.floor(w / 111) + 1;
    for (let j = 0; j < n; j++) {
      const x = ((j - (n - 1) / 2) * w) / n,
        door = !f && j === (n - 1) / 2;
      opening(x, -10 - f * 63, door ? 29 : 20, door ? 46 : 32, door, wall);
    }
    if (!wall)
      for (let j = 0; j <= n; j++) {
        const x = (j / n - 0.5) * w,
          y = -f * 63;
        inset(oak, x - 3, y - 63, 7, 61, 1.3);
        line(oak, 4, x, y - 31, x + (j === n ? -17 : 16), y - 62);
      }
    cornice(0, -f * 63 - 61, w + 7, col);
  }
  tiles(0, -H, w + 25, top, P, k === 'chapel' ? 0.33 : 0.72);
  if (k === 'sanctum' || k === 'chart' || k === 'chapel') {
    turret(-half + 16, -4, 45, H + 18, 52, P, true);
    rose(10, -H + 13, 17);
  }
  if (k === 'stable' || k === 'inn' || k === 'trell' || k === 'tavern') {
    const x = -half * 0.38;
    poly(ink, x - 40, -H + 2, x, -H - top - 13, x + 40, -H + 2);
    poly(col[3], x - 30, -H, x, -H - top, x + 30, -H);
    opening(x, -H - 4, 14, 21);
    if (k === 'trell') pennon(x, -H - top - 4, '#ee5343');
  }
  if (k === 'arsenal' || k === 'works' || k === 'sailmaker' || k === 'spinner') rose(0, -H + 10, 15);
  if (k === 'foundry') goldBell(-half + 19, 1, 0.68);
  if (k === 'apothecary')
    for (let j = 0; j < 3; j++) {
      const x = -68 + 12 * j,
        y = -22 - (j % 2) * 7;
      inset('#245a5b', x - 2, y - 6, 4, 8, 2);
      disk(ink, x, y + 7, 9, 11);
      disk('#35c581', x, y + 7, 7, 9);
      disk('#b6ffb0', x - 2, y + 4, 3);
      box(brass, x - 4, y - 7, 8, 3);
    }
  if (k === 'stable' || k === 'garden' || k === 'scribes')
    for (const d of [-1, 1]) {
      inset(oak, d * half * 0.61 - 18, -19, 36, 15, 2);
      for (let j = -2; j <= 2; j++) {
        disk('#25443f', d * half * 0.61 + 6 * j, -24, 7);
        disk(j % 2 ? '#f68737' : '#e9c457', d * half * 0.61 + 6 * j, -27, 3);
      }
    }
  lantern(w * 0.5 - 4, -49);
  return flue;
}
function crane() {
  for (const x of [-31, 24]) inset(oak, x, -78, 11, 74);
  for (let j = 0; j < 4; j++) inset(copper, -46, -23 - j * 14, 98, 12, 1.6);
  line(ink, 24, 0, -26, 0, -216);
  line(oak, 17, 0, -26, 0, -216);
  line(copper, 5, -5, -26, -5, -216);
  line(ink, 16, 0, -74, -126, -190);
  line(copper, 10, 0, -74, -126, -190);
  line(ink, 21, -169, -204, 56, -133);
  line(oak, 15, -169, -204, 56, -133);
  line(brass, 4, -171, -210, 55, -139);
  line(ink, 3, -169, -210, 0, -222, 53, -145);
  line(ink, 2, -161, -209, -161, -103, -126, -77, -157, -46, -190, -79, -161, -103);
  inset(oak, -189, -88, 58, 44);
  line(brass, 4, -186, -85, -133, -47);
  line(copper, 5, -185, -48, -135, -85);
  disk(ink, 11, -84, 34);
  disk(oak, 11, -84, 29);
  disk(shade, 11, -84, 22);
  for (let i = 0; i < 6; i++)
    line(copper, 4, 11, -84, 11 + 25 * Math.sin((i * Math.PI) / 3), -84 + 25 * Math.cos((i * Math.PI) / 3));
  disk(brass, 11, -84, 8);
  pennon(0, -224, '#ed4039');
}
const sprites = new Map();
function sprite(b) {
  const w = Math.ceil(b.w + 110),
    H = b.kind === 'highkeep' ? 470 : 385;
  const dx = b.kind === 'crane' || b.kind === 'derrick' ? 258 : w / 2;
  const c = stillCanvas(Math.ceil(dx * 2.5), Math.ceil((H + 30) * 1.25));
  g = c.getContext('2d');
  g.scale(1.25, 1.25);
  g.translate(dx, H);
  g.lineJoin = g.lineCap = 'round';
  let flue = null;
  switch (b.kind) {
    case 'watch':
      turret(0, 1, b.w * 0.76, 166, 92, roof.blue, true);
      break;
    case 'guard':
      turret(0, 1, b.w, 125, 0);
      break;
    case 'signal':
      turret(0, 1, b.w, 151, 0);
      goldBell(0, -154, 1.12);
      tiles(0, -219, b.w + 17, 48, roof.green, 0.2);
      pennon(0, -267, '#2ac2b4');
      break;
    case 'beacon':
      turret(0, 0, b.w, 173, 0);
      rose(0, -144, 24);
      break;
    case 'crane':
    case 'derrick':
      crane();
      break;
    case 'highkeep':
    case 'guild':
    case 'bellhall':
      citadel(b);
      break;
    case 'fish':
    case 'cloth':
    case 'spice':
    case 'bread':
    case 'market':
      stall(b.kind, b.w);
      break;
    case 'timber':
      for (let j = 0; j < 4; j++)
        for (let i = 0; i < 6 - j; i++) {
          const x = i * 24 + j * 12 - 60,
            y = -15 - j * 19;
          disk(ink, x, y, 13);
          disk(oak, x, y - 1, 11);
          disk(brass, x, y - 2, 9);
          disk(copper, x, y - 2, 5);
        }
      break;
    default:
      flue = building(b);
  }
  g = null;
  return { c, dx, H, flue };
}
export function dockHouse(b) {
  const d = display;
  if (b.kind === 'slip') {
    still('building stocks', 400, 235, 220, buildingStocks);
    return;
  }
  let r = sprites.get(b);
  if (!r) {
    r = sprite(b);
    if (sprites.size >= 24) sprites.delete(sprites.keys().next().value);
    sprites.set(b, r);
  }
  d.drawImage(r.c, -r.dx, -r.H, r.c.width / 1.25, r.c.height / 1.25);
  if (b.kind === 'beacon' || b.kind === 'signal' || b.kind === 'bellhall')
    glow(0, b.kind === 'signal' ? -188 : b.kind === 'bellhall' ? -152 : -144, 54, lemon, 0.2 + 0.09 * Math.sin(state.time * 2.1));
  if (!r.flue) return;
  const [x, y] = r.flue,
    alpha = d.globalAlpha;
  d.fillStyle = '#e8ddcb';
  for (let i = 0; i < 7; i++) {
    const k = (state.time * 0.43 + i / 7) % 1;
    d.globalAlpha = alpha * 0.39 * (1 - k);
    d.beginPath();
    d.arc(x + 27 * k + Math.sin(i + state.time) * 5, y - 4 - k * 107, 7 + k * 17, 0, 2 * Math.PI);
    d.fill();
  }
  d.globalAlpha = alpha;
}
