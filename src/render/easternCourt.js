// The March and the Meridian. Blender orthographic renders meet the terrain at each model's own ground anchor.
import { label } from './war.js';
import { builtChoir, callChoir, cathedral } from './choir.js';
import { anchors } from './eastAssets.js';
import { ctx as g, cam, W, H, canvas } from './canvas.js';
import { player, state } from '../core/state.js';
import { hash2, clamp } from '../core/math.js';
import { depthSource } from './depth.js';
import { addLamp } from './sunlight.js';
import { eachVisibleEast, eastAt, keptClear, easternPlaces } from '../world/eastRoad.js';
import { sunlight } from '../world/day.js';

const images = {},
  tau = Math.PI * 2;
const { sin, cos, min, max, abs } = Math;
export function smallImage(kind) {
  return images[kind]?.src || '';
}
function groundShade(img) {
  const c = document.createElement('canvas');
  c.width = 196;
  c.height = 208;
  const p = c.getContext('2d');
  p.imageSmoothingQuality = 'high';
  p.drawImage(img, 0, 0, 196, 208);
  p.globalCompositeOperation = 'source-in';
  p.fillStyle = '#030916';
  p.fillRect(0, 0, 196, 208);
  return c;
}
// A reusable soft stamp costs a single draw. Keep silhouettes in a mip sized for the normal camera.
// At high DPI and close zoom the source art is still available for every object.
const stamps = new Map();
const widthHint = {
  gate: 275,
  arcade: 255,
  king: 144,
  tower: 171,
  lamp: 60,
  graves: 164,
  slate: 110,
  cairn: 79,
  peat: 60,
  blackPine: 175,
  wineElm: 165,
  bellOak: 206,
  ashThorn: 246,
  reliquary: 130,
  sunShard: 137,
  crag: 439,
  mesa: 469,
  scree: 423,
};
async function reducedSize(img, key) {
  if (typeof createImageBitmap !== 'function') return img;
  const width = Math.round((widthHint[key] || 188) * 1.82);
  if (width >= img.width * 0.88) return img;
  try {
    return await createImageBitmap(img, {
      resizeWidth: width,
      resizeHeight: Math.round((width * img.height) / img.width),
      resizeQuality: 'high',
    });
  } catch {
    return img;
  }
}
function stain(x, y, w, h, c, a) {
  if (w <= 0 || h <= 0) return;
  let el = stamps.get(c);
  if (!el) {
    el = document.createElement('canvas');
    el.width = el.height = 96;
    const p = el.getContext('2d');
    const d = p.createRadialGradient(48, 48, 0, 48, 48, 48);
    d.addColorStop(0, c);
    d.addColorStop(0.4, c + '93');
    d.addColorStop(1, c + '00');
    p.fillStyle = d;
    p.fillRect(0, 0, 96, 96);
    stamps.set(c, el);
  }
  const alpha = g.globalAlpha;
  g.globalAlpha = alpha * a;
  g.drawImage(el, x - w, y - h, 2 * w, 2 * h);
  g.globalAlpha = alpha;
}
function votive(x, y, s, t) {
  g.save();
  g.translate(x, y);
  g.scale(s, s);
  const hot = 0.86 + 0.09 * sin(t * 12.6 + x) + 0.06 * cos(t * 9 + y);
  stain(0, -3, 30, 24, '#ff9a44', 0.36 * hot);
  g.beginPath();
  g.moveTo(-1.8, 0);
  g.quadraticCurveTo(-2, -2, 1.35 * sin(6 * t + x), -8 * hot);
  g.quadraticCurveTo(3.6, -1, -0.2, 1);
  g.fillStyle = '#ffdd91';
  g.fill();
  g.fillStyle = '#fff5c9';
  g.fillRect(-0.82, -2, 1.6, 2.2);
  g.restore();
}
function portal(w, t) {
  g.save();
  g.scale(w / 290, w / 290);
  g.translate(0, -64);
  const light = g.createRadialGradient(0, 0, 1, 0, 0, 94);
  for (const [i, c] of [
    [0, '#08040e'],
    [0.43, '#20112c'],
    [0.66, '#883b38'],
    [0.78, '#ec9949'],
    [0.91, '#482038'],
    [1, '#181527'],
  ])
    light.addColorStop(i, c);
  g.fillStyle = light;
  g.beginPath();
  g.moveTo(-60, 59);
  g.lineTo(-60, -13);
  g.quadraticCurveTo(-60, -69, 0, -91);
  g.quadraticCurveTo(60, -69, 60, -13);
  g.lineTo(60, 59);
  g.quadraticCurveTo(0, 77, -60, 59);
  g.fill();
  g.clip();
  for (let i = 0; i < 29; i++) {
    const a = t * 0.34 + i * 2.4,
      r = 16 + ((i * 1.63 + t * 11) % 62);
    g.beginPath();
    g.ellipse(0, 1, r * 0.81, r, a, a, a + 1.2 + (i % 5) * 0.48);
    g.strokeStyle = i % 3 ? '#f6b67069' : '#cc70599d';
    g.lineWidth = 1.2;
    g.stroke();
  }
  for (let j = 0; j < 54; j++) {
    const k = (j / 54 + t * 0.19) % 1,
      theta = j * 2.4 + t * 0.56;
    g.globalAlpha = Math.sin(Math.PI * k);
    g.fillStyle = '#ffdf92';
    g.fillRect((1 - k) * 70 * cos(theta), (1 - k) * 89 * sin(theta), 1.8, 1.8);
  }
  g.restore();
}
// The portal can finish loading before the surrounding eastern district.
export function cathedralPortal(w, t, behind = false) {
  callChoir();
  if (!builtChoir('nave')) return false;
  portal(w * 1.27, t);
  if (behind) g.globalAlpha *= 0.53;
  cathedral(g, 'nave', 0, 0, w * 1.43);
  stain(0, -w * 0.749, w * 0.32, w * 0.33, '#ffb376', 0.18 + 0.06 * sin(2 * t));
  for (const s of [-1, 1]) stain(s * w * 0.376, -4, w * 0.15, w * 0.112, '#ff8f4b', 0.22 + 0.04 * cos(6 * t + s));
  label('THE CLEANSING MAW', 0, -w * 0.58, '#fff0b0', 18);
  label('RAID · SCALES WITH YOU', 0, -w * 0.51, '#e8d7a8', 11);
  return true;
}
const natural = new Set(['bellOak', 'ashThorn', 'wineElm', 'blackPine']);
const lamps = new Set(['lamp', 'tower', 'gate', 'maw', 'arcade']);
function paint(o) {
  const { x, y, w, flip, kind } = o;
  const key = kind === 'maw' ? 'gate' : kind,
    im = images[key],
    a = anchors[key];
  if (!im) return;
  const h = (w * a.h) / a.w,
    t = state.time;
  const gatePost = key === 'gate';
  const dx = player.x - x,
    dy = y - player.y;
  const behind = dy > 8 && dy < h * a.y + 4 && abs(dx) < w * (natural.has(key) ? 0.33 : 0.445);
  g.save();
  g.translate(x, y);
  if (flip) g.scale(-1, 1);
  if (!gatePost) {
    stain(w * 0.032, 1, w * 0.58, min(w * 0.24, 43), '#040814', 0.6);
    stain(0, 0, w * 0.35, min(w * 0.105, 23), '#000609', 0.75);
  } else for (const side of [-1, 1]) stain(w * side * 0.325, 0, w * 0.203, w * 0.095, '#01040a', 0.78);
  g.save();
  g.globalAlpha *= 0.13 + 0.18 * sunlight();
  g.transform(1, 0, flip ? 0.51 : -0.51, -0.23, 0, 1);
  g.drawImage(im.shade, -a.x * w, -a.y * h, w, h);
  g.restore();
  if (behind && !gatePost) g.globalAlpha *= 0.32 + 0.68 * clamp((abs(dx) / w - 0.21) * 5, 0, 1);
  if (kind === 'maw') {
    if (cathedralPortal(w, t, behind)) {
      g.restore();
      return;
    }
    portal(w, t);
  }
  if (natural.has(key)) {
    const slip = sin(t * 0.81 + x) * 0.009 + sin(t * 1.5 + y) * 0.002;
    g.transform(1, 0, slip, 1, 0, 0);
  }
  g.drawImage((w * canvas.width) / W <= im.reduced.width * 1.12 ? im.reduced : im, -a.x * w, -a.y * h, w, h);
  if (lamps.has(kind)) {
    if (gatePost) {
      for (const s of [-1, 1]) {
        stain(w * 0.325 * s, 0, w * 0.22, w * 0.104, '#ee9147', 0.24 + 0.024 * sin(6 * t + s));
        for (let i = 0; i < 3; i++)
          votive(s * (0.231 + 0.017 * i) * w, -w * (0.028 + 0.008 * (i % 2)), w * 0.0025, t + 8 * i + s);
      }
    } else if (kind === 'tower') {
      stain(0, -0.23 * h, w * 0.21, w * 0.33, '#ffac5e', 0.165 + 0.027 * sin(t * 6 + x));
    } else if (kind === 'lamp') {
      stain(0, -0.58 * h, w * 0.66, h * 0.42, '#ffb766', 0.19 + 0.04 * sin(t * 5 + x));
      stain(0, 1, w * 1.2, w * 0.5, '#ff9c42', 0.19);
    }
    addLamp(x, y - 3);
  }
  g.restore();
}
const woods = new WeakMap();
export function easternTree(t) {
  if (!eastAt(t.x, t.y)) return false;
  if (!woods.has(t)) {
    const n = hash2(t.x, t.y),
      kind = n < 0.32 ? 'blackPine' : n < 0.63 ? 'wineElm' : n < 0.82 ? 'ashThorn' : 'bellOak';
    const a = anchors[kind];
    woods.set(t, {
      kind,
      x: t.x,
      y: t.y,
      w: ((kind === 'ashThorn' ? 147 : 214) * clamp(0.43 + 0.52 * t.scale, 0.7, 1.27) * a.w) / a.h,
      flip: hash2(t.y, t.x) > 0.5,
    });
  }
  if (!images[woods.get(t).kind]) return false;
  paint(woods.get(t));
  return true;
}
export function easternDecor(o) {
  if (!(o.region === 'march' || o.region === 'glass')) return false;
  if (keptClear(o.x, o.y)) return true;
  const n = hash2(o.x, o.y);
  if (n < 0.17)
    paint({
      kind: n < 0.07 ? 'peat' : n < 0.11 ? 'slate' : o.region === 'glass' ? 'sunShard' : 'cairn',
      x: o.x,
      y: o.y,
      w: 25 + hash2(o.y, o.x) * 39,
      flip: n < 0.06,
    });
  return true;
}
export function easternWaystone(w, lit) {
  if (!['march', 'glass'].includes(w.id)) return false;
  g.save();
  const c = w.id === 'march' ? '#92cabb' : '#ffd680',
    t = state.time;
  g.scale(1, 0.58);
  g.rotate(0.08 * t);
  g.strokeStyle = lit ? c : '#d6a55e';
  g.lineWidth = 1.4;
  for (let i = 0; i < 12; i++) {
    g.beginPath();
    g.arc(0, 0, 34, (i * tau) / 12, (i * tau) / 12 + 0.34);
    g.stroke();
    g.rotate(tau / 12);
    g.fillStyle = c;
    g.fillRect(28, -1, 4, 2);
  }
  g.restore();
  return true;
}
export function eastAir() {
  if (cam.x + W < 48500 || !eastAt(cam.x + W / 2, cam.y + H / 2)) return;
  const t = state.time;
  g.save();
  for (let i = 0; i < 51; i++) {
    const a = hash2(i, 58),
      b = hash2(i, 40);
    const x = ((a * 1120 + cam.x * 0.78 + t * (1.6 + a * 4)) % 1120) + cam.x - W * 0.09;
    const y = ((b * 820 + cam.y * 0.6 - t * (3 + b * 7) + 1e6) % 820) + cam.y - 45;
    if (x > cam.x + W + 4 || y > cam.y + H + 4) continue;
    g.fillStyle = i % 5 ? '#e1efec' : '#ffdea4';
    g.globalAlpha = 0.12 + 0.42 * (0.5 + 0.5 * sin(t + i));
    g.beginPath();
    g.arc(x, y, 0.34 + 0.93 * b, 0, tau);
    g.fill();
  }
  g.restore();
}
// Keep distant masonry compressed until the party or the atlas approaches the east.
let preparing;
function prepareEast() {
  return (preparing ??= Promise.allSettled(
    Object.keys(anchors).map(async (key) => {
      const img = new Image();
      img.src = globalThis.__riftArt?.['east-' + key] || './assets/east-' + key + '.webp';
      await img.decode();
      img.reduced = await reducedSize(img, key);
      img.shade = groundShade(img.reduced);
      images[key] = img;
    }),
  ));
}
export async function setupCourt() {
  if (globalThis.__eastTest) await prepareEast();
  depthSource((add) => {
    if (cam.x + W < 45500 || cam.y > 34000) return;
    if (!preparing) prepareEast();
    if (cam.x + W < 48000) return;
    eachVisibleEast(cam.x, cam.y, W, H, (o) => {
      const reach = lamps.has(o.kind) ? Math.max(117, o.w) : o.w;
      if (o.x < cam.x - reach || o.x > cam.x + W + reach || o.y < cam.y - 95 || o.y > cam.y + H + 192 + o.w * 1.42) return;
      add(o.y, paint, o);
    });
  });
}

