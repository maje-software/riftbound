// Continuous coastal colour atlas, lunar wavelets and nautical vignettes, anchored to the actual waterline.
import { hash2, terrainSmooth } from '../core/math.js';
import { sunlight } from '../world/day.js';
import { regionWeights, regions } from '../world/regions.js';
import { shoal } from '../world/continent.js';
import { coast } from '../world/tide.js';
import { onIsle } from '../world/relief.js';
import { frontSettings } from '../ui/frontierPanel.js';
import { cam, W, H, stillCanvas } from './canvas.js';
import { tinted } from './gradients.js';
import { plane, stroke, spot, box, gem } from './travertine.js';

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
  const g = el.getContext('2d'),
    img = g.createImageData(el.width, el.height);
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
  g.putImageData(img, 0, 0);
  return el;
}
export function oceanColour(g, x = cam.x, y = cam.y, w = W, h = H) {
  g.save();
  g.imageSmoothingEnabled = true;
  for (let i = Math.floor(x / cell); i <= (x + w) / cell; i++)
    for (let j = Math.floor(y / cell); j <= (y + h) / cell; j++) {
      const k = i + 4096 * j;
      let tile = tiles.get(k);
      if (!tile) {
        tile = tint(i, j);
        if (tiles.size >= 65) tiles.delete(tiles.keys().next().value);
        tiles.set(k, tile);
      }
      g.drawImage(tile, 1, 1, size, size, i * cell, j * cell, cell + 0.45, cell + 0.45);
    }
  g.restore();
}
const HALO = [
  [0, 'be'],
  [0.35, '69'],
  [1, '00'],
];
const glow = (g, x, y, r, c) => tinted(g, x, y, r, c, HALO);
function flame(g, x, y, r, t, a, b) {
  const k = Math.cos(t * 5 + x) * r * 0.57;
  glow(g, x, y - r * 0.6, r * 2, a);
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
function ghost(g, x, y, t, march) {
  const u = x + Math.sin(t + x) * 2;
  plane(g, '#315567', u - 5, y - 20, u + 7, y - 20, x + 10, y - 5, x - 8, y);
  spot(g, u, y - 26, 6, 7, '#c7edd1');
  box(g, u - 7, y - 28, 14, 3, '#1b2d37');
  box(g, u - 3, y - 27, 4, 1, '#96fbdd');
  if (march) {
    stroke(g, 2, '#8e7953', u + 10, y, u + 15, y - 46);
    gem(g, u + 15, y - 46, 3, 7, '#dbe6b4');
  } else glow(g, x, y - 20, 22, '#9d60ff');
}
function wreck(g, t, type) {
  const snow = type === 'pale',
    dead = type === 'march',
    dark = type === 'shadow';
  const trim = dead ? '#ad9560' : dark ? '#a99ada' : snow ? '#e2faff' : '#edb664';
  spot(g, 0, 7, 137, 22, '#070d2690');
  g.save();
  g.rotate((snow ? -0.085 : dead ? 0.12 : 0) + 0.024 * Math.sin(t * 2));
  const rock = Math.cos(t * 2) * 3;
  if (dark) glow(g, 0, -48, 148, '#6735ce');
  for (let i = 0; i < 2; i++) {
    const x = i ? 43 : -37,
      h = i ? 120 : 169;
    stroke(g, 3, '#231837', -127, rock - 43, x, rock - h, 119, rock - 59);
    stroke(g, 9, '#211b29', x, -17, x, -h - 12);
    stroke(g, 3, trim, x - 2, -21, x - 2, -h - 10);
    stroke(g, 6, '#453243', x - 44, -h + 22, x + 46, -h + 18);
    for (let j = 0; j < 8; j++) {
      if ((dead || snow || dark) && hash2(i, j) < 0.21) continue;
      const sail = (k, r) => [
        x - 41 + k * 10 + Math.sin(k * 0.36) * 5 + r * (12 + rock),
        -h + 22 + r * (h * 0.48 + hash2(k, i) * 17),
      ];
      plane(
        g,
        j % 4 === 0 ? trim : snow ? '#99b5d4' : dead ? '#435939' : dark ? '#4b3472' : '#e8823a',
        ...sail(j, 0),
        ...sail(j + 1, 0),
        ...sail(j + 1, 0.89),
        ...sail(j, 1),
      );
    }
    plane(g, trim, x, -h - 10, x + 44, -h - 10 + 3 * rock, x + 26, -h + 1, x + 43, -h + 8 + rock, x, -h + 5);
  }
  plane(g, '#171528', -136, -49, -70, -36, 54, -32, 89, -59, 126, -55, 99, -7, 78, 4, -91, 3, -119, -18);
  for (let i = 0; i < 4; i++)
    stroke(
      g,
      4,
      i === 1 ? trim : '#604652',
      -128 + i * 7,
      -44 + i * 9,
      -53,
      -31 + i * 9,
      72,
      -27 + i * 9,
      116 - i * 5,
      -42 + i * 9,
    );
  for (let i = -4; i <= 4; i++) spot(g, i * 22, -15, 5, 4, dead ? '#b2e08a' : dark ? '#ba99ff' : '#da9b68');
  for (let j = -2; j < 3; j++) {
    if (snow) spot(g, 39 * j, -38 - j * j * 3, 30, 9, '#daeaff');
    if (dark) {
      flame(g, 39 * j, -28, 18 + hash2(5, j) * 24, t, '#8533ec', '#dfa0ff');
      if (j % 2) ghost(g, 27 * j, -28, t, false);
    }
  }
  g.restore();
  for (let j = 0; j < 10; j++) {
    const x = 43 * Math.sin(j * 12.2 + t),
      v = j * 6 + 15;
    stroke(g, 3, trim + '52', x - 49, v, x + 42, v - 1);
  }
}
function iceberg(g, t, ice) {
  g.translate(0, 4 * Math.sin(t));
  spot(g, 0, 3, 98, 28, '#15295080');
  for (let i = -1; i <= 1; i++) {
    const x = i * 49,
      y = i * 8,
      h = 121 - i * i * 49;
    plane(g, ice ? '#488bc2' : '#803e89', x - 47, y + 8, x - 18, -h, x + 10, -h - 4, x + 49, y, x + 7, 24);
    plane(g, ice ? '#a7dbfe' : '#e19b82', x - 47, y + 8, x - 18, -h, x + 10, -h - 4, x - 2, 20);
    plane(
      g,
      ice ? '#f4fffd' : '#ffe6b3',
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
    );
    stroke(g, 2, '#305e88ac', x - 8, -h + 48, x - 12, -h + 60, x, -h + 65, x - 3, -h + 80);
  }
  stroke(g, 4, '#dcfbffab', -84, 22, -11, 29, 18, 25, 78, 17);
}
function medusa(g, t, seed) {
  const col = seed > 0.53 ? '#5dffde' : '#ed98ff';
  for (let i = 0; i < 5; i++) {
    const y = Math.sin(i * 31 + t) * 7 + (i - 2) * 20,
      x = 124 * hash2(i, seed) * 2 - 124;
    const r = 11 + hash2(i, 93) * 18;
    glow(g, x, y, r * 2.7, col);
    for (let j = 0; j < 6; j++) {
      g.beginPath();
      g.moveTo(x + j * 4 - 10, y);
      g.quadraticCurveTo(
        x + j * 4 - 21 + 10 * Math.cos(t * 2 + j),
        y + 26,
        x + j * 5 + 9 * Math.sin(t + j),
        y + 40 + 13 * Math.sin(j),
      );
      g.lineWidth = 1.5;
      g.strokeStyle = col + 'a3';
      g.stroke();
    }
    spot(g, x, y, r, 7, '#2e2a55');
    g.beginPath();
    g.ellipse(x, y, r, r * 0.81, 0, Math.PI, 2 * Math.PI);
    g.fillStyle = col;
    g.fill();
    spot(g, x - r * 0.3, y - r * 0.42, r * 0.33, r * 0.13, '#e7ffff');
  }
}
function firebed(g, t) {
  for (let k = -3; k <= 3; k++) {
    const x = k * 24,
      y = 12 * Math.cos(k * 9.4),
      r = 20 + 12 * hash2(k, 2);
    glow(g, x, y, 56, '#f34a17');
    plane(g, '#312231', x - r, y, x - 12, y - r, x + 16, y - r * 0.89, x + r, y, x - 7, y + 16);
    stroke(g, 3, '#ff9237', x - 12, y - r, x - 2, y - 8, x - 7, y + 3, x + 3, y + 10);
    if (k % 2 === 0) flame(g, x, y - 19, r * 0.7, t, '#ff4422', '#ffd644');
  }
  for (let j = 0; j < 27; j++) {
    const age = (j * 0.259 + t * 0.48) % 1,
      x = 172 * (hash2(j, 5) - 0.5) + age * 34;
    spot(g, x, 8 - 95 * age, 8 + 30 * age, 11 + 14 * age, 'rgba(240,224,221,' + (1 - age) * 0.32 + ')');
    spot(g, x - 22, 22 - 106 * age, 2, 2, '#ffc568');
  }
}
function wreckage(g, t, dead) {
  for (let j = -5; j < 6; j++) {
    const x = j * 17,
      y = j * 3;
    if (dead && j === 2) continue;
    plane(g, '#493232', x - 7, y - 5, x + 11, y - 5, x + 10, y + 30, x - 5, y + 27);
    plane(g, dead ? '#61574c' : '#a37452', x - 8, y - 10, x + 7, y - 7, x + 10, y + 22, x - 4, y + 21);
    if (j % 3 === 0) {
      stroke(g, 7, '#362635', x - 6, y + 31, x - 6, y - 23);
      spot(g, x - 6, y - 23, 4, 2, '#c3a468');
    }
  }
  if (dead) {
    for (let i = 0; i < 8; i++) ghost(g, (i - 4) * 24, 60 + Math.sin(i) * 12, t, true);
    return;
  }
  // One lashed fishing stage, with a single canvas shelter and a drying net.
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
  for (const x of [28, 51, 62]) spot(g, x, -9 + Math.sin(x + t) * 2, 5, 2, '#b6e1dc');
  for (let k = 0; k < 4; k++) stroke(g, 1.4, '#b6efe480', -75 + k * 40, 39 + k * 4, -60 + k * 40, 38 + k * 4);
}
function seaLife(g, t) {
  const v = (t * 0.24) % 1;
  spot(g, 0, 5, 61, 13, '#1a37598a');
  g.translate(64 * v - 32, -48 * Math.sin(v * 3.14));
  g.rotate(2 * v - 0.9);
  plane(g, '#68afc4', -27, -8, -21, 1, -24, 9, 0, 0);
  spot(g, 0, 0, 18, 7, '#63c6cd');
  spot(g, 1, -1, 16, 3, '#a4fff1');
  spot(g, 10, -2, 2, 2, '#172434');
}
// Seven wavelets that catch the light, added to the current path; glint() paints all of a path at once.
function wavelets(g, x, y, t, s) {
  for (let k = 0; k < 7; k++) {
    const u = x + Math.cos(t * 1.9 + k * 8) * 12 + 5 * k,
      v = y + k * 7 + Math.sin(t * 2 + k) * 1.8;
    const w = (2 + 14 * hash2(k, s)) * Math.sin(k * 0.43 + 0.26);
    g.moveTo(u - w, v);
    g.lineTo(u + w, v - 1);
  }
}
function glint(g) {
  g.lineWidth = 1.6;
  g.strokeStyle = sunlight() > 0.4 ? '#ffeab296' : '#bcdeffab';
  g.stroke();
}
export function maritime(g, near, t) {
  const low = frontSettings.quality === 'low';
  for (const chunk of near)
    for (const p of chunk.shore) {
      const { x, y, angle, v, seed } = p;
      if (x < cam.x - 390 || y < cam.y - 290 || x > cam.x + W + 390 || y > cam.y + H + 410) continue;
      const d = 95 + seed * 124,
        u = x + Math.sin(angle) * d,
        b = y - Math.cos(angle) * d;
      if (!(p.open ??= shoal(u, b) <= -50 && !onIsle(u, b))) continue;
      const zone = (p.zone ??= regions[regionWeights(x, y).reduce((best, w, i, a) => (w > a[best] ? i : best), 0)].id);
      if (!low && v > 0.81) {
        g.beginPath();
        wavelets(g, u, b, t + x * 0.04, v);
        glint(g);
      }
      if (!low && ['pale', 'shadow', 'abyss', 'march'].includes(zone) && seed > 0.54) {
        const cx = u + Math.sin(t * 0.31 + x) * 53,
          cy = b + Math.sin(t * 0.2 + y) * 12;
        g.save();
        g.translate(cx, cy);
        g.scale(1, 0.31);
        g.globalAlpha = 0.24;
        glow(g, 0, 0, 130, zone === 'shadow' ? '#8952cd' : '#d8f6ff');
        g.restore();
      }
      if ((zone === 'cinder' || zone === 'ashfall') && v > 0.79) {
        g.save();
        g.translate(x, y);
        g.rotate(angle);
        g.lineCap = g.lineJoin = 'round';
        for (const [colour, w] of [
          ['#331f2c', 24],
          ['#732d34', 18],
          ['#f95223', 12],
          ['#ffcd50', 4],
        ]) {
          g.strokeStyle = colour;
          g.lineWidth = w;
          g.beginPath();
          g.moveTo(0, 10);
          g.bezierCurveTo(-34, -d * 0.21, 26, -d * 0.32, 4, -d * 0.52);
          g.quadraticCurveTo(-21, -d * 0.73, 0, -d);
          g.stroke();
        }
        for (let k = 0; k < 9; k++) {
          const h = (k * 0.24 + t * 0.4) % 1;
          const dx = Math.sin(k * 2.42) * 20;
          spot(g, dx, -d + 3, 20, 9, '#fe74274b');
          spot(g, dx + 9 * Math.cos(k), -d - 31 * h, 23 * h, 27 * h, 'rgba(241,217,192,' + 0.38 * (1 - h) + ')');
        }
        g.restore();
      }
      if (zone === 'spore' && !low) {
        const h = (t * 0.23 + v) % 1;
        glow(g, u, b - h * 81, 7, '#57ffce');
        spot(g, u, b - h * 81, 1.6, 1.6, '#93ffff');
      }
      if (!p.scene || shoal(u, b) > -100 || onIsle(u, b, -193)) continue;
      g.save();
      g.translate(u, b + Math.sin(t * 1.6 + v * 7) * 3);
      g.scale(0.8 + 0.36 * v, 0.8 + 0.36 * v);
      if (zone === 'march') seed > 0.5 ? wreck(g, t, 'march') : wreckage(g, t, true);
      else if (zone === 'shadow') wreck(g, t, 'shadow');
      else if (zone === 'spore') medusa(g, t, seed);
      else if (zone === 'pale' && seed < 0.31) wreck(g, t, 'pale');
      else if (['abyss', 'pale', 'cairn', 'glass'].includes(zone)) iceberg(g, t, zone !== 'glass');
      else if (zone === 'cinder' || zone === 'ashfall') firebed(g, t);
      else if (seed > 0.57) wreckage(g, t, false);
      else if (seed > 0.27) wreck(g, t, 'isle');
      else seaLife(g, t + x);
      g.restore();
    }
}
// Fixed ocean cells, outside the beaches, also give Vesperra its own night flotilla.
export function islandWater(g, t) {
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
      if (!low) wavelets(g, x, y, t * 1.4 + s * 7, s);
      if (s > 0.91 && !coast(x, y, -260)) scenes.push([x, y, s, i]);
    }
  glint(g);
  for (const [x, y, s, i] of scenes) {
    g.save();
    g.translate(x, y);
    g.scale(0.56, 0.56);
    if (s > 0.98) wreck(g, t, 'isle');
    else if (night) medusa(g, t, s);
    else seaLife(g, t + i);
    g.restore();
  }
}
