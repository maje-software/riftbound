// Cathedral plates are independent of the mainland. The map retains its original geometry on a slow first decode.
import { choirData } from './choirData.js';
const art = new Map();
let ready;
export function callChoir() {
  return (ready ??= Promise.allSettled(
    [...Object.keys(choirData), 'agate'].map(async (id) => {
      const key = 'choir-' + id,
        img = new Image();
      img.src = globalThis.__riftArt?.[key] || './assets/' + key + '.webp';
      await img.decode();
      art.set(id, img);
    }),
  ));
}
export const builtChoir = (id) => art.has(id);
export function cathedral(g, id, x, y, width, height, flip = false) {
  if (!ready) callChoir();
  const image = art.get(id);
  if (!image) return false;
  const [ax, ay, w, h] = choirData[id];
  height ||= (width * h) / w;
  g.save();
  g.translate(x, y);
  if (flip) g.scale(-1, 1);
  g.drawImage(image, -ax * width, -ay * height, width, height);
  g.restore();
  return true;
}
let pattern;
export function marble(g) {
  const plate = art.get('agate');
  if (plate) pattern ??= g.createPattern(plate, 'repeat');
  return pattern || '#44485b';
}
// Register the inlaid floor as one image per type. Unused chambers release their canvas after the party has moved on.
const floors = new Map(),
  touched = new Map();
