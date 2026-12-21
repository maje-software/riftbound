// A planted seal with an inward countdown, distinct from damage areas.
import { ctx as g } from './canvas.js';
import { heightOf } from '../combat/altitude.js';
import { state } from '../core/state.js';
import { afflictions, pulseRatio } from '../enemies/auras.js';
import { art, at, circle, line } from './battlePaint.js';
const glyphs = {
  whiteout: 'M0 -12L4 -3L2 5L0 10L-4 -4Z M-8 -6L-3 -3L-3 3Z M6 -3L9 -7L5 4Z',
  sunder: 'M-7 -7L0 -10L-2 0L2 -1L0 8Q-8 3 -7 -7M2 -9L8 -6Q8 3 2 8L5 -4L1 -2Z',
  blight: 'M0 7Q-14 -6 -3 -9L0 -5L5 -10Q12 -2 0 7',
  scorch: 'M0 -10Q14 4 0 7Q-10 6 -6 -5L-3 -1Z',
};
export function curseSeal(q) {
  const { colour: c, radius: r, name } = afflictions[q.id],
    k = pulseRatio(q.at),
    t = state.time;
  at(q.x, q.y - heightOf(q), 1, 0, () => {
    circle(0, 0, r, r, c + '1f', 0, '#171023a6', 4);
    circle(0, 0, r, r, null, 0, c, 1.8);
    circle(0, 0, r * (1 - k), r * (1 - k), null, 0, '#ffffc2', 2.3);
    for (let i = 0; i < 12; i++) {
      const a = (i * Math.PI) / 6 + t * 0.44;
      at(Math.cos(a) * (r - 8), Math.sin(a) * (r - 8), 0.7 + 0.3 * k, a + Math.PI / 2, () => {
        art(glyphs[q.id], c, '#211a29', 1.5);
        line('#ffffdd', 1, 0, 0, 0, 4);
      });
    }
    g.textAlign = 'center';
    g.font = 'bold 12px Georgia';
    g.lineWidth = 3;
    g.strokeStyle = '#130f20';
    g.strokeText(name, 0, r + 19);
    g.fillStyle = c;
    g.fillText(name, 0, r + 19);
  });
}
