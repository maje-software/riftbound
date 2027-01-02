// Deliver a finished Kestrel Bell weapon to the current smith without consuming a pattern on failure.
import { bag, player, state } from '../core/state.js';
import { BAG_LIMIT } from '../core/validation.js';
import { NET } from '../core/session.js';
import { grantPattern } from './gear.js';
import { kestrelWeapon } from './kestrelPlans.js';

export { kestrelWeapon };

export function grantKestrelWeapon() {
  if (NET.role === 'guest' || state.dead || state.downed || player.hp <= 0 || bag.length >= BAG_LIMIT) return false;
  const item = kestrelWeapon(player.classId);
  if (!item) return false;
  return grantPattern(item, item.rarity);
}
