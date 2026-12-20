// The minimap and atlas use the very same silhouettes and unlock bits as movement.
import { wings, rooms, passages, openTo, activated } from '../world/annexes.js';
import { works } from '../world/works.js';
import { warren } from '../world/warren.js';
import { belfry } from '../world/belfry.js';

const colors = {
  belfry: ['#5b9594', '#366575', '#95fff3'],
  warren: ['#9f6b46', '#734843', '#ffe08e'],
  mine: ['#8d5d45', '#5e4155', '#ffc54c'],
};
export function drawAnnexChart(g, key, X, Y, scale, names) {
  const run = { mine: works, belfry, warren }[key],
    stage = openTo(key, run),
    [main, side, edge] = colors[key];
  g.save();
  const circle = (p, r, c) => {
    g.fillStyle = c;
    g.beginPath();
    g.arc(X(p.x), Y(p.y), r, 0, Math.PI * 2);
    g.fill();
  };
  for (const { a, b, i, r } of passages[key]) {
    if (i > stage) continue;
    g.lineWidth = 2 * r * scale;
    g.strokeStyle = side;
    g.beginPath();
    g.moveTo(X(a.x), Y(a.y));
    g.lineTo(X(b.x), Y(b.y));
    g.stroke();
  }
  for (const h of [...rooms[key], ...wings[key]]) {
    const open = h.i <= stage;
    circle(h, h.r * scale, open ? (h.use ? side : main) : '#242338');
    g.strokeStyle = open ? edge : '#494461';
    g.lineWidth = 1.25;
    g.stroke();
    if (!h.use || !open) continue;
    const lit = activated(h, run);
    if (!lit) {
      circle(h, 5, '#0a1526');
      circle(h, 3, { switch: '#ffb949', rest: '#9df699' }[h.use] || '#ffee99');
    }
    if (names) {
      g.textAlign = 'center';
      g.font = 'bold 12px Georgia';
      g.lineWidth = 3;
      g.strokeStyle = '#15121e';
      g.fillStyle = lit ? '#a7c5c5' : edge;
      g.strokeText(h.name, X(h.x), Y(h.y) - 10);
      g.fillText(h.name, X(h.x), Y(h.y) - 10);
    }
  }
  g.restore();
}
