// Render a live, equipped hero once, then pull their feet, torso and head along the curved current at different speeds.
import { ctx, liveCanvas, onSurface } from './canvas.js';
import { light } from './gradients.js';
import { state, player } from '../core/state.js';
import { terrainZ } from '../world/elevation.js';
import { vortex, unravelSeconds } from '../world/vortex.js';

const { cos, sin, atan2, PI, min, max } = Math;
const clamp = (x) => min(1, max(0, x));
const ease = (q) => q * q * (3 - q * 2);
let surface;

export function unravel(paint) {
  const q = clamp((state.time - player.unravelAt) / unravelSeconds);
  if (q >= 1) return;
  const x0 = vortex.x,
    y0 = vortex.y - terrainZ(vortex.x, vortex.y) + (player.z || 0) + 16;
  const dx = player.x - x0,
    dy = player.y - y0;
  const turn = ease(clamp(q / 0.21));
  const stretch = ease(clamp((q - 0.13) / 0.54));
  const squeeze = 1 - ease(clamp((q - 0.8) / 0.19));
  const [ax, ay] = [player.x, player.y - 14];
  const angle = atan2(-dy, -dx) - PI / 2;
  const scaleY = vortex.ry / vortex.rx;
  const distance = Math.hypot(dx, dy / scaleY);
  const bearing = atan2(dy / scaleY, dx);
  // The first tug gets the whole body airborne. The boots reach the event horizon ahead of the head.
  function path(h) {
    const p = clamp(q * q * 1.22 + stretch * (h + 37) * 0.0108);
    const a = bearing + 1.78 * p;
    const x = x0 + distance * cos(a) * (1 - p),
      y = y0 + distance * sin(a) * (1 - p) * scaleY;
    const z = angle * turn;
    h *= 1 + 0.39 * turn;
    return [x - sin(z) * h * (1 - stretch), y - 14 * (1 - p) + cos(z) * h * (1 - stretch) - 34 * sin(turn * PI)];
  }
  const [headX, headY] = path(-28);
  light(ctx, headX, headY, 101, '#8a44fa9e');
  surface ??= liveCanvas(232, 224).getContext('2d');
  surface.setTransform(1, 0, 0, 1, 0, 0);
  surface.clearRect(0, 0, 232, 224);
  surface.save();
  surface.translate(116 - ax, 144 - ay);
  onSurface(surface, paint);
  surface.restore();
  ctx.save();
  ctx.globalAlpha *= squeeze;
  // Affine slices follow the pull. Interpolate tangent angle through the start of the spiral.
  for (let h = -144; h < 80; h += 2) {
    const [x, y] = path(h),
      [u, v] = path(h + 2);
    const len = Math.hypot(u - x, v - y);
    if (len < 0.01) continue;
    const narrow = 1 - 0.83 * stretch * clamp(0.62 + (h + 24) * 0.008);
    const width = narrow * squeeze * (1 + 0.39 * turn);
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(atan2(y - v, x - u) + PI / 2);
    ctx.drawImage(surface.canvas, 0, h + 144, 232, 2, -116 * width, -0.5, 232 * width, len + 1.1);
    ctx.restore();
  }
  const [tipX, tipY] = path(22);
  light(ctx, tipX, tipY, 86, '#f095ff66');
  ctx.globalAlpha *= stretch;
  // Slivers of the silhouette shear off into the throat.
  for (let j = 0; j < 34; j++) {
    const k = (j * 0.618 + q * 1.87) % 1;
    const h = -68 + k * 95;
    const [x, y] = path(h),
      [u, v] = path(h + 8);
    const offset = (j % 2 ? 1 : -1) * (14 + 11 * sin(j * 2.5)) * (1 - k);
    const a = atan2(v - y, u - x);
    ctx.beginPath();
    ctx.moveTo(x + sin(a) * offset, y - cos(a) * offset);
    ctx.lineTo(u + sin(a) * offset * 0.93, v - cos(a) * offset * 0.93);
    ctx.strokeStyle = j % 3 ? '#ffecffbb' : '#fca6ffe6';
    ctx.lineWidth = 1 + (j % 4) * 0.57;
    ctx.stroke();
  }
  ctx.restore();
}
