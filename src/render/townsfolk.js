// Off-duty workers, lamplighters and patrols. Only ambient residents change places, so quest givers always stay available.
import { ctx as g, W, H, cam } from './canvas.js';
import { line, oval, shape } from './horses.js';
import { pool } from './sunlight.js';
import { CITY } from '../world/city.js';
import { camps } from '../world/homelands.js';
import { strongholds } from '../world/strongholds.js';
import { campfire, cottages } from '../world/emberwatch.js';
import { harbours } from '../world/harbours.js';
import { hour, sunlight } from '../world/day.js';
import { terrainZ } from '../world/elevation.js';
import { terrainSmooth } from '../core/math.js';
import { state, slots } from '../core/state.js';
import { frontSettings } from '../ui/frontierPanel.js';

const ink = '#231925',
  gold = '#e4ae50',
  wool = '#e5d3b8';
const seen = (x, y, r = 85) => x >= cam.x - r && x <= cam.x + W + r && y >= cam.y - r && y <= cam.y + H + r + 200;
const routes = [
  // Path through the streets. Start and end share a short rest before the guard turns.
  ['home', -415, -8, -94, -8, '#357188'],
  ['home', 80, 16, 586, 16, '#40547a'],
  ['home', -20, 235, -20, 780, '#476a92'],
  ['home', 19, -720, 19, -220, '#45658f'],
  ['sun', -760, -28, -344, -28, '#ad2738'],
  ['sun', 293, 7, 770, 7, '#982033'],
  ['moon', -671, -12, -325, -12, '#16788f'],
  ['moon', 280, 15, 654, 15, '#12596e'],
  ['west', 205, 39, 1227, 39, '#377574'],
  ['east', -418, -31, 427, -31, '#266680'],
  ['watch', -77, 157, -77, 316, '#5e7d55'],
];
function lantern(t) {
  const lit = 1 - sunlight();
  g.save();
  g.translate(17, -31);
  g.rotate(Math.sin(7 * t) * 0.17);
  line(ink, 1.5, [0, 0], [-4, 5], [3, 5], [0, 0]);
  shape(ink, [-6, 5], [6, 5], [4, 17], [-4, 17]);
  shape(lit > 0.12 ? '#ff951f' : '#8f8578', [-4, 6], [4, 6], [3, 15], [-3, 15]);
  line(gold, 2, [-5, 5], [5, 5]);
  line(gold, 1.6, [-4, 16], [4, 16]);
  if (lit > 0.1) {
    g.globalAlpha *= lit;
    oval(0, 10, 2.6, 3.6, '#fff7a8');
  }
  g.restore();
}
function instrument(t) {
  const f = Math.sin(t * 11),
    fret = 0.5 + 0.5 * Math.sin(t * 3);
  line(ink, 6, [5, -21], [8, -15], [10 + 5 * fret, -20 - 3 * fret]);
  line('#97562e', 3.6, [5, -21], [8, -15], [10 + 5 * fret, -20 - 3 * fret]);
  line(ink, 6, [-3, -12], [21, -27]);
  line('#b86a36', 3, [-3, -12], [20, -27]);
  oval(-3, -12, 12, 8, ink, -0.35);
  oval(-3, -12, 10, 6.5, gold, -0.35);
  oval(0, -14, 3.5, 3.2, '#5d2d25');
  line(wool, 0.8, [-7, -10], [20, -27]);
  line(ink, 7, [-8, -20], [-12, -17], [-6, -13 + f * 3]);
  line('#915438', 4.5, [-8, -20], [-12, -17], [-6, -13 + f * 3]);
  oval(-6, -13 + f * 3, 3, 3, '#e5b377');
  oval(10 + 5 * fret, -20 - 3 * fret, 3, 3, '#edba73');
}
function splitLog(t) {
  const beat = 0.5 + 0.5 * Math.sin(t * 3.8);
  for (let i = 0; i < 2; i++) {
    oval(24 + i * 6, -2 - i * 10, 9, 7, '#593227');
    oval(24 + i * 6, -3 - i * 10, 8, 5, '#ba8054');
    oval(24 + i * 6, -3 - i * 10, 5, 3, '#f8cf81');
  }
  const wrist = [8 + beat * 2, -25 + beat * 2];
  line(ink, 7, [-6, -21], [1, -15], wrist);
  line('#b56b38', 4.3, [-6, -21], [1, -15], wrist);
  g.save();
  g.translate(...wrist);
  g.rotate(-0.39 + beat ** 3 * 2.05);
  line(ink, 5, [0, 9], [0, -23]);
  line('#d8a15c', 3, [0, 9], [0, -23]);
  shape(ink, [-4, -23], [13, -25], [11, -12], [-4, -17]);
  shape('#bbd5d2', [-2, -22], [11, -23], [10, -14], [-2, -17]);
  oval(0, 1, 3.5, 4, '#ebb580');
  g.restore();
  if (beat > 0.8) {
    const part = Math.min(1, (0.4 - Math.cos(t * 3.8)) * 0.96);
    for (let i = 0; i < 4; i++) oval(27 + part * (i * 7 - 9), -13 - part * (10 + 13 * (i % 2)), 1.6, 1.1, '#f9d580', i);
  }
}
function resident(x, y, routine, coat, face, walk, alpha = 1, size = 1) {
  if (alpha < 0.01 || !seen(x, y)) return;
  const v = y - terrainZ(x, y),
    guard = routine === 'guard',
    bard = routine === 'lute',
    f = state.time,
    t = f + (guard ? 0 : x),
    step = walk * Math.sin(f * 8),
    crouch = bard ? 8 : routine === 'wood' ? 2 : 0;
  // Clear foreground around heroes.
  let opacity = alpha;
  for (const s of slots) {
    const d = Math.hypot(s.avatar.x - x, s.avatar.y - y);
    if (d < 64) opacity *= 0.18 + 0.82 * terrainSmooth(15, 64, d);
  }
  g.save();
  if (guard) {
    const lit = (1 - sunlight()) * opacity;
    g.globalCompositeOperation = 'lighter';
    pool(x + 17 * face, v - 20, 67, 63, '#ffb453', 0.43 * lit);
    pool(x + 21 * face, v, 86, 39, '#ff9e3d', 0.28 * lit);
    g.globalCompositeOperation = 'source-over';
  }
  g.globalAlpha = opacity;
  g.lineCap = 'round';
  g.lineJoin = 'round';
  g.translate(x, v);
  g.scale(size * face, size);
  oval(0, 3, 18, 5, '#140e2382');
  for (const s of [-1, 1]) {
    const dx = s * (4 + step * 5),
      dy = -4 * walk * Math.max(0, Math.cos(f * 8) * s);
    const leg = [
      [4 * s, -10],
      [4 * s + 3 + step * s * 2, -5 + dy * 0.72],
      [dx, -2 + dy],
    ];
    line(ink, 7, ...leg);
    line('#634042', 4, ...leg);
    oval(dx + 1, dy, 4.6, 2.7, '#31232b');
  }
  if (bard) {
    // The seated musician keeps time with a toe.
    line(ink, 7, [-4, -4], [4, 0], [7, 2 + Math.sin(t * 5.5)]);
    line('#855039', 4, [-4, -4], [4, 0], [7, 2 + Math.sin(t * 5.5)]);
  }
  g.translate(0, crouch - Math.abs(step) * 1.9 + Math.sin(t * 2.8) * 0.58);
  if (guard) {
    line('#382034', 5, [-13, -1], [-12, -47]);
    line('#bb8749', 2, [-13, -1], [-12, -46]);
    shape('#ccdfd8', [-17, -45], [-12, -59], [-8, -45], [-12, -40]);
    shape('#7894ac', [-12, -59], [-8, -45], [-12, -40]);
    shape(coat, [-10, -25], [-19 + 2 * step, -3], [2, -5], [5, -21]);
  }
  shape(ink, [-10, -23], [-6, -30], [7, -30], [11, -20], [12, -5], [-12, -5]);
  shape(coat, [-9, -22], [-6, -29], [5, -29], [9, -21], [10, -7], [-10, -7]);
  line('#251929', 4, [-8, -14], [9, -14]);
  line(gold, 2.6, [2, -14], [5, -14]);
  line(wool, 2, [-4, -27], [3, -23], [8, -27]);
  g.save();
  g.translate(1, -29);
  g.rotate(0.075 * step + (bard ? 0.19 * Math.sin(t * 5.5) : guard ? 0.075 * Math.sin(t * 2.1) : 0.21 * Math.sin(t * 3.8)));
  g.translate(-1, 29);
  oval(2, -34, 9, 9, ink);
  oval(3, -34, 7.4, 7.3, '#dd955e');
  oval(4, -35, 6, 5.4, '#ffbf82');
  oval(7, -34, 1.2, Math.sin(t * 1.7) > 0.992 ? 0.24 : 1.8, ink);
  if (guard) {
    oval(1, -38, 10, 7, '#43596e');
    oval(4, -39, 6.5, 4.4, '#aec7cb');
    line(ink, 4, [-9, -36], [12, -36]);
    line(gold, 1.7, [-8, -36], [11, -36]);
    line('#60819b', 4, [-6, -32], [-5, -28]);
    shape(coat, [1, -43], [2, -48], [-9, -50], [-15, -46]);
    line(ink, 1.1, [6, -32], [8, -32]);
    g.restore();
    line(ink, 7, [-7, -24], [-10, -18], [-13, -21]);
    line('#7e99b3', 4, [-7, -24], [-10, -18], [-13, -21]);
    line(ink, 6, [8, -22], [16, -28]);
    line('#7e99b3', 4, [8, -22], [16, -28]);
    oval(-12, -21, 3.2, 4, gold);
    oval(17, -29, 3, 4, '#b79067');
    lantern(f);
  } else {
    oval(-4, -35, 5, 9, '#753926');
    oval(1, -39, 10, 5, coat, 0.09);
    line(gold, 2, [-8, -37], [10, -36]);
    if (bard) line(wool, 2, [-4, -40], [-12, -47]);
    g.restore();
    if (bard) {
      instrument(t);
    } else splitLog(t);
  }
  g.restore();
}
function gathering(x, y, amount, colour) {
  if (!seen(x, y, 195) || amount < 0.01) return;
  resident(x - 54, y - 14, 'lute', colour, 1, 0, amount, 0.99);
  // A member of the watch joins the musician for the evening.
  if (colour === '#a34033') resident(x - 15, y + 64, 'guard', '#325975', 1, 0, amount * 0.96, 0.88);
}
export function townLife() {
  if (!frontSettings.scenery) return;
  const h = hour(),
    evening = terrainSmooth(16, 18.5, h) * (1 - terrainSmooth(22.8, 24, h)),
    daytime = terrainSmooth(5.4, 7.4, h) * (1 - terrainSmooth(16, 17.8, h));
  const centres = {
    home: CITY,
    sun: strongholds[0],
    moon: strongholds[1],
    west: harbours[0],
    east: harbours[1],
    watch: campfire,
  };
  for (let i = 0; i < routes.length; i++) {
    const [place, ax, ay, bx, by, coat] = routes[i],
      c = centres[place];
    if (!seen(c.x, c.y, 1360)) continue;
    const delta = Math.hypot(ax - bx, ay - by),
      duration = delta / 51 + 2;
    const ratio = (state.time / duration + i * 0.485) % 2,
      k = ratio > 1 ? 2 - ratio : ratio;
    const progress = Math.min(1, Math.max(0, (k * duration - 1) / (duration - 2)));
    const x = c.x + ax * (1 - progress) + bx * progress,
      y = c.y + ay * (1 - progress) + by * progress;
    resident(x, y, 'guard', coat, ratio > 1 ? -1 : 1, progress > 0 && progress < 1 ? 1 : 0);
  }
  gathering(campfire.x, campfire.y, evening, '#a34033');
  for (const c of camps) gathering(c.fire.x, c.fire.y, evening, '#515da2');
  for (let i = 0; i < cottages.length; i += 4) {
    const c = cottages[i];
    const sign = i % 8 === 0 ? -1 : 1;
    resident(c.x + sign * 0.26 * c.w, c.y + 45, 'wood', i % 8 === 0 ? '#417156' : '#984949', sign, 0, daytime, 0.9);
  }
}

