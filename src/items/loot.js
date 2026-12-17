// Drop tables, pickups, bag entries, currency.
import { burst, gameSfx, toast, uiChanged } from '../core/events.js';
import { simRng } from '../core/seed.js';
import { bag, curSlot, lootState, pickups, player, state } from '../core/state.js';
import { gainXp } from '../player/progress.js';

export const lootItems = {
  xp: { name: 'Ember Essence', icon: '✦', color: '#c99aff', kind: 'xp', message: '+1 XP' },
  ember: { name: 'Ember Mote', icon: '✧', color: '#74fff0', kind: 'ember', message: 'Vitality & charge restored' },
  potion: { name: 'Minor Healing Draught', icon: '♥', color: '#ff718d', kind: 'potion', message: 'Restored 30 vitality' },
  coin: { name: 'Ashen Coin', icon: '◈', color: '#f5ce70', kind: 'coin', message: '+1 coin' },
  bone: { name: 'Demon Bone', icon: '♢', color: '#e3d8c6', kind: 'material', message: '+1 material' },
  hide: { name: 'Beast Hide', icon: '◇', color: '#c89b68', kind: 'material', message: '+1 material' },
  demonCore: { name: 'Demon Core', icon: '✹', color: '#ff536e', kind: 'core', message: '+2 XP and ember charge' },
  frostCrystal: { name: 'Frostbound Crystal', icon: '❄', color: '#79dfff', kind: 'material', message: '+1 material' },
  bloodChainWeapon: {
    name: 'Hemorrhage Scepter',
    icon: '⚚',
    color: '#ff4a66',
    kind: 'weapon',
    message: 'Unlocked Bloodchain · Ember bolts now arc crimson lightning between foes',
  },
};
const commonLootTable = [
  { item: 'xp', weight: 35 },
  { item: 'ember', weight: 24 },
  { item: 'coin', weight: 24 },
  { item: 'potion', weight: 9 },
  { item: 'bone', weight: 8 },
];
const mobLootTables = {
  dogmonkey: [
    { item: 'demonCore', weight: 30 },
    { item: 'hide', weight: 35 },
    { item: 'coin', weight: 25 },
    { item: 'potion', weight: 10 },
  ],
  stalker: [
    { item: 'hide', weight: 35 },
    { item: 'xp', weight: 30 },
    { item: 'coin', weight: 25 },
    { item: 'potion', weight: 10 },
  ],
  prairieProwler: [
    { item: 'hide', weight: 55 },
    { item: 'xp', weight: 25 },
    { item: 'coin', weight: 20 },
  ],
  brute: [
    { item: 'bone', weight: 40 },
    { item: 'coin', weight: 30 },
    { item: 'xp', weight: 20 },
    { item: 'potion', weight: 10 },
  ],
  archer: [
    { item: 'bone', weight: 35 },
    { item: 'xp', weight: 35 },
    { item: 'coin', weight: 20 },
    { item: 'ember', weight: 10 },
  ],
  skeletonArcher: [
    { item: 'bone', weight: 45 },
    { item: 'xp', weight: 30 },
    { item: 'coin', weight: 15 },
    { item: 'potion', weight: 10 },
  ],
  boneguard: [
    { item: 'bone', weight: 55 },
    { item: 'ember', weight: 20 },
    { item: 'coin', weight: 15 },
    { item: 'potion', weight: 10 },
  ],
  rareBrute: [
    { item: 'potion', weight: 20 },
    { item: 'demonCore', weight: 20 },
    { item: 'coin', weight: 30 },
    { item: 'bone', weight: 30 },
  ],
  rareStalker: [
    { item: 'demonCore', weight: 20 },
    { item: 'potion', weight: 20 },
    { item: 'coin', weight: 30 },
    { item: 'hide', weight: 30 },
  ],
  demon: [
    { item: 'demonCore', weight: 35 },
    { item: 'bone', weight: 25 },
    { item: 'coin', weight: 20 },
    { item: 'ember', weight: 20 },
  ],
  demonArcher: [
    { item: 'frostCrystal', weight: 35 },
    { item: 'demonCore', weight: 25 },
    { item: 'coin', weight: 20 },
    { item: 'potion', weight: 20 },
  ],
  cityPatrol: [
    { item: 'coin', weight: 40 },
    { item: 'xp', weight: 30 },
    { item: 'potion', weight: 15 },
    { item: 'bone', weight: 15 },
  ],
};
function rollLoot(mob) {
  const table = mobLootTables[mob.kind] || commonLootTable;
  const chance = mob.rare ? 0.96 : mob.kind === 'demon' || mob.kind === 'demonArcher' ? 0.78 : 0.58;
  if (simRng() > chance) return [];
  const total = table.reduce((sum, entry) => sum + entry.weight, 0);
  let roll = simRng() * total;
  for (const entry of table) {
    roll -= entry.weight;
    if (roll < 0) return [entry.item];
  }
  return [table[table.length - 1].item];
}
export function spawnLoot(mob) {
  const drops = rollLoot(mob);
  for (const id of drops) {
    const angle = simRng() * Math.PI * 2,
      dist = 8 + simRng() * 13;
    pickups.push({
      pid: curSlot.id,
      x: mob.x + Math.cos(angle) * dist,
      y: mob.y + Math.sin(angle) * dist,
      type: id,
      life: 18,
      bob: simRng() * 6,
    });
  }
  if (drops.length) toast(drops.length > 1 ? 'LOOT DROPPED' : 'REWARD DROPPED');
}
function addLootToBag(data, lootType, refresh = true) {
  if (['xp', 'ember', 'potion', 'core'].includes(data.kind)) return;
  const stackable = ['coin', 'material'].includes(data.kind);
  const existing = stackable && bag.find((it) => it.lootType === lootType);
  if (existing) {
    existing.qty = (existing.qty || 1) + 1;
    if (refresh) uiChanged('bag');
    return;
  }
  const category =
    data.kind === 'coin'
      ? 'Currency'
      : data.kind === 'material'
        ? 'Material'
        : data.kind === 'potion'
          ? 'Consumable'
          : data.kind === 'weapon'
            ? 'Weapon'
            : data.kind === 'xp' || data.kind === 'core'
              ? 'Essence'
              : 'Loot';
  bag.push({
    id: `loot_${lootType}_${state.nextLootItemId++}`,
    name: data.name,
    lootType,
    qty: 1,
    type: category,
    icon: data.icon,
    description: data.message,
    lore: 'Recovered from a defeated creature in the Hollow. Each drop is kept as its own item.',
    stats: {},
  });
  // Keep the visible bag in sync immediately, including when it is already open.
  if (refresh) uiChanged('bag');
}
export function collectLoot(item) {
  gameSfx('loot');
  const data = lootItems[item.type] || lootItems.xp;
  // Every collected drop is recorded as an individual bag item as well as
  // applying its gameplay effect. The bag has no hidden fixed-size cap.
  addLootToBag(data, item.type);
  if (data.kind === 'xp') gainXp(1);
  else if (data.kind === 'ember') {
    player.energy = Math.min(100, player.energy + 28);
    player.hp = Math.min(player.max, player.hp + 8);
  } else if (data.kind === 'potion') player.hp = Math.min(player.max, player.hp + 30);
  else if (data.kind === 'coin') lootState.coins++;
  else if (data.kind === 'material') {
    lootState.materials++;
    lootState.counts[item.type] = (lootState.counts[item.type] || 0) + 1;
  } else if (data.kind === 'core') {
    gainXp(2);
    player.energy = Math.min(100, player.energy + 20);
  } else if (data.kind === 'weapon' && !player.bloodWeapon) {
    player.bloodWeapon = true;
    player.shotDamage += 8;
    player.energy = Math.min(100, player.energy + 22);
  }
  toast(`${data.name.toUpperCase()} · ${data.message}`);
  burst(item.x, item.y, data.color, 9);
}
export function grantCurrency(type, n) {
  for (let i = 0; i < n; i++) {
    addLootToBag(lootItems[type], type, false);
    if (type === 'coin') lootState.coins++;
    else {
      lootState.counts[type] = (lootState.counts[type] || 0) + 1;
      lootState.materials++;
    }
  }
  uiChanged('bag');
}
export function canPay(cost) {
  return Object.entries(cost).every(([k, v]) => (k === 'coin' ? lootState.coins : lootState.counts[k] || 0) >= v);
}
export function pay(cost) {
  if (!canPay(cost)) return false;
  for (const [k, n] of Object.entries(cost)) {
    if (k === 'coin') lootState.coins -= n;
    else {
      lootState.counts[k] -= n;
      lootState.materials -= n;
    }
    let left = n;
    for (let i = bag.length - 1; i >= 0 && left > 0; i--)
      if (bag[i].lootType === k || bag[i].id.startsWith('loot_' + k + '_')) {
        const take = Math.min(left, bag[i].qty || 1);
        left -= take;
        bag[i].qty = (bag[i].qty || 1) - take;
        if (!bag[i].qty) bag.splice(i, 1);
      }
  }
  uiChanged('bag');
  return true;
}
