// Relative weights for one supply draw. Keep the journal and the actual roll together.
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

export const supplyPool = (kind) => mobLootTables[kind] || commonLootTable;
export const supplyChance = (kind, rare) => (rare ? 0.96 : kind === 'demon' || kind === 'demonArcher' ? 0.78 : 0.58);

// Supply labels describe what arrives in the purse, including older material records.
export const value = { coin: 1, bone: 1, hide: 1, frostCrystal: 4, lightMote: 12, graveDust: 6, trophy: 35, marks: 8 };
