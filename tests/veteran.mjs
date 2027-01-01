// Opt in on the authority for scenarios exercising a complete pre-training kit at the original stats.
import { localSlot } from '../src/core/state.js';
import { NET } from '../src/core/session.js';

export function veteranKit(slot = localSlot) {
  if (NET.role === 'guest' || !slot.avatar.originLocked) throw Error('Stage the veteran on the authority after origin choice');
  delete slot.progress.training;
  if (slot.remote) slot.privDirty = true;
}
