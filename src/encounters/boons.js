// Personal Black Death rewards. Only the host rolls offers and accepts picks, and nothing here enters campaign saves.
import { burst, gameSfx, toast } from '../core/events.js';
import { worldSeed } from '../core/seed.js';
import { curSlot, player, state } from '../core/state.js';
import { createRng, deriveSeed } from '../rng.js';
import { arena } from '../world/map.js';

export const blessings = {
  wrath: { name: 'War cry', text: '+16% damage', limit: 6, icon: 0 },
  shell: { name: 'Iron oath', text: 'Take 8% less damage', limit: 5, icon: 4 },
  drain: { name: 'Blood pact', text: 'Leech 4% of damage', limit: 4, icon: 7 },
  finish: { name: 'Last rites', text: '+40% vs foes below 40% HP', limit: 5, icon: 18 },
  haste: { name: 'Flash frost', text: 'Slow foes for 0.35s on hit', limit: 2, icon: 11 },
  seed: { name: 'Rebirth', text: 'Heal 12% after each wave', limit: 4, icon: 3 },
  fury: { name: 'Last stand', text: '+35% damage below half HP', limit: 4, icon: 2 },
  heart: { name: 'Heartfire', text: 'Heal 50% now', icon: 14 },
  sacrifice: { name: 'Glass edge', text: '+30% damage, take 10% more', icon: 16 },
  moon: { name: 'Moonwell', text: 'Fill Ember and heal 20% now', icon: 12 },
};
function heal(fraction) {
  player.hp = Math.min(player.max, player.hp + Math.ceil(player.max * fraction));
}
function inRing() {
  return arena.state !== 'idle' && Math.hypot(player.x - arena.x, player.y - arena.y) <= arena.r + 50;
}
export function trial() {
  const data = curSlot?.sim.trial;
  return data && data.run === arena.run && inRing() ? data : null;
}
export function awardChoice() {
  if (!inRing() || state.dead) return;
  const ranks = trial()?.ranks || {};
  if (ranks.seed) heal(0.12 * ranks.seed);
  // Drawing a reward must not advance the combat or loot random stream.
  const roll = createRng(deriveSeed(worldSeed, 'black-death/' + arena.run + '/' + arena.wave));
  const choices = Object.keys(blessings).filter((k) => !(ranks[k] >= blessings[k].limit));
  const offer = [];
  for (let i = 0; i < 3; i++) offer.push(choices.splice(Math.floor(roll() * choices.length), 1)[0]);
  curSlot.sim.trial = { run: arena.run, wave: arena.wave, ranks, offer };
}
export function chooseBoon({ run, wave, pick }) {
  const active = trial();
  if (!active || state.dead || !state.started || active.run !== run || active.wave !== wave || !active.offer.includes(pick))
    return;
  const { ranks } = active;
  active.offer = [];
  if (pick === 'heart') heal(0.5);
  else if (pick === 'moon') {
    player.energy = 100;
    heal(0.2);
  } else ranks[pick] = (ranks[pick] || 0) + 1;
  gameSfx('heal');
  burst(player.x, player.y, '#e0bcff', 14);
  toast(blessings[pick].name.toUpperCase() + ' · ' + blessings[pick].text);
}
export function trialStrike(target, amount) {
  const r = trial()?.ranks;
  if (!r) return amount;
  if (r.haste) target.slow = Math.max(target.slow || 0, 0.35 * r.haste);
  const multiplier =
    1 +
    0.16 * (r.wrath || 0) +
    0.3 * (r.sacrifice || 0) +
    (target.hp < target.max * 0.4 ? 0.4 * (r.finish || 0) : 0) +
    (player.hp < player.max * 0.5 ? 0.35 * (r.fury || 0) : 0);
  const total = amount * multiplier;
  if (r.drain) player.hp = Math.min(player.max, player.hp + 0.04 * r.drain * Math.max(0, Math.min(total, target.hp)));
  return total;
}
export function trialDefense(amount) {
  const r = trial()?.ranks;
  return r ? amount * (1 - 0.08 * (r.shell || 0)) * (1 + 0.1 * (r.sacrifice || 0)) : amount;
}
