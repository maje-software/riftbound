// The painted mountain faces: cut from their sheets, graded and given their foot of loose stones once. Regional and sky views
// then share the same cached plates.
import { stillCanvas } from './canvas.js';
import { hash2 } from '../core/math.js';
import { state } from '../core/state.js';
import { burns, enhance, grade, seams, stampSheet } from './ridgeLight.js';
import { sheets } from './ridgeSheets.js';

// What a face is made of. light, shade: the sides of its loose stones. slab: their colours where the face lies on them, if
// others. snow: it stands in snow. wash: laid over the picture from top to bottom. treat: what is done to its pixels (cold)
// before the stones are laid, or (late) after.
const GREY = { light: '#857696', shade: '#271d39' },
  RED = { light: '#ba7556', shade: '#643e3a' },
  MOSS = { light: '#989988', shade: '#363e3d' },
  SNOW = { light: '#e3f3ff', shade: '#526981', snow: true },
  RIME = { light: '#b272ad', shade: '#3b194e', cold: enhance },
  // The grey-green rock of the Drowned Hollow has no stones of its own colour in the faces' palette.
  MARSH = { ...GREY, slab: ['#8fa39c', '#2b3a3c'], late: grade };
const washed = (stone, half, top, middle, foot) => ({
  ...stone,
  wash: [
    [0, top],
    [half, middle],
    [1, foot],
  ],
});
const DUSK = washed(GREY, 0.55, '#26204925', '#0d0a2739', '#0d091d58'),
  DARK = washed(GREY, 0.55, '#18134551', '#08042069', '#05011884'),
  EMBER = washed(RED, 0.5, '#aa270614', '#710e031f', '#27051a34');
