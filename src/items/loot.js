// Drop tables, pickups, bag entries, currency.
import { fieldRoll, leaveDraught } from './field.js';
import { closeEnough, groundPoint, spaceDistance } from '../combat/altitude.js';
import { tryMove } from '../world/collision.js';
import { burst, gameSfx, toast, uiChanged } from '../core/events.js';
import { simRng } from '../core/seed.js';
import { bag, curSlot, lootState, pickups, player, state } from '../core/state.js';

export const lootItems = {
  ember: { name: 'Ember Mote', icon: '✧', color: '#74fff0', kind: 'ember', message: 'Vitality & charge restored' },
  potion: { name: 'Minor Healing Draught', icon: '♥', color: '#ff718d', kind: 'potion', message: 'Restored 30 vitality' },
  coin: { name: 'Gold', icon: '◈', color: '#f5ce70', kind: 'coin', message: '+1 coin' },
  bone: { name: 'Demon Bone', icon: '♢', color: '#e3d8c6', kind: 'material', message: '+1 material' },
  hide: { name: 'Beast Hide', icon: '◇', color: '#c89b68', kind: 'material', message: '+1 material' },
  demonCore: { name: 'Demon Core', icon: '✹', color: '#ff536e', kind: 'core', message: 'Vitality & ember charge restored' },
  frostCrystal: { name: 'Frostbound Crystal', icon: '❄', color: '#79dfff', kind: 'material', message: '+1 material' },
  graveDust: { name: 'Grave Dust', icon: '☠', color: '#9fe8d8', kind: 'material', message: '+1 material' },
  lightMote: { name: 'Mote of Cleansed Light', icon: '✺', color: '#fff3b0', kind: 'material', message: '+1 material' },
  trophy: { name: 'Hunter’s Trophy', icon: '♛', color: '#ffb45c', kind: 'material', message: '+1 material' },
  bloodChainWeapon: {
    name: 'Hemorrhage Scepter',
    icon: '⚚',
    color: '#ff4a66',
    kind: 'weapon',
    message: 'Unlocked Bloodchain · Ember bolts now arc crimson lightning between foes',
  },
};
const commonLootTable = [
  { item: 'ember', weight: 24 },
  { item: 'coin', weight: 24 },
  { item: 'potion', weight: 9 },
  { item: 'bone', weight: 8 },
];
const WOLF = [
    { item: 'hide', weight: 35 },
    { item: 'coin', weight: 25 },
    { item: 'potion', weight: 10 },
  ],
  FOX = [
    { item: 'hide', weight: 55 },
    { item: 'coin', weight: 20 },
  ];
