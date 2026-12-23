// Map badges and clickable destinations for doors on the active layer.
import { chartAt } from '../core/scout.js';
import { expeditions } from '../world/expeditions.js';

const colours = { Raid: '#ff697e', Mythic: '#c599ff', Trial: '#80dfff', Vault: '#63f3dd', Dungeon: '#ffc26a' };
// Its middle at (x, y): a crowned skull for a raid, a flamed one for a mythic, a gate for the others.
function marker(g, x, y, kind, scale) {
  const colour = colours[kind];
  function shape(...points) {
    g.beginPath();
    for (let i = 0; i < points.length; i += 2) g.lineTo(points[i], points[i + 1]);
    g.closePath();
  }
  g.save();
  g.translate(Math.round(x), Math.round(y));
  g.scale(scale, scale);
  g.lineJoin = g.lineCap = 'round';
  shape(0, -10, 8, -6, 8, 5, 0, 11, -8, 5, -8, -6);
  g.lineWidth = 4;
  g.strokeStyle = '#100d1a';
  g.stroke();
  g.fillStyle = '#101321';
  g.fill();
  g.strokeStyle = colour;
  g.lineWidth = 1.5;
  g.stroke();
  g.fillStyle = colour;
  if (kind === 'Raid' || kind === 'Mythic') {
    if (kind === 'Mythic') shape(-6, -1, -9, -9, -3, -5, 0, -13, 3, -5, 9, -9, 6, -1, 4, 4, 0, 7, -4, 4);
    else
      shape(
        -5,
        3,
        -7,
        -3,
        -11,
        -5,
        -12,
        -12,
        -7,
        -7,
        -2,
        -6,
        2,
        -6,
        7,
        -7,
        12,
        -12,
        11,
        -5,
        7,
        -3,
        5,
        3,
        3,
        3,
        3,
        6,
        -3,
        6,
        -3,
        3,
      );
    g.strokeStyle = '#140a1d';
    g.lineWidth = 2;
    g.stroke();
    g.fill();
    // The eyes, and the nose of the raid's skull.
    g.fillStyle = '#1a111b';
    for (const side of [1, -1]) {
      shape(side * 5, -3, side, 0, side * 3, 2, side * 5, 1);
      g.fill();
    }
    if (kind === 'Raid') g.fillRect(-0.65, 3, 1.3, 4);
  } else {
    g.lineWidth = 2.5;
    g.beginPath();
    g.moveTo(-4.5, 4);
    g.lineTo(-4.5, -1);
    g.arc(0, -1, 4.5, Math.PI, 2 * Math.PI);
    g.lineTo(4.5, 4);
    g.stroke();
    g.fillStyle = '#fffae1';
    g.fillRect(-1.25, -7, 2.5, 3);
    g.fillRect(-3, 4, 6, 1.5);
  }
  g.restore();
}
export function expeditionPins(g, chart, put, small, scale) {
  if (!['ground', 'deep', 'tide'].includes(chart)) return;
  const size = small ? 0.64 : scale < 0.018 ? 0.84 : 1.12;
  for (const { at, name, kind } of expeditions()) {
    if (chartAt(at.x, at.y) !== chart) continue;
    put(at.x, at.y, kind + ' · ' + name, (x, y) => marker(g, x, y, kind, size), { landmark: at, expedition: true });
  }
}
