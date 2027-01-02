// The six Kestrel Bell patterns, shared by the anvil, item cards, weapon art and on-hit powers.
import { affinity } from './attributes.js';
import { CLASS_DEFS } from '../player/classes.js';

const plans = {
  warrior: {
    name: 'Ringer’s Maul',
    weapon: 'hammer',
    stats: { attack: 16, vitality: 8 },
    lore: 'They used the clapper as a ram when the gate jammed.',
    power: { name: 'Rallying Peal', every: 4, bonus: 25, effect: 'banner', amount: 1.5 },
    result: 'cut 1.5s from War Banner’s cooldown',
    tone: 'sun',
  },
  ranger: {
    name: 'Galehook Bow',
    weapon: 'bow',
    stats: { attack: 11, haste: 3 },
    lore: 'Seven strands of lift cable. A feather for each mile home.',
    power: { name: 'Caught in the Rigging', every: 5, bonus: 20, effect: 'snare', amount: 1.5 },
    result: 'slow the target for 1.5s',
    tone: 'storm',
  },
  shadowstalker: {
    name: 'Hushfeather',
    weapon: 'knives',
    stats: { attack: 10, crit: 3 },
    lore: 'A strip of felt inside the little bell keeps it silent.',
    power: { name: 'Silent Stroke', every: 6, bonus: 20, effect: 'edge', amount: 1 },
    result: 'gain 1 Edge',
    tone: 'moon',
  },
  mage: {
    name: 'Vane of Sparks',
    weapon: 'staff',
    stats: { attack: 11, haste: 3 },
    lore: 'It points into the wind, even underground.',
    power: { name: 'Bottle Lightning', every: 4, bonus: 20, effect: 'ember', amount: 5 },
    result: 'recover 5 Ember',
    tone: 'storm',
  },
  necromancer: {
    name: 'Rook’s Vigil',
    weapon: 'skull',
    stats: { attack: 11, spirit: 2 },
    lore: 'The last bird to leave the tower left its shadow behind.',
    power: { name: 'Borrowed Watch', every: 5, bonus: 20, effect: 'vigil', amount: 1.5 },
    result: 'extend your skeletons’ lives by 1.5s, up to 25s remaining',
    tone: 'soul',
  },
  hemomancer: {
    name: 'Cup of First Light',
    weapon: 'chalice',
    stats: { attack: 11, healing: 4 },
    lore: 'The bell catches the first drop of dew each morning.',
    power: { name: 'Daybreak', every: 3, bonus: 15, effect: 'pulse', amount: 0.02 },
    result: 'heal yourself and nearby heroes for 2% of their maximum health',
    tone: 'blood',
  },
};
export const kestrelPlans = new Map(Object.values(plans).map((v) => [v.name, v]));

export function kestrelWeapon(classId) {
  if (!Object.hasOwn(plans, classId)) return;
  const { name, weapon, stats, lore } = plans[classId];
  const item = {
    name,
    weapon,
    stats: { ...stats },
    icon: CLASS_DEFS[classId].earned.icon,
    lore,
    equipSlot: 'mainhand',
    order: classId,
    rarity: 'Rare',
  };
  if (weapon === 'hammer') item.twoHanded = true;
  affinity(item, classId);
  return item;
}
