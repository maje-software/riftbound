// Directional spray, splinters and short-lived stains from the same hit event on every client.
import { hash2, seeded } from '../core/math.js';
import { state } from '../core/state.js';
import { frontSettings } from '../save/settings.js';
import { ctx as g, renderQuality } from './canvas.js';
import { line, oval } from './horses.js';
import { outline } from './outlines.js';

const blood = { sound: 'rend-flesh', dark: '#540f27', wet: '#af1030', bright: '#e72538', glint: '#ff9a7d' },
  ichor = { sound: 'rend-ichor', dark: '#341437', wet: '#80156a', bright: '#e04dcb', glint: '#ffcbd5' },
  bone = { sound: 'rend-bone', solid: true, dark: '#4d3840', bright: '#ccae84', glint: '#fff5ce' },
  crystal = { sound: 'rend-shard', solid: true, dark: '#2e2559', bright: '#7f79ec', glint: '#a4fffc' };
const living = new Set([
  'bandit',
  'brute',
  'rareBrute',
  'archer',
  'cityPatrol',
  'soldier',
  'company',
  'resident',
  'dogmonkey',
  'ramSentinel',
  'stalker',
  'rareStalker',
  'ashStalker',
  'moorStalker',
  'mossStalker',
  'prairieProwler',
  'duneProwler',
  'lynxProwler',
]);
// Leave spirits, practice targets, scenery and encounters with their own death art to their existing effects.
function material(kind) {
  if (living.has(kind)) return blood;
  if (kind === 'demon' || kind === 'demonArcher' || kind === 'caveCrawler') return ichor;
  if (kind === 'skeletonArcher' || kind === 'boneguard') return bone;
  if (kind === 'crystalGolem') return crystal;
}

const sprays = [];
export function clearGore() {
  sprays.length = 0;
}
export function stepGore() {
  if (!frontSettings.gore) return clearGore();
  for (let i = sprays.length - 1; i >= 0; i--) {
    const age = state.time - sprays[i].at;
    if (age > sprays[i].life || age < -0.25) sprays.splice(i, 1);
  }
}
export function spill({ kind, weapon, x, hitY, angle, crit, fallen }, z) {
  if (!frontSettings.gore) return;
  const paint = material(kind);
  // The settlement already knows whether the killing blow set the body alight.
  if (!paint || (fallen && kind === 'resident')) return;
  const y = hitY - z + 7,
    at = state.time;
  // A volley or rapid damage ticks should not paint a wall of droplets.
  if (!fallen && !crit && sprays.some((s) => at - s.at < 0.12 && Math.abs(x - s.x) < 16 && Math.abs(y - s.y) < 14)) return;
  // Round to the precision of the replicated event. No draws from the simulation's random stream.
  const random = seeded(hash2(Math.round(x * 100), Math.round(hitY * 100) + Math.round(angle * 100)) * 4294967296),
    low = renderQuality < 0.8,
    crush = weapon === 'hammer' || weapon === 'staff',
    puncture = weapon === 'bow' || weapon === 'knives',
    count = Math.ceil((fallen ? 19 : crit ? 10 : 4) * (low ? 0.55 : 1)),
    scale = fallen ? 1 : crit ? 0.83 : 0.64,
    life = fallen ? 3.4 : crit ? 1.75 : 1,
    drops = [];
  for (let i = 0; i < count; i++) {
    const a = angle + (random() - 0.5) * (crush ? 4.5 : puncture ? 1.38 : 2.2) + (i % 5 === 4 ? Math.PI : 0),
      range = (21 + random() * 47) * scale,
      lift = (4 + random() * (crush ? 38 : 25)) * scale;
    drops.push({
      chunk: fallen && i < (low ? 2 : 4) ? i + 1 : 0,
      x: Math.cos(a) * range,
      y: Math.sin(a) * range * 0.57,
      lift,
      flight: 0.16 + lift * 0.012,
      r: 0.78 + random() * 2.28 * scale,
      tilt: Math.sin(2 * a) * 0.48,
    });
  }
  while (sprays.length >= (low ? 14 : 26)) sprays.shift();
  sprays.push({ x, y, at, life, fallen, paint, drops, crit, angle, kind, tilt: random() - 0.5 });
  if (fallen || crit) return paint.sound;
}

