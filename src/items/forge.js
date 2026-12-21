// Crafting, enchanting, salvage, quest claims and travel (frontAction).
import {
  awakeningLock,
  awakeningCost,
  awakenings,
  patternLock,
  patternPrice,
  patternSlots,
  pattern,
  victories,
} from './regalia.js';
import { canWield } from './loadout.js';
import { moonPool, lensCost, patternsFor } from './reach.js';
import { applyTalents } from '../player/talents.js';
import { refreshAppearance } from '../player/origins.js';
import { weapons, weaponBase } from '../player/armory.js';
import { clearControls } from '../core/actions.js';
import { toast, uiChanged } from '../core/events.js';
import { simRng } from '../core/seed.js';
import { bag, gear, player, state } from '../core/state.js';
import { addRelic, grantPattern, equipmentBases } from './gear.js';
import { grantCurrency, pay } from './loot.js';
import { frontQuests, milestoneXP, gainXp, progress } from '../player/progress.js';
import { atForge, safeTravel, waypoints } from '../world/waypoints.js';

export const forgeCosts = [
  { coin: 8, bone: 2, hide: 2 },
  { coin: 32, bone: 9, frostCrystal: 4 },
  { coin: 190, bone: 32, frostCrystal: 18, trophy: 12 },
];
export function enchantCost(it) {
  return { coin: [14, 27, 50][it.enchant || 0] || 0 };
}
export const salvageGold = (it) => ({ Poor: 1, Common: 2, Rare: 5, Epic: 25 })[it.rarity] || 0;
export const hasPattern = (slot) =>
  [gear[slot], ...bag].some((it) => it?.order && it.order === player.classId && it.equipSlot === slot);
export const ownedMasterwork = (pattern) =>
  [gear.mainhand, ...bag].some((it) => it?.rarity === 'Legendary' && it.name === pattern.name && it.weapon === pattern.weapon);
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
      gainXp(milestoneXP(q));
      grantCurrency('coin', q.coins);
      break;
    }
    case 'order': {
      const item = pattern(player.classId, a.id);
      if (
        !item ||
        !atForge() ||
        hasPattern(a.id) ||
        patternLock(a.id, p, player.level) ||
        !pay({ coin: patternPrice[patternSlots.indexOf(a.id)] })
      )
        return;
      grantPattern(item, item.rarity);
      toast(item.name.toUpperCase() + ' · ADDED TO BAG');
      break;
    }
    case 'awaken': {
      const it = gear.mainhand;
      if (!atForge() || a.id !== it?.id || awakeningLock(it, p, player.classId) || !pay(awakeningCost)) return;
      it.awakened = true;
      it.lore = 'Every fifth primary cast · ' + awakenings[it.weapon][1];
      player.awakeCasts = 0;
      refreshAppearance();
      uiChanged('gear');
      toast('AWAKENED · ' + it.name.toUpperCase());
      break;
    }
    case 'masterwork': {
      const pattern = patternsFor(player.classId).find((w) => w.weapon === a.id);
      if (!pattern || ownedMasterwork(pattern) || !p.story?.done?.secondmoon || !atForge() || !pay(lensCost)) return;
      const reward = grantPattern(pattern, 'Legendary');
      reward.lore = 'A white spark from the Maw, sealed beneath Moonglass.';
      toast('LEGENDARY · ' + pattern.name.toUpperCase());
      break;
    }
    case 'weapon': {
      const w = weapons.find((w) => w.id === a.id && w.cost);
      if (!w || !canWield(player.classId, w.id) || !atForge() || !pay(w.cost)) return;
      const it = addRelic(weaponBase(w), w.rarity);
      it.name = w.name;
      toast(w.name.toUpperCase() + ' · ADDED TO BAG');
      break;
    }
    case 'craft': {
      const i = a.tier;
      if (!atForge() || !Number.isInteger(i) || !forgeCosts[i] || (i === 2 && !victories(p)) || !pay(forgeCosts[i])) return;
      const pool = [...equipmentBases, ...moonPool(player.classId)].filter(
        (it) => it.equipSlot !== 'mainhand' || !it.weapon || canWield(player.classId, it.weapon),
      );
      addRelic(pool[Math.floor(simRng() * pool.length)], ['Common', 'Rare', 'Epic'][i]);
      break;
    }
    case 'salvage': {
      if (!atForge()) return;
      const i = bag.findIndex((it) => it.id === a.id && it.equipSlot);
      if (i < 0 || !salvageGold(bag[i]) || bag[i].effect || bag[i].order || bag[i].set) return;
      const it = bag.splice(i, 1)[0];
      grantCurrency('coin', salvageGold(it));
      break;
    }
    case 'enchant': {
      if (!atForge() || !Object.hasOwn(gear, a.id)) return;
      const it = gear[a.id];
      if (!it || (it.enchant || 0) >= 3 || !pay(enchantCost(it))) return;
      it.enchant = (it.enchant || 0) + 1;
      it.stats.attack = (it.stats.attack || 0) + 3;
      it.stats.vitality = (it.stats.vitality || 0) + 4;
      player.shotDamage += 3;
      player.max += 4;
      applyTalents();
      refreshAppearance();
      uiChanged('gear');
      break;
    }
  }
  uiChanged('bag');
  uiChanged('frontRefresh');
}
