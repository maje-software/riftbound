// Draughts and elixirs: bought from vendors, kept in the bag, drunk with a click.
import { gameSfx, toast, uiChanged } from '../core/events.js';
import { bag, player, state } from '../core/state.js';
import { receiveHealing } from '../player/healing.js';
import { gainXp, progress } from '../player/progress.js';

const MINUTES = 5;
// give: added to what statTotals() (or the damage) counts while it lasts.
export const TONICS = {
  apple: { name: 'Orchard Apple', icon: '●', desc: 'Restore 25 Ember. Once every 20 seconds', ember: 25 },
  heal: { name: 'Healing Draught', icon: '♥', desc: 'Heals 45% of your vitality. Once every 12 seconds', heal: 0.45 },
  bigheal: { name: 'Greater Healing Draught', icon: '♥', desc: 'Heals 80% of your vitality. Once every 12 seconds', heal: 0.8 },
  fury: { name: 'Tonic of Fury', icon: '🜂', desc: '+12% damage for five minutes', give: { attack: 12 } },
  stone: { name: 'Stoneskin Tonic', icon: '⛨', desc: '+20 armour for five minutes', give: { defense: 20 } },
  swift: {
    name: 'Quicksilver',
    icon: '➶',
    desc: '+15 haste and +8% walking speed for five minutes',
    give: { haste: 15, walk: 8 },
  },
  wisdom: { name: 'Elixir of Remembering', icon: '✺', desc: '+24 XP. You remember things that you never did', xp: 24 },
  milk: { name: 'Contraband Milk', icon: '🥛', desc: 'Heals 10%. Moustache for five minutes', heal: 0.1, give: { defense: 1 } },
};
export function giveTonic(id) {
  const t = TONICS[id],
    have = bag.find((it) => it.tonic === id);
  if (have) have.qty = (have.qty || 1) + 1;
  else
    bag.push({
      id: 'tonic_' + id,
      tonic: id,
      name: t.name,
      icon: t.icon,
      qty: 1,
      type: 'Consumable',
      rarity: 'Common',
      description: t.desc + (t.ember ? '. Click to eat.' : '. Click to drink.'),
      lore: t.ember ? 'Still warm from the orchard sun.' : 'Shake well. Do not shake hard.',
      stats: {},
    });
  uiChanged('bag');
}
export function drink(i) {
  const it = bag[i],
    t = TONICS[it?.tonic];
  if (!t || !state.started || state.dead) return;
  if (t.ember) {
    const left = Math.ceil((player.ateAt ?? -30) + 20 - state.time);
    if (left > 0 && left <= 20) return toast('WAIT ' + left + ' SECONDS BEFORE EATING');
    if (player.energy >= 100) return toast('EMBER ALREADY FULL');
    player.ateAt = state.time;
    player.energy = Math.min(100, player.energy + t.ember);
  }
  if (
    t.give &&
    !t.heal &&
    progress().tonics?.[it.tonic] > state.time + MINUTES * 60 - 15 &&
    progress().tonics?.[it.tonic] < state.time + MINUTES * 60 + 5
  )
    return toast('ALREADY FRESH · SAVE THIS TONIC');
  if (t.heal) {
    const wait = Math.ceil((player.drankAt ?? -99) + 12 - state.time);
    if (wait > 0 && wait <= 12) return toast(`YOU CANNOT DRINK AGAIN FOR ${wait} SECONDS`);
    if (player.hp >= player.max && !t.give) return;
    player.drankAt = state.time;
    receiveHealing(player.max * t.heal);
  }
  if (t.give) (progress().tonics ??= {})[it.tonic] = state.time + MINUTES * 60;
  if (t.xp) gainXp(t.xp);
  // Older saves may omit the quantity on a single draught.
  if (it.qty > 1) it.qty--;
  else bag.splice(i, 1);
  gameSfx('heal');
  toast(t.name.toUpperCase());
  uiChanged('bag');
}
export function tonicGives(what) {
  const on = progress().tonics;
  if (!on) return 0;
  let sum = 0;
  for (const id in on) if (on[id] > state.time && on[id] < state.time + MINUTES * 60 + 5) sum += TONICS[id]?.give?.[what] || 0;
  return sum;
}
