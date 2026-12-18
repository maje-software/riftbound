// The den only counts fighters on the ice. A late join preserves HP fractions, a death never lowers difficulty.
import { MATRIARCH_DEN as den } from '../core/constants.js';
import { alivePlayers } from '../core/party.js';
import { simRng } from '../core/seed.js';
import { ahead } from './predict.js';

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
  factor = Math.max(factor, (1 + 0.75 * (n - 1)) * (1 + bonus / n));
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
