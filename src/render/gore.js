// Directional spray, splinters and short-lived stains from the same hit event on every client.
import { hash2, seeded } from '../core/math.js';
import { state } from '../core/state.js';
import { frontSettings } from '../save/settings.js';
import { ctx as g, renderQuality } from './canvas.js';
import { oval } from './horses.js';
import { outline } from './outlines.js';

const blood = { dark: '#540f27', wet: '#af1030', bright: '#e72538', glint: '#ff9a7d' },
  ichor = { dark: '#341437', wet: '#80156a', bright: '#e04dcb', glint: '#ffcbd5' },
  bone = { solid: true, dark: '#4d3840', bright: '#ccae84', glint: '#fff5ce' },
  crystal = { solid: true, dark: '#2e2559', bright: '#7f79ec', glint: '#a4fffc' };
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
export function spill({ kind, x, hitY, angle, crit, fallen }, z) {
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
    count = Math.ceil((fallen ? 13 : crit ? 8 : 4) * (low ? 0.55 : 1)),
    scale = fallen ? 1 : crit ? 0.83 : 0.64,
    life = fallen ? 3.4 : crit ? 1.75 : 1,
    drops = [];
  for (let i = 0; i < count; i++) {
    const a = angle + (random() - 0.5) * 2.2 + (i % 5 === 4 ? Math.PI : 0),
      range = (21 + random() * 47) * scale,
      lift = (4 + random() * 25) * scale;
    drops.push({
      x: Math.cos(a) * range,
      y: Math.sin(a) * range * 0.57,
      lift,
      flight: 0.16 + lift * 0.012,
      r: 0.78 + random() * 2.28 * scale,
      tilt: Math.sin(2 * a) * 0.48,
    });
  }
  while (sprays.length >= (low ? 14 : 26)) sprays.shift();
  sprays.push({ x, y, at, life, fallen, paint, drops, tilt: random() - 0.5 });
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
    if (age < 0 || age >= s.life || (!ground && age > 0.52) || !inView(s.x, s.y, 90)) continue;
    const p = s.paint;
    g.save();
    g.translate(s.x, s.y);
    g.globalAlpha = ground ? 0.68 * Math.min(1, (s.life - age) * 1.6) : 1;
    if (ground && s.fallen && !p.solid) {
      const growth = 1 - Math.max(0, 1 - age * 1.55) ** 3;
      g.save();
      g.rotate(s.tilt * 0.42);
      g.scale(growth, growth);
      pool(p);
      g.restore();
    }
    for (const d of s.drops) {
      const landed = age >= d.flight;
      if (landed !== ground) continue;
      const t = ground ? 1 : age / d.flight;
      if (ground && !p.solid) {
        const r = d.r * (1.4 + 0.7 * Math.max(0, 1 - (age - d.flight) * 12));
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
