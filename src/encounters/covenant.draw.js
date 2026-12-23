// The orchard under the roots. The three sacred groves, walking trails and branch shrines have separate silhouettes.
import { ctx as g, onSurface, inView, stillCanvas } from '../render/canvas.js';
import { floor, still } from '../render/battlePaint.js';
import { elderCanopy, keeperClearing } from '../render/underhall.js';
import { turnstones } from '../render/turnstones.js';
import { DUNGEON_BOUNDS as b } from '../core/constants.js';
import { clamp, hash2, terrainNoise, terrainHash } from '../core/math.js';
import { state, player } from '../core/state.js';
import { terrainZ } from '../world/elevation.js';
import { oval } from '../render/horses.js';
import { label } from '../render/war.js';
import { withKeys } from '../ui/bindings.js';
import {
  dungeonStart as start,
  dungeonRooms as rooms,
  dungeonShrines as shrines,
  dungeonTrails as tracks,
  dungeon,
} from './dungeon.js';
import { ink, tau, place, pair, shape, plate, trace, rim, lens, light } from './ornament.draw.js';
import { shelf } from '../render/pictures.js';

const bank = '#132632',
  gold = '#ffcf83';
const trees = [];
let ground, // the finished picture of the floor
  laying; // the work on it, while it goes on
