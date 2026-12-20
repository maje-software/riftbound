// A tidal chapel of brass and slate. The wardens swing their bells before each peal.
import { projectLandscape } from '../render/hills.js';
import { censer } from '../render/regalia.js';
import { cam, ctx as g, W, H } from '../render/canvas.js';
import { glow, plaque } from '../render/landscape.js';
import { drawCombat, drawParty } from '../render/actors.js';
import { belfryGate } from '../world/relief.js';
import { bells, stairs } from '../world/belfry.js';
import { belfry } from './belfry.js';
import { state } from '../core/state.js';
import { hash2 } from '../core/math.js';
const tau = Math.PI * 2,
  ink = '#091521',
  mint = '#77fff1',
  gold = '#fac878';
const visible = (x, y, r = 70) => x + r > cam.x && y + r > cam.y && x - r < cam.x + W && y - r < cam.y + H;
function poly(c, pts, out = ink) {
  g.beginPath();
  for (let j = 0; j < pts.length; j += 2) g.lineTo(pts[j], pts[j + 1]);
  g.closePath();
  g.fillStyle = c;
  g.fill();
  if (out) {
    g.strokeStyle = out;
    g.lineWidth = 2;
    g.stroke();
  }
}
function ring(x, y, r, c, w = 2, fill = '') {
  g.beginPath();
  g.arc(x, y, r, 0, tau);
  if (fill) {
    g.fillStyle = fill;
    g.fill();
  }
  g.lineWidth = w;
  g.strokeStyle = c;
  g.stroke();
}
function bell(x, y, s, a) {
  g.save();
  g.translate(x, y);
  g.scale(s, s);
  g.rotate(a);
  ring(0, 4, 6, gold, 3);
  ring(0, 35, 5, ink, 2, '#df8037');
  poly('#ad5b28', [-17, 32, -12, 24, -10, 11, -6, 7, 6, 7, 10, 10, 12, 23, 18, 32]);
  poly(gold, [-13, 28, -8, 23, -7, 12, 2, 8, -1, 18, 2, 27], null);
  poly('#ffe9a6', [-18, 30, 17, 30, 19, 34, -20, 34]);
  ring(0, 19, 3, ink, 1, mint);
  g.restore();
}
function gate(x, y) {
  g.save();
  g.translate(x, y);
  g.scale(1, 0.39);
  ring(0, 0, 83, '#27485a', 7, ink);
  ring(0, 0, 74, '#af8348', 3, '#1f4656');
  ring(0, 0, 59, mint, 2);
  g.restore();
  g.save();
  g.translate(x, y);
  g.fillStyle = ink;
  g.beginPath();
  g.arc(0, -51, 52, Math.PI, tau);
  g.lineTo(52, 0);
  g.lineTo(-52, 0);
  g.fill();
  for (const d of [-1, 1]) {
    g.save();
    g.scale(d, 1);
    for (let j = 0; j < 5; j++)
      poly(j % 2 ? '#405667' : '#344857', [35, -j * 16, 56, -j * 16 - 2, 58, -j * 16 + 15, 38, -j * 16 + 14]);
    poly('#57747c', [30, -61, 0, -103, 0, -138, 61, -76, 72, -66, 56, -66, 43, -37, 34, -40]);
    poly('#95afac', [0, -138, 63, -77, 75, -74, 45, -73, 0, -118]);
    poly('#9f6739', [28, -59, 59, -65, 62, -56, 33, -50]);
    poly(gold, [45, -30, 52, -16, 46, -5, 39, -17]);
    ring(47, -62, 6, ink, 2, mint);
    g.restore();
  }
  glow(0, -30, 61, '#34c9cb', 0.63);
  bell(0, -94, 1.43, 0.24 * Math.sin(state.time * 2.4));
  g.restore();
  for (let i = 0; i < 13; i++) {
    const s = (state.time * 0.33 + i * 0.31) % 1;
    glow(x + 28 * Math.sin(i * 4 + s), y - 55 * s, 7, mint, 1 - s);
  }
}
export function drawBelfryGate() {
  if (!visible(belfryGate.x, belfryGate.y, 210)) return;
  gate(belfryGate.x, belfryGate.y);
  plaque('THE DROWNED BELFRY', belfryGate.x, belfryGate.y - 153, mint);
}
function courtyard(o, i) {
  if (!visible(o.x, o.y, o.r + 160)) return;
  const { r, x, y } = o;
  g.save();
  g.translate(x, y);
  ring(0, 0, r + 7, '#050d18', 14, '#223141');
  ring(0, 0, r, '#967c55', 6);
  g.save();
  g.beginPath();
  g.arc(0, 0, r - 9, 0, tau);
  g.clip();
  for (let k = -11; k <= 11; k++)
    for (let j = -8; j <= 8; j++) {
      const u = k * 53,
        v = j * 86 + (k % 2) * 43;
      g.fillStyle = ['#394e58', '#334854', '#344956', '#304552', '#384a55'][Math.floor(hash2(k + 3, j + 2) * 5)];
      g.fillRect(v, u, 83, 50);
      g.fillStyle = '#96b4aa23';
      g.fillRect(v, u, 83, 3);
    }
  g.restore();
  for (const k of [0.32, 0.37, 0.68, 0.85, 0.97]) ring(0, 0, r * k, '#a8cca52f', 5);
  for (let n = 0; n < 40; n++) {
    g.rotate(tau / 40);
    poly('#bfaf8366', [-6, r - 36, 0, r - 58, 6, r - 36, 0, r - 18], null);
    if (n % 5 === 0) poly('#83d6bf2c', [0, r * 0.26, 29, r * 0.36, 0, r * 0.65, -29, r * 0.36], null);
  }
  ring(0, 0, 88, '#829889', 6, '#1b2b36');
  ring(0, 0, 81, '#cfa75e', 3);
  for (let n = 0; n < 12; n++) {
    g.rotate(tau / 12);
    poly('#426361', [-11, 53, 0, 25, 11, 53, 0, 74], '#abac85');
  }
  ring(0, 0, 25, '#9a9169', 4, '#0b1c29');
  ring(0, 0, 13, mint, 2, '#3cbfcb');
  g.restore();
  for (const a of [0.67, 1.23, 1.91, 2.47, 3.81, 4.37, 5.05, 5.61]) {
    const x = o.x + Math.cos(a) * r,
      y = o.y + Math.sin(a) * r;
    g.save();
    g.translate(x, y);
    poly('#23374c', [-32, 10, -20, -82, 19, -82, 32, 10, 0, 24]);
    poly('#56707a', [-19, -72, -4, -76, -9, 8, -30, 10]);
    poly('#ae8047', [-29, -85, 30, -85, 19, -65, 0, -58, -22, -68]);
    glow(0, -93, 75, '#18e2df', 0.64);
    poly('#c2fff7', [-9, -93, 3, -121 + Math.sin(state.time * 4 + x) * 7, 10, -92, 0, -80], null);
    g.restore();
  }
  if (i > 0 && i > belfry.stage) plaque('LOCKED', x - r - 20, y);
}
export function drawBellGuard(e) {
  const boss = e.role === 2,
    t = state.time,
    v = boss ? 1.62 : e.role === 1 ? 1.15 : 0.84,
    wind = e.wind > 0;
  g.save();
  g.translate(e.x, e.y);
  g.fillStyle = '#06111a99';
  g.beginPath();
  g.ellipse(0, 0, e.r * 1.2, e.r * 0.46, 0, 0, tau);
  g.fill();
  g.scale(v, v);
  g.translate(0, Math.sin(t * 2.8 + e.seed) * 3 - 5);
  if (e.hit > 0.04) g.globalAlpha = 0.65;
  const cloth = boss ? '#854034' : e.role === 1 ? '#593a74' : '#195564';
  if (boss) censer(wind);
  poly(cloth, [-21, -51, 21, -51, 34, 1, 11, -6, 0, 6, -18, -3, -37, 3]);
  poly('#122937', [-17, -38, 15, -38, 7, -6, -6, -1]);
  for (const d of [-1, 1]) {
    g.save();
    g.scale(d, 1);
    poly('#42586c', [0, -44, 15, -63, 34, -60, 44, -39, 32, -30, 13, -34]);
    poly(gold, [8, -50, 15, -64, 36, -63, 45, -41, 30, -55, 18, -56]);
    poly('#8b5929', [10, -30, 15, -19, 8, -11, 2, -23]);
    ring(27, -46, 5, ink, 2, mint);
    bell(34, -29 - (wind ? 11 : 0), 0.68, wind ? -0.86 : 0.2 * Math.cos(t * 3 + d));
    g.restore();
  }
  poly('#192433', [-18, -60, -10, -77, 12, -76, 19, -60, 11, -40, 0, -35, -13, -44]);
  poly('#5b7382', [-20, -60, -13, -79, 0, -86, 13, -78, 20, -60, 1, -67]);
  poly(gold, [-21, -62, 0, -69, 21, -62, 5, -60, 0, -38, -5, -60]);
  if (boss) poly('#db9640', [-19, -70, -26, -98, -9, -83, 0, -107, 9, -83, 26, -98, 19, -70, 0, -75]);
  for (const d of [-1, 1]) {
    glow(d * 9, -55, 13, wind ? '#f83b39' : mint, 0.85);
    ring(d * 9, -55, 2.8, mint, 1, '#fff');
  }
  g.restore();
  const w = e.r * 2;
  g.fillStyle = ink;
  g.fillRect(e.x - w / 2 - 2, e.y - v * 111 - 3, w + 4, 8);
  g.fillStyle = wind ? '#ffb85e' : '#ff5254';
  g.fillRect(e.x - w / 2, e.y - v * 111 - 1, (w * e.hp) / e.max, 4);
}
export function drawBelfry() {
  g.save();
  g.fillStyle = '#081b2a';
  g.fillRect(0, 0, W, H);
  g.translate(-cam.x, -cam.y);
  for (let i = 0; i < 480; i++) {
    const x = cam.x + hash2(i, 2) * W,
      y = cam.y + hash2(i, 8) * H;
    g.fillStyle = '#37768838';
    g.fillRect(x + Math.sin(state.time + i) * 9, y, 22 + 18 * Math.cos(i), 2);
  }
  for (let i = 0; i < 3; i++) courtyard(bells[i], i);
  for (let i = 1; i <= Math.min(2, belfry.stage); i++) {
    const { x, y } = bells[i];
    for (let k = 0; k < 10; k++) {
      const u = x - 738 + k * 37;
      g.fillStyle = ink;
      g.fillRect(u, y - 93, 37, 186);
      g.fillStyle = k % 2 ? '#725840' : '#846a49';
      g.fillRect(u + 1, y - 90, 34, 180);
      g.fillStyle = gold;
      g.fillRect(u, y - 86, 37, 4);
      g.fillRect(u, y + 82, 37, 4);
    }
  }
  gate(stairs.x, stairs.y);
  plaque('WAY OUT', stairs.x, stairs.y + 60, mint);
  if (belfry.mode === 'ready') {
    const b = bells[belfry.stage];
    plaque('◆ ' + b.name.toUpperCase(), b.x, b.y - 106, gold);
  }
  if (belfry.mode === 'cleared') {
    gate(bells[2].x, bells[2].y);
    plaque('RETURN TO SALTWIND', bells[2].x, bells[2].y + 53, mint);
  }
  for (const h of belfry.hazards) {
    g.save();
    g.beginPath();
    g.arc(h.x, h.y, h.r, 0, tau);
    if (h.inner) {
      g.moveTo(h.x + h.inner, h.y);
      g.arc(h.x, h.y, h.inner, 0, tau, true);
    }
    g.fillStyle = h.hit ? '#fff2aa88' : '#ed383454';
    g.fill('evenodd');
    g.strokeStyle = '#ff9763';
    g.lineWidth = 3;
    g.stroke();
    if (!h.hit) ring(h.x, h.y, h.inner + ((h.r - h.inner) * h.age) / h.wait, '#ffe091bb', 3);
    g.restore();
  }
  projectLandscape();
  drawCombat(visible);
  drawParty();
  g.restore();
}
