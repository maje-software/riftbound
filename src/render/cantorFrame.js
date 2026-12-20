// Crop the lit character and its projected shadow on one transparent tile, anchored to the feet.
import { castShadow } from './reliquary.js';
export function cantorFrame(tile, p, source, l, t, w, h, left, top) {
  const q = p.detail,
    x = -left,
    y = -top,
    width = w / q,
    height = h / q;
  const extra = p.baseFX ? 103 : 0;
  const x0 = Math.min(-extra, Math.floor(x - Math.max(0, y + height) * 0.87) - 1),
    y0 = Math.min(-extra, Math.floor(y) - 1);
  const sx = Math.max(extra, Math.ceil(x + width + (p.ground ? Math.max(0, -y) * 0.87 : 0))) - x0 + 1;
  const sy = Math.ceil(Math.max(extra * 0.35, y + height, 1 - y * 0.161)) - y0 + 1;
  const scale = Math.min(p.detail > 3 ? 4 : 2.3, Math.max(1.45, p.screenScale * 1.13));
  const W = Math.ceil(sx * scale),
    H = Math.ceil(sy * scale);
  if (tile.width !== W) tile.width = W;
  if (tile.height !== H) tile.height = H;
  const c = tile.getContext('2d');
  c.setTransform(1, 0, 0, 1, 0, 0);
  c.clearRect(0, 0, W, H);
  c.setTransform(W / sx, 0, 0, H / sy, (-x0 * W) / sx, (-y0 * H) / sy);
  if (p.ground) castShadow(c, source, l, t, w, h, x, y, width, height, p.ground);
  p.baseFX?.(c);
  c.imageSmoothingQuality = 'medium';
  c.drawImage(source, l, t, w, h, x, y, width, height);
  return { x: x0, y: y0, w: sx, h: sy };
}
