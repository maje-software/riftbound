// A wide line as a filled shape, for lines with a pattern: a stroke with a pattern is one of the things Firefox cannot hand
// to the graphics card (render/canvas.js), and it then paints all that comes after it in the frame with the processor.
const tau = 2 * Math.PI;

// Adds the outline of `line` ([x, y], …), drawn `half` wide to each side with round ends and corners, to a path or to the
// current path of a context: every piece of it as a box with a disc at both ends, all running the same way round, so that
// filled they are one shape.
export function ribbon(path, line, half) {
  let px, py;
  for (const [x, y] of line) {
    path.moveTo(x + half, y);
    path.arc(x, y, half, 0, tau);
    const d = px === undefined ? 0 : Math.hypot(x - px, y - py);
    if (d) {
      const nx = ((y - py) / d) * half,
        ny = ((px - x) / d) * half;
      path.moveTo(px + nx, py + ny);
      path.lineTo(x + nx, y + ny);
      path.lineTo(x - nx, y - ny);
      path.lineTo(px - nx, py - ny);
      path.closePath();
    }
    px = x;
    py = y;
  }
}
