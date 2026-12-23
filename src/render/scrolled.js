// A picture of the view and some land around it, kept between frames. Walking on, the next one takes over what the last one
// already shows and paints only the new strips along its edges: all of it again every few steps was a long frame each time.
import { liveCanvas } from './canvas.js';

// attributes: of the canvas (liveCanvas). There are two, as the next picture is painted while the last one is copied from.
export function scrolled(attributes) {
  let shown = null, // { canvas, x, y, w, h, scale, of }: its corner and size in the world, pixels per unit, what it shows
    spare = null;
  return {
    shown: () => shown,
    drop: () => (shown = spare = null),
    // A picture of w by h units with its corner at (x, y), to the nearest pixel. of: what it shows; when that, the scale or
    // the size is another than before, all of it is painted. paint(g, x, y, w, h) paints that part of the world, in units
    // of the world and clipped to it. It must also paint what reaches in from outside, or a strip shows where it began.
    renew(x, y, w, h, scale, of, paint) {
      const pw = Math.ceil(w * scale),
        ph = Math.ceil(h * scale),
        same = shown && shown.of === of && shown.scale === scale && shown.canvas.width === pw && shown.canvas.height === ph,
        // Moved by whole pixels, what the last one shows stays exactly as it is.
        dx = same ? Math.round((x - shown.x) * scale) : pw,
        dy = same ? Math.round((y - shown.y) * scale) : ph;
      if (!dx && !dy) return shown;
      const canvas = spare || liveCanvas(1, 1, attributes),
        g = canvas.getContext('2d', attributes);
      if (canvas.width !== pw || canvas.height !== ph) {
        canvas.width = pw;
        canvas.height = ph;
      } else {
        g.setTransform(1, 0, 0, 1, 0, 0);
        g.clearRect(0, 0, pw, ph);
      }
      const part = (left, top, wide, high) => {
        g.save();
        g.setTransform(1, 0, 0, 1, 0, 0);
        g.beginPath();
        g.rect(left, top, wide, high);
        g.clip();
        g.setTransform(scale, 0, 0, scale, -x * scale, -y * scale);
        paint(g, x + left / scale, y + top / scale, wide / scale, high / scale);
        g.restore();
      };
      if (Math.abs(dx) < pw && Math.abs(dy) < ph) {
        x = shown.x + dx / scale;
        y = shown.y + dy / scale;
        g.drawImage(shown.canvas, -dx, -dy);
        // The new columns at full height, then the new rows beside them.
        if (dx) part(dx > 0 ? pw - dx : 0, 0, Math.abs(dx), ph);
        if (dy) part(Math.max(0, -dx), dy > 0 ? ph - dy : 0, pw - Math.abs(dx), Math.abs(dy));
      } else part(0, 0, pw, ph);
      spare = shown?.canvas;
      return (shown = { canvas, x, y, w: pw / scale, h: ph / scale, scale, of });
    },
  };
}
