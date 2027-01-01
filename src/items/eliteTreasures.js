// Personal elite keepsakes, keyed by spawn origin so a quest, a wandering rare and an event cannot pay each other's tables.
import { ROSTER } from '../enemies/roster.js';

export const eliteTreasures = {};
const byType = new Map();
const wardens = new Map();
const nearby = 'Nearby participants';
const hunting = 'Participants on the matching slay step';
const first = { odds: 1, pity: 1 };
const recipe = (name, equipSlot, stats, mark, color, lore, rarity = 'Rare') => ({
  mark,
  color,
  item: { name, equipSlot, stats, lore, rarity },
});

// grantCurrency converts each Hunter’s Trophy to 35 gold and each Grave Dust to 6 gold.
// The old roll still runs before the personal award. Display actual wallet values, including the roster bounty.
const relic = 'One relic, 94% Rare or 6% Epic.';
const rare = {
  odds: 0.24,
  pity: 5,
  accepts: (e) => !!e.rare && !e.quest,
  base: (d) => {
    const n = d.level >= 50 ? 3 : d.level >= 20 ? 2 : 1;
    return `${d.coin + 35 * n} gold including ${n} ${n === 1 ? 'trophy' : 'trophies'}. ${relic}`;
  },
};
const guard = {
  odds: 0.08,
  pity: 15,
  accepts: (e) => e.side === (e.type.startsWith('sun') ? 'sun' : 'moon'),
  base: (d) =>
    d.level >= 45
      ? `${d.coin + 105} gold including 3 trophies. 15% Rare relic.`
      : `${d.coin + 35} gold including 1 trophy. 4% Rare relic.`,
};
const marshal = { ...guard, odds: 0.3, pity: 4 };
const march = {
  odds: 0.05,
  pity: 25,
  accepts: (e) => !!e.march,
  base: (d) => {
    const n = d.xp >= 20 ? 2 : 1;
    return `${d.coin + 6 * n} gold including ${n} Grave Dust. 0.6% Epic relic.`;
  },
};
const breach = {
  odds: 0.07,
  pity: 18,
  accepts: (e) => !!e.horror,
  base: (d) => `${d.coin + 12} gold including 2 Grave Dust. 22% Epic relic.`,
};
const reach = {
  odds: 0.06,
  pity: 20,
  accepts: (e) => !e.quest,
  base: (d) => `${d.coin} gold. Moonwright gear 32% (24.96% Common, 7.04% Rare).`,
};
const boarding = {
  odds: 0.08,
  pity: 15,
  accepts: (e) => e.pack?.startsWith('corsairs'),
  base: (d) => `${d.coin} gold. Clear the deck to open the ship’s chest separately.`,
};
const story = {
  ...first,
  owner: hunting,
  accepts: (e) => !!e.quest && !e.rare,
  base: (d) => `${d.coin} gold. Quest turn-in rewards are separate.`,
};

function add(type, area, family, kit) {
  const d = ROSTER[type];
  const id = 'elite' + type[0].toUpperCase() + type.slice(1);
  byType.set(type, { id, accepts: family.accepts });
  eliteTreasures[id] = {
    name: d.name,
    area,
    group: 'Elite',
    owner: family.owner || nearby,
    base: family.base(d),
    odds: family.odds,
    pity: family.pity,
    ...kit,
  };
}

