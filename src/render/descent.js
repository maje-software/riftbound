// Keep the last unobstructed surface view aligned with the mouth as the lower floor comes into view.
import { ctx, cam, canvas, liveCanvas, W, H } from './canvas.js';
import { player } from '../core/state.js';
import { terrainSmooth as smooth } from '../core/math.js';
import { shaftDepth, SHAFT_DEPTH } from '../world/air.js';

let surface, rim;
// Once per descent, before painting any party members. No copy of the rider or HUD.
export function rememberRim() {
  if (!player.ropeRide || rim?.until === player.shaftUntil) return;
  const scale = Math.min(canvas.width / W, 2048 / W, 1440 / H);
  const w = Math.ceil(W * scale),
    h = Math.ceil(H * scale);
  surface ??= liveCanvas(w, h);
  if (surface.width !== w) surface.width = w;
  if (surface.height !== h) surface.height = h;
  const g = surface.getContext('2d');
  g.globalCompositeOperation = 'copy';
  g.drawImage(canvas, 0, 0, w, h);
  // Feather the far lower edge so fresh cave scenery can enter from below.
  const fade = g.createLinearGradient(0, h * 0.76, 0, h);
  fade.addColorStop(0, '#000');
  fade.addColorStop(1, '#0000');
  g.globalCompositeOperation = 'destination-in';
  g.fillStyle = fade;
  g.fillRect(0, 0, w, h);
  g.globalCompositeOperation = 'source-over';
  rim = { until: player.shaftUntil, x: player.x - cam.x, y: player.y - player.z - cam.y, w: W, h: H };
}
export function revealCave() {
  if (!player.ropeRide || rim?.until !== player.shaftUntil) return;
  const d = shaftDepth(player);
  if (d > 0.96) return;
  const x = player.x - rim.x,
    y = player.y - player.z - SHAFT_DEPTH - rim.y;
  ctx.save();
  ctx.globalAlpha = 1 - smooth(0.05, 0.96, d);
  ctx.drawImage(surface, x, y, rim.w, rim.h);
  ctx.restore();
}
