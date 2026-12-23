// Translate the small, shared equipment snapshot into material, cut and hardware per slot.
import { weaponSignature } from '../items/loadout.js';
import { relicDesign } from './relicArt.js';
import { hashString } from '../rng.js';

const grades = { Poor: 0, Common: 1, Uncommon: 2, Rare: 3, Epic: 4, Legendary: 5 };
// Material, midtone, shadow, highlight, binding, stone. Cloth stays dark beside polished edges.
const finishes = {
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
function finish(classId, item, slot) {
  if (!item || typeof item !== 'object') return null;
  const { name, id, weapon, awakened, rarity, gem, material: source, enchant = 0 } = item;
  const old = painted.get(item);
  if (
    old &&
    old.classId === classId &&
    old.slot === slot &&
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
  const label = (name || id || '').replace(/^(Common|Uncommon|Rare|Epic|Legendary) /, '');
  const family = !rank
    ? slot === 'chest'
      ? 'linen'
      : slot === 'legs'
        ? 'breeches'
        : 'wood'
    : source
      ? classId
      : named.find(([re]) => re.test(label))?.[1] || classId;
  const [kind, base, shade, light, binding, colour] = finishes[family] || finishes.warrior;
  const rim = rank === 5 ? '#ffdb7b' : rank === 1 ? '#bf9572' : binding;
  const art = {
    design: relicDesign(item, slot, classId),
    signature: slot === 'mainhand' ? weaponSignature(item, classId) : undefined,
    rank,
    variant: hashString(label) % 3,
    family,
    material: material[source] || kind,
    base,
    shade,
    light,
    rim,
    gem: stones[gem] || colour,
    socket: !!gem,
    enchant,
  };
  painted.set(item, { classId, slot, name, id, weapon, awakened, rarity, gem, source, enchant, art });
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
    trinket: get('trinket') || get('trinket2'),
  };
}
