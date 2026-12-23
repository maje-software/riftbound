// A picture too big to paint within one frame: a whole city. It is painted a job per frame while somebody comes closer, the rest
// at once when it comes into view, and forgotten when they are far away.
import { H, W, cam, ctx, stillCanvas } from './canvas.js';
import { backdrop } from './viewCache.js';

const NEAR = 900, // units between it and the view when the painting starts
  SEEN = 60,
  FAR = 6000;
// place: its middle on the map; frame: { x, y, w, h } around that. jobs(g): the functions that paint it, in order.
// When version() changes it is painted again, a job per frame, and the old picture stays until that is done.
export function bigPicture(place, frame, scale, jobs, version = () => 0) {
  const { w, h } = frame,
    left = place.x + frame.x,
    top = place.y + frame.y;
  let kept = null,
    next = null;
  function start() {
    const canvas = stillCanvas(Math.ceil(w * scale), Math.ceil(h * scale)),
      g = canvas.getContext('2d');
    g.scale(scale, scale);
    g.translate(-frame.x, -frame.y);
    g.lineJoin = 'round';
    return { canvas, todo: jobs(g), version: version() };
  }
  const paint = (g) => g.drawImage(kept.canvas, left, top, w, h);
  // Draws it if it can be seen, and says whether it can.
  return () => {
    const far = Math.max(left - cam.x - W, cam.x - left - w, top - cam.y - H, cam.y - top - h);
    if (far > FAR) kept = next = null;
    if (far > NEAR) return false;
    kept ??= start();
    if (kept.todo.length) for (let n = far <= SEEN ? kept.todo.length : 1; n > 0; n--) kept.todo.shift()();
    else if (kept.version !== version()) {
      next ??= start();
      next.todo.shift()();
      if (!next.todo.length) [kept, next] = [next, null];
    }
    if (far > SEEN) return false;
    backdrop(ctx, kept, paint);
    return true;
  };
}
