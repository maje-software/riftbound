// The Choir of the Unfinished hangs between evening and night. Glasswork, clocks and four votive chapels mark the walkable floor.
import { cathedral, builtChoir, callChoir, inlaidFloor, marble } from '../render/choir.js';
import { structure } from '../render/masonry.js';
import { ctx as g, cam, W, H } from '../render/canvas.js';
import { hash2 } from '../core/math.js';
import { state, player } from '../core/state.js';
import { terrainZ } from '../world/elevation.js';
import { oval } from '../render/horses.js';
import { label } from '../render/war.js';
import {
  MAW_START as door,
  MAW_CHOIR as choir,
  MAW_ARENA as arena,
  MAW_CHAPELS as chapels,
  MAW_HALLS as halls,
} from '../world/sanctuary.js';
import { ink, tau, place, pair, shape, plate, trace, rim, lens, light, visible } from './ornament.draw.js';

const base = '#141933',
  slate = '#323952',
  trim = '#996645',
  gold = '#f6c270',
  white = '#fff6b7',
  turquoise = '#8bdffc';
const X = door.x;
function skyline(t, phase) {
  const ending = phase >= 3;
  const fog = g.createLinearGradient(0, cam.y, 0, cam.y + H);
  fog.addColorStop(0, ending ? '#210e27' : '#101429');
  fog.addColorStop(0.56, ending ? '#642741' : '#473449');
  fog.addColorStop(1, ending ? '#ad4939' : '#b0736a');
  g.fillStyle = fog;
  g.fillRect(cam.x - 55, cam.y - 55, W + 110, H + 370);
  const ox = cam.x * 0.7,
    oy = cam.y * 0.79;
  // A lunar transit beyond the far transept. Sails of coloured light drift behind the towers.
  const moonX = X + (cam.x + W / 2 - X) * 0.68 - 492,
    moonY = cam.y + H * 0.4 + (door.y - cam.y) * 0.08;
  const r = 106;
  light(moonX, moonY, 372, ending ? '#fc6442' : '#d9978f', 0.52);
  const corona = g.createRadialGradient(moonX - 40, moonY - 48, 1, moonX, moonY, r);
  corona.addColorStop(0, ending ? '#ffaf74' : '#fffadb');
  corona.addColorStop(0.7, ending ? '#db5038' : '#fcd29e');
  corona.addColorStop(1, ending ? '#b94b2c' : '#e0977a');
  oval(moonX, moonY, r, r, corona);
  // A slow occultation. Keep the edge of the shadow contained within the disc.
  g.save();
  g.beginPath();
  g.arc(moonX, moonY, r, 0, tau);
  g.clip();
  const crescent = ending ? 7 : 38 + Math.sin(t * 0.07) * 6;
  const shade = g.createRadialGradient(moonX + crescent, moonY - 10, 37, moonX + crescent, moonY - 10, r);
  shade.addColorStop(0, ending ? '#210d20' : '#332138');
  shade.addColorStop(0.92, ending ? '#69232d' : '#49324b');
  shade.addColorStop(1, ending ? '#932c30' : '#755063');
  oval(moonX + crescent, moonY - 10, r * 0.946, r * 0.946, shade);
  g.restore();
  for (let i = 0; i < 3; i++) rim('#fee3ac44', i === 1 ? 1 : 1.71, moonX, moonY, r + 31 + i * 22);
  // The ruined cathedral city is below the walking surface.
  for (let pass = 0; pass < 2; pass++) {
    const n = pass ? 241 : 119;
    for (let j = -2; j < W / n + 3; j++) {
      const u = (cam.x * (pass ? 0.34 : 0.16)) / n;
      const i = Math.floor(u) + j;
      const a = hash2(i, 84 + pass),
        w = n * (0.79 + 0.5 * hash2(i, 46 + pass));
      const x = cam.x + (i - u) * n;
      const h = cam.y + H * (0.36 + 0.28 * pass) - a * 182 + 73 * Math.sin(cam.y * 0.002 + 2 * i);
      g.save();
      g.globalAlpha = pass ? 0.68 : 0.48;
      const dark = pass ? '#1b142c' : '#402137';
      const base = Math.max(110, H + cam.y - h + 300);
      const veil = g.createLinearGradient(0, h, 0, h + base);
      veil.addColorStop(0, dark);
      veil.addColorStop(1, '#100e2500');
      g.fillStyle = veil;
      g.fillRect(x - w * 0.49, h, w * 0.98, base);
      for (let side = -1; side <= 1; side++) {
        const k = x + side * w * 0.31,
          z = h - (side ? 32 : 87) - 51 * hash2(i, side + 12);
        shape(
          dark,
          k - w * 0.134,
          h + 4,
          k - w * 0.134,
          z,
          k - 0.032 * w,
          z - 42,
          k,
          z - 80,
          k + 0.032 * w,
          z - 42,
          k + w * 0.134,
          z,
          k + w * 0.134,
          h + 4,
        );
        trace('#d69076', 1.43, k - w * 0.124, z, k - w * 0.035, z - 42, k, z - 76);
        for (let f = 0; f < 3; f++) {
          g.fillStyle = hash2(f + i, side) > 0.46 ? '#d9b684' : '#7b5460';
          g.fillRect(k - 2, z + 7 + 12 * f, 3.3, 7.3);
        }
      }
      g.restore();
    }
  }
  // Far stained spires slide more slowly than the paving above them.
  for (let i = Math.floor((cam.x - ox) / 182) - 2; i <= (cam.x + W - ox) / 182 + 1; i++) {
    for (let j = Math.floor((cam.y - oy) / 710) - 1; j <= (cam.y - oy + H + 920) / 710; j++) {
      const n = hash2(i, j),
        w = 43 + n * 39,
        x = ox + i * 182 + n * 88,
        y = oy + j * 710 + n * 462;
      if (builtChoir('meteor')) {
        g.save();
        if (n < 0.49) {
          g.restore();
          continue;
        }
        g.globalAlpha = 0.145 + 0.12 * n;
        const width = 98 + n * 88;
        cathedral(g, 'meteor', x, y, width * 0.71, 253 + n * 181);
        g.restore();
        continue;
      }
      place(x, y, 0, 0.6 + n * 0.6);
      g.globalAlpha = 0.45;
      const peak = -205 - n * 100;
      shape('#0b1536', -w, -130, -9, peak + 68, 0, peak, 9, peak + 68, w, -130, w, 192, -w, 192);
      shape('#384877', 0, peak + 42, w, -130, 0, -109);
      shape('#161c49', -w, -129, 0, -102, 0, 192, -w, 197);
      trace('#d29399', 3, -w, -131, 0, -111, w, -130);
      for (let k = 0; k < 6; k++)
        for (const s of [-1, 1]) {
          const h = 49 * k - 90;
          g.fillStyle = hash2(k + n, s) > 0.6 ? '#ffb3a2' : '#626394';
          g.fillRect(s * w * 0.51 - 6, h, 12, 23);
        }
      if (n > 0.48) {
        rim('#835f9a', 4, 0, peak, 34, 34);
        lens(0, peak, 6, 12, gold);
      }
      g.restore();
    }
  }
  for (let j = 0; j < 9; j++) {
    const v = hash2(14, j),
      x = cam.x + hash2(j, 68) * W + Math.sin(t * 0.17 + j) * 66;
    place(x, cam.y + v * H + 80, 0, 1, 0.25);
    light(0, 0, 171 + v * 220, j % 2 ? '#8d9fee' : '#feb1e0', 0.21);
    g.restore();
  }
  for (let i = 0; i < 115; i++) {
    const x = cam.x + ((hash2(i, 37) * 3500 + t * 8) % (W + 40)) - 20;
    const y = cam.y + ((((hash2(30, i) * 2330 - t * 18) % (H + 370)) + H + 370) % (H + 370));
    const r = 1 + hash2(i, 70) * 2;
    oval(x, y, r, r, i % 4 ? '#fcceac77' : white);
  }
}
function bridge([left, top, right, bottom]) {
  const dx = right - left,
    dy = bottom - top;
  if (!visible(X + (left + right) / 2, (top + bottom) / 2, Math.max(dx, dy) / 2 + 240)) return;
  const w = Math.min(dx, dy),
    h = Math.max(dx, dy);
  place(X + (left + right) / 2, (top + bottom) / 2, dx > dy ? Math.PI / 2 : 0);
  const paving = marble(g);
  g.fillStyle = paving;
  g.fillRect(-w / 2, -h / 2, w, h);
  const edge = g.createLinearGradient(-w / 2, 0, w / 2, 0);
  edge.addColorStop(0, '#080820a3');
  edge.addColorStop(0.18, '#fcdfa622');
  edge.addColorStop(0.8, '#1c1e3115');
  edge.addColorStop(1, '#0b071cc9');
  g.fillStyle = edge;
  g.fillRect(-w / 2, -h / 2, w, h);
  for (let j = 0; j < Math.ceil(h / 69); j++) {
    const y = -h / 2 + j * 69;
    if (y + 69 > h / 2) continue;
    for (let i = 0; i < 4; i++) {
      const u = -w / 2 + 5 + (i * (w - 10)) / 4;
      g.fillStyle = (i + j) % 2 ? '#c0957e16' : '#190d1726';
      g.fillRect(u, y, (w - 10) / 4 - 2, 67);
      trace('#eee2bd66', 1.5, u, y + 2, u + w / 4 - 5, y + 2);
      trace('#10091799', 2, u, y + 68, u, y, u + w / 4 - 4, y);
    }
  }
  g.fillStyle = '#561f45';
  g.fillRect(-w * 0.19, -h / 2, w * 0.38, h);
  const runner = g.createLinearGradient(-w * 0.16, 0, w * 0.16, 0);
  for (const [x, c] of [
    [0, '#381421'],
    [0.1, '#883644'],
    [0.26, '#802d3b'],
    [0.48, '#9b384a'],
    [0.71, '#852f39'],
    [0.93, '#773447'],
    [1, '#401b2f'],
  ])
    runner.addColorStop(x, c);
  g.fillStyle = runner;
  g.fillRect(-w * 0.16, -h / 2, w * 0.32, h);
  pair(() => {
    trace(trim, 10, w / 2 - 6, -h / 2, w / 2 - 6, h / 2);
    for (const a of [0.495, 0.44, 0.17]) trace(gold, 2, w * a, -h / 2, w * a, h / 2);
  });
  for (let j = 90 - h / 2; j < h / 2 - 35; j += 133) {
    trace('#cf804e', 3, 0, j - 28, 21, j, 0, j + 28, -21, j, 0, j - 28);
    lens(0, j, 6, 11, gold);
    for (const s of [-1, 1]) {
      trace('#b8734e99', 1.41, s * 22, j, s * w * 0.143, j - 18, s * w * 0.13, j - 33);
      trace('#b8734e80', 1.41, s * 22, j, s * w * 0.143, j + 18, s * w * 0.13, j + 33);
      const x = s * w * 0.341;
      trace('#f8c06c7d', 2, x, j - 46, x + 19, j, x, j + 46, x - 19, j, x, j - 46);
      lens(x, j, 5, 12, '#816947');
    }
  }
  g.restore();
}
function frame(r, color, shade) {
  // A dentilled bronze rim, raised above the sea of clouds.
  oval(0, 39, r + 13, r + 10, '#060823a0');
  oval(0, 19, r, r, base);
  if (inlaidFloor(g, r, r === arena.r ? gold : color, shade)) return;
  oval(0, 0, r, r, ink);
  for (let j = 0; j < 54; j++) {
    place(0, 0, (j * tau) / 54);
    const v = hash2(j, r),
      a = r / 17;
    plate(v > 0.47 ? slate : '#4b495a', -a, -r + 3, a, -r + 3, a * 0.88, -r + 94, -a * 0.88, -r + 94);
    shape('#8d839462', -a + 4, -r + 4, a - 5, -r + 4, a - 9, -r + 23, -a + 6, -r + 12);
    if (j % 3 === 0) lens(0, -r + 40, 10, 22, color);
    else trace(trim, 4, -a * 0.53, -r + 50, 0, -r + 28, a * 0.53, -r + 50);
    g.restore();
  }
  for (const [d, w, c] of [
    [3, 5, gold],
    [12, 3, trim],
    [83, 7, trim],
    [90, 3, gold],
  ])
    rim(c, w, 0, 0, r - d);
  const floor = g.createRadialGradient(0, 0, 0, 0, 0, r - 92);
  floor.addColorStop(0, shade);
  floor.addColorStop(0.72, '#414663');
  floor.addColorStop(1, '#222945');
  oval(0, 0, r - 92, r - 92, floor);
  for (let i = 1; i < Math.floor((r - 93) / 65); i++) {
    const q = i * 65;
    rim('#111c364c', 2, 0, 0, q);
    for (let j = 0; j < i * 4; j++) {
      const a = ((j + (i % 2) * 0.5) * tau) / (i * 4);
      trace('#1b21383f', 2, q * Math.cos(a), q * Math.sin(a), (q + 65) * Math.cos(a), (q + 65) * Math.sin(a));
    }
  }
}
function dial(t, color, cracked) {
  frame(arena.r, color, '#737485');
  g.save();
  if (builtChoir('agate')) g.globalAlpha *= 0.34;
  for (let j = 0; j < 24; j++) {
    const a = (tau * j) / 24;
    place(0, 0, a);
    const h = j % 3 ? 335 : 490;
    shape(j % 3 ? '#d59f4c26' : '#ffd97d33', -20, -79, 0, -h, 21, -79);
    trace('#ffc76c56', 2, -22, -76, 0, -h, 23, -76);
    trace('#d1974b8c', 5, -8, -554, 0, -708, 9, -554);
    trace('#bc8a566e', 5, -74, -790, 0, -927, 74, -790, 0, -703, -74, -790);
    if (j % 3 === 0) lens(0, -859, 18, 32, color);
    g.restore();
  }
  for (const r of [80, 169, 176, 357, 428, 434, 511, 627, 791, 922, 940]) rim('#f6be6c69', r % 2 ? 2 : 5, 0, 0, r);
  for (let k = 0; k < 3; k++) {
    const r = [253, 531, 720][k];
    place(0, 0, (k % 2 ? -1 : 1) * t * 0.036 + k);
    rim(color + '66', 3, 0, 0, r);
    for (let j = 0; j < 5; j++) {
      place(0, 0, (j * tau) / 5);
      lens(0, r, 7, 13, trim);
      g.restore();
    }
    g.restore();
  }
  g.restore();
  if (cracked) {
    const glow = g.createRadialGradient(0, 0, 10, 0, 0, arena.r);
    glow.addColorStop(0, '#73182210');
    glow.addColorStop(0.31, '#852b3715');
    glow.addColorStop(0.7, '#a8312561');
    glow.addColorStop(1, '#ab331425');
    oval(0, 0, arena.r, arena.r, glow);
  }
  if (cracked)
    for (let j = 0; j < 15; j++) {
      place(0, 0, (tau * j) / 15);
      const start = 320 + hash2(j, 61) * 512;
      trace('#10112999', 12, 0, -994, 22, -879, -42, -832, -22, -start);
      trace('#ff845b', 3, 0, -994, 22, -879, -42, -832, -22, -start);
      g.restore();
    }
}
function organ(t) {
  frame(choir.r, gold, '#60486c');
  if (builtChoir('agate')) {
    g.save();
    g.globalAlpha *= 0.28;
    const u = state.time * 1.26;
    for (let i = 0; i < 24; i++) {
      const a = (i * tau) / 24;
      place(0, 0, a);
      const d = 495 + 44 * Math.sin(u + 3 * a);
      trace(i % 3 ? '#ffd99b' : '#fc83a7', 3, 0, -d + 31, 0, -d);
      g.restore();
    }
    g.restore();
    return;
  }
  // Double fan of organ pipes cast into the two halves of the choir.
  for (const s of [-1, 1]) {
    place(0, 0, s > 0 ? Math.PI : 0);
    for (let j = -7; j <= 7; j++) {
      const q = 1 - Math.abs(j) / 8;
      place(0, 0, j * 0.196);
      const v = 350 + q * 297,
        c = s < 0 ? '#ffd18188' : '#ff88ae88';
      trace(c, 6, -14, -180, -16, -v + 24, 0, -v, 16, -v + 24, 14, -180);
      trace(c, 2, 0, -181, 0, -v + 10);
      g.restore();
    }
    g.restore();
  }
  for (const r of [117, 173, 329, 644, 664]) rim('#f0c88199', 4, 0, 0, r);
  for (let j = 0; j < 12; j++) {
    place(0, 0, (j * tau) / 12 + t * 0.035);
    trace('#ffe1af75', 4, 0, -158, 37, -68, 0, -26, -37, -68, 0, -158);
    g.restore();
  }
}
function seal(q, i, done) {
  const c = done ? '#85ecab' : q.color;
  frame(q.r, c, ['#84434e', '#335e7f', '#70466e', '#876a46'][i]);
  const rays = [3, 8, 5, 12][i];
  g.save();
  if (builtChoir('agate')) g.globalAlpha *= 0.38;
  for (let j = 0; j < rays; j++) {
    place(0, 0, (j * tau) / rays);
    if (i === 0) {
      trace('#ffb16a8a', 8, 0, -414, -104, -317, -18, -139, -113, -69);
      trace('#ffbb7070', 3, 0, -392, 56, -300, 11, -239);
    } else if (i === 1) rim('#9ce4ff74', 5, 0, -218, 51, 172);
    else if (i === 2) trace('#d1b0dc88', 5, 0, -417, -49, -155, 233, -260, 0, -118);
    else shape('#efc3856b', -13, -103, 0, -407, 20, -103);
    g.restore();
  }
  for (const r of [65, 110, 318, 389]) rim(c + '80', 3, 0, 0, r);
  g.restore();
  // Each sanctuary has an attendant element, drifting clear of the fight.
  for (let k = 0; k < 37; k++) {
    const q = (0.123 * state.time + hash2(k, i)) % 1;
    const a = tau * hash2(81 * k, 9 + i) + 0.22 * q;
    place(Math.cos(a) * (q * 33 + 403), Math.sin(a) * 397 + (q - 0.5) * (i === 1 ? 203 : -112));
    g.globalAlpha *= 0.76 * Math.sin(Math.PI * q);
    if (i === 1) trace(c, 1.4, 0, 0, 3, -19);
    else if (i === 2) {
      g.rotate(q * 5.33);
      oval(0, 0, 2.52, 6, c);
    } else lens(0, 0, 1.9, 3.72, c);
    g.restore();
  }
}
export function sanctuaryFloor(maw) {
  const t = state.time;
  callChoir();
  skyline(t, maw.phase);
  // Sunset glances off suspended dust. A loose ribbon of ash points up the nave.
  for (let j = 0; j < 26; j++) {
    const a = j * 2.4 + t * 0.08;
    const x = cam.x + W * (0.5 + 0.42 * Math.cos(a)),
      y = cam.y + 0.5 * H + Math.sin(j * 3.2 + a) * H * 0.53;
    place(x, y, Math.sin(a) * 0.35, 1, 0.24);
    light(0, 0, 136, maw.phase >= 3 ? '#f38941' : '#bcb3ff', 0.095);
    g.restore();
  }
  // Immense chains hang beneath the two bridges. The outer links vanish into the fog.
  for (const y of [8600, 10570])
    if (visible(X, y, W + 190)) {
      for (const side of [-1, 1]) {
        place(X, y, 0, side, 1);
        for (let k = 0; k < 30; k++) {
          const u = k / 29,
            v = u * Math.PI,
            x = 180 + u * 1000,
            q = 66 + Math.sin(v) * 272;
          const a = Math.atan(Math.cos(v) * 0.85);
          rim('#100f27', 11, x, q, 27, k % 2 ? 15 : 7, a);
          rim(k % 2 ? '#88738b' : '#503b61', 5, x, q, 27, k % 2 ? 15 : 7, a);
          rim('#ffcfa866', 2, x, q - 2, 27, k % 2 ? 15 : 7, a, 3.27, 5.8);
        }
        g.restore();
      }
    }
  for (const h of halls) bridge(h);
  for (const y of [8600, 10570]) {
    if (!visible(X, y, 384)) continue;
    place(X, y);
    const r = y === 8600 ? 94 : 109;
    oval(0, 0, r, r, '#16192c');
    oval(0, 0, r - 6, r - 6, marble(g));
    oval(0, 0, r - 8, r - 8, '#31143199');
    for (const [v, w, c] of [
      [1, 3, trim],
      [0.91, 2, gold],
      [0.69, 2, trim],
      [0.17, 2, gold],
    ])
      rim(c, w, 0, 0, r * v);
    for (let i = 0; i < 16; i++) {
      place(0, 0, (tau * i) / 16);
      const v = r * (i % 4 ? 0.59 : 0.82);
      shape('#c183515d', 0, -v, -11, -r * 0.35, 0, -r * 0.14);
      shape('#f3bf7e82', 0, -v, 11, -r * 0.35, 0, -r * 0.14);
      g.restore();
    }
    g.restore();
  }
  if (visible(X, choir.y, 1120)) {
    place(X, choir.y);
    organ(t);
    g.restore();
  }
  if (visible(X, arena.y, 1420)) {
    place(X, arena.y);
    dial(t, maw.phase >= 3 ? '#ff7054' : gold, maw.phase >= 3);
    g.restore();
  }
  chapels.forEach((q, i) => {
    if (!visible(q.x, q.y, 812)) return;
    place(q.x, q.y);
    seal(q, i, maw.seals & (1 << i));
    g.restore();
  });
  place(X, door.y);
  rim('#b8ffed', 4, 0, 0, 77);
  light(0, 0, 104, turquoise, 0.42);
  g.restore();
}
// Etched glass rosettes. The dark tracery interleaves alternating cold and warm panes.
function windowGlass(x, y, r, c, n) {
  place(x, y, 0, r / 100);
  oval(0, 0, 110, 110, base);
  rim(trim, 8, 0, 0, 105);
  rim(gold, 2, 0, 0, 109);
  for (let k = 0; k < n; k++) {
    place(0, 0, (tau * k) / n);
    const w = 168 / n;
    plate(k % 2 ? '#415592' : '#654280', -w, -63, 0, -99, w, -63, 0, -22);
    shape(k % 2 ? '#729cdf' : '#b4549d', -w + 4, -62, 0, -92, -1, -26);
    lens(0, -51, w * 0.46, 22, c);
    rim('#ffda92', 2, 0, -80, 6, 8);
    g.restore();
  }
  lens(0, 0, 18, 23, c);
  light(0, 0, 96, c, 0.28);
  g.restore();
}
function lancet(h, c, n) {
  if (cathedral(g, 'meteor', 0, 0, (h + 147) * 0.41, h + 147)) {
    light(0, -0.4 * (h + 147), 101, c, 0.23 + 0.07 * Math.sin(state.time * 1.63 + n));
    return;
  }
  plate(base, -56, 0, -56, -h, -30, -h - 55, 0, -h - 104, 32, -h - 55, 56, -h, 56, 0, 0, 14);
  shape('#435272', -50, -8, -50, -h, -8, -h - 71, -19, -h + 3, -19, -7);
  trace(gold, 3, -49, -h + 9, -16, -h - 54, 0, -h - 98, 16, -h - 54, 49, -h + 9);
  for (let j = 0; j < 2; j++) {
    const x = -25 + j * 49;
    plate('#62335a', x - 16, -18, x - 16, -h + 89, x, -h + 67, x + 16, -h + 89, x + 16, -18);
    trace(c, 5, x, -h + 84, x, -40);
    for (let k = 0; k < 3; k++) lens(x, -48 - ((h - 166) * k) / 2, 8, 14, c);
  }
  for (let k = 0; k < 3; k++) trace(k % 2 ? gold : trim, 5, -60, -16 - k * 7, 0, -7 * k, 60, -16 - k * 7);
  windowGlass(0, -h + 4, 43, c, n);
  lens(0, -h - 115, 8, 17, gold);
}
function gateway(x, y) {
  place(x, y - terrainZ(x, y));
  if (builtChoir('nave')) {
    const gate = g.createLinearGradient(0, 18, 0, -275);
    gate.addColorStop(0, '#29193300');
    gate.addColorStop(0.17, '#9f4147');
    gate.addColorStop(0.74, '#3b1848');
    gate.addColorStop(1, '#0c112900');
    oval(0, -129, 97, 146, gate);
    for (let j = 0; j < 31; j++) {
      const a = state.time * 0.41 + j * 2.4;
      const k = (j / 31 + state.time * 0.195) % 1;
      const r = 1 - k;
      rim('#fcc68c6b', 1.08, 0, -114, 95 * r, 99 * r, 0, a, a + 1.41);
      oval(Math.cos(a) * 99 * r, -114 + Math.sin(a) * 99 * r, 1.4, 1.4, '#ffdfac');
    }
    cathedral(g, 'nave', 0, 0, 522);
    light(0, -284, 137, '#ffc976', 0.26 + 0.075 * Math.sin(state.time * 2));
    for (const s of [-1, 1]) light(s * 138, 0, 66, '#ff9e65', 0.32 + 0.068 * Math.sin(state.time * 5 + s));
    label('THE CLEANSING MAW', 0, -173, white, 18);
    label('RETURN', 0, 52, '#cefefa', 13);
    g.restore();
    return;
  }
  if (structure(g, 'solgate', 0, 0, 625, 462)) {
    label('THE CLEANSING MAW', 0, -172, white, 18);
    label('RETURN', 0, 52, '#cdfffe', 13);
    g.restore();
    return;
  }
  pair(() => {
    plate('#2d3359', 119, -74, 119, -214, 66, -282, 0, -315, 0, -387, 160, -301, 238, -133, 204, -57);
    trace(trim, 12, 109, -107, 109, -218, 60, -277, 0, -313);
    trace(gold, 4, 101, -114, 101, -215, 57, -270, 0, -306);
    place(170, 0);
    lancet(197, turquoise, 8);
    g.restore();
    trace(gold, 3, 213, -41, 254, -110, 290, -130);
    place(263, -23, 0, 0.71);
    lancet(170, gold, 6);
    g.restore();
  });
  windowGlass(0, -284, 77, gold, 12);
  label('THE CLEANSING MAW', 0, -176, white, 18);
  label('RETURN', 0, 52, '#cdfffe', 13);
  g.restore();
}
function altar(q, i, done, closed) {
  place(q.x, q.y - terrainZ(q.x, q.y));
  const c = done ? '#8df4ba' : closed ? '#989097' : q.color;
  oval(0, 0, 89, 30, '#10143193');
  if (!cathedral(g, 'reliquary', 0, 0, 192))
    for (let j = 0; j < 3; j++) {
      const w = 87 - 13 * j,
        y = -j * 12;
      plate(slate, -w, y, 0, y + 12, w, y, w, y - 14, 0, y - 26, -w, y - 14);
      trace(trim, 3, -w, y - 12, 0, y, w, y - 12);
    }
  if (builtChoir('reliquary')) {
    for (const s of [-1, 1]) light(s * 63, -23, 47, c, 0.19);
  }
  place(0, -111 + Math.sin(state.time * 2) * 6);
  if (i === 0) {
    for (let k = -1; k <= 1; k++) trace('#d39960', 3, k * 47, 19, k * 22, -61);
    plate(trim, -54, 7, 53, 7, 22, 47, -22, 47);
    oval(0, -2, 43, 17, c);
    for (let j = 0; j < 19; j++) {
      const k = (state.time * 0.85 + j / 19) % 1;
      const x = Math.sin(j * 2.4 + 1.08 * k) * (42 - 25 * k);
      const d = Math.sin(k * Math.PI);
      place(x, -5 - k * 48, 0.45 * Math.sin(state.time * 2 + j));
      g.globalAlpha *= d;
      light(0, 0, 29, c, 0.88);
      oval(0, 0, 5 * d, 13 * d, k < 0.42 ? white : c);
      g.restore();
    }
  } else if (i === 1) {
    oval(0, 23, 59, 26, trim);
    oval(0, 20, 53, 22, c);
    for (let j = 0; j < 4; j++) rim('#99e3ff', 4, 0, 10, 15 + j * 8, 34 + j * 7, 0, Math.PI, tau);
  } else if (i === 2) {
    for (let j = 0; j < 9; j++) {
      place(0, 0, (j * tau) / 9);
      plate(c, -11, -21, 0, -65, 10, -20);
      g.restore();
    }
    lens(0, 0, 18, 27, gold);
  } else windowGlass(0, 0, 59, c, 10);
  light(0, 0, 91, c, 0.44);
  g.restore();
  label(q.name.toUpperCase(), 0, -196, c, 17);
  label(done ? 'SEAL BROKEN' : closed ? 'SILENCE THE CHOIR FIRST' : 'E · OPTIONAL VIGIL', 0, 57, white, 14);
  g.restore();
}
export function sanctuarySpires(maw) {
  if (visible(X, door.y, 562)) gateway(X, door.y);
  for (const side of [-1, 1]) {
    // The two pipe galleries take the colours of the cantor who owns them.
    for (let j = 0; j < 3; j++) {
      const x = X + side * (278 + 232 * j),
        y = choir.y - 815 + 102 * j;
      if (!visible(x, y, 421)) continue;
      place(x, y - terrainZ(x, y));
      if (cathedral(g, 'pipes', 0, 0, 280 + j * 24, 276 + j * 56, side > 0)) {
        light(0, -103, 178, side > 0 ? '#ff5485' : '#ffcc70', 0.18 + 0.085 * Math.sin(state.time * 2 + j));
      }
      g.restore();
    }
    for (const h of [10570, 8600]) {
      const broad = h === 10570,
        w = broad ? 131 : 110;
      for (const d of [-1, 1])
        for (let k = 0; k < 3; k++) {
          const x = X + side * ((broad ? 350 : 249) + k * 241),
            y = h + d * (w - 9);
          if (!visible(x, y, 174)) continue;
          place(x, y - terrainZ(x, y));
          oval(0, 0, 22, 10, '#10111d97');
          if (Math.abs(player.x - x) < 30 && player.y < y && player.y > y - 98) g.globalAlpha = 0.49;
          if (cathedral(g, 'standard', 0, 0, 58)) light(0, -64, 65, '#ffb44c', 0.254 + 0.05 * Math.sin(4 * state.time + k));
          g.restore();
        }
    }
  }
  for (let i = 0; i < 12; i++) {
    const a = (tau * i) / 12 + 0.25,
      r = i % 2 ? 944 : 985;
    const x = X + Math.cos(a) * r,
      y = choir.y + Math.sin(a) * r;
    if (Math.abs(x - X) < 347 || !visible(x, y, 534) || Math.abs(y - 8600) < 225 || Math.abs(y - 10570) < 180) continue;
    place(x, y - terrainZ(x, y), 0, 0.82 + hash2(i, 38) * 0.32);
    lancet(232 + 61 * Math.cos(i * 3), i % 2 ? gold : '#fc80aa', i % 2 ? 8 : 10);
    g.restore();
  }
  for (let i = 0; i < 16; i++) {
    const a = (tau * i) / 16 + 0.196,
      x = X + Math.cos(a) * 1202,
      y = arena.y + Math.sin(a) * 1202;
    if (!visible(x, y, 563) || y > 8300) continue;
    place(x, y - terrainZ(x, y), 0, 1 + hash2(i, 33) * 0.47);
    if (i % 2) lancet(305, gold, 9);
    else {
      trace(trim, 11, 0, -444, 0, -172);
      windowGlass(0, -95, 72, maw.phase >= 3 ? '#fa865b' : turquoise, 14);
      trace(gold, 3, 0, -22, 0, 72);
      lens(0, 77, 14, 37, gold);
    }
    g.restore();
  }
  chapels.forEach((q, i) => {
    if (!visible(q.x, q.y, 860)) return;
    for (let j = -1; j <= 1; j++) {
      const x = q.x + j * 185,
        y = q.y - q.r - 52 + Math.abs(j) * 23;
      place(x, y - terrainZ(x, y));
      if (j) lancet(166, q.color, 6 + i);
      else windowGlass(0, -42, 107, q.color, 5 + i * 2);
      g.restore();
    }
    if (maw.vigil !== i) altar(q, i, maw.seals & (1 << i), i >= 2 && maw.mode === 'ready');
  });
  for (const y of [10570, 8600]) {
    if (!visible(X, y, 340)) continue;
    const v = y - terrainZ(X, y),
      j = y === 10570 ? 0 : 2;
    for (const s of [-1, 1]) {
      const q = chapels[j + (s === 1 ? 1 : 0)];
      label((s < 0 ? '‹ ' : '') + q.name + (s === 1 ? ' ›' : ''), X + s * 255, v - 9, q.color, 14);
    }
    label(j === 0 ? '↑   THE CHOIR' : '↑   SERAPHEL', X, v - 109, white, 14);
  }
}
