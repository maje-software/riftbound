// The player's forge shelves, recipe gates and a shared set summary for equipment and tooltips.
import './armours.css';
import { bag, gear, lootState, player } from '../core/state.js';
import { canPay, goldPrice } from '../items/loot.js';
import { costText } from '../items/shop.js';
import {
  ENCHANT,
  MOST_ENCHANTS,
  canSalvage,
  craftLock,
  enchantCost,
  enchantLock,
  forgeCosts,
  patternLocation,
  masterworkLock,
  greatLock,
  greatCost,
  salvageGold,
  salvageQuote,
} from '../items/forge.js';
import { rarityColors } from '../items/gear.js';
import {
  orders,
  pattern,
  orderSlots,
  patternLock,
  patternPrice,
  pieceCount,
  attunements,
  victories,
  awakeningLock,
  awakenings,
  awakeningCost,
  signatureKind,
} from '../items/regalia.js';
import { tierSets, greatWeapons } from '../items/sets.js';
import { setPowers, legendaryPower } from '../items/powers.js';
import { canWield, fitDrop, handLabel, weaponLock } from '../items/loadout.js';
import { patternsFor, lensCost } from '../items/reach.js';
import { weapons, weaponBase, arts } from '../player/armory.js';
import { classOf } from '../player/origins.js';
import { statLine } from '../items/attributes.js';
import { progress } from '../player/progress.js';
import { specOf } from '../player/talents.js';
import { atForge } from '../world/waypoints.js';
import { itemArt } from './icons.js';
import { prettyKey } from './bindings.js';
import { safe } from './html.js';