export function setGroves() {
  trees.length = 0;
  ground = laying = null;
  // Curved routes retain space to fight. In the gaps between groves, fill deep woodland with hanging gardens.
  const pointsOfInterest = [start, ...rooms, ...shrines];
  for (let i = 0; i < 39; i++)
    for (let j = 0; j < 36; j++) {
      const seed = hash2(i, j + 740),
        x = b.left - 220 + (i + seed) * 132,
        y = b.top - 90 + (j + hash2(i + 36, j)) * 129;
      const d = Math.min(...pointsOfInterest.map((q, k) => Math.hypot(x - q.x, y - q.y) / (k === 0 ? 270 : k < 4 ? 489 : 230)));
      const edge = x < b.left + 62 || x > b.right - 62 || y < b.top + 70 || y > b.bottom - 50;
      // Keep the southern crowns below each combat floor. An exposed canopy must not hide a warning.
      if (!edge && rooms.some((q) => y > q.y && Math.hypot(x - q.x, (y - q.y) * 0.58) < 533)) continue;
      if (
        !edge &&
        (d < 1 || seed < 0.35 || tracks.some((o) => o.pts.some(([u, v]) => Math.abs(x - u) < 128 && Math.abs(y - v) < 118)))
      )
        continue;
      if (keeperClearing(rooms, x, y)) continue;
      const zone = biome(x, y);
      trees.push({ x, y, n: hash2(i + 8, j + 8) * 3339, zone, scale: edge ? 1.4 + seed * 0.6 : 0.65 + hash2(i + 55, j) * 0.72 });
    }
  trees.sort((l, r) => l.y - r.y);
}
const biome = (x, y) => (y < 3360 ? 1 : x > b.left + 2410 ? 2 : 0);
// The floor takes a tenth of a second or more. Whoever stands at the gate has it laid a piece per frame, so nobody waits on
// the way in; what is missing then is done at once.
export function prepareGroves() {
  if (ground) return;
  laying ??= layGround();
  const step = laying.next();
  if (step.done) {
    ground = step.value;
    laying = null;
  }
}
const STRIP = 48; // rows of pixels in a piece
function* layGround() {
  const w = b.right - b.left,
    h = b.bottom - b.top;
  const image = stillCanvas(Math.ceil(w / 3), Math.ceil(h / 3)),
    c = image.getContext('2d');
  const data = c.createImageData(image.width, STRIP),
    p = data.data,
    half = Math.ceil(image.width / 2);
  // The wide patches are the same for each two by two pixels; only the grain belongs to one.
  const patch = new Float32Array(half),
    cold = new Float32Array(half),
    warm = new Float32Array(half);
  for (let top = 0; top < image.height; top += STRIP) {
    for (let row = top, k = 0; row < top + STRIP; row++) {
      const y = row * 3;
      if (row % 2 === 0)
        for (let i = 0; i < half; i++) {
          const x = i * 6;
          patch[i] = (terrainNoise(x, y, 165, 91) - 0.5) * 39 + (terrainNoise(x, y, 44, 519) - 0.5) * 22;
          cold[i] = clamp((1600 - y) / 645 + 0.22 * Math.sin(x / 533), 0, 1);
          warm[i] = clamp((x - 1780) / 1270 + 0.19 * Math.cos(y / 431), 0, 1) * (1 - cold[i]);
        }
      for (let col = 0; col < image.width; col++, k += 4) {
        const n = patch[col >> 1] + (terrainHash(col, row, 1) - 0.5) * 15,
          blue = cold[col >> 1],
          amber = warm[col >> 1];
        p[k] = 30 + n * 0.72 + amber * 61;
        p[k + 1] = 77 + n + amber * 6 - blue * 13;
        p[k + 2] = 60 + n * 0.72 + blue * 33 - amber * 14;
        p[k + 3] = 255;
      }
    }
    c.putImageData(data, 0, top);
    yield;
  }
  c.scale(1 / 3, 1 / 3);
  c.translate(-b.left, -b.top);
  c.lineCap = 'round';
  c.lineJoin = 'round';
  for (const { x, y, scale: s } of trees) {
    c.fillStyle = '#081f27a3';
    c.beginPath();
    c.ellipse(x + 8, y - 17, 107 * s, 60 * s, -0.2, 0, tau);
    c.fill();
  }
  for (const { pts, detour } of tracks) {
    const q = detour ? 0.53 : 1;
    for (const [w, color] of [
      [183, '#0c1e2756'],
      [162, '#71604094'],
      [136, '#a17944a4'],
      [110, '#c7ad7270'],
      [94, '#90867485'],
    ]) {
      c.beginPath();
      for (const [x, y] of pts) c.lineTo(x, y);
      c.strokeStyle = color;
      c.lineWidth = w * q;
      c.stroke();
    }
    for (let j = 1; j < pts.length; j++) {
      const [x, y] = pts[j],
        a = Math.atan2(y - pts[j - 1][1], x - pts[j - 1][0]);
      c.save();
      c.translate(x, y);
      c.rotate(a);
      for (let k = -2; k <= 2; k++) {
        const v = hash2(j, k + 24);
        if (v < 0.29) continue;
        c.fillStyle = v < 0.41 ? '#b1ae7caa' : '#60493485';
        c.fillRect(-v * 14, 24 * k * q, 12 + v * 19, 15 * q);
        c.fillStyle = '#ffe69a88';
        c.fillRect(-v * 14, 24 * k * q, 9 + v * 18, 3);
      }
      c.restore();
    }
  }
  yield;
  for (let i = 0; i < 24000; i++) {
    if (i % 2000 === 1999) yield;
    const x = b.left + w * hash2(i, 3),
      y = b.top + h * hash2(i, 32),
      q = hash2(i, 9);
    c.beginPath();
    c.ellipse(x, y, 3 + 11 * q, 1.8 + q, hash2(3, i) - 0.5, 0, tau);
    c.fillStyle = q < 0.28 ? '#ffff8d47' : q < 0.73 ? '#1a142839' : '#78becb2a';
    c.fill();
  }
  return image;
}
const shadow = ['#123432', '#192342', '#4f2933'],
  mid = ['#2d7751', '#2a6475', '#a33e25'],
  lit = ['#8ec65c', '#66c3bf', '#f49b36'];
