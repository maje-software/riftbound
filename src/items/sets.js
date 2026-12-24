// Raid tailoring and shared set thresholds for the vendor, character sheet, comparisons and combat.
export const UNBURNT = 'Vestments of the Unburnt';
export const ABYSS = 'Covenant of the Abyss';

// Keep the historical names and shop positions of the first six pieces.
export const vestments = [
  ['head', 'Crown of the Unburnt', { vitality: 60, attack: 24, crit: 8 }, 36],
  ['cloak', 'Mantle of the Unburnt', { vitality: 92, attack: 14, defense: 18 }, 48],
  ['hands', 'Hands of the Unburnt', { attack: 42, haste: 12 }, 36],
  ['legs', 'Stride of the Unburnt', { vitality: 60, attack: 18, haste: 16 }, 36],
  ['offhand', 'The Unfinished Sentence', { vitality: 50, attack: 32, defense: 12 }, 42],
  ['mainhand', 'Seraphel’s Last Tooth', { attack: 74, crit: 14, haste: 8 }, 66],
  ['chest', 'Heartplate of the Unburnt', { vitality: 96, defense: 22, attack: 16 }, 54],
  ['shoulders', 'Wings of the Unburnt', { vitality: 48, defense: 14, attack: 20 }, 42],
  ['neck', 'Canticle of the Unburnt', { vitality: 32, healing: 10, damage: 5 }, 30],
  ['ring', 'Ash Band of the Unburnt', { attack: 14, leech: 4 }, 24],
  ['ring', 'Dawn Signet of the Unburnt', { vitality: 32, crit: 6 }, 24],
  ['trinket', 'Censer of the Unburnt', { vitality: 42, reduction: 4 }, 30],
  ['trinket', 'Last Spark of the Unburnt', { attack: 18, damage: 5 }, 30],
];
export const abyssTiers = [
  { pieces: 2, stats: { defense: 10 } },
  { pieces: 4, stats: { haste: 12 } },
];
// The original six-piece bonus multiplies damage separately from additive equipment stats.
export const unburntPower = { pieces: 6, power: 15 };
export const unburntTiers = [
  { pieces: 2, stats: { defense: 14 } },
  { pieces: 4, stats: { haste: 15, crit: 8 } },
  unburntPower,
  { pieces: 9, stats: { leech: 5 } },
  { pieces: 13, stats: { reduction: 6 } },
];

// Bram carries the Hollow regalia. The veil can also roll on an Epic helm drop.
export const HOLLOW = 'The Hollow';
export const hollow = [
  ['head', 'Veil of the Hollow', { vitality: 20, attack: 6, haste: 4 }, 160],
  ['shoulders', 'Pinions of the Hollow', { vitality: 16, defense: 6, crit: 3 }, 145],
  ['cloak', 'Shroud of the Hollow', { vitality: 18, haste: 6, reduction: 2 }, 155],
  ['neck', 'Whisper of the Hollow', { healing: 6, damage: 4, vitality: 8 }, 110],
  ['chest', 'Heartguard of the Hollow', { vitality: 36, defense: 10, attack: 8 }, 210],
  ['hands', 'Talons of the Hollow', { attack: 12, crit: 5, haste: 3 }, 135],
  ['legs', 'Treads of the Hollow', { vitality: 24, defense: 6, haste: 5 }, 155],
  ['mainhand', 'Fang of the Hollow', { attack: 29, leech: 3, crit: 4 }, 240],
  ['offhand', 'Ward of the Hollow', { defense: 7, vitality: 18, attack: 7 }, 175],
  ['ring', 'Oath of the Hollow', { attack: 6, leech: 2 }, 100],
  ['ring', 'Coil of the Hollow', { crit: 4, haste: 4 }, 100],
  ['trinket', 'Eye of the Hollow', { damage: 4, crit: 3 }, 120],
  ['trinket', 'Echo of the Hollow', { healing: 5, reduction: 2, vitality: 9 }, 120],
];
export const hollowTiers = [
  { pieces: 2, stats: { haste: 5 } },
  { pieces: 4, stats: { crit: 5 } },
  { pieces: 6, stats: { leech: 3 } },
  { pieces: 9, stats: { reduction: 4 } },
  { pieces: 13, stats: { damage: 10 } },
];
export const tierSets = new Map([
  [UNBURNT, { size: vestments.length, tiers: unburntTiers }],
  [HOLLOW, { size: hollow.length, tiers: hollowTiers }],
  [ABYSS, { size: 5, tiers: abyssTiers }],
]);
