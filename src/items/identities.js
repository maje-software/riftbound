// Loot families share roll weights, never a display name across grades. Keep legacy rolls and IDs intact.
import { HOLLOW } from './sets.js';

const names = new Map();
function family(base, Common, Rare, Epic, Legendary) {
  names.set(base, { Common, Rare, Epic, Legendary });
}
family('Ramhide Mantle', 'Pasture Pads', 'Ramhide Mantle', 'Mantle of the Last Hunt', 'Horns of the First Ram');
family('Lantern Locket', 'Tin Keepsake', 'Lantern Locket', 'Vigil of the Drowned', 'The Last Sun');
family('Thorn Band', 'Twisted Briar', 'Thorn Band', 'Rimebound Knot', 'Seal of the Wild Hunt');
family('Bottled Aurora', 'Pocket Flint', 'Bottled Aurora', 'Hour of Twilight', 'Heart of Winter');
family('Veil of the Hollow', 'Pilgrim’s Hood', 'Mask of the Moor', 'Veil of the Hollow', 'Diadem of the Void');
family('Black Death Cuirass', 'Roadwarden Coat', 'Riveted Hauberk', 'Black Death Cuirass', 'Bastion of Dawn');
family('Nightreaver Gauntlets', 'Sentry Mitts', 'Nightreaver Gauntlets', 'Grips of the Pyre', 'Hands of the Sun');
family('Gravewalker Greaves', 'Padded Leggings', 'Gravewalker Greaves', 'Stormwatch Sabatons', 'Steps of the Fireborn');
family('Obsidian Heart', 'Wooden Guard', 'Obsidian Heart', 'Ward of the Reef', 'Mirror of Eternal Night');
family('Voidforged Hellfrost', 'Winter Iron', 'Frostwake', 'Voidforged Hellfrost', 'Solstice of Ice');
family('Starweave Cloak', 'Travel Wrap', 'Starweave Cloak', 'Tempest Cape', 'Midnight Constellation');

// Moonglass arms and the Ranger replacements use the same loot-table positions as before.
family('Waxwing', 'Willow Shortbow', 'Waxwing', 'Bough of Starlight', 'Archer’s Eclipse');
family('Dusk & Dawn', 'Paired Shivs', 'Dusk & Dawn', 'Twin Nightfalls', 'Mercy & Ruin');
family('The Long Night', 'Glass Rod', 'The Long Night', 'Sceptre of the Reef', 'Sky Without Stars');
family('Gatehouse Bell', 'Stone Mallet', 'Gatehouse Bell', 'Iron Requiem', 'The Final Toll');
family('Glimmerwake', 'Quayside Blade', 'Glimmerwake', 'Starfall Sabre', 'Blade of First Light');
family('Cup of Quiet Waters', 'Chipped Goblet', 'Cup of Quiet Waters', 'Chalice of Embers', 'Ocean in a Drop');
family('Moonsplitter', 'Forester’s Axe', 'Frostwood Hew', 'Moonsplitter', 'Winter’s Divide');
family('Mothkeeper’s Lantern', 'Bone Candle', 'Mothkeeper’s Lantern', 'The Pale Watch', 'Night of a Thousand Wings');
family('Nightjar Arbalest', 'Woodland Crossbow', 'Nightjar Arbalest', 'Stormstring', 'The Piercing Sun');
family('Long Night Musket', 'Brass Handgun', 'Long Night Musket', 'Starfire Carbine', 'Thunder at Midnight');
for (const [prefix, common, epic, legendary, pieces] of [
  ['Watchkeeper', 'Gate Sentry', 'Sun Guard', 'Dawn Sovereign', ['Visor', 'Coat', 'Vambraces', 'Boots', 'Buckler']],
  ['Glasswing', 'Rook', 'Night Moth', 'Frost Falcon', ['Cowl', 'Tunic', 'Grips', 'Striders', 'Quiver']],
  ['Dewweaver', 'Apprentice', 'Reef Oracle', 'Starcaller', ['Circlet', 'Mantle', 'Gloves', 'Leggings', 'Lens']],
]) {
  for (const piece of pieces) {
    const label = (title) => title + ' ' + piece;
    family(label(prefix), label(common), label(prefix), label(epic), label(legendary));
  }
}

for (const [base, rare] of [
  ['Tanner’s Gloves', 'Briarhide Gloves'],
  ['Ironcap', 'Riveted Sallet'],
  ['Quilted Mantle', 'Wolfhide Mantle'],
  ['Copper Coil', 'Ember Coil'],
  ['Wayfarer’s Cape', 'Greenwood Cape'],
  ['Roadworn Greaves', 'Iron Trail Greaves'],
  ['Woodsmoke Charm', 'Willow Charm'],
])
  family(base, base, rare);
for (const [rare, epic, legendary] of [
  ['Veyr’s Signet', 'Oath of the Black Knight'],
  ['Scabbard of the First Oath', 'The Widow’s Vow'],
  ['Kilnheart', 'Cinderheart Torque'],
  ['Auralon’s Elderbranch', 'Auralon’s Bloom'],
  ['Halo, Broken', 'Mended Halo', 'The Blinding Crown'],
  ['Open Arms', 'Hands of Mercy', 'Seraph’s Embrace'],
  ['Feather of the First Wing', 'Pinion of the Ascendant', 'Flight of the Fallen'],
])
  family(rare, undefined, rare, epic, legendary);
family('Pauldrons of the Widow', undefined, 'Widow’s Guard', 'Pauldrons of the Widow');
family('Singularity Edge', undefined, 'Shard of the Singularity', undefined, 'Singularity Edge');

export function relicName(name, rarity) {
  return names.get(name)?.[rarity] || name;
}
export function identifyRelic(item) {
  item.name = relicName(item.name, item.rarity);
  if (item.name === 'Veil of the Hollow' && item.rarity === 'Epic') item.set = HOLLOW;
}
export function restoreIdentity(item) {
  if (!item?.equipSlot || !item.id?.startsWith('shadow_relic_') || item.set) return;
  const prefix = item.rarity + ' ';
  if (item.name.startsWith(prefix)) item.name = item.name.slice(prefix.length);
  identifyRelic(item);
}
