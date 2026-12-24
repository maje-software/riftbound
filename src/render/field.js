// Emberwatch standards and regional field details (burnt grass in Ashfall, heather on Cairnmoor, ferns in Thornglade...).
import { addLamp } from './sunlight.js';
import { sunlight } from '../world/day.js';
// All decoration is anchored to the map.
import { observatory } from './moonglass.js';
import { ctx as g, W, H, cam, onSurface, stillCanvas } from './canvas.js';
import { shade, glow } from './landscape.js';
import { shape as p, line as l, oval as o } from './horses.js';
import { state } from '../core/state.js';
import { hash2 } from '../core/math.js';
import { districtAt, atSea, mainSea, onPeak, onIsle, skybreakReady } from '../world/relief.js';
import { regionAt } from '../world/regions.js';
import { strongholdAt } from '../world/strongholds.js';
import { inWater, onBridge } from '../world/rivers.js';
import { respawnPoint } from '../world/map.js';
const wood = '#452433',
  rim = '#f4c678';
function post(x, y, high) {
  shade(x, y, 11, 5);
  l(wood, 9, [x, y], [x, y - high]);
  l('#a47142', 4, [x - 1, y], [x - 1, y - high]);
  o(x, y - high, 5, 2, rim);
}
function flag(x, y, t) {
  post(x, y, 85);
  g.save();
  g.translate(x, y - 77);
  // Its upper edge waves, and it narrows towards its end. strip: from one distance to another, between two curves below it.
  const wave = (i) => Math.sin(i * 0.14 - t * 4) * i * 0.11,
    high = (i) => 29 - Math.max(0, i - 29) * 0.58,
    half = Math.PI / 0.14; // half a wave
  function strip(colour, from, to, top, bottom) {
    if (to <= from) return;
    const n = Math.ceil((to - from) / 2),
      at = (k) => from + ((to - from) * k) / n;
    g.beginPath();
    for (let k = 0; k <= n; k++) g.lineTo(at(k), wave(at(k)) + top(at(k)));
    for (let k = n; k >= 0; k--) g.lineTo(at(k), wave(at(k)) + bottom(at(k)));
    g.fillStyle = colour;
    g.fill();
  }
  strip('#bf3742', 4, 45.4, () => 0, high);
  // The folds that turn away from the light.
  for (let from = (((t * 4) / 0.14 + half) % (2 * half)) - 2 * half; from < 45; from += 2 * half)
    strip('#90223b', Math.max(4, from), Math.min(45.4, from + half), () => 0, high);
  strip('#ffd477', 0, 4, () => 0, high);
  strip('#ffcc61', 0, 45.4, () => 0, () => 1.4);
  strip('#ffcc61', 0, 45.4, (i) => high(i) - 1, (i) => high(i) + 0.3);
  strip('#ffcc61', 8, 28, (i) => 5 + Math.abs(i - 18) * 0.9, (i) => 23 - Math.abs(i - 18) * 0.9);
  p('#ffb950', [-5, -8], [0, -20], [6, -8], [0, -2]);
  g.restore();
}
function brazier(x, y, t) {
  post(x, y, 29);
  p(wood, [x - 12, y - 35], [x + 12, y - 35], [x + 6, y - 22], [x - 6, y - 22]);
  l(rim, 3, [x - 12, y - 33], [x + 12, y - 33]);
  const power = 1 - sunlight();
  if (power < 0.02) return;
  addLamp(x, y);
  g.save();
  g.globalAlpha = power;
  glow(x, y - 39, 62, '#ff9420', 0.61 * power);
  for (let i = 0; i < 7; i++) {
    const a = (i * 0.3 + t * 1.5) % 1;
    o(x + Math.sin(i + t * 5) * a * 8, y - 36 - a * 22, 7 * (1 - a), 10 * (1 - a), i % 2 ? '#ff8723' : '#fffabe');
  }
  g.restore();
}
export function details() {
  const t = state.time,
    zoom = g.getTransform().a, // pixels per map unit
    sharp = zoom > FINEST; // very close up: drawn as shapes
  if (!sharp && (zoom > fine * 1.12 || zoom < fine * 0.6)) restart(Math.min(FINEST, zoom * 1.05));
  observatory(t);
  const { x: sx, y: sy } = respawnPoint;
  if (Math.abs(sx - cam.x - W / 2) < W / 2 + 490 && Math.abs(sy - cam.y - H / 2) < H / 2 + 510) {
    for (const s of [-1, 1]) {
      flag(sx + s * 295, sy - 77, t + s * 0.3);
      brazier(sx + s * 224, sy + 182, t + s);
    }
  }
  for (const spot of placements()) {
    const { seed, x, y, id, scale } = spot;
    g.save();
    g.translate(x, y);
    g.scale(scale * (seed < 0.61 ? -1 : 1), scale);
    const tile = sharp ? null : tileFor(spot);
    if (tile) {
      g.drawImage(atlas, tile.u, tile.v, tileW, tileH, -REACH, -RISE, tileW / fine, tileH / fine);
      if (tile.moves === 'vent') vent(t, seed, x);
      else if (tile.moves === 'orb') orb(t, seed, x);
    } else {
      const look = lookOf(spot);
      paint(id, look.i, look.j, look.seed, look.pick, t, x, false);
    }
    g.restore();
  }
}

