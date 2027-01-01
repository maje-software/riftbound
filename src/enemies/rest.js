// Which creatures rest. The world is far larger than anybody can see: whatever idles far from every player stands still, and
// whoever looks for creatures near somebody asks awake() instead of walking through all of them.
import { NET } from '../core/session.js';
import { slots } from '../core/state.js';
import { enemies } from '../world/map.js';

// Personal combat locks use the target chosen by the simulation. A null slot
// indicates a skirmish with an NPC. Unknown targets remain threats until resolved.
const opponents = new WeakMap();
export function trackOpponent(e, slot) {
  opponents.set(e, slot?.id ?? null);
}
export function threatens(e, slot) {
  if (e.ai?.swingPid != null) return e.ai.swingPid === slot.id;
  return !opponents.has(e) || opponents.get(e) === slot.id;
}

const RESTS = 2200; // both ways, from every living player
// A resting creature notes where it stands and how far the players may travel, all their steps added up, before one of them
// can be near it. A symbol, so that neither the network nor saves and snapshots see these notes.
const REST = Symbol('rest');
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
  const note = e[REST];
  // A move along a diagonal may keep x + y constant. A status can change without a move.
  if (note && travel <= note.until && note.x === e.x && note.y === e.y &&
      e.hp > 0 && e.ai?.state === 'idle' && !e.poison && !(e.stun > 0)) return true;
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
    e[REST] = { x: e.x, y: e.y, until: travel + spare };
  }
  return true;
}
// Everything that does not rest, in the order of the list. It holds for one tick and is made anew when creatures come or go or
// when somebody jumps to another place. Between ticks, and for a guest (who only knows what is near), it is all of them.
let list = null,
  count = 0,
  last = null;
export function lookAround(indices) {
  if (NET.role === 'guest') return;
  look();
  list = [];
  for (let i = 0; i < enemies.length; i++) {
    if (rests(enemies[i])) continue;
    list.push(enemies[i]);
    if (indices) indices.push(i);
  }
  count = enemies.length;
  last = enemies[count - 1];
}
// Reuse the post-movement scan for AI. If a boss summons or removes units during the pass,
// continue at the next world index just like a live array iterator, including same-tick spawns.
const turns = [];
export function visitCreatures(visit) {
  turns.length = 0;
  lookAround(turns);
  const size = count, tail = last;
  for (const i of turns) {
    const e = enemies[i];
    if (!rests(e)) visit(e);
    if (enemies.length === size && enemies[size - 1] === tail && enemies[i] === e) continue;
    for (let j = i + 1; j < enemies.length; j++) if (!rests(enemies[j])) visit(enemies[j]);
    return;
  }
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
