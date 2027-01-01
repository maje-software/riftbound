// Host-only awards. Keep irreplaceable keepsakes in the hero’s journal, outside bag and trade slots.
import { curSlot, player, state } from '../core/state.js';
import { NET } from '../core/session.js';
import { burst, gameSfx, toast, uiChanged } from '../core/events.js';
import { hunts, tryHunt } from './hunts.js';

export function newHunts() {
  return { seed: crypto.getRandomValues(new Uint32Array(1))[0], counts: {}, found: {} };
}
export function recordHunt(source) {
  if (!source || NET.role === 'guest' || !player.originLocked || player.hp <= 0 || state.dead || state.downed) return;
  const h = (curSlot.progress.hunts ??= newHunts());
  if (!tryHunt(h, source)) return;
  const hunt = hunts[source];
  uiChanged('rareFind');
  gameSfx('questFind');
  burst(player.x, player.y - 24, hunt.item === 'whistle' ? '#92faff' : '#ffc04d', 18);
  toast(hunt.name.toUpperCase() + ' · QUESTS / RARE FINDS');
}

export function useHeirloom({ id }) {
  if (
    id !== 'whistle' ||
    NET.role === 'guest' ||
    !curSlot.progress.hunts?.found.whistle ||
    state.dead ||
    state.downed ||
    player.hp <= 0 ||
    player.packUntil > state.time
  )
    return;
  if (player.voyage || player.alt > 0 || player.rising || player.dive || player.fallT || player.shaftUntil)
    return toast('CALL THE PACK ON LAND');
  player.packUntil = state.time + 6;
  gameSfx('splitWhistle');
}
