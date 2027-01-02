// A single definition drives the hit counter, impact art, and the description shown in equipment panels.
import { kestrelPlans } from './kestrelPlans.js';
export const recovery = 2;
const effects = {
  guard: 'gain an 8% health barrier for 4s',
  snare: 'slow the target for 3s',
  venom: 'poison for 20% attack per second for 4s',
  rewind: 'cut 1.5s from skills 2–5',
  siphon: 'restore 5% health',
  pulse: 'heal nearby allies and yourself for 4% health',
  ember: 'restore 12 Ember',
  signature: 'recover 2s of signature cooldown',
  edge: 'gain 2 Edges',
  scorch: 'burn for 32% attack per second for 3s',
  rush: 'recover 2s of weapon art cooldown',
  trinity: 'gain a 12% health barrier for 4s, restore 9 Ember and cut 1s from skills 2–5',
};
function power(name, every, bonus, effect, style) {
  return {
    name,
    every,
    bonus,
    effect,
    style,
    text:
      name + ' · Every ' + every + ' hits, deal +' + bonus + '% damage and ' + effects[effect] + '. ' + recovery + 's cooldown.',
  };
}
export const setPowers = {
  warrior: power('Resounding Iron', 5, 45, 'guard', 'warrior'),
  ranger: power('Briar Snare', 4, 65, 'snare', 'ranger'),
  shadowstalker: power('False Witness', 7, 75, 'edge', 'shadowstalker'),
  mage: power('Astral Reversal', 6, 55, 'rewind', 'mage'),
  necromancer: power('Soul Tithe', 6, 70, 'siphon', 'necromancer'),
  hemomancer: power('Shared Pulse', 5, 35, 'pulse', 'hemomancer'),
  abyss: power('Event Horizon', 6, 100, 'signature', 'abyss'),
  valedorn: power('Coronation', 6, 80, 'rush', 'valedorn'),
  caelune: power('Moonrise', 5, 60, 'ember', 'caelune'),
  hollow: power('Hollow Bite', 5, 60, 'venom', 'hollow'),
  unburnt: power('Rekindle', 5, 90, 'scorch', 'unburnt'),
};
const legends = new Map([
  ['God Machine', power('Rail Strike', 5, 85, 'rush', 'rail')],
  ['ORISON’s Heart', power('Trinity', 9, 70, 'trinity', 'trinity')],
  ['Twilight & Midnight', power('Nightshade', 6, 55, 'venom', 'shadowstalker')],
  ['Moonpiercer', power('Hunter’s Moon', 5, 70, 'snare', 'caelune')],
  ['The Last Watch', power('Hold Fast', 6, 40, 'guard', 'warrior')],
  ['Orris’s Orrery', power('Time Slip', 7, 45, 'rewind', 'mage')],
  ['Remembrance', power('Last Rites', 7, 50, 'siphon', 'necromancer')],
  ['The Vein of Stars', power('Blood Star', 6, 35, 'pulse', 'hemomancer')],
  ['Singularity Edge', power('Void Cut', 7, 80, 'ember', 'abyss')],
  ['Seraphel’s Last Tooth', power('Solar Flare', 6, 65, 'rush', 'unburnt')],
]);
export const legendaryPower = (it) => (it?.rarity === 'Legendary' ? legends.get(it.name) : undefined);

// Affix counters use object identity. All copies of the same plan share one entry, including an off-hand dagger.
const chimes = new Map();
for (const [name, plan] of kestrelPlans) {
  const { every, bonus } = plan.power;
  chimes.set(name, {
    ...plan.power,
    style: 'kestrel',
    text:
      plan.power.name +
      ' · Every ' +
      every +
      ' hits, deal +' +
      bonus +
      '% damage and ' +
      plan.result +
      '. ' +
      recovery +
      's cooldown.',
  });
}
export const itemPower = (it) => (it?.rarity === 'Rare' ? chimes.get(it.name) : legendaryPower(it));
