// Vesperra chart and terrain share this coastline.
import { land, shore, dock, gate } from './tide.js';
export function outline(g, h) {
  g.beginPath();
  for (let j = 0; j < 144; j++) {
    const a = (j * Math.PI) / 72,
      r = shore(a);
    g.lineTo(h.x + Math.cos(a) * r * h.rx, h.y + Math.sin(a) * r * h.ry);
  }
  g.closePath();
}
const [a, b, c, d, e] = land;
export const roads = [
  [dock, a],
  [a, b],
  [b, d],
  [b, c],
  [c, e],
  [e, gate],
];
