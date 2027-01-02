// May the current player act now? The one place that knows what holds a player back.
import { inAudience } from '../world/helix.js';
import { player, state } from '../core/state.js';
import { sceneRunning } from '../encounters/rules.js';

// In the world, on their feet, no menu open and no boss making its entrance.
export const present = () =>
  state.started && !player.cable && !state.dead && !state.talentsPaused && !state.shopOpen && !sceneRunning();
// Stunned by a bloodbound guard of the Blood Court (encounters/hemon.js).
export const dazed = () => player.bloodDaze > state.time;
// Free to fight, jump and dash.
export const mayAct = () => present() && !player.unravelAt && !dazed() && !inAudience(player);
// Wings and saddles leave the hands free. A fall into a chasm still locks combat.
export const mayCast = () => mayAct() && !player.voyage && !player.fallT;
