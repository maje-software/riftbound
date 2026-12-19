// Independent local camera target for click scouting.
import { OVERWORLD_WIDTH, world, pocketAt } from './constants.js';
import { player } from './state.js';
import { layerOf } from '../world/layers.js';
import { west } from '../world/tide.js';
export const survey = { debug: false, focus: null };
export function chartKey() {
  return pocketAt(player.x, player.y) || layerOf(player.y);
}
export function look(at) {
  const z = chartKey(),
    off = z === 'tide' ? west : 0;
  const stop = (n, lo, hi) => Math.max(lo, Math.min(hi, n));
  survey.focus = {
    x: stop(at.x, off, off + (off ? 9550 : OVERWORLD_WIDTH)),
    y: stop(at.y, off ? 3100 : 0, off ? 9300 : world.h),
    z,
    tp: player.tp,
  };
}
export function focus() {
  const a = survey.focus;
  if (a && (a.z !== chartKey() || a.tp !== player.tp)) survey.focus = null;
  return survey.focus;
}
