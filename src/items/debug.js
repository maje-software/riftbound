// Testing catalogue. Only local recipe IDs cross the wire, never stats, quantities or a target player.
import { treasures, treasureItem } from './treasures.js';
import { bag, curSlot, gear, newPlayerTemplate, player, state } from '../core/state.js';
import { BAG_LIMIT } from '../core/validation.js';
import { emit, uiChanged } from '../core/events.js';
import { trimTalents } from '../player/talents.js';
import { gainXp, changeLevel } from '../player/progress.js';
import { weapons, weaponBase } from '../player/armory.js';
import { CLASS_DEFS } from '../player/classes.js';
import { MOUNTS, learnMount } from '../player/mounts.js';
import { serviceRewards } from '../player/service.js';
import { BOOK, firstWeapon, grantQuestRelic, questRelic } from '../quests/journey.js';
import { FINDS } from '../quests/book/finds.js';
import { provinces } from '../world/provinces.js';
import { relic as hourglass } from '../encounters/archive.js';
import { relic as vein } from '../encounters/hemon.js';
import { prizes as arena } from '../encounters/arena.js';
import { relics as dungeon } from '../encounters/dungeon.js';
import { relics as refuges } from '../encounters/refuges.js';
import { PRIZES as dragons } from '../encounters/wyrm.js';
import { LIGHT_LOOT } from '../encounters/maw.js';
import { warrenRelic } from '../encounters/warren.js';
import { eyeOfNight, tidePearl } from './prizes.js';
import { cacheRelics, engineRelics, voidRelic } from './helixLoot.js';
import { tongue } from '../encounters/gravemaw.js';
import { HEART } from '../encounters/works.js';
import * as prizes from './prizes.js';
import { evidenceTaken, fieldGear, fieldPattern, leaveEvidence } from './field.js';
import { addRelic, grantPattern, equipGeneratedSet, equipmentBases, namedRelics, POWER } from './gear.js';
import { collectLoot, grantCurrency, lootItems, pickupGold } from './loot.js';
import { moonPool, patternsFor } from './reach.js';
import { pattern, orderSlots } from './regalia.js';
import { spareKnife, twoHanded } from './loadout.js';
import { relicName } from './identities.js';
import { ABYSS, tierSets, greatWeapons } from './sets.js';
import { giveTonic, TONICS } from './tonics.js';
import { learnSeal, sealItem } from './classSeals.js';
import { kestrelWeapon } from './kestrelPlans.js';
import { VENDORS } from './vendors.js';

