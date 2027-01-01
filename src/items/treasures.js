// Source catalogue and deterministic personal draws. Imports data only, never encounter simulation.
import { createRng, deriveSeed } from '../rng.js';
import { record } from '../core/validation.js';
import { fieldTreasures } from './fieldTreasures.js';
import { eliteTreasures } from './eliteTreasures.js';
import { dungeonTreasures } from './dungeonTreasures.js';
import { worldTreasures } from './worldTreasures.js';
import { raidTreasures } from './raidTreasures.js';

export const flourishText = (it) =>
  it.flourish === 'cinderscale' ? 'While worn, dashes leave a trail of cooling scales. Cosmetic only.' : '';
export const books = [fieldTreasures, eliteTreasures, dungeonTreasures, worldTreasures, raidTreasures];
export const treasures = Object.assign(Object.create(null), ...books);
export const treasureRoll = (seed, id, n) => createRng(deriveSeed(seed, 'treasure/' + id + '/' + n))();
export const earns = (table, n, draw) => n >= table.pity || draw < table.odds;
export function treasureItem(id) {
  const { item } = treasures[id];
  return { ...item, treasureId: id, icon: '◈' };
}
// Called just once inside the actual completion callback, in each recipient's context.
export function tryTreasure(history, seed, id) {
  if (!treasures[id] || treasures[id].firstRelic) return;
  const prior = history[id];
  if (prior?.won) return;
  const n = (prior?.n || 0) + 1;
  if (!earns(treasures[id], n, treasureRoll(seed, id, n))) {
    history[id] = { n };
    return;
  }
  history[id] = { n, won: true };
  return treasureItem(id);
}
// Counts are bounded. Keep earlier victories across odds changes. No inventory is minted on load.
export function validTreasure(history) {
  return (
    record(history) &&
    Object.entries(history).every(
      ([id, s]) =>
        Object.hasOwn(treasures, id) &&
        record(s) &&
        Number.isSafeInteger(s.n) &&
        s.n >= 1 &&
        !treasures[id].firstRelic &&
        s.n <= (s.won ? 1000000 : treasures[id].pity - 1) &&
        (s.won === undefined || s.won === true) &&
        Object.keys(s).every((k) => k === 'n' || k === 'won'),
    )
  );
}