const mobLootTables = {
  // The homelands' beasts (world/homelands.js) drop what their cousins drop.
  ashStalker: WOLF,
  moorStalker: WOLF,
  mossStalker: WOLF,
  duneProwler: FOX,
  lynxProwler: FOX,
  dogmonkey: [
    { item: 'demonCore', weight: 30 },
    { item: 'hide', weight: 35 },
    { item: 'coin', weight: 25 },
    { item: 'potion', weight: 10 },
  ],
  stalker: WOLF,
  prairieProwler: FOX,
  brute: [
    { item: 'bone', weight: 40 },
    { item: 'coin', weight: 30 },
    { item: 'potion', weight: 10 },
  ],
  archer: [
    { item: 'bone', weight: 35 },
    { item: 'coin', weight: 20 },
    { item: 'ember', weight: 10 },
  ],
  skeletonArcher: [
    { item: 'bone', weight: 45 },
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
  if (mob.hp != null && !mob.dungeonBoss) fieldRoll(mob);
  const drops = rollLoot(mob);
  for (const id of drops) {
    const angle = simRng() * Math.PI * 2,
      dist = 8 + simRng() * 13;
    // A drop inherits the victim's support. The scatter may stop at a cliff or railing.
    const drop = { ...groundPoint(mob.x, mob.y, mob), r: 4 };
    tryMove(drop, mob.x + Math.cos(angle) * dist, mob.y + Math.sin(angle) * dist);
    const bob = simRng() * 6;
    if (id === 'potion') { leaveDraught(mob); continue; }
    pickups.push({
      ...drop,
      pid: curSlot.id,
      type: lootItems[id]?.kind === 'material' ? 'coin' : id,
      gold: goldPrice({ [id]: 1 }),
      life: 18,
      bob,
    });
  }
}
// The host attracts loot only along a reachable path on the owner's level.
export function attractLoot(item, dt) {
  const reach = pickupGold(item) ? 1.3 : 1;
  if (player.alt > 0 || !closeEnough(player, item, 115 * reach)) return;
  const d = spaceDistance(player, item);
  if (d < 22 * reach) {
    item.life = 0;
    collectLoot(item);
    return;
  }
  const k = Math.min(1, (150 * dt) / d);
  tryMove(item, item.x + (player.x - item.x) * k, item.y + (player.y - item.y) * k);
}
function addLootToBag(data, lootType, refresh = true) {
  if (['ember', 'potion', 'core'].includes(data.kind)) return;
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
            : data.kind === 'core'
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
  const data = lootItems[item.type] || lootItems.ember;
  // Every collected drop is recorded as an individual bag item as well as
  // applying its gameplay effect. The bag has no hidden fixed-size cap.
  const amount = pickupGold(item);
  const first = amount && !curSlot.progress.firstCoin;
  gameSfx(first ? 'firstCoin' : 'loot');
  if (amount) {
    curSlot.progress.firstCoin = true;
    grantCurrency('coin', amount);
    toast('+' + amount + ' GOLD');
    burst(item.x, item.y, '#c9eaff', 9);
    return;
  }
  addLootToBag(data, item.type);
  if (data.kind === 'ember') {
    player.energy = Math.min(100, player.energy + 28);
    receiveHealing(8);
  } else if (data.kind === 'potion') receiveHealing(30);
  else if (data.kind === 'core') {
    player.energy = Math.min(100, player.energy + 35);
    receiveHealing(15);
  } else if (data.kind === 'weapon' && !player.bloodWeapon) {
    player.bloodWeapon = true;
    player.shotDamage += 8;
    player.energy = Math.min(100, player.energy + 22);
  }
  toast(`${data.name.toUpperCase()} · ${data.message}`);
  burst(item.x, item.y, data.color, 9);
}
// Convert all older reward and recipe keys at one shared gold rate.
const value = { coin: 1, bone: 1, hide: 1, frostCrystal: 4, lightMote: 12, graveDust: 6, trophy: 35, marks: 8 };
// The pickup renderer and the host wallet must agree, including legacy boss materials.
export function pickupGold(item) {
  const kind = lootItems[item.type]?.kind;
  return kind === 'coin' || kind === 'material' ? item.gold || value[item.type] || 1 : 0;
}
export function goldPrice(cost = {}) {
  return Object.entries(cost).reduce((s, [k, v]) => s + (value[k] ?? 1) * v, 0);
}
export function grantCurrency(type, n) {
  lootState.coins += goldPrice({ [type]: n });
  uiChanged('bag');
}
export const canPay = (cost) => lootState.coins >= goldPrice(cost);
export function pay(cost) {
  if (!canPay(cost)) return false;
  lootState.coins -= goldPrice(cost);
  uiChanged('bag');
  return true;
}
export function meltOldWallet(war) {
  lootState.coins = (lootState.coins || 0) + goldPrice(lootState.counts) + 8 * (war?.marks || 0);
  if (war) war.marks = 0;
  lootState.materials = 0;
  lootState.counts = {};
  for (let j = bag.length - 1; j >= 0; j--)
    if (['Currency', 'Material'].includes(bag[j].type) || bag[j].lootType in value) bag.splice(j, 1);
}

import { receiveHealing } from '../player/abilities/hemomancer.js';
