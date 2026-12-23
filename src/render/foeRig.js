// Shared footfalls, recovery, weapons and cloth for travelling combatants. Pose memory lives only in the renderer.
import { state } from '../core/state.js';
import { SWING } from '../enemies/soldiers.js';
import { ctx as g } from './canvas.js';
import { linear } from './gradients.js';
import { line, lines, oval, shape } from './horses.js';
import { outline } from './outlines.js';
import { beginFigure, part } from './parts.js';

export const ink = '#1a1427',
  ivory = '#fff2ce',
  gold = '#ffbe56';
const poses = new WeakMap();
const sat = (v) => Math.max(0, Math.min(1, v));
export const gradient = (x, y, dx, dy, ...colours) => linear(x, y, x + dx, y + dy, ...colours);
export function piece(d, fill, weight = 1.55, edge = ink) {
  // Static artwork only. All moving joints use the context transform, never animated path strings.
  const p = outline(d);
  g.fillStyle = fill;
  g.fill(p);
  if (weight) {
    g.strokeStyle = edge;
    g.lineWidth = weight;
    g.stroke(p);
  }
}
export function motion(e, look, target) {
  const now = state.time,
    dxSeed = Number.isFinite(e.seed) ? e.seed : Number.isFinite(e.phase) ? e.phase : (e.homeX ?? e.x) * 0.317 + e.y * 0.07;
  let p = poses.get(e);
  if (!p) {
    p = {
      x: e.x,
      y: e.y,
      t: now,
      phase: dxSeed,
      seed: dxSeed,
      walk: 0,
      sleep: e.roost ? 1 : 0,
      pitch: 0,
      slip: 0,
      facing: look < 0 ? -1 : 1,
    };
    poses.set(e, p);
  }
  const dt = now - p.t,
    dx = e.x - p.x,
    dy = e.y - p.y,
    step = Math.hypot(dx, dy);
  if (dt > 0.22 || dt < 0 || step > 60) {
    p.walk = 0;
    p.sleep = e.roost ? 1 : 0;
    p.pitch = p.slip = 0;
  } else {
    if (step > 0.02) p.phase += step * (e.kind === 'brute' ? 0.117 : 0.158);
    const k = 1 - Math.exp(-Math.max(0, dt) * 14);
    p.sleep += ((e.roost ? 1 : 0) - p.sleep) * (1 - Math.exp(-Math.max(0, dt) * (e.roost ? 4.4 : 12)));
    if (step > 0.02) p.pitch += (dy / step - p.pitch) * k;
    p.slip += (step > 0.02 ? (dx / step) * p.facing - p.slip : 0) * k;
    p.walk += (sat(step / (Math.max(0.005, dt) * 42)) - p.walk) * (1 - Math.exp(-Math.max(0, dt) * 18));
  }
  // Interpolated frames sometimes repeat the last position. Keep a patrol's direction between ticks.
  const facing = target && e.ai?.state !== 'combat' ? (step > 0.1 ? dx / step : 0) : look;
  if (Math.abs(facing) > 0.09) p.facing = Math.sign(facing);
  p.x = e.x;
  p.y = e.y;
  p.t = now;
  p.tide = now + p.seed;
  p.breath = Math.sin(p.tide * 3.1) * (1 - p.sleep) + Math.sin(p.tide * 1.86) * p.sleep;
  p.bob = p.breath * 0.72 + (1 - Math.cos(p.phase * 2)) * 1.1 * p.walk;
  p.stagger = sat((e.stun || 0) / 0.15);
  p.sway = Math.sin(p.phase - 0.61) * p.walk;
  p.turn = p.sway * 0.055 + p.walk * p.slip * 0.115 + p.stagger * (0.18 + 0.04 * Math.sin(now * 24));
  p.hit = sat((e.hit || 0) / 0.16);
  // Ordinary creatures deal contact damage. Use the victim's real invulnerability timer as their recovery.
  const reach = (e.r || 16) + (target?.r || 14);
  const d = target ? Math.hypot(e.x - target.x, e.y - target.y) : Infinity;
  const contact = target && (!e.ai || e.ai.state === 'combat') && d < reach + 15 && !e.roost && !(e.stun > 0);
  const oldWind = p.wind || 0;
  p.wind = contact ? sat(1 - (d - reach - 4) / 11) * sat(1 - (target.inv || 0) / 0.28) : 0;
  p.strike = contact && d < reach + 7 && target.inv <= 0.66 ? sat(((target.inv || 0) - 0.4) / 0.25) : 0;
  if (e.kind === 'soldier') {
    p.wind = e.cool > 0 ? sat(1 - e.cool / 0.3) : 0;
    p.strike = sat((e.swing || 0) / SWING);
  }
  // Pass through the arc from the final wind-up to the swing even on the contact frame.
  if (p.strike && oldWind && dt > 0) {
    p.wind = Math.max(0, oldWind - dt * 18);
    p.strike *= 1 - p.wind;
  }
  return p;
}

