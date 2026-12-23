// A pair of runners ferrying supplies across the post. Their route is visual, so they cannot block the span.
import { state, player } from '../core/state.js';
import { DEPARTS, ESCORT } from '../world/disputes.js';
import { ctx as g } from './canvas.js';
import { art, at, box, circle, dusk, fade, line, lords, pennant, sat, seal, tau } from './battlePaint.js';

function courier(f, stride, run) {
  const swing = Math.sin(stride);
  for (const s of [-1, 1]) {
    const x = s * swing * (6 + run * 4),
      y = -Math.max(0, s * Math.cos(stride)) * 5;
    line(dusk, 7, s * 2, -15, x + 2, y - 1, x + 5, y - 1);
    line('#754439', 4, s * 2, -14, x + 2, y - 2, x + 5, y - 2);
  }
  at(0, -Math.abs(swing) * 2, 1, 0.12 + run * 0.09, () => {
    art('M-7 -29L7 -27L9 -10L-10 -10Z', f.cloth, dusk);
    line('#efbe73', 2, -9, -12, 8, -12);
    art('M-9 -19L9 -17L8 -14L-9 -15Z', '#482d2e', dusk, 1);
    circle(2, -34, 10, 10, '#c77952', 0, dusk, 1.7);
    circle(5, -33, 7, 7, '#e3a272');
    circle(7, -34, 1.6, 2.3, dusk);
    art('M-9 -31Q-14 -46 2 -47Q12 -46 14 -38L-1 -36L-5 -28Z', f.shade, dusk);
    line(f.edge, 2.1, -9, -36, 13, -39);
    circle(-9, -26, 5.5, 6, f.light, 0, dusk);
    line(dusk, 6, -8, -23, -10, -17, -13, -17);
    circle(-14, -17, 3.4, 3.4, '#e6ad74', 0, dusk);
  });
}

function cart(side, isle, dist, speed, index) {
  const f = lords[side],
    angle = dist / 10,
    wave = Math.sin(angle * 2 + index);
  circle(3, 0, 36, 7, '#15122469');
  circle(45, 0, 14, 4, '#15122458');
  at(43, 0, 1, 0, () => courier(f, dist / (7 + speed * 3), speed));
  at(0, -1 + wave * 0.6, 1, 0.02 * wave, () => {
    line(dusk, 5, -24, -14, 34, -17);
    line('#cd884b', 2, -24, -14, 34, -17);
    for (const [x, y] of [
      [-11, -21],
      [11, -21],
      [0, -37],
    ]) {
      at(x, y, 1, 0, () => {
        if (isle) {
          art('M-10 0V-18H10V0Z', fade(-10, -18, 10, -2, '#e1a45c', '#915433'), dusk, 1.5);
          line('#5f4135', 2, -9, -17, 9, -1);
          line('#f7c574', 2, -8, -2, 8, -16);
          for (const i of [-7, 7]) box(i - 1, -18, 2, 17, '#623933');
        } else {
          art(
            'M-6 -17L-8 -22H6L5 -17C17 -4 8 1 2 0H-8Q-13 -7 -6 -17Z',
            fade(-9, -10, 8, -10, '#aa683b', '#ffe8a8', '#c88b48'),
            dusk,
          );
          line(f.shade, 2, -6, -17, 6, -17);
          line('#c3813e', 2, -4, -5, 4, -13);
        }
      });
    }
    line(dusk, 3, -24, -14, -24, -66);
    pennant(-24, -64, side, 0.52, true);
    circle(-24, -67, 2.5, 3, f.edge, 0, dusk, 1.2);
    art('M-26 -28H26L22 -11H-22Z', '#884735', dusk, 2);
    line('#eda25b', 2, -24, -25, 24, -25);
    art('M-12 -28H12L10 -13L0 -8L-10 -13Z', f.cloth, dusk);
    seal(side, 0, -19, 0.54);
  });
  for (const x of [-17, 17]) {
    at(x, -9, 1, angle, () => {
      circle(0, 0, 10, 10, '#583128', 0, dusk, 2);
      circle(0, 0, 8, 8, '#291d27', 0, '#dc9954', 2);
      for (let j = 0; j < 6; j++) {
        g.rotate(tau / 6);
        line('#a4653e', 1.7, 0, 0, 8, 0);
      }
      circle(0, 0, 3, 3, f.edge, 0, dusk, 1.3);
    });
  }
}

export function convoyCarts(field, convoy, place) {
  const dir = convoy.side === 'sun' ? -1 : 1;
  const t = state.time - convoy.at;
  const run = sat(t);
  // Start near the standard after a capture. On a friendly defence, first jog across the marked circle.
  const dist = (convoy.defence ? 173 : 35) + t * 33 + 92 * (t <= 0 ? 0 : t < 1 ? (t * t) / 2 : t - 0.5);
  const opacity = Math.min(sat((t + (convoy.defence ? ESCORT : 0)) * 3), sat(DEPARTS - 1 - t));
  for (let i = 0; i < 2; i++) {
    const x = field.x + dir * (dist - i * 119),
      y = field.y + 99 - i * 11;
    place(x, y, () => {
      const near = Math.hypot(x - player.x, y - player.y) < 83;
      g.globalAlpha *= opacity * (near ? 0.37 : 1);
      g.scale(dir * 0.9, 0.9);
      cart(convoy.side, field.id === 'isle', dist / 0.9, run, i);
    });
  }
}
