// What the two fights in the Matriarch's den share: who counts as a fighter, how strong that makes it, how a bear moves.
// The den only counts fighters on the ice. A late join preserves HP fractions, a death never lowers difficulty.
import { MATRIARCH_DEN as den } from '../core/constants.js';
import { alivePlayers, scaleFor } from '../core/party.js';
import { simRng } from '../core/seed.js';
import { player } from '../core/state.js';
import { ahead } from './predict.js';
import { denRecovery } from './reckoning.js';

const roster = new Map();
let factor = 1;
export function openDen() {
  roster.clear();
  factor = 1;
  return recruit();
}
function recruit() {
  for (const s of alivePlayers()) {
    const p = s.avatar;
    if (Math.hypot(p.x - den.x, p.y - den.y) <= den.r + 45 && !roster.has(s.id))
      roster.set(s.id, Math.max(1, Math.min(75, p.level || 1)));
  }
  const n = Math.max(1, roster.size);
  let bonus = 0;
  for (const level of roster.values()) bonus += (level - 1) * 0.04;
  factor = Math.max(factor, scaleFor(n) * (1 + bonus / n));
  return factor;
}
export function adjustDen(mobs) {
  const old = factor,
    next = recruit();
  if (old === next) return;
  for (const m of mobs)
    if (m && m.hp > 0) {
      const ratio = m.hp / m.max;
      m.max = Math.round((m.max * next) / old);
      m.hp = ratio * m.max;
    }
}
export function denSize() {
  return Math.max(1, roster.size);
}
// Bias the openings towards predicted motion without leading a fast runner halfway around the circle.
export function gapLine(e, p, seconds) {
  const q = ahead(p, seconds, den);
  const a = Math.atan2(p.y - e.y, p.x - e.x);
  const off = Math.atan2(q.y - e.y, q.x - e.x) - a;
  return a + Math.max(-0.39, Math.min(0.39, Math.atan2(Math.sin(off), Math.cos(off))));
}
export function firstSide() {
  return simRng() < 0.5 ? -1 : 1;
}
export const denFactor = () => factor;
// Nobody near the ice for three seconds: the fight starts over.
let alone = 0;
export function deserted(dt) {
  const someone = alivePlayers().some((s) => Math.hypot(s.avatar.x - den.x, s.avatar.y - den.y) < den.r + 260);
  alone = someone ? 0 : alone + dt;
  if (alone <= 3) return false;
  alone = 0;
  return true;
}
// Blows are meant for up to 150 health and grow with whoever has more.
export const bulk = () => Math.max(1, player.max / 150);
export function act(e, name, seconds) {
  if (name === 'walk') denRecovery(e);
  e.act = name;
  e.actT = 0;
  e.actFor = seconds;
}
export function keepInArena(e, margin) {
  const d = Math.hypot(e.x - den.x, e.y - den.y),
    max = den.r - margin;
  if (d <= max) return false;
  e.x = den.x + ((e.x - den.x) / d) * max;
  e.y = den.y + ((e.y - den.y) / d) * max;
  return true;
}
// Moves towards a point; returns true on arrival.
export function walk(e, x, y, speed, dt) {
  const d = Math.hypot(x - e.x, y - e.y),
    step = speed * (e.slow > 0 ? 0.65 : 1) * dt;
  if (d <= step) return true;
  e.x += ((x - e.x) / d) * step;
  e.y += ((y - e.y) / d) * step;
  e.anim += step * 0.06;
  return false;
}