// Every figure on two legs begins with these.
export function boots(a, plate, trim) {
  beginFigure();
  const [left, right] = [-1, 1].map((side) => {
    const step = side * Math.sin(a.phase) * a.walk,
      lift = Math.max(0, side * Math.cos(a.phase)) * a.walk,
      x = side * (5 + 2 * a.wind) + step * 5,
      y = 11 - 5 * lift + step * (a.pitch || 0) * 3;
    return {
      ...{ x, y, tilt: -step * 0.32 * lift },
      points: [
        [side * 4, -3 - a.bob],
        [side * 4 + 2 + step * 3, 3 - 4 * lift],
        [x, y - 2],
      ],
    };
  });
  lines(ink, 7.7, left.points, right.points);
  line('#42334a', 4.6, ...left.points);
  line('#815345', 4.6, ...right.points);
  for (const { x, y, tilt } of [left, right]) {
    const fill = x === left.x ? '#35273d' : plate;
    g.save();
    g.translate(x, y);
    g.rotate(tilt);
    part('boot ' + fill + trim, () => {
      piece('M-3 -7L3 -8L3 -4Q8 -3 6 0L-3 0Z', fill, 1.25);
      line(trim, 1.4, [-2, -6], [2, -7]);
    });
    g.restore();
  }
}

export function longbow(a, draw, release, accent, horn) {
  const pull = sat(draw),
    kick = sat(release);
  const x = 14 + pull * 4 - kick * 2,
    y = -8 - pull * 3 - kick + (1 - pull) * 0.5 * a.breath;
  const nock = x - 6 - 15 * pull + 5 * kick;
  line(ink, 7, [5, -11], [10, -7], [x, y]);
  line('#9d6438', 4.3, [5, -11], [10, -7], [x, y]);
  // Bow hand projects forward, the other elbow goes behind the shoulder. The string follows its two tips.
  g.save();
  g.translate(x, y);
  const scale = 1 - pull * 0.12 + kick * 0.04;
  g.scale(1, scale);
  line(ivory, 1, [-7, -19], [nock - x, 0], [-7, 19]);
  part('bow ' + accent + horn, () => {
    piece('M-7 -19 Q-8 -15 -2 -13 Q5 -10 3 0 Q5 10 -2 13 Q-8 15 -7 19 L-4 16 Q8 13 6 0 Q8 -13 -4 -16Z', horn, 1.8);
    piece('M-6 -17 Q6 -11 5 -5 Q3 -12 -6 -14Z M-6 17 Q6 11 5 5 Q3 12 -6 14Z', accent, 0);
    oval(3, 0, 4, 4, ink);
    oval(3, -0.6, 3, 2.7, accent);
  });
  if (!kick) {
    g.translate(nock - x, 0);
    part('arrow ' + accent, () => {
      line(ink, 2.8, [0, 0], [33, 0]);
      line(ivory, 1.25, [0, 0], [33, 0]);
      shape(accent, [33, -3], [40, 0], [33, 3]);
      shape(accent, [0, 0], [-4, -3], [2, -3], [6, 0]);
    });
  }
  g.restore();
  const elbow = -6 - 8 * pull - 8 * kick;
  const hand = [nock - 14 * kick, y + 1];
  line(ink, 7, [-8, -10], [elbow, -4 - pull * 3], hand);
  line('#815442', 4, [-8, -10], [elbow, -4 - pull * 3], hand);
  oval(...hand, 3.7, 3.4, ink);
  oval(...hand, 2.4, 2.1, accent);
}

export function weapon(a, accent, axe) {
  const swing = a.strike,
    wind = a.wind;
  const x = 13 + 4 * swing - wind * 3,
    y = -5 - wind * 7 + swing * 3 + (a.sway || 0) * 1.9;
  line(ink, 8, [5, -12], [10, -5], [x, y]);
  line('#926351', 4, [5, -12], [10, -5], [x, y]);
  g.save();
  g.translate(x, y);
  g.rotate((axe ? 0.37 - 0.86 * wind + 1.48 * swing : 0.68 - 0.52 * wind + 1.17 * swing) + 0.08 * a.breath);
  if (swing > 0.12) {
    g.save();
    g.globalAlpha *= swing * 0.8;
    piece('M0 -25 Q-22 -25 -28 -1 Q-19 -20 0 -19Z', ivory, 0);
    g.restore();
  }
  part((axe ? 'axe ' : 'blade ') + accent, () => {
    line(ink, 5, [0, 7], [0, -18]);
    line('#b87741', 2.6, [0, 7], [0, -18]);
    if (axe) {
      piece(
        'M-7 -22L2 -24Q9 -18 14 -25Q22 -14 11 -7Q12 -14 3 -13L-6 -14L-4 -17Z',
        gradient(5, -23, 5, 16, '#f7d6b1', '#64769c', '#353146', '#a1b2b5'),
      );
      piece('M13 -23Q18 -15 12 -9Q15 -16 11 -21Z M-5 -21L0 -23L0 -20Z', ivory, 0);
      piece('M-2 -23L2 -24L4 -13L-2 -13Z', gradient(-3, -18, 7, 0, '#a3572e', accent, '#723e29'), 0.91);
      line(ink, 1, [0, -5], [2, -6]);
      line(ink, 1, [0, -10], [2, -11]);
      oval(0.6, -18, 1.22, 1.22, '#68302e');
      oval(0.2, -18.5, 0.56, 0.56, ivory);
    } else {
      piece('M-3 -7L-3 -21L0 -29L3 -21L3 -6Z', gradient(-3, -22, 3, 15, '#dffaea', '#6178a5', '#283251'));
      line(accent, 0.85, [-1, -20], [-1, -13]);
      piece('M0 -26L2 -20L2 -6L0 -6Z', '#f5ffff', 0);
      piece('M-7 -8L0 -6L7 -8L5 -3L-5 -3Z', accent, 1.2);
    }
    oval(0, 0, 4.4, 4.2, ink);
    oval(0, -0.6, 3.4, 2.9, accent);
  });
  g.restore();
}
