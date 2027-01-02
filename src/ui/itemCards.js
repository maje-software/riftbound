// Inspect gear, supplies and personal drops. Calculate previews from the same slot and stat rules used by combat.
import {
  heavyFinisherBonus,
  equipmentSlot,
  handLabel,
  twoHanded,
  gearChange,
  dual,
  weaponLock,
  family,
  paired,
  fitDrop,
} from '../items/loadout.js';
import { treasures, flourishText } from '../items/treasures.js';
import { gear, player } from '../core/state.js';
import { rarityColors } from '../items/gear.js';
import { STATS, statLine, statUnit, affinity } from '../items/attributes.js';
import { MOST_ENCHANTS, canSalvage, salvageGold } from '../items/forge.js';
import { progress } from '../core/record.js';
import { engraving, sealPlan } from '../items/sealPlans.js';
import { setPowers, itemPower } from '../items/powers.js';
import { tierSets } from '../items/sets.js';
import { TONICS } from '../items/tonics.js';
import { arts, weaponType, ART_COST } from '../player/armory.js';
import { setPieces, recoveryTime, sheetTotals } from '../player/progress.js';
import { classOf } from '../player/origins.js';
import { collection } from './armours.js';
import { itemArt } from './icons.js';
import { prettyKey } from './bindings.js';
import { safe } from './html.js';
import './itemCards.css';

export const labels = {
  ring: 'Ring I',
  ring2: 'Ring II',
  neck: 'Neck',
  trinket: 'Trinket I',
  trinket2: 'Trinket II',
  shoulders: 'Shoulders',
  head: 'Head',
  chest: 'Chest',
  cloak: 'Cloak',
  hands: 'Hands',
  legs: 'Legs',
  mainhand: 'Main hand',
  offhand: 'Off hand',
};
export const title = { interval: 'Attack interval', ...STATS };
export const unit = (key) => (key === 'interval' ? ' s' : statUnit(key));
// All names, counts and descriptions below come from the same authored tiers as combat.
export function tierNote(name, preview = gear) {
  const current = setPieces(name),
    after = preview === gear ? current : setPieces(name, preview);
  const { size: max, tiers, style, order } = tierSets.get(name);
  const spec = order === player.classId && collection();
  const count = after === current ? current + '/' + max + ' equipped' : current + ' → ' + after + '/' + max + ' after swap';
  const rows = tiers.map(({ pieces, stats, power }) => {
    const eligible = !!(stats || power || spec?.attuned);
    const active = eligible && current >= pieces,
      next = eligible && after >= pieces;
    const state = next ? (active ? 'active' : 'gained') : active ? 'lost' : 'locked';
    const mark = { active: '✓', gained: '+', lost: '−', locked: '◇' }[state];
    let effect = power
      ? '+' + power + '% Damage'
      : stats
        ? statLine(stats)
        : spec
          ? spec.full + (spec.attuned ? ' ' + spec.echo : '')
          : 'Specialisation bonus';
    if (pieces === max) effect += '<small>' + setPowers[style].text + '</small>';
    return `<span class="${state}"><b>${mark} ${pieces} pieces</b> ${effect}</span>`;
  });
  return `<section class="tierNote${order ? ' orderNote' : ''}"><strong>${name}<em>${count}</em></strong>${rows.join('')}</section>`;
}
export const itemHoverTip = document.getElementById('itemHoverTip');
const diff = (a, b, key) => Number(((b?.[key] ?? 0) - (a?.[key] ?? 0)).toFixed(2));
function comparisonRows(table, columns, keys, before, after) {
  const body = table.createTBody();
  const head = body.insertRow();
  for (const label of columns) {
    const cell = document.createElement('th');
    cell.textContent = label;
    head.append(cell);
  }
  for (const key of keys) {
    const row = body.insertRow();
    const delta = diff(before, after, key);
    row.dataset.stat = key;
    row.insertCell().textContent = title[key] || key;
    row.insertCell().textContent = (before?.[key] ?? 0) + unit(key);
    row.insertCell().textContent = (after?.[key] ?? 0) + unit(key);
    const change = row.insertCell();
    change.textContent = delta ? (delta > 0 ? '+' : '') + delta + unit(key) : '—';
    if (delta) {
      const gain = key === 'interval' ? delta < 0 : delta > 0;
      row.className = gain ? 'statGain' : 'statLoss';
    }
  }
}

// Fixed recipes take the buyer's class on grant. Never consume RNG or mutate the shop's base stats while hovering.
export function previewPattern(base) {
  const item = { ...base, stats: { ...base.stats } };
  if (item.rarity !== 'Poor') {
    const id = item.order || player.classId;
    fitDrop(item, id);
    affinity(item, id);
  }
  return item;
}
const line = (text, kind = '') => (text ? '<div class="' + kind + '">' + safe(text) + '</div>' : '');
const pair = (left, right, kind = '') =>
  '<div class="itemPair ' + kind + '"><span>' + safe(left) + '</span><span>' + safe(right) + '</span></div>';