// Keep references only for the visible shelf. Never put multiplayer item data in attributes.
const inspections = [];
export const forgeInspection = (i) => inspections[i];
function inspectItem(item, mode, cost, index) {
  const sale = mode === 'salvage' ? { index, quote: salvageQuote(item) } : undefined;
  const i = inspections.push({ item, mode, cost, sale }) - 1;
  return ' data-tooltip="' + safe(item.name) + '" data-forge-item="' + i + '"';
}
const shelves = {
  order: 'Class armour',
  weapon: 'Weapons',
  legacy: 'Legendaries',
  craft: 'Relics',
  enchant: 'Enchant',
  salvage: 'Salvage',
};
let current = 'order';
export function setShelf(key) {
  if (Object.hasOwn(shelves, key)) current = key;
}
export function collection(worn = gear) {
  const cls = player.classId,
    order = orders[cls],
    spec = specOf(),
    n = pieceCount(worn, cls);
  if (!order) return;
  const pair = statLine(order.pair),
    full = spec ? spec.name + ' · ' + statLine(attunements[spec.id]) : 'Choose a talent tree to unlock its bonus.';
  return {
    name: order.set,
    material: order.material,
    n,
    pair,
    full,
    attuned: !!spec,
    echo: 'Every fourth primary cast removes 2s from signature recovery.',
    tiers: tierSets.get(order.set).tiers,
    proc: setPowers[cls].text,
  };
}
function ledger() {
  const c = collection();
  if (!c) return '';
  return (
    '<div class="threads"><div><strong>' +
    c.name +
    '</strong><span>' +
    classOf().name +
    ' · ' +
    c.material +
    ' · ' +
    c.n +
    '/13 equipped</span></div>' +
    '<div><span class="' +
    (c.n >= 2 ? 'unlocked' : '') +
    '">2 pieces · ' +
    c.pair +
    '</span><span class="' +
    (c.n >= 4 && specOf() ? 'unlocked' : '') +
    '">4 pieces · ' +
    c.full +
    '</span><small>' +
    c.echo +
    '</small>' +
    c.tiers
      .slice(2)
      .map(
        (t) =>
          '<span class="' + (c.n >= t.pieces ? 'unlocked' : '') + '">' + t.pieces + ' pieces · ' + statLine(t.stats) + '</span>',
      )
      .join('') +
    '<small>' +
    c.proc +
    '</small></div></div>'
  );
}
export function forgeView(btn) {
  const p = progress(),
    here = atForge(),
    id = player.classId,
    order = orders[id];
  inspections.length = 0;
  const top =
    '<div class="forgeTabs">' +
    Object.entries(shelves)
      .map(([key, name]) => '<button data-shelf="' + key + '" aria-pressed="' + (key === current) + '">' + name + '</button>')
      .join('') +
    '</div>' +
    '<div class="forgeStatus"><span>' +
    (here ? 'The forge is lit' : 'Stand at an attuned waypoint outside combat to forge') +
    '</span><b>◈ ' +
    lootState.coins +
    ' gold</b></div>';
  function card(it, detail, op, key, cost, lock = '', action = 'Forge') {
    const label = lock || (!here ? 'At forge' : !canPay(cost) ? 'Short on gold' : action);
    const staticRecipe = ['order', 'great', 'masterwork'].includes(op);
    const tip = staticRecipe
      ? inspectItem(it, 'forge', goldPrice(cost))
      : op === 'enchant'
        ? inspectItem(it, 'enchant', goldPrice(cost))
        : inspectItem(
            { name: it.name, rarity: it.rarity, type: 'Rolled when forged', description: detail },
            'forge',
            goldPrice(cost),
          );
    return (
      '<article class="forgeItem"' +
      tip +
      '><div class="forgeGem">' +
      itemArt(it) +
      '</div><div><b style="color:' +
      (rarityColors[it.rarity] || '#efcf84') +
      '">' +
      safe(it.name) +
      '</b> <small>' +
      safe(op === 'craft' ? '· any slot' : it.equipSlot ? '· ' + it.equipSlot : '') +
      '</small><p>' +
      safe(detail) +
      '</p><small>' +
      costText(cost) +
      '</small></div>' +
      btn(op, key, label, !!lock || !here || !canPay(cost)) +
      '</article>'
    );
  }
  let body = '';
  if (current === 'order') {
    body = !order
      ? '<p>Choose a class to see its patterns.</p>'
      : ledger() +
        orderSlots
          .map((slot, i) => {
            const it = pattern(id, slot),
              lock = patternLocation(slot) || patternLock(slot, p, player.level);
            return card(it, statLine(it.stats), 'order', slot, { coin: patternPrice[i] }, lock);
          })
          .join('') +
        '<p>Set bonuses follow your leading talent tree. Dungeon and world boss victories · ' +
        victories(p) +
        '</p>';
  }
  if (current === 'weapon') {
    body =
      '<p>Rare weapons roll near 150% of their base stats and gain a random bonus. Legendary weapons unlock a special attack.</p>' +
      weapons
        .filter((w) => w.cost && !weaponLock(id, weaponBase(w)))
        .sort((a, b) => Number(b.id === order?.weapon) - Number(a.id === order?.weapon))
        .map((w) =>
          card(
            { ...weaponBase(w), rarity: w.rarity },
            handLabel(id, weaponBase(w)) + ' · Base · ' + statLine(w.stats),
            'weapon',
            w.id,
            w.cost,
          ),
        )
        .join('');
    body +=
      '<h3>Two-handed set weapons</h3><p>Collect both hand pieces in your bag or on your character. Keep both originals. The new weapon counts as two pieces.</p>';
    for (const recipe of greatWeapons.values()) {
      if (recipe.order && recipe.order !== id) continue;
      const item = { ...recipe };
      fitDrop(item, id);
      body += card(
        item,
        item.set + ' · ' + handLabel(id, item) + ' · ' + statLine(item.stats),
        'great',
        item.set,
        greatCost,
        greatLock(item.set),
      );
    }
  }
  if (current === 'legacy') {
    if (order) {
      const [name, description] = awakenings[signatureKind(id, gear.mainhand)];
      const lock = awakeningLock(gear.mainhand, p, id);
      body =
        '<div class="oldEmber"><b>Awakening · ' +
        name +
        '</b><p>Every fifth primary cast · ' +
        description +
        '</p><small>Equip this weapon, open Vesperra’s Pearl Vault and defeat Nhal beneath the Sunken Crown. Keep your gems and enchants.</small><div>' +
        btn(
          'awaken',
          gear.mainhand?.id || '',
          lock || 'Awaken · ' + costText(awakeningCost),
          !!lock || !here || !canPay(awakeningCost),
        ) +
        '</div></div>';
    }
    body +=
      '<p>Finish The Second Moon with Tavi in Moonglass Reach to learn the weapon patterns. Your class can awaken ' +
      (id === 'ranger' ? 'Moonpiercer, Evensong or Cometfall' : order ? awakenings[order.weapon][0] : 'one pattern') +
      '.</p>';
    body += [...patternsFor(id)]
      .filter((w) => canWield(id, w.weapon))
      .map((w) => ({ ...w, rarity: 'Legendary' }))
      .sort((a, b) => Number(b.weapon === order?.weapon) - Number(a.weapon === order?.weapon))
      .map((w) =>
        card(
          w,
          handLabel(id, w) +
            ' · ' +
            statLine(w.stats) +
            ' · ' +
            prettyKey('x') +
            ' · ' +
            arts[w.weapon].name +
            ' · ' +
            arts[w.weapon].text +
            ' ' +
            (legendaryPower(w)?.text || ''),
          'masterwork',
          w.weapon,
          lensCost,
          masterworkLock(w, p),
        ),
      )
      .join('');
  }
  if (current === 'craft')
    body =
      '<p>Each recipe draws from the Hollow and Moonglass equipment tables. Your chosen rarity is guaranteed.</p>' +
      forgeCosts
        .map((cost, i) =>
          card(
            { name: ['Common', 'Rare', 'Epic'][i] + ' relic', rarity: ['Common', 'Rare', 'Epic'][i], equipSlot: 'ring' },
            'One random equipment slot',
            'craft',
            i,
            cost,
            craftLock(i, p),
            'Craft',
          ),
        )
        .join('');
  if (current === 'enchant')
    body =
      `<p>Each enchantment adds ${statLine(ENCHANT)} to an equipped item. An item takes up to ${MOST_ENCHANTS}.</p>` +
      Object.entries(gear)
        .filter(([, it]) => it)
        .map(([slot, it]) =>
          card(
            { ...it, equipSlot: slot },
            'Enchantments · ' + (it.enchant || 0) + '/' + MOST_ENCHANTS,
            'enchant',
            slot,
            enchantCost(it),
            enchantLock(it),
            'Enchant',
          ),
        )
        .join('');
  if (current === 'salvage')
    body =
      '<p>Salvage permanently removes an item from your bag. Legendary items, set pieces, unique finds and special effects are protected.</p>' +
      (bag
        .map((it, index) => ({ it, index }))
        .filter(({ it }) => canSalvage(it))
        .map(
          ({ it, index }) =>
            '<article class="forgeItem"' +
            inspectItem(it, 'salvage', undefined, index) +
            '>' +
            itemArt(it) +
            '<div><b>' +
            safe(it.name) +
            '</b><p>' +
            safe(statLine(it.stats)) +
            '</p></div>' +
            btn('salvage', it.id, 'Salvage · +' + salvageGold(it) + ' gold', !here) +
            '</article>',
        )
        .join('') || '<p>No salvageable equipment.</p>');
  return '<div class="forgeBook">' + top + body + '</div>';
}