// Every face of the sheets has its entry here.
const STONE = {
  alpine: DUSK,
  slate: DUSK,
  basalt: DARK,
  spire: DARK,
  notch: DARK,
  columns: DARK,
  ice: SNOW,
  cirque: SNOW,
  horn: SNOW,
  rime: RIME,
  frost: RIME,
  tarn: RIME,
  fen: MARSH,
  tor: MARSH,
  needle: MARSH,
  pine: MOSS,
  bluff: MOSS,
  karst: MOSS,
  moss: MOSS,
  mesa: RED,
  butte: RED,
  fire: EMBER,
  cone: EMBER,
};
export const stoneOf = (face) => STONE[face];
const plates = new Map(); // face -> { plate, w, h, mask: its small silhouette }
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
export function scree(g, x, y, size, light, shade, tilt) {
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

// Where magenta light shows through the cracks of the basalt, as shares of its width and height.
const GLOWS = [
  [0.329, 0.385],
  [0.308, 0.454],
  [0.33, 0.508],
  [0.362, 0.574],
  [0.401, 0.649],
  [0.44, 0.719],
  [0.812, 0.593],
  [0.813, 0.644],
  [0.793, 0.699],
];
function bake(image, face, x = 0, y = 0, width = image.naturalWidth, height = image.naturalHeight) {
  const stone = STONE[face],
    ground = apron(image, x, y, width, height), // for 160 columns: how far down the rock reaches, 0 where there is none
    plate = stillCanvas(width + 2 * pad, height + 2 * pad),
    g = plate.getContext('2d'),
    size = Math.min(1, width / 1150);
  g.translate(pad, pad);
  for (let i = 4; i < 156; i += 3)
    if (ground[i]) feather(g, (width * i) / 160, ground[i] + 4, width * 0.051, 40 * size, stone.snow ? '#344b692f' : '#11091f6b');
  g.drawImage(image, x, y, width, height, 0, 0, width, height);
  stampSheet(g, image, x, y, width, height, stone.wash, face);
  stone.cold?.(g, pad, width, height);
  for (let i = 4; i < 156; i += 3) {
    if (!ground[i]) continue;
    const at = (width * (i + 0.5)) / 160,
      foot = ground[i];
    feather(g, at, foot, width * 0.047, 27 * size, stone.snow ? '#cae8ff6b' : '#120b1f70');
    if (hash2(width, i) > 0.25) continue;
    for (let k = 0; k < 7; k++) {
      const big = hash2(i, k + 3),
        side = hash2(width + i, k + 6),
        down = hash2(k, height + i) * 27 - 2;
      scree(g, at + (side - 0.5) * 74 * size, foot + down * size, (2 + big ** 2 * 11) * size, stone.light, stone.shade, side);
    }
  }
  if (face === 'basalt') {
    g.globalCompositeOperation = 'lighter';
    for (const [u, v] of GLOWS) feather(g, u * width, v * height, 42, 35, '#da289d29');
    g.globalCompositeOperation = 'source-over';
  }
  stone.late?.(g, pad, width, height);
  const mask = stillCanvas(224, 96),
    m = mask.getContext('2d');
  m.drawImage(plate, pad, pad, width, height, 0, 0, mask.width, mask.height);
  m.globalCompositeOperation = 'source-in';
  m.fillStyle = '#130f27';
  m.fillRect(0, 0, mask.width, mask.height);
  plates.set(face, { plate, w: width, h: height, mask });
}
const sources = new Map(), // face -> { sheet, cut }
  pending = new Map(), // face -> its picture in the making
  RETRY = 6000; // ms until a sheet that did not come is asked for again
for (const [name, cuts] of Object.entries(sheets)) {
  const sheet = { key: 'ridge-' + name, loading: null };
  for (const cut of cuts) sources.set(cut[0], { sheet, cut });
}
async function decode(sheet) {
  try {
    const img = new Image();
    img.decoding = 'async';
    img.src = globalThis.__riftArt?.[sheet.key] || './assets/' + sheet.key + '.webp';
    await img.decode();
    return img;
  } catch (e) {
    setTimeout(() => (sheet.loading = null), RETRY);
    throw e;
  }
}
// A page in the background gets no frames, so it does not wait for one for ever.
const nextFrame = () =>
  new Promise((resolve) => {
    requestAnimationFrame(resolve);
    setTimeout(resolve, 100);
  });
let turn = Promise.resolve();
// One face a frame: each takes 5 to 25 ms, and a range needs three or four of the same sheet at once.
async function prepare({ sheet, cut }) {
  const image = await (sheet.loading ??= decode(sheet));
  await (turn = turn.then(nextFrame));
  bake(image, ...cut);
}
export function warmFace(face) {
  if (!pending.has(face)) {
    const job = prepare(sources.get(face));
    pending.set(face, job);
    // Until its sheet is there a formation shows the per-foot art.
    job.catch(() => setTimeout(() => pending.delete(face), RETRY));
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
// How much of a face's picture stands at a point of it, 0 to 1 and soft along its outline: u across from its left edge,
// v down from its top. Read once from the small silhouette that also casts the face's shadow.
const covers = new Map();
export function faceCover(face, u, v) {
  let cover = covers.get(face);
  if (!cover) {
    const { mask } = plates.get(face),
      { width: w, height: h } = mask,
      alpha = mask.getContext('2d').getImageData(0, 0, w, h).data,
      data = new Float32Array(w * h);
    for (let j = 0; j < h; j++)
      for (let i = 0; i < w; i++) {
        let sum = 0;
        for (let b = -1; b <= 1; b++)
          for (let a = -2; a <= 2; a++) {
            const x = i + a,
              y = j + b;
            if (x >= 0 && y >= 0 && x < w && y < h) sum += alpha[(y * w + x) * 4 + 3];
          }
        data[j * w + i] = sum / (15 * 255);
      }
    covers.set(face, (cover = { w, h, data }));
  }
  const x = u * cover.w - 0.5,
    y = v * cover.h - 0.5,
    i = Math.floor(x),
    j = Math.floor(y),
    at = (a, b) => (a < 0 || b < 0 || a >= cover.w || b >= cover.h ? 0 : cover.data[b * cover.w + a]),
    fx = x - i,
    fy = y - j;
  return (at(i, j) * (1 - fx) + at(i + 1, j) * fx) * (1 - fy) + (at(i, j + 1) * (1 - fx) + at(i + 1, j + 1) * fx) * fy;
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
export function paintFace(g, face, x, y, width, height, flip = false, slope = 0, animated = true) {
  const { plate, w, h } = plates.get(face),
    scale = ((flip ? -1 : 1) * width) / w;
  g.transform(scale, slope * scale, 0, height / h, x, y);
  g.drawImage(plate, -w / 2 - pad, -h - pad);
  if (!animated || !burns(face)) return;
  g.translate(-w / 2, -h);
  seams(g, face, (state.time || 0) + 8 * hash2(x, y));
}
