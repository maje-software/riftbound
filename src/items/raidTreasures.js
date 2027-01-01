// Personal finds in the Kiln, Maw, Court, Archive and Helix. Each key is permanent save data.
const raid = { group: 'Raid', odds: 0.2, pity: 5 };
const bells = { ...raid, owner: 'On the bell floor', repeat: true };
const kiln = { ...bells, area: 'Kiln of Kings' };
const maw = { ...raid, area: 'The Cleansing Maw', owner: 'Inside the Maw' };
const seal = (room) => ({
  ...maw,
  base: `Break the seal in ${room} for 28 gold and a 25% heal. Each pair adds a pillar.`,
});
const court = {
  ...raid,
  area: 'The Blood Court',
  owner: 'Alive on this floor',
  base: 'Clear the floor to open the stair, heal 26% and restore 25 Ember.',
};
const engine = { ...raid, area: 'The Helix Engine', owner: 'Aboard the Engine' };
const trial = (jobs, foes) => ({
  ...engine,
  odds: 0.1,
  pity: 8,
  base: `Finish ${jobs}. One roll per checkpoint. Individual ${foes} carry no loot.`,
});
const district = (first, second) => ({
  ...engine,
  base: `Disconnect both relays to power the lift. Two optional caches give ${first} and ${second}. Each cache item is yours once.`,
});

const jewel = (name, equipSlot, stats, lore, rarity = 'Epic') => ({ name, equipSlot, stats, lore, rarity });

// Indexed by existing variant, room or model. A shared trial table covers each of the two objectives per deck.
export const chapelFind = ['mawAsh', 'mawRain', 'mawBriars', 'mawSun'];
export const courtFind = ['courtBlades', 'courtInk', 'courtPulse'];
export const guardianFind = ['helixKestrel', 'helixMolt', 'helixTwins', 'helixCantor', 'helixGardener', 'helixJanus', 'orison'];
export const trialFind = ['launchCrew', 'foundryCrew', 'mirrorCrew', 'choirCrew', 'seedCrew', 'timeCrew', 'rootCrew'];
export const districtFind = ['meridian', 'latticeWilds', 'mountCrucible'];

