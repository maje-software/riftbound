// Automatic picture quality: a coarser canvas after sustained slow frames, a finer one again after a long, clearly fast stretch.
// Options → Quality 'auto' only. The HUD is made of page elements and stays sharp.
import { renderQuality, resize, setRenderQuality } from './canvas.js';

const STEP = 0.1,
  COARSEST = 0.6;
let time, sum, frames, slowRuns, cooldown, ceiling, futile, descent, climbed;
// Everything forgotten, for a new start at full quality.
export function resetQuality() {
  time = sum = frames = 0;
  slowRuns = 0; // slow measurements in a row
  cooldown = 8000; // the first seconds of play paint the sprites and the map: they say nothing about the machine
  ceiling = 1;
  futile = false; // a coarser picture did not help
  descent = null; // where a run of steps down began: { from, ceiling, ms }
  climbed = Infinity; // ms since the picture last got finer
}
resetQuality();
const step = (by) => Math.round((renderQuality + by) * 10) / 10;
// Which quality the last stretch asks for, at `ms` per frame.
function choose(ms, auto) {
  const slow = ms > 20.5,
    fast = ms < 17.4;
  slowRuns = slow ? slowRuns + 1 : 0;
  if (fast) futile = false;
  if (!auto || !slow) descent = null;
  if (!auto || cooldown > 0) return renderQuality;
  // Two slow measurements in a row: arriving somewhere new is slow for a second or two, while its sprites are painted.
  if (slowRuns > 1 && renderQuality > COARSEST && !futile) {
    descent ??= { from: renderQuality, ceiling, ms };
    return Math.max(COARSEST, step(-STEP));
  }
  if (slow && descent) {
    // At the coarsest and not a fifth faster than at the start: pixels are not what is slow here (a crowd in Firefox,
    // which draws every shape of every person by itself). Back to the picture it had, until frames are fast again.
    const began = descent;
    descent = null;
    if (ms <= began.ms * 0.8) return renderQuality;
    ceiling = began.ceiling;
    futile = true;
    return began.from;
  }
  return fast && renderQuality < ceiling ? Math.min(ceiling, step(STEP)) : renderQuality;
}
// Called with the length of every frame that drew the world. True when the canvas has another size now: it is empty and has
// to be painted at once, or the screen would flash black.
export function measureQuality(elapsed, auto) {
  time += elapsed;
  // One long frame (the sprites of a new region, the map's sheet) counts as a slow frame, not as a slow stretch: on its
  // own it took the picture down a step, and with the rule on climbing back for good.
  sum += Math.min(elapsed, 100);
  frames++;
  cooldown = Math.max(0, cooldown - elapsed);
  climbed += elapsed;
  if (time < 1600) return false;
  const next = choose(sum / frames, auto);
  time = sum = frames = 0;
  if (next === renderQuality) return false;
  const up = next > renderQuality;
  // Climbing back made it slow again: stay at the level that held. (Slow a minute or more later is another place.)
  if (!up && climbed < 60000) ceiling = next;
  climbed = up && !futile ? 0 : Infinity;
  cooldown = up ? 30000 : 4000;
  setRenderQuality(next);
  resize();
  return true;
}