// The map and the order in which details enter the atlas are fixed. Reuse only
// the current view's placements. Animation and atlas selection still run live.
let field, trial;
const spots = new Map(); // cell -> its detail, or null; a view that moves on by one cell asks for a dozen new ones
function spotAt(i, j) {
  const key = i * 65536 + j;
  let spot = spots.get(key);
  if (spot !== undefined) return spot;
  const seed = hash2(i, j),
    x = (i + hash2(j, i)) * 168,
    y = (j + hash2(i + 569, j - 231)) * 168;
  if (
    seed < 0.37 ||
    atSea(x, y, 12) ||
    inWater(x, y, 7) ||
    onBridge(x, y, -9) ||
    onPeak(x, y, 8) ||
    strongholdAt(x, y) || // its paving hides them, except in the worn ground of the gates
    (mainSea(x, y, 0) && !onIsle(x, y, 60)) || // an isle's beach and shallows (its land has details like any other)
    Math.hypot(x - respawnPoint.x, y - respawnPoint.y) < 218
  )
    spot = null;
  else {
    const id = districtAt(x, y)?.id || regionAt(x, y).id,
      pick = hash2(j - 71, i + 159),
      // pick: a sixth each (paint() and patch() turn at 0.16, 0.32, 0.5, 0.75 and 0.8); seed: where paint() turns, which
      // only matters beside a patch; and one of two looks.
      kind = Math.floor(pick * 6),
      turn = kind < 3 ? 0 : seed < 0.84 ? 1 : seed < 0.97 ? 2 : 3,
      look = hash2(i * 7 + 3, j * 5 + 1) < 0.5 ? 'a' : 'b';
    spot = { i, j, seed, x, y, id, scale: 0.59 + hash2(i + 19, j) * 0.62, pick, tile: id + kind + turn + look };
  }
  spots.set(key, spot);
  return spot;
}
function placements() {
  const left = Math.floor(cam.x / 168) - 1,
    top = Math.floor(cam.y / 168) - 1,
    right = Math.floor((cam.x + W) / 168),
    bottom = Math.floor((cam.y + H) / 168);
  if (trial !== skybreakReady) {
    // The trial grounds join the map later (world/relief.js).
    trial = skybreakReady;
    spots.clear();
    field = null;
  }
  if (field && field.left === left && field.top === top && field.right === right && field.bottom === bottom)
    return field.spots;
  const shown = [];
  for (let i = left; i <= right; i++)
    for (let j = top; j <= bottom; j++) {
      const spot = spotAt(i, j);
      if (spot) shown.push(spot);
    }
  field = { left, top, right, bottom, spots: shown };
  return shown;
}

