// Independent local camera target for click scouting.
import { OVERWORLD_WIDTH, world, pocketAt } from './constants.js';
import { clamp } from './math.js';
import { player } from './state.js';
import { layerOf } from '../world/layers.js';
import { westChart } from '../world/tide.js';
export const survey = { debug: false, focus: null };
// Keep absolute coordinates until a marker has been assigned to a chart.
// Skyreach, the Underroads and the mainland overlap after projection.
export const chartAt = (x, y) => pocketAt(x, y) || layerOf(y);
export const chartKey = () => chartAt(player.x, player.y);
export function look(at, bounds) {
  const z = chartKey(),
    { left, right, top, bottom } =
      bounds || (z === 'tide' ? westChart : { left: 0, right: OVERWORLD_WIDTH, top: 0, bottom: world.h });
  survey.focus = {
    x: clamp(at.x, left, right),
    y: clamp(at.y, top, bottom),
    z,
    tp: player.tp,
  };
}
export function focus() {
  const a = survey.focus;
  if (a && (a.z !== chartKey() || a.tp !== player.tp)) survey.focus = null;
  return survey.focus;
}
