// Moonwright drops. The weapon subtype controls the equipped model, icon and any Legendary art.
export const moonArms = [
  ['bow', 'Waxwing', { attack: 13, haste: 5 }],
  ['knives', 'Dusk & Dawn', { attack: 11, crit: 7 }],
  ['staff', 'The Long Night', { attack: 15, vitality: 7 }],
  ['hammer', 'Gatehouse Bell', { attack: 12, defense: 8 }],
  ['sword', 'Glimmerwake', { attack: 14, crit: 3 }],
  ['chalice', 'Cup of Quiet Waters', { attack: 7, vitality: 24, haste: 4 }],
  ['axe', 'Moonsplitter', { attack: 18 }],
  ['skull', 'Mothkeeper’s Lantern', { attack: 11, haste: 6, crit: 2 }],
].map(([weapon, name, stats]) => ({ weapon, name, stats, equipSlot: 'mainhand', icon: '⚔' }));
const sets = [
  ['Watchkeeper', ['Visor', 'Coat', 'Vambraces', 'Boots', 'Buckler'], ['defense', 7], ['vitality', 12]],
  ['Glasswing', ['Cowl', 'Tunic', 'Grips', 'Striders', 'Quiver'], ['crit', 4], ['attack', 5]],
  ['Dewweaver', ['Circlet', 'Mantle', 'Gloves', 'Leggings', 'Lens'], ['haste', 5], ['vitality', 10]],
];
export const moonGear = [
  ...moonArms,
  ...sets.flatMap(([prefix, names, [first, n], [second, v]]) =>
    names.map((label, i) => ({
      equipSlot: ['head', 'chest', 'hands', 'legs', 'offhand'][i],
      icon: ['♜', '⬟', '✊', '♟', '◆'][i],
      name: prefix + ' ' + label,
      stats: { [first]: n + (i % 3), [second]: v + (i === 1 ? 5 : 0) },
    })),
  ),
];

// Keep the same roll boundaries in old worlds. A ranger finds the hunter's
// versions of Moonwright weapons in Reach chests and on the local elites.
const hunterGear = [...moonGear];
hunterGear[1] = { ...moonArms[1], weapon: 'crossbow', name: 'Nightjar Arbalest', stats: { attack: 16, crit: 6 } };
hunterGear[2] = { ...moonArms[2], weapon: 'gun', name: 'Long Night Musket', stats: { attack: 11, haste: 7 } };
export const moonPool = (id) => (id === 'ranger' ? hunterGear : moonGear);

// The keeper's original master patterns. Complete the observatory chain and earn enough gold for each.
export const lensCost = { lightMote: 54, trophy: 20, frostCrystal: 32, coin: 300 };
export const masterworks = [
  ['bow', 'Moonpiercer', { attack: 58, crit: 11, haste: 9 }],
  ['staff', 'Orris’s Orrery', { attack: 55, haste: 17, vitality: 18 }],
  ['knives', 'Twilight & Midnight', { attack: 52, crit: 17, haste: 8 }],
  ['axe', 'The Last Watch', { attack: 60, defense: 10, vitality: 22 }],
  ['skull', 'Remembrance', { attack: 54, crit: 9, vitality: 38 }],
  ['chalice', 'The Vein of Stars', { attack: 40, haste: 15, vitality: 76 }],
].map(([weapon, name, stats]) => ({ weapon, name, stats, equipSlot: 'mainhand', icon: '⚔' }));

const rangerWorks = [
  masterworks[0],
  { weapon: 'crossbow', equipSlot: 'mainhand', name: 'Evensong', stats: { attack: 64, crit: 13, haste: 3 } },
  { weapon: 'gun', equipSlot: 'mainhand', name: 'Cometfall', stats: { attack: 53, haste: 14, crit: 11 } },
];
export const patternsFor = (id) => (id === 'ranger' ? rangerWorks : masterworks);
