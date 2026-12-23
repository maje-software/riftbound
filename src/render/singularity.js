// NULL. Fingers close on a gravity well while the shutters around its core forecast each pulse.
import { state } from '../core/state.js';
import { HOLE, RING } from '../encounters/null.js';
import { ctx as g } from './canvas.js';
import { piece } from './foeRig.js';
import { still } from './battlePaint.js';
import { line, oval, shape } from './horses.js';
import { countdown, ease, impact, gaze, light, tau } from './choreography.js';
import { riftBlades } from './regalia.js';

const ink = '#0c0920',
  shade = '#22173f',
  dark = '#392c6a',
  edge = '#8f79cd',
  bone = '#e3d9fa',
  gold = '#d1a263',
  white = '#ffffe8';
const hues = ['#75f6ff', '#ffb0ff', '#ff516d'];
export function nullPose(e, v) {
  const t = state.time,
    phase = v.phase || 1;
  let hole = 0,
    pulse = 0,
    close = 0,
    fracture = 0,
    drawBack = 0,
    extend = 0;
  // Continue the windup across the spawn frame.
  // The hands respond to the warning, the reactor pulses again as the ring becomes dangerous.
  for (const h of v.holes) {
    drawBack = Math.max(drawBack, 1 - ease(h.age / 0.155));
    hole = Math.max(hole, impact(h.age, 0.46));
    close = Math.max(close, impact(h.age - HOLE.shuts + 0.075, 0.275));
  }
  for (const r of v.rings) {
    if (r.age < 0) continue;
    if (r.age < 0.135 && v.nextPulse > 1.9) extend = Math.max(extend, 1 - ease(r.age / 0.135));
    pulse = Math.max(pulse, impact(r.age, 0.43));
    fracture = Math.max(fracture, impact(r.age - RING.waits, 0.28));
  }
  const charge = Math.max(extend, v.rings.length < 8 ? ease(1 - countdown(v, 'nextPulse') / 0.72) : 0);
  const grasp = Math.max(drawBack, v.holes.length < 14 ? ease(1 - countdown(v, 'nextHole') / 0.66) : 0);
  return { t, phase, look: gaze(e), hit: ease((e.hit || 0) / 0.16), grasp, charge, hole, pulse, close, fracture };
}
function diamond(x, y, r, col) {
  g.save();
  g.translate(x, y);
  g.scale(r, r);
  shape(ink, [0, -1.47], [1, 0], [0, 1.47], [-1, 0]);
  shape(col, [0, -1.21], [0.77, 0], [0, 1.21], [-0.77, 0]);
  shape(white, [0, -1.18], [0, 0.18], [-0.77, 0]);
  g.restore();
}
function pin(x, y, r, c) {
  oval(x, y, r + 3, r + 3, ink);
  oval(x, y, r, r, gold);
  oval(x, y, r - 3, r - 3, shade);
  diamond(x, y, r * 0.48, c);
}
// Limbs, fingers and blades are stretched in one direction. A stroke under such a scale is slow in Firefox (render/canvas.js),
// a picture is not: each is painted once and stretched as that.
function limb(c) {
  piece('M-7 -7L9 -19L45 -17L68 -8L77 1L61 14L22 16L-7 7Z', dark, 3, ink);
  piece('M1 0L29 -10L66 -7L54 9L21 15Z', shade, 0);
  piece('M12 -17L49 -16L62 -11L31 -10L8 -4Z', edge, 0);
  line(c, 2.6, [15, 1], [34, -5], [55, -4]);
  piece('M58 -18L68 -8L59 9L38 18L49 2Z', gold, 2, ink);
  piece('M58 -16L65 -8L54 -1Z', white, 0);
}
function knuckle() {
  piece('M-8 -6L7 -11L26 -7L29 4L6 10L-6 5Z', dark, 3, ink);
  piece('M0 -5L7 -9L24 -6L6 -3Z', bone, 0);
}
function talon() {
  piece('M-6 -6L8 -10L24 -4L34 8L15 3L-5 6Z', edge, 3, ink);
  piece('M-4 -5L8 -9L23 -3L33 7L10 -2Z', bone, 0);
}
function blade() {
  piece('M-8 3L0 -49L5 -35L10 -12L5 7L0 13Z', dark, 2.4, ink);
  piece('M-6 2L0 -47L1 -9Z', bone, 0);
}
function segment(x, y, u, v, w, c) {
  const d = Math.hypot(u - x, v - y);
  g.save();
  g.translate(x, y);
  g.rotate(Math.atan2(v - y, u - x));
  g.scale(d / 75, w / 19);
  still('null limb ' + c, 160, 44, 23, () => limb(c));
  g.restore();
}
// The fingertips inherit elbow, wrist and knuckle rotations in order.
function claw(q, s, c) {
  const { t, grasp, hole, charge, pulse, hit, close } = q;
  const wave = Math.sin(t * 2.3 + s),
    lift = grasp * 0.92 + charge * 0.32 - hole * 0.63;
  const x = 56,
    y = -18,
    elbowX = 100 + wave * 6 + charge * 14 - grasp * 18 + pulse * 15,
    elbowY = 23 - 36 * lift + hit * 17;
  const angle = 0.27 + 0.12 * wave - 1.18 * lift + 0.23 * hit - 0.34 * pulse;
  const u = elbowX + 69 * Math.cos(angle),
    v = elbowY + 69 * Math.sin(angle);
  g.save();
  g.scale(s, 1);
  segment(x, y, elbowX, elbowY, 20, c);
  segment(elbowX, elbowY, u, v, 24, c);
  pin(elbowX, elbowY, 16, c);
  g.translate(u, v);
  g.rotate(angle - 0.33 + 0.32 * grasp - 0.13 * pulse);
  for (const d of [-1, 0, 1]) {
    g.save();
    g.translate(12, d * 14);
    const flex = grasp * 0.98 + close * 0.42 + Math.sin(3 * t + s) * 0.07;
    g.rotate(d * (0.56 - flex * 0.62 + 0.31 * hole));
    if (!d) g.scale(1.12, 1);
    still('null knuckle', 64, 28, 14, knuckle);
    g.translate(24, 0);
    g.rotate(-(d || 0.45) * (0.68 + flex * 0.83 - 0.51 * hole));
    still('null talon', 74, 26, 13, talon);
    diamond(0, 0, 5, c);
    g.restore();
  }
  pin(1, 0, 17, c);
  light(1, 0, 46, c, 0.2 + grasp * 0.7 + hole * 0.6);
  g.restore();
}
function orbit(q, c) {
  const { t, charge, pulse, phase } = q;
  g.save();
  g.rotate(0.23 * Math.sin(0.61 * t));
  for (const sign of [-1, 1]) {
    g.save();
    g.rotate(sign * t * 0.31);
    for (let j = 0; j < 8; j++) {
      const a = (tau * j) / 8;
      g.beginPath();
      g.ellipse(0, 0, 164 + sign * 6 + 18 * pulse, 134 + sign * 5 + 9 * pulse, 0, a, a + 0.61);
      g.strokeStyle = sign > 0 ? '#60499fa1' : '#fff5c870';
      g.lineWidth = sign > 0 ? 3 : 1.5;
      g.stroke();
      if (sign > 0) diamond(Math.cos(a + 0.69) * (164 + 18 * pulse), Math.sin(a + 0.69) * (134 + 9 * pulse), 5 + 2 * charge, c);
    }
    g.restore();
  }
  // The body never inherits the blades' rotation.
  g.rotate(0.52 * t + 0.26 * charge - 0.12 * pulse);
  g.scale(0.86, 0.86);
  riftBlades(phase, charge, pulse);
  g.restore();
}
function hinge(q, s, c) {
  const { phase, charge, pulse, t, grasp } = q;
  g.save();
  g.scale(s, 1);
  g.translate(58, -21);
  g.rotate(0.16 * Math.sin(t * 1.67 + s) - 0.38 * grasp + 0.17 * pulse);
  piece('M-29 14L-21 -34L4 -51L47 -63L36 -34L53 -4L22 -9L4 17Z', shade, 4, ink);
  piece('M-16 -28L6 -50L45 -60L16 -31L37 -20L3 -14L-9 2Z', edge, 0);
  piece('M-16 -29L5 -50L45 -60L12 -42Z', bone, 0);
  piece('M-25 9L-12 -17L16 -30L7 -11L11 -2L0 16Z', gold, 2, ink);
  diamond(6, -35, 8, c);
  for (let i = 0; i < phase; i++) {
    g.save();
    g.translate(16 + i * 11, -36 - i * 6);
    g.rotate(0.08 + 0.18 * i + 0.1 * Math.sin(2 * t + i + s) + pulse * 0.33);
    g.scale(0.76, 1 - i * 0.15 + charge * 0.2);
    still('null blade', 26, 70, 53, blade);
    diamond(1, -7, 4, c);
    g.restore();
  }
  g.restore();
}
function core(q, c) {
  const { t, charge, pulse, close, hit } = q;
  const open = 1 - 0.25 * charge + 0.31 * pulse - 0.11 * hit + 0.17 * q.fracture;
  g.save();
  g.scale(open, open);
  oval(0, 0, 49, 49, ink);
  oval(0, 0, 45, 45, q.fracture > 0.45 ? white : edge);
  light(0, 0, 98, c, 0.93 * q.fracture);
  oval(0, 0, 41, 41, ink);
  for (let i = 0; i < 8; i++) {
    g.save();
    g.rotate((tau * i) / 8 + t * 0.24);
    g.translate(0, -39 + 9 * charge - 3 * pulse);
    g.rotate(0.34 + 0.75 * charge);
    piece('M-17 1L-5 -13L10 -14L22 -3L0 2L-9 15Z', i % 2 ? dark : shade, 2, ink);
    piece('M-14 0L-4 -11L9 -13L16 -7L-4 -6Z', i % 2 ? gold : edge, 0);
    diamond(0, -4, 3, c);
    g.restore();
  }
  light(0, 0, 78, c, 0.28 + charge * 0.48 + 0.36 * pulse);
  for (let i = 0; i < 3; i++) {
    g.save();
    g.rotate(t * (1.75 + q.phase * 0.34) + (i * tau) / 3);
    piece('M-34 0Q-27 -42 17 -22Q-17 -32 -29 10Z', c, 0);
    g.restore();
  }
  const r = 19 + 4 * charge + 3 * close;
  oval(0, 0, r + 3, r + 3, white);
  oval(0, 0, r, r, '#080419');
  g.save();
  g.rotate(-0.31 + 0.1 * Math.sin(t * 2));
  oval(0, 0, r * 1.72, r * 0.28, c);
  oval(0, -2, r * 0.83, r * 0.78, ink);
  oval(0, 1, r * 1.73, 1.9, white);
  g.restore();
  g.restore();
}
function helm(q, c) {
  const { t, grasp, hole, look, charge, hit, pulse } = q;
  g.save();
  g.translate(look[0] * 6, -58 + look[1] * 3 - 6 * grasp + 6 * hole - 5 * hit);
  g.rotate(look[0] * 0.11);
  piece('M0 -54L24 -34L29 -3L16 22L0 30L-16 22L-29 -3L-24 -34Z', shade, 3.5, ink);
  for (const s of [-1, 1]) {
    g.save();
    g.scale(s, 1);
    g.rotate(-0.16 * grasp + 0.15 * pulse);
    piece('M0 -36L18 -49L45 -60L40 -40L23 -23L38 -21L25 7L6 24L13 -6Z', dark, 2.5, ink);
    piece('M4 -34L23 -51L45 -60L25 -35L16 -37L28 -20L14 -21Z', bone, 0);
    piece('M3 0L29 -14L19 0L5 6Z', c, 1.5, ink);
    piece('M0 -13L9 -7L13 8L0 28Z', s < 0 ? bone : edge, 1.6, ink);
    g.restore();
  }
  g.translate(0, -32 - 5 * charge + 2 * Math.sin(2 * t));
  diamond(0, 0, 13, c);
  light(0, 0, 27, c, 0.35 + grasp * 0.5);
  g.restore();
}
export function singularity(e, v) {
  const q = nullPose(e, v),
    { t, phase, charge, pulse, grasp, hole, hit, look } = q,
    c = hues[phase - 1];
  g.save();
  g.translate(e.x, e.y);
  g.lineCap = g.lineJoin = 'round';
  oval(0, 10, 103 + 8 * pulse, 28, '#15103655');
  oval(0, 7, 79, 16, '#17102955');
  g.translate(0, -84 + 6 * Math.sin(2.4 * t) - 13 * grasp + 12 * hole + 7 * charge - 6 * hit);
  const size = 0.92 + 0.047 * (phase - 1);
  g.scale(size, size);
  orbit(q, c);
  g.rotate(look[0] * 0.045 + hit * 0.08);
  for (const s of [-1, 1]) {
    g.save();
    g.scale(s, 1);
    for (let j = 0; j < 3; j++) {
      g.save();
      g.translate(j * 13, 15 - j * 8);
      g.rotate(-0.15 - j * 0.17 + 0.092 * Math.sin(t * 2 - s + j) - 0.32 * pulse);
      piece('M-16 -31L21 4L14 31L18 53L0 93L-4 68L-16 52Z', j === 1 ? dark : shade, 3, ink);
      piece('M-11 -6L18 13L14 31L16 51L0 91L7 33Z', edge, 0);
      line(c, 2, [-9, 9], [6, 32], [0, 60]);
      g.restore();
    }
    g.restore();
  }
  for (const s of [-1, 1]) claw(q, s, c);
  piece('M0 -57L-51 -43L-71 4L-29 51L0 73L33 48L71 4L51 -43Z', shade, 3, ink);
  for (const s of [-1, 1]) hinge(q, s, c);
  core(q, c);
  helm(q, c);
  if (phase === 3)
    for (let j = 0; j < 3; j++) {
      const a = t * 0.83 + (tau * j) / 3;
      const x = Math.cos(a) * 133,
        y = Math.sin(a) * 88;
      light(x, y, 23, c, 0.75);
      diamond(x, y, 9, c);
    }
  g.restore();
}
