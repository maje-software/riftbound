// Lighting, insignia and world-space brushes shared by the two contested provinces.
import { ctx as g, stillCanvas, onSurface } from './canvas.js';
import { state } from '../core/state.js';
import { light, linear } from './gradients.js';
import { outline } from './outlines.js';
import { shelf } from './pictures.js';

export const dusk = '#17192a',
  pearl = '#fff0c7',
  bronze = '#cf8a43',
  sunGold = '#ffcd69';
export const lords = {
  sun: {
    bright: '#ffe2a0',
    edge: '#f6ad42',
    cloth: '#10111a',
    shade: '#24232a',
    roof: '#272736',
    steel: '#715763',
    light: '#d4a680',
  },
  moon: {
    bright: '#ddffff',
    edge: '#7ce5e2',
    cloth: '#126693',
    shade: '#1c305d',
    roof: '#114761',
    steel: '#485777',
    light: '#7dabb8',
  },
  neutral: {
    bright: '#f6e8cb',
    edge: '#e7c694',
    cloth: '#5c6571',
    shade: '#343040',
    roof: '#423648',
    steel: '#565163',
    light: '#a99c97',
  },
};
export const sat = (n) => Math.min(1, Math.max(0, n));
export const tau = Math.PI * 2;
export function at(x, y, s, turn, draw) {
  g.save();
  g.translate(x, y);
  if (turn) g.rotate(turn);
  g.scale(s, s);
  draw();
  g.restore();
}
// The same on both sides: draw(-1) with left and right swapped, then draw(1). on: the context, if it is not the shared one.
export function both(draw, on = g) {
  for (const side of [-1, 1]) {
    on.save();
    on.scale(side, 1);
    draw(side);
    on.restore();
  }
}
export function box(x, y, w, h, c) {
  g.fillStyle = c;
  g.fillRect(x, y, w, h);
}
export const fade = linear;
// points: a list of [x, y].
export function poly(points, c, edge = null, width = 1) {
  g.beginPath();
  for (const [x, y] of points) g.lineTo(x, y);
  g.closePath();
  g.fillStyle = c;
  g.fill();
  if (edge) {
    g.strokeStyle = edge;
    g.lineWidth = width;
    g.stroke();
  }
}
export function circle(x, y, r, h, c, rot = 0, edge = null, width = 1) {
  g.beginPath();
  g.ellipse(x, y, r, h, rot, 0, tau);
  if (c) {
    g.fillStyle = c;
    g.fill();
  }
  if (edge) {
    g.strokeStyle = edge;
    g.lineWidth = width;
    g.stroke();
  }
}
export function shine(x, y, r, c, depth = 1) {
  light(g, x, y, r, c, depth);
}
export function trace(p, c, border, width = 1.8) {
  if (c) {
    g.fillStyle = c;
    g.fill(p);
  }
  if (border) {
    g.strokeStyle = border;
    g.lineWidth = width;
    g.stroke(p);
  }
}
export function art(d, c, border, width = 1.8) {
  trace(outline(d), c, border, width);
}
export function line(c, w, ...pairs) {
  g.beginPath();
  for (let i = 0; i < pairs.length; i += 2) g.lineTo(pairs[i], pairs[i + 1]);
  g.strokeStyle = c;
  g.lineWidth = w;
  g.stroke();
}
// Many small marks in a few colours: collected first, then drawn as one path for each colour and width. The fills come first.
// Where two drops of one colour overlap they do not add up.
export function gather() {
  const fills = new Map(), // colour -> path
    lines = new Map(); // colour -> { width: path }
  return {
    line(c, w, x, y, ...on) {
      let set = lines.get(c);
      if (!set) lines.set(c, (set = {}));
      const p = (set[w] ??= new Path2D());
      p.moveTo(x, y);
      for (let i = 0; i < on.length; i += 2) p.lineTo(on[i], on[i + 1]);
    },
    // A closed shape through these points.
    patch(c, x, y, ...on) {
      let p = fills.get(c);
      if (!p) fills.set(c, (p = new Path2D()));
      p.moveTo(x, y);
      for (let i = 0; i < on.length; i += 2) p.lineTo(on[i], on[i + 1]);
      p.closePath();
    },
    drop(c, x, y, r, h = r, turn = 0) {
      let p = fills.get(c);
      if (!p) fills.set(c, (p = new Path2D()));
      p.moveTo(x + r * Math.cos(turn), y + r * Math.sin(turn));
      p.ellipse(x, y, r, h, turn, 0, tau);
    },
    draw() {
      for (const [c, p] of fills) trace(p, c);
      for (const [c, set] of lines) for (const w in set) trace(set[w], null, c, +w);
    },
  };
}
const pictures = shelf();
// Cache only immutable architecture and ships. The foot positions and game-scale
// extents below are fixed. A single broadside therefore uses just one drawing.
export function still(key, w, h, foot, paint) {
  const picture = pictures.keep(key, () => {
    const canvas = stillCanvas(Math.ceil(w * 1.5), Math.ceil(h * 1.5));
    onSurface(canvas.getContext('2d'), () => {
      g.scale(1.5, 1.5);
      g.translate(w / 2, foot);
      g.lineJoin = g.lineCap = 'round';
      paint();
    });
    return canvas;
  });
  g.drawImage(picture, -w / 2, -foot, w, h);
}
// A whole floor that never changes, around (0, 0), one pixel to a unit unless its details need a larger scale. The last few
// used are kept: one can take twenty megabytes.
const floors = new Map(),
  FLOOR_ROOM = 14e6; // pixels in all: the largest raid hall with every room beside it
