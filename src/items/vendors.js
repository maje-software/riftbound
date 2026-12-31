// What every vendor sells, for which currency. Buying itself: items/shop.js.
import { toast, uiChanged } from '../core/events.js';
import { simRng } from '../core/seed.js';
import { gear } from '../core/state.js';
import { FACTIONS } from '../world/front.js';
import { ABYSS, abyssFinery, warFinery, HOLLOW, hollow, UNBURNT, vestments } from './sets.js';
import { victories } from './regalia.js';
import { addRelic, grantPattern, equipmentBases, wornStats } from './gear.js';
import { grantCurrency } from './loot.js';
import { TONICS, giveTonic } from './tonics.js';
import { stable, learnMount, MOUNTS } from '../player/mounts.js';
import { gainXp, progress } from '../player/progress.js';
import { callHelp, lacksHelp, lacksRank } from '../player/service.js';
import { HOME_FACTIONS, lacksStanding } from '../player/standing.js';
import { statLine } from './attributes.js';

// A ware: { name, desc, cost: { currency: n }, give(), can?() }. Costs are converted to gold by goldPrice().
const tonic = (id, cost) => ({
  tonic: id,
  get name() {
    return TONICS[id].name;
  },
  get desc() {
    return TONICS[id].desc;
  },
  cost,
  give: () => giveTonic(id),
});
const relic = (slot, name, rarity, stats, cost, set, lore) => ({
  equipSlot: slot,
  stats,
  lore,
  set,
  name,
  desc: `${rarity} · ${slot === 'cloak' ? 'Cloak · ' : ''}${statLine(stats)}`,
  rarity,
  cost,
  give() {
    const base = equipmentBases.find((b) => b.equipSlot === slot);
    grantPattern({ ...base, name, set, lore, stats }, rarity);
  },
});
const socket = (slot) => [gear[slot], gear[slot + '2']].find((it) => it && !it.gem);
const gem = (name, slot, stat, value) => ({
  cut: slot,
  name,
  desc: `Set into the ${{ mainhand: 'weapon', offhand: 'off-hand', head: 'helmet', chest: 'chest piece', legs: 'greaves', hands: 'gloves', neck: 'necklace', ring: 'ring', shoulders: 'shoulders', trinket: 'trinket', cloak: 'cloak' }[slot]} you wear: ${statLine({ [stat]: value })}. One gem per item`,
  cost: { frostCrystal: 5, coin: 25 },
  can: () => (socket(slot) ? '' : gear[slot] || gear[slot + '2'] ? 'Already socketed' : 'You wear nothing there'),
  give() {
    const it = socket(slot);
    it.gem = name;
    it.stats = { ...it.stats, [stat]: (it.stats?.[stat] || 0) + value };
    wornStats(stat === 'attack' ? value : 0, stat === 'vitality' ? value : 0);
    uiChanged('gear');
  },
});
const RARITIES = ['Common', 'Rare', 'Epic', 'Legendary'];
function gamble(weights) {
  let roll = simRng() * weights.reduce((a, b) => a + b, 0),
    k = 0;
  while (k < weights.length - 1 && (roll -= weights[k]) >= 0) k++;
  const it = addRelic(equipmentBases[Math.floor(simRng() * equipmentBases.length)], RARITIES[k]);
  toast(`${RARITIES[k].toUpperCase()} · ${it.name.toUpperCase()}`);
}
const SMITH = [
  relic('mainhand', 'Soldier’s Edge', 'Rare', { attack: 20, vitality: 5 }, { coin: 30, bone: 6 }),
  relic('chest', 'Riveted Hauberk', 'Rare', { vitality: 26, defense: 5 }, { coin: 30, bone: 6 }),
  relic('head', 'Siege Helm', 'Epic', { vitality: 24, defense: 8, attack: 6 }, { coin: 150, trophy: 6, bone: 12, hide: 6 }),
  relic('legs', 'Long-Road Greaves', 'Epic', { vitality: 24, haste: 8, attack: 6 }, { coin: 150, trophy: 6, hide: 14 }),
  relic('mainhand', 'Masterwork Warblade', 'Epic', { attack: 33, crit: 6 }, { coin: 220, trophy: 9, bone: 18, frostCrystal: 5 }),
  relic(
    'cloak',
    'Stormwatch Cloak',
    'Common',
    { vitality: 4, defense: 1 },
    { coin: 9 },
    null,
    'Rain beads and rolls off the blue wool.',
  ),
];
const STORES = [
  {
    art: 'escort',
    name: 'Escort',
    desc: 'Three soldiers go with you for three minutes',
    cost: { marks: 4 },
    can: lacksHelp,
    give: callHelp,
  },
  tonic('fury', { marks: 3 }),
  tonic('stone', { marks: 3 }),
  {
    art: 'satchel',
    bundleTonic: 'bigheal',
    name: 'Field medic’s satchel',
    desc: 'Three Greater Healing Draughts. Share a 12 second cooldown.',
    cost: { coin: 42 },
    give: () => {
      for (let i = 0; i < 3; i++) giveTonic('bigheal');
    },
  },
  needsRank('Champion', relic('offhand', 'Oathkeeper’s Signet', 'Epic', { attack: 16, vitality: 22, crit: 4 }, { marks: 60 })),
  needsRank('Warlord', relic('mainhand', 'Warlord’s Verdict', 'Legendary', { attack: 48, crit: 8, haste: 6 }, { marks: 160 })),
  needsRank(
    'Warlord',
    relic('chest', 'Warlord’s Bulwark', 'Legendary', { vitality: 64, defense: 14, attack: 8 }, { marks: 160 }),
  ),
  ...Object.entries(FACTIONS).flatMap(([side, faction]) =>
    warFinery.map(([slot, sun, moon, stats, coin]) => ({
      ...relic(
        slot,
        side === 'sun' ? sun : moon,
        'Epic',
        stats,
        { coin },
        faction.name,
        'Issued by the quartermaster of ' + faction.hold.name + '.',
      ),
      can: () => (progress().war?.side === side ? lacksRank('Champion') : 'Pledge to ' + faction.hold.name),
    })),
  ),
];
function needsRank(rank, ware) {
  return { ...ware, can: () => lacksRank(rank) };
}
// The quartermasters of the homeland factions (player/standing.js): better pieces as one's standing with them grows.
// [faction, [Friendly, Honored, Revered, Exalted] pieces as [slot, name, stats]]
const RANK_PRICE = [
  ['Friendly', 'Rare', { coin: 45 }],
  ['Honored', 'Epic', { coin: 140, hide: 6 }],
  ['Revered', 'Epic', { coin: 220, trophy: 4 }],
  ['Exalted', 'Legendary', { coin: 420, trophy: 10 }],
];
const QUARTERMASTERS = {
  wardens: [
    ['chest', 'Warden’s Tabard', { vitality: 24, defense: 5 }],
    ['offhand', 'Ember-Iron Shield', { vitality: 26, defense: 9, attack: 5 }],
    ['hands', 'Torchbearer’s Gauntlets', { attack: 22, crit: 6, haste: 4 }],
    ['mainhand', 'Firekeeper’s Blade', { attack: 47, crit: 9, haste: 5 }],
  ],
  circle: [
    ['head', 'Thornweave Hood', { vitality: 14, crit: 5 }],
    ['legs', 'Rootbound Greaves', { vitality: 26, haste: 9, attack: 5 }],
    ['offhand', 'Glade-Heart Charm', { vitality: 22, attack: 14, crit: 6 }],
    ['mainhand', 'Thorn of the First Tree', { attack: 45, crit: 12 }],
  ],
  cairn: [
    ['shoulders', 'Cairnstone Pauldrons', { vitality: 28, defense: 6 }],
    ['hands', 'Hearthstone Bracers', { vitality: 18, attack: 14, defense: 6 }],
    ['legs', 'Moorwalker Boots', { vitality: 34, defense: 9, haste: 5 }],
    ['mainhand', 'The Forty-First Winter', { attack: 44, vitality: 30, defense: 8 }],
  ],
  kindred: [
    ['hands', 'Ashen Wraps', { attack: 16, crit: 4 }],
    ['head', 'Horn-Crowned Helm', { vitality: 26, attack: 9, defense: 6 }],
    ['chest', 'Coalheart Mail', { vitality: 40, defense: 10, attack: 6 }],
    ['offhand', 'Veshka’s Promise', { vitality: 40, attack: 26, crit: 7 }],
  ],
  tide: [
    ['head', 'Gullfeather Cap', { vitality: 12, haste: 6 }],
    ['legs', 'Saltwoven Leggings', { vitality: 22, haste: 11, defense: 4 }],
    ['offhand', 'Beacon Lens', { vitality: 20, attack: 15, haste: 7 }],
    ['mainhand', 'Tidecaller', { attack: 46, haste: 10, crit: 6 }],
  ],
  foxfire: [
    ['hands', 'Trapper’s Gloves', { attack: 14, crit: 6 }],
    ['cloak', 'Copperleaf Cloak', { vitality: 26, crit: 7, haste: 5 }],
    ['head', 'Fox-Ear Circlet', { vitality: 20, crit: 9, attack: 6 }],
    ['mainhand', 'Two-Bend Knife', { attack: 48, crit: 13 }],
  ],
  hearth: [
    ['chest', 'Townsman’s Coat', { vitality: 22, defense: 4, haste: 3 }],
    ['offhand', 'Fountain Charm', { vitality: 24, attack: 10, defense: 6 }],
    ['legs', 'Lamplighter’s Stride', { vitality: 26, haste: 10, attack: 6 }],
    ['head', 'The Freeholder’s Crown', { vitality: 46, attack: 18, crit: 7 }],
  ],
};
function quartermaster(id) {
  const f = HOME_FACTIONS[id];
  return {
    title: f.name.toUpperCase(),
    line: `${f.desc} Better pieces open as your standing with them grows (the guide, H, shows it).`,
    ask: 'Show me the faction’s stores',
    wares: [
      tonic('heal', { coin: 4 }),
      ...QUARTERMASTERS[id].map(([slot, name, stats], i) => {
        const [rank, rarity, cost] = RANK_PRICE[i],
          ware = relic(slot, name, rarity, stats, cost, null, `Given by ${f.name} to those they trust.`);
        return { ...ware, desc: `${rank} · ${ware.desc}`, can: () => lacksStanding(id, rank) };
      }),
    ],
  };
}
export const VENDORS = {
  tinker: {
    travelling: true,
    title: 'ADA’S MENDING CART',
    line: 'A pair of gloves, a little luck and a dry place to sleep. That’s all you need on this road.',
    wares: [
      relic('hands', 'Ropeworker’s Grips', 'Common', { haste: 2, attack: 2 }, { coin: 8 }),
      relic('neck', 'Copper Thimble', 'Common', { vitality: 6, healing: 3 }, { coin: 12 }),
      tonic('stone', { coin: 6 }),
    ],
  },
  nightcart: {
    travelling: true,
    title: 'BRAM’S NIGHT MARKET',
    line: 'I buy from travellers who’ve decided to walk home in the daylight.',
    wares: [
      relic('offhand', 'Lamplighter’s Buckler', 'Common', { reduction: 2, vitality: 4 }, { coin: 14 }),
      relic('trinket', 'Seven Wick Lantern', 'Rare', { crit: 3, haste: 2 }, { coin: 38 }),
      tonic('swift', { coin: 7 }),
      ...hollow.map(([slot, name, stats, coin]) =>
        relic(slot, name, 'Epic', stats, { coin }, HOLLOW, 'A violet flame flickers behind the silver filigree.'),
      ),
    ],
  },
  ...Object.fromEntries(Object.keys(QUARTERMASTERS).map((id) => [id, quartermaster(id)])),
  stores: {
    title: 'WAR STORES',
    line: 'Earn gold by carrying out orders and capturing banners.',
    ask: 'Open the stores',
    wares: STORES,
  },
  smith: {
    title: 'THE FORGE',
    line: 'The smith’s finest work requires a dungeon or world boss victory.',
    wares: [
      ...SMITH.map((w) =>
        w.rarity === 'Epic' ? { ...w, can: () => (victories(progress()) ? '' : 'Clear a dungeon or boss') } : w,
      ),
      ...abyssFinery.map(([slot, name, stats, coin]) => ({
        ...relic(slot, name, 'Epic', stats, { coin }, ABYSS, 'Tempered in the waters below the Rift.'),
        can: () => (victories(progress()) >= 3 ? '' : 'Clear 3 different dungeons or world bosses'),
      })),
      relic('offhand', 'Emberwatch Buckler', 'Rare', { defense: 8, vitality: 14 }, { coin: 22 }),
    ],
    hint: 'F opens the forge: craft, enchant and salvage, here as well.', // under the wares
  },
  alchemist: {
    title: 'ELIXIRS',
    line: 'Use them from your bag (B).',
    wares: [
      tonic('heal', { coin: 6 }),
      tonic('bigheal', { coin: 16, hide: 1 }),
      tonic('fury', { coin: 22, bone: 3 }),
      tonic('stone', { coin: 22, hide: 3 }),
      tonic('swift', { coin: 22, frostCrystal: 1 }),
      tonic('wisdom', { coin: 60, frostCrystal: 4 }),
    ],
  },
  gems: {
    title: 'CUT GEMS',
    line: 'One gem for each piece you wear. Gems can’t be taken out again.',
    wares: [
      gem('Blood Ruby', 'mainhand', 'attack', 12),
      gem('Star Diamond', 'offhand', 'defense', 8),
      gem('Topaz Eye', 'head', 'crit', 6),
      gem('Deep Sapphire', 'chest', 'vitality', 32),
      gem('Wind Emerald', 'legs', 'haste', 8),
      gem('Garnet Knuckle', 'hands', 'attack', 9),
      gem('Coral Tear', 'neck', 'healing', 8),
      gem('Scarlet Thorn', 'ring', 'leech', 2),
      gem('Slate Eye', 'shoulders', 'reduction', 2),
      gem('Tideglass', 'trinket', 'damage', 3),
      gem('Twilight Opal', 'cloak', 'haste', 4),
    ],
  },
  books: {
    title: 'THE LIBRARY',
    line: 'Books that teach you something for good.',
    wares: [
      {
        art: 'riftbook',
        name: 'A Short History of the Rift',
        desc: '+6 XP. The last page is missing',
        cost: { coin: 18 },
        give: () => gainXp(6),
      },
      {
        art: 'sunbook',
        name: 'On the Teeth of Light',
        desc: '+16 XP. Bound in something warm',
        cost: { coin: 45, frostCrystal: 2 },
        give: () => gainXp(16),
      },
    ],
  },
  gambler: {
    title: 'GAMES OF SKILL',
    line: 'Random gear for gold. Usually bad, sometimes very good.',
    wares: [
      {
        art: 'dice',
        name: 'Double or nothing',
        desc: 'Win 20 gold, or lose 10',
        cost: { coin: 10 },
        give() {
          if (simRng() < 0.47) {
            grantCurrency('coin', 20);
            toast('YOU WIN · +20 GOLD');
          } else toast('THE HOUSE THANKS YOU');
        },
      },
      {
        art: 'parcel',
        randomGear: true,
        name: 'A wrapped something',
        desc: '85% Common · 15% Rare',
        cost: { coin: 25 },
        give: () => gamble([85, 15]),
      },
      {
        art: 'coffer',
        randomGear: true,
        name: 'The box that hums',
        desc: '99% Rare · 1% Epic',
        cost: { coin: 70, frostCrystal: 2 },
        give: () => gamble([0, 99, 1]),
      },
    ],
  },
  hunter: {
    title: 'GUILD OF TROPHIES',
    line: 'Hunt one rare species to unlock epic gear and three for legendary gear.',
    wares: [
      relic('head', 'Crown of Goldhorn', 'Epic', { vitality: 30, attack: 12, crit: 4 }, { trophy: 12 }),
      relic('hands', 'Lanternjaw Claws', 'Epic', { attack: 24, crit: 7 }, { trophy: 12 }),
      relic('legs', 'Stag-Runner Greaves', 'Epic', { vitality: 22, haste: 12, attack: 6 }, { trophy: 16 }),
      relic('chest', 'Hide of Ten Beasts', 'Legendary', { vitality: 58, attack: 10, defense: 10 }, { trophy: 32 }),
      relic('mainhand', 'Wyrmtooth', 'Legendary', { attack: 46, crit: 10 }, { trophy: 40 }),
    ].map((w) => {
      const need = w.rarity === 'Legendary' ? 3 : 1;
      return {
        ...w,
        can: () => {
          const n = Object.keys(progress().rares || {}).length;
          return n >= need ? '' : 'Rare hunts ' + n + '/' + need;
        },
      };
    }),
  },
  stable: {
    title: 'STABLES',
    line: 'Z to get on, Z to get off. Choose your mount in the guide (H).',
    wares: [
      {
        art: 'horseshoes',
        name: 'New Horseshoes',
        desc: 'All of your mounts run 4% faster. Five sets at most',
        cost: { coin: 40, bone: 4 },
        can: () => (stable().shoes >= 5 ? 'Already the best shoes there are' : ''),
        give: () => (stable().shoes = (stable().shoes || 0) + 1),
      },
      tonic('swift', { coin: 22, frostCrystal: 1 }),
      tonic('apple', { coin: 2 }),
      ...['boar', 'lynx'].map((id) => ({
        art: id,
        // The stable and the encounter list both load during startup. Read mount data when browsing the shop.
        get name() {
          return MOUNTS[id].name;
        },
        get desc() {
          return 'Mount · +' + MOUNTS[id].speed + '% movement speed';
        },
        cost: id === 'boar' ? { coin: 95, hide: 15 } : { coin: 140, trophy: 18 },
        can: () => (stable().have.includes(id) ? 'Already owned' : ''),
        give: () => learnMount(id),
      })),
    ],
  },
  grave: {
    title: 'MARCH QUARTERMASTER',
    line: 'Conquer two different dungeons or world bosses to unlock the Deathless armoury.',
    wares: [
      relic('head', 'Helm of the Last Rank', 'Legendary', { vitality: 44, attack: 18, defense: 9 }, { graveDust: 72 }),
      relic('hands', 'Grip of the Deathless', 'Legendary', { attack: 34, haste: 9 }, { graveDust: 72 }),
      relic('legs', 'Boots That Never Stopped', 'Legendary', { vitality: 38, haste: 14, attack: 10 }, { graveDust: 72 }),
      relic('offhand', 'Lantern of the Standard-Bearer', 'Legendary', { vitality: 34, attack: 24, crit: 8 }, { graveDust: 90 }),
      tonic('bigheal', { graveDust: 6 }),
    ].map((w) =>
      w.rarity === 'Legendary' ? { ...w, can: () => (victories(progress()) >= 2 ? '' : 'Two different bosses') } : w,
    ),
  },
  maw: {
    title: 'WHAT THE LIGHT COULD NOT EAT',
    line: 'Defeat Seraphel in the Cleansing Maw. Collect all 13 pieces of the Vestments.',
    ask: 'Show me the Vestments of the Unburnt',
    wares: vestments.map(([slot, name, stats, lightMote]) => ({
      ...relic(slot, name, 'Legendary', stats, { lightMote }, UNBURNT, 'Sewn from what the light could not digest.'),
      can: () => (progress().bosses.includes('maw') ? '' : 'Defeat Seraphel'),
    })),
  },
  cow: {
    title: 'CONTRABAND',
    line: 'Moo. (You saw nothing.)',
    wares: [
      relic(
        'head',
        'Suspicious Cow Mask',
        'Epic',
        { vitality: 33, defense: 9 },
        { coin: 99 },
        null,
        'It is only a mask. The others are only masks, too.',
      ),
      tonic('milk', { coin: 5 }),
    ],
  },
};
