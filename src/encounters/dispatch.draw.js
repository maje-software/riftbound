// Articulated silhouettes of the road guardians. The cast clock drives the jaws, signal vane and writing arm.
import { player, state } from '../core/state.js';
import { ctx as g, inView } from '../render/canvas.js';
import { art, circle, line, sat, still, tau } from '../render/battlePaint.js';
import { linear, light } from '../render/gradients.js';
import { dispatchSites } from '../world/dispatchSites.js';
import { terrainZ } from '../world/elevation.js';
import { dispatch } from './dispatch.js';
import { roadMarks, lightTurn } from './dispatchMarks.js';

const edge = '#191628',
  deep = '#282037',
  gold = '#ffc76d',
  pearl = '#fff5c8',
  fire = '#ff642e',
  brass = '#b45d38',
  teal = '#44efd9',
  ice = '#9beaff',
  snow = '#f8fcff',
  grape = '#4f316a',
  rose = '#fa83db';
const sides = [-1, 1];
const plate = (d, c, w = 2, b = edge) => art(d, c, b, w);
const gem = (x, y, r, c) => circle(x, y, r, r, c, 0, edge, 1.45);
const shine = (x, y, r, c) => circle(x, y, r, r, c);
const shadow = (r) => circle(0, 1, r, r * 0.32, '#0b122578');
function bolt(c, r = 7) {
  gem(0, 0, r, brass);
  circle(0, 0, r * 0.79, r * 0.79, deep, 0, gold, 1.1);
  shine(0, 0, r * 0.4, c);
}