// Atlas miniatures use the actual travel positions. Quest glyphs, waypoints, fog and the player's pin draw on top.
export function eastChart(g, k, put, small) {
  if (k < 0.011) return;
  if (!small && !preparing) prepareEast();
  g.save();
  g.imageSmoothingQuality = 'high';
  const occupied = [];
  for (const [i, [name, , x, y, art]] of easternPlaces.entries()) {
    if (((i === 1 || i === 2) && k < 0.06) || (i === 3 && k < 0.037)) continue;
    if (occupied.some(([a, b]) => Math.hypot(a - x, b - y) * k < 28)) continue;
    occupied.push([x, y]);
    const im = images[art];
    if (!im) continue;
    const d = small ? 19 : Math.min(47, 19 + 200 * k);
    const w = (d * im.width) / Math.max(im.width, im.height),
      h = (d * im.height) / Math.max(im.width, im.height);
    put(x, y, name, (a, b) => {
      g.shadowBlur = 3;
      g.shadowColor = '#071019';
      g.shadowOffsetY = 2;
      g.drawImage(im.reduced, a - w / 2, b - h * 0.85, w, h);
    });
  }
  g.restore();
}

// The live ridges keep the campaign peak centres and solid collision radii. The atlas still uses small ink glyphs.
export function easternSummit(p, v, geology, r) {
  if (!eastAt(p.x, p.y)) return false;
  const kind = geology === 'glass' ? 'mesa' : v % 3 ? 'crag' : 'scree';
  if (!images[kind]) return false;
  paint({ x: p.x, y: p.y, kind, flip: v % 2 === 1, w: r * (2.4 + 0.27 * hash2(p.y, p.x)) });
  return true;
}
// Release graphics on permanent navigation. A cached page can be restored intact.
if (typeof window !== 'undefined')
  window.addEventListener('pagehide', ({ persisted }) => {
    if (persisted) return;
    for (const art of Object.values(images)) art.reduced?.close?.();
    stamps.clear();
  });
