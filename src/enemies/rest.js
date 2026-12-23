// Which creatures rest. The world is far larger than anybody can see: whatever idles far from every player stands still, and
// whoever looks for creatures near somebody asks awake() instead of walking through all of them.
import { NET } from '../core/session.js';
import { slots } from '../core/state.js';
import { enemies } from '../world/map.js';

const RESTS = 2200; // both ways, from every living player
// A resting creature notes where it stands and how far the players may travel, all their steps added up, before one of them
// can be near it. Symbols, so that neither the network nor saves and snapshots see these notes.
const UNTIL = Symbol('rests until'),
  AT = Symbol('rests at');
let travel = 0;
const seen = []; // the living players at the last look
function look() {
  let n = 0,
    step = 0;
  for (const slot of slots) {
    if (slot.sim.dead) continue;
    const { x, y } = slot.avatar,
      old = (seen[n++] ??= { slot: null, x: 0, y: 0 });
    // Somebody came, went, fell or got up: every note is out of date.
    step = Math.max(step, old.slot === slot ? Math.max(Math.abs(x - old.x), Math.abs(y - old.y)) : 1e7);
    old.slot = slot;
    old.x = x;
    old.y = y;
  }
  seen.length = n;
  travel += step;
}
// Far from everybody who is alive?
export function outOfSight(o) {
  for (const p of seen) if (Math.abs(p.x - o.x) < RESTS && Math.abs(p.y - o.y) < RESTS) return false;
  return true;
}
export function rests(e) {
  if (travel <= e[UNTIL] && e[AT] === e.x + e.y && e.hp > 0 && e.ai.state === 'idle') return true;
  if (
    !(e.hp > 0) ||
    e.ai?.state !== 'idle' ||
    e.restless ||
    e.kind === 'soldier' ||
    e.practice ||
    e.pulse ||
    e.nextPulse ||
    e.stun > 0 ||
    e.poison
  )
    return false;
  let spare = Infinity;
  for (const p of seen) spare = Math.min(spare, Math.max(Math.abs(p.x - e.x), Math.abs(p.y - e.y)) - RESTS);
  if (spare < 0) return false;
  if (seen.length) {
    e[UNTIL] = travel + spare;
    e[AT] = e.x + e.y;
  }
  return true;
}
// Everything that does not rest, in the order of the list. It holds for one tick and is made anew when creatures come or go or
// when somebody jumps to another place. Between ticks, and for a guest (who only knows what is near), it is all of them.
let list = null,
  count = 0,
  last = null;
export function lookAround() {
  if (NET.role === 'guest') return;
  look();
  list = enemies.filter((e) => !rests(e));
  count = enemies.length;
  last = enemies[count - 1];
}
export function forgetAwake() {
  list = null;
}
function outdated() {
  if (enemies.length !== count || enemies[count - 1] !== last) return true;
  let n = 0;
  for (const slot of slots) {
    if (slot.sim.dead) continue;
    const old = seen[n++];
    if (old?.slot !== slot || Math.abs(slot.avatar.x - old.x) > 300 || Math.abs(slot.avatar.y - old.y) > 300) return true;
  }
  return n !== seen.length;
}
export function awake() {
  if (!list) return enemies;
  if (outdated()) lookAround();
  return list;
}
