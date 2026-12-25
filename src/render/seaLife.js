// Swimming silhouettes. Every school follows a continuous orbit in world space, independent of the simulation RNG.
import { hash2 as noise, terrainSmooth as smooth } from '../core/math.js';
import { plane, stroke, spot, gem } from './travertine.js';
import { light, linear } from './gradients.js';
import { frontSettings } from '../save/settings.js';

const { sin, cos, PI } = Math,
  ink = '#082337',
  white = '#eaffed';
const fins = [
  ['#ff7c42', '#ffdc77', '#ac383b', '#fff1ce'],
  ['#25cef1', '#c1ffff', '#1567b6', '#ffdf5e'],
  ['#fb587e', '#fff199', '#992f66', '#ff8dca'],
  ['#85de89', '#e7ffbe', '#24807e', '#26dfa1'],
  ['#6983ef', '#9efffa', '#433080', '#ffc872'],
];
export function fish(g, x, y, s, angle, t, i = 0) {
  const [a, b, c, f] = fins[i % fins.length],
    beat = sin(t),
    tail = beat * 6;
  g.save();
  g.translate(x, y);
  g.rotate(angle);
  g.scale(s * (0.96 + 0.04 * cos(t * 2)), s * (cos(angle) < 0 ? -1 : 1));
  const tall = i % 3 === 1;
  if (tall) g.scale(0.88, 1.32);
  plane(g, c, -6, -4, -9, -11, 2, -9, 6, -6);
  plane(g, f, -9, 0, -22, tail - 7, -19, tail, -23, tail + 8);
  plane(g, c, -14, 1, -22, tail - 7, -16, tail + 1, -23, tail + 8);
  g.beginPath();
  g.moveTo(-15, tail * 0.37);
  g.quadraticCurveTo(0, -15, 13, -2);
  g.lineTo(14, 1);
  g.quadraticCurveTo(3, 13, -15, tail * 0.37);
  g.fillStyle = a;
  g.fill();
  g.strokeStyle = '#073447ab';
  g.lineWidth = 1.2;
  g.stroke();
  plane(g, b, -11, 1, 2, 4, 13, 0, 7, 5, -2, 6);
  stroke(g, 1.55, b, -9, -3, 0, -6, 7, -4);
  if (i % 2 === 0) {
    for (const u of [3, -5]) stroke(g, 2.7, i ? c : white, u, -5, u - 2, -1, u, 4);
  } else stroke(g, 2, c, -10, 0, 2, -2, 6, -2);
  plane(g, f, 2, 0, -5, 2 + beat, -8, 5 + beat * 3, -1, 3);
  spot(g, 8, -1, 2.4, 2.4, ink);
  spot(g, 8.4, -1.7, 0.85, 0.85, white);
  g.restore();
}
export function shoal(g, x, y, seed, t, n, scale, hero) {
  const i = Math.floor(seed * 111) % 5,
    phase = seed * 143;
  const a = t * 0.39 + phase,
    angle = Math.atan2(0.5 * cos(a * 2), cos(a));
  const u = x + sin(a) * 107,
    v = y + sin(a * 2) * 30;
  for (let j = 0; j < n; j++) {
    const drift = t * 1.3 + phase + j * 1.9;
    let px = u + (noise(j, 7) - 0.5) * 156 + sin(drift) * 12,
      py = v + (noise(j, 23) - 0.5) * 89 + cos(drift) * 11;
    let turn = angle + 0.18 * sin(drift);
    if (hero) {
      const dx = px - hero.x,
        dy = py - hero.y,
        d = Math.hypot(dx, dy);
      const f = 1 - smooth(16, 166, d);
      px += dx * f * 1.35;
      py += dy * f * 1.35;
      const delta = Math.atan2(dy, dx) - turn;
      turn += Math.atan2(sin(delta), cos(delta)) * f;
    }
    const s = scale * (0.54 + 0.62 * noise(j, 15));
    spot(g, px + 8, py + 14, 12 * s, 4 * s, '#021e3745');
    fish(g, px, py, s, turn, drift * 6 + j, i);
  }
}
// A spotted whale shark. Each cross section follows the spine a little later than the one ahead of it.
export function leviathan(g, x, y, t, s, angle) {
  g.save();
  g.translate(x, y);
  g.rotate(angle);
  g.scale(s, s);
  const beat = t * 1.75;
  const bend = (u) => sin(beat - u * 4.2) * u * u * 69;
  const body = linear(0, -70, 0, 66, '#1e8292', '#17496f', '#163555');
  const rim = '#78e2dc',
    shade = '#09293f';
  const tail = bend(1);
  plane(g, shade, -231, tail, -325, tail - 119, -297, tail - 49, -270, tail, -293, tail + 73);
  plane(g, '#28637d', -235, tail, -319, tail - 107, -288, tail - 44, -265, tail, -290, tail + 65);
  stroke(g, 3, rim, -242, tail, -319, tail - 107);
  for (const k of [-1, 1]) {
    g.save();
    g.scale(1, k);
    const flex = sin(beat - 0.5) * 19;
    plane(g, shade, 92, 28, 19, 119 + flex, -90, 162 + flex, -39, 94, -24, 44);
    plane(g, '#236385', 85, 28, 13, 116 + flex, -83, 157 + flex, -23, 85, -18, 37);
    plane(g, '#36879b', 76, 38, 5, 106 + flex, -83, 157 + flex, -18, 89);
    stroke(g, 3, rim, 86, 36, 16, 116 + flex, -83, 157 + flex);
    plane(g, '#19516b', -98, 12 + k * bend(0.72), -169, 76 + k * bend(0.8), -152, 19 + k * bend(0.78));
    for (let j = 0; j < 14; j++) spot(g, 8 - 4 * j + 13 * sin(j * 32), 63 + 5 * j + flex * 0.5, 2.7, 2.2, '#abf6ddac');
    g.restore();
  }
  const flank = (u, k) => [213 - 460 * u, bend(u) + k * (7 + 68 * Math.pow(sin(PI * u), 0.51) * (1.52 - 1.5 * u))];
  g.beginPath();
  for (const k of [-1, 1]) for (let i = 0; i <= 50; i++) g.lineTo(...flank(k === 1 ? 1 - i / 50 : i / 50, k));
  g.closePath();
  g.fillStyle = body;
  g.fill();
  g.lineWidth = 5;
  g.strokeStyle = shade;
  g.stroke();
  g.save();
  g.clip();
  for (let i = 0; i < 28; i++) {
    const u = i / 28;
    const [x, v] = flank(u, 1);
    stroke(g, 4, '#93e4dd29', x + 6, -95, x - 8, bend(u), x + 6, 95);
    for (let j = -5; j <= 5; j++) {
      const r = 1.7 + 2.5 * noise(i + 7, j);
      spot(g, x + noise(i, j) * 9, bend(u) + j * (v - bend(u)) * 0.173 + noise(j, i) * 6, r, r * 0.86, '#9ce9ddaf');
    }
  }
  for (const k of [-1, 1]) {
    g.beginPath();
    for (let i = 0; i <= 50; i++) g.lineTo(...flank(i / 50, k));
    g.strokeStyle = k > 0 ? '#80bad1' : '#a6fcde';
    g.lineWidth = 9;
    g.stroke();
    for (let j = 0; j < 5; j++) stroke(g, 4, shade, 114 - j * 9, 60 * k, 125 - j * 9, 40 * k);
    spot(g, 163, k * 59, 11, 8, ink);
    spot(g, 165, k * 58, 6, 5, '#ffce69');
    spot(g, 167, k * 58, 3.4, 4, ink);
  }
  stroke(g, 6, shade, 186, -39, 197, 0, 186, 39);
  g.restore();
  plane(g, shade, 45, 0, -51, -21, -96, -5, -49, -3);
  plane(g, '#378696', 45, 0, -57, -26, -83, -16, -49, -10);
  stroke(g, 2.7, rim, 43, -1, -57, -26, -83, -16);
  g.restore();
}
export function manta(g, x, y, t, s) {
  g.save();
  g.translate(x, y);
  g.scale(s, s);
  stroke(g, 3, ink, -10, 0, -75, 3, -129, sin(t) * 14, -166, sin(t - 1) * 21);
  for (const k of [-1, 1]) {
    g.save();
    g.scale(1, k);
    const wing = sin(t * 2.6) * 21;
    plane(g, ink, 55, 0, 44, 29, 19, 60, 4, 95 + wing, -38, 55, -63, 0);
    plane(g, '#235e86', 55, 0, 34, 38, 4, 90 + wing, -23, 40, -56, 0);
    plane(g, '#318fa1', 37, 32, 4, 90 + wing, -8, 44);
    stroke(g, 2, '#a9fafa', 44, 26, 4, 91 + wing);
    stroke(g, 6, '#265e79', 36, 12, 64, 20, 78, 13);
    for (let j = 0; j < 11; j++) spot(g, -25 + j * 5, 8 + sin(j * 5) * 5, 2, 2, '#7cf3ef');
    g.restore();
  }
  spot(g, 5, 0, 31, 9, '#1d4874');
  g.restore();
}
// The glow, limbs, bell and shine of a jellyfish.
const VIOLET = ['#e88bff6a', '#fbbdf9c2', '#de89efac', '#ffe7fc98'];
// A jellyfish on its own slow loop around (x, y). Each stroke squeezes the bell, shoots it forward, then lets it glide out
// with its limbs trailing while the bell opens again. The seed picks its loop, pace and direction.
export function jelly(g, x, y, t, s, seed = 0, [halo, limb, dome, shine] = VIOLET) {
  const a = noise(seed, 3),
    b = noise(seed, 61),
    way = b < 0.5 ? -1 : 1;
  const clock = t / (2.1 + a * 0.9) + b * 7,
    stroked = Math.floor(clock),
    f = clock - stroked;
  // The distance covered within one stroke, from 0 to 1. Its speed starts and ends low and peaks at a third of the stroke.
  const u = f * (2 - f),
    gone = 0.15 * f + 0.85 * (u - sin(2 * PI * u) / (2 * PI)),
    flow = (0.15 + 1.7 * (1 - f) * (1 - cos(2 * PI * u))) / 2.6;
  const squeeze = smooth(0, 0.25, f) * (1 - smooth(0.32, 0.96, f));
  const lap = (way * (stroked + gone) * 2 * PI) / (9 + Math.floor(a * 4)) + b * 40,
    rx = 130 * s,
    ry = 80 * s;
  g.save();
  g.translate(x + cos(lap) * rx, y + sin(lap) * ry);
  g.rotate(Math.atan2(way * cos(lap) * ry, -way * sin(lap) * rx) + PI / 2); // it swims towards its own -y
  g.scale(s, s);
  light(g, 0, 3, 48, halo);
  const r = 17.5 - squeeze * 6,
    h = 16 + squeeze * 7,
    trail = 35 + flow * 21;
  g.beginPath();
  for (let j = -2; j <= 2; j++) {
    const root = j * r * 0.36,
      spread = j * (8 - flow * 5),
      sway = (8 - flow * 5) * sin(t * 2.3 + j * 0.8);
    g.moveTo(root, 1);
    g.bezierCurveTo(
      root + spread * 0.4 - sway,
      trail * 0.35,
      root + spread + sway,
      trail * 0.65,
      root + spread + way * 8 - sway * 0.6,
      trail + 5 * noise(j, seed),
    );
  }
  g.lineWidth = 1.6;
  g.strokeStyle = limb;
  g.stroke();
  g.beginPath();
  g.moveTo(-r, 4);
  g.bezierCurveTo(-r * 1.06, -h, r * 1.06, -h, r, 4);
  g.quadraticCurveTo(0, 9 - squeeze * 5, -r, 4);
  g.fillStyle = dome;
  g.fill();
  spot(g, -r * 0.2, -h * 0.4, r * 0.5, 3.6, shine);
  stroke(g, 2, white, -r + 1, 4, -r * 0.35, 7 - squeeze * 3, r * 0.35, 7 - squeeze * 3, r - 1, 4);
  g.restore();
}
// Use only ocean cells, or a clipped sea mask provided by the mainland painter.
export function seaSchools(g, left, top, w, h, t, dry, hero) {
  const low = frontSettings.quality === 'low';
  for (let i = Math.floor((left - 218) / 430); i <= (left + w + 218) / 430; i++)
    for (let j = Math.floor((top - 124) / 320); j <= (top + h + 124) / 320; j++) {
      const seed = noise(i, j + 51);
      if (seed < (low ? 0.78 : 0.6)) continue;
      const x = i * 430 + 185,
        y = j * 320 + 145;
      if (dry?.(x, y)) continue;
      g.save();
      g.globalAlpha *= 0.62 + seed * 0.28;
      if (seed > 0.962) manta(g, x + sin(t * 0.4) * 91, y + cos(t * 0.9) * 24, t + seed * 66, 0.48);
      else shoal(g, x, y, seed, t, low ? 4 : 8, 0.53 + seed * 0.36, hero);
      g.restore();
    }
}
