// The vaulted basin. Ground markings follow the terrain, then the fortress, flames and moving banners rise at their own feet.
import { H, W, cam, ctx as g, onSurface, stillCanvas, inView } from './canvas.js';
import { ribbon } from './ribbon.js';
import { state } from '../core/state.js';
import { hash2 } from '../core/math.js';
import { progress } from '../player/progress.js';
import { terrainZ } from '../world/elevation.js';
import { drawRoyalRamp } from './blackwakeRamp.js';
import { basinOutline, citadel, wards, ways, lava, watch, ramp, inBasin, sideDoors } from '../world/citadel.js';
import { paintKeep, effigy, turret, aura, gradient, peak, poly, chain } from './ironwork.js';
import { shelf } from './pictures.js';
const { x: X, y: Y } = citadel,
  { sin, cos, PI, abs } = Math,
  tau = PI * 2;
const visible = (x, y, r) => inView(x + X, y + Y, r);
// Everything stands higher on the screen than on the map, by the height of the ground: up to this much.
const LIFT = 150;
// A hole of radius r in the dark, `up` above its foot at (x, y). It is looked for with its own reach.
function shed(lights, x, y, r, up = 0) {
  if (visible(x, y - up, r + LIFT)) lights.push([X + x, Y + y - up, r]);
}
const outline = basinOutline();
const sprites = shelf();
function plate(id, w, h, y, paint, scale = 1.5) {
  const picture = sprites.keep(id, () => {
    const canvas = stillCanvas(w * scale, h * scale);
    const b = canvas.getContext('2d');
    b.scale(scale, scale);
    b.translate(w / 2, y);
    paint(b);
    return canvas;
  });
  g.drawImage(picture, -w * 0.5, -y, w, h);
}
function floorTile(road) {
  const tile = stillCanvas(512, 512);
  const b = tile.getContext('2d');
  b.fillStyle = road ? '#262536' : '#38324a';
  b.fillRect(0, 0, 512, 512);
  const hue = road ? ['#504658', '#534856', '#4a4351', '#453e53'] : ['#3b3245', '#433447', '#322c40', '#332837'];
  if (road) {
    for (let i = 0; i < 16; i++)
      for (let j = -1; j < 16; j++) {
        const x = j * 32 + (i % 2) * 16,
          y = i * 32,
          r = hash2(i, j & 15);
        b.fillStyle = hue[Math.floor(4 * r)];
        b.fillRect(x + 1, y + 1, 30, 30);
        b.fillStyle = '#9a798951';
        b.fillRect(x + 1, y + 1, 30, 1.7);
        b.fillRect(x + 1, y + 1, 1.7, 29);
        if (r < 0.2) poly(b, '#2b2536', x, y + 1, x + 12, y + 1, x + 7, y + 6, x + 3, y + 5, x + 1, y + 9);
        if (r > 0.73) poly(b, '#221c352f', x + 4, y + 30, x + 30, y + 9, x + 30, y + 31);
      }
  }
  for (let i = 0; i < (road ? 512 : 1170); i++) {
    const x = hash2(i, 13) * 512,
      y = hash2(i, 19) * 512,
      r = hash2(i, 6) * (road ? 1.7 : i < 270 ? 32 : 4);
    const colour = !road && i < 270 ? hue[i % 4] : i % 4 ? '#0b0d194a' : '#eeac9d43';
    for (const dx of [-512, 0, 512])
      for (const dy of [-512, 0, 512]) {
        if (x + dx < -r || x + dx > 512 + r || y + dy < -r || y + dy > 512 + r) continue;
        const a = x + dx,
          c = y + dy;
        poly(b, colour, a - r, c, a - r * 0.34, c - r * 0.45, a + r * 0.81, c - r * 0.22, a + r, c + r * 0.21, a, c + r * 0.48);
      }
  }
  return g.createPattern(tile, 'repeat');
}
function oval(x, y, w, h, c, stroke = 0) {
  g.beginPath();
  g.ellipse(x, y, w, h, 0, 0, tau);
  if (stroke) {
    g.lineWidth = stroke;
    g.strokeStyle = c;
    g.stroke();
  } else {
    g.fillStyle = c;
    g.fill();
  }
}
function path(points, ink, w) {
  g.beginPath();
  for (const [x, y] of points) g.lineTo(x, y);
  g.lineWidth = w;
  g.strokeStyle = ink;
  g.stroke();
}
let bed, stones;
const boxes = ways.map((line) => [0, 1].map((k) => line.map((p) => p[k])).map((v) => [Math.min(...v) - 95, Math.max(...v) + 95]));
const crosses = ([[left, right], [top, bottom]]) =>
  right > cam.x - X && left < cam.x - X + W && bottom > cam.y - Y && top < cam.y - Y + H;
