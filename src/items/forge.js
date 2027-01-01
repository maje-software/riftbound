// Crafting, enchanting, salvage, quest claims and travel (frontAction).
import {
  awakeningLock,
  awakeningCost,
  awakenings,
  patternLock,
  patternPrice,
  orderSlots,
  pattern,
  victories,
} from './regalia.js';
import { greatWeapons } from './sets.js';
import { canWield, fitDrop, weaponLock } from './loadout.js';
import { relicName } from './identities.js';
import { moonPool, lensCost, patternsFor } from './reach.js';
import { refreshAppearance } from '../player/origins.js';
import { weapons, weaponBase } from '../player/armory.js';
import { toast, uiChanged } from '../core/events.js';
import { simRng } from '../core/seed.js';
import { bag, gear, player, state } from '../core/state.js';
import { BAG_LIMIT } from '../core/validation.js';
import { compact, plain } from '../core/messages.js';
import { addRelic, grantPattern, equipmentBases, wornStats } from './gear.js';
import { grantCurrency, pay } from './loot.js';
import { frontQuests, milestoneXP, gainXp, progress } from '../player/progress.js';
import { atForge, homePoint, safeTravel, waypoints } from '../world/waypoints.js';
import { teleportTo } from '../player/teleport.js';

export const greatCost = { coin: 100 };
export function greatLock(set) {
  const recipe = greatWeapons.get(set);
  if (!recipe || (recipe.order && recipe.order !== player.classId)) return 'Wrong class';
  const pieces = [gear.mainhand, gear.offhand, ...bag].filter(
    (it) => it?.set === set && (!it.bound || it.bound === player.classId),
  );
  if (pieces.some((it) => it.twoHanded)) return 'Owned';
  if (!['mainhand', 'offhand'].every((slot) => pieces.some((it) => it.equipSlot === slot))) return 'Collect both hand pieces';
  if (bag.length >= BAG_LIMIT) return 'Bag full';
  return '';
}
export const forgeCosts = [
  { coin: 8, bone: 2, hide: 2 },
  { coin: 32, bone: 9, frostCrystal: 4 },
  { coin: 190, bone: 32, frostCrystal: 18, trophy: 12 },
];
export function enchantCost(it) {
  return { coin: [14, 27, 50][it.enchant || 0] || 0 };
}
export const salvageGold = (it) => ({ Poor: 1, Common: 2, Rare: 5, Epic: 25 })[it.rarity] || 0;
export function patternLocation(slot) {
  const item = pattern(player.classId, slot);
  if (!item) return '';
  const match = (it) => it?.order === player.classId && it.name === item.name;
  return Object.values(gear).some(match) ? 'Equipped' : bag.some(match) ? 'In bag' : '';
}
export const hasPattern = (slot) => !!patternLocation(slot);
export const ownedMasterwork = (pattern) =>
  [gear.mainhand, gear.offhand, ...bag].filter(
    (it) => it?.rarity === 'Legendary' && it.name === pattern.name && it.weapon === pattern.weapon,
  ).length >= (player.classId === 'shadowstalker' && pattern.weapon === 'knives' ? 2 : 1);
// Each gem of an enchantment adds this, so many times per item.
export const ENCHANT = { attack: 3, vitality: 4 };
export const MOST_ENCHANTS = 3;
// Why the forge refuses, or ''. The buttons show it (ui/armours.js), and frontAction() asks the same.
export const masterworkLock = (pattern, p) =>
  ownedMasterwork(pattern) ? 'Owned' : p.story?.done?.secondmoon ? '' : 'Quest required';
