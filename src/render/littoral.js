// Continuous coastal colour atlas, lunar wavelets and nautical vignettes, anchored to the actual waterline.
import { hash2, terrainSmooth } from '../core/math.js';
import { sunlight } from '../world/day.js';
import { regionWeights, regions } from '../world/regions.js';
import { shoal } from '../world/continent.js';
import { coast } from '../world/tide.js';
import { onIsle } from '../world/relief.js';
import { seaSchools } from './seaLife.js';
import { ctx as g, cam, W, H, stillCanvas } from './canvas.js';
import { still } from './battlePaint.js';
import { tinted } from './gradients.js';
import { plane, stroke, spot, box, gem } from './travertine.js';
import { frontSettings } from '../save/settings.js';

const tones = [
  ['083950', '249a99', '78dfbb', 'ecce91'],
  ['082e45', '1d786d', '68c68c', 'ac9360'],
  ['261938', '5f4b87', 'c2a9ec', 'ccadbf'],
  ['100e28', '311c56', '8153b6', '362448'],
  ['16395e', '4088b0', 'a0edf0', 'e1f5ff'],
  ['051d36', '11525c', '18ddbc', '25746e'],
  ['182441', '5f4b86', 'ec986c', 'ca8564'],
  ['20172c', '4b283f', 'ed5c34', '372731'],
  ['0c202d', '224045', '78a56b', '696449'],
  ['12344f', '147f98', '74e3c9', 'f3d381'],
  ['301e33', '613133', 'd18848', '704449'],
  ['172d42', '355f72', '9db1ad', '88736d'],
  ['162e4b', '126b78', '72cb97', '9db969'],
  ['183056', '485b82', 'db9271', 'd39853'],
].map((row) => row.map((hex) => [0, 2, 4].map((k) => parseInt(hex.slice(k, k + 2), 16))));
const tiles = new Map();
const cell = 512,
  size = 32;