export function floor(key, w, h, paint, scale = 1) {
  let c = floors.get(key);
  if (c) floors.delete(key);
  else {
    c = stillCanvas(Math.ceil(w * scale), Math.ceil(h * scale));
    onSurface(c.getContext('2d'), () => {
      g.scale(scale, scale);
      g.translate(w / 2, h / 2);
      g.lineJoin = g.lineCap = 'round';
      paint();
    });
    let all = c.width * c.height;
    for (const f of floors.values()) all += f.width * f.height;
    for (const [k, f] of floors) {
      if (all <= FLOOR_ROOM) break;
      all -= f.width * f.height;
      floors.delete(k);
    }
  }
  floors.set(key, c); // the one used last goes last
  g.drawImage(c, -w / 2, -h / 2, w, h);
}
export function seal(side, x, y, size, ink = lords[side].bright) {
  at(x, y, size, 0, () => {
    if (side === 'sun') {
      circle(0, -3, 5, 5, ink);
      art('M0 -11L1 -8L-1 -8ZM-7 -9L-4 -8L-6 -6ZM7 -9L4 -8L6 -6Z', ink);
      art('M-2 3L-6 0L-9 -8L-9 -1L-13 -5L-10 1L-5 4L-10 3L-4 7L0 14L4 7L10 3L5 4L10 1L13 -5L9 -1L9 -8L6 0L2 3Z', ink);
    } else if (side === 'moon') {
      art('M-7 -12Q-6 2 7 -8A8 8 0 0 1 -7 -12ZM0 3Q-5 -2 -13 -3L-9 6L-3 6L-8 8L-6 14L0 8L6 14L8 8L3 6L9 6L13 -3Q5 -2 0 3Z', ink);
    } else art('M-10 5L-6 0Q-6 -11 0 -11Q6 -11 6 0L10 5ZM-3 7Q0 14 3 7Z', ink);
  });
}
export function pennant(x, y, side, size = 1, reverse = false) {
  const f = lords[side],
    t = state.time * 3 + x + y;
  g.save();
  g.translate(x, y);
  g.scale(reverse ? -size : size, size);
  g.beginPath();
  for (let i = 0; i <= 12; i++) {
    const u = i / 12;
    g.lineTo(53 * u, 4 * u * Math.sin(t - 4 * u) + u * 3);
  }
  for (let i = 12; i >= 0; i--) {
    const u = i / 12;
    g.lineTo(53 * u, 4 * u * Math.sin(t - 4 * u) + u * 3 + 30 - 9 * u);
  }
  g.closePath();
  g.fillStyle = fade(0, 0, 50, 10, f.shade, f.cloth, f.cloth, f.shade);
  g.fill();
  g.strokeStyle = f.edge;
  g.lineWidth = 1.6;
  g.stroke();
  seal(side, 19, 14 + Math.sin(t - 1.5) * 2, 0.77);
  g.restore();
}
export function blaze(x, y, s, n = 0) {
  const t = state.time;
  at(x, y, s, 0, () => {
    for (let i = 0; i < 5; i++) {
      const age = (t * 0.39 + i * 0.2 + n * 0.3) % 1;
      g.save();
      g.globalAlpha *= 0.5 * (1 - age);
      circle(41 * age + 12 * Math.cos(n + i * 3 + age * 7), -23 - 91 * age, 9 + 16 * age, 12 + 19 * age, '#282239');
      g.restore();
    }
    shine(0, -14, 56 + 4 * Math.sin(7 * t + n), '#ff7b27ac');
    for (let i = 0; i < 7; i++) {
      const life = (t * 1.43 + i * 0.423 + n * 0.33) % 1,
        u = 1 - life;
      g.save();
      g.translate(Math.sin(i * 1.9 + n) * 11 + life * life * 15 + 3 * Math.sin(9 * t + n + i), -life * 30);
      g.scale(0.2 + u * 0.84, (0.24 + 0.94 * Math.sin(life * Math.PI)) * (0.76 + i * 0.037));
      art('M-7 -2Q-13 -9 4 -34Q3 -22 8 -16Q16 5 1 5Z', i % 2 ? '#ed3720' : '#ff7923');
      art('M-5 -3L2 -22Q12 1 0 2Z', i % 2 ? '#ff9323' : '#ffe975');
      g.restore();
      circle(20 * life + Math.sin(n + i * 4 + life * 3) * 12, -32 - 50 * life, 1, 2.4, '#ffd580', 0.47);
    }
  });
}
export function plate(name, x, y, colour = pearl) {
  g.save();
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.font = '700 15px Cinzel, Georgia, serif';
  g.translate(x, y); // some plates follow the player: the gradient's ends stay where they are
  const w = g.measureText(name).width * 0.5 + 20;
  box(-w, -13, 2 * w, 25, fade(-w, 0, w, 0, '#0d152100', '#0d1521be', '#0d1521e6', '#0d1521be', '#0d152100'));
  g.strokeStyle = '#161321';
  g.lineWidth = 3.8;
  g.strokeText(name, 0, 0);
  g.fillStyle = colour;
  g.fillText(name, 0, 0);
  g.restore();
}
