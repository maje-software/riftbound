// Straw-and-wood practice knights. Their shields kick back and their plumage wobbles after each hit.
import { ctx as g } from './canvas.js';
import { count } from '../core/math.js';
import { state } from '../core/state.js';

const line = '#211726';
function paint(color, width = 2) {
  g.fillStyle = color;
  g.fill();
  if (width) {
    g.lineWidth = width;
    g.strokeStyle = line;
    g.stroke();
  }
}
function disc(x, y, r, h, color, width) {
  g.beginPath();
  g.ellipse(x, y, r, h, 0, 0, Math.PI * 2);
  paint(color, width);
}
// at: x, y, x, y, …
function strip(at, color, width) {
  g.beginPath();
  for (let i = 0; i < at.length; i += 2) g.lineTo(at[i], at[i + 1]);
  g.closePath();
  paint(color, width);
}
const FEET = [-21, 4, -5, -7, 5, -7, 21, 4, 12, 6, 0, 1, -14, 6],
  POST = [-4, 3, -5, -35, 5, -35, 4, 3],
  ARMS = [-28, -21, 27, -23, 26, -18, -27, -16],
  STRAW = [10, -25, 26, -27, 21, -23, 29, -21, 23, -20, 27, -14, 18, -17, 15, -13, 10, -16],
  CUFF = [8, -18, 11, -28, 20, -24, 19, -15],
  HELM = [-14, -29, -12, -40, -4, -44, 6, -44, 13, -39, 14, -29, 5, -23, -6, -23],
  SHEEN = [-12, -38, -4, -43, 4, -43, -2, -40, -3, -31, -12, -30],
  VISOR = [-13, -35, -1, -32, 13, -36, 10, -30, 0, -28, -11, -30],
  RIDGE = [-2, -44, 2, -44, 3, -29, 0, -26, -3, -29];
const labels = new WeakMap(); // target -> the damage it has taken and how that is written
function damageText(o) {
  const taken = Math.round(o.received);
  let label = labels.get(o);
  if (label?.taken !== taken) labels.set(o, (label = { taken, text: count(taken) + ' DMG' }));
  return label.text;
}
export function drawTarget(o) {
  const k = Math.max(0, o.hit / 0.16),
    bob = Math.sin(state.time * 2.4 + o.x);
  g.save();
  g.translate(o.x, o.y);
  g.lineJoin = 'round';
  g.lineCap = 'round';
  disc(0, 5, 27, 7, '#120c1b72', 0);
  strip(FEET, '#9f5127');
  g.save();
  g.rotate(k * 0.2 * Math.sin(k * 7.5) + bob * 0.012);
  strip(POST, '#c07b44');
  strip(ARMS, '#92502f');
  for (const d of [-1, 1]) {
    g.save();
    g.scale(d, 1);
    strip(STRAW, '#f1b751', 1.6);
    strip(CUFF, '#597695');
    g.restore();
  }
  strip([-6, -33, -8, -43, -3, -51, 6, -53, 14, -48 + bob * 2 + 4 * k, 6, -48, 2, -41, 4, -36], '#ce3643');
  strip(HELM, '#607495');
  strip(SHEEN, '#b2dddc', 0);
  strip(VISOR, line, 1);
  strip(RIDGE, '#ffc563', 1.5);
  g.translate(0, -14 - k * 3);
  disc(0, 0, 15, 15, k > 0.72 ? '#fffcbc' : '#f7c462');
  disc(0, 0, 12, 12, '#a82a2d', 1);
  disc(0, 0, 8, 8, '#fff0bc', 0);
  disc(0, 0, 4, 4, '#e73f33', 0);
  g.restore();
  if (o.received) {
    const text = damageText(o);
    g.textAlign = 'center';
    g.font = 'bold 11px Barlow, sans-serif';
    g.strokeStyle = line;
    g.lineWidth = 3.5;
    g.strokeText(text, 0, 20);
    g.fillStyle = '#ffdc85';
    g.fillText(text, 0, 20);
  }
  g.restore();
}