export const craftLock = (tier, p) => (tier === 2 && !victories(p) ? 'Clear a dungeon or boss' : '');
export const enchantLock = (it) => ((it.enchant || 0) >= MOST_ENCHANTS ? 'Fully enchanted' : '');
export const canSalvage = (it) => !!it.equipSlot && salvageGold(it) > 0 && !it.treasureId && !it.effect && !it.order && !it.set;
// Compare exactly what a guest sees and keep the quote structured through transport.
// The bag size also protects against a second click consuming an identical neighbour.
export const salvageQuote = (it) => [bag.length, plain(compact(it))];
export function frontAction(a) {
  if (!state.started || state.dead) return;
  if (bag.length >= BAG_LIMIT && ['order', 'masterwork', 'great', 'weapon', 'craft'].includes(a.op)) return toast('BAG FULL');
  const p = progress();
  switch (a.op) {
    case 'travel': {
      const home = a.id === 'homestead';
      const w = home ? homePoint() : waypoints.find((w) => w.id === a.id);
      if (home && !w) return toast('Camp unavailable · check the banner, hearth and workbench');
      if (!w || (!home && !p.waypoints.includes(w.id))) return;
      if (player.voyage || player.boarding || player.dive || player.rising || player.shaftUntil || !safeTravel())
        return toast('Travel when safe and on solid ground');
      teleportTo(w.x, w.y);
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
        !pay({ coin: patternPrice[orderSlots.indexOf(a.id)] })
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
      const work = patternsFor(player.classId).find((w) => w.weapon === a.id);
      if (!work || !canWield(player.classId, work.weapon) || masterworkLock(work, p) || !atForge() || !pay(lensCost)) return;
      const reward = grantPattern(work, 'Legendary');
      reward.lore = 'A white spark from the Maw, sealed beneath Moonglass.';
      toast('LEGENDARY · ' + work.name.toUpperCase());
      break;
    }
    case 'great': {
      if (!atForge() || greatLock(a.id) || !pay(greatCost)) return;
      const recipe = greatWeapons.get(a.id);
      grantPattern(recipe, recipe.rarity);
      toast(recipe.name.toUpperCase() + ' · ADDED TO BAG');
      break;
    }
    case 'weapon': {
      const w = weapons.find((w) => w.id === a.id && w.cost);
      if (!w || weaponLock(player.classId, weaponBase(w)) || !atForge() || !pay(w.cost)) return;
      const it = addRelic(weaponBase(w), w.rarity);
      it.name = w.name;
      toast(w.name.toUpperCase() + ' · ADDED TO BAG');
      break;
    }
    case 'craft': {
      const i = a.tier;
      if (!atForge() || !Number.isInteger(i) || !forgeCosts[i] || craftLock(i, p)) return;
      const rarity = ['Common', 'Rare', 'Epic'][i];
      // The same loot family can roll a rod or a two-handed staff. Resolve the grade
      // without consuming the seeded stat rolls or changing the shared recipe.
      const pool = [...equipmentBases, ...moonPool(player.classId)].filter((base) => {
        const item = { ...base, name: relicName(base.name, rarity) };
        fitDrop(item, player.classId);
        return !weaponLock(player.classId, item);
      });
      if (!pool.length || !pay(forgeCosts[i])) return;
      addRelic(pool[Math.floor(simRng() * pool.length)], rarity);
      break;
    }
    case 'salvage': {
      // Heroes can bring matching serials through a shared chest. Check both the
      // slot and what was shown before destroying anything, including on a retry.
      if (!atForge() || !Number.isInteger(a.index)) return;
      const it = bag[a.index];
      if (
        !it ||
        plain(it.id) !== plain(a.id) ||
        !canSalvage(it) ||
        JSON.stringify(salvageQuote(it)) !== JSON.stringify(a.quote)
      ) {
        uiChanged('frontRefresh');
        return toast('BAG CHANGED · CHOOSE AGAIN');
      }
      bag.splice(a.index, 1);
      grantCurrency('coin', salvageGold(it));
      break;
    }
    case 'enchant': {
      if (!atForge() || !Object.hasOwn(gear, a.id)) return;
      const it = gear[a.id];
      if (!it || enchantLock(it) || !pay(enchantCost(it))) return;
      it.enchant = (it.enchant || 0) + 1;
      it.stats ??= {}; // Early equipment could have no stat block.
      for (const k in ENCHANT) it.stats[k] = (it.stats[k] || 0) + ENCHANT[k];
      wornStats(ENCHANT.attack, ENCHANT.vitality);
      uiChanged('gear');
      break;
    }
  }
  uiChanged('bag');
  uiChanged('frontRefresh');
}
