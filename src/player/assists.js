// Recent participation in ordinary kills. Host-only history, never part of a save or a creature snapshot.
import { participants } from '../core/party.js';
import { curSlot, player, slots, state } from '../core/state.js';

const attackers = new WeakMap();
const helpers = new WeakMap();
const windowSeconds = 10;

function record(history, target) {
  let times = history.get(target);
  if (!times) history.set(target, (times = new WeakMap()));
  times.set(curSlot, state.time);
}
function recent(times, slot) {
  const age = state.time - times?.get(slot);
  return age >= 0 && age < windowSeconds;
}

// Dealing damage, controlling a foe or drawing its locked attack all count, including a successful dodge.
export function engageEnemy(enemy) {
  if (slots.length > 1 && enemy.hp > 0 && !enemy.practice) record(attackers, enemy);
}
export function supportAlly(ally) {
  if (slots.length > 1 && ally !== player) record(helpers, ally);
}
export function assistsFor(enemy) {
  const hits = attackers.get(enemy);
  attackers.delete(enemy);
  if (slots.length < 2) return [];
  const nearby = participants(enemy).filter((s) => s.avatar.originLocked && s.avatar.hp > 0);
  const direct = nearby.filter((s) => s === curSlot || recent(hits, s));
  // A heal can help several attacks in a pack. Never chain credit through another support player.
  return nearby.filter(
    (s) => s !== curSlot && (direct.includes(s) || direct.some((ally) => recent(helpers.get(ally.avatar), s))),
  );
}
