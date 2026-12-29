// ORISON's broken crown, live electrical circuits and reactor. Noise is visual only, independent of the host's attack stream.
import { ctx as g } from './canvas.js';
import { light, linear } from './gradients.js';
import { hash2 } from '../core/math.js';
import {
  ink,
  metal,
  edge,
  white,
  gilt,
  gold,
  ice,
  pink,
  violet,
  tau,
  at,
  pair,
  piece,
  p,
  fill,
  line,
  ray,
  dot,
  diamond,
  star,
  flare,
  joint,
  arc,
  dial,
} from './helixForge.js';

const { sin, cos, PI } = Math;
const hot = '#ff354e',
  dark = '#100d24';
const layers = [
  [12, '26'],
  [5, '93'],
  [2.4, 'ff'],
  [1, 'ff'],
];
// Animated forks stay anchored to the moving hardware. Interpolate between two coherent noise fields
// instead of choosing a fresh bolt every draw, so lightning moves at the same rate on every display.
export function current(t, x, y, u, v, c, seed, power = 1) {
  const dx = u - x,
    dy = v - y;
  const d = Math.hypot(dx, dy) || 1,
    n = Math.max(6, Math.ceil(d / 11));
  const f = t * 12 + seed,
    beat = Math.floor(f),
    mix = f - beat;
  const sample = (i) => hash2(beat, i) * (1 - mix) + hash2(beat + 1, i) * mix - 0.5;
  const main = new Path2D(),
    forks = new Path2D();
  main.moveTo(x, y);
  for (let i = 1; i < n; i++) {
    const q = i / n;
    const amp = Math.min(26, d * 0.16) * Math.min(1, 4 * q, 4 * (1 - q));
    const noise = (sample(i) * 1.52 + sin(q * 9 + f * 0.48) * 0.38) * amp;
    const along = q + (sample(i + 900) * 8) / d;
    const a = x + dx * along - (noise * dy) / d,
      b = y + dy * along + (noise * dx) / d;
    main.lineTo(a, b);
    if (i % 5 === 3) {
      const s = i % 2 ? 1 : -1;
      forks.moveTo(a, b);
      for (let j = 1; j < 5; j++)
        forks.lineTo(
          a + (dx * j * 5 - dy * s * (j * 7 + sample(i * j) * 14)) / d,
          b + (dy * j * 5 + dx * s * (j * 7 + sample(i * j) * 14)) / d,
        );
    }
  }
  main.lineTo(u, v);
  g.save();
  g.globalCompositeOperation = 'lighter';
  g.globalAlpha *= Math.min(1, 0.66 + 0.25 * sin(27 * t + seed) + power * 0.25);
  for (const [width, alpha] of layers) {
    g.strokeStyle = width === 1 ? white : c + alpha;
    g.lineWidth = width * power;
    g.stroke(main);
    if (width <= 5) {
      g.lineWidth = width * power * 0.48;
      g.stroke(forks);
    }
  }
  g.restore();
}
function petal(c) {
  p(metal, 'M-38 -122L-31 -144 -14 -141 0 -167 14 -141 31 -144 38 -122 16 -116 0 -92 -16 -116Z', ink, 4);
  p(gilt, 'M-33 -138L-14 -136 0 -159 14 -136 33 -138 21 -127 0 -122 -21 -127Z');
  fill(gold, 'M-28 -136L-13 -133 0 -156 13 -133 28 -136 9 -129 0 -145 -9 -129Z');
  diamond(0, -128, 13, 26, ink, gold, 1.4);
  diamond(0, -128, 8, 18, c);
  diamond(0, -128, 3, 12, white);
  line(c, 2, 'M-30 -124L-15 -119 -3 -101M30 -124L15 -119 3 -101');
}
export function crown(t, siege, fly, tri, split, boost, c) {
  const size = 0.51 + 0.33 * fly + 0.19 * tri + 0.05 * split;
  at(0, -104 - 17 * fly, 0, size, size, () => {
    light(g, 0, -17, 234, c + '70');
    dot(0, 0, 121, 121, '#100e2989', ink, 11);
    dial(111, t * 0.43, c, 'gear');
    dial(87, -t * 0.63, gold);
    const dir = t * (0.26 + 0.24 * split);
    for (let i = 0; i < 12; i++) {
      const a = dir + (i * PI) / 6;
      const color = tri > 0.2 ? [ice, hot, gold][i % 3] : c;
      const q = 1 + (0.088 + 0.07 * split) * sin(t * 1.8 + i * 1.57);
      at(0, 0, a, q, q, () => {
        arc(0, 0, 128, -0.21, 0.21, ink, 17);
        arc(0, 0, 128, -0.21, 0.21, gilt, 9);
        arc(0, 0, 131, -0.19, 0.19, gold, 2);
        if (i % 3 === 0 || fly > 0.16) piece('corona' + color, () => petal(color));
        else diamond(0, -131, 8, 14, color, ink);
        if (i % 3 === 0) star(0, -126, 11 + boost * 6, white, t);
      });
      if (tri > 0.15 || split > 0.2) {
        const b = a + PI / 6,
          m = 1 + (0.088 + 0.07 * split) * sin(t * 1.8 + (i + 1) * 1.57);
        if (i % 2 === 0 || boost > 0.3)
          current(t, 132 * q * sin(a), -132 * q * cos(a), 132 * m * sin(b), -132 * m * cos(b), color, i, 0.72);
      }
    }
    for (let i = 0; i < 6; i++) {
      const a = -dir * 2 + (i * PI) / 3;
      arc(0, 0, 184, a, a + 0.81, c + 'bc', 2);
      arc(0, 0, 192, a, a + 0.35, gold, 3);
      diamond(184 * cos(a), 184 * sin(a), 4, 7, white);
    }
  });
}
function irisTile() {
  p('#5d4679', 'M-18 -24L-19 -39 -6 -51 18 -41 18 -33 9 -26Z', ink, 2);
  p(gilt, 'M-14 -32L-5 -47 16 -40 -1 -38 -9 -27Z', ink, 1.2);
  line(white, 1.25, 'M-10 -36L-5 -45 6 -42');
}
export function singularity(t, k, c, trinity, split, critical) {
  const flarePower = k + split + (critical ? 0.48 : 0);
  const scale = 1 + 0.16 * trinity + 0.16 * split + 0.05 * k;
  at(0, 6, 0, scale, scale, () => {
    const r = 32;
    dot(0, 0, 47, 47, ink, gilt, 3);
    for (let i = 0; i < 8; i++) at(0, 0, (PI * i) / 4 + t * 0.64, 1, 1, () => piece('irisTile', irisTile));
    dot(0, 0, r, r, dark, white, 1);
    light(g, 0, 0, 76 + flarePower * 36, c + 'aa');
    for (let j = 0; j < 3; j++) {
      const color = trinity > 0.15 ? [ice, hot, gold][j] : c;
      const a = t * (2.2 + split * 2) + (j * tau) / 3;
      arc(0, 0, 26, a, a + 1.5, color, 5);
      arc(0, 0, 25, a, a + 0.87, white, 1.8);
      at(0, 0, -a, 1, 0.38, () => dot(0, 0, 39, 39, null, color, 3));
      star(cos(a) * 26, sin(a) * 26, 7 + 3 * k, white, a);
    }
    dot(0, 0, 17, 17, ink, white, 1.2);
    diamond(0, 0, 8 + 4 * sin(t * 4), 16, c);
    diamond(0, 0, 4, 14, white);
    ray(-65, 0, 65, 0, c + '78', 2);
    star(0, 0, 7 + 9 * flarePower, white, t);
    if (k > 0.08 || split > 0.08) light(g, 0, 0, 80, c + 'a3');
  });
}
// Independent arc lances hover below each wing, held up by a braided umbilical.
function lance(c) {
  p(metal, 'M-16 -25L-8 -75 2 -55 11 -80 18 -26 36 -49 29 8 15 34 0 96 -14 34 -34 11 -39 -51Z', ink, 4);
  pair(() => {
    p(linear(0, -40, 31, 23, '#e5fbff', '#69799e', '#28344b'), 'M12 -15L34 -43 28 4 10 38Z');
    fill(gilt, 'M14 4L28 -9 21 11 12 24Z');
    line(gold, 1.5, 'M21 -11L32 -35 26 -9');
    fill(c, 'M9 34L16 26 4 73Z');
    line(c, 2.6, 'M7 -36L13 -63 14 -25');
  });
  dot(0, 0, 21, 21, ink, gilt, 3);
  diamond(0, 30, 5, 46, c);
  diamond(0, 38, 2, 35, white);
}
export function sentry(t, k, amount, s, critical) {
  if (amount < 0.02) return;
  const phase = t * 2 + s * 2;
  const x = 184 + 82 * amount + 48 * cos(phase * 0.58),
    y = 26 + sin(phase) * 39 + 24 * amount;
  const c = s > 0 ? ice : pink;
  const a = -0.14 - 0.21 * sin(phase * 0.82) + 0.45 * k;
  g.save();
  g.globalAlpha *= amount;
  current(t, 143, 12, x, y, c, 21 + s, 0.9 + k * 0.5);
  at(x, y, a, amount, amount, () => {
    piece('lance' + c, () => lance(c));
    dial(19, t * 2, white);
    flare(0, 0, 10, c, 1 + k);
    if (k > 0.03 || critical) current(t, 0, 0, 2, 86, c, 11 + s, 0.65 + k);
  });
  if (critical || k > 0.28) current(t, x, y, x + sin(t * 7) * 67, y + 115, c, 71 + s, 1.25);
  g.restore();
}

