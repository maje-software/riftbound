// Storage belongs to the host world. The wire carries only the chest a guest is using.
import { validItem } from '../core/validation.js';

export const CAPACITY = 20;
const chests = new Map();
let serial = 0;
export const chestAt = (key) => chests.get(key);
export const emptyChests = () => chests.clear();
export function ensureChest(k) {
  if (!chests.has(k)) chests.set(k, { k, version: ++serial, items: [] });
  return chests.get(k);
}
export function forgetChest(k) {
  chests.delete(k);
}
export function chestChanged(box) {
  box.version = ++serial;
}
export const stackable = (it) => !!it.tonic;
export const storable = (it) =>
  !!it && !it.classSeal && !it.quest && !it.lootType && (!!it.equipSlot || it.id === 'item_potion_001' || stackable(it));
export const sameStack = (a, b) => stackable(a) && a.id === b.id && a.tonic === b.tonic;
export function saveChests() {
  const records = [];
  for (const { k, items } of chests.values()) if (items.length) records.push([k, structuredClone(items)]);
  return records;
}
export function validChests(records, keys) {
  if (!Array.isArray(records)) return false;
  for (const record of records) {
    if (!Array.isArray(record) || record.length !== 2) return false;
    const [k, items] = record;
    if (!keys.delete(k) || !Array.isArray(items) || !items.length || items.length > CAPACITY) return false;
    for (const it of items)
      if (!validItem(it) || !storable(it) || (it.qty != null && (!Number.isSafeInteger(it.qty) || it.qty < 1))) return false;
  }
  return true;
}
export function sendChest(g) {
  const box = chests.get(g.boxKey);
  if (!box) {
    if (g.lastBox == null && !g.full) return;
    g.lastBox = null;
    return null;
  }
  if (g.full || g.lastBox !== box.version) {
    g.lastBox = box.version;
    return box;
  }
}
// A receiver never keeps an inventory for an abandoned chest.
export function readChest(box) {
  emptyChests();
  if (box) chests.set(box.k, box);
}
