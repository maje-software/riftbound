// Shared equipment recipes for one-off encounters and the testing menu.
export const eyeOfNight = {
  equipSlot: 'trinket',
  name: 'Vhoruun’s Black Sun',
  icon: '◉',
  stats: { vitality: 38, haste: 7, crit: 5 },
  lore: 'A star beneath the waves. Carry it to recharge the diving pulse two seconds faster.',
};
export const tidePearl = {
  equipSlot: 'trinket',
  name: 'Heart of Nacre',
  icon: '◉',
  stats: { vitality: 24, haste: 5, crit: 3 },
  lore: 'A city once drowned in silence. Its three voices still echo in this pearl.',
};
export const cinderwake = {
  equipSlot: 'trinket',
  name: 'Cinderwake Bell',
  icon: '♨',
  stats: { haste: 2, vitality: 5 },
  lore: 'Still warm. Shaken under water, it sounds like a forest fire.',
};
export const keeperSignet = {
  equipSlot: 'ring',
  name: 'Last Keeper’s Signet',
  icon: '◌',
  stats: { reduction: 1, crit: 2 },
  lore: 'Three stones, each etched with the name of a village saved.',
};
export const waystoneCompass = {
  name: 'Waystone Compass',
  icon: '✥',
  equipSlot: 'trinket',
  stats: { haste: 2, vitality: 4 },
  lore: 'Its needle points to the first fire you remember.',
};
export const provinceSignet = (p) => ({
  name: p.name + ' Signet',
  icon: '◌',
  equipSlot: 'ring',
  stats: {
    defense: p.kind === 'town' ? 5 : 3,
    damage: p.kind === 'outpost' ? 5 : 3,
    haste: p.kind === 'village' ? 3 : 2,
  },
});
export const bellkeeperKnot = {
  name: 'Bellkeeper’s Knot',
  equipSlot: 'ring',
  icon: '◌',
  stats: { crit: 2, reduction: 1 },
  lore: 'Braided from the last inch of the old bell rope.',
};
export const diverOath = {
  name: 'Oath of the Last Diver',
  equipSlot: 'ring',
  icon: '◌',
  stats: { haste: 6, leech: 4, damage: 5 },
  lore: 'The last name on the bell was yours.',
};
export const namelessLoop = { equipSlot: 'ring', icon: '◌', name: 'Loop of the Nameless', stats: { leech: 3, damage: 4 } };
export const exileBeacon = {
  equipSlot: 'trinket',
  name: 'Beacon of the Exiles',
  icon: '✦',
  stats: { damage: 5, healing: 8, haste: 3 },
};
export const keelguard = {
  equipSlot: 'shoulders',
  name: 'Keelguard',
  effect: 'hull',
  lore: 'After a hit below half health gain a shield worth 14% maximum health for 6 seconds. Once every 35 seconds.',
  icon: '▲',
  stats: { reduction: 4, vitality: 12 },
};
export const gyreSignet = {
  equipSlot: 'ring',
  name: 'Gyre Signet',
  effect: 'gyre',
  lore: 'Every fifth hit removes one second from secondary skill cooldowns.',
  icon: '◌',
  stats: { haste: 6, crit: 4 },
};
export const coralOath = {
  equipSlot: 'trinket',
  name: 'Coral Oath',
  effect: 'coral',
  lore: 'Every ten hits heal nearby allies for 5% of maximum health.',
  icon: '◆',
  stats: { damage: 6, healing: 8 },
};
export const hollowPearl = {
  equipSlot: 'trinket',
  icon: '◈',
  effect: 'eclipse',
  name: 'The Hollow Pearl',
  lore: 'Every eighth strike adds 60% damage and restores 6% maximum health.',
  stats: { leech: 3, damage: 5, healing: 8 },
};
export const stormbreaker = (level) => ({
  equipSlot: 'ring',
  name: "Stormbreaker's Coil",
  icon: '◌',
  stats: { haste: 4, reduction: 2, vitality: 8 + Math.min(14, Math.floor(level / 3)) },
  lore: 'One loop of copper that held the sky together. It hums just before the rain.',
});
export const blackwake = {
  name: 'Blackwake Shroud',
  equipSlot: 'cloak',
  icon: '♜',
  stats: { vitality: 8, haste: 3, reduction: 2 },
  lore: 'It drinks the light of the three captive fires.',
};
export const canticle = {
  name: 'Canticle of Glass',
  equipSlot: 'trinket',
  icon: '♫',
  stats: { leech: 2, healing: 4, reduction: 2 },
  lore: 'Held to the ear, it still rings four times.',
};
export const lilyCrown = {
  name: 'Star Lily Crown',
  equipSlot: 'head',
  icon: '✿',
  stats: { healing: 4, haste: 3, vitality: 6 },
  lore: 'A circlet of three dawns, plucked above the rain.',
};
export const kestrelBand = {
  name: 'Kestrel Band',
  equipSlot: 'ring',
  icon: '◌',
  stats: { crit: 3, haste: 4, damage: 2 },
  lore: 'Eight crossings, one unbroken breath.',
};
export const bottle = {
  name: 'A Letter in a Bottle',
  equipSlot: 'ring',
  icon: '◌',
  lore: 'Every page smells of oranges.',
  stats: { healing: 6, leech: 2, haste: 4 },
};
export const roanCompass = {
  equipSlot: 'trinket',
  name: 'Roan’s Compass',
  icon: '◆',
  lore: 'The needle always points back to Bellhaven.',
  stats: { damage: 4, healing: 8, crit: 2 },
};
