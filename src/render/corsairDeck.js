// The deck of a boarded pirate ship: the sea around it, the hull, the chest at the bow and the Sunfins at its stern.
import { player, slots, state } from '../core/state.js';
import { hash2 } from '../core/math.js';
import { fleet } from '../world/privateers.js';
import { berthAt, CHEST, PLANK, railing } from '../world/corsairDeck.js';
import { drawShapes } from './shapes.js';
import { drawCombat, drawParty } from './actors.js';
import { art, floor } from './battlePaint.js';
import { ctx as g, inView } from './canvas.js';
import { openView } from './effects.js';
import { light, linear } from './gradients.js';
import { openSea, ship } from './passage.js';
import { box, gem, plane, spot, stroke } from './travertine.js';

const ink = '#100f24',
  gold = '#ffcd67';
const RAIL = 62; // from the planks to the outside of the hull
function hull(out) {
  const p = new Path2D();
  for (const [x, y] of railing(out)) p.lineTo(x, y);
  p.closePath();
  return p;
}
function fill(path, colour, border, width) {
  g.fillStyle = colour;
  g.fill(path);
  if (!border) return;
  g.strokeStyle = border;
  g.lineWidth = width;
  g.stroke(path);
}
function cannon(x, side) {
  g.save();
  g.translate(x, side * 292);
  g.scale(1.25, side * 1.25);
  box(g, -20, -10, 40, 34, ink);
  box(g, -17, -7, 34, 26, '#914b2a');
  box(g, -12, -14, 24, 68, ink);
  box(g, -7, -12, 14, 59, '#4f5062');
  for (const y of [-4, 24, 43]) box(g, -13, y, 26, 5, gold);
  g.restore();
}
function lamp(x, y) {
  box(g, x - 14, y - 18, 28, 42, ink);
  box(g, x - 9, y - 10, 18, 25, gold);
  light(g, x, y, 170, '#ffab3dbb');
  gem(g, x, y + 2, 7, 16, '#fff0ca');
}
function planks() {
  for (let i = -16; i < 16; i++) {
    const y = i * 19;
    box(g, -780, y, 1660, 18, ['#935532', '#a9653a', '#985734', '#a15e35'][(i + 16) % 4]);
    stroke(g, 1, '#e9ab6988', -780, y + 2, 880, y + 2);
    for (let j = -6; j <= 6; j++) {
      const x = j * 141 + hash2(i, j) * 98;
      stroke(g, 2, '#563027', x, y, x, y + 18);
      spot(g, x + 5, y + 9, 2, 2, '#61372d');
      stroke(g, 1, '#52252675', x + 15, y + 10, x + 45, y + 8, x + 67, y + 9);
    }
  }
  box(g, -780, -310, 1660, 620, linear(0, -300, 0, 300, '#32162e88', '#e489421f', '#230c2d88'));
}
// Flat on the boards: a compass rose, a hatch and the shadows of the masts. Nothing here stands in the way.
function boards() {
  for (const [r, w] of [
    [150, 4],
    [126, 2],
  ]) {
    g.beginPath();
    g.arc(0, 0, r, 0, Math.PI * 2);
    g.strokeStyle = '#583530';
    g.lineWidth = w;
    g.stroke();
  }
  for (let j = 0; j < 8; j++) {
    g.save();
    g.rotate((Math.PI * j) / 4);
    const tip = j % 2 ? -98 : -146;
    plane(g, '#73402e', -23, 0, 0, tip, 23, 0);
    plane(g, '#c07c4b', -23, 0, 0, tip, 0, 0);
    g.restore();
  }
  box(g, -386, -74, 148, 148, ink);
  for (let i = 0; i < 5; i++) for (let j = 0; j < 5; j++) box(g, -378 + i * 28, -66 + j * 28, 20, 20, i + (j % 2) ? '#5b3324' : '#6e3f2a');
  plane(g, '#1b0d2438', 180, -300, 250, -300, 470, 300, 390, 300);
  plane(g, '#1b0d2438', -560, -300, -490, -300, -270, 300, -350, 300);
}
function paintHull() {
  g.save();
  g.translate(0, 74);
  fill(hull(RAIL), '#1d1226', ink, 10);
  g.translate(0, -26);
  fill(hull(RAIL - 6), '#5b2f2c', ink, 4);
  g.translate(0, -20);
  fill(hull(RAIL - 4), '#7d422f', gold, 3);
  g.restore();
  fill(hull(RAIL), '#301e2d', ink, 12);
  fill(hull(RAIL - 9), '#aa653d', gold, 4);
  const deck = hull(24);
  fill(deck, '#935532', ink, 10);
  g.save();
  g.clip(deck);
  planks();
  boards();
  g.restore();
  g.strokeStyle = gold;
  g.lineWidth = 3;
  g.stroke(hull(29));
  for (const side of [-1, 1]) {
    for (const x of [-560, -400, -240, -80, 80, 240]) cannon(x, side);
    for (const x of [-640, 345]) lamp(x, side * (x > 0 ? 312 : 300));
  }
  // The open rail at the stern and the plank across.
  box(g, -850, -46, 190, 92, ink);
  for (let i = 0; i < 9; i++) box(g, -845 + i * 20, -40, 18, 80, i % 2 ? '#a9653a' : '#985734');
  for (const y of [-43, 43]) stroke(g, 5, gold, -848, y, -664, y);
}
function chest(e, x, y) {
  const open = !!e?.looted,
    ready = e && !e.hands.length && !open;
  if (ready) light(g, x, y - 10, 150 + 12 * Math.sin(state.time * 4), '#ffe971b3');
  spot(g, x, y + 10, 52, 14, '#1b0d2477');
  box(g, x - 42, y - 38, 84, 50, ink);
  box(g, x - 38, y - 34, 76, 42, '#ab472c');
  if (open) {
    box(g, x - 38, y - 34, 76, 16, '#2b1220');
    art(`M${x - 42} ${y - 36}L${x - 36} ${y - 66}H${x + 36}L${x + 42} ${y - 36}Z`, '#8a3527', ink, 4);
  } else art(`M${x - 42} ${y - 34}Q${x - 38} ${y - 62} ${x} ${y - 62}Q${x + 38} ${y - 62} ${x + 42} ${y - 34}Z`, '#ab472c', ink, 4);
  for (const i of [-1, 1]) box(g, x + 27 * i - 4, y - 34, 8, 42, gold);
  box(g, x - 38, y - 20, 76, 5, gold);
  gem(g, x, y - 17, 9, 11, ready ? '#69ffe1' : ink);
}
export function drawCorsairDeck() {
  const b = berthAt(player),
    e = fleet.ships.find((o) => o.berth === b.index);
  openView(g);
  g.lineJoin = g.lineCap = 'round';
  openSea(b, e || { x: -3030, y: 10300 });
  g.save();
  g.translate(b.x, b.y);
  // The ships of everybody aboard wait behind the stern.
  slots
    .filter((s) => e && s.avatar.boarding?.ship === e.id)
    .forEach((s, i) => {
      g.save();
      g.translate(-1060 - (i % 2) * 90, 60 + (i % 2 ? -1 : 1) * Math.ceil(i / 2) * 210);
      ship(state.time, 0, 0, 0, s.avatar.boarding.voyage.style);
      g.restore();
    });
  for (let i = 0; i < 46; i++) {
    const [x, y] = [hash2(i, 10) * 1800 - 900, (hash2(i, 4) > 0.5 ? 1 : -1) * (400 + hash2(i, 7) * 46)];
    stroke(g, 3, '#c6fff277', x, y, x + 20, y + 5 * Math.sin(state.time * 2 + i), x + 46, y);
  }
  floor('corsair deck', 1800, 900, paintHull);
  chest(e, CHEST.x, CHEST.y);
  if (e && !e.hands.length) light(g, PLANK.x - 40, PLANK.y, 130, '#69ffe166');
  g.restore();
  drawShapes(inView);
  drawCombat(inView);
  drawParty();
  g.restore();
}
