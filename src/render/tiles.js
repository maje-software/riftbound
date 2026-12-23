// Large pictures made of tiles that are painted when they are first needed and then kept. A little of the next tile beyond the
// edge of the view is painted in every frame, so that walking on finds it ready: three or four new ones in the frame that
// first showed them were a long frame at every border.
import { H, W, cam } from './canvas.js';

// One share of work ahead of the view per frame, for whoever asks first. scene.js calls newFrame() before it draws.
let given = false;
export const newFrame = () => (given = false);
export function takeShare() {
  if (given) return false;
  return (given = true);
}

// How soon a tile from a to b is in view between low and high, which moves by v a frame. Standing still: the nearest first.
function wait(a, b, low, high, v) {
  if (a > high) return v > 0 ? (a - high) / v : 1e6 + a - high;
  if (b < low) return v < 0 ? (low - b) / -v : 1e6 + low - b;
  return 0;
}
const finish = (shares) => {
  for (;;) {
    const { done, value } = shares.next();
    if (done) return value;
  }
};
// span: the side of a tile in units of the world; most: how many are kept. paint(i, j) is a generator: it yields after every
// millisecond or two of work and returns the tile (whatever draw() can use, null where there is nothing).
export function tileStore(span, most, paint) {
  const tiles = new Map(), // the one drawn last stands last
    keyOf = (i, j) => i * 65536 + j;
  let begun = null, // the tile being painted ahead: { key, shares }
    lastX = 0,
    lastY = 0;
  const view = () => [cam.x, cam.y, cam.x + W, cam.y + H].map((v) => Math.floor(v / span));
  function keep(key, tile) {
    const [i0, j0, i1, j1] = view(),
      room = Math.max(most, (i1 - i0 + 3) * (j1 - j0 + 3)); // always the view and the ring of tiles around it
    while (tiles.size >= room) tiles.delete(tiles.keys().next().value);
    tiles.set(key, tile);
    return tile;
  }
  function get(i, j) {
    const key = keyOf(i, j),
      tile = tiles.get(key);
    if (tile !== undefined) {
      tiles.delete(key);
      tiles.set(key, tile);
      return tile;
    }
    const shares = begun?.key === key ? begun.shares : paint(i, j);
    if (begun?.key === key) begun = null;
    return keep(key, finish(shares));
  }
  return {
    // Calls show(tile, x, y) for every tile in view that has something on it.
    draw(show) {
      const [i0, j0, i1, j1] = view();
      for (let j = j0; j <= j1; j++)
        for (let i = i0; i <= i1; i++) {
          const tile = get(i, j);
          if (tile) show(tile, i * span, j * span);
        }
    },
    // Once per frame, also when nothing had to be drawn.
    ahead() {
      const vx = cam.x - lastX,
        vy = cam.y - lastY;
      lastX = cam.x;
      lastY = cam.y;
      if (!begun) {
        const [i0, j0, i1, j1] = view();
        let soonest = Infinity,
          next = null;
        for (let j = j0 - 1; j <= j1 + 1; j++)
          for (let i = i0 - 1; i <= i1 + 1; i++) {
            if ((i >= i0 && i <= i1 && j >= j0 && j <= j1) || tiles.has(keyOf(i, j))) continue;
            const x = i * span,
              y = j * span,
              when = Math.max(wait(x, x + span, cam.x, cam.x + W, vx), wait(y, y + span, cam.y, cam.y + H, vy));
            if (when < soonest) {
              soonest = when;
              next = [i, j];
            }
          }
        if (!next) return;
        begun = { key: keyOf(...next), shares: paint(...next) };
      }
      if (!takeShare()) return;
      const { done, value } = begun.shares.next();
      if (!done) return;
      keep(begun.key, value);
      begun = null;
    },
  };
}
