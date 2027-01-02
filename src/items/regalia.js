// Class armour, its adaptive set bonuses and the final Moonwright awakenings.
import { family, ranged, twoHanded } from './loadout.js';
import { affinity } from './attributes.js';

export const orders = {
  warrior: {
    set: 'Iron Choir',
    material: 'Plate',
    weapon: 'axe',
    pieces: ['Fists of the Forge', 'Quarry Greaves', 'Crown of Nails', 'The Bellfounder'],
    stats: [
      { attack: 6, defense: 3 },
      { vitality: 14, defense: 3 },
      { crit: 4, vitality: 19 },
      { vitality: 35, defense: 7, attack: 8 },
    ],
    pair: { reduction: 4 },
    lore: 'Every dent rings a different note.',
  },
  ranger: {
    set: 'Briarwatch',
    material: 'Scale',
    weapon: 'bow',
    pieces: ['Fletcher’s Grips', 'Trackless Boots', 'Hawk-Eye Hood', 'Willow Brigandine'],
    stats: [
      { haste: 4, attack: 4 },
      { crit: 3, vitality: 11 },
      { damage: 4, attack: 8 },
      { vitality: 22, attack: 10, crit: 6 },
    ],
    pair: { crit: 4 },
    lore: 'Nothing in the thicket stirs when the watch passes.',
  },
  shadowstalker: {
    set: 'The Last Witness',
    material: 'Leather',
    weapon: 'knives',
    pieces: ['Locksmith’s Touch', 'The Quiet Step', 'Mask of a Stranger', 'The Widow’s Coat'],
    stats: [
      { crit: 4, attack: 5 },
      { haste: 4, vitality: 10 },
      { leech: 2, attack: 8 },
      { haste: 6, attack: 12, vitality: 18 },
    ],
    pair: { leech: 3 },
    lore: 'The name sewn inside belongs to someone else.',
  },
  mage: {
    set: 'Cobalt Observatory',
    material: 'Silk',
    weapon: 'staff',
    pieces: ['Sundial Gloves', 'Stargazer’s Slippers', 'Night Compass', 'Robe of the Zenith'],
    stats: [
      { haste: 4, attack: 4 },
      { vitality: 12, crit: 3 },
      { crit: 5, attack: 7 },
      { damage: 5, vitality: 20, haste: 5 },
    ],
    pair: { haste: 5 },
    lore: 'The constellations shift when the wearer dreams.',
  },
  necromancer: {
    set: 'The Borrowed Choir',
    material: 'Bone',
    weapon: 'skull',
    pieces: ['Cryptkeeper’s Claws', 'Mourning Treads', 'Pale Diadem', 'Coffin Vestments'],
    stats: [
      { spirit: 2, attack: 5 },
      { defense: 3, vitality: 13 },
      { haste: 4, spirit: 3 },
      { attack: 10, vitality: 24, crit: 5 },
    ],
    pair: { damage: 5 },
    lore: 'The choir remembers the verses that the living forgot.',
  },
  hemomancer: {
    set: 'House Vermilion',
    material: 'Velvet',
    weapon: 'chalice',
    pieces: ['Surgeon’s Cuffs', 'Veinbound Leggings', 'Rose of Mercy', 'Heartkeeper’s Gown'],
    stats: [
      { healing: 5, attack: 3 },
      { intellect: 3, vitality: 14 },
      { intellect: 4, haste: 5 },
      { vitality: 30, healing: 9, damage: 4 },
    ],
    pair: { healing: 9 },
    lore: 'A second pulse answers from the seams.',
  },
};
export const attunements = {
  arms: { damage: 9 },
  fury: { haste: 7, leech: 3 },
  guardian: { reduction: 7 },
  marksmanship: { crit: 8, damage: 3 },
  beastmastery: { damage: 8, leech: 2 },
  survival: { haste: 5, reduction: 4 },
  assassination: { crit: 6, damage: 5 },
  subtlety: { damage: 7, reduction: 3 },
  duelist: { haste: 8, leech: 3 },
  arcane: { haste: 8, damage: 3 },
  fire: { crit: 6, damage: 5 },
  frost: { reduction: 4, damage: 6 },
  death: { damage: 7, crit: 4 },
  legion: { damage: 8, haste: 4 },
  blood: { leech: 5, healing: 9 },
  pulse: { healing: 10, haste: 5 },
  aegis: { healing: 8, reduction: 5 },
  covenant: { healing: 8, damage: 7 },
};
export const patternSlots = ['hands', 'legs', 'head', 'chest'];
// The four original armour recipes remain the entry point. Pattern IDs identify
// individual designs, even when both designs fit either ring or trinket slot.
export const orderSlots = [
  ...patternSlots,
  'shoulders',
  'cloak',
  'neck',
  'ring',
  'ring2',
  'trinket',
  'trinket2',
  'mainhand',
  'offhand',
];
export const patternPrice = [18, 32, 95, 220, 125, 145, 90, 70, 90, 90, 120, 230, 155];
const extensions = {
  warrior: [
    'Foundry Towers',
    'Apron of the Anvil',
    'Bronze Throat',
    'Bell Metal Band',
    'Signet of the Smith',
    'Pocket Crucible',
    'First Hammerfall',
    'Choirbreaker',
    'Cathedral Guard',
  ],
  ranger: [
    'Kestrel Wings',
    'Briarwatch Hide',
    'Pendant of the Hart',
    'Watchthorn Loop',
    'Band of the Swift',
    'Pinecone Whistle',
    'Seed of the Thicket',
    'Briarwatch Longbow',
    'Briarwatch Quiver',
  ],
  shadowstalker: [
    'Raven Mantlets',
    'Curtain of Silence',
    'Stolen Breath',
    'False Seal',
    'Widow’s Loop',
    'Blank Warrant',
    'Last Confession',
    'Hushblade',
    'Alibi',
  ],
  mage: [
    'Zodiac Arches',
    'Chart of the Sky',
    'Astral Meridian',
    'Ring of Apogee',
    'Ring of Perigee',
    'Blue Astrolabe',
    'Fallen Comet',
    'Celestial Axis',
    'Book of Orbits',
  ],
  necromancer: [
    'Reliquary Spires',
    'Pall of the Choir',
    'Vertebrae Chain',
    'Gravekeeper’s Band',
    'Mourning Seal',
    'Chipped Soulstone',
    'Voiceless Hymn',
    'Last Chorister',
    'Book of Epitaphs',
  ],
  hemomancer: [
    'Rose Petal Mantle',
    'Vermilion Train',
    'Garnet Pulse',
    'Pulsekeeper’s Band',
    'Red Vow',
    'Heart in Glass',
    'Surgeon’s Rose',
    'Grail of Mercy',
    'Ledger of Veins',
  ],
};
const additions = [
  { vitality: 16, defense: 6 },
  { vitality: 20, haste: 5 },
  { attack: 6, crit: 4 },
  { attack: 5, haste: 3 },
  { vitality: 12, crit: 3 },
  { attack: 5, damage: 3 },
  { vitality: 12, reduction: 2 },
  { attack: 26, crit: 4 },
  { attack: 7, vitality: 16 },
];
for (const [id, order] of Object.entries(orders)) {
  order.pieces.push(...extensions[id]);
  order.stats.push(...additions);
}
// Every dungeon and world boss. bossFell() (items/gear.js) records one under its id and complains about an id missing here.
// (The same record also holds other things done once: vows, letters, pennants.)
export const bossIds = [
  'spool', 'shutter', 'inkwake',
  ...['belfry', 'mine', 'warren', 'verdant', 'blood', 'horror', 'matriarch', 'void', 'maw', 'nhal'],
  ...['orun', 'orryx', 'hemon', 'greenbell', 'bluebell', 'vaelrath', 'vorrakai', 'beacon', 'briar', 'gravemaw', 'orison'],
];
export const victories = (p) => bossIds.filter((id) => p.bosses?.includes(id)).length;
export function patternLock(slot, p, level) {
  const wins = victories(p);
  if (slot === 'legs' && !wins && p.chests < 2 && level < 3) return 'Open 2 chests or reach level 3';
  if (slot === 'head' && wins < 1) return 'Clear a dungeon or world boss';
  if ((slot === 'chest' || !patternSlots.includes(slot)) && wins < 2) return 'Clear 2 different dungeons or world bosses';
  return '';
}
export function pattern(id, slot) {
  const order = orders[id],
    i = orderSlots.indexOf(slot);
  if (!order || i < 0) return;
  const item = {
    order: id,
    set: order.set,
    bound: id,
    material: order.material,
    equipSlot: family(slot),
    weapon: slot === 'mainhand' || (id === 'shadowstalker' && slot === 'offhand') ? order.weapon : undefined,
    name: order.pieces[i],
    lore: order.lore,
    stats: { ...order.stats[i] },
    rarity: i >= 3 ? 'Epic' : 'Rare',
  };
  affinity(item, id);
  return item;
}
// Identical daggers may be worn together. Like duplicate rings they count only once toward a set.
export function setContribution(worn, slot) {
  const it = worn[slot];
  if (!it?.set) return;
  const other = slot === 'ring2' ? worn.ring : slot === 'trinket2' ? worn.trinket : slot === 'offhand' ? worn.mainhand : null;
  if (other?.set !== it.set || other.name !== it.name) return it.set;
}
// A matching great weapon occupies two set slots but grants its item stats only once.
export function setWeight(worn, slot) {
  return slot === 'mainhand' && !worn.offhand && twoHanded(worn.mainhand) ? 2 : 1;
}
export function countSet(worn, name) {
  let n = 0;
  if (name) for (const slot in worn) if (setContribution(worn, slot) === name) n += setWeight(worn, slot);
  return n;
}
export function pieceCount(worn, id) {
  return orders[id] ? countSet(worn, orders[id].set) : 0;
}
export const signatureKind = (id, it) => (id === 'ranger' && ranged(it?.weapon) ? it.weapon : orders[id]?.weapon);
export const awakenings = {
  gun: ['Cometfall', 'Three seeking rounds chase nearby enemies for 55% attack each.'],
  crossbow: ['Evensong', 'Fire a three-bolt seeking volley for 55% attack each.'],
  bow: ['Moonpiercer', 'Fire three seeking arrows, each dealing 55% attack.'],
  staff: ['Orris’s Orrery', 'Recover 1.5 seconds on skills 2–5 and restore 6 Ember.'],
  axe: ['The Last Watch', 'Gain a shield worth 10% of maximum health for four seconds.'],
  knives: ['Twilight & Midnight', 'Hurl three poisoned knives in a fan.'],
  skull: ['Remembrance', 'Call a wraith for five seconds.'],
  chalice: ['The Vein of Stars', 'Restore 6% maximum health to allies within 330, including yourself.'],
};
export const awakeningCost = { coin: 320 };
export function awakeningLock(weapon, p, id) {
  const kind = signatureKind(id, weapon);
  if (!kind) return 'Choose a class first';
  if (!weapon || weapon.rarity !== 'Legendary' || weapon.weapon !== kind || weapon.name !== awakenings[kind][0])
    return 'Equip ' + awakenings[kind][0];
  if (weapon.awakened) return 'Already awakened';
  if (!p.bosses?.includes('pearlVault')) return 'Open the Pearl Vault in Vesperra';
  if (!p.bosses?.includes('nhal')) return 'Defeat Nhal beneath the Sunken Crown';
  return '';
}
