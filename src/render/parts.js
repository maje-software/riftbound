// The rigid parts of figures, kept as pictures: a trunk, a helmet, a paw. Only the joints between them move, so a creature takes
// a dozen pictures per frame instead of a hundred paths. A picture costs as much as one filled outline: it pays from two on.
import { ctx, onSurface, stillCanvas } from './canvas.js';
import { page, shelf } from './pictures.js';

const parts = shelf();
// Pixels to a unit. The coarsest is taken that is still a quarter finer than the screen: a turned picture stays sharp, and none
// shrinks to less than half.
const GRAINS = [1, 1.5, 2, 3, 4.5],
  grainFor = (fine) => GRAINS.find((n) => n >= fine) ?? 4.5;
const SHARE = 6; // new pictures in one frame, about two milliseconds
let fine = 2,
  usual = 2,
  today = -1, // the frame in which the last ones were made, and how many
  made = 0;
// Before the parts of a figure, as soon as it stands in its place and has its size.
export function beginFigure() {
  const { a, b } = ctx.getTransform();
  fine = 1.25 * Math.hypot(a, b);
  usual = grainFor(fine);
}
// Draws what paint() paints around the joint, the origin. key: everything its look depends on. Nothing in paint() may move with
// the time. grown: how much larger than the rest of the figure it is drawn. A crowd that comes into view all at once is drawn
// from its paths until each part has had its turn to become a picture.
export function part(key, paint, grown = 1) {
  const grain = grown === 1 ? usual : grainFor(fine * grown),
    name = key + '|' + grain,
    picture = parts.find(name) ?? (mayMake() ? parts.keep(name, () => bake(paint, grain)) : null);
  if (picture) {
    if (picture.canvas) ctx.drawImage(picture.canvas, picture.x, picture.y, picture.w, picture.h);
    return;
  }
  ctx.save();
  paint();
  ctx.restore();
}
function mayMake() {
  if (today !== page()) made = 0;
  today = page();
  return ++made <= SHARE;
}
// The picture is as large as what is painted. Whatever reaches the edge of the table is painted again on one twice as large.
let table;
function bake(paint, grain) {
  for (let reach = 32; ; reach *= 2) {
    const n = 2 * reach * grain;
    table ??= stillCanvas(n, n);
    table.width = table.height = n; // which also empties it
    const g = table.getContext('2d', { willReadFrequently: true });
    g.scale(grain, grain);
    g.translate(reach, reach);
    g.lineJoin = g.lineCap = 'round';
    onSurface(g, paint);
    const dots = new Uint32Array(g.getImageData(0, 0, n, n).data.buffer);
    let left = n,
      right = -1,
      top = n,
      bottom = -1;
    for (let y = 0, i = 0; y < n; y++)
      for (let x = 0; x < n; x++, i++)
        if (dots[i]) {
          if (x < left) left = x;
          if (x > right) right = x;
          if (top === n) top = y;
          bottom = y;
        }
    if (right < 0) return {}; // nothing to see
    if (reach < 256 && Math.min(left, top, n - 1 - right, n - 1 - bottom) === 0) continue;
    const w = right - left + 3,
      h = bottom - top + 3,
      canvas = stillCanvas(w, h);
    canvas.getContext('2d').drawImage(table, 1 - left, 1 - top);
    return { canvas, x: (left - 1) / grain - reach, y: (top - 1) / grain - reach, w: w / grain, h: h / grain };
  }
}