// Off-hand keepsakes change slot when the hero changes class or equips a two-handed weapon.
export const debugProfile = () => player.classId + '/' + twoHanded(gear.mainhand);
let catalogue;
export function debugItems() {
  if (catalogue) return catalogue;
  const list = new Map();
  function add(item, source, give, group = item.equipSlot, can) {
    const id = [group, item.name, item.rarity || ''].join('/');
    list.set(id, { id, item, source, give, group, can });
  }
  // Keep the original recipe ID across hosts and guests. Resolve the displayed slot for the current hero.
  function keepsake(preview, source) {
    const { name, rarity } = preview();
    const id = ['offhand', name, rarity].join('/');
    list.set(id, {
      id,
      source,
      get item() {
        return preview();
      },
      get group() {
        return preview().equipSlot;
      },
      give: () => addRelic(preview(), rarity),
    });
  }
  function fixed(base, rarity, source) {
    add({ ...base, rarity }, source, () => grantPattern(base, rarity));
  }
  function rolled(base, rarity, source) {
    add({ ...base, name: relicName(base.name, rarity), rarity }, source, () => addRelic(base, rarity));
  }

  // The template is captured before choosing a hero. Every spawn needs a fresh equipment ID.
  for (const [equipSlot, item] of Object.entries(newPlayerTemplate.gear))
    if (item) fixed({ ...item, equipSlot, weapon: equipSlot === 'mainhand' ? 'knives' : item.weapon }, item.rarity, 'Starter');
  fixed(spareKnife, 'Poor', 'Shadowstalker');
  for (const [id, origin] of Object.entries(CLASS_DEFS)) {
    fixed(
      { ...origin.start, bound: id, equipSlot: 'mainhand', stats: {}, lore: 'The weapon of your chosen origin.' },
      'Poor',
      origin.name,
    );
    fixed(firstWeapon(origin), 'Common', origin.name);
    fixed(kestrelWeapon(id), 'Rare', 'Kestrel Bell · ' + origin.name);
    for (const stage of [1, 3]) {
      add(
        sealItem(id, stage),
        'Class trials · ' + origin.name,
        () => learnSeal(stage),
        'trinket',
        () => {
          if (player.classId !== id) return 'Requires ' + origin.name;
          if (curSlot.progress.classSeal?.stage >= stage) return 'Already learned';
        },
      );
    }
    for (const slot of orderSlots) {
      const base = pattern(id, slot);
      fixed(base, base.rarity, origin.name);
    }
  }
  for (const base of equipmentBases) for (const rarity of Object.keys(POWER)) rolled(base, rarity, 'World drop');
  for (const base of new Set([...moonPool(), ...moonPool('ranger')]))
    for (const rarity of ['Common', 'Rare', 'Epic']) rolled(base, rarity, 'Moonglass Reach');
  for (const [id, table] of Object.entries(treasures))
    if (!table.firstRelic || id === 'nightKite') fixed(treasureItem(id), table.item.rarity, table.name);
  for (const recipe of fieldGear) {
    fixed(fieldPattern(recipe, false), 'Common', 'Field');
    fixed(fieldPattern(recipe, true), 'Rare', 'Field');
  }
  for (const w of weapons) rolled(weaponBase(w), w.rarity, 'Armoury');
  for (const w of new Set([...patternsFor(), ...patternsFor('ranger')]))
    fixed({ ...w, lore: 'A white spark from the Maw, sealed beneath Moonglass.' }, 'Legendary', 'Masterwork');
  for (const q of BOOK) {
    if (q.carry) keepsake(() => questRelic(q), q.title);
    else if (q.reward?.relic) add(questRelic(q), q.title, () => grantQuestRelic(q));
  }
  for (const base of serviceRewards()) rolled(base, base.rarity, base.set);
  for (const p of provinces) fixed(prizes.provinceSignet(p), 'Rare', 'Garrison');
  for (const base of [prizes.cinderwake, prizes.keeperSignet, prizes.waystoneCompass, prizes.bellkeeperKnot])
    fixed(base, 'Common', 'Adventure');
  for (const base of [
    prizes.canticle,
    prizes.lilyCrown,
    prizes.kestrelBand,
    prizes.bottle,
    prizes.roanCompass,
    prizes.namelessLoop,
    prizes.exileBeacon,
    prizes.keelguard,
    prizes.gyreSignet,
    prizes.coralOath,
  ])
    rolled(base, 'Rare', 'Adventure');
  rolled(prizes.diverOath, 'Epic', 'Adventure');
  rolled(prizes.hollowPearl, 'Epic', 'Sunken Crown');
  fixed(prizes.blackwake, 'Rare', 'Blackwake');
  add({ ...prizes.stormbreaker(1), rarity: 'Rare' }, 'Orun · scales with level', () =>
    grantPattern(prizes.stormbreaker(player.level), 'Rare'),
  );

  for (const base of Object.values(namedRelics))
    rolled({ ...base, set: ABYSS, lore: 'A unique relic claimed from a world boss.' }, base.rarity, ABYSS);
  rolled(namedRelics.void, 'Rare', 'Void');
  for (const base of Object.values(refuges)) fixed(base, 'Rare', 'Refuge');
  for (const [id, base] of Object.entries(dragons))
    fixed(base, id === 'greenbell' || id === 'bluebell' ? 'Rare' : 'Legendary', 'Kiln of Kings');
  fixed(eyeOfNight, 'Legendary', 'Starless Trench');
  fixed(tidePearl, 'Epic', 'Glasswater Lagoon');
  fixed(tongue, 'Epic', 'Gravemaw');
  fixed(voidRelic, voidRelic.rarity, 'The Void March');
  for (const relic of [...engineRelics, ...cacheRelics]) fixed(relic, relic.rarity, 'The Helix Engine');
  for (const base of [hourglass, vein]) fixed(base, 'Legendary', 'Boss');
  for (const base of arena) for (const rarity of ['Rare', 'Epic']) rolled(base, rarity, 'Arena');
  for (const base of dungeon) rolled(base, 'Rare', 'Verdant Covenant');
  rolled(dungeon[2], 'Epic', 'Verdant Covenant');
  for (const base of LIGHT_LOOT) for (const rarity of ['Rare', 'Epic', 'Legendary']) rolled(base, rarity, 'Maw');
  keepsake(() => ({ ...warrenRelic(), rarity: 'Rare' }), 'Warren');
  rolled({ ...HEART, lore: 'Its second hand still points to the fire.' }, 'Rare', 'Works');

  for (const vendor of Object.values(VENDORS))
    for (const w of vendor.wares) {
      if (w.equipSlot) add(w, w.set || vendor.title, w.give);
      else if (w.cut) add(w, 'Socket worn ' + w.cut, w.give, 'gem', w.can);
      else if (['satchel', 'riftbook', 'sunbook', 'parcel', 'coffer', 'horseshoes'].includes(w.art))
        add(w, 'Use immediately', w.give, 'goods', w.can);
    }
  const potion = newPlayerTemplate.bag.find((it) => it.id === 'item_potion_001');
  add(
    potion,
    'Healing',
    () => {
      bag.push(structuredClone(potion));
      uiChanged('bag');
    },
    'consumable',
  );
  for (const [tonic, t] of Object.entries(TONICS)) add({ ...t, tonic }, 'Consumable', () => giveTonic(tonic), 'consumable');
  for (const [type, t] of Object.entries(lootItems)) {
    const gold = pickupGold({ type });
    add(
      t,
      gold ? '+' + gold + ' gold' : t.kind === 'weapon' ? 'Unlock Bloodchain' : 'Use immediately',
      () => collectLoot({ type, x: player.x, y: player.y }),
      t.kind === 'weapon' ? 'mainhand' : 'pickup',
    );
  }
  for (const [id, m] of Object.entries(MOUNTS)) add({ ...m, art: id }, 'Learn and select', () => learnMount(id), 'mount');
  for (const q of FINDS)
    add(
      q.find,
      'Drop at feet · ' + q.title,
      () => leaveEvidence(player, q),
      'evidence',
      () => evidenceTaken(q) && 'Already found or on the ground',
    );
  for (const base of greatWeapons.values()) fixed(base, base.rarity, 'Two-handed set weapon');
  catalogue = list;
  return list;
}

