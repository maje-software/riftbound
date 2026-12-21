// Classes and races: stats, ability names/costs, choosing an origin.
import { fitRanger } from '../items/loadout.js';
import { validStyle } from './appearance.js';
import { uiChanged } from '../core/events.js';
import { clamp } from '../core/math.js';
import { bag, gear, player, skills } from '../core/state.js';
import { applyTalents } from './talents.js';
import { startAtHomeland } from '../world/homelands.js';

// ---- Origins & The Verdant Covenant (room-scoped dungeon) ----
export const CLASS_DEFS = {
  warrior: {
    name: 'Warrior',
    color: '#f59a51',
    hp: 30,
    atk: 0,
    def: 10,
    haste: 0,
    crit: 0,
    move: 1,
    melee: 1,
    desc: 'Up close and unbreakable · cleaves groups, plants a War Banner for the whole party, charges the nearest reachable enemy.',
    names: ['Cleave', 'Shatter', 'War Banner', 'Second Wind', 'Charge'],
    labels: [
      'Cleave · third swing smashes all around',
      'Earthshatter · stagger the front line',
      'War Banner · +20% damage, 20% less taken',
      'Second Wind · parry to unlock Riposte',
      'Charge · rush or dive at a foe and ready a finisher',
    ],
    sounds: ['iceslash', 'slam', 'wave', 'heal', 'dash'],
    cost: [6.5, 10, 11, 12.5, 9],
    cd: [0.84, 2.1, 20, 5.5, 3],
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
    names: ['Soulbolt', 'Bone Graves', 'Raise Dead', 'Soul Harvest', 'Grave Pact'],
    labels: [
      'Soulbolt · homing, directs your minions',
      'Bone Graves · holds enemies at the cursor',
      'Raise Dead · summon two skeletons',
      'Soul Harvest · drain everything nearby',
      'Grave Pact · summon a wraith and slow foes',
    ],
    sounds: ['ember', 'raise', 'raise', 'heal', 'void'],
    cost: [5.5, 10, 12, 12, 9],
    cd: [0.9, 8, 7.5, 5.5, 3],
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
    cost: [6, 9, 13, 12.5, 8],
    cd: [0.74, 1.8, 6, 5.5, 3],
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
    desc: 'Assassin · slash up close or throw knives, build five Edges, then execute your prey and vanish.',
    names: ['Nightblades', 'Smoke Bomb', 'Fan of Knives', 'Crimson Recall', 'Death Mark'],
    labels: [
      'Nightblades · twin cuts or three knives',
      'Smoke Bomb · vanish and empower your opener',
      'Fan of Knives · poison all around',
      'Crimson Recall · drain poisoned foes',
      'Death Mark · spend Edges, strike and vanish',
    ],
    sounds: ['iceslash', 'storm', 'iceslash', 'heal', 'void'],
    cost: [4, 8, 10, 12, 6],
    cd: [0.62, 6, 5, 7, 5],
  },
  hemomancer: {
    name: 'Hemomancer',
    color: '#ff4376',
    hp: 12,
    atk: 1,
    def: 3,
    haste: 2,
    crit: 3,
    move: 1,
    melee: 0,
    desc: 'Blood healer · command two sworn companions. Aim at an ally, select their portrait or let Smart choose.',
    names: ['Sanguine Orb', 'Crimson Stream', 'Crimson Shell', 'Hemorrhagic Bond', 'Blood Reservoir'],
    labels: [
      'Sanguine Orb · Heal on impact and strike a foe',
      'Crimson Stream · Channel healing for 3s',
      'Crimson Shell · Absorb damage for 6s',
      'Hemorrhagic Bond · Share 40% healing for 14s',
      'Blood Reservoir · Store excess healing. Recast to release.',
    ],
    sounds: ['ember', 'heal', 'wave', 'raise', 'heal'],
    cost: [5, 13, 10, 10, 15],
    cd: [0.92, 6, 7, 12, 14],
  },
  ranger: {
    name: 'Ranger',
    color: '#9ee06b',
    hp: 4,
    atk: 4,
    def: 2,
    haste: 5,
    crit: 6,
    move: 1.06,
    melee: 0.6,
    desc: 'Hunter of the wilds · aim a bow, crossbow or gun and hunt alongside your wolf.',
    names: ['Aimed Shot', 'Rain of Arrows', 'Call Wolf', 'Survival Instinct', 'Barbed Volley'],
    labels: [
      'Aimed Shot · a fast, heavy arrow',
      'Rain of Arrows · arrows fall at the cursor',
      'Call Wolf · recast to rally your pack',
      'Survival Instinct · heal and run faster',
      'Barbed Volley · pin enemies at your cursor',
    ],
    sounds: ['iceslash', 'storm', 'raise', 'heal', 'dash'],
    cost: [5.5, 11, 12, 12, 8],
    cd: [0.76, 6, 9, 6, 3],
  },
};
// Each race has its own looks (render/hero.js: hair, ears, horns, fins…) and its own homeland, where a new
// character of that race begins (world/homelands.js). hair: the colours a head of hair may have.
export const RACE_DEFS = {
  human: {
    name: 'Human',
    skin: '#e3ae83',
    hair: ['#3a2418', '#6b4226', '#c99a4f', '#26201f'],
    hp: 5,
    atk: 0,
    def: 0,
    crit: 2,
    home: 'ember',
    desc: 'Adaptable · +5 vitality, +2 critical chance · begins at Emberwatch',
  },
  sylvan: {
    name: 'Sylvan',
    skin: '#a4c99c',
    hair: ['#5f8f35', '#b7c45a', '#3f6b4c'],
    hp: 0,
    atk: 0,
    def: 0,
    crit: 4,
    home: 'glade',
    desc: 'Forest-born · +4 critical chance · begins in Thornglade',
  },
  dreadborn: {
    name: 'Dreadborn',
    skin: '#d16c6c',
    hair: ['#1b1220', '#3a1626', '#e8e1d6'],
    hp: 10,
    atk: 1,
    def: 0,
    crit: 0,
    home: 'ashfall',
    desc: 'Horned exile · +10 vitality, +1 attack · begins in Ashfall Vale',
  },
  stonekin: {
    name: 'Stonekin',
    skin: '#a8a6b0',
    hair: ['#5c5a66', '#7d6a55'],
    hp: 15,
    atk: 0,
    def: 5,
    crit: 0,
    home: 'cairn',
    desc: 'Living stone · +15 vitality, +5 defense · begins on Cairnmoor',
  },
  tidekin: {
    name: 'Tidekin',
    skin: '#7cc6c2',
    hair: ['#1f6f7a', '#2c9aa0', '#e6f2ef'],
    hp: 8,
    atk: 0,
    def: 2,
    crit: 2,
    home: 'isle',
    desc: 'Sea-born · +8 vitality, +2 defense, +2 critical chance · begins on Gullrest Isle',
  },
};
export const BODY_DEFS = { male: { name: 'Male' }, female: { name: 'Female' } };
export function classOf(a = player) {
  return CLASS_DEFS[a.classId] || CLASS_DEFS.warrior;
}
export function raceOf(a = player) {
  return RACE_DEFS[validRace(a.raceId)];
}
export function validClass(v) {
  return Object.hasOwn(CLASS_DEFS, v) ? v : 'warrior';
}
export function validRace(v) {
  return Object.hasOwn(RACE_DEFS, v) ? v : 'human';
}
export function validBody(v) {
  return v === 'female' ? 'female' : 'male';
}
// Gives the five skills the names, costs and cooldowns of the player's class (also after loading an older save).
export function nameSkills() {
  const d = classOf();
  skills.forEach((s, i) => Object.assign(s, { name: d.names[i], label: d.labels[i], cost: d.cost[i], cd: d.cd[i] }));
}
// Keep the saved-hero preview and the public avatar identical without exposing inventory or stats.
export function equippedLook(worn) {
  const look = {};
  for (const [k, v] of Object.entries(worn))
    if (v)
      look[k] = {
        ...(v.weapon ? { weapon: v.weapon } : {}),
        ...(v.material ? { material: v.material } : {}),
        ...(v.gem ? { gem: v.gem } : {}),
        ...(v.awakened ? { awakened: true } : {}),
        id: v.id,
        name: v.name,
        rarity: v.rarity || 'Common',
        enchant: v.enchant || 0,
      };
  return look;
}
export function refreshAppearance() {
  player.look = equippedLook(gear);
}
// body: 'male' or 'female' (looks only).
export function chooseOrigin(c, r, lock = false, body, styleCode) {
  if (player.originLocked) return false;
  c = validClass(c);
  r = validRace(r);
  player.bodyId = validBody(body ?? player.bodyId);
  const chosen = validStyle(styleCode);
  if (chosen || player.styleCode) player.styleCode = chosen;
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
  // A brand-new hero wakes in the homeland of their race (Emberwatch for humans).
  if (lock && player.level <= 1 && !player.xp) startAtHomeland();
  if (lock) player.originLocked = true;
  if (gear.mainhand?.id === 'gear_ice_katana_001' || gear.mainhand?.id?.startsWith('gear_origin_')) {
    const name = {
      warrior: 'Rusty Billhook',
      necromancer: 'Knotted Yew',
      mage: 'Chalk Rod',
      shadowstalker: 'Kitchen Knife',
      hemomancer: 'Tin Cup',
      ranger: 'Bent Hunting Bow',
    }[c];
    gear.mainhand = {
      ...gear.mainhand,
      id: 'gear_origin_' + c,
      name,
      description: d.desc,
      lore: 'The weapon of your chosen origin.',
      icon: { warrior: '⚔', necromancer: '☠', mage: '✦', shadowstalker: '✧', hemomancer: '♦', ranger: '➶' }[c],
      // The new classes carry a chalice or a bow (looks: render/hero.js; weapon art: player/armory.js).
      weapon: { hemomancer: 'chalice', ranger: 'bow' }[c],
    };
  }
  fitRanger(player, gear, bag);
  refreshAppearance();
  uiChanged('skills');
  uiChanged('gear');
  return true;
}