function fill(path, color) {
  g.fillStyle = color;
  g.fill(outline(path));
}
function pool(p) {
  fill('M-19 -2Q-22 -6 -7 -6Q2 -11 11 -6Q24 -6 18 0Q25 6 9 5Q4 10 -9 6Q-29 5 -19 -2Z', p.dark);
  fill('M-14 -2L-25 -6L-3 -4L0 -10L7 -4L29 -7L13 -1L26 6L10 3L14 9L0 4L-25 8L-9 3L-27 1Z', p.dark);
  fill('M-14 2Q-23 -5 -5 -4Q2 -9 10 -4Q20 -4 13 0Q21 4 5 3Q-4 8 -14 2Z', p.wet);
  fill('M-16 -2Q-11 -5 -4 -4L-10 -2ZM4 4L12 1L9 4Z', p.bright);
}
function shard(p) {
  fill('M-2 0L-0.7 -1L1.6 -0.5L1 1L-0.2 0.7Z', p.dark);
  fill('M-1.6 -0.1L-0.6 -0.8L1.3 -0.4L0.7 0.6Z', p.bright);
  fill('M-1.6 -0.1L-0.6 -0.8L1.3 -0.4Z', p.glint);
}
function drop(p) {
  fill('M-2.8 0.3Q-0.5 -1 0 -1C1.3 -1 1.3 1 0 1Q-0.5 1 -2.8 0.3Z', p.dark);
  fill('M-2.2 0.2Q0 -1.45 0.7 -0.1Q0.7 0.9 -2.2 0.2Z', p.bright);
  fill('M-0.8 -0.25Q0.2 -0.8 0.44 -0.18Z', p.glint);
}
// Each drop changes layers exactly when it lands. Stains sit underneath enemies, swing warnings and loot.
export function drawGore(inView, ground) {
  if (!frontSettings.gore) return;
  for (const s of sprays) {
    const age = state.time - s.at;
    if (age < 0 || age >= s.life || (!ground && age > 0.92) || !inView(s.x, s.y, 90)) continue;
    const p = s.paint;
    g.save();
    g.translate(s.x, s.y);
    g.globalAlpha *= ground ? 0.81 * Math.min(1, (s.life - age) * 1.6) : 1;
    if (ground && s.fallen && !p.solid) {
      const growth = 1 - Math.max(0, 1 - age * 1.55) ** 3;
      g.save();
      g.rotate(s.tilt * 0.42);
      g.scale(growth, growth);
      pool(p);
      g.restore();
    }
    if (!ground && !p.solid && age < 0.24 && (s.crit || s.fallen)) surge(s, age / 0.24);
    for (const d of s.drops) {
      if (d.chunk) {
        fragment(s, d, ground, age);
        continue;
      }
      const landed = age >= d.flight;
      if (landed !== ground) continue;
      const t = ground ? 1 : age / d.flight;
      if (ground && !p.solid) {
        const r = d.r * (1.4 + 0.7 * Math.max(0, 1 - (age - d.flight) * 12));
        if (r > 3.45) line(p.dark, r * 0.75, [d.x * 0.75, d.y * 0.75], [d.x, d.y]);
        oval(d.x, d.y, r, r * 0.48, p.dark, d.tilt);
        if (r > 2) oval(d.x, d.y - 0.35, r * 0.75, r * 0.32, p.wet, d.tilt);
        continue;
      }
      g.save();
      g.translate(d.x * t, d.y * t - (1 - t) * (19 + 4 * d.lift * t));
      if (p.solid) {
        g.rotate(d.r + t * 9);
        g.scale(d.r, d.r);
        shard(p);
      } else {
        g.rotate(Math.atan2(d.y + 19 + 4 * d.lift * (2 * t - 1), d.x));
        g.scale(d.r * (1 + 2 * (1 - t) ** 2), d.r);
        drop(p);
      }
      g.restore();
    }
    g.restore();
  }
}

