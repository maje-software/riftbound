// Corven folds his flight feathers to dive and opens his mask a little further with each lost third of health.
import { state } from '../core/state.js';
import { clamp } from '../core/math.js';
import { ctx as g } from './canvas.js';
import { light } from './gradients.js';
import { plane, spot, gem, stroke } from './travertine.js';

const ink = '#140e21',
  iris = '#9886e8',
  violet = '#7249a0',
  cream = '#ffe9a2',
  bronze = '#b06542';
const { sin, cos, PI } = Math;
function wing(t, side, winding, fold) {
  g.save();
  g.scale(side, 1);
  g.translate(10, -9);
  g.rotate(0.24 * sin(t * 5.6) - winding * 0.6 + fold * 0.92);
  for (let i = 0; i < 8; i++) {
    const u = i / 7,
      x = 122 - 89 * u,
      y = -36 + u * 103 + sin(t * 6 - i * 0.48) * 9;
    plane(g, ink, 5, 0, x - 6, y - 23, x + 8, y + 3, x - 19, y + 1, 14, 24);
    plane(g, i % 2 ? '#3c315c' : '#483974', 10, 3, x - 9, y - 18, x + 4, y, x - 19, y - 3, 17, 21);
    plane(g, '#a285de', x - 22, y - 15, x - 9, y - 18, x + 4, y);
    stroke(g, 2, winding > 0.5 ? cream : iris, 24, 9, x - 10, y - 8);
    if (i % 2 === 0) gem(g, x - 14, y - 11, 3, 6, '#ffe6ad');
  }
  plane(g, ink, -6, 1, 29, -27, 90, -56, 77, -27, 51, 5, 15, 15);
  plane(g, violet, -1, 2, 30, -23, 84, -50, 66, -20, 53, -17, 40, 3, 25, 2, 13, 11);
  stroke(g, 3, iris, 5, -1, 32, -21, 83, -49);
  for (let j = 0; j < 3; j++) {
    const x = 20 + 16 * j,
      y = -8 - 9 * j;
    gem(g, x, y, 10, 15, ink);
    gem(g, x, y, 8, 13, bronze);
    gem(g, x, y, 5, 10, winding > 0.1 ? '#fd728a' : cream);
  }
  g.restore();
}
export function drawNightKite(e) {
  const t = state.time,
    fold = e.act === 'swoop' ? 1 : 0;
  const wind = e.act && e.act !== 'jab' ? clamp(1 - ((e.strikeAt ?? t) - t), 0, 1) : 0;
  const charge = e.act === 'jab' ? sin(clamp(((e.jabUntil ?? t) - t) / 0.23, 0, 1) * PI) : 0;
  const arrival = clamp((e.arrival ?? 0) / 1.2, 0, 1);
  const k = 1 - e.hp / e.max;
  g.save();
  g.translate(e.x, e.y);
  spot(g, 0, 7, 47, 15, '#180f2775');
  g.globalAlpha = 1 - arrival;
  g.translate(14 * cos(e.face) * charge, -42 + 6 * sin(t * 5.6) - 185 * arrival + 15 * charge - 13 * wind);
  g.rotate(0.06 * sin(t * 2) + cos(e.face) * 0.13);
  light(g, 0, 0, 125, '#8f38fc68');
  for (let i = 0; i < 9; i++) {
    const a = (i * 2 * PI) / 9 + t * 0.67;
    gem(g, cos(a) * 64, sin(a) * 41, 2, 5, '#ffb6e0');
  }
  for (const side of [-1, 1]) {
    wing(t, side, wind, fold);
    g.save();
    g.scale(side, 1);
    plane(g, ink, 0, -22, 22, -12, 29, 28, 11, 42, 4, 36, -1, 51);
    plane(g, '#46305e', 2, -17, 20, -10, 24, 23, 13, 34, 2, 23);
    stroke(g, 3, bronze, 7, 20, 25, 12, 20, -9);
    for (let j = 0; j < 3; j++) plane(g, cream, 9 + 5 * j, 26, 12 + 6 * j, 24, 13 + 6 * j, 35);
    g.restore();
  }
  gem(g, 0, 13, 14, 26, ink);
  gem(g, 0, 13, 10, 21, bronze);
  gem(g, 0, 13, 7, 16, '#ff5490');
  gem(g, 0, 13, 3, 10, '#fff5c4');
  g.translate(cos(e.face) * 6, -23);
  for (const side of [-1, 1]) {
    g.save();
    g.scale(side, 1);
    plane(g, ink, 0, -11, 32, -32, 26, -5, 32, 7, 18, 22, 5, 19, -2, 31);
    plane(g, e.hit > 0 ? '#fff' : iris, 1, -8, 27, -25, 20, -4, 26, 5, 14, 18, 5, 15);
    plane(g, ink, 4, 6, 23, -4, 16, 11, 6, 14);
    stroke(g, 3, k > 0.65 ? '#ff466d' : cream, 8, 8, 17, 4);
    light(g, 11, 7, 19, k > 0.65 ? '#ff264eac' : '#ffd6917a');
    if (k > 0.33) stroke(g, 2, '#ff85a4', 20, -14, 14, -7, 16, -4, 11, 3);
    g.restore();
  }
  gem(g, 0, 9, 7, 16, bronze);
  plane(g, cream, -7, 7, 4, 4, 0, 23);
  gem(g, 0, -10, 10, 17, ink);
  gem(g, 0, -10, 6, 12, '#ff729e');
  g.restore();
}