function tint(i, j) {
  const el = stillCanvas(size + 2, size + 2);
  const pen = el.getContext('2d'),
    img = pen.createImageData(el.width, el.height);
  for (let v = -1, n = 0; v <= size; v++)
    for (let u = -1; u <= size; u++, n += 4) {
      const x = i * cell + (u + 0.5) * 16,
        y = j * cell + (v + 0.5) * 16,
        d = -shoal(x, y);
      const w = regionWeights(x, y),
        idx = d < 0 ? 3 : d < 96 ? 2 : d < 380 ? 1 : 0;
      const mix = idx === 3 ? 0 : idx === 2 ? terrainSmooth(0, 96, d) : idx === 1 ? terrainSmooth(96, 380, d) : 0;
      const rgb = [0, 0, 0];
      for (let k = 0; k < w.length; k++)
        if (w[k] > 0.0001) {
          const a = tones[k][idx],
            b = tones[k][Math.max(0, idx - 1)];
          for (let c = 0; c < 3; c++) rgb[c] += w[k] * (a[c] + mix * (b[c] - a[c]));
        }
      for (let c = 0; c < 3; c++) img.data[n + c] = rgb[c];
      img.data[n + 3] = d < 0 ? (1 - terrainSmooth(41, 99, -d)) * 188 : 208 + 30 * terrainSmooth(0, 310, d);
    }
  pen.putImageData(img, 0, 0);
  return el;
}
export function oceanColour(x = cam.x, y = cam.y, w = W, h = H, to = g) {
  const i0 = Math.floor(x / cell),
    i1 = Math.floor((x + w) / cell),
    j0 = Math.floor(y / cell),
    j1 = Math.floor((y + h) / cell),
    room = Math.max(65, 1.5 * (i1 - i0 + 1) * (j1 - j0 + 1)); // a view must fit in, or each frame paints it anew
  to.save();
  to.imageSmoothingEnabled = true;
  for (let i = i0; i <= i1; i++)
    for (let j = j0; j <= j1; j++) {
      const k = i + 4096 * j;
      let tile = tiles.get(k);
      if (!tile) {
        tile = tint(i, j);
        while (tiles.size >= room) tiles.delete(tiles.keys().next().value);
      } else tiles.delete(k); // moves to the end: the oldest is the one not seen for longest
      tiles.set(k, tile);
      to.drawImage(tile, 1, 1, size, size, i * cell, j * cell, cell + 0.45, cell + 0.45);
    }
  to.restore();
}
const HALO = [
  [0, 'be'],
  [0.35, '69'],
  [1, '00'],
];
const glow = (x, y, r, c) => tinted(g, x, y, r, c, HALO);
// Everything below lies around (0, 0). What stands still or only rocks as a whole is a picture (still() in
// render/battlePaint.js); sails, tentacles, flames and foam are drawn live, one path to a colour.
function flame(x, y, r, t, a, b) {
  const k = Math.cos(t * 5 + x) * r * 0.57;
  glow(x, y - r * 0.6, r * 2, a);
  for (let j = 0; j < 2; j++) {
    const u = r * (j ? 0.65 : 1);
    g.beginPath();
    g.moveTo(x, y);
    g.bezierCurveTo(x - u, y - u * 0.4, x + k * 0.45, y - u * 0.9, x + k - u * 0.25, y - u * 1.89);
    g.bezierCurveTo(x + u * 0.47 + k, y - u, x + u, y - u * 0.22, x, y);
    g.fillStyle = j ? b : a;
    g.fill();
  }
}
// It sways with its feet in place.
function ghost(x, y, t, march) {
  g.save();
  g.translate(x, y);
  g.transform(1, 0, -Math.sin(t + x) * 0.077, 1, 0, 0);
  still('sea ghost ' + march, 60, 66, 58, () => {
    plane(g, '#315567', -5, -20, 7, -20, 10, -5, -8, 0);
    spot(g, 0, -26, 6, 7, '#c7edd1');
    box(g, -7, -28, 14, 3, '#1b2d37');
    box(g, -3, -27, 4, 1, '#96fbdd');
    if (march) {
      stroke(g, 2, '#8e7953', 10, 0, 15, -46);
      gem(g, 15, -46, 3, 7, '#dbe6b4');
    } else glow(0, -20, 22, '#9d60ff');
  });
  g.restore();
}
// A whole ship off the isles, and three wrecks: under snow, of the Deathless March, and burning in the Shadow. lists: how
// far each leans.
const SHIPS = {
    isle: { trim: '#edb664', cloth: '#e8823a', ports: '#da9b68', lists: 0 },
    pale: { trim: '#e2faff', cloth: '#99b5d4', ports: '#da9b68', lists: -0.085 },
    march: { trim: '#ad9560', cloth: '#435939', ports: '#b2e08a', lists: 0.12 },
    shadow: { trim: '#a99ada', cloth: '#4b3472', ports: '#ba99ff', lists: 0 },
  },
  MASTS = [
    [-37, 169],
    [43, 120],
  ]; // where each stands, and how high