// Wider at the wound, tapering to individual jets. The last part of the spray breaks away from the cut.
function surge(s, t) {
  const p = s.paint;
  g.save();
  g.translate(0, -19);
  g.rotate(s.angle);
  g.scale((s.fallen ? 1 : 0.71) * Math.sin(Math.PI * Math.min(0.5, t * 1.8)), 1 - t);
  g.translate(t * 19, 0);
  g.globalAlpha *= 1 - t * t;
  fill('M-5 1Q6 -11 20 -16L13 -8L31 -13L25 -6Q40 -7 55 1L28 0L42 9L24 5L28 16L9 7Z', p.dark);
  fill('M0 0L16 -12L12 -5L26 -9L20 -3Q32 -6 49 0L20 -2L31 5L17 2L22 9Z', p.bright);
  fill('M4 -2Q10 -4 19 -4L11 -2Z M20 -5L27 -4L24 -3Z', p.glint);
  g.restore();
}
function skull() {
  fill('M-6 2Q-9 -7 0 -7Q9 -6 6 3L4 4L4 7L-3 7L-4 4Z', bone.dark);
  fill('M-5 1Q-6 -6 0 -6Q7 -5 5 2L3 3L3 6H1V4H0V6H-2V3Z', bone.bright);
  fill('M-5 -1Q-5 -6 1 -5L4 -3L0 -4L2 -1L-1 -3Z', bone.glint);
  fill('M-4 -1L0 1Q-3 4 -4 -1ZM1 1L5 -1Q4 4 1 1ZM-1 4L0 1L1 4Z', bone.dark);
}
function fragmentArt(p, i, kind) {
  if (p === bone) {
    if (i === 1) return skull();
    fill('M-5 -2Q-8 -5 -10 -2L-9 0Q-11 4 -6 3L-5 2L5 2Q9 5 10 2L9 0Q11 -5 5 -2Z', bone.dark);
    fill('M-5 -1L-7 -2L-8 -1L-7 0L-8 2L-5 1L5 1L8 2L7 0L8 -2L5 -1Z', bone.bright);
    fill('M-7 -2L-6 -1L5 -1L-6 0Z', bone.glint);
  } else if (p === crystal) {
    fill('M-5 6L-4 -5L1 -11L6 -3L4 8L1 10Z', crystal.dark);
    fill('M-4 5L-3 -4L1 -9L5 -2L3 7L1 8Z', crystal.bright);
    fill('M-3 -4L1 -9L2 3L1 8L0 -3ZM3 1L4 -3L2 -7Z', crystal.glint);
  } else if (i === 1 && (kind === 'demon' || kind === 'demonArcher')) {
    fill('M-8 3Q4 2 6 -11Q10 -1 1 8L-6 7Z', '#270f37');
    fill('M-6 4Q4 1 6 -8Q7 -2 1 6L-4 6Z', '#ee8667');
    fill('M3 1L6 -8L5 -1Z M-4 4L1 2L0 4Z', '#ffe9aa');
  } else {
    fill('M-8 -1L-4 -5L1 -4L5 -6L8 -1L6 3L0 5L-5 3Z', p.dark);
    fill('M-7 -1L-4 -4L1 -3L4 -5L6 -1L3 3L0 1L-4 2Z', p.wet);
    fill('M-6 -1L-4 -4L1 -2L-2 -2L-4 0Z M1 -1L4 -4L5 -1L3 -2L3 1Z', p.bright);
    fill('M-4 -3L-1 -2L-5 -1Z M3 -3L5 -2L2 -2Z', p.glint);
    if (i === 1 && p === blood) fill('M3 -1L9 -4L9 -6L12 -5L12 -2L9 -2L4 1Z', '#f2c697');
  }
}
// Solid shards rebound higher and farther than soft tissue. A skid ends exactly under the final piece.
function fragment(s, d, ground, age) {
  const p = s.paint,
    t = Math.min(1, age / d.flight);
  const bounce = Math.min(1, Math.max(0, (age - d.flight) / (p.solid ? 0.21 : 0.115)));
  const slide = (p.solid ? 0.16 : 0.08) * bounce,
    x = d.x * (t + slide),
    y = d.y * (t + slide);
  const shadow = (1 - t) * (19 + 4 * d.lift * t) + bounce * (1 - bounce) * (p.solid ? 39 : 14);
  const size = d.chunk === 1 ? 1.07 : 0.48 + d.r * 0.13;
  if (ground) {
    if (!p.solid && bounce > 0) oval(d.x, d.y, 6 * size, 2.9 * size, p.wet, d.tilt);
    oval(x, y + 1, 7 * size, 3 * size, '#100e2592');
  }
  if (ground !== bounce >= 1) return;
  g.save();
  g.translate(x, y - shadow);
  g.rotate(d.tilt + t * 7 + bounce * 2);
  g.scale(size, size);
  fragmentArt(p, d.chunk, s.kind);
  g.restore();
}

// Local damage marks ride the actual body joint. Recovery clears them without replica or save data.
export function wounds(e) {
  if (!frontSettings.gore || !e.max || e.hp > e.max * 0.58) return;
  const p = material(e.kind);
  if (!p) return;
  const deep = e.hp < e.max * 0.26;
  g.save();
  g.rotate(-0.38);
  if (p.solid) {
    line(p.dark, 2.25, [-5, -4], [0, -1], [-2, 1], [2, 5]);
    line(p.glint, 0.93, [-5, -4], [0, -1], [-2, 1], [2, 5]);
    if (deep) line(p.glint, 0.78, [-1, 1], [3, 2], [6, -1]);
  } else {
    fill('M-7 -1L-1 -3L7 -1L3 1L1 5L0 1L-5 2Z', p.dark);
    fill('M-6 -1L1 -2L6 -1L0 0L-4 1Z', p.bright);
    if (deep) {
      fill('M-5 2L0 3L4 2L1 5L-2 4L-4 8Z', p.wet);
      oval(-4, 7 + ((state.time * 9 + e.x) % 4), 1.05, 1.8, p.bright);
    }
  }
  g.restore();
}