function foot(i, t, moving, c) {
  const f = t * (moving ? 13 : 3.3) + i * 3.14159;
  const lift = Math.max(0, Math.sin(f)) * (moving ? 17 : 2);
  g.save();
  g.translate(21, -42 + i * 11);
  g.rotate((i - 1) * 0.33 + Math.sin(f) * 0.09);
  g.scale(i === 1 ? 1.16 : 1, 1);
  plate('M-4 -6L30 -25L45 -23L49 -15L7 9Z', brass);
  art('M-3 -6L30 -25L45 -23L28 -20L5 0Z', gold);
  line(edge, 5, 8, 1, 38, -15);
  line(c, 1.6, 8, 1, 38, -15);
  g.translate(42, -18);
  g.rotate((1 - i) * 0.17 + 0.12 * Math.cos(f));
  plate('M-3 2L5 -10L22 -2L30 17L26 25L12 15Z', linear(0, -5, 22, 24, '#ffb44e', '#763134', edge));
  art('M5 -10L22 -2L30 17L19 4Z', '#ffee98');
  g.save();
  g.translate(22, 12);
  g.rotate(0.034 * lift);
  plate('M-4 1L5 -5L10 5L4 34L-5 42L-9 40L-3 31Z', deep);
  art('M5 -5L10 5L4 34L-1 38L3 29Z', brass);
  art('M-2 3L4 2L-1 23Z', c);
  plate('M-8 8L10 5L9 13L-7 17Z', gold, 1.6);
  g.restore();
  bolt(c);
  g.restore();
}
export function spoolWheel(t) {
  g.save();
  g.rotate(t);
  still('dispatch-wheel', 88, 88, 44, () => {
    gem(0, 0, 35, brass);
    for (let i = 0; i < 12; i++) {
      g.rotate(tau / 12);
      plate('M-7 -30L-6 -39L5 -39L7 -30', gold, 1.7);
      art('M-4 -38L5 -38L5 -35L-5 -36Z', pearl);
    }
    gem(0, 0, 31, deep);
    for (let r = 12; r <= 29; r += 3) circle(0, 0, r, r, null, 0, r % 2 === 0 ? '#ffac65' : '#bf5228', 2);
    for (let i = 0; i < 3; i++) {
      g.rotate(tau / 3);
      plate('M-7 -7L-5 -32L3 -34L13 -8Z', brass);
      art('M-7 -7L-5 -32L-1 -32L-2 -15Z', gold);
      gem(0, -28, 2.8, pearl);
    }
    bolt(fire, 12);
  });
  g.restore();
}
function jaws(e, t, open, c) {
  for (const side of sides) {
    g.save();
    g.scale(side, 1);
    g.translate(21, -11);
    g.rotate(-open * 0.76 + Math.sin(t * 3.4) * 0.05);
    plate('M-4 2L8 -8L22 3L27 21L14 35L-18 41L6 24L7 14Z', linear(2, 0, 21, 32, '#593643', '#e79646', '#ffdf99'));
    art('M9 -6L21 3L26 20L14 34L21 19Z', '#fff3ae');
    plate('M5 12L14 20L-4 30L2 17L-6 20Z', pearl, 1.5);
    gem(12, 22, 3, fire);
    bolt(c, 8);
    g.restore();
  }
  plate(
    'M-32 -16L-26 -29L-13 -37L0 -34L13 -37L26 -29L32 -16L25 -3L12 5L0 12L-12 5L-25 -3Z',
    linear(-27, -26, 18, 0, '#c0652d', '#582e3b', '#8e4332'),
  );
  plate('M-29 -17L-16 -23L0 -17L16 -23L29 -17L20 -4L0 1L-20 -4Z', edge);
  for (const side of sides) {
    g.save();
    g.scale(side, 1);
    art('M5 -11L24 -17L18 -9L10 -7Z', c);
    art('M7 -12L19 -15L10 -10Z', pearl);
    plate('M13 -25L25 -30L43 -40L31 -22L18 -17Z', gold, 1.8);
    for (let i = 0; i < 3; i++) line(brass, 1.7, 11 + i * 4, -3, 9 + i * 4, 1 - i);
    g.restore();
  }
  plate('M0 -39L13 -29L7 -14L0 7L-7 -14L-13 -29Z', e.hit > 0.1 ? pearl : gold);
  art('M0 -32L7 -27L0 -5L-7 -27Z', deep);
  art('M0 -29L4 -26L0 -16L-4 -26Z', c);
}
function brassjaw(e, t, p, stun, c) {
  for (const side of sides) {
    g.save();
    g.scale(side, 1);
    for (let i = 0; i < 3; i++) foot(i, t + side * 0.12, e.move === 'stride', c);
    g.restore();
  }
  g.translate(Math.cos(e.face) * 5, -8 + Math.sin(t * 4.5) * 2 + stun * 12);
  g.rotate(Math.cos(e.face) * 0.11 + 0.045 * Math.sin(t * 5));
  plate('M-31 -6L-45 -39L-32 -68L0 -78L32 -68L45 -39L31 -6Z', deep);
  g.save();
  g.translate(0, -59 + 5 * stun);
  light(g, 0, 0, 84, c + '53');
  spoolWheel(t * 0.54 + p * 3.14);
  g.restore();
  for (const side of sides) {
    g.save();
    g.scale(side, 1);
    plate('M21 -20L32 -36L42 -58L55 -45L48 -17L34 -8Z', brass);
    plate('M26 -26L36 -47L44 -49L37 -31L29 -21Z', gold, 1.5);
    line(edge, 4, 41, -19, 49, -42);
    for (let j = 0; j < 3; j++) line(c, 2, 38 + j * 2, -25 - j * 6, 45 + j * 2, -21 - j * 6);
    g.restore();
  }
  jaws(e, t, e.move === 'bite' ? p : e.move === 'stagger' ? 0.85 : 0.12, c);
}