function rigging({ trim }) {
  for (const [x, h] of MASTS) {
    stroke(g, 3, '#231837', -127, -43, x, -h, 119, -59);
    stroke(g, 9, '#211b29', x, -17, x, -h - 12);
    stroke(g, 3, trim, x - 2, -21, x - 2, -h - 10);
    stroke(g, 6, '#453243', x - 44, -h + 22, x + 46, -h + 18);
  }
}
function shipHull({ trim, ports }, snow) {
  plane(g, '#171528', -136, -49, -70, -36, 54, -32, 89, -59, 126, -55, 99, -7, 78, 4, -91, 3, -119, -18);
  for (let i = 0; i < 4; i++) {
    const y = i * 9;
    stroke(g, 4, i === 1 ? trim : '#604652', -128 + i * 7, y - 44, -53, y - 31, 72, y - 27, 116 - i * 5, y - 42);
  }
  for (let i = -4; i <= 4; i++) spot(g, i * 22, -15, 5, 4, ports);
  if (snow) for (let j = -2; j < 3; j++) spot(g, 39 * j, -38 - j * j * 3, 30, 9, '#daeaff');
}
function ship(t, type) {
  const look = SHIPS[type],
    dark = type === 'shadow',
    rock = Math.cos(t * 2) * 3;
  spot(g, 0, 7, 137, 22, '#070d2690');
  g.save();
  g.rotate(look.lists + 0.024 * Math.sin(t * 2));
  if (dark) glow(0, -48, 148, '#6735ce');
  still('ship rigging ' + type, 290, 200, 190, () => rigging(look));
  // Each sail hangs in eight strips, every fourth in the colour of the trim. A wreck has lost some of them.
  for (const striped of [false, true]) {
    g.beginPath();
    MASTS.forEach(([x, h], i) => {
      const at = (k, r) =>
        g.lineTo(x - 41 + k * 10 + Math.sin(k * 0.36) * 5 + r * (12 + rock), -h + 22 + r * (h * 0.48 + hash2(k, i) * 17));
      for (let j = 0; j < 8; j++) {
        if ((j % 4 === 0) !== striped || (type !== 'isle' && hash2(i, j) < 0.21)) continue;
        g.moveTo(x - 41 + j * 10 + Math.sin(j * 0.36) * 5, -h + 22);
        at(j + 1, 0);
        at(j + 1, 0.89);
        at(j, 1);
        g.closePath();
      }
      if (!striped) return;
      // The pennant.
      g.moveTo(x, -h - 10);
      g.lineTo(x + 44, -h - 10 + 3 * rock);
      g.lineTo(x + 26, -h + 1);
      g.lineTo(x + 43, -h + 8 + rock);
      g.lineTo(x, -h + 5);
      g.closePath();
    });
    g.fillStyle = striped ? look.trim : look.cloth;
    g.fill();
  }
  still('ship hull ' + type, 290, 100, 80, () => shipHull(look, type === 'pale'));
  if (dark)
    for (let j = -2; j < 3; j++) {
      flame(39 * j, -28, 18 + hash2(5, j) * 24, t, '#8533ec', '#dfa0ff');
      if (j % 2) ghost(27 * j, -28, t, false);
    }
  g.restore();
  // Her wake.
  g.beginPath();
  for (let j = 0; j < 10; j++) {
    const x = 43 * Math.sin(j * 12.2 + t),
      y = j * 6 + 15;
    g.moveTo(x - 49, y);
    g.lineTo(x + 42, y - 1);
  }
  g.lineWidth = 3;
  g.strokeStyle = look.trim + '52';
  g.stroke();
}
function iceberg(t, ice) {
  g.translate(0, 4 * Math.sin(t));
  still('iceberg ' + ice, 230, 190, 140, () => {
    spot(g, 0, 3, 98, 28, '#15295080');
    for (let i = -1; i <= 1; i++) {
      const x = i * 49,
        y = i * 8,
        h = 121 - i * i * 49;
      plane(g, ice ? '#488bc2' : '#803e89', x - 47, y + 8, x - 18, -h, x + 10, -h - 4, x + 49, y, x + 7, 24);
      plane(g, ice ? '#a7dbfe' : '#e19b82', x - 47, y + 8, x - 18, -h, x + 10, -h - 4, x - 2, 20);
      const cap = [
        x - 39,
        -h + 41,
        x - 18,
        -h - 7,
        x + 11,
        -h - 9,
        x + 28,
        -h + 37,
        x + 7,
        -h + 21,
        x - 8,
        -h + 45,
        x - 17,
        -h + 23,
      ];
      plane(g, ice ? '#f4fffd' : '#ffe6b3', ...cap);
      stroke(g, 2, '#305e88ac', x - 8, -h + 48, x - 12, -h + 60, x, -h + 65, x - 3, -h + 80);
    }
    stroke(g, 4, '#dcfbffab', -84, 22, -11, 29, 18, 25, 78, 17);
  });
}
// A shoal of five jellyfish.
function medusa(t, seed) {
  const col = seed > 0.53 ? '#5dffde' : '#ed98ff',
    jellies = [];
  for (let i = 0; i < 5; i++) {
    const x = 248 * hash2(i, seed) - 124,
      y = Math.sin(i * 31 + t) * 7 + (i - 2) * 20,
      r = 11 + hash2(i, 93) * 18;
    glow(x, y, r * 2.7, col);
    jellies.push([x, y, r]);
  }
  g.beginPath();
  for (const [x, y] of jellies)
    for (let j = 0; j < 6; j++) {
      g.moveTo(x + j * 4 - 10, y);
      g.quadraticCurveTo(
        x + j * 4 - 21 + 10 * Math.cos(t * 2 + j),
        y + 26,
        x + j * 5 + 9 * Math.sin(t + j),
        y + 40 + 13 * Math.sin(j),
      );
    }
  g.lineWidth = 1.5;
  g.strokeStyle = col + 'a3';
  g.stroke();
  for (const [x, y, r] of jellies) {
    spot(g, x, y, r, 7, '#2e2a55');
    g.beginPath();
    g.ellipse(x, y, r, r * 0.81, 0, Math.PI, 2 * Math.PI);
    g.fillStyle = col;
    g.fill();
    spot(g, x - r * 0.3, y - r * 0.42, r * 0.33, r * 0.13, '#e7ffff');
  }
}
// Smoke that rises, spreads and thins: age from 0 to 1.
function puff(x, y, w, h, colour, alpha) {
  g.globalAlpha = alpha;
  spot(g, x, y, w, h, colour);
}
function firebed(t) {
  const rocks = [-3, -2, -1, 0, 1, 2, 3].map((k) => [k * 24, 12 * Math.cos(k * 9.4), 20 + 12 * hash2(k, 2)]);
  still('firebed', 270, 140, 70, () => {
    for (const [x, y, r] of rocks) {
      glow(x, y, 56, '#f34a17');
      plane(g, '#312231', x - r, y, x - 12, y - r, x + 16, y - r * 0.89, x + r, y, x - 7, y + 16);
      stroke(g, 3, '#ff9237', x - 12, y - r, x - 2, y - 8, x - 7, y + 3, x + 3, y + 10);
    }
  });
  for (const [x, y, r] of [rocks[1], rocks[3], rocks[5]]) flame(x, y - 19, r * 0.7, t, '#ff4422', '#ffd644');
  const sparks = new Path2D();
  for (let j = 0; j < 27; j++) {
    const age = (j * 0.259 + t * 0.48) % 1,
      x = 172 * (hash2(j, 5) - 0.5) + age * 34;
    puff(x, 8 - 95 * age, 8 + 30 * age, 11 + 14 * age, '#f0e0dd', (1 - age) * 0.32);
    sparks.rect(x - 23.7, 20.3 - 106 * age, 3.4, 3.4);
  }
  g.globalAlpha = 1;
  g.fillStyle = '#ffc568';
  g.fill(sparks);
}
// The planks of a stage or of a hull that broke. gap: one of them is missing.
function planks(top, gap) {
  for (let j = -5; j < 6; j++) {
    const x = j * 17,
      y = j * 3;
    if (gap && j === 2) continue;
    plane(g, '#493232', x - 7, y - 5, x + 11, y - 5, x + 10, y + 30, x - 5, y + 27);
    plane(g, top, x - 8, y - 10, x + 7, y - 7, x + 10, y + 22, x - 4, y + 21);
    if (j % 3 === 0) {
      stroke(g, 7, '#362635', x - 6, y + 31, x - 6, y - 23);
      spot(g, x - 6, y - 23, 4, 2, '#c3a468');
    }
  }
}
// The dead of the March who wade ashore from their broken ship.
function landing(t) {
  still('broken hull', 216, 116, 54, () => planks('#61574c', true));
  for (let i = 0; i < 8; i++) ghost((i - 4) * 24, 60 + Math.sin(i) * 12, t, true);
}
// One lashed fishing stage, with a single canvas shelter and a drying net.
function fishingStage(t) {
  still('fishing stage', 216, 140, 80, () => {
    planks('#a37452', false);
    stroke(g, 5, '#503039', -83, 23, 84, 47);
    stroke(g, 2, '#e8bc72', -83, 20, 84, 44);
    box(g, -69, -31, 64, 34, '#503039');
    box(g, -65, -26, 56, 29, '#9d643c');
    for (let k = 0; k < 5; k++) stroke(g, 2, '#684437', -65 + k * 12, -28, -65 + k * 12, 3);
    box(g, -42, -22, 19, 26, '#2f2533');
    box(g, -59, -19, 10, 11, '#ffce61');
    plane(g, '#1f2131', -79, -22, -52, -64, -13, -59, 7, -23, -37, -18);
    plane(g, '#23606d', -74, -25, -52, -61, -11, -55, 0, -25, -37, -22);
    for (let k = 0; k < 4; k++) stroke(g, 2, '#71a598', -51 + k * 10, -58 + k * 1.2, -68 + k * 18, -25);
    stroke(g, 3, '#f8c673', -74, -23, -39, -19, 1, -23);
    for (const x of [18, 74]) stroke(g, 5, '#462d31', x, 14, x, -28);
    for (let i = 0; i < 7; i++) stroke(g, 1.2, '#f6dfb9aa', 18 + i * 8, -19, Math.min(74, 26 + i * 8), 5);
    for (let i = 0; i < 5; i++) stroke(g, 1.2, '#ddc592', 18, -22 + i * 5, 46, -16 + i * 5, 74, -22 + i * 5);
    for (let k = 0; k < 4; k++) stroke(g, 1.4, '#b6efe480', -75 + k * 40, 39 + k * 4, -60 + k * 40, 38 + k * 4);
  });
  for (const x of [28, 51, 62]) spot(g, x, -9 + Math.sin(x + t) * 2, 5, 2, '#b6e1dc');
}
// A fish that leaps out of the water.
function leaper(t) {
  const v = (t * 0.24) % 1;
  spot(g, 0, 5, 61, 13, '#1a37598a');
  g.translate(64 * v - 32, -48 * Math.sin(v * 3.14));
  g.rotate(2 * v - 0.9);
  still('leaping fish', 60, 24, 11, () => {
    plane(g, '#68afc4', -27, -8, -21, 1, -24, 9, 0, 0);
    spot(g, 0, 0, 18, 7, '#63c6cd');
    spot(g, 1, -1, 16, 3, '#a4fff1');
    spot(g, 10, -2, 2, 2, '#172434');
  });
}
// Seven wavelets that catch the light, added to the current path; glint() paints all of a path at once.
function wavelets(x, y, t, s) {
  for (let k = 0; k < 7; k++) {
    const u = x + Math.cos(t * 1.9 + k * 8) * 12 + 5 * k,
      v = y + k * 7 + Math.sin(t * 2 + k) * 1.8;
    const w = (2 + 14 * hash2(k, s)) * Math.sin(k * 0.43 + 0.26);
    g.moveTo(u - w, v);
    g.lineTo(u + w, v - 1);
  }
}
function glint() {
  g.lineWidth = 1.6;
  g.strokeStyle = sunlight() > 0.4 ? '#ffeab296' : '#bcdeffab';
  g.stroke();
}
// What lies off a point of the shore, d away at (u, b): the region it belongs to, and whether there is room for a scene.
// null: land is near. None of it changes.
function offing({ x, y, angle, seed }) {
  const d = 95 + seed * 124,
    u = x + Math.sin(angle) * d,
    b = y - Math.cos(angle) * d,
    depth = shoal(u, b);
  if (depth > -50 || onIsle(u, b)) return null;
  const w = regionWeights(x, y);
  return { d, u, b, zone: regions[w.indexOf(Math.max(...w))].id, deep: depth <= -100 && !onIsle(u, b, -193) };
}
const HOT = ['cinder', 'ashfall'],
  MISTY = ['pale', 'shadow', 'abyss', 'march'],
  LAVA = [
    ['#331f2c', 24],
    ['#732d34', 18],
    ['#f95223', 12],
    ['#ffcd50', 4],
  ];
