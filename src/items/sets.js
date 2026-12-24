// Raid tailoring and shared set thresholds for the vendor, character sheet, comparisons and combat.
import { FACTIONS } from '../world/front.js';
import { orders, orderSlots } from './regalia.js';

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
  { pieces: 6, stats: { crit: 6 } },
  { pieces: 9, stats: { leech: 4 } },
  { pieces: 13, stats: { damage: 9 } },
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

// These eight pieces complement the five original world boss drops.
export const abyssFinery = [
  ['shoulders', 'Maws of the Deep', { attack: 15, defense: 8 }, 185],
  ['hands', 'Grasp of the Drowned', { attack: 16, leech: 3 }, 175],
  ['legs', 'Fathom Striders', { vitality: 32, haste: 6 }, 180],
  ['neck', 'Depthless Choir', { healing: 7, damage: 4 }, 120],
  ['ring', 'Oath of Salt', { attack: 8, crit: 4 }, 100],
  ['ring', 'Oath of Silence', { vitality: 16, haste: 5 }, 100],
  ['trinket', 'Blind Leviathan', { damage: 5, crit: 3 }, 145],
  ['trinket', 'Sunless Anchor', { reduction: 3, vitality: 14 }, 140],
];
export const warFinery = [
  ['shoulders', 'Antlers of Highcrown', 'Lumenfall Fans', { defense: 7, attack: 9 }, 150],
  ['chest', 'Sunward Cuirass', 'Mantle of the Night Court', { vitality: 34, attack: 9 }, 185],
  ['legs', 'Dawnguard Sabatons', 'Lunar Treads', { vitality: 22, defense: 6 }, 130],
  ['cloak', 'Royal Sunbanner', 'Train of the Blue Moon', { vitality: 18, haste: 5 }, 130],
  ['neck', 'Solstice Collar', 'Chain of Tides', { healing: 5, damage: 3 }, 100],
  ['ring', 'Crown Oath', 'Lunar Oath', { crit: 4, attack: 6 }, 90],
  ['ring', 'Kingsguard Seal', 'Moonsilk Seal', { haste: 4, vitality: 12 }, 90],
  ['trinket', 'Captured Sunrise', 'Captured Eclipse', { damage: 4, attack: 5 }, 115],
  ['trinket', 'Lion’s Medal', 'Moth’s Medal', { reduction: 3, vitality: 12 }, 115],
  ['offhand', 'Royal Sunshard', 'Lumenfall Crescent', { attack: 11, defense: 6 }, 145],
];
function thresholds(...stats) {
  return stats.map((s, i) => ({ pieces: [2, 4, 6, 9, 13][i], stats: s }));
}
export const tierSets = new Map([
  [UNBURNT, { size: vestments.length, tiers: unburntTiers, style: 'unburnt' }],
  [HOLLOW, { size: hollow.length, tiers: hollowTiers, style: 'hollow' }],
  [ABYSS, { size: 5 + abyssFinery.length, tiers: abyssTiers, style: 'abyss' }],
  [
    FACTIONS.sun.name,
    {
      size: 3 + warFinery.length,
      style: 'valedorn',
      tiers: thresholds({ defense: 8 }, { crit: 5 }, { leech: 4 }, { reduction: 4 }, { damage: 8 }),
    },
  ],
  [
    FACTIONS.moon.name,
    {
      size: 3 + warFinery.length,
      style: 'caelune',
      tiers: thresholds({ haste: 5 }, { damage: 4 }, { leech: 3 }, { crit: 6 }, { haste: 8 }),
    },
  ],
]);
const advanced = {
  warrior: [{ defense: 12 }, { crit: 7 }, { reduction: 5 }],
  ranger: [{ haste: 6 }, { crit: 6 }, { damage: 9 }],
  shadowstalker: [{ crit: 6 }, { haste: 7 }, { damage: 10 }],
  mage: [{ damage: 5 }, { haste: 8 }, { crit: 9 }],
  necromancer: [{ leech: 3 }, { haste: 7 }, { damage: 9 }],
  hemomancer: [{ healing: 8 }, { reduction: 4 }, { healing: 12, damage: 4 }],
};
for (const [id, order] of Object.entries(orders)) {
  tierSets.set(order.set, {
    size: orderSlots.length,
    order: id,
    style: id,
    tiers: thresholds(order.pair, null, ...advanced[id]),
  });
}

// A second weapon pattern for each set. Shared patterns take the wielder's form on grant.
const greatPatterns = {
  warrior: ['Cathedral Splitter', { attack: 38, vitality: 16, crit: 4 }, 'axe'],
  ranger: ['Thornspire Greatbow', { attack: 36, haste: 5, crit: 5 }],
  shadowstalker: ['The Final Verdict', { attack: 35, crit: 7, leech: 2 }],
  mage: ['Meridian of Stars', { attack: 37, haste: 7 }],
  necromancer: ['Dirge of the Nameless', { attack: 36, vitality: 16, spirit: 4 }],
  hemomancer: ['Bloodroot Crozier', { attack: 32, vitality: 24, healing: 8 }],
  hollow: ['Maw of the Hollow', { attack: 40, leech: 4, crit: 5 }],
  unburnt: ['Pyre of the Unburnt', { attack: 108, vitality: 42, crit: 14, haste: 8 }],
  abyss: ['Horizon Breaker', { attack: 89, vitality: 42, haste: 12, crit: 9 }],
  valedorn: ['Highcrown’s Wrath', { attack: 58, defense: 8, crit: 7 }],
  caelune: ['Lumenfall Eclipse', { attack: 56, haste: 8, leech: 3 }],
};
export const greatWeapons = new Map();
for (const [set, { style, order }] of tierSets) {
  const [name, stats, weapon] = greatPatterns[style];
  const rarity = ['unburnt', 'abyss', 'valedorn', 'caelune'].includes(style) ? 'Legendary' : 'Epic';
  greatWeapons.set(set, { name, stats, weapon, rarity, set, order, equipSlot: 'mainhand', twoHanded: true });
}
