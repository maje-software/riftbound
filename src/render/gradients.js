// Gradients kept between frames. One follows the transform it paints under, so fixed numbers never need a second gradient.
import { ctx } from './canvas.js';

// The cap only stops gradients whose ends or colours move from piling up; the oldest goes first.
const kept = new Map(),
  CAP = 1024;
// For what fits none of the helpers below: make() is called once per key. Whatever it uses must be fixed, or in the key.
export function keep(key, make) {
  let g = kept.get(key);
  if (!g) {
    g = make();
    if (kept.size >= CAP) kept.delete(kept.keys().next().value);
    kept.set(key, g);
  }
  return g;
}
// From one point to another, the colours spread evenly. For ends that stand still in the space being drawn in.
export function linear(x0, y0, x1, y1, ...colours) {
  return keep(x0 + ' ' + y0 + ' ' + x1 + ' ' + y1 + ' ' + colours.join(), () => {
    const g = ctx.createLinearGradient(x0, y0, x1, y1);
    colours.forEach((c, i) => g.addColorStop(i / (colours.length - 1), c));
    return g;
  });
}
// Between two points that move: one gradient of length 1, laid from the first to the second by the transform. The path drawn
// before this stays where it is. Fills it, or strokes it when a width is given.
export function along(g, x0, y0, x1, y1, colours, width = 0) {
  const dx = x1 - x0,
    dy = y1 - y0,
    length = Math.hypot(dx, dy);
  if (!length) return;
  const paint = linear(0, 0, 1, 0, ...colours);
  g.save();
  g.transform(dx, dy, -dy, dx, x0, y0);
  if (width) {
    g.lineWidth = width / length;
    g.strokeStyle = paint;
    g.stroke();
  } else {
    g.fillStyle = paint;
    g.fill();
  }
  g.restore();
}
// A round light, painted at radius 1 and scaled to its size, so it may move, grow and flatten (depth) for nothing.
// stops: a constant list of [where, colour] from the centre out. Keep the list itself outside the drawing function.
export function orb(g, x, y, r, stops, depth = 1) {
  g.save();
  g.translate(x, y);
  g.scale(r, r * depth);
  g.fillStyle = keep(stops, () => {
    const p = ctx.createRadialGradient(0, 0, 0, 0, 0, 1);
    for (const [at, colour] of stops) p.addColorStop(at, colour);
    return p;
  });
  g.fillRect(-1, -1, 2, 2);
  g.restore();
}
// orb() in shades of a colour (#rrggbb) that varies. shades: a constant list of [where, alpha as two hex digits].
const tints = new Map(); // shades -> Map(colour -> stops)
export function tinted(g, x, y, r, colour, shades, depth = 1) {
  let known = tints.get(shades);
  if (!known) tints.set(shades, (known = new Map()));
  let stops = known.get(colour);
  if (!stops) known.set(colour, (stops = shades.map(([at, alpha]) => [at, colour + alpha])));
  orb(g, x, y, r, stops, depth);
}
// The commonest one: a colour (#rrggbb or #rrggbbaa) that fades to nothing. core: the share of the radius that stays full.
const lights = new Map();
export function light(g, x, y, r, colour, depth = 1, core = 0) {
  const key = core ? colour + ' ' + core : colour;
  let stops = lights.get(key);
  if (!stops) {
    if (lights.size >= CAP) lights.delete(lights.keys().next().value);
    lights.set(
      key,
      (stops = [
        [core, colour],
        [1, colour.slice(0, 7) + '00'],
      ]),
    );
  }
  orb(g, x, y, r, stops, depth);
}