// The stream of lava from a point of the shore into the sea.
function stream({ x, y, angle }, d) {
  const c = Math.cos(angle),
    s = Math.sin(angle),
    at = (u, v) => [x + u * c - v * s, y + u * s + v * c];
  const path = new Path2D();
  path.moveTo(...at(0, 10));
  path.bezierCurveTo(...at(-34, -d * 0.21), ...at(26, -d * 0.32), ...at(4, -d * 0.52));
  path.quadraticCurveTo(...at(-21, -d * 0.73), ...at(0, -d));
  return path;
}
function scene(sea, seed, x, t) {
  const { zone } = sea;
  if (zone === 'march') {
    if (seed > 0.5) ship(t, 'march');
    else landing(t);
  } else if (zone === 'shadow') ship(t, 'shadow');
  else if (zone === 'spore') medusa(t, seed);
  else if (zone === 'pale' && seed < 0.31) ship(t, 'pale');
  else if (['abyss', 'pale', 'cairn', 'glass'].includes(zone)) iceberg(t, zone !== 'glass');
  else if (HOT.includes(zone)) firebed(t);
  else if (seed > 0.57) fishingStage(t);
  else if (seed > 0.27) ship(t, 'isle');
  else leaper(t + x);
}
export function maritime(near, t) {
  const low = frontSettings.quality === 'low',
    shown = [];
  for (const chunk of near)
    for (const p of chunk.shore) {
      if (p.x < cam.x - 390 || p.y < cam.y - 290 || p.x > cam.x + W + 390 || p.y > cam.y + H + 410) continue;
      if (p.sea === undefined) p.sea = offing(p);
      if (p.sea) shown.push(p);
    }
  if (!low) {
    g.beginPath();
    for (const { x, v, sea } of shown) if (v > 0.81) wavelets(sea.u, sea.b, t + x * 0.04, v);
    glint();
    for (const { x, y, seed, sea } of shown)
      if (seed > 0.54 && MISTY.includes(sea.zone)) {
        g.save();
        g.translate(sea.u + Math.sin(t * 0.31 + x) * 53, sea.b + Math.sin(t * 0.2 + y) * 12);
        g.scale(1, 0.31);
        g.globalAlpha = 0.24;
        glow(0, 0, 130, sea.zone === 'shadow' ? '#8952cd' : '#d8f6ff');
        g.restore();
      }
  }
  const streams = shown.filter((p) => p.v > 0.79 && HOT.includes(p.sea.zone));
  if (streams.length) {
    const all = new Path2D();
    for (const p of streams) all.addPath((p.stream ??= stream(p, p.sea.d)));
    g.save();
    g.lineCap = g.lineJoin = 'round';
    for (const [colour, w] of LAVA) {
      g.strokeStyle = colour;
      g.lineWidth = w;
      g.stroke(all);
    }
    g.restore();
    // Where they meet the water it glows and steams.
    for (const { x, y, angle, sea } of streams) {
      g.save();
      g.translate(x, y);
      g.rotate(angle);
      g.translate(0, -sea.d);
      still('lava mouth', 88, 28, 12, () => {
        for (let k = 0; k < 9; k++) spot(g, Math.sin(k * 2.42) * 20, 3, 20, 9, '#fe74274b');
      });
      for (let k = 0; k < 9; k++) {
        const h = (k * 0.24 + t * 0.4) % 1;
        puff(Math.sin(k * 2.42) * 20 + 9 * Math.cos(k), -31 * h, 23 * h, 27 * h, '#f1d9c0', 0.38 * (1 - h));
      }
      g.restore();
    }
  }
  for (const { x, v, seed, sea, scene: hasScene } of shown) {
    const { u, b, zone, deep } = sea;
    if (zone === 'spore' && !low) {
      const h = (t * 0.23 + v) % 1;
      glow(u, b - h * 81, 7, '#57ffce');
      spot(g, u, b - h * 81, 1.6, 1.6, '#93ffff');
    }
    if (!hasScene || !deep) continue;
    g.save();
    g.translate(u, b + Math.sin(t * 1.6 + v * 7) * 3);
    g.scale(0.8 + 0.36 * v, 0.8 + 0.36 * v);
    scene(sea, seed, x, t);
    g.restore();
  }
}
// Fixed ocean cells, outside the beaches, also give Vesperra its own night flotilla.
export function islandWater(t) {
  seaSchools(g, cam.x, cam.y, W, H, t, (x, y) => !!coast(x, y, -250));
  const night = sunlight() < 0.5,
    low = frontSettings.quality === 'low',
    scenes = [];
  g.beginPath();
  for (let i = (cam.x - 220) >> 7; i <= (cam.x + W + 220) >> 7; i++)
    for (let j = (cam.y - 100) >> 7; j <= (cam.y + H + 220) >> 7; j++) {
      const s = hash2(i, j),
        x = i * 128 + s * 100,
        y = j * 128 + hash2(j, i + 24) * 100;
      if (coast(x, y, -100)) continue;
      if (!low) wavelets(x, y, t * 1.4 + s * 7, s);
      if (s > 0.91 && !coast(x, y, -260)) scenes.push([x, y, s, i]);
    }
  glint();
  for (const [x, y, s, i] of scenes) {
    g.save();
    g.translate(x, y);
    g.scale(0.56, 0.56);
    if (s > 0.98) ship(t, 'isle');
    else if (night) medusa(t, s);
    else leaper(t + i);
    g.restore();
  }
}
