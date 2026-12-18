// Classes and races: stats, ability names/costs, choosing an origin.
import { uiChanged } from '../core/events.js';
import { clamp } from '../core/math.js';
import { gear, player, skills } from '../core/state.js';
import { applyTalents } from './talents.js';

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
    desc: 'Up close and unbreakable · cleaves groups, plants a War Banner for the whole party, charges through enemies.',
    names: ['Cleave', 'Shatter', 'War Banner', 'Second Wind', 'Charge'],
    labels: [
      'Cleave · wave every third swing',
      'Earthshatter · stuns in a line',
      'War Banner · party hits harder',
      'Second Wind · heal and push back',
      'Charge · ram and stun',
    ],
    sounds: ['iceslash', 'slam', 'wave', 'heal', 'dash'],
    talents: [
      ['Cleave damage +7', 'Wave speed +45', 'Cleave damage +5'],
      ['Wider cracks', 'Damage +8', 'Stun lasts longer'],
      ['Banner lasts +1s', 'Banner damage +4', 'Banner radius +18'],
      ['Healing +12', 'Restore +5 energy', 'Healing +20%'],
      ['Charge distance +54', 'Longer invulnerability', 'Charge damage +8'],
    ],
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
    desc: 'Commander of the dead · raises skeletons that fight for you, holds enemies in bone graves, harvests souls.',
    names: ['Soulbolt', 'Bone Graves', 'Raise Dead', 'Soul Harvest', 'Soulwalk'],
    labels: [
      'Soulbolt · homing, directs your minions',
      'Bone Graves · holds enemies at the cursor',
      'Raise Dead · summon two skeletons',
      'Soul Harvest · drain everything nearby',
      'Soulwalk · leaves a wraith fighting',
    ],
    sounds: ['ember', 'raise', 'raise', 'heal', 'void'],
    talents: [
      ['Soulbolt damage +7', 'Soulbolt speed +45', 'Soulbolt damage +5'],
      ['Graves radius +22', 'Graves damage +4', 'Graves last longer'],
      ['Minions last +5s', 'Minion damage +4', 'One more skeleton'],
      ['Healing +12', 'Restore +5 energy', 'Healing +20%'],
      ['Soulwalk distance +35', 'Longer invulnerability', 'Wraith lasts +2s'],
    ],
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
    desc: 'Elemental artillery · exploding bolts, deep freeze, meteors, and a ward that absorbs damage. Fragile.',
    names: ['Arcane Bolt', 'Deep Freeze', 'Meteor', 'Arcane Ward', 'Blink'],
    labels: [
      'Arcane Bolt · explodes on impact',
      'Deep Freeze · freezes all around you',
      'Meteor · falls at the cursor, burns on',
      'Arcane Ward · heal and shield',
      'Blink · frost burst at both ends',
    ],
    sounds: ['ember', 'frost', 'warning', 'heal', 'void'],
    talents: [
      ['Bolt damage +7', 'Bolt speed +45', 'Bolt damage +5'],
      ['Freeze radius +32', 'Freeze damage +8', 'Freeze lasts longer'],
      ['Burns +1s', 'Meteor damage +15', 'Meteor radius +18'],
      ['Healing and shield +12', 'Restore +5 energy', 'Healing +20%'],
      ['Blink distance +40', 'Longer invulnerability', 'Frost burst damage +8'],
    ],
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
    desc: 'Assassin · vanishes in smoke, opens with a deadly first strike, poisons crowds, steps behind its prey.',
    names: ['Nightblades', 'Smoke Bomb', 'Fan of Knives', 'Blood Frenzy', 'Shadowstep'],
    labels: [
      'Nightblades · three knives',
      'Smoke Bomb · vanish, next strike x2.5',
      'Fan of Knives · poison all around',
      'Blood Frenzy · fast attacks, lifesteal',
      'Shadowstep · appear behind your prey',
    ],
    sounds: ['iceslash', 'storm', 'iceslash', 'heal', 'void'],
    talents: [
      ['Knife damage +7', 'Knife speed +45', 'Knife damage +5'],
      ['Smoke radius +25', 'Smoke damage +3', 'Smoke lasts longer'],
      ['Poison lasts +1s', 'Knife damage +4, poison +2', 'Knives fly further'],
      ['Healing +12', 'Restore +5 energy', 'Healing +20%'],
      ['Shadowstep range +35', 'Longer invulnerability', 'Strike damage +8'],
    ],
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
// Gives the five skills the names, costs and cooldowns of the player's class (also after loading an older save).
export function nameSkills() {
  const d = classOf();
  skills.forEach((s, i) => Object.assign(s, { name: d.names[i], label: d.labels[i], cost: d.cost[i], cd: d.cd[i] }));
}
export function refreshAppearance() {
  player.look = {};
  for (const [k, v] of Object.entries(gear))
    if (v)
      player.look[k] = {
        ...(v.weapon ? { weapon: v.weapon } : {}),
        id: v.id,
        name: v.name,
        rarity: v.rarity || 'Common',
        enchant: v.enchant || 0,
      };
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
  nameSkills();
  applyTalents(); // another class: its own trees (talents of the old class are forgotten)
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
