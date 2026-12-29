// Warning shapes on the ground that hit a moment later: circles, rings, cones, lines, sweeping beams, waves. Used by elite
// enemies (enemies/elites.js) and the Cleansing Maw (encounters/maw.js). Drawn by render/shapes.js.
import { withinGate, nearBlade } from './encirclement.js';
import { leaps } from '../world/air.js';
import { canReach } from './altitude.js';
import { advanceMark, alreadyHit, groundWave, hitOnce, spawnHazard } from './hazards.js';
import { forEachHittable } from '../core/party.js';
import { player } from '../core/state.js';
import { unreachable } from '../player/flight.js';
import { hurtPlayer } from '../player/damage.js';

// Every shape: { kind, x, y, delay (seconds of warning), damage, share (of the victim's full health, on top), label, color }
//   circle  r                       a disc                       · donut r0, r      everything between two circles
//   cone    a, w, r                 direction, half the angle    · line  a, len, half
//   beam    a, spin, len, half, lasts    a line that turns while it burns
//   wave    speed, width, until, gaps [angles], gap     a ring that runs outwards; gap = half the size of an opening
//   blades  count, radius, reach, spin, lasts           · gate  span, half, reach, offset, drift, gap, lasts
//   pool    r, lasts                burns whoever stands in it
// pierce: a dash does not save you from it. lowPulse: a jump does. owner: an enemy's eid; its shapes vanish with it.
// warns: whoever stands in it sees a personal warning just before it strikes (drawDanger in render/shapes.js).
// school: what lines, beams and waves are made of (the themes of render/spellfront.js; without one: void).
export const shapes = [];
const MAX = 260;
export function shape(o) {
  if (shapes.length < MAX) shapes.push(spawnHazard({ age: 0, delay: 1, damage: 0, share: 0, color: '#ffd27a', ...o }));
}
export const clearShapes = (test = () => true) => {
  for (let i = shapes.length - 1; i >= 0; i--) if (test(shapes[i])) shapes.splice(i, 1);
};
export const FLASH = 0.16, // how long a blow can hit
  AFTERGLOW = 0.3; // how long a shape stays to be seen after that
// Bound the entire sweep, including a moving wall at the far corner of its track.
export const sweepExtent = (s) =>
  s.kind === 'gate' ? Math.hypot(s.reach + s.half, s.span) : s.kind === 'blades' ? s.reach + s.radius : s.len + s.half;
const sweeps = (s) => s.kind === 'gate' || s.kind === 'blades';
export const shapeLife = (s) =>
  s.delay +
  (s.kind === 'wave'
    ? (s.until - (s.from || 0)) / s.speed
    : s.kind === 'beam' || s.kind === 'pool' || sweeps(s)
      ? s.lasts
      : FLASH) +
  AFTERGLOW;
export const waveRadius = (s) => (s.from || 0) + Math.max(0, s.age - s.delay) * s.speed;
export const beamAngle = (s, age = s.age) => s.a + s.spin * Math.max(0, age - s.delay);
const turn = (a) => Math.atan2(Math.sin(a), Math.cos(a));

