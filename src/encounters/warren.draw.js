// The Lantern Warren: a burrow of roots and hanging lanterns, its mouth in Briarfall, and its three small bosses.
import { projectLandscape } from '../render/hills.js';
import { cam, ctx as g, W, H } from '../render/canvas.js';
import { glow, plaque } from '../render/landscape.js';
import { drawCombat, drawParty } from '../render/actors.js';
import { drawShapes } from '../render/shapes.js';
import { warrenGate, halls, burrowStairs } from '../world/warren.js';
import { warren } from './warren.js';
import { state } from '../core/state.js';
import { hash2 } from '../core/math.js';
const tau = Math.PI * 2,
  ink = '#1a0f08',
  amber = '#ffbf5e';
const visible = (x, y, r = 70) => x + r > cam.x && y + r > cam.y && x - r < cam.x + W && y - r < cam.y + H;
function poly(c, pts, edge = ink, w = 1.6) {
  g.beginPath();
  for (let i = 0; i < pts.length; i += 2) (i ? g.lineTo : g.moveTo).call(g, pts[i], pts[i + 1]);
  g.closePath();
  g.fillStyle = c;
  g.fill();
  if (edge) {
    g.strokeStyle = edge;
    g.lineWidth = w;
    g.stroke();
  }
}
function disc(x, y, r, c, edge = ink) {
  g.beginPath();
  g.arc(x, y, r, 0, tau);
  g.fillStyle = c;
  g.fill();
  if (edge) {
    g.strokeStyle = edge;
    g.lineWidth = 1.5;
    g.stroke();
  }
}
// A paper lantern on a string, swaying.
function lantern(x, y, s, seed) {
  const sway = Math.sin(state.time * 1.3 + seed) * 0.18;
  g.save();
  g.translate(x, y);
  g.rotate(sway);
  g.strokeStyle = '#3a2614';
  g.lineWidth = 1.4;
  g.beginPath();
  g.moveTo(0, -40 * s);
  g.lineTo(0, -12 * s);
  g.stroke();
  glow(0, 0, 60 * s, amber, 0.7 + Math.sin(state.time * 5 + seed) * 0.08);
  g.beginPath();
  g.ellipse(0, 0, 9 * s, 12 * s, 0, 0, tau);
  g.fillStyle = '#ffcf6e';
  g.fill();
  g.strokeStyle = '#8a3a14';
  g.lineWidth = 1.4;
  g.stroke();
  g.fillStyle = '#5a2a10';
  g.fillRect(-5 * s, -14 * s, 10 * s, 3 * s);
  g.fillRect(-5 * s, 11 * s, 10 * s, 3 * s);
  g.restore();
}
// The burrow mouth on the surface: a mound with a round door of roots and two lanterns.
function mouth(x, y) {
  g.save();
  g.translate(x, y);
  g.fillStyle = '#00000040';
  g.beginPath();
  g.ellipse(0, 18, 120, 34, 0, 0, tau);
  g.fill();
  poly('#5a4026', [-110, 20, -80, -40, -30, -72, 30, -72, 80, -40, 110, 20]);
  poly('#6e8a3a', [-100, -6, -74, -44, -28, -70, 28, -70, 74, -44, 100, -6, 60, -30, 0, -46, -60, -30], null);
  g.beginPath();
  g.ellipse(0, 4, 46, 44, 0, Math.PI, 0);
  g.lineTo(46, 20);
  g.lineTo(-46, 20);
  g.closePath();
  g.fillStyle = '#120a05';
  g.fill();
  g.strokeStyle = '#8a5a2a';
  g.lineWidth = 6;
  g.stroke();
  g.strokeStyle = '#3a2614';
  g.lineWidth = 3;
  for (let i = 0; i < 6; i++) {
    g.beginPath();
    g.moveTo(-50 + i * 20, -40 - Math.abs(i - 2.5) * 4);
    g.quadraticCurveTo(-46 + i * 19, -10, -40 + i * 16, 20);
    g.stroke();
  }
  glow(0, 0, 60, amber, 0.35 + Math.sin(state.time * 2) * 0.08);
  g.restore();
  lantern(x - 70, y - 30, 1, 1);
  lantern(x + 70, y - 30, 1, 2);
}
export function drawWarrenGate() {
  if (visible(warrenGate.x, warrenGate.y, 200)) mouth(warrenGate.x, warrenGate.y);
}
function hall(o, i) {
  const open = i <= warren.stage;
  g.save();
  g.beginPath();
  g.arc(o.x, o.y, o.r + 30, 0, tau);
  g.fillStyle = '#2a1a0e';
  g.fill();
  const floor = g.createRadialGradient(o.x, o.y, 20, o.x, o.y, o.r);
  floor.addColorStop(0, open ? '#9a7448' : '#5a4028');
  floor.addColorStop(0.7, open ? '#7a5634' : '#4a3420');
  floor.addColorStop(1, '#4a3018');
  g.beginPath();
  g.arc(o.x, o.y, o.r, 0, tau);
  g.fillStyle = floor;
  g.fill();
  // Packed earth rings and pebbles.
  g.strokeStyle = '#2a1a0e66';
  g.lineWidth = 2;
  for (let k = 1; k < 4; k++) {
    g.beginPath();
    g.arc(o.x, o.y, (o.r * k) / 4, 0, tau);
    g.stroke();
  }
  for (let k = 0; k < 40; k++) {
    const a = hash2(i, k) * tau,
      r = Math.sqrt(hash2(k, i + 7)) * (o.r - 20);
    g.fillStyle = k % 3 ? '#5e4428' : '#a8845a';
    g.beginPath();
    g.ellipse(o.x + Math.cos(a) * r, o.y + Math.sin(a) * r, 4 + (k % 4), 3, a, 0, tau);
    g.fill();
  }
  // Roots over the wall, glowing mushrooms at their feet, lanterns hung between them.
  for (let k = 0; k < 18; k++) {
    const a = (k / 18) * tau + i,
      x = o.x + Math.cos(a) * (o.r + 8),
      y = o.y + Math.sin(a) * (o.r + 8);
    g.strokeStyle = '#4a2e16';
    g.lineWidth = 7;
    g.beginPath();
    g.moveTo(x, y);
    g.quadraticCurveTo(x - Math.cos(a) * 30 + 12, y - Math.sin(a) * 30, x - Math.cos(a) * 52, y - Math.sin(a) * 52 + 8);
    g.stroke();
    if (k % 3 === 0) {
      const mx = o.x + Math.cos(a + 0.1) * (o.r - 22),
        my = o.y + Math.sin(a + 0.1) * (o.r - 22);
      glow(mx, my, 20, '#7affc8', 0.5);
      disc(mx, my - 4, 5, '#9affd8');
    }
    if (k % 3 === 1) lantern(o.x + Math.cos(a) * (o.r - 40), o.y + Math.sin(a) * (o.r - 40), 0.8, k + i * 7);
  }
  g.restore();
}
export function drawWarren() {
  g.save();
  g.fillStyle = '#120b06';
  g.fillRect(0, 0, W, H);
  g.translate(-cam.x, -cam.y);
  // Tunnels first, under the halls.
  for (let i = 1; i <= Math.min(2, warren.stage); i++) {
    const a = halls[i - 1],
      b = halls[i];
    g.fillStyle = '#2a1a0e';
    g.fillRect(a.x, b.y - 96, b.x - a.x, 192);
    g.fillStyle = '#5a3e24';
    g.fillRect(a.x, b.y - 84, b.x - a.x, 168);
    for (let x = a.x + 60; x < b.x - 60; x += 140) lantern(x, b.y - 60, 0.7, x);
  }
  halls.forEach(hall);
  // The ladder out.
  g.fillStyle = '#6a4a2a';
  for (let k = 0; k < 6; k++) g.fillRect(burrowStairs.x - 22, burrowStairs.y - 50 + k * 18, 44, 5);
  g.fillRect(burrowStairs.x - 26, burrowStairs.y - 56, 5, 110);
  g.fillRect(burrowStairs.x + 21, burrowStairs.y - 56, 5, 110);
  glow(burrowStairs.x, burrowStairs.y - 70, 60, '#ffe9b0', 0.5);
  plaque('WAY OUT', burrowStairs.x, burrowStairs.y + 70, '#ffe6a4');
  if (warren.mode === 'ready') {
    const h = halls[warren.stage];
    plaque('◆ ' + h.name.toUpperCase(), h.x, h.y - 120, amber);
  }
  if (warren.mode === 'cleared') plaque('E · CLIMB BACK TO BRIARFALL', halls[2].x, halls[2].y + 60, '#ffe6a4');
  drawShapes(visible);
  projectLandscape();
  drawCombat(visible);
  drawParty();
  g.restore();
}
// Tallow Wickthief: a stub of a candle with a flame far too big for it, a stolen wick in its fists.
function pip(e, t) {
  const hop = e.hop ? Math.sin(Math.min(1, 1 - e.hop.t / 0.95) * Math.PI) * 60 : 0,
    squash = 1 + Math.sin(t * 9) * 0.05;
  g.translate(0, -hop);
  g.scale(1 / squash, squash);
  glow(0, -46, 70, '#ff9a3a', 0.6);
  poly('#f3e2c0', [-14, 0, -16, -30, -10, -36, 10, -36, 16, -30, 14, 0]);
  poly('#e8cfa2', [-16, -30, -10, -36, 10, -36, 16, -30, 6, -26, 0, -30, -6, -26], null);
  for (const s of [-1, 1]) poly('#f3e2c0', [s * 14, -22, s * 26, -14 + Math.sin(t * 8 + s) * 4, s * 22, -8, s * 12, -14]);
  // The flame, flickering, two tongues.
  for (const [c, sc] of [
    ['#ff6a1a', 1.25],
    ['#ffb347', 0.95],
    ['#fff4c8', 0.55],
  ]) {
    const f = Math.sin(t * 14) * 3,
      h = 52 * sc + Math.sin(t * 11) * 4;
    poly(
      c,
      [
        -12 * sc,
        -36,
        -16 * sc + f,
        -36 - h * 0.45,
        -4 * sc,
        -36 - h * 0.7,
        f,
        -36 - h,
        6 * sc,
        -36 - h * 0.65,
        15 * sc - f,
        -36 - h * 0.4,
        12 * sc,
        -36,
      ],
      null,
    );
  }
  for (const s of [-1, 1]) {
    disc(s * 5, -20, 3.2, '#1a0f08', null);
    disc(s * 5 + 0.8, -21, 1.2, '#ffe9a0', null);
  }
  poly('#1a0f08', [-5, -11, 5, -11, 0, -6], null);
}
// A moth: Lumen white-gold, Dusksilk violet and starry. The wings beat fast; eyespots glow.
function moth(e, t, dark) {
  const flap = Math.abs(Math.sin(t * 16 + e.seed)),
    wing = dark ? '#3a2266' : '#fff0c0',
    rim = dark ? '#a77bff' : '#ffcf6b';
  g.translate(0, -34 + Math.sin(t * 3 + e.seed) * 6);
  glow(0, 0, 70, dark ? '#a77bff' : '#fff2a8', 0.55);
  for (const s of [-1, 1]) {
    g.save();
    g.scale(s * (0.35 + flap * 0.65), 1);
    poly(wing, [2, -4, 30, -34, 50, -26, 46, 2, 20, 6], rim, 1.6);
    poly(wing, [2, 4, 30, 10, 38, 28, 18, 34, 4, 14], rim, 1.6);
    disc(32, -16, 6, rim, null);
    disc(32, -16, 2.6, dark ? '#fff' : '#3a2414', null);
    if (dark)
      for (let k = 0; k < 4; k++) {
        g.fillStyle = '#ffffffcc';
        g.fillRect(14 + k * 7, -26 + ((k * 13) % 20), 1.6, 1.6);
      }
    g.restore();
  }
  poly(dark ? '#20123a' : '#e8d4a0', [-4, -14, 4, -14, 5, 18, 0, 24, -5, 18]);
  for (const s of [-1, 1]) {
    g.strokeStyle = rim;
    g.lineWidth = 1.4;
    g.beginPath();
    g.moveTo(s * 2, -14);
    g.quadraticCurveTo(s * 10, -30, s * 14, -28);
    g.stroke();
    disc(s * 2.5, -12, 1.8, dark ? '#d9b8ff' : '#3a2414', null);
  }
}
// The Brass Kestrel: a clockwork bird with a spinning gear in its chest and a fan of blade feathers.
function wren(e, t) {
  const diving = !!e.hop,
    flap = diving ? 0.15 : Math.abs(Math.sin(t * 10)),
    lean = diving ? Math.cos(e.face) * 0.5 : 0;
  g.translate(0, -36 + (diving ? 10 : Math.sin(t * 2.5) * 5));
  g.rotate(lean);
  glow(0, 0, 80, '#ffcf6b', 0.45);
  // Tail of blades.
  for (let k = -2; k <= 2; k++) {
    g.save();
    g.rotate(Math.PI / 2 + k * 0.22);
    poly(k % 2 ? '#c8902e' : '#e8b44a', [0, 12, -4, 40, 0, 50, 4, 40]);
    g.restore();
  }
  // Wings.
  for (const s of [-1, 1]) {
    g.save();
    g.scale(s, 1);
    g.rotate(-0.6 + flap * 0.9);
    poly('#b07a26', [6, -4, 30, -26, 50, -24, 58, -12, 46, -2, 26, 4]);
    for (let k = 0; k < 4; k++) poly('#e8b44a', [20 + k * 9, -6, 26 + k * 9, -24 + k * 2, 31 + k * 9, -4], ink, 1);
    g.restore();
  }
  // Body, chest gear, head.
  g.beginPath();
  g.ellipse(0, 0, 18, 22, 0, 0, tau);
  g.fillStyle = '#c8902e';
  g.fill();
  g.strokeStyle = ink;
  g.lineWidth = 2;
  g.stroke();
  g.save();
  g.translate(0, 4);
  g.rotate(t * (e.wind > 0 ? 9 : 3));
  for (let k = 0; k < 8; k++) {
    g.rotate(tau / 8);
    g.fillStyle = '#f2d27a';
    g.fillRect(-2, -12, 4, 4);
  }
  disc(0, 0, 9, '#f2d27a');
  disc(0, 0, 3, '#7ad8ff', null);
  g.restore();
  disc(0, -24, 12, '#d9a03a');
  poly('#f2d27a', [8, -26, 22, -22, 8, -19]);
  disc(4, -27, 3.4, '#0a1a2a', null);
  glow(4, -27, 12, e.wind > 0 ? '#ff6a3a' : '#7ad8ff', 0.9);
  for (let k = 0; k < 3; k++) poly('#e8b44a', [-6 + k * 4, -34, -10 + k * 6, -46 + k * 2, -2 + k * 4, -35], ink, 1);
}
export function drawLanternling(e) {
  const t = state.time + e.seed;
  g.save();
  g.translate(e.x, e.y);
  g.fillStyle = '#00000055';
  g.beginPath();
  g.ellipse(0, 4, e.r * 1.4, e.r * 0.5, 0, 0, tau);
  g.fill();
  if (e.hit > 0.04) g.globalAlpha = 0.7;
  g.save();
  g.scale(1.15, 1.15);
  if (e.role === 0) pip(e, t);
  else if (e.role === 1) moth(e, t, e.twin === 1);
  else {
    if (Math.cos(e.face) < 0) g.scale(-1, 1);
    wren(e, t);
  }
  g.restore();
  g.restore();
  const w = 56;
  g.fillStyle = ink;
  g.fillRect(e.x - w / 2 - 2, e.y - 118, w + 4, 8);
  g.fillStyle = e.wind > 0 ? '#ffd37a' : '#ff6a4a';
  g.fillRect(e.x - w / 2, e.y - 116, (w * e.hp) / e.max, 4);
}
