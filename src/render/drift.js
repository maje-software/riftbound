// Parallax layers repeat in fixed world units. Zoom changes the visible bounds, never the period or the phase.
import { cam, W, H, zoom } from './canvas.js';
const mod = (v, d) => v - d * Math.floor(v / d);
export function field(x, y, depth, periodX, periodY, rx, ry, visit) {
  // The landscape sometimes includes extra rows below the screen. They must not move the vanishing point.
  const midY = innerHeight / (zoom * 2);
  const px = depth * cam.x + (depth - 1) * W * 0.5,
    py = depth * cam.y + (depth - 1) * midY;
  const x0 = mod(x - px + rx, periodX) - rx,
    y0 = mod(y - py + ry, periodY) - ry;
  for (let a = x0; a < W + rx; a += periodX) for (let b = y0; b < H + ry; b += periodY) visit(a, b);
}
export function flake(i, sx, sy, dx, dy, visit) {
  field(i * sx + ((i * 37) % 13) * 11 + dx, i * sy + ((i * 79) % 23) * 7 + dy, 1, 1490, 872, 30, 36, visit);
}
