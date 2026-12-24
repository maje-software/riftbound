// A single hanging braid, the floating anchor above it and the twin seals at the rim and cave floor.
import { gem, plane, spot, stroke } from './travertine.js';
import { light } from './gradients.js';
import { SHAFT_DEPTH } from '../world/air.js';

const ink = '#100e27',
  brass = '#ca8850',
  gold = '#ffe294',
  tide = '#5ffde6',
  white = '#eaffff';
const tau = Math.PI * 2;
function ring(g, r, w, color, start = 0, end = tau) {
  g.strokeStyle = color;
  g.lineWidth = w;
  g.beginPath();
  g.arc(0, 0, r, start, end);
  g.stroke();
}
export function ropeSeal(g, x, y, t, lower = false) {
  g.save();
  g.translate(x, y);
  light(g, 0, 0, 125, '#28f7de64', 0.61);
  g.scale(1, lower ? 0.48 : 0.62);
  spot(g, 0, 0, 51, 51, '#10243bc2');
  ring(g, 49, 5, ink);
  ring(g, 49, 2, brass);
  ring(g, 28, 2, '#5beed799');
  for (const s of [-1, 1]) {
    const dy = s * 11;
    stroke(g, 4, ink, -10, dy + 6, 0, dy - 4, 10, dy + 6);
    stroke(g, 2.5, tide, -10, dy + 6, 0, dy - 4, 10, dy + 6);
  }
  g.rotate(t * 0.43);
  for (let i = 0; i < 12; i++) {
    g.rotate(tau / 12);
    ring(g, 39, 2, tide, -0.22, 0.06);
    gem(g, 40, 6, i % 3 ? 2 : 7, i % 3 ? 3 : 6, i % 3 ? tide : gold);
    if (i % 3 === 0) gem(g, 40, 6, 3, 3, ink);
    stroke(g, 1.5, white, 31, 0, 35, 0);
  }
  g.restore();
}
function crown(g, t) {
  light(g, 0, 0, 90, '#30fad78a');
  g.save();
  g.rotate(t * 0.64);
  for (let i = 0; i < 6; i++) {
    ring(g, 26, 2, '#a8fff4bb', 0.07, 0.84);
    gem(g, 28, 0, 4, 2, i % 2 ? gold : tide);
    g.rotate(tau / 6);
  }
  g.restore();
  for (const s of [-1, 1]) {
    plane(g, ink, s * 4, 19, s * 20, 7, s * 29, -14, s * 15, -6, s * 13, -17, 0, -3);
    plane(g, brass, s * 4, 16, s * 18, 7, s * 25, -10, s * 9, 1);
    stroke(g, 2, gold, s * 6, 12, s * 17, 5, s * 25, -10);
  }
  gem(g, 0, -4, 14, 27, ink);
  gem(g, 0, -4, 11, 23, gold);
  gem(g, 0, -4, 9, 20, '#075462');
  gem(g, 0, -4, 7, 16, tide);
  gem(g, -1, -6, 3.5, 10, white);
  for (let i = 0; i < 3; i++) stroke(g, 3, i === 1 ? brass : gold, -6, 16 + i * 3, 6, 16 + i * 3);
}
// The lower end is anchored in the same place throughout the ride. The hands
// and the load on the main strand move together as the rider pays out rope.
export function braid(g, x, y, t, ride = 0) {
  const h = SHAFT_DEPTH + 135;
  const bend = (d) => Math.sin((d / h) * Math.PI) * (3 * Math.sin(t * 2.4 + d * 0.016) + ride);
  g.save();
  g.translate(x + 18, y - 135);
  g.lineCap = g.lineJoin = 'round';
  const line = [];
  for (let j = 0; j <= 40; j++) {
    const d = (h * j) / 40;
    line.push(bend(d), d);
  }
  for (const [w, c] of [
    [23, '#52ffe118'],
    [12, ink],
    [9, '#08605f'],
    [6, '#2bceb9'],
    [2, white],
  ])
    stroke(g, w, c, ...line);
  for (let i = 17; i < h - 5; i += 8) {
    const u = bend(i);
    stroke(g, 4, '#062b40', u - 3, i + 3, u + 3, i - 2);
    stroke(g, 2.6, i % 3 ? gold : white, u - 3, i + 2, u + 3, i - 3);
  }
  for (let i = 0; i < 15; i++) {
    const d = ((i / 15 + t * 0.34) % 1) * h;
    const a = d * 0.062 + t * 3;
    g.globalAlpha = 0.5 + 0.48 * Math.cos(a);
    const u = bend(d) + Math.sin(a) * (12 + 5 * Math.cos(a));
    gem(g, u, d, 2, 5, white);
    light(g, u, d, 14, '#4affe3b3');
  }
  g.globalAlpha = 1;
  const end = bend(h);
  for (const s of [-1, 0, 1]) {
    stroke(g, 3, brass, end, h - 8, end + s * 7, h + 6, end + s * 8 + Math.cos(t * 3 + s) * 3, h + 14 - Math.abs(s) * 5);
  }
  gem(g, 0, h - 7, 8, 11, ink);
  gem(g, 0, h - 7, 6, 8, gold);
  gem(g, 0, h - 7, 3, 5, tide);
  crown(g, t);
  g.restore();
}
export function rimMagic(g, m, lip, top, t, active) {
  ropeSeal(g, m.x, lip, t);
  // The strand unfurls from the rim towards the hovering crystal.
  for (let i = 0; i < 4; i++) {
    const f = (i * 0.25 + t * 0.61) % 1,
      y = lip - 30 + (top - lip + 45) * f;
    g.save();
    g.globalAlpha = Math.sin(Math.PI * f);
    const x = m.x + 18 * f + Math.sin(f * 6.28 + t) * 8;
    stroke(g, 2, tide, x - 7, y + 5, x, y - 1, x + 7, y + 5);
    light(g, x, y, 20, '#4affe374');
    g.restore();
  }
  if (!active) {
    // Hide the tail behind the foreground bank, leaving a luminous hanging loop.
    g.save();
    g.beginPath();
    g.rect(m.x - 100, top - 258, 210, Math.max(210, lip - top + 199));
    g.clip();
    braid(g, m.x, top, t);
    g.restore();
  }
}
