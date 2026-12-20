// Warning shapes on the ground that hit a moment later: circles, rings, cones, lines, sweeping beams, waves. Used by elite
// enemies (enemies/elites.js) and the Cleansing Maw (encounters/maw.js). Drawn by render/shapes.js.
import { jumpHeight } from '../world/air.js';
import { canReach } from './altitude.js';
import { groundWave, hitOnce, spawnHazard } from './hazards.js';
import { forEachHittable } from '../core/party.js';
import { player } from '../core/state.js';
import { hurtPlayer } from '../player/damage.js';

// Every shape: { kind, x, y, delay (seconds of warning), damage, share (of the victim's full health, on top), label, color }
//   circle  r                       a disc                       · donut r0, r      everything between two circles
//   cone    a, w, r                 direction, half the angle    · line  a, len, half
//   beam    a, spin, len, half, lasts    a line that turns while it burns
//   wave    speed, width, until, gaps [angles], gap     a ring that runs outwards; gap = half the size of an opening
//   pool    r, lasts                burns whoever stands in it
// pierce: a dash does not save you from it. owner: an enemy's eid; its shapes vanish with it.
export const shapes = [];
const MAX = 260;
export function shape(o) {
  if (shapes.length < MAX) shapes.push(spawnHazard({ age: 0, delay: 1, damage: 0, share: 0, color: '#ffd27a', ...o }));
}
export const clearShapes = (test = () => true) => {
  for (let i = shapes.length - 1; i >= 0; i--) if (test(shapes[i])) shapes.splice(i, 1);
};
const FLASH = 0.16; // how long a blow can hit
export const shapeLife = (s) =>
  s.delay +
  (s.kind === 'wave' ? (s.until - (s.from || 0)) / s.speed : s.kind === 'beam' || s.kind === 'pool' ? s.lasts : FLASH) +
  0.3;
export const waveRadius = (s) => (s.from || 0) + Math.max(0, s.age - s.delay) * s.speed;
export const beamAngle = (s) => s.a + s.spin * Math.max(0, s.age - s.delay);
const turn = (a) => Math.atan2(Math.sin(a), Math.cos(a));

// Is a circle of radius r at (x, y) inside the shape right now?
export function touches(s, x, y, r) {
  const dx = x - s.x,
    dy = y - s.y,
    d = Math.hypot(dx, dy);
  switch (s.kind) {
    case 'circle':
    case 'pool':
      return d < s.r + r * 0.6;
    case 'donut':
      return d > s.r0 - r * 0.4 && d < s.r + r * 0.6;
    case 'cone':
      return d < s.r + r * 0.6 && (d < r * 1.5 || Math.abs(turn(Math.atan2(dy, dx) - s.a)) < s.w + (r * 0.5) / d);
    case 'line':
    case 'beam': {
      const a = s.kind === 'beam' ? beamAngle(s) : s.a,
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
// Runs on the host and, for their own player, on every guest.
export function tickShapes(dt) {
  for (let i = shapes.length - 1; i >= 0; i--) {
    const s = shapes[i];
    s.age += dt;
    if (s.age > shapeLife(s)) {
      shapes.splice(i, 1);
      continue;
    }
    const at = s.age - s.delay,
      lasting = s.kind === 'beam' || s.kind === 'pool' || s.kind === 'wave';
    if (at < 0 || (!lasting && at > FLASH) || (lasting && at > shapeLife(s) - s.delay - 0.3) || (!s.damage && !s.share)) continue;
    forEachHittable(() => {
      if (s.lowPulse && jumpHeight(player) > 16) return;
      if ((player.inv > 0 && !s.pierce) || !touches(s, player.x, player.y, player.r)) return;
      // Keep the painted XY footprint intact. Test the supporting floor and cover before spending a hit.
      if (
        s.kind === 'wave'
          ? !groundWave(s, player)
          : !canReach(s, player, s.kind === 'beam' || s.kind === 'line' ? 'spell' : 'area')
      )
        return;
      if (s.kind !== 'beam' && s.kind !== 'pool' && !hitOnce(s)) return;
      if (s.pierce && player.inv > 0.3) return;
      hurtPlayer(s.damage + s.share * player.max, s.kind === 'pool' ? 0.45 : 0.6, s.shake ?? 9, s.label || s.kind || 'Ground impact');
    });
  }
}

// Use the exact raid footprint, including floor, beam and gap rules, for a personal warning.
export function incomingShape() {
  if (player.hp<=0 || player.alt>0.5) return null;
  let warning=null;
  for(const s of shapes){
    if (!(s.maw || s.tide === 'rift' || s.warren) || (!s.damage && !s.share)) continue;
    if (s.lowPulse && jumpHeight(player) > 16) continue;
    let left=s.delay-s.age;
    if(s.kind==='wave') {
      if(!s.speed) continue;
      const r=Math.hypot(player.x-s.x,player.y-s.y);
      if(r>(s.until||0) || r<(s.from||0)) continue;
      left+=(r-(s.from||0))/s.speed;
    }
    if(left<0 || left>0.85 || (warning&&warning.left<=left)) continue;
    const atImpact=s.kind==='wave'?{...s,age:s.age+left}:s;
    if(!touches(atImpact,player.x,player.y,player.r)) continue;
    if(s.kind==='wave' ? !groundWave(s,player) : !canReach(s,player,s.kind==='beam'||s.kind==='line'?'spell':'area')) continue;
    warning={shape:s,left};
  }
  return warning;
}