// ---- One detail. Most of the time it comes from a picture made once (below): then `still` leaves out what moves, and the
// answer names it ('vent', 'orb'), to be drawn over the picture every frame.
function vent(t, seed, x) {
  glow(0, -10, 22, '#ff6a21', 0.35 + 0.15 * Math.sin(3 * t + x));
  for (let k = 0; k < 3; k++) {
    const u = (t * 0.5 + k / 3 + seed) % 1;
    o(Math.sin(t + k * 2) * 5 * u, -12 - u * 34, 4 + u * 7, 3 + u * 5, `rgba(70,60,64,${0.5 * (1 - u)})`);
  }
}
function orb(t, seed, x) {
  o(12 * Math.sin(t + seed), -38 + 12 * Math.cos(2 * t + x), 2, 2, '#c6fdfa');
}
function paint(id, i, j, seed, pick, t, x, still) {
  if (patchColors[id] && pick < 0.5) patch(id, pick, t, seed);
  else if (id === 'reach') {
    shade(0, 0, 26, 6);
    for (let n = -2; n <= 2; n++) {
      const x = n * 7,
        y = -24 + Math.sin(t * 1.4 + n + x) * 3 - Math.cos(n) * 14;
      l('#213a4d', 2, [0, 0], [x, y]);
      o(x, y, 7, 3, '#b387e4', n * 0.4);
      o(x, y - 1, 3, 2, '#fff4cc');
    }
    glow(0, -31, 40, '#73ddd3', 0.48);
    if (still) return 'orb';
    orb(t, seed, x);
  } else if (id === 'cinder' && seed < 0.97) {
    // A small smoking vent in the ash, magma glowing in its throat.
    shade(0, 0, 18, 5);
    p('#2a2124', [-16, 0], [-7, -10], [7, -11], [16, 0]);
    p('#3e3236', [-7, -10], [7, -11], [4, -6], [-5, -6]);
    o(0, -9, 5, 2, '#ff7a2a');
    if (still) return 'vent';
    vent(t, seed, x);
  } else if (id === 'pale' && seed < 0.84) {
    // A snow-laden juniper with icicles.
    shade(0, 0, 18, 5);
    for (let k = 0; k < 3; k++) o((k - 1) * 9, -8 - (k % 2) * 4, 10, 8, '#2f4a46');
    for (let k = 0; k < 3; k++) o((k - 1) * 9, -13 - (k % 2) * 4, 9, 4, '#f2f8ff');
    for (let k = -1; k <= 1; k++) p('#cfefff', [k * 9 - 2, -5], [k * 9, 3], [k * 9 + 2, -5]);
  } else if (id === 'abyss' && seed < 0.97) {
    // Red frost-ferns curling up out of the snow.
    shade(0, 0, 16, 5);
    for (let k = -2; k <= 2; k++) {
      l('#5a1424', 2, [0, 0], [k * 6, -14 - Math.abs(k) * -2], [k * 9, -20 + Math.abs(k) * 4]);
      o(k * 9, -20 + Math.abs(k) * 4, 3, 3, k % 2 ? '#d43a5a' : '#f2f8ff');
    }
  } else if (id === 'glass' && seed < 0.97) {
    // A toppled stone drum with a band of old gold.
    shade(0, 0, 16, 5);
    o(0, -6, 13, 8, '#cdbb98');
    o(-3, -8, 7, 4, '#efe0bd');
    l('#ffd36a', 1.4, [-12, -3], [12, -3]);
  } else if (['pale', 'glass', 'abyss', 'cinder'].includes(id)) {
    const color = { pale: '#a0efff', glass: '#ffd997', abyss: '#fc5f80', cinder: '#ff6f21' }[id];
    shade(0, 0, 21, 6);
    for (let k = -1; k <= 1; k++) {
      const h = 12 + hash2(i + k, j) * 21;
      g.save();
      g.translate(k * 8, k * 2);
      g.rotate(k * 0.45);
      p('#192032', [-6, 0], [-5, -h * 0.7], [0, -h], [6, -h * 0.8], [6, -1]);
      p(color, [-5, -2], [-4, -h * 0.7], [0, -h], [2, -5]);
      p('#fffcd5', [0, -h], [-4, -h * 0.7], [0, -h * 0.48]);
      g.restore();
    }
    glow(0, -15, 38, color, 0.4 + 0.1 * Math.sin(3 * t + x));
  } else if (id === 'shadow' || id === 'march') {
    shade(0, 0, 19, 5);
    g.rotate(seed - 0.65);
    p('#272335', [-11, 1], [-8, -19], [-1, -24], [9, -17], [10, 1]);
    p('#746679', [-10, 0], [-7, -17], [-2, -22], [-1, -4]);
    l('#c8b693', 1, [-8, -18], [-2, -23], [9, -17]);
    glow(2, -12 + Math.sin(t * 2 + i) * 3, 7, '#8bd9f2');
  } else if (id === 'ashfall') {
    // Burnt grass and a lump of pumice, now and then an ember still alive in it.
    shade(0, 0, 15, 4);
    for (let k = -2; k <= 2; k++) l('#2a2224', 1.6, [k * 3, 2], [k * 5 + Math.sin(t + k) * 0.6, -9 - (k & 1) * 4]);
    o(8, 0, 5, 3, '#5c5456');
    o(7, -1, 3, 1.6, '#8a8284');
    if (seed > 0.72) glow(0, -6, 12, '#ff6a1f', 0.45 + 0.25 * Math.sin(t * 3 + x));
  } else if (id === 'cairn') {
    // A tuft of heather beside a small grey stone.
    shade(0, 0, 16, 4);
    o(-9, -1, 6, 4, '#6d6a70');
    o(-10, -2, 4, 2, '#a3a0a6');
    for (let k = 0; k < 7; k++) {
      const sway = Math.sin(t * 1.3 + k) * 1.2,
        tip = -7 - (k % 3) * 3;
      l('#3d4a2a', 1.6, [k * 3 - 4, 2], [k * 3 - 4 + sway, tip]);
      o(k * 3 - 4 + sway, tip - 1, 1.6, 2.4, k % 2 ? '#9b5bb0' : '#c27ad0');
    }
  } else if (id === 'glade') {
    // Young ferns unrolling, and sometimes a few pale toadstools.
    for (let k = -1; k <= 1; k++) {
      const h = 14 + hash2(i + k, j) * 8,
        sway = Math.sin(t * 1.1 + k + seed * 6) * 1.5;
      l('#2f5a26', 2, [k * 7, 2], [k * 9 + sway, -h]);
      for (let m = 1; m < 5; m++) {
        const fx = k * 7 + ((k * 2 + sway) * m) / 5,
          fy = (-h * m) / 5;
        l('#4e8a34', 1.6, [fx, fy], [fx - 5, fy + 3]);
        l('#4e8a34', 1.6, [fx, fy], [fx + 5, fy + 3]);
      }
    }
    if (seed > 0.8)
      for (let k = 0; k < 3; k++) {
        l('#e9dcc0', 1.6, [13 + k * 5, 2], [13 + k * 5, -3 - k]);
        o(13 + k * 5, -4 - k, 3, 1.8, '#f3ead6');
      }
  } else if (id === 'claw') {
    // A drift of fallen leaves.
    for (let k = 0; k < 6; k++)
      o((k - 2.5) * 5, hash2(i, k + j) * 13 - 6, 4, 2, ['#c4421c', '#e8742a', '#f2a33a'][k % 3], k * 0.9);
  } else if (id === 'spore' || id === 'forest') {
    const cap = id === 'spore' ? (pick < 0.75 ? '#82fff7' : '#cd89f6') : pick < 0.8 ? '#f5884b' : '#ffcf78';
    const count = 1 + Math.floor(hash2(i + 1, j - 1) * 4);
    for (let k = 0; k < count; k++) {
      const h = 7 + hash2(i - 27, j + k) * 15,
        dx = (k - count * 0.5) * 10,
        dy = hash2(k + j, i) * 9,
        lean = Math.sin(k * 3 + i) * 3;
      o(dx, dy + 1, 8, 3, '#0c102347');
      l('#debf93', 3, [dx, dy], [dx + lean, dy - h]);
      const u = dx + lean,
        v = dy - h;
      o(u, v, h * 0.61, h * 0.3, '#39223f');
      o(u, v - 3, h * 0.55, h * 0.3, cap);
      o(u - 1, v - 4, 2, 2, '#ffefcb');
      if (id === 'spore') glow(u, v - 4, h * 1.2, cap, 0.5);
    }
  } else {
    const blossoms = 2 + Math.floor(seed * 5);
    for (let h = 0; h < blossoms; h++) {
      const dx = (h - blossoms * 0.5) * 6,
        dy = hash2(i + h, j) * 8,
        top = dy - 8 - hash2(j + h, i) * 14;
      const v = Math.sin(t + dx * 0.03 + x) * 2 + Math.sin(h) * 4;
      l('#547737', 2, [dx, dy], [dx + v, top]);
      o(dx + v, top, 3.5, 2, h % 2 ? '#ffcc56' : pick < 0.78 ? '#fff0e6' : '#f2a0ca', v * 0.09);
      o(dx + v, top - 1, 1.5, 1.5, '#fff5bb');
    }
  }
}
// ---- The details as pictures. Drawn as shapes, the 160 details of a wide view were 3,800 fills and strokes a frame, a
// quarter of all the frame drew. Each kind of detail of a region now has two pictures on one sheet, painted the first
// time one is needed (a cell takes the look of the first cell of its kind that asked), and a detail is one copy. The
// kind is what `pick` and `seed` choose in paint(), so every kind is seen as often as before. The sheet is as fine as
// the screen (`fine`: pixels per map unit) and begun anew when the zoom or the quality changes that much, or when it is
// full. Only very close up (`sharp`) the details are few and are drawn as shapes, with their sway.
const REACH = 44, // a detail's box around its foot, in its own units: this far to each side,
  RISE = 72, // this far up
  DROP = 24, // and down
  SHEET = 2048,
  FINEST = 2.2; // beyond this many pixels per map unit a picture would take too much of the sheet
