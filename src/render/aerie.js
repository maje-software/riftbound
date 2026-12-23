// The sea of clouds, its floating ports and navigational instruments for the Sky Relay.
import { field } from './drift.js';
import { hour, sunlight } from '../world/day.js';
import { H, W, cam, ctx as g } from './canvas.js';
import { state, player } from '../core/state.js';
import { SKY } from '../core/constants.js';
import { prettyKey } from '../ui/bindings.js';
import { progress } from '../player/progress.js';
import { hash2 } from '../core/math.js';
import { SANCTUM, sailCourse, launchPad } from '../world/sky.js';
import { picked } from '../world/resonance.js';
import { glow, plaque } from './landscape.js';
import { still } from './battlePaint.js';
import { keep } from './gradients.js';
import { line as l, shape as p, oval as o } from './horses.js';

const tau = Math.PI * 2,
  ink = '#211d44',
  blue = '#183e65',
  gold = '#f4ae51',
  cream = '#ffeab1';
function ring(x, y, w, h, col, thick = 2, tilt = 0) {
  g.beginPath();
  g.ellipse(x, y, w, h, tilt, 0, tau);
  g.strokeStyle = col;
  g.lineWidth = thick;
  g.stroke();
}
function starPath(x, y, s) {
  g.moveTo(x, y - s);
  g.lineTo(x + s * 0.22, y - s * 0.2);
  g.lineTo(x + s * 0.75, y);
  g.lineTo(x + s * 0.22, y + s * 0.2);
  g.lineTo(x, y + s);
  g.lineTo(x - s * 0.22, y + s * 0.2);
  g.lineTo(x - s * 0.75, y);
  g.lineTo(x - s * 0.22, y - s * 0.2);
  g.closePath();
}
function star(x, y, s, col = cream) {
  g.beginPath();
  starPath(x, y, s);
  g.fillStyle = col;
  g.fill();
}
// The stars of the sky, [x, y, size], and the far islands, [x, y], each in the period of its field.
const STARS = Array.from({ length: 95 }, (_, i) => [hash2(i, 30) * 1580, hash2(i, 29) * 910, 2 + 5 * (i % 11 === 0)]),
  ISLES = Array.from({ length: 11 }, (_, i) => [hash2(i, 50) * 2120, hash2(i, 51) * 1400]);
