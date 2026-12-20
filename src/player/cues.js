// The host broadcasts short presentation cues only on successful attacks, without storing animation clocks in a save.
import { emit } from '../core/events.js';
import { player, gear } from '../core/state.js';
import { weaponType } from './armory.js';

export function wielded() {
  return weaponType(gear.mainhand);
}
export function cue(slot, extra = {}) {
  const { classId, x, y, z, face: aim } = player;
  const name =
    slot === 0 ? (classId === 'ranger' ? 'draw' : 'swing') : slot === 5 ? 'legendary' : slot === 7 ? 'ultimate' : 'cast';
  emit({ type: 'sfx', name, x, y, z, slot, aim, classId, weapon: wielded(), ...extra });
}
