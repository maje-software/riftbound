// Ink, fired enamel, rotating clockwork and moving light shared by the Helix machines.
import { ctx as g } from './canvas.js';
import { still } from './battlePaint.js';
import { light } from './gradients.js';
import { part } from './parts.js';

export const ink = '#0c0b1f',
  metal = '#2c324f',
  edge = '#8698b7',
  white = '#fff8e1',
  gilt = '#df9146',
  gold = '#ffdf84',
  ice = '#39f2ff',
  fire = '#ff572a',
  pink = '#ff3388',
  jade = '#20f6aa',
  violet = '#bd76ff';
export const tau = Math.PI * 2;
export function at(x, y, rotation, sx, sy, paint) {
  g.save();
  g.translate(x, y);
  if (rotation) g.rotate(rotation);
  if (sx !== 1 || sy !== 1) g.scale(sx, sy);
  paint();
  g.restore();
}
export function pair(paint) {
  for (const side of [-1, 1]) {
    g.save();
    g.scale(side, 1);
    paint(side);
    g.restore();
  }
}
export function piece(key, paint) {
  part('helix:' + key, paint);
}
// Only fixed vector contours belong in the cache. Articulated parts use transforms.
const paths = new Map();
export function p(color, d, stroke = ink, width = 2.4) {
  let path = paths.get(d);
  if (!path) paths.set(d, (path = new Path2D(d)));
  if (color) {
    g.fillStyle = color;
    g.fill(path);
  }
  if (stroke) {
    g.lineWidth = width;
    g.strokeStyle = stroke;
    g.stroke(path);
  }
}
export const fill = (color, d) => p(color, d, null);
export const line = (color, width, d) => p(null, d, color, width);
export function dot(x, y, w, h, color, stroke, width = 2) {
  g.beginPath();
  g.ellipse(x, y, w, h, 0, 0, tau);
  if (color) {
    g.fillStyle = color;
    g.fill();
  }
  if (stroke) {
    g.strokeStyle = stroke;
    g.lineWidth = width;
    g.stroke();
  }
}
export function arc(x, y, r, a, b, color, width) {
  g.beginPath();
  g.arc(x, y, r, a, b);
  g.strokeStyle = color;
  g.lineWidth = width;
  g.stroke();
}
export function ray(x1, y1, x2, y2, color, width) {
  g.beginPath();
  g.moveTo(x1, y1);
  g.lineTo(x2, y2);
  g.strokeStyle = color;
  g.lineWidth = width;
  g.stroke();
}
export function diamond(x, y, w, h, c, border, width = 2) {
  g.beginPath();
  g.moveTo(x, y - h);
  g.lineTo(x + w, y);
  g.lineTo(x, y + h);
  g.lineTo(x - w, y);
  g.closePath();
  g.fillStyle = c;
  g.fill();
  if (border) {
    g.strokeStyle = border;
    g.lineWidth = width;
    g.stroke();
  }
}
export function star(x, y, r, c, angle = 0) {
  at(x, y, angle, r / 10, r / 10, () => {
    fill(c, 'M0 -12 L2 -2 10 0 2 2 0 12 -2 2 -10 0 -2 -2Z');
  });
}
export function flare(x, y, r, c, power = 1) {
  light(g, x, y, r * 3.4 * power, c + 'a8');
  light(g, x, y, r * 1.6 * power, c + 'dc');
  dot(x, y, r * 0.58, r * 0.58, white);
}
export function joint(x, y, s, c) {
  dot(x, y, s, s, metal, ink, 2.4);
  arc(x, y, s * 0.77, 3.2, 5.3, edge, 1.6);
  dot(x, y, s * 0.47, s * 0.47, ink);
  dot(x, y, s * 0.29, s * 0.29, c);
}
export function optic(x, y, r, c, aim = 0) {
  dot(x, y, r, r, ink, gold, 1.5);
  dot(x, y, r * 0.74, r * 0.74, c);
  dot(x + aim * r * 0.25, y + 1, r * 0.44, r * 0.54, ink);
  dot(x - r * 0.24, y - r * 0.29, r * 0.24, r * 0.24, white);
}
export function exhaust(x, y, size, c, t, kick) {
  const beat = Math.sin(t * 32 + x);
  at(x, y, 0, size, size * (0.96 + 0.12 * beat + kick * 0.7), () => {
    light(g, 0, -12, 34, c + 'ad');
    fill(c + '77', 'M-10 0L-9 -27 -4 -20 0 -58 5 -25 8 -32 10 0Z');
    fill(c, 'M-7 0L-5 -20 -3 -15 1 -38 4 -14 6 -19 7 0Z');
    fill(white, 'M-5 0L-3 -9 1 -24 4 -7 5 0Z');
  });
}
// The indexing teeth and constellation marks turn as a single cached wheel.
export function dial(r, angle, c, style = 'ticks') {
  at(0, 0, angle, r / 60, r / 60, () =>
    still('helix wheel' + style + c, 144, 144, 72, () => {
      const toothed = style === 'gear';
      if (toothed) {
        for (let i = 0; i < 16; i++) {
          g.rotate(tau / 16);
          p(gilt, 'M-5 -54L-4 -66 4 -66 5 -54Z', ink, 2);
          fill(gold, 'M-4 -65L4 -65 3 -62 -5 -62Z');
        }
      }
      dot(0, 0, 56, 56, null, ink, 9);
      dot(0, 0, 56, 56, null, toothed ? gilt : metal, 6);
      dot(0, 0, 58, 58, null, toothed ? gold : c, 1.6);
      for (let i = 0; i < 12; i++) {
        g.rotate(tau / 12);
        if (i % 3 === 0) {
          diamond(0, -56, 6, 12, c, ink);
          diamond(0, -56, 2, 5, white);
        } else {
          ray(0, -56, 0, -49, c, 2);
        }
        arc(0, 0, 50, 0.1, 0.41, c, 1.2);
      }
    }),
  );
}