function face(it, slot, mode) {
  const rarity = it.rarity || 'Common';
  const category = {
    worn: 'Equipped',
    enchant: 'Equipped',
    bag: 'In bag',
    store: 'In bag',
    take: 'Shared chest',
    drop: 'Personal loot',
    shop: 'Merchant',
    forge: 'Forge',
    salvage: 'In bag',
  }[mode];
  itemHoverTip.style.setProperty('--grade', rarityColors[rarity] || '#f1dba9');
  return (
    '<header><span class="inspectArt">' +
    itemArt(it, slot) +
    '</span><div><strong>' +
    safe(it.name) +
    '</strong>' +
    pair(rarity, category, 'itemRank') +
    '</div></header>'
  );
}
function comparison(it, slot, old, before, after) {
  const equipped = old ? 'Equipped · ' + old.name : 'Empty ' + labels[slot].toLowerCase() + ' slot';
  const table = document.createElement('table');
  const keys = Object.keys(title).filter((k) => old?.stats?.[k] || it.stats?.[k]);
  if (keys.length) comparisonRows(table, ['Item stats', 'Worn', 'New', 'Change'], keys, old?.stats, it.stats);
  // Conversions, caps, lost offhands and set bonuses can change the effective gain.
  const extra = after ? Object.keys(title).filter((k) => diff(before, after, k) !== diff(old?.stats, it.stats, k)) : [];
  if (extra.length) comparisonRows(table, ['On character', 'Now', 'After', 'Change'], extra, before, after);
  const same = after && !extra.length && !keys.some((k) => diff(old?.stats, it.stats, k));
  return (
    '<section class="compareKit">' +
    line(equipped, 'compareWorn') +
    (table.rows.length ? table.outerHTML : '') +
    (same ? line('No stat change', 'inspectHint') : '') +
    '</section>'
  );
}
function bonuses(it, slot) {
  let html = '';
  if (it.gem) html += line('Socketed · ' + it.gem, 'socket');
  if (it.enchant) html += line('Enchanted · ' + it.enchant + '/' + MOST_ENCHANTS, 'equipPower');
  if (it.lore && (it.awakened || it.effect)) html += line((it.awakened ? 'Awakened' : 'Equip') + ' · ' + it.lore, 'equipPower');
  if (player.classId === 'warrior' && twoHanded(it) && it.weapon !== 'staff')
    html += line('Equip · +' + heavyFinisherBonus + '% Cleave finisher damage', 'equipPower');
  if (it.rarity === 'Legendary' && (slot === 'mainhand' || dual(player.classId, it))) {
    const art = arts[weaponType(it)];
    html += line(
      (slot === 'mainhand' ? prettyKey('x') : 'Main hand') + ' · ' + art.name + ' · ' + ART_COST + ' Ember · ' + art.cd + 's',
      'weaponArt',
    );
    html += line(art.text, 'equipPower');
  }
  if (it.classSeal && sealPlan(it.classSeal)) {
    const s = progress().classSeal;
    const stage = it.rarity === 'Epic' ? 3 : s?.stage === 2 ? 2 : 1;
    const cut = stage === 1 ? 0 : s?.cut || 0;
    const a = engraving(it.classSeal, stage, cut);
    const b = engraving(it.classSeal, stage, 1 - cut);
    html += line(prettyKey('v') + ' · On signature · ' + a.title, 'weaponArt') + line(a.text, 'equipPower');
    html += line((stage === 1 ? 'Trial II · Lv 20 · ' : 'Alternate · ') + b.title + ' · ' + b.text, 'inspectHint');
    html += line('Personal seal · ' + prettyKey('t') + ' to inspect engravings outside combat.', 'inspectHint');
  }
  const power = itemPower(it);
  if (power) {
    const shared = dual(player.classId, it) || it.equipSlot === 'trinket';
    html += line(power.text + (shared ? ' Matching copies share this effect.' : ''), 'equipPower');
  }
  if (it.set && !tierSets.has(it.set)) html += line(it.set, 'weaponArt');
  return html;
}
function useHint(it, mode, slot, pick) {
  if (mode === 'store') return it.classSeal ? 'Cannot share this personal seal' : 'Click to store in the shared chest';
  if (mode === 'take') return 'Click to take from the shared chest';
  if (mode === 'worn') {
    const remove = paired(family(slot)) || slot === 'offhand' || slot === 'cloak';
    return 'Click to browse' + (remove ? '   ·   Right-click to remove' : '');
  }
  if (mode === 'drop') return 'Move close and press ' + prettyKey('e') + ' to collect';
  if (mode !== 'bag') return '';
  if (it.tonic || it.id === 'item_potion_001') return it.tonic === 'apple' ? 'Click to eat' : 'Click to drink';
  if (!it.equipSlot) return '';
  if (!pick && (paired(it.equipSlot) || dual(player.classId, it))) {
    const a = equipmentSlot(player.classId, gear, it),
      b = equipmentSlot(player.classId, gear, it, true);
    return 'Click · ' + labels[a] + '     Shift-click · ' + labels[b];
  }
  return 'Click to equip';
}
function sheet(swap) {
  const result = sheetTotals(swap);
  result.interval = Number(
    recoveryTime(0, 1 + result.haste / 100, swap?.equipSlot === 'mainhand' ? swap.weapon : undefined).toFixed(2),
  );
  return result;
}
function gearDetail(it, slot, worn) {
  const bound = it.order || it.bound;
  const reason = worn
    ? ''
    : weaponLock(player.classId, it, slot, gear) ||
      (bound && bound !== player.classId ? 'Requires ' + classOf({ classId: bound }).name : '');
  const old = gear[slot],
    displaced = !worn && slot === 'mainhand' && twoHanded(it) && gear.offhand;
  const grip = handLabel(player.classId, it) || it.material || '';
  let body = pair(labels[slot], grip, 'inspectType');
  if (bound) body += line('Class · ' + classOf({ classId: bound }).name, 'inspectClass');
  if (it.twoHanded && it.set) body += line('Occupies both hands · Counts as 2 set pieces', 'inspectClass');
  if (reason) body += line(reason, 'statLoss');
  const before = sheet(),
    after = worn ? before : reason ? null : sheet({ ...it, equipSlot: slot });
  if (slot === 'mainhand' && after) {
    const ammo = { bow: 'Arrows', crossbow: 'Bolts', gun: 'Bullets' }[it.weapon];
    body += pair(
      (worn ? 'Total attack ' : 'New attack ') + after.attack,
      'Speed ' + after.interval.toFixed(2) + ' s',
      'inspectTempo',
    );
    if (ammo) body += line('Ammunition · ' + ammo, 'inspectClass');
  }
  const stats = Object.entries(it.stats || {}).filter(([, value]) => value);
  if (stats.length)
    body +=
      '<div class="inspectStats">' +
      stats.map(([k, v]) => line((v > 0 ? '+' : '') + v + unit(k) + ' ' + (title[k] || k))).join('') +
      '</div>';
  body += bonuses(it, slot);
  if (displaced && !reason) body += line('Returns ' + displaced.name + ' to your bag', 'statLoss');
  const preview = worn || reason ? gear : { ...gear, ...gearChange(slot, it) };
  const sets = [...new Set([it.set, old?.set, displaced?.set])].filter((name) => tierSets.has(name));
  const notes = sets.map((name) => tierNote(name, preview)).join('');
  const compare = worn ? '' : comparison(it, slot, old, before, after);
  return { body, notes, compare, reason };
}
export function itemCard({ item: it, mode, slot: pick, cost, lock }, other = false) {
  let info = '',
    compare = '',
    notes = '',
    price = '',
    reason;
  const slot = it.equipSlot && equipmentSlot(player.classId, gear, it, other, pick);
  const worn = mode === 'worn' || mode === 'enchant';
  if (it.equipSlot) {
    const detail = gearDetail(it, slot, worn);
    reason = detail.reason;
    info = detail.body;
    const source = treasures[it.treasureId];
    if (source) info += line('From ' + source.name + ' · ' + source.area, 'inspectType') + line(flourishText(it), 'equipPower');
    notes = detail.notes;
    compare = detail.compare;
    if (canSalvage(it)) price = pair('Salvage value', salvageGold(it) + ' gold', 'inspectPrice');
  } else {
    const desc = it.id === 'item_potion_001' ? 'Restores 30 health.' : TONICS[it.tonic]?.desc || it.description || it.desc;
    info = pair(it.type || 'Item', it.qty > 1 ? '×' + it.qty : '', 'inspectType') + line(desc, 'equipPower');
  }
  if (lock && lock !== reason) info += line(lock, 'statLoss');
  if (cost !== undefined)
    price = pair(
      mode === 'shop' ? 'Purchase price' : mode === 'enchant' ? 'Enchant price' : 'Forge price',
      cost + ' gold',
      'inspectPrice',
    );
  const lore = it.lore && !it.effect && !it.awakened ? line('“' + it.lore + '”', 'itemLore') : '';
  const action = reason && mode === 'bag' ? '' : line(useHint(it, mode, slot, pick), 'inspectHint');
  itemHoverTip.innerHTML =
    '<div class="folio"><div class="itemFace">' +
    face(it, slot, mode) +
    info +
    lore +
    price +
    action +
    '</div>' +
    (notes || compare ? '<div class="itemDetails">' + notes + compare + '</div>' : '') +
    '</div>';
}