// Ten roaming hunts. Vhaldrûn can also be called by a quest, or a roaming kill can clear that quest.
// Both share one keepsake. Only the wild spawn has the guaranteed relic and trophies.
add(
  'goldhorn',
  'Sunlit Plains',
  rare,
  recipe(
    'First Hoofprint',
    'trinket',
    { vitality: 12, defense: 3 },
    'horn',
    '#ffcc65',
    'A little bronze cast of the dent Goldhorn left in a shield.',
  ),
);
add(
  'bogmother',
  'Drowned Hollow',
  rare,
  recipe(
    'Mirewife’s Shawl',
    'cloak',
    { vitality: 18, healing: 5 },
    'leaf',
    '#89de86',
    'The reeds come alive when held over a fevered brow.',
  ),
);
add(
  'twinflame',
  'Crimson-Frost Abyss',
  rare,
  recipe(
    'Thaw and Kindle',
    'ring',
    { attack: 7, haste: 4 },
    'flame',
    '#ff9863',
    'One side blisters the skin. Turn it halfway and the pain is gone.',
  ),
);
add(
  'lanternjaw',
  'Twilight Marches',
  rare,
  recipe('Beacon Tooth', 'neck', { crit: 5, leech: 2 }, 'fang', '#ffbb58', 'At dusk, fish gather beneath the collar.'),
);
add(
  'snowblind',
  'Pale Exile',
  rare,
  recipe(
    'Mantle of White Tracks',
    'cloak',
    { vitality: 28, reduction: 3 },
    'horn',
    '#b5e9ff',
    'The hunter counted five hoofprints in the snow for every four steps.',
  ),
);
add(
  'oldspore',
  'Luminous Mycelium',
  rare,
  recipe(
    'Orchard Under Stone',
    'shoulders',
    { defense: 8, vitality: 26 },
    'leaf',
    '#9cdf58',
    'Tiny fruiting bodies crowd the cracks where the old giant fell.',
  ),
);
add(
  'prismatica',
  'Shattered Meridian',
  rare,
  recipe(
    'Borrowed Spectrum',
    'trinket',
    { attack: 10, crit: 5 },
    'gem',
    '#94eaff',
    'Its seventh colour only appears when the glass is aimed at a beating heart.',
    'Epic',
  ),
);
add(
  'cinderking',
  'Cinder Sea',
  rare,
  recipe(
    'Crown of Banked Coals',
    'head',
    { defense: 7, attack: 11 },
    'crown',
    '#ff7c4b',
    'Each ember bears a tiny face from the king’s last audience.',
    'Epic',
  ),
);
add(
  'palecollector',
  'Deathless March',
  rare,
  recipe(
    'Ferryman’s Last Penny',
    'ring',
    { leech: 3, damage: 4 },
    'eye',
    '#b2e1d2',
    'The same coin has paid for every crossing since the river dried up.',
    'Epic',
  ),
);
add(
  'bonewyrm',
  'Deathless March',
  {
    ...first,
    owner: 'Roaming hunt or matching slay step',
    accepts: (e) => !!e.rare || !!e.quest,
    base: (d) => `Wild hunt only · ${rare.base(d)} Quest spawn · ${d.coin} gold.`,
  },
  recipe(
    'Vhaldrûn’s Ribcage',
    'chest',
    { vitality: 56, defense: 12, attack: 9 },
    'scale',
    '#d9cfaa',
    'Empty for centuries. Now the bones rise and fall with your breath.',
    'Epic',
  ),
);

// Hostile city defenders. The same silhouette carries a different keepsake across the front.
add(
  'sunguard',
  'Highcrown',
  guard,
  recipe(
    'Sunwall Braces',
    'hands',
    { defense: 7, attack: 9 },
    'blade',
    '#ffbc59',
    'Faint dents record a lifetime of stopping lances at the gate.',
  ),
);
add(
  'moonguard',
  'Lumenfall',
  guard,
  recipe(
    'Reaver’s Half Step',
    'legs',
    { vitality: 20, haste: 7 },
    'feather',
    '#6ae2ea',
    'The left boot lands one heartbeat before the right leaves the ground.',
  ),
);
add(
  'sunmarshal',
  'Highcrown',
  marshal,
  recipe(
    'Aurelian’s High Collar',
    'neck',
    { defense: 11, vitality: 28 },
    'crown',
    '#ffdd75',
    'On the inside, an unfinished list of the soldiers he could not shield.',
    'Epic',
  ),
);
add(
  'moonmarshal',
  'Lumenfall',
  marshal,
  recipe(
    'Nyx’s Eclipse',
    'cloak',
    { crit: 7, attack: 13 },
    'star',
    '#93a5ff',
    'Her shadow still takes the first step through a doorway.',
    'Epic',
  ),
);

