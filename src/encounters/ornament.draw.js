// Small drawing primitives for faceted relief, outlined inlay, radial paint and articulated pieces.
import { ctx as g, cam, W, H } from '../render/canvas.js';
export const ink = '#111424',
  tau = Math.PI * 2;
export const visible = (x, y, pad = 100) => x > cam.x - pad && x < cam.x + W + pad && y > cam.y - pad && y < cam.y + H + pad;
export function place(x, y, angle = 0, sx = 1, sy = sx) {
  g.save();
  g.translate(x, y);
  if (angle) g.rotate(angle);
  g.scale(sx, sy);
  g.lineCap = g.lineJoin = 'round';
}
export function pair(fn) {
  for (const s of [-1, 1]) {
    place(0, 0, 0, s, 1);
    fn(s);
    g.restore();
  }
}
export function shape(color, ...p) {
  g.beginPath();
  for (let i = 0; i < p.length; i += 2) g.lineTo(p[i], p[i + 1]);
  g.closePath();
  g.fillStyle = color;
  g.fill();
}
export function trace(color, w, ...p) {
  g.beginPath();
  for (let i = 0; i < p.length; i += 2) g.lineTo(p[i], p[i + 1]);
  g.strokeStyle = color;
  g.lineWidth = w;
  g.stroke();
}
export function rim(color, w, x, y, rx, ry = rx, a = 0, lo = 0, hi = tau) {
  g.strokeStyle = color;
  g.lineWidth = w;
  g.beginPath();
  g.ellipse(x, y, rx, ry, a, lo, hi);
  g.stroke();
}
export function plate(color, ...p) {
  shape(color, ...p);
  g.lineWidth = 2;
  g.strokeStyle = ink;
  g.stroke();
}
export function lens(x, y, w, h, c, shine = '#fff7c7') {
  plate(c, x - w, y, x, y - h, x + w, y, x, y + h);
  shape('#230e406e', x, y - h, x + w - 1, y, x, y + h);
  trace(shine, 1.6, x - w + 2, y, x, y - h + 2, x + 2, y - h + 6);
}
export function light(x, y, r, c, opacity) {
  const halo = g.createRadialGradient(x, y, 0, x, y, r);
  halo.addColorStop(0, c);
  halo.addColorStop(1, c + '00');
  g.save();
  g.globalAlpha *= opacity;
  g.fillStyle = halo;
  g.fillRect(x - r, y - r, r * 2, r * 2);
  g.restore();
}
