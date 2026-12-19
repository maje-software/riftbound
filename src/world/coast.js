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

// The settlements stand just outside the beacons' guard patrols.
const site = (i, dx, dy, name) => ({ x: land[i].x + dx, y: land[i].y + dy, name });
export const villages = [
  site(0, -70, -40, 'Bellhaven Quay'),
  site(1, -730, -280, 'Honeywell Mill'),
  site(2, -530, 550, 'The Tar Kiln'),
  site(3, 600, -130, 'The Gull Tower'),
  site(4, 455, 670, 'Glassblower’s Row'),
  site(5, -350, -440, 'Widows’ Watch'),
];
export const bells = [site(0, 330, 533, 'Wave'), site(0, -60, 690, 'Keel'), site(0, 440, 190, 'Gull')];
export const secrets = [
  site(1, -350, -930, 'Reed boat'),
  site(2, 280, 1020, 'Tar barrel'),
  site(3, -570, -385, 'Kite spool'),
  site(4, 1030, -130, 'Wine bottle'),
];
export const townGround = (x, y) =>
  villages.some((h, i) => Math.abs(h.x - x) < (i === 0 ? 510 : 308) && Math.abs(h.y - y) < 286) ||
  [...bells, ...secrets].some((h) => Math.hypot(x - h.x, y - h.y) < 104) ||
  Math.hypot(x - dock.x, y - dock.y) < 180 ||
  Math.hypot(x - dock.x - 560, y - 6920) < 160;
