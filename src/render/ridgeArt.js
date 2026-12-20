// Paint the rocky toe of each cutout once. Regional and sky views then share the same cached plates.
import { stillCanvas } from './canvas.js';
import { hash2 } from '../core/math.js';

// Rectangle in its source sheet. Keep transparent gutters between adjacent faces.
const sheets = {
  alpine: [['alpine']],
  basalt: [['basalt']],
  glacier: [['ice'], ['rime']],
  foothills: [
    ['pine', 0, 24, 1254, 482],
    ['fire', 0, 717, 1254, 471],
  ],
  wilds: [
    ['moss', 0, 84, 1254, 473],
    ['mesa', 0, 705, 1254, 437],
  ],
  summits: [
    ['horn', 0, 15, 625, 594],
    ['frost', 0, 15, 625, 594],
    ['spire', 629, 17, 625, 590],
    ['bluff', 0, 640, 625, 614],
    ['cone', 629, 650, 625, 604],
  ],
  spurs: [
    ['notch', 0, 0, 512, 512],
    ['slate', 512, 0, 512, 512],
    ['columns', 1024, 0, 512, 512],
    ['karst', 0, 512, 512, 512],
    ['butte', 512, 512, 512, 512],
    ['cirque', 1024, 512, 512, 512],
    ['tarn', 1024, 512, 512, 512],
  ],
};
const plates = new Map();
const snow = new Set(['ice', 'cirque', 'horn']);
const pad = 48;

// Sample a small alpha mask at decode time. Pebbles and frost follow the
// irregular front edge, including the snow tongues and volcanic outwash.
function apron(image, x, y, w, h) {
  const mask = stillCanvas(160, 96);
  const g = mask.getContext('2d', { willReadFrequently: true });
  g.drawImage(image, x, y, w, h, 0, 0, 160, 96);
  const pixels = g.getImageData(0, 0, 160, 96).data;
  const ground = new Float32Array(160);
  for (let i = 0; i < 160; i++) {
    for (let j = 95; j >= 0; j--)
      if (pixels[(j * 160 + i) * 4 + 3] > 166) {
        ground[i] = ((j + 1) * h) / 96;
        break;
      }
  }
  return ground;
}

function feather(g, x, y, rx, ry, colour) {
  g.save();
  g.translate(x, y);
  g.scale(rx, ry);
  const wash = g.createRadialGradient(0, 0, 0, 0, 0, 1);
  wash.addColorStop(0, colour);
  wash.addColorStop(1, colour.slice(0, 7) + '00');
  g.fillStyle = wash;
  g.fillRect(-1, -1, 2, 2);
  g.restore();
}
function scree(g, x, y, size, light, shade, tilt) {
  g.save();
  g.translate(x, y);
  g.scale(size, size * (0.6 + 0.44 * tilt));
  g.fillStyle = shade;
  g.beginPath();
  g.moveTo(-1, 0);
  g.lineTo(-0.55, -0.67);
  g.lineTo(tilt - 0.35, -1);
  g.lineTo(0.68, -0.66);
  g.lineTo(1, 0.05);
  g.lineTo(0.22, 0.2);
  g.fill();
  g.fillStyle = light;
  g.beginPath();
  g.moveTo(-0.86, -0.24);
  g.lineTo(-0.5, -0.76);
  g.lineTo(tilt - 0.35, -1);
  g.lineTo(0.65, -0.65);
  g.lineTo(-0.21, -0.42);
  g.fill();
  g.restore();
}

