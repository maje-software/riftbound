// Emitters: how game logic asks for toasts, sounds, particles, shake and UI refreshes. And whom each of them concerns.
import { curSlot, inPlayer, slotById, slots } from './state.js';

// Muted while a guest runs its copy of the simulation: the host's events are the ones that count (net/guest.js).
export let emitMuted = false;
export const simEvents = [];
export function setEmitMuted(v) {
  return (emitMuted = v);
}
// Inside asPlayer() an event concerns that player (pid). What a fight reports without naming anybody goes to everybody who
// takes part in it (to): joins() in encounters/fights.js, or, for fights without one, whoever is near the creature `at`.
let fight = null,
  at = null;
export function reporting(f, creature, fn) {
  const before = fight,
    place = at;
  fight = f;
  at = creature;
  try {
    return fn();
  } finally {
    fight = before;
    at = place;
  }
}
export const inSight = (s, x, y) => Math.abs(x - s.avatar.x) < 1400 && Math.abs(y - s.avatar.y) < 1000;
function crowd() {
  if (slots.length < 2 || !(fight?.joins || at)) return undefined;
  return slots.filter((s) => (fight?.joins ? fight.joins(s) : inSight(s, at.x, at.y))).map((s) => s.id);
}
export function emit(e) {
  if (emitMuted) return;
  if (e.pid === undefined && curSlot) {
    e.pid = curSlot.id;
    if (!e.to && !inPlayer()) e.to = crowd();
  }
  simEvents.push(e);
}
// Only for the player concerned. (near: for whoever stands close to them as well.)
const PERSONAL = new Set(['toast', 'passage', 'shake', 'ui', 'death', 'respawn', 'voiceStop', 'dialogue']);
// Does this player see and hear it? Things with a place: whoever is near. pid 0: everybody.
export function eventVisibleTo(e, s) {
  if (e.type === 'burst') return inSight(s, e.x, e.y);
  if (e.type === 'damageNumber') return (!e.n.personal || e.pid === s.id) && inSight(s, e.n.x, e.n.y);
  if (e.type === 'bloodArc') return inSight(s, e.fx.x1, e.fx.y1);
  if (e.to) return e.to.includes(s.id);
  if (!e.pid || e.pid === s.id) return true;
  if (PERSONAL.has(e.type) && !e.near) return false;
  const o = slotById(e.pid);
  return !o || inSight(s, o.avatar.x, o.avatar.y);
}
export function setShake(v) {
  emit({ type: 'shake', v, mode: 'set' });
}
export function shakeAtLeast(v) {
  emit({ type: 'shake', v, mode: 'atLeast' });
}
// The ground trembles for everybody in the fight that is reporting.
export function quake(v) {
  emit({ type: 'shake', v, mode: 'atLeast', near: true, to: crowd() });
}
export function uiChanged(what) {
  emit({ type: 'ui', what });
}
export function addDamageNumber(n) {
  emit({ type: 'damageNumber', n });
}
// A line for the current player alone.
export function toast(text) {
  emit({ type: 'toast', text });
}
// A line for everybody in the fight that is reporting. Without one: for the current player and whoever is close by.
export function announce(text) {
  emit({ type: 'toast', text, near: true, to: crowd() });
}
export function burst(x, y, color, n = 8) {
  emit({ type: 'burst', x, y, color, n });
}
// A boss speaks to everybody in its fight: the words on screen and, with clip, the recorded line (audio/bossVoices.js).
export function bossSay(who, text, clip) {
  emit({ type: 'speech', who, text, clip, to: crowd() });
}
// A recorded line of Auralon's for everybody in the fight that is reporting (audio/audio.js).
export function natureSay(i) {
  emit({ type: 'natureVoice', i, to: crowd() });
}
// A sound near the current player.
export function gameSfx(name) {
  emit({ type: 'sfx', name });
}
// A sound that everybody in the fight that is reporting hears, once.
export function fightSfx(name) {
  emit({ type: 'sfx', name, to: crowd() });
}
