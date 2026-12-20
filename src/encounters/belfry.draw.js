// A tidal chapel of brass and slate. The wardens swing their bells before each peal.
import { vaultDoor } from '../render/vaultDoors.js';
import { drawDelve } from '../render/delveArt.js';
import { projectLandscape } from '../render/hills.js';
import { cam, ctx as g, W, H } from '../render/canvas.js';
import { glow, plaque } from '../render/landscape.js';
import { drawCombat, drawParty } from '../render/actors.js';
import { belfryGate } from '../world/relief.js';
import { bells, stairs } from '../world/belfry.js';
import { belfry } from './belfry.js';
import { state } from '../core/state.js';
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
  if (vaultDoor(g, 'belfry', x, y, state.time)) {
    bell(x, y - 97, 1.38, 0.25 * Math.sin(state.time * 2.4));
    return;
  }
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
export { drawBellGuard } from '../render/vaultKeepers.js';
export function drawBelfry() {
  drawDelve('belfry', belfry);
  g.save();
  g.translate(-cam.x, -cam.y);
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