// Two separated gunships form the last circuit at the tips of Trinity's wings.
function maw(c) {
  p(metal, 'M-49 -4L-89 -42 -50 -36 -63 -71 -11 -43 14 -39 56 -5 72 28 39 34 -5 16 -36 35Z', ink, 5);
  p(linear(-28, -62, 0, 22, white, '#a9c4ed', '#524772'), 'M-12 -28L-54 -60 -36 -18 -75 -36 -28 8 13 2 48 14 31 -18 8 -33Z');
  fill(white, 'M-47 -50L-19 -23 11 -28 21 -18 -8 -18 -28 -9Z');
  p(gilt, 'M-31 -33L-68 -87 -25 -58 9 -35 -8 -27Z');
  fill(gold, 'M-59 -78L-22 -49 -8 -36 -31 -48Z');
  p(ink, 'M-28 -17L8 -11 27 2 -12 1Z');
  line(c, 6, 'M-19 -12L8 -5 21 2');
  line(white, 2.5, 'M-12 -10L5 -5');
  p(gilt, 'M16 7L43 0 60 15 71 29 47 19 36 24Z');
  line(gold, 2, 'M26 9L42 4 55 13');
  joint(-30, 8, 15, c);
  for (let i = 0; i < 3; i++) diamond(7 + i * 13, 18 + i * 4, 4, 11, white, ink, 1);
}
export function dragon(t, k, tri, s, critical) {
  if (tri < 0.04) return;
  const c = s < 0 ? '#c17bff' : ice,
    a = t * 2.9 + s;
  const x = 212 + 77 * tri + 16 * cos(a),
    y = -149 + sin(a) * 21;
  const charge = 0.5 + 0.5 * sin(t * 4.6 + s);
  g.save();
  g.globalAlpha *= tri;
  current(t, 0, -258, x, y, c, s * 39, 1.56 + charge * 0.49);
  const tx = 184 + 82 * tri + 48 * cos((t * 2 + s * 2) * 0.58);
  const ty = 26 + sin(t * 2 + s * 2) * 39 + 24 * tri;
  const bx = tx + 82 + 22 * charge,
    by = -74 + 18 * cos(a);
  current(t, x + 34, y + 19, bx, by, c, s * 19, 1.67);
  current(t, bx, by, tx, ty, c, s * 18, 1.48);
  star(bx, by, 17, white, t);
  light(g, bx, by, 63, c + 'bb');
  at(x, y, 0.12 + 0.15 * sin(a), tri, tri, () => {
    at(-10, 13, 0.1 + 0.19 * charge + 0.56 * k, 1, 1, () => {
      p(metal, 'M-24 -22L18 -4 68 13 53 33 6 23Z', ink, 4);
      p(gilt, 'M11 5L73 15 48 21Z');
      for (let i = 0; i < 3; i++) diamond(22 + i * 13, 3 + i * 3, 3, 9, white, ink, 1);
    });
    piece('sky-maw' + c, () => maw(c));
    flare(-3, -7, 6, c, 1 + charge);
    const v = charge * 0.7 + k + (critical ? 0.6 : 0);
    light(g, 46, 29, 38 + v * 21, c + 'cc');
    star(51, 27, 8 + 14 * v, white, t);
    if (k > 0.08 || critical) current(t, 49, 27, 60 + sin(8 * t) * 19, 118, c, 34 + s, 1.13);
  });
  g.restore();
}
