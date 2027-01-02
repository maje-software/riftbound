// Translate the small, shared equipment snapshot into material, cut and hardware per slot.
import { kestrelPlans } from '../items/kestrelPlans.js';
import { kestrelArms } from './kestrelArms.js';
import { sourceDyes, equipmentLabel } from './treasureDyes.js';
import { weaponSignature } from '../items/loadout.js';
import { houseOf, houses } from './insignia.js';
import { relicDesign } from './relicArt.js';
import { hashString } from '../rng.js';

const grades = { Poor: 0, Common: 1, Uncommon: 2, Rare: 3, Epic: 4, Legendary: 5 };
// Material, midtone, shadow, highlight, binding, stone. Cloth stays dark beside polished edges.
const finishes = {
  kestrel: ['plate', '#087c83', '#173243', '#73fadc', '#ffbe6c', '#86fadc'],
  helix: ['plate', '#396185', '#17152c', '#acfcff', '#f2cc72', '#ff4967'],
  warrior: ['plate', '#587394', '#253450', '#d9ecff', '#f7c777', '#ff5139'],
  ranger: ['hide', '#337358', '#183343', '#8bcf7c', '#efbe69', '#bbf64e'],
  mage: ['cloth', '#3553ab', '#171d51', '#87bcff', '#ffce6b', '#55edff'],
  shadowstalker: ['leather', '#4f396b', '#201931', '#a988bd', '#d9ccf6', '#db66ff'],
  necromancer: ['hide', '#4e5867', '#1d1931', '#9cafac', '#f4e8bd', '#5affba'],
  hemomancer: ['cloth', '#941e3f', '#31112a', '#ec5f74', '#f5b279', '#ff305b'],
  linen: ['cloth', '#8c7561', '#41303a', '#ccbd99', '#ae8757', '#ddba7f'],
  breeches: ['leather', '#564142', '#2c2130', '#947056', '#b39169', '#dbbd8b'],
  wood: ['leather', '#795042', '#302230', '#bc9b6f', '#caa06b', '#ffd98f'],
  frost: ['plate', '#497c9c', '#1c314b', '#c1f9ff', '#efffff', '#65e4ff'],
  ram: ['hide', '#915530', '#432636', '#d9954d', '#ffdfaa', '#f87e41'],
  death: ['plate', '#4c4671', '#18132c', '#a390d6', '#dacfee', '#81f6cc'],
  velvet: ['cloth', '#842760', '#250e31', '#fb9bc0', '#f9ddab', '#ff75ab'],
  hollow: ['plate', '#463175', '#110d27', '#b193f2', '#e6d8ff', '#ed66ff'],
  unburnt: ['plate', '#802c36', '#240e29', '#ff9051', '#ffd478', '#ff8425'],
  dawn: ['plate', '#866347', '#351831', '#fff3ce', '#fff2a6', '#fff69e'],
  verdigris: ['hide', '#317169', '#0c283b', '#81dbc0', '#e5b076', '#58fdbb'],
  dusk: ['leather', '#60348a', '#1d1638', '#d8a7ff', '#edd6a9', '#fc69fc'],
  ember: ['plate', '#753737', '#2c1830', '#cc6855', '#f5ba62', '#ff722e'],
  sea: ['plate', '#28798d', '#152e4a', '#6de1dc', '#f9ca71', '#9fffe8'],
  cairn: ['plate', '#69677e', '#2b293d', '#bbb2b1', '#f6bc6a', '#ff8b34'],
  willow: ['leather', '#805828', '#352536', '#ca9c49', '#f8de95', '#a0eb6c'],
};
const stones = {
  'Blood Ruby': '#ff304f',
  'Star Diamond': '#eeffff',
  'Topaz Eye': '#ffa929',
  'Deep Sapphire': '#387dff',
  'Wind Emerald': '#18f599',
  'Garnet Knuckle': '#ff3846',
  'Coral Tear': '#ff8a7d',
  'Scarlet Thorn': '#fe244f',
  'Slate Eye': '#84aeff',
  Tideglass: '#4eeae6',
  'Twilight Opal': '#cf88ff',
};
const material = { Plate: 'plate', Silk: 'cloth', Bone: 'hide', Leather: 'leather', Scale: 'hide', Velvet: 'cloth' };
const named = [
  [/^(God Machine|ORISON’s Heart|Kestrel’s Pinions|Janus’s Paradox|Lens of the Relay|Choirbox)$/, 'helix'],
  [/^(Molt’s Crucible|Foundry Carapace)$/, 'ember'],
  [/^(Prism of the Twins|Yesterday’s Wake)$/, 'dusk'],
  [/^(The Gardener’s Trellis|Seed Vault Seal)$/, 'verdigris'],
  [/^Cantor’s Voice Coil$/, 'dawn'],
  [/^Slipstream Sabatons$/, 'frost'],
  [/ of the Hollow$/, 'hollow'],
  [/Last Dance|Banner-Bearer|Auralon’s Bloom|Twin Nightfalls|Oathkeeper’s Signet/, 'velvet'],
  [/Ward of the Reef|First Wing/, 'verdigris'],
  [/Ashfall Cleaver|Varn’s Marching/, 'ember'],
  [/Riveted Sallet|Elder Son|Tower Watchglass|Silkbank|Frozen Clapper/, 'frost'],
  [/Sentry Mitts|Second-Best|Letter in a Bottle|Beacon of the Exiles/, 'sea'],
  [/Roadworn|Townsman|Ropeworker|Two-Bend|Homecoming Clock|Kestrel’s Orrery/, 'ram'],
  [/Mended Halo|Canticle of Glass|Black Knight|Thornmaw/, 'death'],
  [/Open Arms|Warden’s Tabard|Daybreaker/, 'dawn'],
  [/Watchkeeper|Gate Sentry|Guard of|Trail Greaves|Masterwork|Clockwork|Old Toll/, 'cairn'],
  [/Glasswing|Forester|Greenwood|Trapper|Postrunner|Pasture|Graftkeeper|First Fawn|Alder Fold/, 'willow'],
  [/Dewweaver|Apprentice|Starfall|Solstice|Starfire|Rimebound|Stormwatch|Needle Pass/, 'frost'],
  [/Rook |Paired Shivs|Wolfhide|Moth-Silk|Night Moth|Lumenfall|Last Moon|Borrowed Name|Broken|Ashguard/, 'dusk'],
  [/Kilnkeeper|Russet|Iron Trail|Last Diver|Heart of the Works/, 'ember'],
  [/Reef Oracle|Gull|Oilskin|Roan|Clapper|Gyre|Veyra|Coral|Quiet Company|Quayside|Loop of the Nameless|Reedhaven/, 'sea'],
  [/Brannoc|Longwick|Very Small God/, 'dawn'],
  [/Starcaller|Mask of the Moor|Unforgotten|Nightfall|Shardwell|Veyr|Silver/, 'death'],
  [/Chipped|Spare Hood|Dancing Boots|Quiet Waters|Lookout|Fletcher|Coil|Opal Court/, 'verdigris'],
  [/Deathless|Never Stopped|Ten Beasts|Claws|Death|Reaver/i, 'death'],
  [/Riveted|Ironcap|Long-Road|Bulwark|Thimble/i, 'cairn'],
  [/Torchbearer|Ember|Coalheart|Warlord|Veshka|Hearthstone/i, 'ember'],
  [/Unburnt|Seraphel’s Last Tooth|The Unfinished Sentence/i, 'unburnt'],
  [/Dawn|Glow|Light|Lantern|Sun|Oath|Bell|Halo|Goldhorn|Freeholder|Fountain/i, 'dawn'],
  [/Hemorrhage|Rose|Crimson|Blood|Scarlet|Ashwick|Fire|Red|Ruby/i, 'ember'],
  [/Glade|Thorn|Willow|Green|Wild|Moss|Gale|Briar|Leaf/i, 'verdigris'],
  [/Night|Shade|Shadow|Violet|Twilight|Rift|Evensong|Stranger|Aurora/i, 'dusk'],
  [/Rimeplate|Frost|Icebound|Winter|Snow/i, 'frost'],
  [/Ramhide/i, 'ram'],
  [/Cairnstone|Hearthstone|Moorwalker/i, 'cairn'],
  [/Widow|Reaver|Gravewalker|Hollow|Thousand Eyes|Black Death|Obsidian|Void|Singularity/i, 'death'],
  [/Coalheart|Ashen|Cinder|Wyrm|Ember|Dragon|Kilnheart|Horn-Crowned/i, 'ember'],
  [/Keelguard|Saltwind|Tide|Reef|Moonglass|Blackwake|Wave|Mariner/i, 'sea'],
  [/Rootbound|Thorn of|Briar|Glade-|Copperleaf/i, 'willow'],
];
// A host replaces look on equip. Creation can also pass live gear, so compare the
// fields of each item, never the identity of a slot or a rolled loot serial alone.
const painted = new WeakMap();
const settings = new Map([
  ['Bell Metal Band', 0],
  ['Signet of the Smith', 3],
  ['Gravekeeper’s Band', 2],
  ['Mourning Seal', 1],
  ['Blank Warrant', 1],
  ['Last Confession', 3],
  ['Captured Sunrise', 2],
  ['Lion’s Medal', 0],
  ['Captured Eclipse', 3],
  ['Moth’s Medal', 1],

  ['Oath of the Hollow', 1],
  ['Coil of the Hollow', 3],
  ['Eye of the Hollow', 0],
  ['Echo of the Hollow', 3],
  ['Censer of the Unburnt', 3],
  ['Last Spark of the Unburnt', 0],
  ['Dawn Signet of the Unburnt', 3],
  ['Ash Band of the Unburnt', 2],
  ['Bottled Aurora', 2],
]);
function finish(classId, item, slot) {
  if (!item || typeof item !== 'object') return null;
  const { name, id, weapon, awakened, rarity, gem, material: source, enchant = 0 } = item;
  const old = painted.get(item);
  if (
    old &&
    old.classId === classId &&
    old.slot === slot &&
    old.set === item.set &&
    old.name === name &&
    old.id === id &&
    old.weapon === weapon &&
    old.awakened === awakened &&
    old.rarity === rarity &&
    old.gem === gem &&
    old.source === source &&
    old.enchant === enchant
  )
    return old.art;
  const rank = grades[rarity] ?? 1;
  const label = equipmentLabel(name || id || '');
  const shape = hashString(label);
  const bell = (slot === 'mainhand' || slot === 'offhand') && weapon && kestrelPlans.get(label)?.weapon === weapon;
  const family = bell
    ? 'kestrel'
    : !rank
      ? slot === 'chest'
        ? 'linen'
        : slot === 'legs'
          ? 'breeches'
          : 'wood'
      : source
        ? classId
        : named.find(([re]) => re.test(label))?.[1] || classId;
  const house = houseOf(item);
  const finish = finishes[family] || finishes.warrior;
  const [kind] = finish;
  const dye = !house && sourceDyes.get(label);
  const [base, shade, light, binding, colour] = houses[house]?.colors || dye?.colors || finish.slice(1);
  const rim = rank === 5 ? '#ffdb7b' : rank === 1 ? '#bf9572' : binding;
  const art = {
    design: bell
      ? kestrelArms[weapon]
      : relicDesign(item, slot === 'offhand' && classId === 'warrior' && weapon ? 'mainhand' : slot, classId),
    house,
    emblem: dye?.mark,
    signature: slot === 'mainhand' || (slot === 'offhand' && item.weapon) ? weaponSignature(item, classId) : undefined,
    rank,
    label,
    variant: /^(Dawn Signet|Coil of the Hollow|Ward of the Hollow|Hushblade)/.test(label)
      ? 1
      : /^(Ash Band|Oath of the Hollow|Fang of the Hollow|Alibi)/.test(label)
        ? 0
        : shape % 3,
    stamp: (shape >>> 8) % 5,
    cut: settings.get(label) ?? shape % 4,
    family,
    material: material[source] || kind,
    base,
    shade,
    light,
    rim,
    gem: stones[gem] || (/Dawn Signet|Last Spark/.test(label) ? '#fff574' : colour),
    socket: !!gem,
    enchant,
  };
  painted.set(item, { set: item.set, classId, slot, name, id, weapon, awakened, rarity, gem, source, enchant, art });
  return art;
}
export function attire(classId, look = {}) {
  const get = (slot) => finish(classId, look?.[slot], slot);
  return {
    head: get('head'),
    shoulders: get('shoulders'),
    chest: get('chest'),
    hands: get('hands'),
    legs: get('legs'),
    weapon: get('mainhand'),
    offhand: get('offhand'),
    neck: get('neck'),
    cloak: get('cloak'),
    ring: get('ring'),
    ring2: get('ring2'),
    trinket: get('trinket'),
    trinket2: get('trinket2'),
  };
}