let twinkle = 1;
const addStar = (x, y) => starPath(x, y, twinkle);
function isle() {
  g.lineJoin = 'miter';
  g.lineCap = 'butt';
  p('#20215f5e', [-146, -5], [108, -8], [40, 152], [2, 127], [-39, 196]);
  o(-13, -9, 137, 42, '#8ac2ec55');
  for (const m of [-1, 0, 1]) {
    const dy = m ? -68 : -136;
    p('#3546798a', [m * 61 - 22, 0], [m * 61 - 16, dy], [m * 61, dy - 60], [m * 61 + 26, dy + 6], [m * 61 + 26, 0]);
    l('#edc4fc66', 6, [m * 61 - 17, -20], [m * 61 - 17, dy], [m * 61, dy - 60]);
  }
}
export function firmament() {
  const t = state.time;
  g.save();
  g.translate(cam.x, cam.y);
  g.fillStyle = keep('firmament ' + W + ' ' + H, () => {
    const v = g.createLinearGradient(0, 0, W * 0.26, H);
    v.addColorStop(0, '#252458');
    v.addColorStop(0.44, '#345490');
    v.addColorStop(0.84, '#4a9bac');
    v.addColorStop(1, '#ebb59d');
    return v;
  });
  g.fillRect(-60, -60, W + 120, H + 120);
  const night = 1 - sunlight(),
    h = hour(),
    twilight = Math.sin(Math.PI * night);
  g.globalAlpha = 0.32 * twilight;
  g.fillStyle = '#e1786e';
  g.fillRect(-60, -60, W + 120, H + 120);
  g.globalAlpha = 0.58 * night;
  g.fillStyle = '#100e37';
  g.fillRect(-60, -60, W + 120, H + 120);
  g.globalAlpha = 0.18 + 0.82 * night;
  g.beginPath();
  STARS.forEach(([x, y, size], i) => {
    twinkle = size * (0.9 + Math.sin(i + t * 2) * 0.22);
    field(x, y, 0.095, 1580, 910, 9, 9, addStar);
  });
  g.fillStyle = '#fffbcab3';
  g.fill();
  g.globalAlpha = 1;
  const x = W * (0.32 + 0.14 * Math.sin(((h - 6) * Math.PI) / 12)) - cam.x * 0.0011 + 60,
    y = H * (0.23 + 0.08 * twilight) - (cam.y - SKY) * 0.0017,
    s = H * 0.132;
  glow(x, y, s * 2.4, '#ffbd98', 0.7);
  o(x, y, s, s, '#fdda9b');
  g.globalAlpha = night;
  o(x, y, s, s, '#d6f1ff');
  o(x + s * 0.28, y - s * 0.2, s * 0.95, s * 0.95, '#2e335e');
  g.globalAlpha = 1;
  ring(x, y, s * 1.7, s * 0.21, '#fdf1b796', 3, -0.33);
  ring(x, y, s * 1.58, s * 0.18, '#fdf1b785', 1, -0.33);
  for (let i = 0; i < 6; i++) {
    g.beginPath();
    g.moveTo(-70, H * (0.4 + i * 0.017));
    g.bezierCurveTo(
      W * 0.48,
      H * (0.36 + 0.14 * Math.sin(0.25 * t)),
      W * 0.7,
      H * (0.18 + 0.07 * Math.sin(0.17 * t + i * 0.05)),
      W + 90,
      H * (0.25 - i * 0.03),
    );
    g.strokeStyle = i % 2 ? '#5ef8fb12' : '#ebb0fc16';
    g.lineWidth = i * 2 + 12;
    g.stroke();
  }
  ISLES.forEach(([u, w], i) => {
    const k = 0.26 + i / 26;
    field(u, w, k, 2120, 1400, 171, 216, (a, b) => {
      g.save();
      g.translate(a, b + Math.sin(t * 0.56 + i) * 7);
      g.scale(k, k);
      still('sky isle', 310, 410, 205, isle);
      g.restore();
    });
  });
  g.restore();
}
export function airship() {
  const t = state.time,
    span = 3300;
  const x = ((t * 34 - 0.4 * (cam.x + W / 2) + span * 70) % span) - span / 2 + W / 2,
    y = H * 0.66 + Math.sin(t * 0.22 - cam.y * 0.0015) * H * 0.22;
  g.save();
  g.translate(x + cam.x, y + cam.y + 7 * Math.sin(t * 1.05));
  g.scale(0.74, 0.74);
  g.rotate(0.046 * Math.sin(t));
  for (const d of [-1, 1]) l(ink, 3, [d * 124, -87], [d * 48, 24], [d * 31, -45]);
  p('#932b4c', [-132, -78], [-215, -125], [-182, -70], [-213, -22], [-131, -44]);
  for (const [k, w, col] of [
    [0, 68, ink],
    [-1, 64, '#9e3852'],
    [-10, 53, '#d95b59'],
    [-22, 34, '#f6ad65'],
    [-31, 16, '#ffe6ad'],
  ])
    o(0, k - 72, 167 - Math.abs(k) * 0.84, w, col);
  for (const i of [-2, -1, 0, 1, 2]) ring(58 * i, -72, 16, 65 - Math.abs(i) * 9, '#65303d99', 5);
  l(ink, 14, [-161, -62], [0, -53], [161, -62]);
  l(gold, 6, [-160, -64], [0, -55], [161, -64]);
  star(0, -86, 35);
  g.fillStyle = blue;
  g.fillRect(-60, -3, 95, 28);
  p(ink, [-112, 1], [-23, 15], [121, 0], [86, 44], [-49, 48]);
  p('#7b4048', [-95, 8], [-20, 20], [107, 7], [83, 28], [-60, 35]);
  l(gold, 5, [-103, 4], [-25, 19], [113, 4]);
  for (let i = -3; i < 4; i++) o(i * 17, 27, 4, 4, cream);
  g.translate(-112, 9);
  g.scale(1, Math.cos(t * 10));
  o(0, 0, 9, 46, cream);
  g.restore();
}
function spire(x, y, s) {
  g.save();
  g.translate(x, y);
  g.scale(s, s);
  o(14, 6, 43, 15, '#20224455');
  p(ink, [-33, 0], [-24, -80], [24, -80], [33, 0]);
  p('#756596', [-29, -3], [-21, -76], [20, -76], [28, -3]);
  p('#ddd2b2', [-28, -4], [-20, -74], [4, -74], [4, -4]);
  p(blue, [-10, -3], [-10, -43], [0, -59], [10, -43], [10, -3]);
  star(0, -32, 9);
  p(ink, [-41, -75], [0, -174], [44, -75], [0, -64]);
  p('#187389', [-34, -78], [0, -166], [35, -78], [0, -70]);
  p('#43c3be', [-31, -79], [0, -166], [-4, -75]);
  l(gold, 4, [-37, -77], [0, -69], [38, -77]);
  star(0, -167, 16);
  const d = 6 * Math.sin(state.time * 3 + x);
  p('#ce4263', [0, -159], [31, -147 + d], [55, -148 + d], [43, -137 + d], [54, -128 + d], [28, -126 + d], [0, -138]);
  star(22, -138 + d * 0.8, 7);
  g.restore();
}
function aeolian(x, y, r, col, angle) {
  g.save();
  g.translate(x, y);
  g.rotate(angle);
  ring(0, 0, r, r, ink, 8);
  ring(0, 0, r, r, gold, 4);
  ring(0, 0, r * 0.86, r * 0.86, col, 2);
  for (let k = 0; k < 12; k++) {
    g.rotate(tau / 12);
    l(cream, k % 3 ? 2 : 4, [0, -r], [0, -r * (k % 3 ? 0.88 : 0.76)]);
    if (k % 3 === 0) star(0, -r, 11, col);
  }
  g.restore();
}
function temple(o1) {
  const t = state.time;
  for (const d of [-1, 1]) {
    spire(d * 153, -159, 0.85);
    spire(d * 242, -85, 0.52);
    for (let i = 0; i < 7; i++) {
      const x = d * (25 + i * 15),
        y = -210 + i * 4 + Math.sin(i * 0.7 + t * 2) * 2;
      p(ink, [x, y], [x + d * 19, y + 20], [x + d * 42, y - 57 + i * 5], [x + d * 12, y - 38]);
      p(i % 2 ? cream : gold, [x + 3 * d, y], [x + 17 * d, y + 14], [x + d * 39, y - 50 + i * 5], [x + d * 13, y - 34]);
    }
  }
  aeolian(0, -227, 72, '#82ffff', t * 0.19);
  aeolian(0, -227, 53, cream, -t * 0.26);
  glow(0, -227, 90, '#79fcff', 0.8);
  star(0, -227, 49 + Math.sin(t * 2) * 8, '#e9ffff');
  for (let i = -2; i <= 2; i++) star(i * 61, -158 + 16 * Math.sin(0.7 * t + i), 4 + i * i, '#fff5a8');
  const x = launchPad.x - o1.x;
  o(x, 0, 44, 26, ink);
  ring(x, 0, 41, 24, gold, 4);
  star(x, 0, 23);
  for (const d of [-1, 1]) {
    l(ink, 6, [x + d * 38, 2], [x + d * 38, -71]);
    p('#eb654e', [x + d * 39, -71], [x + d * 39, -49], [x + d * 15, -67 + 6 * Math.sin(t * 4)]);
    star(x + d * 38, -72, 11);
  }
  plaque('SKY RELAY  ·  ' + prettyKey('e'), x, 42);
  if (progress().relayBest) plaque('BEST  ' + progress().relayBest.toFixed(2) + 's', x, 64);
}
export function islandArt(h) {
  const t = state.time,
    r = h.r;
  g.save();
  g.translate(h.x, h.y);
  if (h.kind === 'sanctum') temple(h);
  else if (h.kind === 'meadow') {
    const y = -21 + Math.sin(t * 2) * 7;
    if (!picked(h)) {
      glow(0, y, 84, '#ffe3a8', 0.9);
      for (let i = 0; i < 7; i++)
        o(
          14 * Math.cos(i * 0.898 + t),
          y + 14 * Math.sin(i * 0.898 + t),
          7,
          17,
          i % 2 ? '#f996bc' : '#fff0d5',
          i * 0.898 + t + 1.57,
        );
      star(0, y, 14);
      plaque('STAR LILY  ·  ' + Math.min(3, progress().nectar?.length || 0) + ' / 3', 0, -81);
    }
    const x = r * 0.48;
    l(ink, 9, [x, -90], [x, 0]);
    g.translate(x, -92);
    g.rotate(t * 0.98);
    for (let j = 0; j < 4; j++) {
      g.rotate(1.57);
      p(ink, [0, 0], [-9, -56], [16, -69], [12, -33]);
      p(j % 2 ? '#e56756' : cream, [1, 0], [-6, -54], [12, -63], [9, -34]);
    }
    o(0, 0, 9, 9, gold);
  } else if (h.kind === 'storm') {
    const y = -r * 0.7;
    glow(0, y, 126, '#8245ff', 0.68);
    for (let i = 0; i < 8; i++) ring(0, y - i * 7, 13 + i * 7, 7 + i * 2, '#c98affbd', 4, t * 0.6 + i * 0.14);
    star(0, y - 22, 33, '#f3deff');
  } else if (h.kind === 'crystal') {
    for (const d of [-1, 1]) {
      const x = d * r * 0.54,
        y = -r * 0.43 + 10 * Math.sin(t * 1.4 + d);
      glow(x, y, 95, '#96fff5', 0.74);
      p(ink, [x - 23, y], [x, y - 70], [x + 23, y], [x, y + 48]);
      p('#5e67c7', [x - 19, y], [x, y - 62], [x + 19, y], [x, y + 42]);
      p('#acfdf5', [x - 18, y], [x, y - 62], [x, y + 42]);
      star(x - 13, y - 6, 10);
    }
  } else {
    for (const d of [-1, 1]) {
      spire(d * r * 0.41, -r * 0.51, 0.48);
      p('#472d59', [d * r * 0.41, -r * 0.46], [d * r * 0.41 - 15, -r * 0.46 - 47], [d * r * 0.41 + 15, -r * 0.46 - 47]);
    }
    aeolian(0, -r * 0.57, 41, '#ffa99c', t * 0.33);
    star(0, -r * 0.57, 23);
  }
  g.restore();
}
export function navigation() {
  const t = state.time,
    racing = player.sailUntil > t,
    target = racing ? sailCourse[player.sailLeg] : SANCTUM;
  if (!target) return;
  const dx = target.x - player.x,
    dy = target.y - player.y,
    d = Math.hypot(dx, dy),
    a = Math.atan2(dy, dx);
  if (racing) {
    g.save();
    g.translate(target.x, target.y);
    glow(0, 0, 170, '#ffc44a', 0.64);
    aeolian(0, 0, 124, '#fff79d', t * 0.85);
    for (let j = 0; j < 6; j++) star(Math.cos(t + j * 1.047) * 143, Math.sin(t + j * 1.047) * 143, 10);
    plaque('GATE ' + (player.sailLeg + 1), 0, -162);
    g.restore();
    plaque(
      'SKY RELAY   ' + player.sailLeg + ' / ' + sailCourse.length + '     ' + (player.sailUntil - t).toFixed(1) + 's',
      cam.x + W / 2,
      cam.y + H * 0.18,
    );
  }
  if (d < (racing ? 155 : 510)) return;
  const x = player.x + Math.cos(a) * 177,
    y = player.y + Math.sin(a) * 177;
  g.save();
  g.translate(x, y);
  g.rotate(a);
  p(ink, [-17, -15], [19, 0], [-17, 15], [-10, 0]);
  p(racing ? gold : '#87fffa', [-12, -10], [13, 0], [-12, 10], [-6, 0]);
  g.restore();
  plaque((racing ? 'GATE ' : 'SANCTUM ') + Math.round(d / 10) + ' m', x, y + 34, racing ? cream : '#93fcfd');
}