// A pair of songbirds leaves a tree when a nearby character approaches. Night brings bats with a faster, irregular wingbeat.
export function canopyLife(list) {
  if (!frontSettings.scenery || !list.length) return;
  const t = state.time,
    bat = sunlight() < 0.31;
  g.save();
  for (const [, , o, , z] of list) {
    // Select by tree, not order in the culled depth list. Zooming out must not
    // replace a visible bird with one attached to a newly visible tree.
    if (!o?.tree || o.hp <= 0 || o.id % 9 !== 0) continue;
    const x = o.x,
      y = o.y - z - 74 * o.tree.scale;
    if (!seen(x, y, 256)) continue;
    let flee = 0,
      dir = Math.sin(o.id) * 0.67;
    for (const s of slots) {
      const dx = x - s.avatar.x,
        d = Math.hypot(dx, o.y - s.avatar.y);
      if (d < 220) {
        flee = Math.max(flee, 1 - terrainSmooth(54, 220, d));
        dir = Math.tanh(dx / 112);
      }
    }
    const a = t * 0.36 + o.id,
      flight = terrainSmooth(0.55, 1, Math.cos(a));
    const height = Math.max(flee, flight, bat ? 0.8 : 0);
    const u = x + 92 * Math.sin(a * 2) * height + dir * 144 * flee;
    const v = y - height * (78 + Math.sin(a * 8) * 18);
    if (height < 0.05) continue;
    const flap = Math.sin(t * (bat ? 16 : 12) + o.id) * 6;
    g.globalAlpha = height * 0.87;
    g.translate(u, v);
    for (const s of [-1, 1]) {
      shape(
        bat ? '#27182f' : '#37434f',
        [0, 0],
        [s * 5, -4],
        [s * 13, flap - 3],
        [s * 8, flap * 0.4],
        [s * 7, flap * 0.2 + (bat ? 3 : 0)],
        [s * 2, 3],
      );
      if (!bat) line('#edd0a4', 1.4, [0, 0], [s * 5, -4], [s * 10, flap - 3]);
    }
    oval(0, 1, 2.1, 3.1, bat ? '#150f26' : '#222434');
    g.translate(-u, -v);
  }
  g.restore();
}
