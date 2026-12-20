// Independent local camera target for click scouting.
import { OVERWORLD_WIDTH, world, pocketAt } from './constants.js';
import { player } from './state.js';
import { layerOf } from '../world/layers.js';
import { west } from '../world/tide.js';
export const survey = { debug: false, focus: null };
// Keep absolute coordinates until a marker has been assigned to a chart.
// Skyreach, the Underroads and the mainland overlap after projection.
export const chartAt = (x, y) => pocketAt(x, y) || layerOf(y);
export const chartKey = () => chartAt(player.x, player.y);
export function look(at) {
  const z = chartKey(),
    off = z === 'tide' ? west : 0;
  const stop = (n, lo, hi) => Math.max(lo, Math.min(hi, n));
  survey.focus = {
    x: stop(at.x, off, off + (off ? 19100 : OVERWORLD_WIDTH)),
    y: stop(at.y, off ? 6200 : 0, off ? 19200 : world.h),
    z,
    tp: player.tp,
  };
}
export function focus() {
  const a = survey.focus;
  if (a && (a.z !== chartKey() || a.tp !== player.tp)) survey.focus = null;
  return survey.focus;
}
