// Healing and shields of every class: potions, leech, talents and regeneration all heal through receiveHealing().
import { closeEnough } from '../combat/altitude.js';
import { burst } from '../core/events.js';
import { player, slots, state } from '../core/state.js';

// Near enough, and with a clear line between them, for a heal to pass from one to the other.
export const linked = (from, to, radius = 610) => from === to || closeEnough(from, to, radius, 'heal');
// Does a hemomancer's Vital Surge reach this player?
export function eclipseActive(recipient = player) {
  return slots.some((s) => !s.sim.dead && s.crimson?.eclipse > state.time && linked(s.avatar, recipient, 430));
}
// A shell takes the damage first. Returns what is left of it.
export function applyShell(p, damage) {
  if (p.shellEnd > state.time && p.shell > 0) {
    const soak = Math.min(p.shell, damage);
    p.shell -= soak;
    damage -= soak;
    if (soak > 0) burst(p.x, p.y, '#ff4273', 4);
  }
  return damage;
}
// Equipment, draughts and regeneration also benefit from Vital Surge and a live Bond.
export function receiveHealing(value) {
  const actual = Math.min(Math.max(0, player.max - player.hp), value * (eclipseActive() ? 1.45 : 1));
  player.hp += actual;
  if (!(actual > 0)) return;
  for (const s of slots) {
    if (s.sim.dead || !(s.crimson?.bond?.end > state.time)) continue;
    const link = s.crimson.bond;
    const other = link.p === player ? link.q : link.q === player ? link.p : null;
    if (other && other.hp > 0 && linked(player, other)) other.hp = Math.min(other.max, other.hp + actual * link.share);
  }
}
