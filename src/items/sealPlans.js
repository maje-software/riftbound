// The six personal trinkets. Engravings, signature effects and their previews share the same strengths.
import { affinity } from './attributes.js';

const cut = (title, first, tempered, describe) => ({ title, first, tempered, describe });
const designs = {
  warrior: {
    name: 'Ram’s Teeth',
    lore: 'The ram broke the iron door. Its carved head still guards the gap.',
    tint: '#ffad64',
    stats: { attack: 4, defense: 3 },
    cuts: [
      cut('Breach', 3, 5, (n) => 'Prime Riposte for ' + n + 's. Cleave immediately to counter in a full circle.'),
      cut('Holdfast', 1.5, 2.5, (n) => 'Parry the next blow within ' + n + 's. Reduce it by 65% and ready Riposte.'),
    ],
  },
  ranger: {
    name: 'Gale Spindle',
    lore: 'Wind the thread against the wind and the flock turns as one.',
    tint: '#b9eb72',
    stats: { attack: 4, haste: 2 },
    cuts: [
      cut('Fletching', 1.6, 2.4, (n) => 'Rain your ammunition on the signature area for ' + n + 's. Each volley wets targets.'),
      cut('Slipstream', 3, 5, (n) => 'Run 25% faster and send your wolves hunting 50% faster for ' + n + 's.'),
    ],
  },
  shadowstalker: {
    name: 'Borrowed Minute',
    lore: 'A thief once stole a minute from the clock above the gallows.',
    tint: '#cea5ff',
    stats: { attack: 4, crit: 2 },
    cuts: [
      cut('Cut Time', 2, 3, (n) => 'Gain ' + n + ' Edges and cut ' + n + 's off Death Mark. Spend them within 10s.'),
      cut('Dark Exit', 2, 3, (n) => 'Move 32% faster and leave slowing, damaging smoke at your feet for ' + n + 's.'),
    ],
  },
  mage: {
    name: 'Star in Glass',
    lore: 'The star fell twice. A glassblower caught the second light.',
    tint: '#76ddff',
    stats: { attack: 4, haste: 2 },
    cuts: [
      cut(
        'Afterglow',
        80,
        125,
        (n) => 'A meteor lands in the signature area after 0.85s for ' + n + '% attack. Heat meets Rime in a steam blast.',
      ),
      cut('Refraction', 8, 13, (n) => 'Refresh Blink and gain a barrier worth ' + n + '% of your health for 5s.'),
    ],
  },
  necromancer: {
    name: 'Empty Reliquary',
    lore: 'The keeper insists the cage is empty. Something inside keeps answering.',
    tint: '#67f7bd',
    stats: { attack: 4, spirit: 1 },
    cuts: [
      cut(
        'Unlatch',
        5,
        8,
        (n) => 'Call a wraith for ' + n + 's. It follows your Soulbolt target and benefits from minion talents.',
      ),
      cut(
        'Bone Tithe',
        4,
        6,
        (n) => 'Drain life for ' + n + 's and gain a barrier worth 3% health per living minion, up to 15%.',
      ),
    ],
  },
  hemomancer: {
    name: 'Threaded Heart',
    lore: 'A single strand of red silk stitches two pulses together.',
    tint: '#ff879e',
    stats: { attack: 4, healing: 4 },
    cuts: [
      cut(
        'Quick Stitch',
        2,
        4,
        (n) => 'Advance mastery by ' + n + ' casts. At four, your next spell is empowered and shields the party.',
      ),
      cut(
        'Lifeline',
        14,
        22,
        (n) => 'Shield the ally with the lowest health fraction in sight for ' + n + '% of their health. Can choose you.',
      ),
    ],
  },
};
export const sealPlan = (id) => Object.hasOwn(designs, id) && designs[id];
export const sealName = (id, stage) => (stage === 3 ? 'Tempered ' : '') + designs[id].name;
export function sealItem(id, stage = 1) {
  const plan = sealPlan(id);
  if (!plan) return;
  const item = {
    name: sealName(id, stage),
    icon: '◈',
    lore: plan.lore,
    classSeal: id,
    material: 'Enamel',
    order: id,
    bound: id,
    rarity: stage === 3 ? 'Epic' : 'Rare',
    equipSlot: 'trinket',
    stats: { ...plan.stats },
  };
  affinity(item, id);
  return item;
}
export function engraving(id, stage, choice) {
  const c = designs[id].cuts[choice];
  const amount = stage === 3 ? c.tempered : c.first;
  return { title: c.title, amount, text: c.describe(amount) };
}
export const sealLabels = new Map();
for (const id of Object.keys(designs))
  for (const stage of [1, 3]) sealLabels.set(sealName(id, stage), { id, tempered: stage === 3 });
