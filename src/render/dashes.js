// Dashed lines as plain paths, for everything that is drawn each frame (setLineDash is for maps and baked sprites only).
// A dashed stroke is one of the few things Firefox cannot hand to the graphics card: it paints it with the processor, and
// with it all that is drawn after it in that frame, then sends the whole picture over. Three dashed strokes along the coast
// cost a third of the frames there. A path of short pieces is an ordinary stroke.

// `pattern` as for setLineDash (on, off, on, off…) and `offset` as lineDashOffset: where in the pattern the line begins.
function start(pattern, offset) {
  const list = pattern.length % 2 ? pattern.concat(pattern) : pattern;
  let total = 0;
  for (const d of list) total += d;
  if (!(total > 0)) return null;
  let at = ((offset % total) + total) % total,
    i = 0;
  while (at >= list[i]) {
    at -= list[i];
    i = (i + 1) % list.length;
  }
  return { list, i, left: list[i] - at, most: 40000 }; // pieces: a pattern far too fine for its line ends there
}

// The dashes of the line through `points` ([x, y], …). Pass `path` on to add the dashes of more lines to the same path;
// each line begins the pattern anew, as each part of a path does under setLineDash.
export function dashes(points, pattern, offset = 0, path = new Path2D()) {
  const s = start(pattern, offset);
  if (!s || points.length < 2) return path;
  const { list } = s;
  let { i, left, most } = s,
    [x, y] = points[0];
  if (i % 2 === 0) path.moveTo(x, y);
  for (let k = 1; k < points.length; k++) {
    const [bx, by] = points[k];
    let len = Math.hypot(bx - x, by - y);
    while (len > left) {
      if (!most--) return path;
      x += ((bx - x) * left) / len;
      y += ((by - y) * left) / len;
      len -= left;
      if (i % 2 === 0) path.lineTo(x, y);
      else path.moveTo(x, y);
      i = (i + 1) % list.length;
      left = list[i];
    }
    left -= len;
    x = bx;
    y = by;
    if (i % 2 === 0) path.lineTo(x, y);
  }
  return path;
}

// The dashes of an ellipse (a circle: ry = rx) around x, y, or of its arc from angle `from` to `to`, drawn like arc().
export function dashedRing(x, y, rx, ry, pattern, offset = 0, from = 0, to = from + 2 * Math.PI, path = new Path2D()) {
  const s = start(pattern, offset),
    r = (rx + ry) / 2; // a dash is as long as on a circle between the two: on these ellipses within a few percent
  if (!s || !(r > 0)) return path;
  const { list } = s;
  let { i, left, most } = s;
  for (let a = from; a < to && most--;) {
    const end = Math.min(to, a + left / r);
    if (i % 2 === 0 && end > a) {
      path.moveTo(x + Math.cos(a) * rx, y + Math.sin(a) * ry);
      path.ellipse(x, y, rx, ry, 0, a, end);
    }
    // A pattern entry of 0 moves on without an angle; one too small to move the angle at all would never end.
    a = left > 0 && end === a ? to : end;
    i = (i + 1) % list.length;
    left = list[i];
  }
  return path;
}

// Points along a curve from p0 to p3 with the control points p1 and p2 (as bezierCurveTo), for dashes().
export function curve(p0, p1, p2, p3, steps = 24) {
  const out = [];
  for (let k = 0; k <= steps; k++) {
    const t = k / steps,
      u = 1 - t,
      a = u * u * u,
      b = 3 * u * u * t,
      c = 3 * u * t * t,
      d = t * t * t;
    out.push([a * p0[0] + b * p1[0] + c * p2[0] + d * p3[0], a * p0[1] + b * p1[1] + c * p2[1] + d * p3[1]]);
  }
  return out;
}
