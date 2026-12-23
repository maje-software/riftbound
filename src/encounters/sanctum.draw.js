// The Choir of the Unfinished hangs between evening and night. Glasswork, clocks and four votive chapels mark the walkable floor.
import { ctx as g, cam, W, H, inView } from '../render/canvas.js';
import { floor, still } from '../render/battlePaint.js';
import { keep } from '../render/gradients.js';
import { heavens } from '../render/watchers.js';
import { turnstones } from '../render/turnstones.js';
import { hash2 } from '../core/math.js';
import { state } from '../core/state.js';
import { terrainZ } from '../world/elevation.js';
import { oval } from '../render/horses.js';
import { label } from '../render/war.js';
import { withKeys } from '../ui/bindings.js';
import {
  MAW_START as door,
  MAW_CHOIR as choir,
  MAW_ARENA as arena,
  MAW_CHAPELS as chapels,
  MAW_CROSSINGS as crossings,
  MAW_HALLS as halls,
} from '../world/sanctuary.js';
import { ink, tau, place, pair, shape, plate, trace, rim, lens, light } from './ornament.draw.js';

const base = '#141933',
  slate = '#323952',
  trim = '#996645',
  gold = '#f6c270',
  white = '#fff6b7',
  turquoise = '#8bdffc';
const X = door.x;
// Whether something can be seen that stands at (x, y), reaches `wide` to each side, `tall` up and `below` down from there.
const stands = (x, y, wide, tall, below = 30) => inView(x, y + (below - tall) / 2, wide, (below + tall) / 2);
// The far towers come in a few builds. n: 0 (small) to 1 (broad and tall, with a rosette).
const SPIRES = 8;
function spire(n) {
  const w = 43 + n * 39,
    peak = -205 - n * 100;
  g.globalAlpha = 0.45;
  shape('#0b1536', -w, -130, -9, peak + 68, 0, peak, 9, peak + 68, w, -130, w, 192, -w, 192);
  shape('#384877', 0, peak + 42, w, -130, 0, -109);
  shape('#161c49', -w, -129, 0, -102, 0, 192, -w, 197);
  trace('#d29399', 3, -w, -131, 0, -111, w, -130);
  for (let k = 0; k < 6; k++)
    for (const s of [-1, 1]) {
      g.fillStyle = hash2(k + n, s) > 0.6 ? '#ffb3a2' : '#626394';
      g.fillRect(s * w * 0.51 - 6, 49 * k - 90, 12, 23);
    }
  if (n > 0.48) {
    rim('#835f9a', 4, 0, peak, 34, 34);
    lens(0, peak, 6, 12, gold);
  }
}
function skyline(t) {
  g.save();
  g.translate(cam.x, cam.y);
  g.fillStyle = keep('choir fog ' + H, () => {
    const fog = g.createLinearGradient(0, 0, 0, H);
    fog.addColorStop(0, '#141734');
    fog.addColorStop(0.56, '#554077');
    fog.addColorStop(1, '#ac5776');
    return fog;
  });
  g.fillRect(-55, -55, W + 110, H + 370);
  g.restore();
  const ox = cam.x * 0.7,
    oy = cam.y * 0.79;
  // A lunar transit beyond the far transept. Sails of coloured light drift behind the towers.
  const moonX = X + (cam.x + W / 2 - X) * 0.68 - 492,
    moonY = cam.y + H * 0.4 + (door.y - cam.y) * 0.08;
  const r = 107 + Math.sin(t * 0.21) * 3;
  light(moonX, moonY, 329, '#b2b7ff', 0.56);
  oval(moonX, moonY, r, r, '#ffd6a9');
  oval(moonX + 32, moonY - 9, r * 0.93, r * 0.93, '#434474');
  for (let j = 0; j < 3; j++) rim('#fee3ac55', 2, moonX, moonY, r + 31 + j * 22);
  for (let i = 0; i < 6; i++) {
    const x = cam.x + Math.sin(i * 13.8 + t * 0.04) * W * 0.72 + W * 0.5;
    shape('#d399ff15', x - 130, cam.y - 74, x + 90, cam.y - 74, x + 331, cam.y + H + 301, x + 233, cam.y + H + 301);
  }
  // Far stained spires slide more slowly than the paving above them.
  for (let i = Math.floor((cam.x - ox) / 182) - 2; i <= (cam.x + W - ox) / 182 + 1; i++) {
    for (let j = Math.floor((cam.y - oy) / 710) - 1; j <= (cam.y - oy + H + 920) / 710; j++) {
      const n = hash2(i, j),
        kind = Math.floor(n * SPIRES);
      place(ox + i * 182 + n * 88, oy + j * 710 + n * 462, 0, 0.6 + n * 0.6);
      still('choir-spire' + kind, 172, 544, 343, () => spire((kind + 0.5) / SPIRES));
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
// A hall is one stretch of two rows of slabs, with a diamond on its carpet, again and again: a picture for each width.
const STRETCH = 138;
function bridge([left, top, right, bottom]) {
  const across = right - left > bottom - top, // from west to east
    w = Math.min(right - left, bottom - top),
    h = Math.max(right - left, bottom - top),
    x = X + (left + right) / 2,
    y = (top + bottom) / 2;
  if (!inView(x, y, (right - left) / 2, (bottom - top) / 2)) return;
  place(x, y, across ? Math.PI / 2 : 0);
  g.beginPath();
  g.rect(-w / 2, -h / 2, w, h);
  g.clip();
  // Only what is on the screen, measured along the hall. Turned, it runs from east to west.
  const from = (across ? x - cam.x - W : cam.y - y) + h / 2,
    to = Math.min(h, from + (across ? W : H));
  for (let j = Math.max(0, Math.floor(from / STRETCH)); j * STRETCH < to; j++) {
    place(0, (j + 0.5) * STRETCH - h / 2);
    still('choir hall ' + w, w, STRETCH + 2, STRETCH / 2 + 1, () => stretch(w));
    g.restore();
  }
  g.restore();
}
// Around (0, 0), and one unit longer at both ends, so that no seam shows.
function stretch(w) {
  const end = STRETCH / 2 + 1;
  g.fillStyle = base;
  g.fillRect(-w / 2, -end, w, 2 * end);
  for (let j = 0; j < 2; j++) {
    const y = (j - 1) * 69;
    for (let i = 0; i < 4; i++) {
      const u = -w / 2 + 5 + (i * (w - 10)) / 4;
      g.fillStyle = (i + j) % 2 ? '#46516c' : '#4c5871';
      g.fillRect(u, y, (w - 10) / 4 - 2, 67);
      trace('#85909970', 2, u, y + 2, u + w / 4 - 5, y + 2);
    }
  }
  g.fillStyle = '#561f45';
  g.fillRect(-w * 0.19, -end, w * 0.38, 2 * end);
  g.fillStyle = '#842b4a';
  g.fillRect(-w * 0.16, -end, w * 0.32, 2 * end);
  pair(() => {
    trace(trim, 10, w / 2 - 6, -end, w / 2 - 6, end);
    for (const a of [0.495, 0.44, 0.17]) trace(gold, 2, w * a, -end, w * a, end);
  });
  trace('#cf804e', 3, 0, -28, 21, 0, 0, 28, -21, 0, 0, -28);
  lens(0, 0, 6, 11, gold);
}
// A room's floor with whatever lies still on it: painted once (floor() in render/battlePaint.js).
const disc = (key, r, paint) => floor(key, 2 * r + 28, 2 * r + 100, paint);
function frame(r, color, shade) {
  // A dentilled bronze rim, raised above the sea of clouds.
  oval(0, 39, r + 13, r + 10, '#060823a0');
  oval(0, 19, r, r, base);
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
  disc('choir-dial' + color, arena.r, () => {
    frame(arena.r, color, '#737485');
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
  });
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
  disc('choir-organ', choir.r, paintOrgan);
  for (let j = 0; j < 12; j++) {
    place(0, 0, (j * tau) / 12 + t * 0.035);
    trace('#ffe1af75', 4, 0, -158, 37, -68, 0, -26, -37, -68, 0, -158);
    g.restore();
  }
}
function paintOrgan() {
  frame(choir.r, gold, '#60486c');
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
}
function seal(q, i, done) {
  const c = done ? '#85ecab' : q.color;
  frame(q.r, c, ['#84434e', '#335e7f', '#70466e', '#876a46'][i]);
  const rays = [3, 8, 5, 12][i];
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
}
// Half of the chain under a cross hall, drawn 680 to the left of where it hangs.
function chain() {
  for (let k = 0; k < 30; k++) {
    const u = k / 29,
      v = u * Math.PI,
      x = u * 1000 - 500,
      q = 66 + Math.sin(v) * 272,
      a = Math.atan(Math.cos(v) * 0.85),
      thick = k % 2 ? 15 : 7;
    rim('#100f27', 11, x, q, 27, thick, a);
    rim(k % 2 ? '#88738b' : '#503b61', 5, x, q, 27, thick, a);
    rim('#ffcfa866', 2, x, q - 2, 27, thick, a, 3.27, 5.8);
  }
}
export function sanctuaryFloor(maw) {
  const t = state.time;
  skyline(t);
  heavens(X, maw.phase);
  // Immense chains hang beneath the two bridges. The outer links vanish into the fog.
  for (const y of crossings)
    if (inView(X, y + 200, 1230, 190))
      for (const side of [-1, 1]) {
        place(X, y, 0, side, 1);
        g.translate(680, 0);
        still('choir chain', 1080, 370, -15, chain);
        g.restore();
      }
  for (const h of halls) bridge(h);
  if (inView(X, choir.y, 1120)) {
    place(X, choir.y);
    organ(t);
    g.restore();
  }
  if (inView(X, arena.y, 1420)) {
    place(X, arena.y);
    dial(t, maw.phase >= 3 ? '#ff7054' : gold, maw.phase >= 3);
    g.restore();
  }
  turnstones('maw', arena, arena.r - 70, maw.tiled);
  chapels.forEach((q, i) => {
    if (!inView(q.x, q.y, 812)) return;
    place(q.x, q.y);
    const done = !!(maw.seals & (1 << i));
    disc('choir-chapel' + i + done, q.r, () => seal(q, i, done));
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
  still('choir window ' + c + n, 234, 234, 117, () => paintWindow(c, n));
  g.restore();
}
function paintWindow(c, n) {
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
}
// A tower of glass, h high up to its window: a picture for each height, colour and number of panes.
function lancet(h, c, n) {
  still(`choir lancet ${h} ${c} ${n}`, 132, h + 164, h + 140, () => paintLancet(h, c, n));
}
function paintLancet(h, c, n) {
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
  for (let j = 0; j < 3; j++) {
    const w = 87 - 13 * j,
      y = -j * 12;
    plate(slate, -w, y, 0, y + 12, w, y, w, y - 14, 0, y - 26, -w, y - 14);
    trace(trim, 3, -w, y - 12, 0, y, w, y - 12);
  }
  place(0, -101 + Math.sin(state.time * 2) * 6);
  if (i === 0) {
    for (let k = -1; k <= 1; k++) trace('#d39960', 3, k * 47, 19, k * 22, -61);
    plate(trim, -54, 7, 53, 7, 22, 47, -22, 47);
    oval(0, -2, 43, 17, c);
    for (let j = 0; j < 4; j++) lens(-31 + j * 19, -13 - Math.sin(state.time * 5 + j) * 7, 9, 27, white);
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
  label(done ? 'SEAL BROKEN' : closed ? 'SILENCE THE CHOIR FIRST' : withKeys('E · OPTIONAL VIGIL'), 0, 57, white, 14);
  g.restore();
}
export function sanctuarySpires(maw) {
  const [lower, upper] = crossings;
  if (stands(X, door.y, 360, 420, 80)) gateway(X, door.y);
  for (let i = 0; i < 12; i++) {
    const a = (tau * i) / 12 + 0.25,
      r = i % 2 ? 944 : 985;
    const x = X + Math.cos(a) * r,
      y = choir.y + Math.sin(a) * r;
    if (!stands(x, y, 100, 500) || Math.abs(x - X) < 347 || Math.abs(y - upper) < 225 || Math.abs(y - lower) < 180) continue;
    place(x, y - terrainZ(x, y), 0, 0.82 + hash2(i, 38) * 0.32);
    lancet(232 + 61 * Math.cos(i * 3), i % 2 ? gold : '#fc80aa', i % 2 ? 8 : 10);
    g.restore();
  }
  for (let i = 0; i < 16; i++) {
    const a = (tau * i) / 16 + 0.196,
      x = X + Math.cos(a) * 1202,
      y = arena.y + Math.sin(a) * 1202;
    if (!stands(x, y, 130, 670, 170) || y > upper - 300) continue;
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
    if (!inView(q.x, q.y, 860)) return;
    for (let j = -1; j <= 1; j++) {
      const x = q.x + j * 185,
        y = q.y - q.r - 52 + Math.abs(j) * 23;
      if (!stands(x, y, 130, 310, 90)) continue;
      place(x, y - terrainZ(x, y));
      if (j) lancet(166, q.color, 6 + i);
      else windowGlass(0, -42, 107, q.color, 5 + i * 2);
      g.restore();
    }
    if (maw.vigil !== i && stands(q.x, q.y, 240, 230, 80)) altar(q, i, maw.seals & (1 << i), i >= 2 && maw.mode === 'ready');
  });
  crossings.forEach((y, n) => {
    if (!inView(X, y, 340)) return;
    const v = y - terrainZ(X, y),
      j = 2 * n;
    for (const s of [-1, 1]) {
      const q = chapels[j + (s === 1 ? 1 : 0)];
      label((s < 0 ? '‹ ' : '') + q.name + (s === 1 ? ' ›' : ''), X + s * 255, v - 9, q.color, 14);
    }
    label(n ? '↑   SERAPHEL' : '↑   THE CHOIR', X, v - 14, white, 14);
  });
}
