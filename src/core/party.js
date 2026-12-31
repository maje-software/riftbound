// Which player does this concern: nearest/alive/hittable players, fight participants, party scaling.
import { spaceDistance } from '../combat/altitude.js';
import { PARTICIPANT_RANGE, pocketAt } from './constants.js';
import { simRng } from './seed.js';
import { NET } from './session.js';
import { asPlayer, localSlot, slotById, slots } from './state.js';

// Only a reserved network seat waits for character selection. Local and simulated heroes can play immediately.
export const choosingHero = (s) => s.peer != null && !s.avatar.originLocked;
const alive = (s) => !s.sim.dead && !choosingHero(s);
export function alivePlayers() {
  return slots.filter(alive);
}
// Players whose hits this machine decides: everyone except network players (their own client decides).
export function forEachHittable(fn) {
  for (const s of slots) if (!s.sim.dead && !s.remote) asPlayer(s, fn);
}
export function everyoneDown() {
  return !slots.some(alive);
}
// Nearest living player to a point/entity. With one player this is always that player.
export function nearestAlive(o) {
  if (slots.length === 1) return slots[0].sim.dead ? localSlot : slots[0];
  const room = o && pocketAt(o.x, o.y);
  let best, distance;
  let matched = false;
  for (const s of slots) {
    if (!alive(s)) continue;
    if (!o) return s;
    const here = pocketAt(s.avatar.x, s.avatar.y) === room;
    if (matched && !here) continue;
    if (!best || (here && !matched)) {
      best = s;
      matched = here;
      distance = undefined;
      continue;
    }
    distance ??= spaceDistance(best.avatar, o);
    const d = spaceDistance(s.avatar, o);
    if (d < distance) {
      distance = d;
      best = s;
    }
  }
  return best || localSlot;
}
// A random living player matching filter (no random draw when there is only one, so solo stays identical).
export function pickAlive(filter = () => true) {
  const a = alivePlayers().filter(filter);
  return a.length <= 1 ? a[0] : a[Math.floor(simRng() * a.length)];
}
export function participants(center) {
  const a = alivePlayers();
  // A lone survivor or a host whose guests left is still in a co-op world.
  if (!center || (NET.role === 'solo' && slots.length === 1)) return a;
  const room = pocketAt(center.x, center.y);
  return a.filter(({ avatar }) => pocketAt(avatar.x, avatar.y) === room && spaceDistance(avatar, center) < PARTICIPANT_RANGE);
}
// For joins() in encounters/fights.js: whoever is in this instance, or within range of a place in the open world.
export const roomOf = (s) => pocketAt(s.avatar.x, s.avatar.y);
export const inRoom = (room) => (s) => roomOf(s) === room;
export const around =
  (place, range = 1400) =>
  (s) => {
    const at = place();
    return !!at && !roomOf(s) && Math.hypot(s.avatar.x - at.x, s.avatar.y - at.y) < range;
  };
// While everybody alive is in some instance the open world stands still (core/update.js).
export const anyoneOutside = () => slots.some((s) => alive(s) && !roomOf(s));
// How strong the opponents at a place should be: the highest level among the living players near it, or the host's.
export function levelNear(o, range = 1400) {
  const room = pocketAt(o.x, o.y);
  let level = 0;
  for (const s of slots)
    if (alive(s) && s.avatar.level > level && roomOf(s) === room && Math.hypot(s.avatar.x - o.x, s.avatar.y - o.y) < range)
      level = s.avatar.level;
  return level || slots[0].avatar.level;
}
// Everybody inside is paid when the boss of an instance falls, the fallen too.
export function forEachInside(room, fn) {
  for (const s of slots) if (!choosingHero(s) && roomOf(s) === room) asPlayer(s, fn);
}
// Co-op scaling for boss and arena health: x1 solo, x1.75 for two players, x2.5 for three...
export const scaleFor = (players) => 1 + 0.75 * (Math.max(1, players) - 1);
export const partyScale = (center) => scaleFor(participants(center).length);
export function forEachParticipant(center, fn) {
  for (const s of participants(center)) asPlayer(s, fn);
}
// For enemies that act on the nearest living player: fn runs as that player.
export function asNearest(fn) {
  return (e, dt) => asPlayer(nearestAlive(e), () => fn(e, dt));
}
export function ownerOf(o) {
  // Only untagged effects belong to the local player. An explicit owner can be offline.
  return o?.pid === undefined ? localSlot : slotById(o.pid);
}