function leg(side, t, moving, c) {
  g.save();
  g.scale(side, 1);
  const phase = t * (moving ? 8 : 2.9) + side * 1.57;
  g.translate(15, -56);
  g.rotate(0.13 * Math.cos(phase));
  plate('M0 -9L25 -23L34 -7L29 8L3 14Z', '#42527f');
  plate('M4 -10L26 -27L32 -14L7 4Z', ice);
  g.translate(26, -9);
  g.rotate(0.16 * Math.sin(phase));
  const shorten = moving ? Math.max(0, Math.sin(phase)) * 0.22 : 0;
  g.scale(1, 1 - shorten);
  plate('M-10 3L3 -7L12 6L6 48L0 58L-6 43Z', linear(-9, 0, 9, 0, deep, '#888cce', edge));
  plate('M-4 8L6 5L3 35L0 43Z', c, 1.6);
  plate('M-6 44L6 39L11 50L24 64L4 62L-12 56Z', '#b5c9f1');
  line(edge, 3, 0, 49, 10, 58);
  bolt(c);
  g.restore();
}
function beacon(e, t, p, stun, c) {
  const turn = roadMarks.find((h) => h.kind === 'beam' || h.kind === 'flash');
  const a = turn ? lightTurn(turn) : t * 0.47;
  for (const side of sides) leg(side, t, e.move === 'stride', c);
  g.translate(0, -74 + 4 * Math.sin(t * 3.2));
  for (const side of sides) {
    g.save();
    g.scale(side, 1);
    const reach = Math.sin(t * 2 + side) * 6;
    line(edge, 4, 31, -18, 53 + reach, 23);
    for (let i = 1; i <= 5; i++) shine(31 + ((22 + reach) * i) / 5, -18 + i * 8.2, 1.4, pearl);
    g.translate(53 + reach, 23);
    g.rotate(Math.sin(t * 3 + side) * 0.2);
    plate('M0 0L5 9L0 23L-5 9Z', c);
    g.restore();
  }
  plate('M-16 42L-26 23L-18 -8L17 -8L26 23L15 42L0 62Z', linear(0, -8, 0, 54, '#909ae3', deep, '#5c86ba'));
  plate('M-16 19L0 28L16 19L5 45L0 54L-5 45Z', edge);
  art('M-8 24L0 34L8 24L0 49Z', c);
  for (let i = 0; i < 2; i++) {
    g.save();
    g.translate(0, i * 10);
    plate('M-34 -8L0 5L34 -8L31 2L0 14L-31 2Z', i ? ice : gold);
    g.restore();
  }
  const charge = turn ? p : 0;
  g.rotate(Math.cos(e.face) * 0.042);
  g.translate(0, -25);
  light(g, 0, 0, 129 + 32 * charge, c + '68');
  g.save();
  g.rotate(a);
  still('dispatch-shutter', 140, 140, 70, () => {
    circle(0, 0, 54, 54, null, 0, edge, 6);
    circle(0, 0, 54, 54, null, 0, gold, 2);
    for (let i = 0; i < 3; i++) {
      g.rotate(tau / 3);
      plate('M36 -16L61 -24L49 -7L66 0L48 9L57 17L33 15Z', ice);
      art('M42 -5L60 0L43 6L50 0Z', deep);
      gem(54, 0, 2.8, gold);
    }
  });
  g.restore();
  plate('M-38 -25L-26 23L0 34L26 23L38 -25L0 -41Z', deep);
  plate('M-31 -16Q0 -30 31 -16L23 20L0 28L-23 20Z', linear(0, -22, 0, 31, '#404b8d', c, '#517acb'));
  circle(0, 2, 24, 23, c, 0, pearl, 2);
  circle(0, 2, 15, 20, deep);
  circle(Math.cos(e.face) * 7, 3, 8 + p * 4, 14, c);
  shine(Math.cos(e.face) * 7 - 3, -3, 4, snow);
  for (const side of sides) {
    g.save();
    g.scale(side, 1);
    g.translate(21 + charge * 6, 0);
    plate('M-3 -25L19 -18L9 13L0 29L-8 26L-4 9Z', '#566094');
    art('M2 -16L9 -12L3 14L-2 19Z', c);
    g.restore();
  }
  plate(
    'M-50 -20L-29 -35L-20 -50L0 -63L20 -50L29 -35L50 -20L29 -15L0 -23L-29 -15Z',
    linear(0, -63, 0, -12, edge, '#676191', '#26344e'),
  );
  plate('M-50 -20L0 -30L50 -20L37 -14L0 -21L-37 -14Z', snow);
  plate('M0 -84L9 -59L5 -47L0 -39L-5 -47L-9 -59Z', c);
  line(gold, 2, -28, -30, -11, -37, 0, -34, 11, -37, 28, -30);
  light(g, 0, -62, 37, c + '99');
  for (let i = 0; i < 7; i++) {
    const f = (t * 0.44 + i / 7) % 1;
    const x = Math.sin(t * 1.3 + i * 2.1) * (56 + 16 * f);
    shine(x, 48 - 117 * f, 1.8, c);
  }
}

