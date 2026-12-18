// Crafting, enchanting, salvage, quest claims and travel (frontAction).
import { weapons, weaponBase } from '../player/armory.js';
import { clearControls } from '../core/actions.js';
import { toast, uiChanged } from '../core/events.js';
import { simRng } from '../core/seed.js';
import { bag, gear, player, state } from '../core/state.js';
import { addRelic, equipmentBases } from './gear.js';
import { grantCurrency, pay } from './loot.js';
import { frontQuests, gainXp, progress } from '../player/progress.js';
import { atForge, safeTravel, waypoints } from '../world/waypoints.js';

export const forgeCosts = [
  { coin: 8, bone: 2, hide: 2 },
  { coin: 18, bone: 4, frostCrystal: 2 },
  { coin: 36, bone: 6, frostCrystal: 5 },
];
export function frontAction(a) {
  if (!state.started || state.dead) return;
  const p = progress();
  switch (a.op) {
    case 'travel': {
      const w = waypoints.find((w) => w.id === a.id);
      if (!w || !p.waypoints.includes(w.id) || !safeTravel()) return;
      clearControls();
      player.x = w.x;
      player.y = w.y;
      player.tp = (player.tp || 0) + 1;
      player.inv = 2;
      player.dash = 0;
      player.alt = 0;
      state.talentsPaused = false;
      uiChanged('frontClose');
      toast('WAYPOINT · ' + w.name);
      break;
    }
    case 'claim': {
      const q = frontQuests.find((q) => q.id === a.id);
      if (!q || p.claimed.includes(q.id) || q.value() < q.goal) return;
      p.claimed.push(q.id);
      gainXp(q.xp);
      grantCurrency('coin', q.coins);
      break;
    }
    case 'weapon': {
      const w = weapons.find((w) => w.id === a.id && w.cost);
      if (!w || !atForge() || !pay(w.cost)) return;
      const it = addRelic(weaponBase(w), w.rarity);
      it.name = w.name;
      toast(w.name.toUpperCase() + ' · ADDED TO BAG');
      break;
    }
    case 'craft': {
      const i = a.tier;
      if (!atForge() || !Number.isInteger(i) || !forgeCosts[i] || !pay(forgeCosts[i])) return;
      addRelic(equipmentBases[Math.floor(simRng() * equipmentBases.length)], ['Rare', 'Epic', 'Legendary'][i]);
      break;
    }
    case 'salvage': {
      if (!atForge()) return;
      const i = bag.findIndex((it) => it.id === a.id && it.equipSlot);
      if (i < 0) return;
      const it = bag.splice(i, 1)[0],
        tier = ['Common', 'Rare', 'Epic', 'Legendary'].indexOf(it.rarity || 'Common');
      grantCurrency('bone', Math.max(1, tier + 1));
      grantCurrency('coin', Math.max(1, tier + 1));
      break;
    }
    case 'enchant': {
      if (!atForge() || !Object.hasOwn(gear, a.id)) return;
      const it = gear[a.id];
      if (!it || (it.enchant || 0) >= 3 || !pay({ coin: 6 + 3 * (it.enchant || 0), frostCrystal: 2 })) return;
      it.enchant = (it.enchant || 0) + 1;
      it.stats.attack = (it.stats.attack || 0) + 3;
      it.stats.vitality = (it.stats.vitality || 0) + 4;
      player.shotDamage += 3;
      player.max += 4;
      uiChanged('gear');
      break;
    }
  }
  uiChanged('bag');
  uiChanged('frontRefresh');
}
