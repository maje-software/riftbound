// A planted warning keeps its exact footprint until the thorns, petals or lightning erupt.
// The toll in the Belfry shares this clock, but can have a safe hollow centre.
import { ctx as g, inView } from './canvas.js';
import { at, art, line, circle, shine, sat, tau } from './battlePaint.js';
const { sin, cos, PI } = Math;
const colours = {
  storm: ['#162f5988', '#7bd9ff', '#e2ffff'],
  root: ['#28401c93', '#a6dc5e', '#ffe597'],
  bloom: ['#59234886', '#ff83c8', '#fff2be'],
  bell: ['#7126367d', '#ffc063', '#fff1b9'],
};
function thunder(p, r, seed) {
  const v = seed + Math.floor(p * 12);
  const bolt = (x, y, h, w) => {
    const k = 18 * sin(v + x),
      j = 22 * cos(v * 3 + y);
    const points = [x, y, x + k, y - h * 0.3, x + k + j, y - h * 0.24, x - j, y - h * 0.6, x - k - j, y - h];
    line('#3d8dff77', w * 4, ...points);
    line('#95f0ff', w * 1.5, ...points);
    line('#ffffff', w * 0.68, ...points);
  };
  if (p < 0.49) {
    bolt(0, 0, 183 + 18 * cos(v * 3), 3.6);
    bolt(-r * 0.51, 5, 93, 1.7);
    bolt(r * 0.48, 7, 86, 1.5);
  }
  for (let i = 0; i < 6; i++) {
    const a = (tau * i) / 6 + p * 0.39;
    line(
      '#dcfcff',
      2.2,
      0,
      0,
      cos(a + 0.26) * r * 0.37,
      sin(a + 0.26) * r * 0.37,
      cos(a) * r * 0.49,
      sin(a) * r * 0.49,
      cos(a + 0.17) * r * 0.93,
      sin(a + 0.17) * r * 0.93,
    );
  }
}
function blossom(p, r) {
  const open = sat(p * 4);
  for (let j = 0; j < 2; j++)
    for (let i = 0; i < 7; i++) {
      const a = (i * tau) / 7 + 0.51 * j + 0.95 * p * (j ? 1 : -1);
      at(0, 0, ((open * r) / 52) * (j ? 0.61 : 0.91), a, () => {
        art('M0 0C-14 -8 -15 -30 -4 -43L0 -54L9 -39Q21 -17 0 0', j ? '#ffc7b0' : '#cf498e', '#681f51');
        art('M0 -3Q-2 -18 -8 -26L0 -23L4 -42L8 -32Z', j ? '#fff3a7' : '#ff91b7');
      });
    }
  for (let i = 0; i < 12; i++) {
    const a = (i * tau) / 12;
    circle(cos(a) * r * p, sin(a) * r * p - 25 * p, 2.2, 4, '#fff6ac', a);
  }
}
function thicket(p, r) {
  for (let i = 0; i < 8; i++) {
    const a = (i * tau) / 8,
      d = r * (i % 2 ? 0.78 : 0.52);
    const k = sat(6 * p - (i % 3) * 0.28) * (1 - 0.41 * p);
    at(cos(a) * d, sin(a) * d, k * (0.75 + (i % 3) * 0.15), cos(a) * 0.47, () => {
      art('M-8 7Q-12 -12 -3 -18L-8 -27L-1 -24Q1 -39 15 -49Q6 -31 8 -18L15 -20L9 -11L7 4Z', '#635437', '#272025');
      art('M-5 2Q-6 -11 -1 -17L1 -25L11 -42L4 -21L6 -14Z', '#b6cb60');
      art('M4 -8Q8 -19 24 -15L15 -8Z', '#709e46', '#223424', 1);
    });
  }
}
function toll(p, r, inner) {
  for (let i = 0; i < 4; i++) {
    const ratio = (i * 0.25 + p) % 1;
    const d = inner + ratio * (r - inner);
    circle(0, 0, d, d, null, 0, '#fcffcead', 1 + 4 * ratio);
  }
  for (let i = 0; i < 12; i++) {
    const a = ((i + 0.5) * tau) / 12,
      d = r * (0.78 + 0.18 * p);
    const x = cos(a) * d,
      y = sin(a) * d;
    line('#85fff5', 2, x, y, x + cos(a) * 4, y - p * (12 + (i % 3) * 17));
  }
}
// A circle of the Verdant Covenant or a peal of the belfry: warns for h.wait seconds, strikes, fades for h.life.
export function eruption(h) {
  const r = h.r,
    inner = h.inner || 0;
  if (!inView(h.x, h.y, r + 190)) return;
  const { kind, wait, life } = h,
    [fill, edge, light] = colours[kind] || colours.root;
  const f = sat(h.age / wait),
    p = sat((h.age - wait) / life);
  at(h.x, h.y, 1, 0, () => {
    g.globalAlpha *= 1 - p * p;
    g.beginPath();
    g.arc(0, 0, r, 0, tau);
    if (inner) {
      g.moveTo(inner, 0);
      g.arc(0, 0, inner, 0, tau, true);
    }
    g.fillStyle = fill;
    g.fill('evenodd');
    g.strokeStyle = edge;
    g.lineWidth = 2;
    g.stroke();
    const d = inner + (r - inner) * f;
    circle(0, 0, d, d, null, 0, light, 1.3 + 1.6 * f);
    if (!h.hit) {
      for (let i = 0; i < 8; i++) {
        const a = (i * PI) / 4 + f * (kind === 'bell' ? 0.42 : 1);
        at(cos(a) * r, sin(a) * r, 1, a, () => {
          art('M6 0L0 -4L-6 0L0 4Z', light, fill, 1);
        });
      }
      for (let i = 0; i < 5; i++) {
        const a = (i * tau) / 5 - f * 0.5,
          v = inner + (r - inner) * (0.98 - f * 0.73);
        circle(cos(a) * v, sin(a) * v, 1.3, 3, edge, a + 0.4);
      }
      return;
    }
    if (kind === 'bell') {
      toll(p, r, inner);
      return;
    }
    shine(0, 0, r, edge + '9d');
    if (kind === 'storm') thunder(p, r, h.x + h.y);
    else if (kind === 'bloom') blossom(p, r);
    else thicket(p, r);
    circle(0, 0, r * 0.26 * (1 - p), r * 0.19 * (1 - p), light);
  });
}
