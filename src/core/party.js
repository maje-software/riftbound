// Which player does this concern: nearest/alive/hittable players, fight participants, party scaling.
import { PARTICIPANT_RANGE } from './constants.js';
import { simRng } from './seed.js';
import { asPlayer, localSlot, slotById, slots } from './state.js';
import { dungeonInside } from '../encounters/dungeon.js';

export function alivePlayers() {
  return slots.filter((s) => !s.sim.dead);
}
// Players whose hits this machine decides: everyone except network players (their own client decides).
export function hittablePlayers() {
  return slots.filter((s) => !s.sim.dead && !s.remote);
}
export function forEachHittable(fn) {
  for (const s of hittablePlayers()) asPlayer(s, fn);
}
// Runs fn as every living player in turn (area hazards: each player checks whether it was hit).
function forEachAlive(fn) {
  for (const s of alivePlayers()) asPlayer(s, fn);
}
export function everyoneDown() {
  return slots.every((s) => s.sim.dead);
}
// Nearest living player to a point/entity. With one player this is always that player.
export function nearestAlive(o) {
  const matching = alivePlayers().filter((s) => !o || dungeonInside(s.avatar.x, s.avatar.y) === dungeonInside(o.x, o.y));
  const a = matching.length ? matching : alivePlayers();
  if (a.length <= 1 || !o) return a[0] || localSlot;
  let best = a[0],
    bd = Infinity;
  for (const s of a) {
    const d = Math.hypot(s.avatar.x - o.x, s.avatar.y - o.y);
    if (d < bd) {
      bd = d;
      best = s;
    }
  }
  return best;
}
// A random living player matching filter (no random draw when there is only one, so solo stays identical).
export function pickAlive(filter = () => true) {
  const a = alivePlayers().filter(filter);
  return a.length <= 1 ? a[0] : a[Math.floor(simRng() * a.length)];
}
function participants(center) {
  const a = alivePlayers();
  if (!center || a.length <= 1) return a;
  return a.filter((s) => Math.hypot(s.avatar.x - center.x, s.avatar.y - center.y) < PARTICIPANT_RANGE);
}
// Co-op scaling for boss and arena health: x1 solo, x1.75 for two players, x2.5 for three...
export function partyScale(center) {
  return 1 + 0.75 * (Math.max(1, participants(center).length) - 1);
}
export function forEachParticipant(center, fn) {
  for (const s of participants(center)) asPlayer(s, fn);
}
// For enemies that act on the nearest living player: fn runs as that player.
export function asNearest(fn) {
  return (e, dt) => asPlayer(nearestAlive(e), () => fn(e, dt));
}
export function ownerOf(o) {
  return (o && o.pid !== undefined && slotById(o.pid)) || localSlot;
}
