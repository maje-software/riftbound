// Paint the rocky toe of each cutout once. Regional and sky views then share the same cached plates.
import { stillCanvas } from './canvas.js';
import { hash2 } from '../core/math.js';

// Rectangle in its source sheet. Keep transparent gutters between adjacent faces.
import { state } from '../core/state.js';
import { stampSheet, seams, enhance, grade } from './ridgeLight.js';
const sheets = {
  alpine: [[`alpine`]],
  basalt: [[`basalt`]],
  glacier: [[`ice`], [`rime`]],
  meadow: [
    [`fen`, 0, 18, 1254, 482],
    [`tor`, 0, 520, 620, 710],
    [`needle`, 620, 724, 634, 511],
    [`pine`, 0, 18, 1254, 482],
    [`bluff`, 0, 520, 620, 710],
    [`karst`, 620, 724, 634, 511],
  ],
  foothills: [[`fire`, 0, 717, 1254, 471]],
  wilds: [
    [`moss`, 0, 84, 1254, 473],
    [`mesa`, 0, 705, 1254, 437],
  ],
  highland: [
    [`horn`, 0, 0, 887, 840],
    [`frost`, 0, 0, 887, 840],
    [`slate`, 887, 5, 887, 850],
  ],
  summits: [
    [`spire`, 629, 17, 625, 590],
    [`cone`, 629, 650, 625, 604],
  ],
  spurs: [
    [`notch`, 0, 0, 512, 512],
    [`columns`, 1024, 0, 512, 512],
    [`butte`, 512, 512, 512, 512],
    [`cirque`, 1024, 512, 512, 512],
    [`tarn`, 1024, 512, 512, 512],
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
// The lit and the shaded side of the loose stones of a face: its scree, and the rock under its feet (ridgeDepth.js).
export function stoneTones(face) {
  if ([`frost`, `tarn`, `rime`].includes(face)) return [`#b272ad`, `#3b194e`];
  if (snow.has(face)) return [`#e3f3ff`, `#526981`];
  if ([`cone`, `fire`, `butte`, `mesa`].includes(face)) return [`#ba7556`, `#643e3a`];
  if ([`pine`, `bluff`, `moss`, `karst`].includes(face)) return [`#989988`, `#363e3d`];
  return [`#857696`, `#271d39`];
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

function bake(image, face, x = 0, y = 0, width = image.naturalWidth, height = image.naturalHeight) {
  let o = apron(image, x, y, width, height),
    s = stillCanvas(width + 96, height + 96),
    c = s.getContext(`2d`),
    l = snow.has(face),
    u = [`frost`, `tarn`, `rime`].includes(face),
    [p, m] = stoneTones(face),
    h = Math.min(1, width / 1150);
  c.translate(pad, pad);
  for (let e = 4; e < 156; e += 3)
    o[e] && feather(c, (width * e) / 160, o[e] + 4, width * 0.051, 40 * h, l ? `#344b692f` : `#11091f6b`);
  c.drawImage(image, x, y, width, height, 0, 0, width, height);
  stampSheet(c, image, x, y, width, height, face);
  u && enhance(c, pad, width, height);
  for (let e = 4; e < 156; e += 3) {
    if (!o[e]) continue;
    let t = (width * (e + 0.5)) / 160,
      n = o[e];
    feather(c, t, n, width * 0.047, 27 * h, l ? `#cae8ff6b` : `#120b1f70`);
    if (!(hash2(width, e) > 0.25))
      for (let r = 0; r < 7; r++) {
        let o = hash2(e, r + 3),
          s = hash2(width + e, r + 6);
        scree(c, t + (s - 0.5) * 74 * h, n + (hash2(r, height + e) * 27 - 2) * h, (2 + o ** 2 * 11) * h, p, m, s);
      }
  }
  if (face === `basalt`) {
    c.globalCompositeOperation = `lighter`;
    for (let [e, t] of [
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
      feather(c, e * width, t * height, 42, 35, `#da289d29`);
  }
  [`fen`, `tor`, `needle`].includes(face) && grade(c, pad, width, height);
  let g = stillCanvas(224, 96),
    _ = g.getContext(`2d`);
  _.drawImage(s, pad, pad, width, height, 0, 0, g.width, g.height);
  _.globalCompositeOperation = `source-in`;
  _.fillStyle = `#130f27`;
  _.fillRect(0, 0, g.width, g.height);
  plates.set(face, { plate: s, w: width, h: height, mask: g });
}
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
// How much of a face's picture stands at a point of it, 0 to 1 and soft along its outline: u across from its left edge,
// v down from its top. Read once from the small silhouette that also casts the face's shadow.
const covers = new Map();
export function faceCover(face, u, v) {
  let cover = covers.get(face);
  if (!cover) {
    const { mask } = plates.get(face),
      { width: w, height: h } = mask,
      alpha = mask.getContext(`2d`).getImageData(0, 0, w, h).data,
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
  let { plate: l, w: u, h: d } = plates.get(face),
    f = ((flip ? -1 : 1) * width) / u;
  g.transform(f, slope * f, 0, height / d, x, y);
  g.drawImage(l, -u / 2 - pad, -d - pad);
  animated &&
    (face === `fire` || face === `cone`) &&
    (g.translate(-u / 2, -d), seams(g, face, (state.time || 0) + 8 * hash2(x, y)));
}
