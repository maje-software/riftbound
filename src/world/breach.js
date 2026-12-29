// The permanent world change belongs to the host's campaign, separate from the travelling Broken Seal event.
import { helix } from './helix.js';

// Helix state is sent to every guest, even outside the raid. Encounter resets only rewind the expedition.
export const isBreached = () => helix.unsealed === true;
// The world builder supplies the population step so the encounter need not import the enemy simulation.
let populate;
export function setupBreach(releaseHorrors) {
  populate = releaseHorrors;
}
export function breakSeals() {
  if (isBreached()) return;
  helix.unsealed = true;
  populate();
}

export function restoreBreach(record) {
  // Older campaigns recorded the kill in the hero's ledger before there was a separate world flag.
  helix.unsealed =
    record.unsealed === true ||
    (record.unsealed === undefined && Array.isArray(record.progress?.bosses) && record.progress.bosses.includes('orison'));
  if (isBreached()) populate();
}

export const fallLength = 26;
export const breaking = [3.25, 3.98, 4.63, 5.21, 5.72, 6.16, 6.53, 6.83, 7.06];
export const ripTime = 7.55;
export const unmakingTime = 14.2;
export const endgameTime = 21.1;
