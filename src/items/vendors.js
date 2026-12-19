// What every vendor sells, for which currency. Buying itself: items/shop.js.
import { applyTalents } from '../player/talents.js';
import { gameSfx, toast, uiChanged } from '../core/events.js';
import { simRng } from '../core/seed.js';
import { bag, gear, player } from '../core/state.js';
import { addRelic, equipmentBases } from './gear.js';
import { canPay, grantCurrency, pay } from './loot.js';
import { TONICS, giveTonic } from './tonics.js';
import { stable, learnMount, MOUNTS } from '../player/mounts.js';
import { gainXp, progress } from '../player/progress.js';
import { callHelp, rankOf, serviceOf } from '../player/service.js';
import { FACTIONS, lacksStanding } from '../player/standing.js';

// A ware: { name, desc, cost: { currency: n }, give(), can?() }. The currency 'marks' is the war marks of the service record.
const tonic = (id, cost) => ({ name: TONICS[id].name, desc: TONICS[id].desc, cost, give: () => giveTonic(id) });
const relic = (slot, name, rarity, stats, cost, set, lore) => ({
  name,
  desc: `${rarity} · ${Object.entries(stats)
    .map(([k, v]) => `+${v} ${k}`)
    .join(', ')}`,
  rarity,
  cost,
  give() {
    const base = equipmentBases.find((b) => b.equipSlot === slot),
      it = addRelic({ ...base, stats: {} }, rarity);
    Object.assign(it, { name, set, lore: lore || it.lore });
    it.stats = { ...stats };
    uiChanged('bag');
  },
});
const swap = (from, n, to, m, text) => ({
  name: text,
  desc: 'As often as you like',
  cost: { [from]: n },
  give: () => grantCurrency(to, m),
});
const gem = (name, slot, stat, value) => ({
  name,
  desc: `Set into the ${{ mainhand: 'weapon', offhand: 'off-hand', head: 'helmet', chest: 'chest piece', legs: 'greaves', hands: 'gloves' }[slot]} you wear: +${value} ${stat}. One gem per item`,
  cost: { frostCrystal: 5, coin: 25 },
  can: () => (!gear[slot] ? 'You wear nothing there' : gear[slot].gem ? 'It already holds a gem' : ''),
  give() {
    const it = gear[slot];
    it.gem = name;
    it.stats = { ...it.stats, [stat]: (it.stats?.[stat] || 0) + value };
    if (stat === 'attack') player.shotDamage += value;
    if (stat === 'vitality') {
      player.max += value;
      applyTalents();
    }
    uiChanged('gear');
  },
});
const RARITIES = ['Common', 'Rare', 'Epic', 'Legendary'];
function gamble(weights) {
  let roll = simRng() * weights.reduce((a, b) => a + b, 0),
    k = 0;
  while ((roll -= weights[k]) > 0) k++;
  const it = addRelic(equipmentBases[Math.floor(simRng() * equipmentBases.length)], RARITIES[k]);
  toast(`${RARITIES[k].toUpperCase()} · ${it.name.toUpperCase()}`);
}
const MAW_SET = 'Vestments of the Unburnt';
const maw = (slot, name, stats, cost) =>
  relic(slot, name, 'Legendary', stats, cost, MAW_SET, 'Sewn from what the light could not digest.');