function cobbles() {
  bed ??= floorTile(false);
  stones ??= floorTile(true);
  g.fillStyle = bed;
  // Its points are some 110 apart. Away from the rim nothing has to be cut off.
  if (outline.some(([x, y]) => visible(x, y, 200))) {
    g.beginPath();
    for (const [x, y] of outline) g.lineTo(x, y);
    g.closePath();
    g.fill();
    g.clip();
  } else if (inBasin(cam.x + W / 2, cam.y + H / 2)) g.fillRect(cam.x - X - 30, cam.y - Y - 30, W + 60, H + 60);
  for (const [i, line] of ways.entries()) {
    if (!crosses(boxes[i])) continue;
    path(line, '#110b1a2a', 181);
    path(line, '#0d0b1894', 137);
    path(line, '#9c6d56', 125);
    path(line, '#2c212e', 120);
    g.beginPath();
    ribbon(g, line, 54.5);
    g.fillStyle = stones;
    g.fill();
  }
  for (const q of wards) {
    const x = q.x - X,
      y = q.y - Y;
    if (!visible(x, y, 340)) continue;
    oval(x, y, 271, 197, stones);
    for (const size of [270, 254, 165, 78]) {
      oval(x, y, size, size * 0.73, '#160e22b8', 7);
      oval(x, y, size, size * 0.73, '#977368', 2.5);
    }
    for (let i = 0; i < 12; i++) {
      const a = (tau * i) / 12,
        v = x + 165 * cos(a),
        z = y + 120 * sin(a);
      poly(g, '#b8865d', v, z - 7, v + 6, z, v, z + 7, v - 6, z);
    }
    aura(g, x, y, 333, 234, q.colour + '20');
  }
  if (!visible(0, -185, 570)) return;
  oval(0, -185, 562, 395, stones);
  for (const r of [562, 541, 501, 360, 216]) {
    oval(0, -185, r, r * 0.7, '#170e23', 9);
    oval(0, -185, r, r * 0.7, '#ad7648', 2);
  }
  for (const s of [-1, 1])
    for (let j = 1; j <= 6; j++) {
      const a = j * 0.21;
      path(
        [
          [s * 176 * sin(a), -185 + 126 * cos(a)],
          [s * 545 * sin(a), -185 + 381 * cos(a)],
        ],
        '#201928a5',
        7,
      );
    }
}
// For plate(): something that draws with the shared context `g`.
const shared = (paint) => (b) =>
  onSurface(b, () => {
    g.lineCap = g.lineJoin = 'round';
    paint();
  });
function doorstep() {
  for (let i = 0; i < 12; i++) {
    const y = -67 + i * 10.5,
      w = 125 + i * 5;
    g.fillStyle = '#110d1e';
    g.fillRect(-w, y, w * 2, 11);
    g.fillStyle = gradient(g, y, 9, '#847288', '#544d69', '#352c46');
    g.fillRect(-w, y, 2 * w, 8);
    for (const s of [-1, 1]) g.fillRect(w * s - 4, y, 8, 9);
    g.fillStyle = '#120c1d79';
    for (let k = -2; k < 2; k++) g.fillRect(k * 64 + 32 * (i % 2), y, 1.6, 8);
  }
  for (const s of [-1, 1]) {
    poly(g, '#ab6a4d', s * 52, -50, s * 93, 90, s * 82, 158, 0, 211, 0, -50);
    poly(g, '#652339', s * 49, -50, s * 89, 89, s * 79, 154, 0, 205, 0, -50);
    path(
      [
        [s * 23, 5],
        [s * 62, 126],
        [0, 168],
      ],
      '#c69151',
      2,
    );
    poly(g, '#e6ab6a', 0, 62, s * 34, 132, 0, 148, s * 17, 121);
  }
}

