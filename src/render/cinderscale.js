// Vaelrath's reliquary sheds hot scales along a dodge. All samples live on this screen, outside player state.
import { ctx } from './canvas.js';
import { path, star } from './enamel.js';
import { glow } from './landscape.js';

const trails = new WeakMap();
const life = 0.54;
const plate = 'M-11 0Q-5 -7 1 -7L7 -4L9 0L7 4L1 7Q-5 7 -11 0Z';
const facet = 'M-10 0Q-5 -6 1 -6L7 -3L1 -3L-2 0Z';
const rim = 'M-9 0L-1 -4L4 -3L-1 -2L-4 0L2 3L6 2L2 5Z';

function scale(p, t, i) {
  const f = (t - p.at) / life;
  if (f < 0 || f >= 1) return;
  const heat = Math.min(1, Math.max(0, 1.55 - f * 2.5));
  const side = i % 2 ? 1 : -1;
  const size = (1 - 0.8 * f * f) * (0.79 + (i % 3) * 0.12);
  const spread = side * (4 + f * 8 + (i % 3) * 1.5);
  ctx.save();
  ctx.globalAlpha *= Math.min(1, (1 - f) * 2.2);
  ctx.translate(p.x - p.dy * spread, p.y + p.dx * spread + 1 - f * f * 16);
  if (heat) glow(0, 0, 23, '#ff712b', 0.92 * heat);
  // Tiny fragments drift up after the heavier plate has already begun to cool.
  star(ctx, side * (3 + f * 14), -8 - f * (11 + 4 * (i % 4)), i % 3 ? 2 : 3.5, heat ? '#ffdf85' : '#d3d8dc');
  ctx.rotate(p.angle + side * (0.22 + (i % 4) * 0.07 + f * f * 1.95));
  ctx.scale(size, size);
  path(ctx, plate, '#434058', 2.3, '#241627');
  path(ctx, facet, '#abb3be');
  path(ctx, rim, '#beeae2');
  if (heat) {
    ctx.globalAlpha *= heat;
    path(ctx, 'M-6 -2L-20 0L-6 2Z', '#ffb54477');
    path(ctx, plate, '#b93324', 1.4, '#ffae42');
    path(ctx, facet, '#ff821c');
    path(ctx, rim, '#fff2a1');
    if (i % 3 === 1) star(ctx, 2, -side * 5, 4, '#fff8c5');
  } else {
    ctx.fillStyle = '#b8b0be';
    ctx.fillRect(-9, -5, 2.7, 3.5);
    ctx.fillRect(5, 7, 2, 2);
  }
  ctx.restore();
}

// Sample the projected path at fixed distances. A turn bends the trail and a wall stops it.
// Never connect teleports, stale frames or two consecutive dashes after a cooldown reset.
export function drawCinderscales(a, foot, t) {
  let trace = trails.get(a);
  if (a.look?.trinket?.flourish !== 'cinderscale' && a.look?.trinket2?.flourish !== 'cinderscale') {
    if (trace) trails.delete(a);
    return;
  }
  const moving = a.dash > 0;
  if (!trace || a.tp !== trace.tp || t < trace.t || t - trace.t > life) {
    trails.set(a, { x: foot.x, y: foot.y, t, tp: a.tp, moving, next: 1, points: [] });
    return;
  }
  const points = trace.points;
  if (t > trace.t && (moving || trace.moving)) {
    const x = foot.x - trace.x,
      y = foot.y - trace.y,
      length = Math.hypot(x, y);
    if (!trace.moving || length > 175) {
      points.length = 0;
      trace.next = 1;
    }
    if (length > 0 && length <= 175) {
      const dx = x / length,
        dy = y / length;
      while (trace.next <= length && points.length < 12) {
        points.push({
          x: trace.x + dx * trace.next,
          y: trace.y + dy * trace.next,
          dx,
          dy,
          angle: Math.atan2(dy, dx),
          at: trace.t + ((t - trace.t) * trace.next) / length,
        });
        trace.next += 14;
      }
      trace.next -= length;
    }
  }
  trace.x = foot.x;
  trace.y = foot.y;
  trace.t = t;
  trace.moving = moving;
  if (points.length && t - points.at(-1).at >= life) points.length = 0;
  for (let i = 0; i < points.length; i++) scale(points[i], t, i);
}
