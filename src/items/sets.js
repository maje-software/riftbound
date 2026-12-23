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