// All of a lava pit that keeps still: its rims, the cracks in the cooling glass, the slag and the rocks around it.
function pit(o) {
  for (const [scale, c] of [
    [1.065, '#170e1f'],
    [1.01, '#9f2824'],
    [0.977, '#f55b1f'],
    [0.935, '#ffc364'],
    [0.911, '#c73816'],
    [0.871, '#842121'],
  ]) {
    g.fillStyle = c;
    g.beginPath();
    for (let i = 0; i < 52; i++) {
      const a = (tau * i) / 52,
        k = scale * (0.988 + 0.036 * hash2(i, o.x));
      g.lineTo(o.w * cos(a) * k, o.h * sin(a) * k);
    }
    g.closePath();
    g.fill();
  }
  // Pockets of liquid magma split the cooling glass.
  for (let i = 0; i < 9; i++) {
    const angle = i * 2.4;
    g.beginPath();
    const k = 0.47 + 0.26 * sin(i * 57);
    for (let j = 0; j < 8; j++) {
      const u = k + j * 0.04;
      g.lineTo(o.w * cos(angle + sin(j * 5) * 0.07) * u, o.h * sin(angle + sin(j * 5) * 0.07) * u);
    }
    g.strokeStyle = i % 2 ? '#fa7c37' : '#d84527';
    g.lineWidth = i % 3 ? 2 : 4;
    g.stroke();
  }
  for (let i = 0; i < 48; i++) {
    const a = i * 3.82,
      k = 0.79 * hash2(i, 12);
    const x = cos(a) * k * o.w,
      y = sin(a) * k * o.h,
      w = (0.05 + hash2(i * 4, 21) * 0.17) * o.w;
    poly(
      g,
      i % 4 ? '#51192a' : '#381628',
      x - w,
      y,
      x - w * 0.61,
      y - w * 0.78,
      x + w * 0.29,
      y - w * 0.48,
      x + w,
      y + 9,
      x,
      y + w * 0.49,
    );
  }
  for (let j = 0; j < 31; j++) {
    const a = j * 2.4,
      x = o.w * cos(a),
      y = o.h * sin(a);
    const w = 6 + hash2(j, o.y) * 19,
      h = 9 + hash2(j, o.x) * 61;
    poly(g, '#1d1224', x - w, y, x - w * 0.67, y - h * 0.61, x + w * 0.33, y - h, x + w, y, x + w * 0.1, y + 5);
    poly(g, '#55313c', x - w, y, x - w * 0.67, y - h * 0.61, x + w * 0.33, y - h, x, y - 6);
    poly(g, '#a04532', x - w * 0.67, y - h * 0.61, x + w * 0.33, y - h, x - w * 0.41, y - h * 0.43);
  }
}
function vent(o, t) {
  if (!visible(o.x, o.y, Math.max(o.w, o.h) + 134)) return;
  g.save();
  g.translate(o.x, o.y);
  g.rotate(o.a);
  aura(g, 0, 0, o.w * 1.78, o.h * 1.58, '#ff460665');
  // Whole pictures of a pixel and a quarter to a unit: ten pits, up to 900 units long.
  const w = 8 * Math.ceil((1.1 * o.w + 30) / 4),
    h = 4 * Math.ceil((1.1 * o.h + 75) / 4);
  plate(
    'pit' + o.x,
    w,
    2 * h,
    h,
    shared(() => pit(o)),
    1.25,
  );
  for (let j = 2; j < 31; j += 5) {
    const a = j * 2.4,
      u = (t * 0.57 + j * 0.13) % 1;
    g.globalAlpha = sin(u * PI);
    oval(o.w * cos(a) + sin(t * 5 + j) * 10, o.h * sin(a) - (9 + hash2(j, o.x) * 61) - u * 49, 2 - u, 4 - 2 * u, '#ffe66d');
  }
  for (let i = 0; i < 21; i++) {
    const a = i * 5.8,
      k = 0.27 + 0.61 * hash2(i, 4),
      p = (t * 0.49 + i * 0.34) % 1;
    g.globalAlpha = 0.6 * Math.sin(p * PI);
    oval(o.w * k * cos(a), o.h * k * sin(a), p * 17, p * 8, '#ffc45d', 2);
  }
  g.restore();
}
export function blackwakeFloor(lights) {
  if (!visible(0, 0, 3600)) return;
  g.save();
  g.translate(X, Y);
  g.lineCap = g.lineJoin = 'round';
  // A ring of steep talus. Where the mine roads enter, leave the original passage floor visible.
  for (let i = 0; i < outline.length - 1; i++) {
    const [x, y] = outline[i];
    if (!visible(x, y, 240) || sideDoors.some(({ mouth: [u, v, r] }) => Math.hypot(x - u, y - v) < r)) continue;
    const [u, v] = outline[i + 1];
    for (const [k, c] of [
      [1.05, '#110f1f'],
      [1.036, '#4a3750'],
      [1.025, '#271d31'],
    ])
      poly(g, c, x, y, u, v, u * k, v * k, x * k, y * k);
  }
  cobbles();
  for (const o of lava) {
    vent(o, state.time);
    shed(lights, o.x, o.y, Math.max(o.w, o.h) * 1.64);
  }
  for (let i = 0; i < 240; i++) {
    const x = 3000 * (hash2(i, 6) * 2 - 1),
      y = 2600 * (hash2(i, 14) * 2 - 1);
    if (!visible(x, y, 72) || (abs(x) < 605 && abs(y) < 544) || (abs(x) < 399 && y >= 0 && y < ramp.apron + 54)) continue;
    const r = 17 + hash2(i, 7) * 35;
    poly(g, '#160d235e', x - r, y, x + r * 0.64, y + r * 0.6, x + r, y - r * 0.2, x + r * 0.44, y - r * 0.48);
    for (let n = 0; n < 4; n++) {
      const dx = x + r * sin(i + n * 4),
        dy = y + r * 0.47 * cos(i + n),
        v = r * 0.32 * hash2(i + n, 8) + 3;
      poly(g, '#271c30', dx - v, dy, dx, dy - v * 0.88, dx + v, dy, dx + 3, dy + v * 0.45);
      poly(g, '#54405a', dx - v, dy, dx, dy - v * 0.88, dx + 5, dy - 4);
    }
  }
  g.restore();
}
function fire(x, y, r, c, t) {
  aura(g, x, y - r * 0.34, r * 1.7, r * 1.46, c + '75');
  for (let n = 0; n < 4; n++) {
    const w = (1 - n * 0.21) * r * 0.34,
      dx = x + sin(t * 4 + n) * r * 0.11;
    const high = y - r * (1.31 - n * 0.22 + 0.19 * sin(t * 5.3 + n));
    g.fillStyle = [c + 'bb', c, '#ffe899', '#fffbd4'][n];
    g.beginPath();
    g.moveTo(x - w, y);
    g.bezierCurveTo(x - w * 1.45, y - r * 0.46, dx + w, high + r * 0.23, dx, high);
    g.bezierCurveTo(dx + w, high + r * 0.45, x + w * 1.75, y - r * 0.51, x + w, y);
    g.closePath();
    g.fill();
  }
  for (let j = 0; j < 7; j++) {
    const p = (t * (0.63 + j * 0.04) + j * 0.58) % 1;
    const h = r * p * 2.42;
    oval(x + r * 0.32 * sin(t * 5 + j + 4 * p), y - h, 1.5 - p, 2.45 - 2 * p, c);
  }
}
function banner(x, y, s, l, t) {
  g.save();
  g.translate(x, y);
  g.scale(s, 1);
  const wave = (n, v) => v + sin(t * 3 + n * 0.42) * n * 0.57;
  for (let i = 0; i < 12; i++) {
    const a = i * 4,
      b = a + 4,
      h = l - (i === 0 ? 13 : i % 4 === 3 ? 21 : i === 7 ? 17 : 0);
    const k = 25 + 9 * sin(t * 3 + i * 0.6);
    poly(g, 'hsl(346 61% ' + k + '%)', a, wave(i, 0), b, wave(i + 1, 0), b, wave(i + 1, h), a, wave(i, h));
  }
  for (const x of [3, 45])
    path(
      [
        [x, 0],
        [x, l - 19],
      ],
      '#b8784d',
      1,
    );
  const q = wave(6, l * 0.52);
  poly(g, '#d69857', 24, q - 30, 37, q, 24, q + 19, 11, q, 24, q - 30, 24, q - 16, 16, q, 24, q + 9, 32, q, 24, q - 16);
  for (let j = 0; j < 5; j++) {
    const y = wave(j + 2, l * 0.31);
    path(
      [
        [j * 9 + 3, y],
        [j * 9 + 5, l - 11],
      ],
      '#56132344',
      2,
    );
  }
  path(
    [
      [0, 0],
      [51, 0],
    ],
    '#1b1123',
    5,
  );
  path(
    [
      [0, -2],
      [51, -2],
    ],
    '#cb945e',
    1.8,
  );
  g.restore();
}
function seal(x, y, s, c, t) {
  g.save();
  g.translate(x, y);
  g.scale(s, s);
  oval(0, 0, 35, 35, '#0e0c1c');
  aura(g, 0, 0, 63, 64, c + '83');
  for (const r of [34, 39]) oval(0, 0, r, r, '#dfa565', 1.6);
  g.save();
  g.rotate(t * 0.37);
  for (let i = 0; i < 12; i++) {
    g.rotate(PI / 6);
    poly(g, i % 3 ? c : '#ffeab5', -2, 33, 0, i % 3 ? 42 : 53, 2, 33);
  }
  g.restore();
  poly(g, c, -21, -14, -13, 16, 0, 27, 13, 16, 21, -14, 9, 9, 0, -28, -9, 9);
  poly(g, '#ffeeac', 0, -16, -5, 12, 0, 22, 5, 12);
  g.restore();
}
function crown(t, p) {
  plate('doorstep', 380, 290, 72, shared(doorstep));
  const complete = p.brands === 7,
    colour = p.blackwake ? '#8cf3fb' : complete ? '#ffcf58' : '#ff5820';
  aura(g, 0, -200, 770, 441, '#fc260c60');
  aura(g, 0, -324, 615, 275, '#ac1b1b63');
  for (let i = 0; i < 11; i++) {
    const u = (i * 0.59 + t * 0.044) % 1;
    aura(g, (i - 5) * 93 + u * 91, -133 - u * 270, 156, 112, '#e2391b2a');
  }
  oval(0, -34, 548, 66, '#0a071a73');
  plate('keep', 1080, 563, 523, paintKeep);
  aura(g, 0, -34, 465, 77, '#00041670');
  for (const s of [-1, 1]) {
    banner(221 * s, -188, s, 93, t);
    banner(423 * s, -161, -s, 71, t + 1.3);
    fire(470 * s, -174, 29, colour, t + s * 3);
    fire(219 * s, -185, 25, colour, t + 2 * s);
    g.save();
    g.scale(s, 1);
    oval(160, 64, 56, 19, '#03030b8a');
    chain(g, 192, 3, 299, -42, 33, 9);
    g.translate(160, 59);
    plate('effigy', 112, 164, 153, effigy);
    g.restore();
    fire(115 * s, -57, 30, colour, t + s);
    aura(g, s * 137, -125, 67, 108, '#d7342929');
  }
  peak(g, gradient(g, -196, 138, '#1f0d22', complete ? '#b36146' : '#592432', colour), 0, -52, 48, 137);
  aura(g, 0, -69, 130, 59, colour + '78');
  for (let j = -5; j <= 5; j++) {
    const y = complete ? -129 : -52;
    g.fillStyle = '#1e1524';
    const h = 54 - abs(j) * 8;
    g.fillRect(j * 8 - 2, y - h, 4, h);
    poly(g, '#18101e', j * 8 - 3, y - 2, j * 8 + 3, y - 2, j * 8, y + 6);
  }
  for (let i = 0; i < 3; i++) {
    const o = wards[i],
      x = (i - 1) * 26,
      y = -130 + abs(i - 1) * 13;
    const active = p.brands & o.bit;
    seal(x, y, 0.267, active ? o.colour : '#744045', t);
  }
  seal(0, -334 + sin(t * 1.4) * 5, 1.08, colour, t);
  aura(g, 0, -331, 86, 86, colour + '47');
  for (let i = 0; i < 48; i++) {
    const u = (t * (0.12 + 0.13 * hash2(44, i)) + i * 0.612) % 1;
    oval((hash2(i, 7) - 0.5) * 961 + sin(i * 4 + u * 7) * 37, -u * 336, 1.55 - u, 2.45 - u * 2, colour);
  }
}
function stand(q, t, done) {
  const c = done ? '#777488' : q.colour;
  aura(g, 0, -51, 125, 116, c + '4a');
  for (let i = 0; i < 5; i++) {
    oval(0, -i * 5, 61 - i * 5, 22 - i * 1.35, i % 2 ? '#141325' : '#5c5272');
    oval(0, -i * 5, 61 - i * 5, 22 - i * 1.35, '#966346', 1.2);
  }
  if (q.bit === 1) {
    for (let i = -1; i < 2; i++) {
      const h = i === 0 ? 110 : 72;
      peak(g, '#181728', i * 34, -38, 17, h);
      peak(g, '#665263', i * 34, -43, 11, h - 8);
      peak(g, c, i * 34, -56, 6, h - 31);
      if (!done) fire(i * 34, -35 - h, 25, c, t + i);
    }
  } else if (q.bit === 2) {
    for (const s of [-1, 1]) {
      poly(g, '#282940', s * 75, 0, s * 53, -125, s * 39, -144, s * 41, 0);
      chain(g, 46 * s, -118, 0, -130, 22, 7);
    }
    for (let i = -2; i <= 2; i++)
      path(
        [
          [0, -130],
          [i * 17, -99],
          [i * 14, -50],
          [0, -35],
        ],
        '#8a725e',
        4,
      );
  } else {
    for (let i = 0; i < 2; i++) {
      oval(0, -78, 56 + i * 9, 53 + i * 8, '#252137', 9);
      oval(0, -78, 56 + i * 9, 53 + i * 8, '#99654a', 2);
    }
    for (let i = 0; i < 18; i++) {
      const a = t * 0.42 + (i * tau) / 18;
      oval(60 * cos(a), -78 + 57 * sin(a), 3.6, 3.6, c);
    }
  }
  poly(g, '#121224', -32, -19, -24, -66, 24, -66, 32, -19);
  poly(g, '#65576c', -30, -19, -24, -66, -10, -67, -18, -19);
  oval(0, -57, 39, 12, '#945839');
  oval(0, -61, 44, 11, '#261934');
  if (!done) fire(0, -61, 34, c, t);
  seal(0, -85, 0.5, c, t);
  const text = done ? 'BRAND TAKEN' : q.name.toUpperCase();
  g.textAlign = 'center';
  g.lineWidth = 4;
  g.strokeStyle = '#0e0c1c';
  g.fillStyle = done ? '#cac1cb' : c;
  g.font = 'bold 13px Georgia';
  g.strokeText(text, 0, 35);
  g.fillText(text, 0, 35);
}
function anchor(x, y, paint) {
  g.save();
  g.translate(x, y - terrainZ(x, y));
  paint();
  g.restore();
}
export function blackwakeSkyline(lights) {
  if (!visible(0, 0, 3550)) return;
  const t = state.time,
    p = progress();
  if (visible(0, 428, 675)) anchor(X, Y, () => drawRoyalRamp(lights, t, fire));
  for (const dx of [-370, 0, 370]) shed(lights, dx, 0, 574, 184);
  if (visible(0, 0, 770)) anchor(X, Y, () => crown(t, p));
  for (const [x, y, k] of watch) {
    shed(lights, x, y, 255, 58);
    if (!visible(x, y, 167 * k + LIFT)) continue;
    anchor(X + x, Y + y, () => {
      g.scale(k, k);
      oval(0, 0, 64, 24, '#120b1e99');
      plate('turret', 132, 177, 167, turret);
      fire(0, -100, 27, '#ff6a23', t + x * 0.1);
    });
  }
  for (const q of wards) {
    shed(lights, q.x - X, q.y - Y, 510, 30);
    if (!visible(q.x - X, q.y - Y, 545)) continue;
    anchor(q.x, q.y, () => stand(q, t, p.brands & q.bit));
  }
  // Brass waylights join the roads through the basin. Less important than the hero's lantern.
  for (const path of ways)
    for (let i = 1; i < path.length; i++) {
      const [x, y] = path[i],
        [a, b] = path[i - 1];
      const count = Math.ceil(Math.hypot(x - a, y - b) / 387);
      for (let n = 0; n < count; n++) {
        const h = x + ((a - x) * n) / count,
          v = y + ((b - y) * n) / count;
        if (abs(h) < 520 && abs(v) < 280) continue;
        shed(lights, h, v, 286);
        if (!visible(h, v, 270) || wards.some((q) => Math.hypot(h + X - q.x, v + Y - q.y) < 152)) continue;
        const dir = Math.atan2(v - b, h - a) - PI * 0.5;
        if (abs(h) < 315 && v >= 280 && v < ramp.apron + 110) continue;
        const offset = 72;
        anchor(X + h + offset * cos(dir), Y + v + offset * sin(dir), () => {
          oval(0, 0, 14, 6, '#100e1d9a');
          poly(g, '#211729', -8, 0, -4, -26, 4, -26, 8, 0);
          oval(0, -24, 12, 4, '#9b5b45');
          fire(0, -25, 11, '#ff9142', t + h);
        });
      }
    }
}