// Is a circle of radius r at (x, y) inside the shape right now?
export function touches(s, x, y, r, age = s.age) {
  const dx = x - s.x,
    dy = y - s.y,
    d = Math.hypot(dx, dy);
  switch (s.kind) {
    case 'gate':
      return withinGate(s, dx, dy, r, age);
    case 'blades':
      return nearBlade(s, dx, dy, r, age);
    case 'circle':
    case 'pool':
      return d < s.r + r * 0.6;
    case 'donut':
      return d > s.r0 - r * 0.4 && d < s.r + r * 0.6;
    case 'cone':
      return d < s.r + r * 0.6 && (d < r * 1.5 || Math.abs(turn(Math.atan2(dy, dx) - s.a)) < s.w + (r * 0.5) / d);
    case 'line':
    case 'beam': {
      const a = s.kind === 'beam' ? beamAngle(s, age) : s.a,
        along = dx * Math.cos(a) + dy * Math.sin(a);
      return along > -r * 0.5 && along < s.len + r * 0.5 && Math.abs(dy * Math.cos(a) - dx * Math.sin(a)) < s.half + r * 0.6;
    }
    case 'wave': {
      if (Math.abs(d - waveRadius(s)) > s.width / 2 + r * 0.6) return false;
      const a = Math.atan2(dy, dx);
      return !(s.gaps || []).some((g) => Math.abs(turn(a - g)) < s.gap - (r * 0.35) / Math.max(40, d));
    }
  }
  return false;
}
// Can it hurt the current player where they stand now? The painted footprint, and whether the way there is open: a wave needs
// a floor it can follow, a line or beam a free sight, the rest the same level. The warning asks the same as the blow.
const reaches = (s) =>
  !(s.lowPulse && leaps(player)) &&
  touches(s, player.x, player.y, player.r) &&
  (s.kind === 'wave' ? groundWave(s, player) : canReach(s, player, s.kind === 'beam' || s.kind === 'line' ? 'spell' : 'area'));
// Runs on the host and, for their own player, on every guest.
export function tickShapes(dt) {
  for (let i = shapes.length - 1; i >= 0; i--) {
    const s = shapes[i];
    advanceMark(s, dt);
    if (s.age > shapeLife(s)) {
      shapes.splice(i, 1);
      continue;
    }
    const at = s.age - s.delay,
      lasting = sweeps(s) || s.kind === 'beam' || s.kind === 'pool' || s.kind === 'wave';
    if (at < 0 || (!lasting && at > FLASH) || (lasting && at > shapeLife(s) - s.delay - AFTERGLOW) || (!s.damage && !s.share))
      continue;
    forEachHittable(() => {
      if ((player.inv > 0 && !s.pierce) || !reaches(s)) return;
      if (s.kind !== 'beam' && s.kind !== 'pool' && !hitOnce(s)) return;
      if (s.pierce && player.inv > 0.3) return;
      hurtPlayer(
        s.damage + s.share * player.max,
        s.kind === 'pool' ? 0.45 : 0.6,
        s.shake ?? 9,
        s.label || s.kind || 'Ground impact',
      );
    });
  }
}

// The next blow that will land on the current player if they stay where they are, for a personal warning.
export function incomingShape() {
  if (player.hp <= 0 || unreachable()) return null;
  let warning = null;
  for (const s of shapes) {
    if (!s.warns || (s.reckoning && (s.age < 0 || alreadyHit(s))) || (!s.damage && !s.share)) continue;
    let left = s.delay - s.age;
    if (sweeps(s) || ((s.reckoning || s.emitter != null) && s.kind === 'beam')) {
      // Moving traps only count down over a hero whose current position the blade or wall will actually cross.
      const dx = player.x - s.x,
        dy = player.y - s.y,
        end = Math.min(0.85, left + s.lasts);
      if (left > 0.85 || end < 0 || Math.max(Math.abs(dx), Math.abs(dy)) > sweepExtent(s) + player.r) continue;
      for (left = Math.max(0, left); left <= end; left += 0.035)
        if (touches(s, player.x, player.y, player.r, s.age + left)) break;
      if (left > end || (warning && warning.left <= left) || !canReach(s, player, s.kind === 'beam' ? 'spell' : 'area')) continue;
      warning = { shape: s, left };
      continue;
    }
    if (s.kind === 'wave') {
      if (!s.speed) continue;
      const from = s.from || 0,
        r = Math.hypot(player.x - s.x, player.y - s.y);
      if (r > (s.until || 0) || r < from) continue;
      left += (r - from) / s.speed;
    }
    if (left < 0 || left > 0.85 || (warning && warning.left <= left)) continue;
    if (reaches(s.kind === 'wave' ? { ...s, age: s.age + left } : s)) warning = { shape: s, left };
  }
  return warning;
}
