// Read the current hero's record without importing combat, quests or the levelling system.
import { newProgress } from './progress.js';
import { curSlot } from './state.js';

// Before there is a slot: an empty record. Frozen with everything in it, so that writing to it fails at once instead of getting
// lost.
let nobody;
const frozen = (o) => {
  for (const v of Object.values(o)) if (v && typeof v === 'object') frozen(v);
  return Object.freeze(o);
};
export function progress() {
  return curSlot?.progress || (nobody ??= frozen(newProgress()));
}
