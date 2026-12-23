// Outlines kept by the text that describes them: one store for all who paint figures, arms, garments and signs.

const kept = new Map();
// d: one of a fixed number of texts, never one put together from numbers that move, as nothing is ever dropped.
export function outline(d) {
  let path = kept.get(d);
  if (!path) kept.set(d, (path = new Path2D(d)));
  return path;
}
