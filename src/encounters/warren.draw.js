// The Lantern Warren: a burrow of roots and hanging lanterns, its mouth in Briarfall, and its three small bosses.
import { vaultDoor } from '../render/vaultDoors.js';
import { drawDelve } from '../render/delveArt.js';
import { projectLandscape } from '../render/hills.js';
import { cam, ctx as g, W, H } from '../render/canvas.js';
import { glow, plaque } from '../render/landscape.js';
import { drawCombat, drawParty } from '../render/actors.js';
import { drawShapes } from '../render/shapes.js';
import { warrenGate, halls, burrowStairs } from '../world/warren.js';
import { warren } from './warren.js';
import { state } from '../core/state.js';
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
  if (vaultDoor(g, 'warren', x, y, state.time)) return;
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
export function drawWarren() {
  drawDelve('warren', warren);
  g.save();
  g.translate(-cam.x, -cam.y);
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
export { drawLanternling } from '../render/vaultKeepers.js';
