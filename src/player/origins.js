// Classes and races: stats, ability names/costs, choosing an origin.
import { uiChanged } from '../core/events.js';
import { clamp } from '../core/math.js';
import { gear, player, skills } from '../core/state.js';

// ---- Origins & The Verdant Covenant (room-scoped dungeon) ----
export const CLASS_DEFS = {
  warrior: {
    name: 'Warrior',
    color: '#f59a51',
    hp: 30,
    atk: 5,
    def: 10,
    haste: 0,
    crit: 0,
    move: 1,
    melee: 1,
    desc: 'Frontline fighter · heavy armour, cleaving greatblade, ground quake.',
    names: ['Cleave', 'Earthshatter', 'Warquake', 'Second Wind', 'Charge'],
    labels: ['Iron cleave', 'Earthshatter', 'Warquake', 'Second Wind', 'Charge'],
    cost: [6.5, 10, 11, 12.5, 9],
    cd: [0.39, 2.1, 6.5, 5.5, 3],
  },
  necromancer: {
    name: 'Necromancer',
    color: '#83e9a1',
    hp: 0,
    atk: 1,
    def: 0,
    haste: 4,
    crit: 0,
    move: 1,
    melee: 0,
    desc: 'Soul caster · death bolts, chilling curse and three pursuing spirit familiars.',
    names: ['Soulbolt', 'Gravebind', 'Raise Dead', 'Siphon', 'Soulwalk'],
    labels: ['Soulbolt', 'Gravebind', 'Raise Dead', 'Siphon', 'Soulwalk'],
    cost: [5.5, 10, 12, 12, 9],
    cd: [0.43, 2.1, 7.5, 5.5, 3],
  },
  mage: {
    name: 'Mage',
    color: '#74d7ff',
    hp: -8,
    atk: 5,
    def: 0,
    haste: 8,
    crit: 4,
    move: 1,
    melee: 0,
    desc: 'Elemental artillery · arcane missiles, expansive frost and meteor storms.',
    names: ['Arcane', 'Frost', 'Meteor', 'Renewal', 'Blink'],
    labels: ['Arcane bolt', 'Frost nova', 'Meteor storm', 'Renewal', 'Blink'],
    cost: [6, 9, 13, 12.5, 8],
    cd: [0.36, 1.8, 6, 5.5, 3],
  },
  shadowstalker: {
    name: 'Shadowstalker',
    color: '#c59aff',
    hp: -2,
    atk: 3,
    def: 0,
    haste: 5,
    crit: 10,
    move: 1.13,
    melee: 0.8,
    desc: 'Agile assassin · throwing blades, shadow burst, ambush and rapid evasion.',
    names: ['Nightblade', 'Smoke', 'Ambush', 'Leech', 'Shadowstep'],
    labels: ['Nightblade', 'Smoke burst', 'Ambush', 'Leech', 'Shadowstep'],
    cost: [5, 9, 11, 12.5, 7],
    cd: [0.29, 1.8, 6, 5.5, 2.5],
  },
};
export const RACE_DEFS = {
  human: { name: 'Human', skin: '#e3ae83', hp: 5, atk: 0, def: 0, crit: 2, desc: 'Adaptable · +5 vitality, +2 critical chance' },
  sylvan: { name: 'Sylvan', skin: '#a4c99c', hp: 0, atk: 0, def: 0, crit: 4, desc: 'Forest-born · +4 critical chance' },
  dreadborn: {
    name: 'Dreadborn',
    skin: '#d16c6c',
    hp: 10,
    atk: 1,
    def: 0,
    crit: 0,
    desc: 'Horned exile · +10 vitality, +1 attack',
  },
  stonekin: {
    name: 'Stonekin',
    skin: '#a8a6b0',
    hp: 15,
    atk: 0,
    def: 5,
    crit: 0,
    desc: 'Living stone · +15 vitality, +5 defense',
  },
};
export function classOf(a = player) {
  return CLASS_DEFS[a.classId] || CLASS_DEFS.warrior;
}
export function raceOf(a = player) {
  return RACE_DEFS[a.raceId] || RACE_DEFS.human;
}
export function validClass(v) {
  return Object.hasOwn(CLASS_DEFS, v) ? v : 'warrior';
}
export function validRace(v) {
  return Object.hasOwn(RACE_DEFS, v) ? v : 'human';
}
export function refreshAppearance() {
  player.look = {};
  for (const [k, v] of Object.entries(gear))
    if (v) player.look[k] = { id: v.id, name: v.name, rarity: v.rarity || 'Common', enchant: v.enchant || 0 };
}
export function chooseOrigin(c, r, lock = false) {
  if (player.originLocked) return false;
  c = validClass(c);
  r = validRace(r);
  const old = player.classId ? classOf() : { hp: 0, atk: 0 },
    oldRace = player.raceId ? raceOf() : { hp: 0, atk: 0 };
  player.classId = c;
  player.raceId = r;
  const d = classOf(),
    race = raceOf(),
    dh = d.hp + race.hp - old.hp - oldRace.hp;
  player.max = Math.max(1, player.max + dh);
  player.hp = clamp(player.hp + dh, 1, player.max);
  player.shotDamage = Math.max(1, player.shotDamage + d.atk + race.atk - old.atk - oldRace.atk);
  skills.forEach((s, i) => Object.assign(s, { name: d.names[i], label: d.labels[i], cost: d.cost[i], cd: d.cd[i] }));
  if (lock) player.originLocked = true;
  if (gear.mainhand?.id === 'gear_ice_katana_001' || gear.mainhand?.id?.startsWith('gear_origin_')) {
    const name = {
      warrior: 'Azure Hellfrost',
      necromancer: 'Gravecaller Scepter',
      mage: 'Astral Focus',
      shadowstalker: 'Nightglass Blade',
    }[c];
    gear.mainhand = {
      ...gear.mainhand,
      id: 'gear_origin_' + c,
      name,
      description: d.desc,
      lore: 'The weapon of your chosen origin.',
      icon: c === 'warrior' ? '⚔' : c === 'necromancer' ? '☠' : c === 'mage' ? '✦' : '✧',
    };
  }
  refreshAppearance();
  uiChanged('skills');
  uiChanged('gear');
  return true;
}
