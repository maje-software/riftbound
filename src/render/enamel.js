// Shared cuts, highlights and four-point sparks for small equipment illustrations.
import { outline } from './outlines.js';

export const ink = '#100e1c',
  ivory = '#fff6cf',
  white = '#f3ffff',
  gold = '#ffbf52';
export function path(g, d, fill, width = 0, edge = ink) {
  const p = outline(d);
  if (width) {
    g.lineWidth = width;
    g.strokeStyle = edge;
    g.stroke(p);
  }
  g.fillStyle = fill;
  g.fill(p);
}
export function disk(g, x, y, r, fill) {
  g.fillStyle = fill;
  g.beginPath();
  g.arc(x, y, r, 0, Math.PI * 2);
  g.fill();
}
export function star(g, x, y, size, fill = ivory, angle = 0) {
  g.save();
  g.translate(x, y);
  g.rotate(angle);
  g.scale(size, size);
  path(g, 'M0 -1 L.15 -.2 .75 0 .15 .2 0 1 -.15 .2 -.75 0 -.15 -.2Z', fill);
  g.restore();
}