function canopy(x, y, n, z, scale = 1) {
  place(x, y, 0, scale);
  const q = 1 + Math.sin(n) * 0.25;
  for (let j = 0; j < 4; j++) {
    const a = (j - 1.5) * 0.78;
    const u = Math.sin(a) * 35 * q,
      v = -Math.cos(a) * 19 - 18 * hash2(n + 13, j);
    oval(u, v + 6, 36, 28, bank);
    oval(u, v, 34, 29, shadow[z]);
    oval(u - 1, v - 7, 31, 22, mid[z]);
    for (let k = 0; k < 4; k++) {
      const dx = u + hash2(n + j, k) * 39 - 20,
        dy = v - 10 - hash2(n - k, j + 6) * 15;
      shape(lit[z], dx - 9, dy + 2, dx - 3, dy - 6, dx + 10, dy - 5, dx + 3, dy);
    }
  }
  g.restore();
}
function knotwood(n, z) {
  const h = 104 + hash2(n, 31) * 87;
  if (n % 8 > 4) {
    const split = hash2(n, 6) * 0.4 - 0.2;
    g.rotate(split);
    for (let j = -1; j <= 1; j++) {
      const u = j * 50,
        v = -h * (1.2 - 0.46 * Math.abs(j));
      trace(ink, 20, 0, 0, 6, -32, u, v * 0.75, u - 22, v);
      trace('#543634', 13, 0, 0, 6, -32, u, v * 0.75, u - 22, v);
      trace('#ab7b4e', 3, -4, -7, 1, -32, u - 4, v * 0.75);
      canopy(u - 22, v, n + j, z, j === 0 ? 0.95 : 0.61);
      if (j === 0)
        for (let k = 0; k < 7; k++) {
          const x = u - 54 + 13 * k,
            y = v + 49 + hash2(n, k + 2) * 52;
          trace(shadow[z], 5, x, v - 9, x + 6, y - 23, x, y);
          oval(x, y, 4, 7, lit[z]);
        }
    }
    return;
  }
  for (const d of [-1, 1]) {
    trace(ink, 27, 0, -43, d * 38, -h * 0.58, d * 51, -h * 0.84);
    trace('#543334', 21, 0, -43, d * 38, -h * 0.58, d * 51, -h * 0.84);
    trace('#98754a', 5, 0, -48, d * 33, -h * 0.58, d * 49, -h * 0.84);
  }
  plate('#472929', -50, 5, -24, -25, -12, -68, -26, -h, 4, -h + 10, 21, -75, 15, -41, 39, 8, 8, -2, -6, 12, -19, 0);
  shape('#935638', -42, 3, -20, -28, -13, -82, 3, -49, -12, -9);
  shape('#c9844f', -20, -32, -13, -74, -6, -52);
  for (let k = -1; k <= 1; k++) {
    const u = k * 47,
      v = -h * (k === 0 ? 1 : 0.77);
    if (k) {
      canopy(u, v, n + k, z, 0.74);
      const x = u * 1.4;
      trace('#122833', 3, x, v + 3, x - 3, v + 42, x + 7, v + 71);
      lens(x + 7, v + 77, 4, 8, lit[z]);
    }
  }
  if (z === 2) {
    trace('#3d463b', 6, -6, -h - 41, 24, -h - 106, 29, -h - 176);
    canopy(26, -h - 134, n * 3, 2, 0.91);
  }
  canopy(0, -h - 10, n, z, 1.08);
  if (n % 3 < 1) lens(0, -47, 7, 17, lit[z]);
}
function lanternBloom(n, z) {
  const color = ['#97ea8d', '#71edff', '#ffc349'][z];
  for (let k = 0; k < 5; k++) {
    const x = (k - 2) * 15,
      y = -16 - hash2(n, k) * 56;
    trace(shadow[z], 4, 0, 0, x, y);
    plate(mid[z], x - 11, y + 5, x - 14, y - 14, x + 3, y - 24, x + 13, y - 9, x + 9, y + 7, x, y + 14);
    lens(x, y - 7, 7, 14, color);
  }
  light(2, -56, 59, color, 0.29);
}
function ruin(n, z) {
  const tall = 58 + hash2(n, 4) * 71;
  plate('#29414b', -47, 0, -37, -tall + 5, -5, -tall - 23, 27, -tall + 3, 31, -23, 49, 0, 14, 11, -15, 9);
  shape('#697875', -43, -3, -34, -tall + 8, -9, -tall + 20, -15, -32);
  shape('#acafa1', -31, -tall + 6, 1, -tall - 19, 23, -tall + 4, -8, -tall + 18);
  trace('#162736', 6, -10, -tall + 34, 5, -55, 1, -24);
  for (let j = 0; j < 5; j++) {
    trace(mid[z], 8, 25, -tall + 16 + j * 11, 8, -tall + 26 + j * 7, -19, -tall + 6 + j * 5, -38, -tall + 7 + j * 6);
    oval(20, -tall + 13 + j * 12, 7, 9, lit[z], j * 0.7);
  }
  lens(5, -48, 6, 13, lit[z]);
}
function crystal(n, z) {
  for (let k = -1; k <= 1; k++) {
    place(k * 17, 0, k * 0.29, 0.85 + hash2(k, n) * 0.4);
    const h = 35 + hash2(n, k) * 82;
    plate('#2f5577', -16, -8, -15, -h + 18, -2, -h - 3, 14, -h + 10, 18, -23, 7, 0);
    shape('#4cacbe', -13, -12, -12, -h + 18, -2, -h + 24, 0, -8);
    shape('#aaf6fa', -12, -h + 16, -3, -h + 1, 12, -h + 10, 0, -h + 22);
    trace('#c1f6eb', 2, -11, -h + 21, -8, -25);
    g.restore();
  }
  light(1, -42, 75, '#76e8ff', 0.26);
}
const growth = [
  [knotwood, lanternBloom, knotwood, ruin],
  [crystal, knotwood, lanternBloom, ruin],
  [knotwood, ruin, lanternBloom, knotwood],
];
// These silhouettes are static: each is painted once, with its foot 30 pixels above the bottom edge.
const foliage = shelf();
function rasterise(w, h, paint) {
  const image = stillCanvas(w, h);
  onSurface(image.getContext('2d'), () => {
    g.translate(w / 2, h - 30);
    g.lineCap = g.lineJoin = 'round';
    paint();
  });
  return image;
}
// One of the props around a room's circle.
const props = shelf();
const ringProp = (i, k) => props.keep(i * 16 + k, () => rasterise(170, 203, () => [ruin, crystal, lanternBloom][i](k, i)));
function plant(n, zone) {
  const species = Math.floor(n) % 4;
  const variant = Math.floor((n % 1) * 8);
  const key = zone * 32 + species + 4 * variant;
  return foliage.keep(key, () => {
    const paint = growth[zone][species];
    const large = paint === knotwood;
    return rasterise(large ? 326 : 170, large ? 445 : 203, () => {
      oval(0, 3, 68, 23, '#090e2099');
      paint(key + hash2(key, 196), zone);
    });
  });
}
function flora() {
  for (const { x, y, n, zone, scale } of trees) {
    // By its picture, not by its foot: the tallest crowns, on the highest ground, reach 860 above it.
    if (!inView(x, y - 400, 330, 460)) continue;
    place(x, y - terrainZ(x, y), 0, scale);
    const blocked = player.y < y + 24 && y - player.y < 300 * scale && Math.abs(player.x - x) < 100 * scale;
    if (blocked) g.globalAlpha = 0.3;
    const image = plant(n, zone);
    g.drawImage(image, -image.width / 2, 30 - image.height);
    g.restore();
  }
}
function shrine(q, i) {
  const active = !!(dungeon.seeds & (1 << i));
  place(q.x, q.y - terrainZ(q.x, q.y));
  const c = active ? '#999ca0' : q.color;
  still('grove-steps', 180, 104, 58, () => {
    oval(0, 3, 85, 37, '#0b0f2077');
    for (let j = 0; j < 3; j++) {
      const w = 71 - j * 11,
        u = -10 * j;
      plate('#264550', -w, u - 7, 0, u - 28, w, u - 7, w, u + 4, 0, u + 21, -w, u + 3);
      trace('#c8af69', 3, -w + 2, u - 7, 0, u + 8, w - 2, u - 7);
    }
  });
  const rise = active ? 0 : 7 * Math.sin(state.time * 2.8);
  place(0, -79 + rise);
  for (let k = 0; k < 6; k++) {
    place(0, 0, (k * tau) / 6 + state.time * (active ? 0 : 0.35));
    if (i === 0) plate('#428353', 0, 11, 21, 24, 3, 51, -12, 32);
    else if (i === 1) lens(0, -38, 8, 16, '#55c8dd');
    else plate('#8e470f', -12, -41, 0, -47, 12, -41, 12, -27, 0, -21, -12, -27);
    g.restore();
  }
  light(0, 0, 70, c, 0.65);
  lens(0, 0, 16, 24, c);
  g.restore();
  label(q.name.toUpperCase(), 0, -153, c);
  label(active ? 'BLESSED' : q.gift, 0, 52, '#fee7b7', 13);
  g.restore();
}
function mosaic(i, t) {
  const room = rooms[i];
  place(room.x, room.y);
  floor('grove' + i, 940, 940, () => paintFloor(i));
  if (i === dungeon.stage && dungeon.mode === 'ready') {
    for (let j = 0; j < 7; j++) {
      place(0, 0, (j * tau) / 7 + t * 0.26);
      lens(0, -103, 6, 16, room.color);
      g.restore();
    }
    light(0, 0, 116, room.color, 0.4);
  }
  g.restore();
}
function paintFloor(i) {
  const room = rooms[i],
    c = room.color;
  const fill = ['#254840', '#1e344e', '#644037'][i];
  oval(0, 0, 462, 462, bank);
  for (let j = 0; j < 42; j++) {
    place(0, 0, (j * tau) / 42);
    plate(j % 2 === 0 ? ['#5d7963', '#55748b', '#926855'][i] : fill, -31, -446, 31, -446, 27, -380, -27, -380);
    trace(c + '90', 3, -23, -430, 0, -400, 24, -430);
    if (j % 3 === 0) lens(0, -446, 6, 10, c);
    g.restore();
  }
  oval(0, 0, 375, 375, fill);
  g.save();
  g.beginPath();
  g.arc(0, 0, 374, 0, tau);
  g.clip();
  g.globalAlpha = 0.21;
  g.drawImage(ground, (room.x - 378 - b.left) / 3, (room.y - 378 - b.top) / 3, 252, 252, -378, -378, 756, 756);
  g.restore();
  for (let j = 0; j < 85; j++) {
    const u = hash2(j, i + 8) * tau,
      r = hash2(i * 22, j + 3) * 209 + 143;
    oval(Math.cos(u) * r, Math.sin(u) * r, 1 + hash2(j, 33) * 5, 1.6, c + '55', u * 0.67);
  }
  rim(c + '80', 5, 0, 0, 382);
  for (let j = 0; j < [10, 6, 12][i]; j++) {
    place(0, 0, (j * tau) / [10, 6, 12][i]);
    if (i === 0) {
      rim('#588161', 5, 58, -192, 60, 143, 0.32);
      trace('#7ac47b88', 8, 0, -93, 9, -205, 103, -302);
    } else if (i === 1) {
      trace(c + '67', 6, 0, -339, -77, -182, 0, -88, 76, -176, 0, -339, 0, -188);
      trace(c + '37', 11, -57, -184, 59, -184);
    } else {
      trace('#c5975a67', 8, 0, -360, -23, -207, 24, -153, 0, -124, 0, -64);
      trace('#fac98970', 4, 0, -258, 51, -290, 39, -320);
    }
    g.restore();
  }
  for (const r of [369, 345, 160, 108, 98]) rim(c + '5c', 3, 0, 0, r);
}
export function groveFloor() {
  while (!ground) prepareGroves();
  g.drawImage(ground, b.left, b.top, b.right - b.left, b.bottom - b.top);
  g.strokeStyle = '#254641';
  g.lineWidth = 30;
  g.strokeRect(b.left, b.top, b.right - b.left, b.bottom - b.top);
  elderCanopy(rooms);
  for (let i = 0; i < 3; i++) if (inView(rooms[i].x, rooms[i].y, 755)) mosaic(i, state.time);
  turnstones('grove', rooms[2], 367, dungeon.tiled);
  // A glimmer along the main route points toward the current wing.
  const t = state.time;
  if (dungeon.mode === 'ready') {
    const path = tracks[dungeon.stage * 2].pts;
    for (let j = 0; j < path.length; j++) {
      const [x, y] = path[j],
        glow = (1 + Math.cos(j * 0.44 - t * 3)) * 0.5;
      if (inView(x, y, 246)) {
        oval(x, y, 2 + 3 * glow, 2 + 3 * glow, gold);
        light(x, y, 19, gold, glow * 0.58);
      }
    }
  }
}
function bower(x, y) {
  place(x, y - terrainZ(x, y));
  still('grove-bower', 420, 410, 365, paintBower);
  label('THE VERDANT COVENANT', 0, -179, '#f5edb0', 18);
  g.restore();
}
function paintBower() {
  pair((s) => {
    trace(ink, 55, 129, 0, 145, -122, 102, -222, 14, -272);
    trace('#603835', 48, 129, 0, 145, -122, 102, -222, 14, -272);
    trace('#af7842', 10, 140, 0, 160, -127, 110, -237, 19, -286);
    for (let j = 0; j < 6; j++) {
      const u = 121 - j * 4,
        v = -23 - j * 34;
      trace('#3f773c', 8, u, v, u + 31, v - 17, u + 49, v - 11);
      oval(u + 45, v - 16, 16, 9, '#91b956', j);
    }
    canopy(111, -228, s + 1, 0, 0.83);
    canopy(43, -259, s + 7, 0);
    trace('#152428', 3, 73, -230, 79, -142);
    lens(79, -139, 9, 17, gold);
    light(79, -139, 54, gold, 0.39);
  });
  lens(0, -230, 23, 35, '#acfa86');
  light(0, -230, 71, '#9effa2', 0.64);
}
function sentinel(q, i) {
  const t = state.time,
    x = q.x,
    y = q.y - 391;
  place(x, y - terrainZ(x, y));
  // Three distinct monuments face the circles. The wing towers remain outside combat space.
  if (i === 0) still('grove-sentinel', 500, 310, 278, paintSentinel);
  else if (i === 1) {
    still('spring-sentinel', 240, 200, 180, () => {
      for (let j = 0; j < 3; j++) {
        rim('#345a84', 13, 0, -57 - j * 42, 100 - j * 21, 23);
        rim('#8dd4fd', 3, 0, -57 - j * 42, 100 - j * 21, 24);
      }
    });
    for (let j = 0; j < 3; j++) {
      const radius = 100 - j * 21,
        cy = -57 - j * 42;
      for (let k = 0; k < 8; k++) {
        const a = (k * tau) / 8 + t * (j % 2 ? 1 : -1);
        lens(radius * Math.cos(a), cy + 23 * Math.sin(a), 5, 9, '#aaeafa');
      }
    }
    lens(0, -89 + 7 * Math.sin(t * 2), 22, 75, '#79e7ff');
    light(0, -94, 130, '#4bc8f6', 0.57);
  } else {
    still('ember-sentinel', 520, 240, 215, () =>
      pair(() => {
        for (const [w, c] of [
          [23, ink],
          [17, '#922f24'],
          [5, gold],
        ]) {
          trace(c, w, 0, 8, 82, -19, 146, -62, 159, -124, 188, -173);
          trace(c, w * 0.8, 108, -35, 103, -93, 76, -133, 76, -170);
          trace(c, w * 0.7, 145, -62, 207, -73, 229, -109);
        }
        for (let j = 0; j < 3; j++) lens([188, 76, 229][j], [-173, -170, -109][j], 11, 20, gold);
      }),
    );
    for (let k = 0; k < 10; k++) {
      place(0, -67, (k * tau) / 10 + t * 0.22);
      lens(0, 60, 12, 25, gold);
      g.restore();
    }
    light(0, -72, 87, gold, 0.68);
  }
  g.restore();
}
function paintSentinel() {
  pair(() => {
    plate('#593831', 17, 6, 74, -75, 96, -140, 206, -181, 153, -104, 123, -36, 175, 10, 94, -5, 75, 20);
    shape('#9f6239', 53, -6, 118, -101, 185, -156, 135, -83, 98, -16);
    trace('#c7a364', 5, 67, -17, 108, -69, 119, -101);
    canopy(127, -162, 11, 0, 1.2);
    for (let j = 0; j < 4; j++) trace('#2e612d', 7, 133 + j * 12, -178, 160 + j * 12, -107 - 15 * Math.sin(j), 162 + j * 12, -60);
    lens(76, -48, 11, 21, gold);
  });
  plate('#7b8e5a', -62, -8, -51, -103, 0, -153, 51, -103, 62, -8, 0, 10);
  lens(0, -78, 31, 51, '#89d653');
  light(0, -77, 90, '#a6eb49', 0.55);
}
export function groveLandmarks() {
  flora();
  if (inView(start.x, start.y, 422)) bower(start.x, start.y);
  for (let i = 0; i < 3; i++) {
    const r = rooms[i],
      q = shrines[i],
      c = r.color;
    if (inView(q.x, q.y, 320)) shrine(q, i);
    if (!inView(r.x, r.y, 650)) continue;
    const y = r.y - terrainZ(r.x, r.y);
    sentinel(r, i);
    if (dungeon.stage === i && dungeon.mode === 'ready') {
      label(r.name.toUpperCase(), r.x, y - 83, '#ffedb8', 18);
      label(withKeys('E · AWAKEN'), r.x, y + 69, c, 14);
    }
    for (let k = 0; k < 14; k++) {
      const a = (k * tau) / 14 + (i + 1) * 1.22,
        x = r.x + Math.cos(a) * 427,
        u = r.y + Math.sin(a) * 427;
      if (Math.sin(a) < -0.77 || k % 4 === 0) continue;
      place(x, u - terrainZ(x, u), 0, 0.55 + 0.35 * hash2(i, k));
      const image = ringProp(i, k);
      g.drawImage(image, -image.width / 2, 30 - image.height);
      g.restore();
    }
  }
}
