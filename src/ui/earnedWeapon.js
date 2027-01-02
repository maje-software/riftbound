// The turn-in and the follow-up job are independent. Only offer an actual item the host has delivered.
import { kestrelWeapon } from '../items/kestrelPlans.js';
import { bag, gear, player, state } from '../core/state.js';
import { BAG_LIMIT } from '../core/validation.js';
import { queueAction } from '../core/actions.js';
import { equipmentSlot, gearChange, weaponLock } from '../items/loadout.js';
import { statLine } from '../items/attributes.js';
import { firstWeapon } from '../quests/journey.js';
import { itemArt } from './icons.js';

function fits(it, target) {
  if (state.dead || state.downed || !it?.equipSlot || !Object.hasOwn(gear, it.equipSlot)) return false;
  const id = player.classId;
  if ((it.order && it.order !== id) || (it.bound && it.bound !== id)) return false;
  const slot = equipmentSlot(id, gear, it, false, target);
  if (weaponLock(id, it, slot, gear)) return false;
  return bag.length < BAG_LIMIT || Object.keys(gearChange(slot, it)).filter((key) => gear[key]).length <= 1;
}
export const canEquipReward = (name) => bag.some((it) => it.name === name && fits(it));

export function showWeapon(details, { id, held, stats: awarded, kestrel }) {
  const prize = kestrel ? kestrelWeapon(player.classId) : firstWeapon();
  details.innerHTML = `<h3 aria-live="polite"></h3>
    <div class="questWeapon earnedWeapon"><span></span><strong></strong></div>`;
  const status = details.querySelector('h3');
  const row = details.querySelector('.earnedWeapon');
  row.firstChild.innerHTML = itemArt({ rarity: 'Common', ...prize });
  row.lastChild.textContent = prize.name;
  const stats = document.createElement('span');
  stats.className = 'ringStats';
  row.lastChild.append(stats);
  const button = document.createElement('button');
  button.dataset.equipReward = '';
  button.setAttribute('aria-label', 'Equip ' + prize.name + ' in your main hand');
  row.append(button);
  const eligible = (it) => (kestrel || !gear.mainhand || gear.mainhand.id?.startsWith('gear_origin_')) && fits(it, 'mainhand');
  let pending = 0,
    next = 0,
    previous;
  function refresh(now) {
    if (now < next) return;
    next = now + 150;
    const worn = gear.mainhand?.id === id;
    const item = worn ? gear.mainhand : bag.find((it) => it.id === id);
    const ready = !worn && eligible(item);
    const sending = ready && performance.now() < pending;
    const message = worn
      ? 'Equipped · Main hand'
      : sending
        ? 'Equipping…'
        : item
          ? 'In your bag'
          : held
            ? 'Bag full · Make room to collect'
            : 'Weapon earned';
    if (message === previous && ready === row.contains(button)) return;
    previous = message;
    status.textContent = message;
    stats.textContent = statLine(item?.stats || awarded || prize.stats);
    if (!ready) button.remove();
    else {
      if (!row.contains(button)) row.append(button);
      button.disabled = sending;
      button.textContent = 'Equip';
    }
  }
  button.onclick = (event) => {
    event.stopPropagation();
    const index = bag.findIndex((it) => it.id === id);
    if (index < 0 || !eligible(bag[index]) || performance.now() < pending) return;
    pending = performance.now() + 2500;
    queueAction({ type: 'equip', index, id, slot: 'mainhand' });
    next = 0;
    refresh(0);
  };
  refresh(0);
  return refresh;
}
