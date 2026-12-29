// The Eclipse Strider. Each wing fans five separate vanes around the turbine. All joints use local mount coordinates.
import { ctx as g } from './canvas.js';
import { light, linear } from './gradients.js';
import { herald } from './heraldry.js';
const ink = '#100d29',
  black = '#201e42',
  brass = '#efb063',
  rim = '#fff0aa',
  plume = '#794ad5',
  ice = '#65ffff',
  sun = '#ff64bf';
const cut = (path, fill, stroke, width) => herald(g, path, fill, stroke, width);
function disc(x, y, r, c) {
  g.fillStyle = c;
  g.beginPath();
  g.arc(x, y, r, 0, 6.284);
  g.fill();
}
function stroke(c, w, ...path) {
  g.lineWidth = w;
  g.strokeStyle = c;
  g.beginPath();
  for (const point of path) g.lineTo(...point);
  g.stroke();
}
function pivot(x, y, t, size = 1) {
  g.save();
  g.translate(x, y);
  g.scale(size, size);
  disc(0, 0, 7.4, ink);
  disc(0, 0, 6.4, brass);
  disc(0, 0, 5.2, black);
  g.rotate(t * 2);
  for (let i = 0; i < 3; i++) {
    cut('M-1 -4.3Q2 -5 4 -1L1 -2Z', ice);
    g.rotate(2.0944);
  }
  light(g, 0, 0, 13, '#33ccee68');
  disc(0, 0, 2.5, ice);
  disc(-0.3, -0.3, 1.4, 'white');
  g.restore();
}
function turbine(t, flight, pace) {
  const beat = Math.sin(t * 5.4) * flight;
  const fan = 0.22 + 0.13 * flight + Math.sin(t * 2.1) * 0.016;
  const open = 1 + flight * 0.24;
  g.scale(open, open);
  g.rotate(-0.86 + 0.12 * pace + beat * 0.34);
  for (let i = 4; i >= 0; i--) {
    g.save();
    g.rotate(fan * i);
    const length = 1.12 - i * 0.106;
    g.scale(length, 1);
    cut('M2 -7L16 -9L46 -7L65 -12L56 -4L46 -1L41 3L18 6L5 4Z', linear(0, -10, 1, 5, '#abb1ff', '#514781', '#191638'), ink, 1.5);
    cut('M6 -3L18 -8L41 -6L49 -7L42 -3L25 -2L10 3Z', plume);
    cut('M6 1L22 -4L61 -10L45 -3L38 -2L42 0L18 4Z', i % 2 ? ice : sun);
    cut('M10 2L32 -3L53 -8L38 -3L25 0Z', '#fffcf4');
    cut('M9 -5L23 -10L35 -10L18 -6L11 2Z', brass);
    g.restore();
  }
  cut('M-4 -8L13 -12L29 -9L18 -6L13 3L25 12L12 12L4 6L-5 7Z', black, ink, 1.6);
  cut('M-4 -8L8 -11L25 -9L10 -7L7 -4ZM8 4L17 11L12 11L5 6Z', brass);
  pivot(0, 0, t, 1.16);
}
// Project a long wake behind a moving chassis, shortening it as the rider slows to a hover.
function trail(t, pace, flight) {
  const reach = 22 + pace * 31 + flight * 17;
  for (let k = -1; k <= 1; k++) {
    const endY = k * 5 + Math.sin(4 * t - k * 2) * 4;
    g.beginPath();
    g.moveTo(2, 0);
    g.bezierCurveTo(11, k * 6, reach * 0.6, endY - 6, reach, endY);
    g.quadraticCurveTo(reach * 0.34, endY + 3, 0, 2.5);
    g.fillStyle = [ice, '#c077ff', sun][k + 1];
    g.fill();
    for (let i = 0; i < 3; i++) {
      const u = (t * 1.5 + i / 3 + k * 0.45 + 1) % 1;
      disc(4 + u * reach, endY + (5 + k * 4) * Math.sin(5 * u + k), 1.6 * (1 - u), k ? ice : '#fff7e0');
    }
  }
}
function leg(x, y, footX, footY, far, front, t) {
  const knee = [x * 0.6 + footX * 0.4 + (front ? 4.5 : -5), y + (footY - y) * 0.5];
  const foot = [footX, footY];
  stroke(ink, 8, [x, y], knee, [footX - 1, footY - 3], foot);
  stroke(far ? '#47416a' : '#a39adc', 5, [x, y], knee, [footX - 1, footY - 3], foot);
  stroke(far ? plume : ice, 1.5, knee, foot);
  g.save();
  g.translate(...knee);
  g.rotate(-Math.atan2(footX - knee[0], footY - knee[1]));
  cut('M-5 -2L1 -5L6 -4L4 2L1 6L-3 4Z', far ? black : '#4a437c', ink, 1.3);
  cut('M-4 -2L4 -3L1 -1L-3 0Z', brass);
  disc(0, 1, 1.5, ice);
  g.restore();
  g.save();
  g.translate(...foot);
  cut('M-4 -5L3 -6L8 0L7 2L-4 2Z', black, ink, 1.3);
  cut('M-3 -1L6 -1L7 1L-4 1Z', far ? plume : ice);
  if (!far) light(g, 2, 1, 9, '#31cfff88', 0.8 + 0.17 * Math.sin(t * 8));
  g.restore();
}
function aileron(x, y, sign, t, flight, gait) {
  g.save();
  g.translate(x, y);
  g.scale(sign, 1);
  turbine(t, flight, gait);
  g.restore();
}
function engine(t, x, y, sign) {
  g.save();
  g.translate(x, y);
  g.scale(sign, 1);
  cut('M-12 -8L0 -12L11 -5L9 6L4 9L-10 6L-13 2Z', linear(-6, -10, 4, 5, '#8274c6', black), ink, 1.7);
  cut('M-12 -8L3 -12L10 -6L-2 -8L-8 -6ZM-8 4L9 3L4 8L-7 6Z', brass);
  cut('M-7 5L7 4L4 6L-5 6Z', rim);
  pivot(0, -2, t, 0.91);
  g.restore();
}
function side(t, gait, f, bob, ride, flight) {
  const hy = -28 + Math.sin(f - 0.7) * 2 * gait + Math.sin(t * 2.5);
  g.save();
  g.translate(-24, -4);
  g.scale(-1, 1);
  g.rotate(0.2 * (1 - gait));
  trail(t, gait, flight);
  g.restore();
  aileron(-14, -13, -1, t, flight, gait);
  for (const far of [true, false]) {
    for (const front of [true, false]) {
      const a = f + (front ? 2.76 : 0) + (far ? 0.8 : 0),
        x = (front ? 1 : -1) * (far ? 14 : 20);
      const press = Math.max(0, Math.cos(a)) * gait;
      leg(
        x,
        -3,
        x + Math.sin(a) * 11 * gait - ride.spring * 6,
        19 + bob - (far ? 3 : 0) - press * 8 - ride.spring * 9,
        far,
        front,
        t,
      );
    }
    if (far) {
      cut('M-30 -4L-26 -14L-12 -18L16 -18L26 -12L27 0L18 6L-18 7Z', black, ink, 2);
      cut('M9 -10L19 -27L37 -35L34 -20L26 -8L20 0Z', '#575185', ink);
      cut('M15 -14L17 -26L9 -29L24 -31L15 -36L32 -36L37 -28Z', plume, ink, 1.3);
      cut('M19 -18L28 -29L20 -25L30 -32L35 -29Z', sun);
    }
  }
  g.save();
  g.translate(34, hy);
  cut('M-10 -7L-16 -17L-5 -13L-3 -19L3 -12L21 3L18 10L9 10L-2 4L-8 12L-14 4Z', linear(0, -12, -2, 8, '#70689e', black), ink, 1.9);
  cut('M1 -8L15 -30L10 -8L7 -4Z', brass, ink, 1.4);
  cut('M3 -8L13 -25L8 -6Z', rim);
  cut('M-11 -8L1 -11L17 2L10 1L0 -3L-6 0Z', '#ac9bfe');
  cut('M-11 -8L0 -11L10 -5L7 -3L0 -6Z', brass);
  cut('M-6 -4L4 -5L9 0L1 1L-10 5Z', ink);
  cut('M-4 -2L5 -4L6 -2L0 0Z', ice);
  cut('M10 5L20 3L17 8L12 8Z', ink);
  cut('M12 6L19 4L16 7Z', sun);
  light(g, 1, -2, 12, '#45f8ff82');
  pivot(-9, 4, t, 0.53);
  g.restore();
  for (const s of [-1, 1]) engine(t, s * 19, -6, s);
  cut('M-12 -16H9L12 1L0 8L-12 2Z', plume, ink, 1.4);
  cut('M-11 -12L0 3L9 -12L12 -2L0 7L-11 1Z', brass);
  ride.bitX = 28;
  ride.bitY = hy + 6;
}
function axial(t, gait, f, bob, ride, flight) {
  const up = ride.vertical < 0;
  for (const s of [-1, 1]) {
    g.save();
    g.translate(s * 12, up ? 5 : -24);
    g.rotate(up ? 1.56 : -1.56);
    g.scale(0.7, 0.55);
    trail(t + s * 0.3, gait, flight);
    g.restore();
    aileron(18 * s, -11, s, t, flight, gait);
    g.save();
    g.scale(s, 1);
    for (const far of [true, false]) {
      const a = f + s * 1.35 + (far ? 2.7 : 0);
      leg(
        far ? 14 : 8,
        -4,
        far ? 15 : 9,
        (far ? 8 : 20) + bob - ride.spring * 8 + gait * (3 * Math.sin(a) - 4 * Math.max(0, Math.cos(a))),
        far,
        true,
        t,
      );
    }
    g.restore();
  }
  cut('M-18 -12L-11 -25L9 -25L20 -13L20 3L8 9L-8 9L-19 2Z', black, ink);
  for (const s of [-1, 1]) engine(t, s * 10, -3, s);
  g.save();
  g.translate(0, up ? -1 : -9 + Math.sin(f) * gait);
  if (up) {
    cut('M-12 -9L0 -14L12 -9L8 5L0 13L-8 6Z', black, ink);
    cut('M-8 -5L0 -8L8 -5L0 10Z', brass);
    pivot(0, -3, t);
  } else {
    for (const s of [-1, 1]) {
      g.save();
      g.scale(s, 1);
      cut('M0 -9L9 -12L18 -18L14 -6L6 12L0 16Z', '#63579e', ink);
      cut('M1 -7L12 -9L14 -6L7 7L2 9Z', black);
      cut('M2 -2L12 -5L8 -1L4 0Z', ice);
      g.restore();
    }
    cut('M0 -23L4 -6L2 4L5 12L0 16L-5 12L-2 4L-4 -6Z', brass, ink, 1);
    cut('M0 -19L1 -5L0 0L-2 -5Z', rim);
    cut('M-5 8H5L4 14H-4Z', ink);
    stroke(sun, 1.6, [-3, 11], [3, 11]);
  }
  g.restore();
}
export function strider(t, gait, f = t * 11, ride = { spring: 0 }) {
  const flight = ride.flight || 0;
  const bob = (1 - Math.cos(f)) * 1.75 * gait + Math.sin(t * 2.5) * (flight ? 1.4 : 0.55) - (ride.land || 0) * 2.5;
  g.translate(0, -bob);
  if (ride.vertical) axial(t, gait, f, bob, ride, flight);
  else side(t, gait, f, bob, ride, flight);
  return bob;
}
