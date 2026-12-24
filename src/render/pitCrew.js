// Miners at the old haul stops. The cart, crew and forge work follow the shared world clock.
import { ctx as g } from './canvas.js';
import { light } from './gradients.js';
import { box, plane, spot, gem, stroke } from './travertine.js';
import { still } from './battlePaint.js';

const dark = '#161329',
  wood = '#a46340',
  iron = '#49526b',
  sun = '#ffc46d';
function wheel(x) {
  spot(g, x, 0, 10, 10, dark);
  spot(g, x, -1, 8, 8, iron);
  spot(g, x, 0, 5, 5, dark);
  spot(g, x, 0, 2, 2, sun);
}
function cart() {
  spot(g, 0, 7, 54, 13, '#16132b99');
  for (let i = 0; i < 7; i++) gem(g, i * 9 - 28, -33, 10, 10 + (i % 3) * 6, i % 2 ? '#54ccc4' : '#9defff');
  plane(g, dark, -45, -37, 45, -37, 34, -3, -34, -3);
  plane(g, wood, -40, -33, 40, -33, 32, -6, -33, -6);
  box(g, -44, -36, 88, 6, iron);
  for (const i of [-1, 1]) {
    stroke(g, 6, dark, i * 29, -36, i * 24, -5);
    stroke(g, 3, iron, i * 29, -36, i * 24, -5);
    for (const y of [-31, -12]) spot(g, i * (y < -20 ? 28 : 25), y, 1.5, 1.5, sun);
    wheel(i * 22);
  }
  gem(g, 0, -20, 9, 9, dark);
  gem(g, 0, -20, 6, 6, sun);
}
function body() {
  box(g, -12, -34, 24, 24, dark);
  box(g, -10, -30, 20, 18, '#88563a');
  stroke(g, 5, '#d39659', -11, -27, 10, -18);
  box(g, -13, -17, 26, 6, dark);
  box(g, -1, -17, 6, 5, sun);
  spot(g, -1, -40, 16, 15, dark);
  spot(g, 1, -39, 13, 13, '#d89158');
  plane(g, '#6a3226', -14, -40, -8, -34, 12, -32, 10, -23, 0, -19, -11, -27);
  spot(g, 1, -37, 1.7, 2.4, dark);
  spot(g, 10, -37, 1.7, 2.4, dark);
  spot(g, 6, -32, 4, 3, '#f3ba78');
  spot(g, -1, -49, 15, 11, dark);
  spot(g, -1, -49, 13, 9, iron);
  box(g, -18, -49, 36, 7, dark);
  box(g, -16, -48, 33, 4, sun);
  gem(g, 6, -49, 6, 8, dark);
  gem(g, 6, -49, 4, 6, '#ffe899');
}
function miner(x, y, t, heading, hacking) {
  const gait = hacking ? 0 : Math.sin(t * 7);
  const hit = hacking ? Math.sin(t * 3.5) : 0;
  g.save();
  g.translate(x, y);
  g.scale(heading, 1);
  spot(g, 0, 1, 22, 6, '#100c2188');
  for (const s of [-1, 1]) {
    const u = s * (6 + gait * 5);
    stroke(g, 7, dark, 6 * s, -10, u, -2);
    spot(g, u, -2 - Math.max(0, s * gait * 5), 6, 4, dark);
  }
  g.translate(0, -Math.abs(gait) * 2 + hit * 2);
  g.rotate(hit * 0.15);
  still('haul crew', 58, 78, 67, body);
  light(g, 6, -49, 36, '#ffbc4888');
  g.save();
  g.translate(12, -23);
  g.rotate(hacking ? 0.46 + 1.05 * hit : 0.38 * gait);
  if (hacking) {
    stroke(g, 5, dark, 0, 7, 3, -33);
    stroke(g, 3, wood, 0, 7, 3, -33);
    plane(g, dark, -15, -29, -4, -38, 8, -38, 22, -27, 4, -31);
    plane(g, '#bcc4cf', -13, -30, -4, -36, 9, -36, 18, -30, 3, -33);
    if (hit > 0.78) light(g, 4, -39, 26, '#ffdd78ce');
  } else {
    stroke(g, 2, dark, 0, 1, 0, 9);
    gem(g, 0, 13, 8, 11, dark);
    gem(g, 0, 13, 5, 8, sun);
    light(g, 0, 13, 35, '#ff962baa');
  }
  spot(g, 0, 0, 6, 6, dark);
  spot(g, 0, 0, 4, 4, '#cc8649');
  g.restore();
  g.restore();
}
export function pitCrew(x, y, t) {
  g.save();
  g.translate(x, y);
  for (const side of [-1, 1]) {
    g.save();
    g.translate(side * 124, 12);
    for (let j = 0; j < 4; j++) {
      box(g, -30 + j * 13, -21 - (j % 2) * 8, 20, 22, dark);
      box(g, -28 + j * 13, -19 - (j % 2) * 8, 16, 18, wood);
      stroke(g, 3, sun, -28 + j * 13, -18 - (j % 2) * 8, -12 + j * 13, -3 - (j % 2) * 8);
    }
    g.restore();
  }
  for (let i = 0; i < 19; i++) {
    const u = i * 31 - 280;
    stroke(g, 8, dark, u, 85, u, 128);
    stroke(g, 4, wood, u, 86, u, 127);
  }
  for (const v of [94, 119]) {
    stroke(g, 7, dark, -291, v, 291, v);
    stroke(g, 3, '#797692', -291, v - 1, 291, v - 1);
  }
  const a = t * 0.43;
  const u = 204 * Math.sin(a),
    dir = Math.cos(a) > 0 ? 1 : -1;
  miner(-178, 18, t, 1, true);
  miner(186, 12, t + 1.5, -1, true);
  miner(u - 54, 111, t, dir, false);
  g.save();
  g.translate(u, 105);
  still('haul cart', 129, 92, 68, cart);
  g.restore();
  for (const side of [-1, 1]) {
    stroke(g, 4, dark, side * 263, -36, side * 263, -143);
    stroke(g, 2, '#ac7957', side * 263, -143, side * 135, -164, 0, -205);
    for (let i = 1; i < 8; i++) {
      const px = side * 33 * i,
        py = -205 + i * 8 + (i < 4 ? 0 : 3);
      gem(g, px, py + 10 + Math.sin(i + t) * 2, 5, 10, (side * i) % 3 === 0 ? '#75ffee' : sun);
      light(g, px, py + 10, 26, '#ffbc5277');
    }
  }
  g.restore();
}