const SMITH = [
  relic('mainhand', 'Soldier’s Edge', 'Rare', { attack: 20, vitality: 5 }, { coin: 30, bone: 6 }),
  relic('chest', 'Riveted Hauberk', 'Rare', { vitality: 26, defense: 5 }, { coin: 30, bone: 6 }),
  relic('head', 'Siege Helm', 'Epic', { vitality: 24, defense: 8, attack: 6 }, { coin: 150, trophy: 6, bone: 12, hide: 6 }),
  relic('legs', 'Long-Road Greaves', 'Epic', { vitality: 24, haste: 8, attack: 6 }, { coin: 150, trophy: 6, hide: 14 }),
  relic('mainhand', 'Masterwork Warblade', 'Epic', { attack: 33, crit: 6 }, { coin: 220, trophy: 9, bone: 18, frostCrystal: 5 }),
];
const STORES = [
  { name: 'Escort', desc: 'Three soldiers go with you for three minutes', cost: { marks: 4 }, can: () => '', give: callHelp },
  tonic('fury', { marks: 3 }),
  tonic('stone', { marks: 3 }),
  {
    name: 'War Chest',
    desc: '60 coins and 8 crystals',
    cost: { marks: 12 },
    give: () => (grantCurrency('coin', 60), grantCurrency('frostCrystal', 8)),
  },
  needsRank('Champion', relic('offhand', 'Oathkeeper’s Signet', 'Epic', { attack: 16, vitality: 22, crit: 4 }, { marks: 60 })),
  needsRank('Warlord', relic('mainhand', 'Warlord’s Verdict', 'Legendary', { attack: 48, crit: 8, haste: 6 }, { marks: 160 })),
  needsRank(
    'Warlord',
    relic('chest', 'Warlord’s Bulwark', 'Legendary', { vitality: 64, defense: 14, attack: 8 }, { marks: 160 }),
  ),
];
function needsRank(rank, ware) {
  const order = ['Recruit', 'Veteran', 'Champion', 'Warlord'];
  return {
    ...ware,
    can: () => (order.indexOf(rankOf(serviceOf(progress()).renown).name) < order.indexOf(rank) ? `For the rank of ${rank}` : ''),
  };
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
    ['chest', 'Cairnstone Pauldrons', { vitality: 28, defense: 6 }],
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
    ['chest', 'Copperleaf Cloak', { vitality: 26, crit: 7, haste: 5 }],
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
  const f = FACTIONS[id];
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
  ...Object.fromEntries(Object.keys(QUARTERMASTERS).map((id) => [id, quartermaster(id)])),
  stores: {
    title: 'WAR STORES',
    line: 'Paid for in war marks. You earn them with orders, banners and enemy captains.',
    ask: 'Open the stores (war marks)',
    wares: STORES,
    side: true,
  },
  smith: {
    title: 'THE FORGE',
    line: 'Weapons and armour for coins and materials.',
    wares: SMITH,
    hint: 'F opens the forge: craft, enchant and salvage, here as well.',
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
    ],
  },
  books: {
    title: 'THE LIBRARY',
    line: 'Books that teach you something for good.',
    wares: [
      {
        name: 'A Short History of the Rift',
        desc: '+6 XP. The last page is missing',
        cost: { coin: 18 },
        give: () => gainXp(6),
      },
      {
        name: 'On the Teeth of Light',
        desc: '+16 XP. Bound in something warm',
        cost: { coin: 45, frostCrystal: 2 },
        give: () => gainXp(16),
      },
    ],
  },
  changer: {
    title: 'COUNTING HOUSE',
    line: 'Swap one currency for another. There’s a fee.',
    wares: [
      swap('bone', 4, 'coin', 3, '4 Demon Bones → 3 coins'),
      swap('hide', 4, 'coin', 3, '4 Beast Hides → 3 coins'),
      swap('frostCrystal', 2, 'coin', 8, '2 Crystals → 8 coins'),
      swap('coin', 12, 'frostCrystal', 2, '12 coins → 2 Crystals'),
      swap('coin', 6, 'bone', 4, '6 coins → 4 Demon Bones'),
      swap('coin', 6, 'hide', 4, '6 coins → 4 Beast Hides'),
      swap('trophy', 1, 'coin', 45, '1 Trophy → 45 coins'),
      swap('graveDust', 2, 'coin', 12, '2 Grave Dust → 12 coins'),
    ],
  },
  gambler: {
    title: 'GAMES OF SKILL',
    line: 'Random gear for coins. Usually bad, sometimes very good.',
    wares: [
      {
        name: 'Double or nothing',
        desc: 'Win 20 coins, or lose 10',
        cost: { coin: 10 },
        give() {
          if (simRng() < 0.47) {
            grantCurrency('coin', 20);
            toast('YOU WIN · +20 COINS');
          } else toast('THE HOUSE THANKS YOU');
        },
      },
      {
        name: 'A wrapped something',
        desc: 'A random item. Sometimes a good one',
        cost: { coin: 25 },
        give: () => gamble([85, 15]),
      },
      {
        name: 'The box that hums',
        desc: 'A random item, at least Rare',
        cost: { coin: 70, frostCrystal: 2 },
        give: () => gamble([0, 99, 1]),
      },
    ],
  },
  hunter: {
    title: 'GUILD OF TROPHIES',
    line: 'Trophies come from rare beasts and from the elite guards of the enemy.',
    wares: [
      relic('head', 'Crown of Goldhorn', 'Epic', { vitality: 30, attack: 12, crit: 4 }, { trophy: 12 }),
      relic('hands', 'Lanternjaw Claws', 'Epic', { attack: 24, crit: 7 }, { trophy: 12 }),
      relic('legs', 'Stag-Runner Greaves', 'Epic', { vitality: 22, haste: 12, attack: 6 }, { trophy: 16 }),
      relic('chest', 'Hide of Ten Beasts', 'Legendary', { vitality: 58, attack: 10, defense: 10 }, { trophy: 32 }),
      relic('mainhand', 'Wyrmtooth', 'Legendary', { attack: 46, crit: 10 }, { trophy: 40 }),
    ],
  },
  stable: {
    title: 'STABLES',
    line: 'Z to get on, Z to get off. Choose your mount in the guide (H).',
    wares: [
      {
        name: 'New Horseshoes',
        desc: 'All of your mounts run 4% faster. Five sets at most',
        cost: { coin: 40, bone: 4 },
        can: () => (stable().shoes >= 5 ? 'Already the best shoes there are' : ''),
        give: () => (stable().shoes = (stable().shoes || 0) + 1),
      },
      tonic('swift', { coin: 22, frostCrystal: 1 }),
      { name: 'An Apple', desc: 'For the horse', cost: { coin: 1 }, give: () => toast('CRUNCH. YOU ARE LIKED.') },
      ...['boar', 'lynx'].map((id) => ({
        name: MOUNTS[id].name,
        desc: 'Mount · +' + MOUNTS[id].speed + '% movement speed',
        cost: id === 'boar' ? { coin: 95, hide: 15 } : { coin: 140, trophy: 18 },
        can: () => (stable().have.includes(id) ? 'Already owned' : ''),
        give: () => learnMount(id),
      })),
    ],
  },
  grave: {
    title: 'TRADES IN DUST',
    line: 'The Deathless leave dust behind when you defeat them. Bring it here.',
    wares: [
      relic('head', 'Helm of the Last Rank', 'Legendary', { vitality: 44, attack: 18, defense: 9 }, { graveDust: 72 }),
      relic('hands', 'Grip of the Deathless', 'Legendary', { attack: 34, haste: 9 }, { graveDust: 72 }),
      relic('legs', 'Boots That Never Stopped', 'Legendary', { vitality: 38, haste: 14, attack: 10 }, { graveDust: 72 }),
      relic('offhand', 'Lantern of the Standard-Bearer', 'Legendary', { vitality: 34, attack: 24, crit: 8 }, { graveDust: 90 }),
      tonic('bigheal', { graveDust: 6 }),
    ],
  },
  maw: {
    title: 'WHAT THE LIGHT COULD NOT EAT',
    line: 'Motes of Cleansed Light come from the raid alone. Wear 2, 4 or 6 of the set.',
    ask: 'Show me the Vestments of the Unburnt',
    wares: [
      maw('head', 'Crown of the Unburnt', { vitality: 60, attack: 24, crit: 8 }, { lightMote: 36 }),
      maw('chest', 'Mantle of the Unburnt', { vitality: 92, attack: 14, defense: 18 }, { lightMote: 48 }),
      maw('hands', 'Hands of the Unburnt', { attack: 42, haste: 12 }, { lightMote: 36 }),
      maw('legs', 'Stride of the Unburnt', { vitality: 60, attack: 18, haste: 16 }, { lightMote: 36 }),
      maw('offhand', 'The Unfinished Sentence', { vitality: 50, attack: 32, defense: 12 }, { lightMote: 42 }),
      maw('mainhand', 'Seraphel’s Last Tooth', { attack: 74, crit: 14, haste: 8 }, { lightMote: 66 }),
    ],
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
export const currencyCount = (k) => (k === 'marks' ? progress().war?.marks || 0 : null);
export const canAfford = (cost) => {
  const { marks = 0, ...rest } = cost;
  return (currencyCount('marks') || 0) >= marks && canPay(rest);
};
export function spend(cost) {
  if (!canAfford(cost)) return false;
  const { marks = 0, ...rest } = cost;
  if (marks) serviceOf(progress()).marks -= marks;
  return pay(rest);
}
export const bagRoom = () => bag.length < 400;
export const chime = () => gameSfx('loot');
