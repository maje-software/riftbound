// Native-resolution soil, plant communities and old causeways shared by the terrain worker and synchronous painter.
import { terrainHash as hash, terrainNoise as noise, terrainSmooth as fade } from '../core/math.js';
import { regionAt, regionWarp, crossWarp } from '../world/regions.js';
import { roads, onRoad } from '../world/city.js';
import { inWater } from '../world/rivers.js';
import { glassBorder, SOUTHLANDS } from '../core/constants.js';

const { min, max, sin, cos, floor, PI } = Math;
const tau = 2 * PI;
function stream(x, y, seed) {
  let n = (hash(x, y, seed) * 4294967295) | 0;
  return () => ((n = (Math.imul(1664525, n) + 1013904223) | 0) >>> 0) / 4294967296;
}
// Humus and light washes, stem, leaf midtone, tip, flower, local paving stone palette.
const warm = ['#81705d', '#887662', '#857566', '#776453', '#978571', '#7e746b'];
const frost = ['#57626d', '#5e6e7c', '#536574', '#667783', '#697382', '#596272'];
const basalt = ['#50474b', '#55494d', '#625050', '#655454', '#685756', '#514751'];
const porphyry = ['#49425c', '#534963', '#544b5e', '#4f4758', '#68586b', '#534962'];
const moss = ['#575c55', '#615e52', '#666654', '#706d5a', '#746d61', '#686357'];
// prettier-ignore
const paint = {
  plains: ['#303d21','#dfb765','#304735','#748842','#bfbe69','#f4dfac',warm],
  forest: ['#10232a','#668651','#153c35','#39664b','#83995d','#dda26d',moss],
  glade: ['#191911','#8ead57','#172c1d','#44653c','#95ac56','#f7eb9e',moss],
  isle: ['#3b4f34','#e1d396','#325936','#679043','#c6cd80','#ffefa2',warm],
  cairn: ['#2b222d','#b39687','#2e3827','#65714c','#989252','#c687b8',moss],
  claw: ['#5d3021','#eab45e','#6e411f','#b6712c','#efbd5c','#f6ce6a',warm],
  spore: ['#111f2a','#418b7a','#123836','#28665c','#61a291','#75e2c6',frost],
  shadow: ['#0b0b1e','#654b7c','#15162b','#373151','#6f6195','#ae8fcc',porphyry],
  abyss: ['#1a0c19','#825167','#291729','#5a364d','#966371','#dc8994',porphyry],
  pale: ['#61779a','#f2f6ff','#435b69','#74909e','#b7d5df','#edf8fc',frost],
  ashfall: ['#18161e','#9e8b72','#211c23','#524247','#947664','#db793f',basalt],
  cinder: ['#1d141d','#bc623a','#281d24','#553133','#a35438','#ef9244',basalt],
  march: ['#111d24','#7f9695','#15272c','#4c5c5c','#8b9f97','#c3dac1',frost],
  glass: ['#513623','#d9aa6c','#5e402d','#996044','#c8a669','#ebca8d',warm]
};
function poly(g, c, ...pts) {
  g.beginPath();
  for (let j = 0; j < pts.length; j += 2) g.lineTo(pts[j], pts[j + 1]);
  g.closePath();
  g.fillStyle = c;
  g.fill();
}
function oval(g, x, y, w, h, c, rot = 0) {
  g.beginPath();
  g.ellipse(x, y, w, h, rot, 0, tau);
  g.fillStyle = c;
  g.fill();
}
function stroke(g, c, w, ...pts) {
  g.beginPath();
  for (let j = 0; j < pts.length; j += 2) g.lineTo(pts[j], pts[j + 1]);
  g.lineWidth = w;
  g.strokeStyle = c;
  g.stroke();
}
// The broad roots share one shadow, while a highlighted fringe breaks up the upper edges.
function blades(g, r, p, type) {
  const rush = type === 'forest' || type === 'isle';
  const tall = (rush ? 13 : 8) + r() * (rush ? 13 : 9),
    tilt = r() * 0.64 - 0.18;
  const blossoms = r() < (type === 'cairn' ? 0.8 : 0.24);
  oval(g, 3, 2, 21, 4.2, '#080e1c42');
  oval(g, 0, 0, 13, 3.5, p[2] + 'ac');
  for (let i = 0; i < 24; i++) {
    const f = r() - 0.5,
      x = 20 * f,
      y = 4 * r() - 2,
      h = tall * (0.33 + r() * 0.72) * (1 - 0.35 * Math.abs(f));
    const dx = h * (tilt + f * 1.65),
      b = rush ? 1.25 : 1.85,
      col = i < 9 ? p[2] : i < 18 ? p[3] : p[4];
    g.beginPath();
    g.moveTo(x - b, y);
    g.quadraticCurveTo(x + dx * 0.22 - b * 0.75, y - h * 0.64, x + dx, y - h);
    g.quadraticCurveTo(x + dx * 0.27 + b * 0.82, y - h * 0.55, x + b, y);
    g.fillStyle = col;
    g.fill();
    if (i > 20 && blossoms) {
      const tx = x + dx,
        ty = y - h;
      if (type === 'cairn' || rush) {
        for (let k = 0; k < 4; k++) oval(g, tx - 1.2 * k * tilt + 1.2 * (k % 2), ty + 1.7 * k, 1.6, 1.2, k % 2 ? p[5] : p[4]);
      } else {
        oval(g, tx + 1, ty + 1, 2.2, 1.5, '#301c197b');
        oval(g, tx, ty, 2.4, 1.6, p[5]);
        oval(g, tx - 0.4, ty - 0.2, 0.85, 0.8, '#e8a83e');
      }
    }
  }
}
function fern(g, r, p) {
  oval(g, 3, 1, 21, 5, '#07101268');
  for (let j = -2; j <= 2; j++) {
    const dx = j * (8 + r() * 4) + r() * 5,
      h = 12 + r() * 11 - Math.abs(j) * 2.6;
    const arc = (u) => -h * u * (1.4 - 0.72 * u);
    g.beginPath();
    g.moveTo(0, 0);
    g.quadraticCurveTo(dx * 0.5, -h * 0.7, dx, arc(1));
    g.lineWidth = 1.3;
    g.strokeStyle = p[4];
    g.stroke();
    for (let k = 1; k <= 6; k++) {
      const u = 0.12 * k + 0.16,
        x = dx * u,
        y = arc(u),
        len = (1 - u) * 6 + 2;
      for (const sign of [-1, 1]) {
        const a = x + dx * 0.09 + sign * len * 0.61,
          b = y - 2 + sign * len * dx * 0.034;
        poly(g, sign > 0 ? p[2] : p[3], x, y + 1, a, b, a - sign * len * 0.48, b + 2.3, x, y + 2.6);
        stroke(g, p[4] + 'b9', 0.8, x, y + 1, a, b);
      }
    }
  }
}
function mushroom(g, r, p) {
  for (let n = 0; n < 5; n++) {
    const x = r() * 27 - 12,
      y = n * 2 - 5,
      h = 7 + r() * 12,
      w = h * (0.29 + r() * 0.25);
    oval(g, x + 3, y, w + 4, w * 0.33, '#0a1422a9');
    stroke(g, p[4], 1.65, x, y, x + 1, y - h * 0.45, x, y - h);
    oval(g, x, y - h + 1, w, w * 0.37, p[2]);
    oval(g, x, y - h, w, w * 0.47, n % 2 ? p[3] : '#3d6170', -0.15);
    oval(g, x - 1, y - h - 0.8, w * 0.77, w * 0.32, n % 2 ? p[4] : '#7199b3', -0.15);
    oval(g, x - w * 0.4, y - h - 1, w * 0.26, w * 0.13, p[5]);
    stroke(g, p[5] + 'ad', 0.88, x - w * 0.67, y - h + 2, x, y - h + 3, x + w * 0.8, y - h + 1);
  }
}
function shale(g, r, p, type) {
  const cut = type === 'abyss' || type === 'shadow',
    snow = type === 'pale';
  for (let i = 0; i < 4; i++) {
    const x = 31 * r() - 14,
      y = i * 3 - 6,
      w = 3 + r() * 7,
      h = w * (cut ? 1.4 + r() * 1.5 : 0.38 + 0.57 * r());
    const e = x + w * 0.64,
      f = y - h;
    oval(g, x + 1.8, y + 1.4, w * 1.42, 0.38 * w, '#14152265');
    poly(g, p[2], x - w, y - 1, x - 0.5 * w, f + 1, e, f, x + w, y - 1, x + 0.4 * w, y + 0.21 * w, x - 0.6 * w, y + 0.18 * w);
    poly(g, p[3], x - w, y - 1, x - 0.5 * w, f + 1, e, f, x + 0.4 * w, y - 0.31 * h, x - 0.46 * w, y - 0.16 * h);
    poly(g, p[4], x - 0.5 * w, f, e, f, x + 0.4 * w, y - 0.31 * h, x - 0.1 * w, y - 0.58 * h);
    stroke(g, p[5] + 'b8', 1.1, x - 0.54 * w, f + 1, e, f);
    if (snow) oval(g, x, y - h * 0.86, w * 0.84, h * 0.3, '#e9f4fa', -0.16);
  }
}
function leafLitter(g, r, p, type) {
  const autumn = type === 'claw';
  for (let j = 0; j < 18; j++) {
    const a = tau * r(),
      x = (r() + r() - 1) * 44,
      y = (r() + r() - 1) * 22,
      len = (1.8 + r() * 4.4) * (autumn ? 1 : 0.82);
    const dx = len * cos(a),
      dy = len * 0.56 * sin(a);
    const hue = autumn ? ['#d98037', '#9e3f26', '#edb953', '#a3691e', '#853727'][j % 5] : p[2 + (j % 3)];
    stroke(g, '#19131a60', 2.4, x - dx, y - dy + 1, x + dx, y + dy + 1);
    poly(g, hue, x - dx, y - dy, x - dy * 0.93, y + dx * 0.35, x + dx, y + dy, x + dy, y - dx * 0.3);
    stroke(g, p[5] + 'b3', 0.7, x - dx, y - dy, x + 0.7 * dx, y + 0.7 * dy);
  }
}
// Cracked ice, cooling basalt and rift stone have different exposed strata. Luminous inclusions stay inside the crack.
function seam(g, r, p, type) {
  const snow = type === 'pale',
    soot = type === 'ashfall' || type === 'cinder';
  const hue = snow ? '#a0b7ca' : p[2];
  const x0 = r() * 8 - 38,
    flip = r() < 0.5 ? -1 : 1;
  let x = x0,
    y = flip * 9;
  for (let k = 0; k < 7; k++) {
    const nx = x + 4 + r() * 7,
      ny = y + flip * (-3 + (r() - 0.46) * 15);
    stroke(g, hue, 1.2 + sin((k / 7) * PI) * 2.4, x, y, nx, ny);
    if (k % 3 === 1) stroke(g, hue + '9d', 1.2, x, y, x + r() * 12 - 5, y + 9, x - 6, y + 12 + r() * 8);
    if (soot && k > 1 && k < 5) {
      stroke(g, p[5] + 'd6', 1.25, x, y, nx, ny);
      oval(g, x + 4, y + 4, 1.2, 0.86, '#ffac6eb9');
    } else stroke(g, (snow ? '#fafafa' : p[4]) + '92', 1, x, y - 1.2, nx, ny - 1.2);
    x = nx;
    y = ny;
  }
}
function garden(g, r, p, type) {
  const v = r();
  switch (type) {
    case 'pale':
      if (v < 0.28) shale(g, r, p, type);
      else if (v < 0.46) seam(g, r, p, type);
      else {
        const w = 25 + r() * 25;
        for (let k = 0; k < 4; k++) {
          const x = r() * 20 - 8,
            y = k * 4,
            d = w * (1 - k * 0.16);
          g.beginPath();
          g.moveTo(x - d, y);
          g.quadraticCurveTo(x - 0.23 * d, y - 12, x + d, y - 5);
          g.quadraticCurveTo(x, y - 6, x - d, y);
          g.fillStyle = k === 1 ? '#ffffffb0' : '#839fbd57';
          g.fill();
        }
      }
      break;
    case 'ashfall':
    case 'cinder':
      if (v < 0.44) seam(g, r, p, type);
      else if (v < 0.8) shale(g, r, p, type);
      else leafLitter(g, r, p, type);
      break;
    case 'abyss':
    case 'shadow':
      if (v < 0.15) shale(g, r, p, type);
      else if (v < 0.47) seam(g, r, p, type);
      else blades(g, r, p, type);
      break;
    case 'forest':
    case 'glade':
      if (v < 0.37) fern(g, r, p);
      else if (v < 0.56) leafLitter(g, r, p, type);
      else blades(g, r, p, type);
      break;
    case 'spore':
      if (v < 0.23) mushroom(g, r, p);
      else if (v < 0.62) fern(g, r, p);
      else blades(g, r, p, type);
      break;
    default:
      if (v < (type === 'claw' ? 0.67 : 0.12)) leafLitter(g, r, p, type);
      else if (v > 0.94) shale(g, r, p, type);
      else blades(g, r, p, type);
  }
}
// Cache native ground clumps for both the worker and Vesperra. The small palette stays bounded across teleports.
const sprites = new Map();
function patch(type, n) {
  const key = type + n;
  if (sprites.has(key)) return sprites.get(key);
  const c = typeof OffscreenCanvas !== 'undefined' ? new OffscreenCanvas(192, 144) : document.createElement('canvas');
  c.width = 192;
  c.height = 144;
  const g = c.getContext('2d'),
    p = paint[type],
    r = stream(n, type.charCodeAt(0), 691);
  g.setTransform(1.5, 0, 0, 1.5, 96, 79);
  for (let j = 0; j < 26; j++) {
    const x = (r() + r() - 1) * 44,
      y = (r() + r() - 1) * 23;
    const col = j % 2 ? p[0] : p[1];
    oval(g, x, y, r() * 11 + 2, r() * 2 + 0.6, col + '45', r() * 0.22 - 0.18);
  }
  garden(g, r, p, type);
  if (sprites.size >= 88) sprites.delete(sprites.keys().next().value);
  sprites.set(key, c);
  return c;
}
export function underbrush(g, type, x, y, n, z) {
  g.drawImage(patch(type, n), x - 64 * z, y - 52.67 * z, 128 * z, 96 * z);
}
function mineral(g, p, r, style) {
  const pale = style === 'pale',
    t = p[r() < 0.51 ? 1 : 0],
    wide = 65 + r() * 67,
    high = wide * (pale ? 0.26 : 0.52);
  g.save();
  g.rotate(-0.34 + r() * 0.57);
  g.scale(1, high / wide);
  const grad = g.createRadialGradient(0, 0, 0, 0, 0, wide);
  grad.addColorStop(0, t + '79');
  grad.addColorStop(0.55, t + '3b');
  grad.addColorStop(1, t + '00');
  g.fillStyle = grad;
  g.fillRect(-wide, -wide, 2 * wide, 2 * wide);
  for (let j = 0; j < 12; j++) {
    const u = (r() - 0.5) * 1.64,
      v = (r() - 0.5) * 1.4;
    if (u * u + v * v > 0.9) continue;
    const x = u * wide,
      y = v * wide,
      w = wide * (0.08 + r() * 0.36),
      h = w * (0.2 + r() * 0.48);
    g.fillStyle = t + '21';
    g.beginPath();
    g.moveTo(x - w, y + h * 0.42);
    g.bezierCurveTo(x - w * 0.44, y - h, x + w * 0.29, y - h * 0.39, x + w, y - h * 0.55);
    g.quadraticCurveTo(x + 0.4 * w, y + 0.43 * h, x - w, y + h * 0.42);
    g.fill();
  }
  g.restore();
}
export function soilBeds(g, ox, oy, w, h, seed, scale) {
  const coarse = scale < 0.48;
  // Fade into the limestone of the March in world coordinates, independent of the camera centre.
  for (const fine of [false, true]) {
    if (fine && coarse) break;
    const step = fine ? 51 : coarse ? 198 : 117;
    for (let j = floor((oy - 158) / step); j <= (oy + h + 158) / step; j++)
      for (let i = floor((ox - 158) / step); i <= (ox + w + 158) / step; i++) {
        const r = stream(i, j, seed + (fine ? 353 : 222)),
          x = (i + r()) * step,
          y = (j + r()) * step;
        const weight =
          1 -
          fade(glassBorder - 840, glassBorder + 580, x + regionWarp(x, y)) *
            (1 - fade(SOUTHLANDS - 700, SOUTHLANDS + 500, y + crossWarp(x)));
        if (weight < 0.01 || inWater(x, y, fine ? 28 : 39)) continue;
        const wet = noise(x + y * 0.22, y, 114, seed + 41);
        if (fine && (r() > 0.06 + 0.71 * wet || onRoad(x, y, 8))) continue;
        const type = regionAt(x, y).id,
          p = paint[type];
        if (!p) continue;
        g.globalAlpha = weight * (fine ? 0.65 + wet * 0.35 : 1);
        if (fine) {
          const k = 0.42 + r() * 0.73;
          underbrush(g, type, x, y, floor(r() * 19), k);
          if (wet > 0.59 && r() < 0.66) underbrush(g, type, x - 20 + r() * 36, y + 6 + r() * 11, floor(r() * 19), k * 0.79);
        } else {
          g.save();
          g.translate(x, y);
          mineral(g, p, r, type);
          g.restore();
        }
      }
  }
  g.globalAlpha = 1;
}
// Broken kerbs and engraved joints follow the actual spline. Worn stretches expose compacted earth between the stones.
function laid(g, r, p, x, y, w, h, edge, side) {
  const bend = 1.2 + r() * 2.5,
    nick = 0.84 + r() * 1.6;
  const tile = p[6][floor(6 * r())];
  const f = x + w,
    b = y + h;
  poly(g, '#1c1620ab', x + 1, y + 3, f + 1, y + 1, f + 1, b + 1.7, x + 1, b + 1.7);
  poly(g, tile, x, y + nick, x + bend, y, f - nick, y + 0.2, f, y + bend, f - 0.15, b - 1, f - 1, b, x + nick, b, x, b - nick);
  stroke(g, '#131821a8', 1.14, x + nick, b, f - 1, b, f - 0.1, b - 1, f, y + bend);
  stroke(g, edge ? '#f5c983a9' : '#fef1d37b', 1, x, b - nick, x, y + nick, x + bend, y, f - nick, y + 0.2);
  if (w > 11) poly(g, '#efe2ba21', x + bend, y + 0.7, x + w * 0.88, y + 1, x + w * 0.2, y + h * 0.4, x + 1, y + h * 0.61);
  if (edge && side) {
    const mid = y + h * 0.48;
    stroke(g, '#39313a', 2, x, mid, f, mid);
    stroke(g, '#c59357', 1.2, x, mid - 0.44, f, mid - 0.44);
    if (r() > 0.64) {
      const a = x + w * 0.5;
      poly(g, '#392a2a', a - 6, mid, a, mid - 3, a + 6, mid, a, mid + 3);
      poly(g, '#d9b068', a - 4, mid, a, mid - 1.7, a + 4, mid, a, mid + 1.7);
    }
  } else if (r() < 0.28) {
    const t = x + r() * 0.53 * w + w * 0.2;
    stroke(g, '#271e2683', 1.14, t, y, t + 1, y + h * 0.31, t - 2, y + h * 0.41, t + 1, y + h * 0.66);
  }
}
export function course(g, p, q, type, i, id, seed, outer = 42) {
  const u = q.x - p.x,
    v = q.y - p.y,
    distance = Math.hypot(u, v);
  if (distance < 4 || distance > 50) return;
  const style = paint[type],
    r = stream(i, id, seed);
  const intact = noise(p.x, p.y, 215, seed + 35),
    state = 0.32 + 0.68 * fade(0.14, 0.72, intact);
  g.save();
  g.translate(p.x, p.y);
  g.transform(u / distance, v / distance, -v / distance, u / distance, 0, 0);
  g.globalAlpha = 0.38 + 0.6 * state;
  const a = outer - 4;
  poly(g, '#30283441', -1, -a - 1, distance + 1, -a - 1, distance + 1, a + 1, -1, a + 1);
  const width = a - 9;
  for (const sign of [-1, 1]) {
    if (r() > state + 0.1) continue;
    const y = sign > 0 ? width + 0.3 : -a + 0.3;
    laid(g, r, style, 0.4, y, distance - 0.95, 8.5, true, state > 0.76);
  }
  const rows = 3 + (i % 2);
  let y = -width + 0.2;
  for (let j = 0; j < rows; j++) {
    const h = ((width - y) / (rows - j)) * (j === rows - 1 ? 1 : 0.75 + 0.5 * r());
    if (r() < state * 0.9) {
      const split = j === 1 && distance > 22 && r() < 0.4;
      if (split) {
        const q = distance * (0.44 + 0.19 * r());
        laid(g, r, style, 0.36, y, q - 0.8, h - 0.77);
        laid(g, r, style, q + 0.44, y, distance - q - 0.84, h - 0.77);
      } else laid(g, r, style, 0.48, y, distance - 0.98, h - 0.77);
    } else {
      for (let j = 0; j < 5; j++) oval(g, r() * distance, y + r() * h, 1 + r() * 4, 1 + r(), j % 2 ? '#2b232861' : '#f9cd9670');
    }
    y += h;
  }
  g.restore();
}
export function causeways(g, x, y, w, h, seed, scale) {
  if (scale < 0.41) return;
  for (let id = 0; id < roads.length; id++) {
    const path = roads[id].points;
    for (let i = 0; i < path.length - 1; i++) {
      const p = path[i];
      if (p.x < x - 90 || p.x > x + w + 90 || p.y < y - 90 || p.y > y + h + 90 || inWater(p.x, p.y, 38)) continue;
      course(g, p, path[i + 1], regionAt(p.x, p.y).id, i, id, seed, roads[id].w);
    }
  }
}
