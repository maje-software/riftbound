// Relic generation, boss relics, equipping, potions.
import { tryTreasure, treasures } from './treasures.js';
import { newHunts } from './heirlooms.js';
import { NET } from '../core/session.js';
import { identifyRelic } from './identities.js';
import { leaveEquipment } from './field.js';
import { gearChange, equipmentSlot, weaponLock, paired, family, fitDrop } from './loadout.js';
import { affinity } from './attributes.js';
import { gameSfx, toast, uiChanged } from '../core/events.js';
import { report } from '../core/failures.js';
import { clamp } from '../core/math.js';
import { simRng } from '../core/seed.js';
import { bag, gear, player, state } from '../core/state.js';
import { BAG_LIMIT } from '../core/validation.js';
import { ABYSS } from './sets.js';
import { bossIds } from './regalia.js';
import { drink } from './tonics.js';
import { pleases } from '../player/faith.js';
import { refreshAppearance } from '../player/origins.js';
import { receiveHealing } from '../player/healing.js';
import { applyTalents } from '../player/talents.js';
import { progress } from '../player/progress.js';
import { didDeed } from '../quests/journey.js';

export const rarityColors = { Poor: '#93979c', Common: '#c0c9ce', Rare: '#72b9ff', Epic: '#cb8dff', Legendary: '#ffce62' };
export const equipmentBases = [
  { equipSlot: 'shoulders', name: 'Ramhide Mantle', icon: '▲', stats: { vitality: 6, reduction: 2 } },
  { equipSlot: 'neck', name: 'Lantern Locket', icon: '◇', stats: { healing: 4, damage: 2 } },
  { equipSlot: 'ring', name: 'Thorn Band', icon: '◌', stats: { leech: 2, haste: 2 } },
  { equipSlot: 'trinket', name: 'Bottled Aurora', icon: '✧', stats: { crit: 3, damage: 2 } },

  { equipSlot: 'head', name: 'Veil of the Hollow', icon: '♜', stats: { vitality: 8, attack: 2 } },
  { equipSlot: 'chest', name: 'Black Death Cuirass', icon: '⬟', stats: { vitality: 14, attack: 2 } },
  { equipSlot: 'hands', name: 'Nightreaver Gauntlets', icon: '✊', stats: { vitality: 4, attack: 5 } },
  { equipSlot: 'legs', name: 'Gravewalker Greaves', icon: '♟', stats: { vitality: 8, attack: 3 } },
  { equipSlot: 'offhand', name: 'Obsidian Heart', icon: '◆', stats: { vitality: 10, attack: 4 } },
  { equipSlot: 'mainhand', name: 'Voidforged Hellfrost', icon: '⚔', stats: { vitality: 3, attack: 12 } },
  { equipSlot: 'cloak', name: 'Starweave Cloak', icon: '◈', stats: { vitality: 5, haste: 2 } },
];
export const POWER = { Common: 1, Rare: 1.5, Epic: 2.1, Legendary: 3 }; // times the stats above
// Only authored carry options can change a new off-hand reward. Never refit an owned item.
export function fitKeepsake(base, carry) {
  if (!carry || !weaponLock(player.classId, base, 'offhand', gear)) return base;
  return { ...base, ...carry, stats: { ...carry.stats } };
}
function makeRelic(base, rarity) {
  const mult = POWER[rarity];
  return {
    ...base,
    id: 'shadow_relic_' + ++state.expansionItemId,
    type: 'Equipment',
    rarity,
    description: 'Click in your bag to equip. Replaces the current item in this slot.',
    lore: base.lore || 'Touched by the shadow beyond the Hollow.',
    stats: Object.fromEntries(Object.entries(base.stats).map(([k, v]) => [k, Math.round(v * mult * (0.9 + simRng() * 0.2))])),
  };
}
// One-time quest and encounter rewards must survive even if the bag filled since the last interaction.
// Keep the same item and serial, including any name or lore assigned by the caller afterwards.
function deliver(it, from, temporary) {
  if (from) return leaveEquipment(from, it, temporary);
  if (bag.length >= BAG_LIMIT) {
    (progress().pendingItems ??= []).push(it);
    toast('BAG FULL · REWARD HELD UNTIL YOU MAKE ROOM');
  } else {
    bag.push(it);
    uiChanged('bag');
  }
  return it;
}
export function addRelic(base, rarity, from = null) {
  const it = makeRelic(base, rarity);
  identifyRelic(it);
  const tier = ['Common', 'Rare', 'Epic', 'Legendary'].indexOf(rarity);
  if (tier > 0) {
    const k = ['defense', 'haste', 'crit'][Math.floor(simRng() * 3)];
    it.stats[k] = (it.stats[k] || 0) + tier * 2;
  }
  fitDrop(it, player.classId);
  affinity(it, player.classId);
  return deliver(it, from);
}
// Fixed-stat recipes and shop wares keep their class affinity and never roll random bonuses.
export function grantPattern(base, rarity, from = null, temporary = false) {
  const it = makeRelic({ ...base, stats: {} }, rarity);
  it.stats = { ...base.stats };
  if (rarity !== 'Poor') {
    const id = base.order || player.classId;
    fitDrop(it, id);
    affinity(it, id);
  }
  return deliver(it, from, temporary);
}
export const dropRelic = (at, base, rarity) => addRelic(base, rarity, at);
export const dropPattern = (at, base, rarity, temporary) => grantPattern(base, rarity, at, temporary);
// Extra signatures use a fixed recipe. Neither their odds nor their stats move combat RNG.
export function awardTreasure(id, from = player) {
  if (NET.role === 'guest') return;
  const table = treasures[id];
  if (!table) return report('unknown equipment source', new Error(String(id)));
  const p = progress();
  const seed = (p.hunts ??= newHunts()).seed;
  const recipe = tryTreasure((p.treasure ??= {}), seed, id);
  if (!recipe) return;
  const item = grantPattern(recipe, recipe.rarity, table.direct || player.voyage ? null : from || player);
  uiChanged('rareFind');
  gameSfx('questFind');
  toast('PERSONAL TREASURE · ' + item.name.toUpperCase());
  return item;
}
export function equipRelic(i, other = false, target) {
  const it = bag[i];
  if (!it?.equipSlot || !Number.isInteger(i) || !Object.hasOwn(gear, it.equipSlot) || state.dead || state.downed) return;
  if (it.order && it.order !== player.classId) return toast('WRONG ARMOUR CLASS');
  if (it.bound && it.bound !== player.classId) return toast('REQUIRES ' + it.bound.toUpperCase());
  const slot = equipmentSlot(player.classId, gear, it, other, target);
  if (target != null && target !== slot) return;
  const why = weaponLock(player.classId, it, slot, gear);
  if (why) return toast(why.toUpperCase());
  const changes = gearChange(slot, it);
  const displaced = [];
  for (const key of Object.keys(changes)) {
    const old = gear[key];
    if (old) displaced.push({ ...old, equipSlot: old.equipSlot || family(key), rarity: old.rarity || 'Common' });
  }
  if (bag.length - 1 + displaced.length > BAG_LIMIT) return toast('MAKE ROOM IN YOUR BAG FIRST');
  wear(changes);
  bag.splice(i, 1, ...displaced);
  notifyKit('EQUIPPED · ' + it.name);
  if (it.classSeal && state.talentsPaused) uiChanged('talents');
}
// The empty slot stays empty on the host, joining guests and restored campaigns.
export function removeCloak() {
  const it = gear.cloak;
  if (!it || state.dead || state.downed) return;
  if (bag.length >= BAG_LIMIT) return toast('BAG FULL');
  replaceGear('cloak', null);
  bag.push({ ...it, equipSlot: 'cloak' });
  notifyKit('IN YOUR BAG · ' + it.name);
}
export function removeAccessory(slot) {
  if ((!paired(family(slot)) && slot !== 'offhand') || !gear[slot] || state.dead || state.downed) return;
  if (bag.length >= BAG_LIMIT) return toast('BAG FULL');
  const it = gear[slot];
  replaceGear(slot, null);
  bag.push({ ...it, equipSlot: it.equipSlot || family(slot) });
  notifyKit('IN YOUR BAG · ' + it.name);
}
// Attack and vitality of what is worn count into the hero's own numbers (which are saved). Call it whenever they change.
export function wornStats(attack, vitality) {
  player.shotDamage = Math.max(1, player.shotDamage + attack);
  player.max = Math.max(1, player.max + vitality);
  player.hp = clamp(player.hp, 0, player.max);
  applyTalents(); // health talents count a share of the new max health
  refreshAppearance();
}
function replaceGear(slot, it) {
  wear({ [slot]: it });
}
// Commit all slots together so a temporary loss of vitality never clips health between swaps.
function wear(changes) {
  let attack = 0,
    vitality = 0;
  for (const [slot, it] of Object.entries(changes)) {
    const old = gear[slot];
    attack += (it?.stats?.attack || 0) - (old?.stats?.attack || 0);
    vitality += (it?.stats?.vitality || 0) - (old?.stats?.vitality || 0);
    gear[slot] = it;
    if (slot === 'mainhand' && player.awakeCasts) player.awakeCasts = 0;
  }
  wornStats(attack, vitality);
}
// Only the freshly generated set at the end of the bag is eligible. Validate
// the entire batch before swapping, including both rings and both trinkets.
export function equipGeneratedSet(start, set, size) {
  const changes = {};
  if (bag.length - start !== size) return false;
  for (let i = start; i < bag.length; i++) {
    const it = bag[i],
      key = it.equipSlot;
    if (
      it.set !== set ||
      !Object.hasOwn(gear, key) ||
      (it.order && it.order !== player.classId) ||
      (it.bound && it.bound !== player.classId) ||
      weaponLock(player.classId, it)
    )
      return false;
    const slot = paired(key) && changes[key] ? key + '2' : key;
    if (changes[slot]) return false;
    changes[slot] = it;
  }
  if (changes.offhand && weaponLock(player.classId, changes.offhand, 'offhand', changes)) return false;
  if (changes.mainhand?.twoHanded) changes.offhand = null;
  bag.length = start;
  for (const slot of Object.keys(changes)) {
    const old = gear[slot];
    if (old) bag.push({ ...old, equipSlot: old.equipSlot || family(slot), rarity: old.rarity || 'Common' });
  }
  wear(changes);
  notifyKit('EQUIPPED · ' + set);
  return true;
}
function notifyKit(message) {
  uiChanged('hideTooltip');
  uiChanged('gear');
  uiChanged('bag');
  gameSfx('loot');
  toast(message);
}
export const namedRelics = {
  horror: { ...treasures.horror.item, treasureId: 'horror' },
  blood: { ...treasures.blood.item, treasureId: 'blood' },
  matriarch: {
    equipSlot: 'chest',
    name: 'Rimeplate of the Matriarch',
    icon: '⬢',
    stats: { vitality: 24, attack: 6, defense: 10 },
    rarity: 'Epic',
  },
  maw: {
    equipSlot: 'offhand',
    name: 'Halo of the Unfinished',
    icon: '☼',
    stats: { vitality: 50, attack: 30, defense: 12, crit: 8 },
    rarity: 'Epic',
  },
  void: { equipSlot: 'mainhand', name: 'Singularity Edge', icon: '⚔', stats: { attack: 20, haste: 9 }, rarity: 'Legendary' },
};
// A dungeon or world boss has fallen: goes into the current player's record, counts for quests and pleases the gods.
// True if it is their first time.
export function bossFell(id) {
  const { bosses } = progress(),
    first = !bosses.includes(id);
  if (!bossIds.includes(id)) report('record of ' + id, new Error('not in bossIds (items/regalia.js)'));
  if (first) bosses.push(id);
  didDeed(id);
  pleases('boss');
  return first;
}
// The same for the five that leave a relic with a name of its own.
export function bossRelic(id, from = player) {
  const p = progress(),
    base = namedRelics[id];
  if (id === 'void') p.voidWins++;
  const first = bossFell(id);
  if (!first && (id === 'matriarch' || id === 'void')) awardTreasure(id, from);
  if (!first && id !== 'void') return;
  if (id === 'void' && p.edgeWon) return;
  if (id === 'void' && p.voidWins < 12 && simRng() >= 0.025) {
    if (p.voidWins === 1) dropRelic(from, base, 'Rare');
    return;
  }
  if (id === 'void') p.edgeWon = true;
  const it = dropRelic(from, base, base.rarity);
  it.name = base.name;
  it.set = ABYSS;
  it.lore = base.lore || 'A unique relic claimed from a world boss.';
}
export function usePotion(i) {
  if (bag[i]?.tonic) return drink(i);
  if (!state.started || state.dead || !Number.isInteger(i) || bag[i]?.id !== 'item_potion_001' || player.hp >= player.max) return;
  receiveHealing(30);
  bag.splice(i, 1);
  uiChanged('bag');
  gameSfx('heal');
}