function arm(i, t, p, c) {
  const a = t * 3.2 + i * 1.7;
  g.save();
  g.translate(9, -28 + i * 5);
  g.rotate(-0.87 + i * 0.36 + 0.1 * Math.sin(a));
  g.scale(1.08 - i * 0.07, 1);
  // Hinged bases with continuously bending distal curves.
  g.translate(14, 7);
  const end = 75 + 12 * Math.cos(a),
    rise = -17 + 21 * Math.sin(a) - 13 * p;
  g.beginPath();
  g.moveTo(-19, -4);
  g.bezierCurveTo(22, 0, 18, 38, 54, 22);
  g.bezierCurveTo(66, 19, end + 4, rise + 11, end, rise);
  g.bezierCurveTo(end - 5, rise + 16, 50, 33, 32, 10);
  g.quadraticCurveTo(18, -13, -19, -4);
  g.closePath();
  g.fillStyle = i % 2 ? grape : '#77528a';
  g.fill();
  g.strokeStyle = edge;
  g.lineWidth = 2.2;
  g.stroke();
  g.beginPath();
  g.moveTo(-15, -3);
  g.bezierCurveTo(20, -6, 20, 32, 50, 19);
  g.quadraticCurveTo(69, 16, end, rise);
  g.strokeStyle = c;
  g.lineWidth = 2;
  g.stroke();
  for (let k = 0; k < 5; k++) shine(8 + k * 9, 9 + 14 * Math.sin(k * 0.46), 2.5 - k * 0.18, pearl);
  g.restore();
}
function scribe(e, t, p, stun, c) {
  g.translate(-Math.cos(e.face) * 5, -8 + 5 * Math.sin(t * 3.23) + 8 * stun);
  for (const side of sides) {
    g.save();
    g.scale(side, 1);
    for (let i = 0; i < 4; i++) arm(i, t + side, p, c);
    g.restore();
  }
  g.translate(0, -48 + Math.sin(t * 2.84) * 3);
  g.rotate(0.06 * Math.sin(t * 2.46));
  light(g, 0, -9, 108, c + '5c');
  for (const side of sides) {
    g.save();
    g.scale(side, 1);
    g.rotate(-Math.sin(t * 4.1) * 0.08);
    plate('M0 -56Q34 -63 41 -40Q53 -28 47 -17Q63 21 32 35L19 24Z', linear(19, 18, 46, -12, '#703c8b', '#df76af', c));
    art('M30 -47Q48 -37 41 -24Q55 -3 40 19L33 25Q46 -2 33 -16Z', pearl);
    for (let i = 0; i < 4; i++) shine(39 + i * 2, -23 + i * 9, 2, deep);
    g.restore();
  }
  plate(
    'M0 -97Q13 -76 26 -55Q44 -16 23 28Q0 51 -23 28Q-44 -16 -26 -55Q-13 -76 0 -97Z',
    linear(-32, -40, 31, 0, '#2c2442', '#844384', '#3a2858', edge),
  );
  plate('M0 -91Q-2 -69 -17 -44L0 -51L17 -44Q5 -69 0 -91Z', grape);
  plate('M0 -77L6 -62L0 -53L-6 -62Z', teal);
  plate('M-33 -32L0 -41L33 -32L26 -21L0 -28L-26 -21Z', gold);
  gem(0, -33, 8, c);
  for (const side of sides) {
    g.save();
    g.scale(side, 1);
    for (let i = 0; i < 4; i++) shine(10 + i * 5, -33 + i * 1.25, 1.5, pearl);
    plate('M4 16Q29 -2 37 14L25 32L13 37Z', deep);
    art('M11 15L33 10L25 22L16 24Z', c);
    art('M15 15L28 12L21 18Z', snow);
    g.restore();
  }
  circle(0, -4, 27, 22, edge, 0, gold, 2);
  circle(0, -4, 23, 19, c);
  circle(2 * Math.cos(e.face), -4, 17, 14, deep);
  art('M-15 -6Q-8 -14 0 -6Q8 -14 15 -6L10 4Q5 0 0 4Q-5 0 -10 4Z', teal);
  shine(-6, -11, 5, snow);
  plate('M0 14L15 21L0 44L-15 21Z', gold);
  art('M0 21L8 24L0 37L-8 24Z', edge);
  for (let i = 0; i < 3; i++) {
    const f = (i / 3 + t * 1.49) % 1;
    shine(3 * Math.sin(t + i), 41 + 17 * f, (1 - f) * 4, c);
  }
  g.save();
  g.translate(58, 12 + Math.sin(t * 3.7) * 8);
  g.rotate(0.57 + Math.sin(t * 3.1) * 0.12 - p * 0.53);
  line(edge, 5, 0, 21, 0, -39);
  line(gold, 2.5, 0, 21, 0, -42);
  plate('M0 -12Q-24 -37 -6 -65L-2 -46L1 -58L10 -76Q23 -59 9 -45L14 -49Q15 -28 0 -12Z', pearl);
  art('M0 -12L7 -61L-3 -34Z', rose);
  plate('M0 40L-6 29L0 13L6 29Z', gold);
  g.restore();
}
const paints = { spool: brassjaw, shutter: beacon, inkwake: scribe };
const colors = { spool: '#ff9345', shutter: ice, inkwake: rose };
export function drawDispatchBoss(e) {
  const t = state.time;
  const charge = e.move === 'stride' || e.move === 'wake' ? 0 : sat(1 - (e.until - t));
  const stun = e.move === 'stagger' ? sat((e.until - t) * 5) : 0;
  const c = e.hit > 0.1 ? pearl : stun ? teal : e.hp < e.max / 2 ? '#ff5159' : colors[e.kind];
  const fall = e.move === 'wake' ? sat((e.until - t) / 1.2) : 0;
  g.save();
  g.translate(e.x, e.y);
  g.lineJoin = g.lineCap = 'round';
  shadow(e.r * 1.55);
  circle(0, 0, e.r + 2, 13, null, 0, c + '9c', 1.6);
  g.translate(0, 3 - 48 * fall * fall);
  g.rotate(stun * 0.17);
  paints[e.kind](e, t, charge, stun, c);
  g.restore();
}

