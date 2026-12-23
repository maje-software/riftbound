// Healing and shields of every class: potions, leech, talents and regeneration all heal through receiveHealing().
import { closeEnough } from '../combat/altitude.js';
import { burst } from '../core/events.js';
import { player, slots, state } from '../core/state.js';
import { RATES } from './buffs.js';

// Near enough, and with a clear line between them, for a heal to pass from one to the other.
export const linked = (from, to, radius = 610) => from === to || closeEnough(from, to, radius, 'heal');
// Does a hemomancer's Vital Surge reach this player?
export function eclipseActive(recipient = player) {
  return slots.some((s) => !s.sim.dead && s.crimson?.eclipse > state.time && linked(s.avatar, recipient, RATES.eclipseReach));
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
// How much more a heal does to somebody within reach of a Vital Surge.
export const surge = (p) => (eclipseActive(p) ? RATES.eclipseHeals : 1);
// Hemorrhagic Bonds pass a share of every heal on: each(other, share, bond's owner) for everybody bound to p.
export function eachBond(p, each) {
  for (const s of slots) {
    const link = s.crimson?.bond;
    if (s.sim.dead || !(link?.end > state.time)) continue;
    const other = link.p === p ? link.q : link.q === p ? link.p : null;
    if (other && other.hp > 0 && linked(p, other)) each(other, link.share, s);
  }
}
// Every heal of the current player goes through here, so all of them profit from a Vital Surge and a live Bond. Returns what
// was really restored: nothing for somebody who is down.
export function receiveHealing(value) {
  const actual = Math.min(Math.max(0, player.max - player.hp), value * surge(player));
  if (!(actual > 0) || player.hp <= 0) return 0;
  player.hp += actual;
  eachBond(player, (other, share) => (other.hp = Math.min(other.max, other.hp + actual * share)));
  return actual;
}