add(
  'deadlancer',
  'Deathless March',
  march,
  recipe(
    'Spurs of the Long Charge',
    'legs',
    { haste: 6, attack: 11 },
    'blade',
    '#b2c9e5',
    'Boot plates polished smooth by a charge that began three hundred years ago.',
  ),
);
add(
  'deadknight',
  'Deathless March',
  march,
  recipe(
    'Breastplate of the Last File',
    'chest',
    { vitality: 39, defense: 10 },
    'gear',
    '#a2bdc5',
    'Pinned inside the plate is a stale order to hold until dawn.',
  ),
);
add(
  'bonechanter',
  'Deathless March',
  march,
  recipe(
    'Catacomb Tuning Fork',
    'trinket',
    { healing: 8, damage: 4 },
    'bell',
    '#97f3dc',
    'Strike the prongs together. Something under the earth sings the harmony.',
  ),
);
add(
  'gravehound',
  'Deathless March',
  march,
  recipe(
    'Collar of Fresh Earth',
    'neck',
    { crit: 5, leech: 3 },
    'fang',
    '#ccdaae',
    'A silver tag bears the name of the person the hound is hunting.',
  ),
);

add(
  'glassmoth',
  'Moonglass Reach',
  reach,
  recipe(
    'Lampsilk Wrap',
    'cloak',
    { haste: 4, vitality: 9 },
    'feather',
    '#92e3ff',
    'The folds open like a pair of wings a moment before a storm.',
  ),
);
add(
  'shardling',
  'Moonglass Reach',
  reach,
  recipe(
    'Mirrorback Spaulders',
    'shoulders',
    { defense: 5, vitality: 11 },
    'gem',
    '#82d9d7',
    'On the polished side, the charge never quite reaches you.',
  ),
);
add(
  'lenskeeper',
  'Eastern observatory',
  {
    ...story,
    base: (d) => `${d.coin + 70} gold including 2 trophies. Moonwright gear guaranteed (91% Rare, 9% Epic).`,
  },
  recipe(
    'Orris’s Winding Key',
    'trinket',
    { attack: 7, haste: 4 },
    'gear',
    '#c1dfff',
    'Forty years of moonlight have worn the teeth down to smooth silver.',
  ),
);

add(
  'corsair',
  'Pirate decks',
  boarding,
  recipe(
    'Knotsman’s Grips',
    'hands',
    { vitality: 9, attack: 4 },
    'coil',
    '#ddaf77',
    'The last hitch tightens whenever the deck starts to pitch.',
  ),
);
add(
  'corsairGunner',
  'Pirate decks',
  boarding,
  recipe(
    'Smoked Sightglass',
    'trinket',
    { crit: 4, attack: 3 },
    'eye',
    '#ffb764',
    'The gunner scratched a notch in the glass for every ship she spared.',
  ),
);
add(
  'corsairCaptain',
  'Pirate decks',
  { ...boarding, odds: 0.2, pity: 6 },
  recipe(
    'Captain’s Black Pennant',
    'cloak',
    { haste: 4, damage: 3 },
    'anchor',
    '#ec815f',
    'Its frayed edge points to the last ship that got away.',
  ),
);

