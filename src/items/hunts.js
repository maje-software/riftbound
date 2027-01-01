// Authored field hunts and independent per-hero draws. No world, combat or cosmetic RNG.
import { record } from '../core/validation.js';
import { createRng, deriveSeed } from '../rng.js';

export const hunts = {
  wolves: {
    item: 'whistle',
    name: 'The Split Whistle',
    family: 'Wild wolf packs',
    kinds: ['stalker', 'moorStalker', 'mossStalker', 'rareStalker'],
    trail: 'Gloam wolves at Emberwatch, Moor wolves, Thornwood wolves and Starfang.',
    odds: 0.001,
    lore: 'Two notes for the hunt. One to come home. The silver split on the third note, and the pack still waits.',
  },
  bandits: {
    item: 'payroll',
    name: 'The Widow’s Payroll',
    family: 'Forest bandits',
    kinds: ['bandit'],
    trail: 'Greenwood and Red Sash bandits, including ambushers, cutthroats and patrols. Sami keeps his own spoils.',
    odds: 0.001,
    gold: 80,
    title: 'Last on the Ledger',
    lore: '“Pay the drivers first.” Under a smear of red wax, someone has drawn a wheel with a missing spoke.',
  },
};
const family = new Map(Object.entries(hunts).flatMap(([key, h]) => h.kinds.map((kind) => [kind, key])));
export function huntSource(e) {
  if (e.hp !== 0 || e.friend || e.boss || e.sami || e.practice || e.raidPost || e.dungeonBoss || e.summoned) return;
  return family.get(e.kind);
}
// The ordinal is specific to this family. Heroes keep their stream across seats, worlds and reloads.
export function huntRoll(seed, source, ordinal) {
  return createRng(deriveSeed(seed, 'heirloom/' + source + '/' + ordinal))();
}
export function winsHunt(source, draw) {
  return draw >= 0 && draw < hunts[source].odds;
}
export function tryHunt(h, source) {
  const at = (h.counts[source] = Math.min(1e10, (h.counts[source] || 0) + 1));
  const { item } = hunts[source];
  if (h.found[item] || !winsHunt(source, huntRoll(h.seed, source, at))) return false;
  h.found[item] = { source, at };
  return true;
}
export function validHunts(h) {
  if (!record(h) || !Number.isInteger(h.seed) || h.seed >>> 0 !== h.seed || !record(h.counts) || !record(h.found)) return false;
  for (const [key, count] of Object.entries(h.counts))
    if (!Object.hasOwn(hunts, key) || !Number.isSafeInteger(count) || count < 1 || count > 1e10) return false;
  for (const [item, entry] of Object.entries(h.found)) {
    if (
      !record(entry) ||
      typeof entry.source !== 'string' ||
      !Object.hasOwn(hunts, entry.source) ||
      hunts[entry.source].item !== item ||
      !Number.isSafeInteger(entry.at) ||
      entry.at < 1 ||
      !(entry.at <= h.counts[entry.source]) ||
      !winsHunt(entry.source, huntRoll(h.seed, entry.source, entry.at))
    )
      return false;
  }
  return h.paid === undefined || (h.paid === true && !!h.found.payroll);
}