function fixture(id, c) {
  if (id === 'spool') {
    plate('M-30 1L-24 -27L24 -27L30 1L0 10Z', brass);
    g.translate(0, -24);
    g.scale(0.59, 0.59);
    spoolWheel(state.time * 0.3);
    line(edge, 8, 0, 0, 26, -26);
    line(gold, 4, 0, 0, 26, -26);
    bolt(c);
    gem(26, -26, 7, brass);
  } else if (id === 'shutter') {
    plate('M-24 -1L0 -46L24 -1L0 9Z', grape);
    plate('M0 -64L17 -32L0 -8L-17 -32Z', ice);
    art('M0 -54L10 -31L0 -18L-10 -31Z', deep);
    gem(0, -33, 5, pearl);
    for (const side of sides) line(gold, 3, side * 21, -31, side * 24, -2);
  } else {
    plate('M-29 -23L-20 -36L21 -36L29 -23L23 4L-23 4Z', grape);
    g.rotate(-0.1);
    plate('M-24 -40L25 -40L25 -11L-24 -11Z', pearl);
    plate('M-24 -40L25 -40L0 -20Z', '#e5bd80');
    gem(1, -22, 8, '#ed496c');
    shine(0, -23, 3, pearl);
  }
}
const sites = Object.values(dispatchSites);
export function drawDispatchSites() {
  for (const p of sites) {
    if (!inView(p.x, p.y, 310)) continue;
    g.save();
    g.translate(p.x, p.y - terrainZ(p.x, p.y));
    g.lineJoin = 'round';
    const c = colors[p.id],
      t = state.time;
    const active = dispatch.id === p.id;
    if (active || Math.hypot(player.x - p.x, player.y - p.y) < 54) g.globalAlpha = 0.24;
    shadow(48);
    circle(0, 1, 40, 15, '#392841', 0, edge, 3);
    circle(0, -3, 39, 14, deep, 0, c, 1.3);
    for (let i = 0; i < 10; i++) {
      const a = t * 0.56 + (tau * i) / 10;
      shine(45 * Math.cos(a), -1 + 16 * Math.sin(a), 1.9, c);
    }
    light(g, 0, -27, 61, c + '66');
    if (!active) {
      g.save();
      fixture(p.id, c);
      g.restore();
      const y = p.id === 'shutter' ? -86 : -67;
      g.translate(0, y + 4 * Math.cos(t * 3));
      plate('M-10 -8L0 -14L10 -8L8 4L0 11L-8 4Z', deep, 2, gold);
      line(c, 3, -5, -4, 5, 3);
      line(c, 3, 5, -4, -5, 3);
    }
    g.restore();
  }
}