export const raidTreasures = {
  greenbell: {
    ...bells,
    area: 'Gloamglass Hollow',
    name: 'Gloamglass bells',
    base: 'Touch all three bells. First clear gives Malachite Coil and 14 gold. Later clears give 2 gold.',
    mark: 'bell',
    color: '#71f5bf',
    item: jewel(
      'Crosswind Chime',
      'neck',
      { haste: 3, vitality: 10 },
      'Four cuts in the bronze let the wind play the crossing notes.',
      'Rare',
    ),
  },
  bluebell: {
    ...bells,
    area: 'Mirrorfrost Vault',
    name: 'Mirrorfrost bells',
    base: 'Touch all three bells. First clear gives Frozen Clapper and 14 gold. Later clears give 2 gold.',
    mark: 'star',
    color: '#88dfff',
    item: jewel(
      'Ring of Open Water',
      'ring',
      { crit: 3, defense: 5 },
      'A gap in the ice travels around the band, just wide enough for a fingertip.',
      'Rare',
    ),
  },
  vaelrath: {
    ...kiln,
    name: 'Vaelrath',
    base: 'The first victory gives Wyrmheart Mantle. Every victory gives 96 gold.',
    mark: 'scale',
    color: '#ff894a',
    item: {
      ...jewel(
        'Cinderscale Reliquary',
        'trinket',
        { haste: 6, damage: 4, vitality: 21 },
        'A scale cooled in a mint ward. The last sparks still remember where you stepped.',
      ),
      flourish: 'cinderscale',
    },
  },
  vorrakai: {
    ...kiln,
    name: 'Vorrakai',
    base: 'The first victory gives Heart of Three Throats. Every victory gives 188 gold.',
    mark: 'fang',
    color: '#ff5067',
    item: jewel(
      'The Fourth Tooth',
      'neck',
      { crit: 7, leech: 3, vitality: 21 },
      'Anvil broke the chain, Crown sealed the clasp and Lash left the long score down the fang.',
    ),
  },
  mawAsh: {
    ...seal('the Censer Court'),
    name: 'Keeper of Ash',
    mark: 'flame',
    color: '#ff9763',
    item: jewel(
      'Censer of Three Roads',
      'trinket',
      { crit: 5, vitality: 18 },
      'Smoke parts in three straight lines. The spaces between them are perfectly still.',
    ),
  },
  mawRain: {
    ...seal('the Drowned Font'),
    name: 'Sister of Rain',
    mark: 'coil',
    color: '#6ce3ff',
    item: jewel(
      'Sister’s Rain Chain',
      'neck',
      { haste: 5, healing: 8 },
      'Three rings of blue glass, each broken where a pilgrim passed through the wave.',
    ),
  },
  mawBriars: {
    ...seal('the Reliquary of Thorns'),
    name: 'Marshal of Briars',
    mark: 'leaf',
    color: '#eb89da',
    item: jewel(
      'Briar March',
      'legs',
      { vitality: 24, leech: 3 },
      'Five pressed thorns stain the leather. They follow the last steps of the marshal.',
    ),
  },
  mawSun: {
    ...seal('the Gallery of the Sun'),
    name: 'The Last Witness',
    mark: 'eye',
    color: '#ffe67e',
    item: jewel(
      'Sun Gallery Lens',
      'trinket',
      { crit: 6, defense: 8 },
      'Turn the glass slowly. Three rays sweep the room before the sun goes out.',
    ),
  },
  mawChoir: {
    ...maw,
    name: 'Aurel and Vesper',
    base: 'Silence both voices within 14 seconds of each other for 24 gold and a 50% heal.',
    mark: 'bell',
    color: '#ffabcb',
    item: jewel(
      'The Unfinished Duet',
      'ring',
      { haste: 6, damage: 4 },
      'Two notes engraved on opposite faces of a band. Together they make a perfect silence.',
    ),
  },
  maw: {
    ...maw,
    name: 'Seraphel',
    repeat: true,
    base: 'First clear gives Halo of the Unfinished and 368 gold. Later clears give 308 gold. Each win also rolls one relic, 4% Legendary, 19.2% Epic, 76.8% Rare.',
    mark: 'feather',
    color: '#fff4a6',
    item: jewel(
      'The Last Safe Feather',
      'cloak',
      { vitality: 26, reduction: 4, haste: 6 },
      'The inner ring burned one edge. The outer ring burned the other. A single white thread survived.',
    ),
  },
  courtBlades: {
    ...court,
    name: 'The Hall of Blades',
    mark: 'blade',
    color: '#f6c76e',
    item: jewel(
      'Oathblade’s Brace',
      'hands',
      { attack: 12, defense: 9 },
      'The hinges lock during a charge. They release the instant the gold ward breaks.',
    ),
  },
  courtInk: {
    ...court,
    name: 'The Sanguine Library',
    mark: 'feather',
    color: '#f59bf1',
    item: jewel(
      'Inkbound Folio',
      'trinket',
      { vitality: 16, crit: 6 },
      'The cantor copied a rune on the first leaf. Every page since has been a footprint.',
    ),
  },
  courtPulse: {
    ...court,
    name: 'Valek’s guard',
    base: 'Defeat Valek and his guard in the Chapel of the Pulse. The stair opens and you recover 26% health and 25 Ember.',
    mark: 'bell',
    color: '#ffbb47',
    item: jewel(
      'Pulsekeeper’s Anklets',
      'legs',
      { haste: 6, defense: 11 },
      'Both bells still ring at the height of Valek’s golden wave.',
    ),
  },
  hemon: {
    ...court,
    name: 'Blood King Hemon',
    owner: 'On Hemon’s dais',
    repeat: true,
    base: 'First victory grants the Sovereign of Blackwake title, The Vein of Office and 300 gold. Use the mirror on the dais to challenge his echo.',
    mark: 'crown',
    color: '#fa486a',
    item: jewel(
      'Writ of Return',
      'ring',
      { damage: 5, leech: 4, vitality: 28 },
      'Red ink banishes the bearer. Green ink calls them home. The king signed both orders.',
    ),
  },
  orryx: {
    ...raid,
    area: 'The Hollow Archive',
    name: 'Orryx',
    owner: 'Inside the Archive',
    repeat: true,
    base: 'First victory grants The Thirteenth Hour and the Keeper of the Last Hour title. Every victory gives 160 gold.',
    mark: 'eye',
    color: '#bb99ff',
    item: jewel(
      'Bookmark of the Blind Spot',
      'cloak',
      { haste: 5, reduction: 4, vitality: 25 },
      'Three chapters of names. A pillar’s shadow falls exactly where yours would be.',
    ),
  },

  // Guardians grant their normal equipment before these personal rolls.
  helixKestrel: {
    ...engine,
    name: 'Kestrel',
    base: 'Each victory grants Kestrel’s Pinions and 280 gold.',
    mark: 'feather',
    color: '#58efff',
    item: jewel(
      'Afterburner Vane',
      'trinket',
      { attack: 15, haste: 6 },
      'Five pale cuts across a steering fin. They line up just before the dive.',
    ),
  },
  helixMolt: {
    ...engine,
    name: 'Molt',
    base: 'Each victory grants Molt’s Crucible and 360 gold.',
    mark: 'flame',
    color: '#ff984b',
    item: jewel(
      'Hinge of the Blast Door',
      'shoulders',
      { defense: 14, vitality: 22, crit: 3 },
      'The foundry door fused shut around a single stubborn rivet.',
    ),
  },
  helixTwins: {
    ...engine,
    name: 'Lux and Umbra',
    base: 'Defeat the Twins before the 18-second reboot. Each paired victory grants Prism of the Twins and 440 gold.',
    mark: 'gem',
    color: '#e58aff',
    item: jewel(
      'Eighteen Seconds of Night',
      'ring',
      { crit: 6, haste: 5, damage: 3 },
      'Light spills from one facet. Its twin catches the last ray just before the glass resets.',
    ),
  },
  helixCantor: {
    ...engine,
    name: 'Cantor',
    base: 'Each victory grants Cantor’s Voice Coil and 520 gold.',
    mark: 'bell',
    color: '#ffe280',
    item: jewel(
      'Cantor’s Updraft',
      'cloak',
      { haste: 7, defense: 8, vitality: 19 },
      'Deck plating turned to vapour below the hem. The stitch above it is still cool.',
    ),
  },
  helixGardener: {
    ...engine,
    name: 'The Gardener',
    base: 'Each victory grants The Gardener’s Trellis and 600 gold.',
    mark: 'leaf',
    color: '#87ffaf',
    item: jewel(
      'Copper Seedpod',
      'neck',
      { healing: 10, damage: 4, vitality: 24 },
      'A green shoot unwinds in a spiral. Tiny repair arms prune it before it blooms.',
    ),
  },
  helixJanus: {
    ...engine,
    name: 'Janus',
    base: 'Each victory grants Janus’s Paradox and 680 gold.',
    mark: 'hourglass',
    color: '#8db3ff',
    item: jewel(
      'Yesterday’s Footfall',
      'legs',
      { vitality: 26, damage: 5, reduction: 3 },
      'The saw marks on these greaves fit a place you left three seconds ago.',
    ),
  },
  orison: {
    ...engine,
    name: 'ORISON',
    repeat: true,
    odds: 0.25,
    pity: 4,
    base: 'Each victory grants God Machine, ORISON’s Heart and 2,000 gold. The first unlocks the Eclipse Strider.',
    mark: 'crown',
    color: '#ff5578',
    item: jewel(
      'The Unsent Command',
      'head',
      { vitality: 36, damage: 6, crit: 7 },
      'Assault. Siege. Seraph. Beneath the three lit seals, a fourth command waits for a voice.',
    ),
  },

  launchCrew: {
    ...trial('Signal Chase or Black Box', 'Riveters and Needles'),
    name: 'Launch Control crews',
    mark: 'feather',
    color: '#58efff',
    item: jewel(
      'Runner’s Flight Pin',
      'neck',
      { vitality: 12, haste: 4 },
      'A streak of cloud caught behind the carrier’s brass insignia.',
      'Rare',
    ),
  },
  foundryCrew: {
    ...trial('Smelter or Pressure Locks', 'Riveters, Needles and Looms'),
    name: 'Foundry Nine crews',
    mark: 'gear',
    color: '#ff984b',
    item: jewel(
      'Ninth Valve',
      'trinket',
      { crit: 4, defense: 6 },
      'A bent stop kept the pressure just short of bursting the pipes.',
      'Rare',
    ),
  },
  mirrorCrew: {
    ...trial('Refraction or Glass Circuit', 'Riveters and Needles'),
    name: 'Mirror Lab crews',
    mark: 'gem',
    color: '#e58aff',
    item: jewel(
      'Mirrorwire Cuffs',
      'hands',
      { attack: 10, haste: 4 },
      'Reflections of the four sentries run along the wire long after their lights go out.',
      'Rare',
    ),
  },
  choirCrew: {
    ...trial('Echo Vault or Organ Pipes', 'Riveters, Needles and Looms'),
    name: 'Choir crews',
    mark: 'bell',
    color: '#ffe280',
    item: jewel(
      'Piper’s Mute',
      'ring',
      { vitality: 13, reduction: 3 },
      'An apprentice kept one organ pipe silent. The gap carried the message home.',
      'Rare',
    ),
  },
  seedCrew: {
    ...trial('Gene Splice or Cold Storage', 'Riveters and Looms'),
    name: 'Seed Archive crews',
    mark: 'leaf',
    color: '#87ffaf',
    item: jewel(
      'Seed Carrier’s Hood',
      'head',
      { vitality: 17, healing: 8 },
      'A single seed thawed in the warm fold behind the ear.',
      'Rare',
    ),
  },
  timeCrew: {
    ...trial('Rewind or Causal Loop', 'Riveters and Needles'),
    name: 'Time Division crews',
    mark: 'hourglass',
    color: '#8db3ff',
    item: jewel('Second Hand', 'hands', { haste: 5, attack: 9 }, 'The fingers tap the same three notes twice.', 'Rare'),
  },
  rootCrew: {
    ...trial('Last Firewall or Root Access', 'Riveters, Needles and Looms'),
    name: 'God Machine crews',
    mark: 'eye',
    color: '#ff5578',
    item: jewel(
      'The Fifth Terminal',
      'trinket',
      { crit: 4, vitality: 15 },
      'A red eye under black glass. It opens at the centre of the chamber.',
      'Rare',
    ),
  },
  meridian: {
    ...district('Slipstream Sabatons', 'Foundry Carapace'),
    name: 'Freight Meridian',
    mark: 'gear',
    color: '#ffb36c',
    item: jewel(
      'Freightmaster’s Lead Seal',
      'ring',
      { defense: 9, haste: 5 },
      'Two dispatch codes pressed into soft metal. Together they release the lift.',
    ),
  },
  latticeWilds: {
    ...district('Lens of the Relay', 'Choirbox'),
    name: 'The Lattice Wilds',
    mark: 'leaf',
    color: '#96ffcb',
    item: jewel(
      'Winding Path',
      'cloak',
      { crit: 4, vitality: 19 },
      'The path between the towers is woven into its lining in green thread.',
    ),
  },
  mountCrucible: {
    ...district('Seed Vault Seal', 'Yesterday’s Wake'),
    name: 'Mount Crucible',
    mark: 'coil',
    color: '#ffa163',
    item: jewel(
      'Crucible Crampons',
      'legs',
      { defense: 10, vitality: 21 },
      'Their teeth match the grooves in the last steel slope below the summit.',
    ),
  },
};