// One-time slay steps. Only a hero who is about to receive objective credit can claim these.
add(
  'deserter',
  'The woods near Highcrown',
  story,
  recipe(
    'Varn’s Muster Ring',
    'ring',
    { vitality: 10, defense: 2 },
    'mask',
    '#dd885c',
    'Twenty-nine names on the rim. The thirtieth has been scratched away.',
  ),
);
add(
  'ashprophet',
  'Ninth fire',
  story,
  recipe('Jory’s Wick', 'trinket', { attack: 6, crit: 3 }, 'flame', '#ff7f40', 'It sheds ash even in the rain.'),
);
add(
  'moththief',
  'Twilight Marches',
  story,
  recipe(
    'Locket of Borrowed Names',
    'neck',
    { haste: 3, vitality: 8 },
    'feather',
    '#cca6fe',
    'The name on the clasp changes each time it is read aloud.',
  ),
);
add(
  'hollowjudge',
  'The crossroads',
  story,
  recipe(
    'Verdict in Wax',
    'ring',
    { defense: 4, damage: 2 },
    'mask',
    '#ffdba8',
    'The seal on the verdict is intact. No one knows who won.',
  ),
);
add(
  'lightborn',
  'Lantern Cathedral',
  story,
  recipe(
    'The Missing Verse',
    'cloak',
    { attack: 8, healing: 6 },
    'bell',
    '#fff1a2',
    'Sewn into the hem is the verse both armies cut from the hymn.',
  ),
);
add(
  'thornstag',
  'Sunlit Plains',
  story,
  recipe(
    'Briar Crown',
    'head',
    { defense: 4, vitality: 13 },
    'horn',
    '#b0d875',
    'The first new shoot wound itself around the broken antler.',
  ),
);
add(
  'emberlion',
  'Western Cinder Sea',
  story,
  recipe(
    'Ashmane’s Clasp',
    'shoulders',
    { attack: 6, vitality: 15 },
    'claw',
    '#fa9955',
    'The hairs caught in the hinge still spark when brushed.',
  ),
);
add(
  'rimebear',
  'The old den',
  story,
  recipe(
    'Winter Pawprints',
    'hands',
    { crit: 4, vitality: 17 },
    'claw',
    '#ceebff',
    'Soft fur at the cuffs carries a familiar scent back to the den.',
  ),
);
add(
  'palerider',
  'End of the March',
  story,
  recipe(
    'Sir Evander’s Vigil',
    'shoulders',
    { vitality: 39, defense: 12, attack: 11 },
    'blade',
    '#ffefad',
    'The buckle is set for a rider who never meant to dismount.',
    'Epic',
  ),
);
add(
  'millcrab',
  'Honeywell Mill',
  story,
  recipe(
    'Millwheel Knuckles',
    'hands',
    { attack: 6, defense: 3 },
    'claw',
    '#da8a58',
    'Flour still sifts from the joints of these shell gauntlets.',
  ),
);
add(
  'falsefire',
  'Gullspire',
  story,
  recipe(
    'Keeper’s False Star',
    'neck',
    { crit: 3, damage: 2 },
    'star',
    '#bb94ff',
    'A pinprick of violet that once led three ships onto the rocks.',
  ),
);
add(
  'matronHornet',
  'Honey Exchange',
  story,
  recipe('Chalkstripe’s Needle', 'trinket', { attack: 5, haste: 3 }, 'fang', '#ffd161', 'A tiny drop of honey seals the tip.'),
);
add(
  'ironLimpet',
  'Old Ropewalk',
  story,
  recipe(
    'Diver’s Grip',
    'ring',
    { vitality: 11, reduction: 2 },
    'anchor',
    '#6accc2',
    'It takes two hands to pry this ring off a wet rope.',
  ),
);
add(
  'glassRam',
  'Glassworks No. 4',
  story,
  recipe(
    'Visor of Red Glass',
    'head',
    { defense: 5, crit: 4 },
    'gem',
    '#ff8059',
    'Four tiny panes shade the eyes from a furnace blast.',
  ),
);
add(
  'emptySuit',
  'Greyhook Point',
  story,
  recipe(
    'Pilot’s Stormcoat',
    'chest',
    { vitality: 22, attack: 6 },
    'anchor',
    '#63b7da',
    'A whistle hangs in the empty pocket. In a headwind it calls the crew home.',
  ),
);