let atlas = null,
  used = 0,
  fine = 0, // pixels per map unit on the sheet
  tileW = 0,
  tileH = 0;
const tiles = new Map(), // a spot's `tile` (region id, kind and look) -> { u, v, moves }
  looks = new Map(); // `tile` -> the first spot that asked for it: they all look like that one, on every sheet
function lookOf(spot) {
  let look = looks.get(spot.tile);
  if (!look) looks.set(spot.tile, (look = spot));
  return look;
}
function restart(scale) {
  fine = scale;
  tileW = Math.ceil(2 * REACH * fine);
  tileH = Math.ceil((RISE + DROP) * fine);
  used = 0;
  tiles.clear();
  atlas?.getContext('2d').clearRect(0, 0, SHEET, SHEET);
}
function tileFor(spot) {
  const key = spot.tile;
  let tile = tiles.get(key);
  if (tile !== undefined) return tile;
  const across = Math.floor(SHEET / tileW);
  if (used >= across * Math.floor(SHEET / tileH)) return (restart(fine), null); // full: this one is shapes for a frame
  atlas ??= stillCanvas(SHEET, SHEET);
  tile = { u: (used % across) * tileW, v: Math.floor(used / across) * tileH, moves: undefined };
  used++;
  const sheet = atlas.getContext('2d');
  sheet.save();
  sheet.beginPath();
  sheet.rect(tile.u, tile.v, tileW, tileH);
  sheet.clip();
  sheet.setTransform(fine, 0, 0, fine, tile.u + REACH * fine, tile.v + RISE * fine);
  const { id, i, j, seed, pick, x } = lookOf(spot);
  onSurface(sheet, () => (tile.moves = paint(id, i, j, seed, pick, 0, x, true)));
  sheet.restore();
  tiles.set(key, tile);
  return tile;
}