function bake(image, face, x = 0, y = 0, w = image.naturalWidth, h = image.naturalHeight) {
  const foot = apron(image, x, y, w, h);
  const plate = stillCanvas(w + pad * 2, h + pad * 2);
  const g = plate.getContext('2d');
  const icy = snow.has(face);
  const crimson = ['frost', 'tarn', 'rime'].includes(face);
  const warm = ['cone', 'fire', 'butte', 'mesa'].includes(face);
  const green = ['pine', 'bluff', 'moss', 'karst'].includes(face);
  const light = icy ? '#e3f3ff' : warm ? '#ba7556' : green ? '#989988' : '#857696';
  const shade = icy ? '#526981' : warm ? '#643e3a' : green ? '#363e3d' : '#271d39';
  const size = Math.min(1, w / 1150);
  g.translate(pad, pad);
  for (let i = 4; i < 156; i += 3) {
    if (!foot[i]) continue;
    feather(g, (w * i) / 160, foot[i] + 4, w * 0.051, 40 * size, icy ? '#344b692f' : '#11091f6b');
  }
  g.drawImage(image, x, y, w, h, 0, 0, w, h);
  if (crimson) {
    // The same snow line meets red shale in the Crimson-Frost Abyss.
    const glaze = g.createLinearGradient(0, 0, 0, h);
    glaze.addColorStop(0, '#dc7aa541');
    glaze.addColorStop(0.4, '#87395958');
    glaze.addColorStop(0.84, '#4f2539ac');
    glaze.addColorStop(1, '#33192ece');
    g.globalCompositeOperation = 'source-atop';
    g.fillStyle = glaze;
    g.fillRect(0, 0, w, h);
    g.globalCompositeOperation = 'source-over';
  }
  for (let i = 4; i < 156; i += 3) {
    if (!foot[i]) continue;
    const u = (w * (i + 0.5)) / 160,
      v = foot[i];
    feather(g, u, v, w * 0.047, 27 * size, icy ? '#cae8ff6b' : '#120b1f70');
    if (hash2(w, i) > 0.25) continue;
    for (let n = 0; n < 7; n++) {
      const scale = hash2(i, n + 3),
        dx = hash2(w + i, n + 6);
      scree(g, u + (dx - 0.5) * 74 * size, v + (hash2(n, h + i) * 27 - 2) * size, (2 + scale ** 2 * 11) * size, light, shade, dx);
    }
  }
  if (face === 'basalt') {
    g.globalCompositeOperation = 'lighter';
    for (const [u, v] of [
      [0.329, 0.385],
      [0.308, 0.454],
      [0.33, 0.508],
      [0.362, 0.574],
      [0.401, 0.649],
      [0.44, 0.719],
      [0.812, 0.593],
      [0.813, 0.644],
      [0.793, 0.699],
    ])
      feather(g, u * w, v * h, 42, 35, '#da289d29');
  }
  // The silhouette of the actual summit casts a single, continuous shadow.
  const mask = stillCanvas(224, 96);
  const ink = mask.getContext('2d');
  ink.drawImage(plate, pad, pad, w, h, 0, 0, mask.width, mask.height);
  ink.globalCompositeOperation = 'source-in';
  ink.fillStyle = '#130f27';
  ink.fillRect(0, 0, mask.width, mask.height);
  plates.set(face, { plate, w, h, mask });
}

// Request only the rock types near the camera. The title and world builder
// never need any of these textures. Strips from one sheet share the decoder.
const sources = new Map(),
  pending = new Map();
for (const [name, cuts] of Object.entries(sheets)) {
  const sheet = { key: 'ridge-' + name };
  for (const cut of cuts) sources.set(cut[0], { sheet, cut });
}
async function decode(key) {
  const img = new Image();
  img.decoding = 'async';
  img.src = globalThis.__riftArt?.[key] || './assets/' + key + '.webp';
  await img.decode();
  return img;
}
async function prepare({ sheet, cut }) {
  const image = await (sheet.loading ??= decode(sheet.key));
  bake(image, ...cut);
}
export function warmFace(face) {
  if (!pending.has(face)) {
    const job = prepare(sources.get(face));
    pending.set(face, job);
    // A slow or unavailable sheet leaves this formation on the per-foot art.
    job.catch(() => {});
  }
  return pending.get(face);
}

// Art checks and screenshot capture can explicitly wait for the entire set.
export function prepareRanges() {
  return Promise.allSettled(Array.from(sources.keys(), warmFace));
}
export function hasFace(face) {
  return plates.has(face);
}

export function ridgeShadow(g, site, z, dx, dy) {
  const { mask } = plates.get(site.face);
  const scale = ((site.flip ? -1 : 1) * site.w) / mask.width;
  const height = site.h / mask.height;
  g.transform(scale, scale * site.slope, -dx * height, -dy * height, site.x, site.y + site.toe * 0.43 - z);
  g.drawImage(mask, -mask.width / 2, -mask.height);
}

// Apply mirroring around the centre of the rock, leaving its slope and
// ground contacts in world space. The caller supplies a saved context.
export function paintFace(g, face, x, y, width, height, flip = false, slope = 0) {
  const { plate, w, h } = plates.get(face);
  const scale = ((flip ? -1 : 1) * width) / w;
  g.transform(scale, slope * scale, 0, height / h, x, y);
  g.drawImage(plate, -w / 2 - pad, -h - pad);
}
