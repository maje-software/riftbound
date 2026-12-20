// Decode active riders only. Completed sheets use projected foot and wrist anchors from the rig baker.
import { trialEnabled } from '../ui/modelTrial.js';
import { outriderFrames } from './outriderFrames.js';
import { reliquary } from './reliquary.js';
import { steed, strideOf, bridleView, footfall } from './steedRigs.js';
import { plume, wingView } from './wingRigs.js';
const { cos, sin, PI } = Math,
  tau = PI * 2;
const sheets = new Map();
const cycle = (a, n) => ((Math.round((n * a) / tau) % n) + n) % n;
export function prepareTack(name) {
  if (!trialEnabled || !outriderFrames[name]) return;
  let item = sheets.get(name);
  if (item) {
    if (sheets.size >= 12) {
      sheets.delete(name);
      sheets.set(name, item);
    }
    return item.ready;
  }
  const img = new Image();
  img.src = globalThis.__riftArt?.['canter-' + name] || './assets/canter-' + name + '.webp';
  item = {};
  item.ready = img.decode().then(
    () => {
      item.image = img;
      return true;
    },
    () => false,
  );
  sheets.set(name, item);
  // This browser may keep many journeys' worth of equipment around. Limit its resident pose sheets.
  if (sheets.size > 12) sheets.delete(sheets.keys().next().value);
  return item.ready;
}
function stamp(g, key, frame, x, y) {
  const sheet = sheets.get(key)?.image;
  if (!sheet) return false;
  const [l, t, w, h, ax, ay] = outriderFrames[key][frame];
  g.drawImage(sheet, l, t, w, h, x - ax * 0.5, y - ay * 0.5, w * 0.5, h * 0.5);
  return true;
}
const aura = { saint: '#ffe4a4', grave: '#95ebd4', ember: '#ff8830', veil: '#cabdff', glasswing: '#75fad6' };
function embers(g, k, t, gait) {
  const color = aura[k];
  if (!color) return;
  const opacity = g.globalAlpha;
  for (let i = 0; i < 8; i++) {
    const phase = t * 1.63 + i * 0.125,
      q = phase - Math.floor(phase);
    const x = -24 - (8 + 26 * gait) * q + 3 * sin(3 * i + q * 2),
      y = 6 - 18 * q + 5 * cos(i * 5 + q * 5);
    g.globalAlpha = opacity * (1 - q) * (0.32 + 0.49 * gait);
    g.fillStyle = i % 2 ? color : '#ffedd7';
    g.beginPath();
    g.ellipse(x, y, 0.39 + 1.4 * (1 - q), 0.6 + 2.5 * (1 - q), 0.42 + q * 0.41, 0, tau);
    g.fill();
  }
  g.globalAlpha = opacity;
}
// At rest, ease into a separate breathing loop. The same distance drives both the feet and saddle.
export function canter(g, k, t, gait, hit, stride, turn = 0) {
  if (!trialEnabled || !outriderFrames[k]) return null;
  prepareTack(k);
  const run = gait > 0.18;
  const f = run ? (stride ?? t * (k === 'bear' || k === 'cow' ? 9 : 13)) : t * 2.38;
  const n = run ? 28 : 12;
  const i = cycle(f, n),
    frame = run ? i + 12 : i;
  const pose = strideOf(k, f, run);
  const sampled = strideOf(k, (i * tau) / n, run);
  const centre = 18.4,
    projected = cos(bridleView.elev);
  // Blend the saddle continuously as movement eases in or settles, including its support phase.
  const idle = run ? Math.sin(t * 2.38) * 0.62 : pose.bob;
  const ease = run ? Math.min(1, (gait - 0.18) / 0.68) : 0;
  const rise = (idle + (pose.bob - idle) * ease * ease * (3 - 2 * ease)) * projected;
  // Each contact shadow grows as the hoof closes the last few inches to the floor.
  if (k !== 'mule' && k !== 'porter' && k !== 'lancer') tracks(g, sampled, turn);

  g.save();
  g.imageSmoothingEnabled = true;
  g.imageSmoothingQuality = 'low';
  // Bank a little on diagonal runs. Ground contact remains at the centre of the footfall.
  g.translate(0, -rise);
  if (turn) g.transform(1, 0.096 * turn, 0, 1, 0, 0);
  if (hit) g.filter = 'brightness(1.6)';
  if (!stamp(g, k, frame, 0, centre + sampled.bob * projected)) {
    // Keep the exact silhouette while a new atlas is decoding. No transition into the old model.
    g.translate(0, centre + rise);
    const mesh = reliquary(g, { ...bridleView, detail: 2 });
    steed(mesh, pose);
    mesh.finish();
  }
  g.restore();
  embers(g, k, t, gait);
  g.translate(0, -rise);
  return rise;
}
const hoofShadow = {};
function tracks(g, pose, turn) {
  if (!hoofShadow.stamp) {
    const canvas = document.createElement('canvas');
    canvas.width = 160;
    canvas.height = 64;
    const h = canvas.getContext('2d');
    h.setTransform(80, 0, 0, 32, 80, 32);
    const fill = h.createRadialGradient(0, 0, 0, 0, 0, 1);
    fill.addColorStop(0, '#07061599');
    fill.addColorStop(0.43, '#07061569');
    fill.addColorStop(1, '#07061500');
    h.fillStyle = fill;
    h.fillRect(-1, -1, 2, 2);
    hoofShadow.stamp = canvas;
  }
  g.save();
  g.translate(0, 18.4);
  g.transform(1, 0.096 * turn, 0, 1, 0, 0);
  const b = cos(bridleView.face),
    q = sin(bridleView.face),
    a = g.globalAlpha;
  g.globalAlpha = a * 0.72;
  g.drawImage(hoofShadow.stamp, -42, -10, 82, 21);
  for (const f of [true, false])
    for (const side of [-1, 1]) {
      const {
        toe: [x, y],
        returning: z,
      } = footfall(pose, side, f);
      g.globalAlpha = a * (1 - 0.88 * z);
      const u = b * x - q * y,
        v = sin(bridleView.elev) * (q * x + b * y);
      g.drawImage(hoofShadow.stamp, u - 7, v - 2, 14, 5);
    }
  g.restore();
}
export function feather(g, race, phase) {
  if (!trialEnabled) return false;
  const key = outriderFrames['wing-' + race] ? 'wing-' + race : 'wing-human';
  prepareTack(key);
  const origin = 45 * cos(wingView.elev);
  g.save();
  g.imageSmoothingEnabled = true;
  g.imageSmoothingQuality = 'low';
  if (!stamp(g, key, cycle(phase, 24), 0, origin)) {
    g.translate(0, origin);
    const mesh = reliquary(g, { ...wingView, detail: 2 });
    plume(mesh, race, phase);
    mesh.finish();
  }
  g.restore();
  return true;
}