// Some of the existing low-detail sites are patches of stone, saplings or fallen leaves instead of repeated rows.
const patchColors = {
  forest: ['#183539', '#80a95a'],
  plains: ['#405538', '#e6bb61'],
  glade: ['#18352c', '#71af42'],
  spore: ['#125061', '#65cca5'],
  shadow: ['#261739', '#aa56a9'],
  march: ['#272137', '#6da391'],
  glass: ['#8f5045', '#f7bd7a'],
  pale: ['#37556c', '#caedff'],
  abyss: ['#533049', '#e35779'],
  cinder: ['#402632', '#a94132'],
  ashfall: ['#49252a', '#c95c34'],
  cairn: ['#3e4655', '#b7959b'],
};
function patch(id, n, t, seed) {
  const [dark, light] = patchColors[id];
  if (n < 0.16) {
    shade(0, 1, 14, 4);
    for (let j = 0; j < 3; j++) {
      g.save();
      g.translate((j - 1) * 9, (j % 2) * 5);
      g.scale(0.86 + Math.cos(j + seed) * 0.29, 0.75 + 0.32 * Math.cos(n + j));
      p(dark, [-9, 1], [-5, -8], [3, -11], [10, -3], [7, 2], [-4, 4]);
      p(light, [-6, -4], [-4, -7], [4, -9], [1, -5]);
      g.restore();
    }
  } else if (n < 0.32) {
    for (let k = -2; k <= 2; k++) {
      const x = k * 10,
        y = Math.sin(seed * 20 + k) * 5;
      o(x, y, 6, 2, dark, k * 0.52);
      o(x - 1, y - 1, 4, 1.5, light, k * 0.52);
    }
  } else {
    shade(0, 1, 15, 4);
    for (let j = -2; j <= 2; j++) {
      const x = j * 7 + Math.sin(t * 1.7 + seed * 28) * 1.7,
        y = -14 - Math.cos(j + n) * 7;
      p(dark, [j * 2, 1], [x * 0.54 - 4, y * 0.46], [x, y], [x * 0.54 + 4, y * 0.42]);
      p(light, [j * 2, 0], [x * 0.54 - 3, y * 0.46], [x, y]);
    }
  }
}
