// debug.pos: where you are, twice a second while you move: world x y (today's coordinates), layer, zone, district, instance,
// the world point under the mouse, and a teleport line to paste back. debug.here() prints it once, on demand.
import { channel, debugOn, dlog } from './console.js';
import { pocketAt } from '../core/constants.js';
import { pickGround } from '../core/projection.js';
import { input, mouseWorld, player } from '../core/state.js';
import { cam } from '../render/canvas.js';
import { layerOf, groundY } from '../world/layers.js';
import { regionAt } from '../world/regions.js';
import { districtAt, onPeak } from '../world/relief.js';

let timer = 0,
  last = null;
const r = (v) => Math.round(v);
function describe() {
  const x = player.x,
    y = player.y,
    layer = layerOf(y),
    gy = groundY(y),
    pocket = pocketAt(x, y),
    // The ground under the mouse now: mouseWorld is where it was when it last moved.
    { x: mx, y: my } = pickGround(input.aimX + cam.x, input.aimY + cam.y, player);
  const where = pocket
    ? `instance ${pocket}`
    : [layer, regionAt(x, gy)?.name, districtAt(x, gy)?.name, onPeak(x, gy) ? 'ON A MOUNTAIN' : ''].filter(Boolean).join(' · ');
  return (
    `you ${r(x)}, ${r(y)} · ${where}` +
    (mouseWorld.known ? `\n   mouse ${r(mx)}, ${r(my)}${onPeak(mx, groundY(my)) ? ' (on a mountain)' : ''}` : '') +
    `\n   back here: __riftboundDebug.teleport(${r(x)}, ${r(y)})`
  );
}
function tick() {
  if (!debugOn.pos) return;
  const moved = !last || Math.hypot(player.x - last.x, player.y - last.y) > 8;
  if (!moved && performance.now() - last.at < 3000) return;
  last = { x: player.x, y: player.y, at: performance.now() };
  dlog('pos', describe());
}

// Runs once at startup, called by main.js.
export function setupPositionDebug() {
  channel('pos', 'Your position twice a second while you move (zone, layer, mouse point, a teleport line to come back)', {
    on() {
      last = null;
      timer = setInterval(tick, 500);
    },
    off() {
      clearInterval(timer);
    },
  });
  // Once, on demand: debug.here()
  if (globalThis.debug) globalThis.debug.here = () => (console.log(describe()), 'debug.here: printed');
}
