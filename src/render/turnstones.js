// Concentric metal inlays rotate inside their own grooves. The floor is still visible between them.
import { ctx as g, cam, W, H } from './canvas.js';
import { state } from '../core/state.js';
import { at, circle, sat, tau, trace } from './battlePaint.js';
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
// Studs and grooves of a ring as three paths: every stud of it turns with the ring.
const rings = new Map();
function ringOf(studs, r) {
  const key = studs + ' ' + r;
  let ring = rings.get(key);
  if (ring) return ring;
  const span = tau / studs,
    plate = new Path2D('M-8 0L0 -15L8 0L0 15Z'),
    gem = new Path2D('M-4 0L0 -8L4 0L0 8Z');
  ring = { plates: new Path2D(), gems: new Path2D(), grooves: new Path2D() };
  for (let j = 0; j < studs; j++) {
    const from = j * span + 0.04,
      at = new DOMMatrix().rotateSelf((j * 360) / studs).translateSelf(r, 0);
    ring.plates.addPath(plate, at);
    ring.gems.addPath(gem, at);
    ring.grooves.moveTo(r * Math.cos(from), r * Math.sin(from));
    ring.grooves.arc(0, 0, r, from, from + span - 0.08);
  }
  rings.set(key, ring);
  return ring;
}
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
      const { plates, gems, grooves } = ringOf(8 + 4 * k, radiusAt);
      if (peak > 0.01) trace(grooves, null, colour, peak * 4);
      trace(plates, '#101827', '#d7ad68', 1.4);
      trace(gems, colour);
      if (peak > 0.2) {
        // Sparks along the inner side while it turns.
        g.beginPath();
        for (let a = 0; a < tau - 0.01; a += span) {
          g.moveTo((radiusAt - 10 - peak * 6) * Math.cos(a), (radiusAt - 10 - peak * 6) * Math.sin(a));
          g.lineTo((radiusAt - 9) * Math.cos(a), (radiusAt - 9) * Math.sin(a));
        }
        g.strokeStyle = '#fff3cf';
        g.lineWidth = 1.6;
        g.stroke();
      }
      g.restore();
    }
  });
}