function feedback(message) {
  emit({ type: 'ui', what: 'debugResult', message });
}
export const maxDebugLevel = 999;
export function debugSets() {
  const sets = new Map();
  for (const [name, set] of tierSets) if (!set.order || set.order === player.classId) sets.set(name, set.size);
  return sets;
}

function grantSet(name, heavy) {
  const size = debugSets().get(name);
  if (!size) return;
  const start = bag.length;
  if (start + size > BAG_LIMIT) return feedback('Make room in your bag first');
  for (const entry of debugItems().values()) {
    const it = entry.item;
    if (it.set !== name) continue;
    if ((it.equipSlot === 'mainhand' || it.equipSlot === 'offhand') && !!it.twoHanded !== heavy) continue;
    entry.give();
  }
  if (!equipGeneratedSet(start, name, heavy ? size - 1 : size)) {
    bag.length = start;
    return feedback('Could not equip a full set');
  }
  feedback(name + ' · ' + size + ' pieces equipped');
}
export function debugGrant({ id, level, set }) {
  if (!state.started || state.dead || state.downed) return;
  if (id === 'equipSet' || id === 'equipGreatSet') return grantSet(set, id === 'equipGreatSet');
  if (id === 'setLevel') {
    if (!Number.isInteger(level) || level < 1 || level > maxDebugLevel) return;
    if (level === player.level) return feedback('Already at level ' + level);
    const released = trimTalents(level);
    player.xp = 0;
    changeLevel(level);
    uiChanged('skills');
    return feedback('Level ' + level + (released ? ' · ' + released + ' excess talent ranks removed' : ''));
  }
  if (id === 'gold') {
    grantCurrency('coin', 10000);
    return feedback('+10,000 gold');
  }
  if (id === 'level') {
    gainXp(player.nextXp - player.xp);
    return feedback('Level ' + player.level + ' · +1 talent point');
  }
  const entry = debugItems().get(id);
  if (!entry) return;
  if (bag.length >= BAG_LIMIT) return feedback('Bag full');
  const why = entry.can?.();
  if (why) return feedback(why);
  entry.give();
  feedback('Granted · ' + entry.item.name);
}