const tau = Math.PI * 2;
function court(r, colour, shade) {
  const c = document.createElement('canvas');
  c.width = c.height = (r + 12) * 2;
  const g = c.getContext('2d');
  g.translate(r + 12, r + 12);
  g.lineCap = g.lineJoin = 'round';
  const circle = (d, w, ink) => {
    g.lineWidth = w;
    g.strokeStyle = ink;
    g.beginPath();
    g.arc(0, 0, d, 0, tau);
    g.stroke();
  };
  const path = (color, stroke, width, ...points) => {
    g.beginPath();
    for (let i = 0; i < points.length; i += 2) g.lineTo(points[i], points[i + 1]);
    if (color) {
      g.closePath();
      g.fillStyle = color;
      g.fill();
    }
    if (width) {
      g.strokeStyle = stroke;
      g.lineWidth = width;
      g.stroke();
    }
  };
  const band = (d, w) => {
    circle(d, w + 3, '#17121fbd');
    circle(d, w, '#775035');
    circle(d + 0.8, w * 0.53, '#c08c56');
    circle(d + w * 0.3, 1.24, '#f8cf91');
  };
  const pearl = (x, y, s) => {
    path('#51353a', '#f6cd86', 1, x, y - 1.4 * s, x + s, y, x, y + 1.4 * s, x - s, y);
    path(colour, null, 0, x, y - s, x + 0.52 * s, y, x, y + s, x - 0.52 * s, y);
    path('#9efffb8d', null, 0, x, y - s, x, y + s, x - 0.52 * s, y);
  };
  g.save();
  g.beginPath();
  g.arc(0, 0, r, 0, tau);
  g.clip();
  g.fillStyle = marble(g);
  g.fillRect(-r, -r, r * 2, r * 2);
  let d = 60;
  let k = 0;
  while (d < r) {
    const step = k % 3 ? 71 : 88;
    circle(d, 2.71, '#171623b8');
    circle(d + 1.8, 1.25, '#e4ddba82');
    const n = Math.max(6, Math.floor((tau * d) / 89));
    for (let i = 0; i < n; i++) {
      g.save();
      g.rotate((tau * (i + 0.5 * (k % 2))) / n);
      g.beginPath();
      g.arc(0, 0, d + 1.4, 0, tau / n);
      g.arc(0, 0, d + step - 1.4, tau / n, 0, true);
      g.closePath();
      const value = Math.sin(i * 87.7 + k * 11.83);
      g.fillStyle = value > 0 ? 'rgba(221,203,183,' + 0.086 * value + ')' : 'rgba(22,14,35,' + -0.2 * value + ')';
      g.fill();
      path(null, '#151520a8', 2, d, 0, d + step, 0);
      path(null, '#e6d9cd6f', 1, d, -1.54, d + step, -1.54);
      g.restore();
    }
    d += step;
    k++;
  }
  const depth = g.createRadialGradient(0, 0, 5, 0, 0, r);
  depth.addColorStop(0, shade + 'ab');
  depth.addColorStop(0.75, '#2823413a');
  depth.addColorStop(1, '#0a132caa');
  g.fillStyle = depth;
  g.fillRect(-r, -r, r * 2, r * 2);
  const crown = r > 1000,
    count = crown ? 24 : 16;
  // Recessed glass and mosaic lancets, with a bronze arch cornice round the outer ambulatory.
  for (let i = 0; i < count; i++) {
    g.save();
    g.rotate((i * tau) / count);
    const w = (2.81 * r) / count,
      tip = r - 17,
      mould = tip - 94;
    const glass = g.createLinearGradient(-w, 0, w, 0);
    glass.addColorStop(0, '#1c203d');
    glass.addColorStop(0.47, colour + '40');
    glass.addColorStop(1, '#271f34');
    path(glass, '#171320', 8, 0, -tip, w * 0.85, -mould + 11, 0, -mould + 56, -w * 0.85, -mould + 11);
    path('#2c263e54', '#d69559', 2, 0, -tip, w * 0.85, -mould + 11, 0, -mould + 56, -w * 0.85, -mould + 11);
    path(null, '#b18056', 3, 0, -mould + 28, -w * 0.46, -mould, 0, -tip + 35, w * 0.46, -mould, 0, -mould + 28);
    pearl(0, -mould - 16, 9.4);
    const A = r * 0.43;
    path(i % 2 ? '#16132a3b' : '#ffc88017', '#c3956551', 2, 0, -A, -w * 0.59, -r * 0.624, 0, -mould + 53, w * 0.59, -r * 0.624);
    for (const s of [-1, 1]) {
      path(null, '#f2b2656b', 2, 0, -A, s * w * 0.213, -r * 0.558, 0, -r * 0.676);
      path(null, '#e0bf9965', 1.47, s * w * 0.27, -mould - 36, s * w * 0.35, -mould, s * w * 0.22, -mould + 13);
    }
    g.restore();
  }
  for (const [f, b] of [
    [r - 5, 7],
    [r - 14, 2],
    [r - 87, 8],
    [r - 95, 3],
    [r - 154, 4],
    [r * 0.449, 2.6],
    [r * 0.438, 4.6],
  ])
    band(f, b);
  // Carved edges of the inner rosette break the otherwise level stone.
  const a = r * (crown ? 0.324 : 0.276);
  for (let i = 0; i < 12; i++) {
    g.save();
    g.rotate((tau * i) / 12);
    const w = a * 0.211;
    path('#28243d52', '#221d2db0', 7, 0, -a, w, -a * 0.58, 0, -a * 0.12, -w, -a * 0.58);
    path('#93849a15', '#af7848', 3, 0, -a, w, -a * 0.58, 0, -a * 0.12, -w, -a * 0.58);
    path(null, '#e2bb8679', 1.6, 0, -a * 0.95, w * 0.7, -a * 0.58, 0, -a * 0.18, -w * 0.7, -a * 0.58, 0, -a * 0.95);
    path('#edaa6826', null, 0, -w * 0.52, -a * 0.58, 0, -a * 0.83, 0, -a * 0.27);
    if (crown) {
      const h = a * 0.12;
      g.translate(0, -a * 0.61);
      circle(h, 2, '#e3ac6976');
      circle(h * 0.86, 2, '#332738a2');
      pearl(0, 0, 8);
    }
    g.restore();
  }
  band(a, 5.6);
  band(a * 0.97, 1.5);
  band(a * 0.237, 3.1);
  for (let i = 0; i < 96; i++) {
    g.save();
    g.rotate((tau * i) / 96);
    path(null, '#d9a26ba8', i % 3 ? 1.7 : 2.5, 0, -a - 4, 0, -a - (i % 3 ? 10 : 18));
    g.restore();
  }
  const rays = g.createLinearGradient(-r, -r * 0.42, r, r * 0.42);
  rays.addColorStop(0, '#ffd58e31');
  rays.addColorStop(0.435, '#d4c4ff0d');
  rays.addColorStop(1, '#07091f47');
  g.fillStyle = rays;
  g.fillRect(-r, -r, r * 2, r * 2);
  g.restore();
  return c;
}
export function inlaidFloor(g, r, colour, shade) {
  // Small changes to animated sigils never invalidate the stonework underneath.
  if (!art.has('agate')) return false;
  const id = r + '-' + shade;
  const time = performance.now();
  if (!touched.has(id)) {
    const expire = () => {
      const dt = timeSince(id);
      if (dt < 12000) {
        setTimeout(expire, 12001 - dt);
        return;
      }
      const sheet = floors.get(id);
      if (sheet) sheet.width = 0;
      touched.delete(id);
      floors.delete(id);
    };
    const timeSince = (k) => performance.now() - touched.get(k);
    setTimeout(expire, 12000);
  }
  touched.set(id, time);
  let panel = floors.get(id);
  if (!panel) {
    panel = court(r, colour, shade);
    floors.set(id, panel);
  }
  g.drawImage(panel, -r - 12, -r - 12);
  return true;
}
