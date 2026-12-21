// Concentric metal inlays rotate inside their own grooves. The floor is still visible between them.
import { ctx as g, cam, W, H } from './canvas.js';
import { state } from '../core/state.js';
import { at, art, circle, line, sat, tau } from './battlePaint.js';
import { frontSettings } from '../ui/frontierPanel.js';

const reduced = matchMedia('(prefers-reduced-motion: reduce)');
const colours = {
  maw: '#f4c991',
  rift: '#72e7db',
  belfry: '#85dadc',
  warren: '#ffbd73',
  mine: '#ef945d',
  grove: '#aadc80',
  hemon: '#ff627c',
};
export function turnstones(id, room, radius, event) {
  if (!event || room.x + radius < cam.x || room.x - radius > cam.x + W || room.y + radius < cam.y || room.y - radius > cam.y + H)
    return;
  const elapsed = state.time - event.at,
    phase = event.phase || 1;
  if (elapsed < 0 && phase === 1) return;
  const quiet = reduced.matches || !frontSettings.flashes;
  const count = radius > 680 ? 5 : 3;
  const colour = colours[id] || colours.maw;
  at(room.x, room.y, 1, 0, () => {
    for (let k = 0; k < count; k++) {
      const radiusAt = (radius * (k + 0.55)) / count,
        span = tau / (8 + 4 * k);
      const age = elapsed - radiusAt / (event.speed || 360);
      if (age < 0 && phase === 1) continue;
      const f = sat(age / 1.16),
        step = f * f * (3 - 2 * f);
      const peak = quiet ? 0 : Math.sin(Math.PI * f);
      const offset = (phase - 1 + step) * (k % 2 ? -1 : 1) * span * 0.6;
      g.save();
      g.rotate(offset);
      g.globalAlpha *= 0.39 + peak * 0.5;
      circle(0, 0, radiusAt, radiusAt, null, 0, '#090f21', 7);
      circle(0, 0, radiusAt - 3, radiusAt - 3, null, 0, '#e3b771', 1);
      circle(0, 0, radiusAt + 3, radiusAt + 3, null, 0, colour, 1.3);
      for (let j = 0; j < 8 + 4 * k; j++) {
        g.rotate(span);
        if (peak > 0.01) {
          g.beginPath();
          g.arc(0, 0, radiusAt, 0.04, span - 0.04);
          g.lineWidth = peak * 4;
          g.strokeStyle = colour;
          g.stroke();
        }
        g.save();
        g.translate(radiusAt, 0);
        art('M-8 0L0 -15L8 0L0 15Z', '#101827', '#d7ad68', 1.4);
        art('M-4 0L0 -8L4 0L0 8Z', colour);
        if (peak > 0.2) line('#fff3cf', 1.6, -10 - peak * 6, 0, -9, 0);
        g.restore();
      }
      g.restore();
    }
  });
}
