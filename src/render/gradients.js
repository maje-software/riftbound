// Gradients kept between frames. One follows the transform it paints under, so fixed numbers never need a second gradient.
import { ctx, onSurface, stillCanvas } from './canvas.js';

// The cap only stops gradients whose ends or colours move from piling up; the oldest goes first.
const kept = new Map(),
  CAP = 1024;
// In Firefox a gradient holds on to the canvas it was made on, for as long as it is kept itself. So all are made on this one
// and never on the picture that happens to be painted, which may be 15 MB and let go later. Any canvas can use them.
let maker;
function made(make) {
  let g;
  maker ??= stillCanvas(1, 1).getContext('2d');
  onSurface(maker, () => (g = make()));
  return g;
}
// For what fits none of the helpers below: make() is called once per key and asks `ctx` for the gradient (not a context it was
// handed). Whatever it uses must be fixed, or in the key.
export function keep(key, make) {
  let g = kept.get(key);
  if (!g) {
    g = made(make);
    if (kept.size >= CAP) kept.delete(kept.keys().next().value);
    kept.set(key, g);
  }
  return g;
}
// From one point to another, the colours spread evenly. For ends that stand still in the space being drawn in.
// Asked hundreds of times per picture, so it is found by walking down its numbers and colours, not by a key made of text.
let ways = new Map(),
  found = 0;
export function linear(x0, y0, x1, y1, ...colours) {
  let at = ways;
  for (const part of [x0, y0, x1, y1, ...colours]) {
    let next = at.get(part);
    if (!next) at.set(part, (next = new Map()));
    at = next;
  }
  if (!at.gradient) {
    if (++found > CAP) {
      ways = new Map(); // ends that moved after all: begin again
      found = 0;
    }
    at.gradient = made(() => {
      const g = ctx.createLinearGradient(x0, y0, x1, y1);
      colours.forEach((c, i) => g.addColorStop(i / (colours.length - 1), c));
      return g;
    });
  }
  return at.gradient;
}
// Between two points that move: one gradient of length 1, laid from the first to the second by the transform. Fills the path
// drawn before this, which stays where it is. colours: a constant list, kept outside the drawing function.
export function along(g, x0, y0, x1, y1, colours) {
  const dx = x1 - x0,
    dy = y1 - y0;
  if (!dx && !dy) return;
  g.save();
  g.transform(dx, dy, -dy, dx, x0, y0);
  g.fillStyle = keep(colours, () => {
    const p = ctx.createLinearGradient(0, 0, 1, 0);
    colours.forEach((c, i) => p.addColorStop(i / (colours.length - 1), c));
    return p;
  });
  g.fill();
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
