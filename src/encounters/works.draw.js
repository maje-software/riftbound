// Clockwork platforms, articulated fox and owl rigs, timing indicators and the brass lift.
import { vaultDoor } from '../render/vaultDoors.js';
import { drawDelve } from '../render/delveArt.js';
import { projectLandscape } from '../render/hills.js';
import { ctx as g, cam, W, H } from '../render/canvas.js';
import { oval as o, line as l } from '../render/horses.js';
import { drawParty, drawCombat } from '../render/actors.js';
import { glow, shade, plaque } from '../render/landscape.js';
import { works as w, hatch, lift, floors, switches } from '../world/works.js';
import { state } from '../core/state.js';
const tau = 2 * Math.PI,
  brass = '#e7a551',
  light = '#ffdc89',
  ink = '#130f1d',
  teal = '#64f6ed',
  hot = '#ff6e28';
const vis = (x, y, r = 80) => x + r > cam.x && y + r > cam.y && x - r < cam.x + W && y - r < cam.y + H;
function ring(x, y, r, c, w = 2) {
  g.strokeStyle = c;
  g.lineWidth = w;
  g.beginPath();
  g.arc(x, y, r, 0, tau);
  g.stroke();
}
function gear(r, a, c, count = 16) {
  g.save();
  g.rotate(a);
  ring(0, 0, r * 0.83, ink, r * 0.26);
  ring(0, 0, r * 0.83, c, r * 0.18);
  g.fillStyle = c;
  for (let j = 0; j < count; j++) {
    g.rotate(tau / count);
    g.fillRect(-r * 0.09, r * 0.85, r * 0.18, r * 0.17);
  }
  for (let j = 0; j < 6; j++) {
    g.rotate(tau / 6);
    g.fillRect(-r * 0.04, 0, r * 0.08, r * 0.83);
  }
  o(0, 0, r * 0.25, r * 0.25, c);
  o(0, 0, r * 0.12, r * 0.12, ink);
  g.restore();
}
function portal(x, y) {
  if (vaultDoor(g, 'mine', x, y, state.time)) return;
  g.save();
  g.translate(x, y);
  shade(0, 8, 66, 24);
  g.translate(0, -37);
  gear(61, state.time * 0.3, brass, 18);
  ring(0, 0, 37, ink, 10);
  ring(0, 0, 35, light, 2);
  o(0, 0, 33, 33, '#09293b');
  glow(0, 0, 42, teal, 0.88);
  gear(24, -state.time, teal, 10);
  for (const s of [-1, 1]) {
    l(ink, 15, [s * 47, -12], [s * 47, 50]);
    l(brass, 8, [s * 47, -12], [s * 47, 50]);
    o(s * 47, -14, 8, 8, light);
  }
  g.restore();
}
export function foundryGate() {
  if (vis(hatch.x, hatch.y, 160)) {
    portal(hatch.x, hatch.y);
    plaque('CINDERCLOCK WORKS', hatch.x, hatch.y + 35, light);
  }
}
export { clockmaker } from '../render/vaultKeepers.js';
export function worksScene() {
  drawDelve('mine', w);
  g.save();
  g.translate(-cam.x, -cam.y);
  portal(lift.x, lift.y);
  plaque('EXIT', lift.x, lift.y + 36, light);
  if (w.mode === 'levers' || w.power === 3)
    switches.forEach(({ x, y }, i) => {
      const lit = w.power & (1 << i);
      shade(x, y, 30, 9);
      o(x, y, 24, 10, ink);
      ring(x, y, 28, lit ? teal : light, 2);
      l(brass, 7, [x, y], [x + (lit ? 16 : -16), y - 25]);
      o(x + (lit ? 16 : -16), y - 25, 10, 10, lit ? teal : hot);
      plaque(lit ? 'ON' : 'E · PULL', x, y - 58, lit ? teal : light);
    });
  if (w.mode === 'cleared') {
    portal(floors[1].x, floors[1].y);
    plaque('RETURN', floors[1].x, floors[1].y + 34, light);
  }
  for (const h of w.hazards) {
    g.save();
    g.translate(h.x, h.y);
    const f = Math.min(1, h.age / h.wait),
      color = h.safe ? teal : '#ff9756';
    g.lineWidth = 3;
    g.strokeStyle = color;
    g.fillStyle = h.safe ? '#29daf24a' : h.hit ? '#fff08799' : '#f540324d';
    if (h.angle === null) {
      o(0, 0, h.r, h.r, g.fillStyle);
      ring(0, 0, h.r, color, 3);
      ring(0, 0, h.r * (1 - f), light, 2);
      if (h.safe) plaque('SAFE', 0, -42, teal);
    } else {
      g.rotate(h.angle);
      g.fillRect(-960, -h.r, 1920, h.r * 2);
      g.strokeRect(-960, -h.r, 1920, h.r * 2);
      for (let d of [-1, 1]) l(light, 2, [-960, h.r * d * (1 - f)], [960, h.r * d * (1 - f)]);
    }
    g.restore();
  }
  projectLandscape();
  drawCombat(vis);
  drawParty();
  g.restore();
}