add(
  'ravelWidow',
  'Breached lands',
  breach,
  recipe(
    'Widow’s Bridal Train',
    'cloak',
    { vitality: 38, haste: 9, leech: 2 },
    'coil',
    '#d982ec',
    'A hundred tiny knots, each tied by a different hand inside the silk.',
    'Epic',
  ),
);
add(
  'choirOfTeeth',
  'Breached lands',
  breach,
  recipe(
    'Choirmaster’s Cuff',
    'hands',
    { attack: 21, crit: 7 },
    'fang',
    '#ffa0b1',
    'When the jawbone closes around your wrist the choir stops singing.',
    'Epic',
  ),
);
add(
  'cradlebreaker',
  'Breached lands',
  breach,
  recipe(
    'Faultline Pauldrons',
    'shoulders',
    { vitality: 46, defense: 12, attack: 12 },
    'gear',
    '#cf98fb',
    'The two plates fit together perfectly until the ground starts to shake.',
    'Epic',
  ),
);
add(
  'paleWitness',
  'Breached lands',
  breach,
  recipe(
    'Blindfold of the Eclipse',
    'head',
    { attack: 15, haste: 8, crit: 4 },
    'eye',
    '#d3b8ff',
    'Close both eyes and the missing sun appears.',
    'Epic',
  ),
);

// Placement can skip a species near the vortex. A warden's prize follows the anchor, regardless of body.
function warden(anchor, kit) {
  const id = 'eliteWarden' + anchor;
  wardens.set(anchor, id);
  eliteTreasures[id] = {
    name: 'Warden of ' + anchor,
    area: 'Void March',
    group: 'Elite',
    owner: nearby,
    base: 'Gold by form including 2 Grave Dust · Widow 26, Choir 28, Cradlebreaker 36, Witness 32. 22% Epic relic. Bind separately.',
    odds: 0.2,
    pity: 6,
    ...kit,
  };
}
warden(
  'Hunger',
  recipe(
    'The Unfed Mouth',
    'neck',
    { vitality: 34, damage: 5, leech: 3 },
    'fang',
    '#e973b7',
    'It bites through each new chain from the inside.',
    'Epic',
  ),
);
warden(
  'Silence',
  recipe(
    'Clapper Without a Bell',
    'trinket',
    { attack: 15, reduction: 4 },
    'bell',
    '#93dacc',
    'It swings exactly once when the last sound in a room dies.',
    'Epic',
  ),
);
warden(
  'Memory',
  recipe(
    'Yesterday’s Wedding Band',
    'ring',
    { haste: 6, crit: 6, vitality: 16 },
    'hourglass',
    '#ad9cf8',
    'A stranger’s initials on the inside feel more familiar every day.',
    'Epic',
  ),
);

const road = new Set(['nightglass', 'glim', 'cinderHound', 'bellThief', 'hushKnight', 'tollkeeper']);
const shore = new Set(['swarm', 'skate', 'urchin', 'squall', 'scuttler', 'wakeflame']);
export function eliteExclusion(e) {
  if (e?.kind !== 'elite') return 'Outside the elite roster.';
  if (e.friend) return 'Allied defenders cannot grant spoils.';
  if (e.practice || e.summoned || e.raidPost) return 'Practice targets, summons and repeated defence waves grant no keepsakes.';
  if (e.type === 'nightKite') return 'First Flight grants the personal mantle at its own completion.';
  if (e.roadwatch || road.has(e.type)) return 'Roadwatch pays for the final wave or completed hunt.';
  if (e.mercy || e.type === 'captainRoan') return 'The Mercy crossing resets its decks and pays at completion.';
  if (e.pilotCamp != null) return 'The cable patrol resets on entry. Recover the signal flag at its post.';
  if (e.coaster || shore.has(e.type)) return 'Shore packs repopulate whenever the party returns to Vesperra.';
  const entry = byType.get(e.type);
  if (!entry) return 'Unregistered elite type.';
  if (!entry.accepts(e)) return 'Outside this elite’s authored spawn.';
  if (e.voidAnchor != null && !(e.horror && wardens.has(e.voidAnchor))) return 'Unknown anchor.';
}
export function eliteSource(e) {
  if (eliteExclusion(e)) return;
  return e.voidAnchor == null ? byType.get(e.type).id : wardens.get(e.voidAnchor);
}
