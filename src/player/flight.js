// Wing flight stays on the current layer. A separate sustained climb crosses the cloud deck.
import { wet } from '../world/soundings.js';
import { swimFromBank } from '../encounters/tide.js';
import { inVortex } from '../world/vortex.js';
import { aboard, flightWindow, helixWall } from '../world/helix.js';
import { riskyDeck, fragileGap } from '../world/faults.js';
import { altAt, jumpHeight, SPLASH_ALT } from '../world/air.js';
import { inChasm } from '../world/chasms.js';
import { slip } from './precipice.js';
import { spanAt } from '../world/spans.js';
import { onPeak } from '../world/relief.js';
import { dismount } from './mounts.js';
import { isTrial } from '../world/elevation.js';
import { depth, watch, rimWall } from '../world/umbrage.js';
import { OVERWORLD_WIDTH, SKY, pocketAt } from '../core/constants.js';
import { burst, gameSfx, toast } from '../core/events.js';
import { clamp } from '../core/math.js';
import { freeFlight, NET } from '../core/session.js';
import { player, state } from '../core/state.js';
import { inFight, sceneRunning } from '../encounters/rules.js';
import { progress } from './progress.js';
import { inCave } from '../world/caves.js';
import { collides } from '../world/collision.js';
import { clampY, groundY, layerOf } from '../world/layers.js';

export const FLIGHT = {
  holdFor: 0.26, // a short press jumps and the wings unfold just before the apex
  climb: 2.2, // seconds from the ground to the clouds
  rise: 1.35, // the same without the climbing key, which only leads to the height for travelling:
  cruise: 0.74,
  sink: 1.5,
  speed: 540,
  glide: 330,
  boost: 1.7, // through a wind ring
  aboveReach: 0.3, // cruise safely above ground threats outside combat
  duringFight: 0.28, // boss fights keep you below this height
  caveRoof: 0.5,
};
export const airborne = (p = player) => (p.alt || 0) > 0 || p.fallT > 0;
// Standing at once, wherever they are put: no flight, jump, fall or landing goes on.
export function backOnFeet(p = player) {
  if (p.unravelAt) p.unravelAt = 0;
  if (p.voyage) p.voyage = null;
  if (p.heldAbove) delete p.heldAbove;
  if (p.boarding) p.boarding = null;
  if (p.shaftUntil) p.shaftUntil = 0;
  if (p.rising) p.rising = null;
  if (p.dive) {
    p.dive = null;
    p.diveT = 0;
  }
  if (p.ropeRide) p.ropeRide = '';
  Object.assign(p, { alt: 0, flying: false, climbing: false, holdFly: 0, boost: 0, bank: 0, airVX: 0, airVY: 0 });
  Object.assign(p, { jumpT: 0, flipAt: 0, landT: 0, fallT: 0, edgeT: 0, fallLocked: false, landing: null });
}
// A high pass is safe for travel. Give ground enemies a chance to return fire after a cast.
export const unreachable = () =>
  player.alt > FLIGHT.aboveReach && layerOf(player.y) === 'ground' && !inFight() && state.time - (player.castAt ?? -99) >= 5;
export const canFly = () => (!!progress().skyborne || freeFlight) && !pocketAt(player.x, player.y) && !sceneRunning();

// Walls, water, trees and islands only matter on foot; a cave's rock matters always.
export function blockedInAir(x, y) {
  if (layerOf(y) === 'sky') return x > OVERWORLD_WIDTH - player.r;
  if (layerOf(y) === 'ground' && onPeak(x, y, -12)) return true;
  if (layerOf(y) !== 'deep' && isTrial(x, groundY(y), player.r)) return true;
  if ((layerOf(y) !== 'deep' && rimWall(x, groundY(y), player.r, true)) || pocketAt(x, y) || x > OVERWORLD_WIDTH - player.r)
    return true;
  return layerOf(y) === 'deep' && !inCave(x, y, player.r, true);
}
// The nearest place to stand, searched in growing circles.
const retryAt = new WeakMap(); // glider -> when to look again: a search that finds nothing tries thousands of places
function landingSpot() {
  const wait = retryAt.get(player) - state.time;
  if (wait > 0 && wait <= 0.5) return null;
  // A glider can descend over deep water far beyond the southern coast.
  // Keep the precise near search, then widen the rings without crossing into the next layer.
  const layer = layerOf(player.y),
    limit = layer === 'ground' ? 24000 : 5100;
  for (let r = 20; r < limit; r += r < 5100 ? 22 : 155)
    for (let i = 0; i < 16; i++) {
      const a = (i * 6.283) / 16 + r,
        x = player.x + Math.cos(a) * r,
        y = player.y + Math.sin(a) * r;
      if (layerOf(y) !== layer || clampY(y, player.r) !== y || blockedInAir(x, y) || !footing(x, y)) continue;
      // Try only reachable landing spots. Walking the far side of a ridge is no use to a stranded glider.
      let clear = true;
      if (layer === 'ground')
        for (let s = 48; s < r; s += 48)
          if (
            rimWall(player.x + Math.cos(a) * s, groundY(player.y) + Math.sin(a) * s, player.r, true) ||
            isTrial(player.x + Math.cos(a) * s, groundY(player.y) + Math.sin(a) * s, player.r)
          ) {
            clear = false;
            break;
          }
      if (clear) return { x, y };
    }
  retryAt.set(player, state.time + 0.5);
  return null;
}
function changeLayer(top, alt, text) {
  burst(player.x, player.y, '#c5edff', 24);
  player.y = top + groundY(player.y);
  player.climbing = false;
  burst(player.x, player.y, '#e0f6ff', 18);
  player.alt = alt;
  state.moveTarget = null;
  gameSfx(top === SKY ? 'spiritRise' : 'dash');
  if (text) toast(text);
}
// Part of the own player's tick (a network guest runs it for itself). mx, my: the direction of the movement keys.
// Returns true while flying: then it has moved the player, and walking is skipped.
export function updateFlight(dt, mx, my) {
  if (aboard(player)) {
    const held = state.input.keys[' '] || state.input.keys['6'];
    const up = !!(held && flightWindow() && (progress().skyborne || freeFlight));
    if (!up && !player.alt) return false;
    if (up && !player.alt) takeOff();
    player.flying = up;
    player.alt = clamp((player.alt || 0) + (up ? 0.56 : -0.7) * dt, 0, FLIGHT.duringFight);
    glide(dt, steer(dt, mx, my, up));
    player.walkBlend = 0;
    return true;
  }
  const ascend = !!state.input.keys['6'],
    was = player.alt || 0,
    up = wingsOut(dt, !!state.input.keys[' '] || ascend, was),
    layer = layerOf(player.y);
  player.flying = up;
  player.climbing = up && ascend && layer === 'ground' && !inFight();
  if (!up && !was) {
    if (layer !== 'sky' || !collides(player.x, player.y, player.r)) return false;
    changeLayer(0, 0.97); // nothing under your feet
    return true;
  }
  if (!was) takeOff();
  climb(dt, up, ascend, layer);
  const course = steer(dt, mx, my, up),
    low = !up && player.alt <= 0.06;
  // Flying over the funnel is safe. Folding the wings into it commits the same fall as a jump.
  if (low && inVortex(player.x, player.y)) {
    player.alt = 0;
    return true;
  }
  if (low && (inChasm(player.x, player.y) || fragileGap(player.x, player.y, state.time))) {
    slip(player.x, player.y, true);
    return true;
  }
  if (low && layer === 'ground' && player.x < OVERWORLD_WIDTH && wet(player.x, player.y)) {
    if (player.alt > 0) glide(dt, course);
    else if (NET.role === 'guest') player.alt = SPLASH_ALT;
    else swimFromBank({ x: player.x, y: player.y }, null);
    return true;
  }
  // Flight above the clouds is unobstructed. Stay aloft until the ground
  // below is legal, including the sealed side of the Nightgate.
  if (low && layer === 'sky' && collides(player.x, player.y, player.r)) {
    const y = groundY(player.y);
    if (blockedInAir(player.x, y) || (!watch.open && depth(player.x, y) < 1)) {
      if (!player.heldAbove) toast('NO LANDING HERE · GLIDE TO OPEN GROUND');
      player.heldAbove = true;
      player.alt = 0.07;
      glide(dt, course);
      return true;
    }
  }
  if (player.heldAbove && (up || layer !== 'sky')) delete player.heldAbove;
  if (low && (layer !== 'sky' || player.landing) && !footing(player.x, player.y)) {
    if (driftToLand(course)) return true;
  } else player.landing = null;
  glide(dt, course);
  player.walkBlend = 0;
  crossLayers(layer, up && ascend);
  if (!player.alt) burst(player.x, player.y + 8, '#bfe6ff', 10);
  return true;
}
// Is the key held long enough, and may the wings unfold here? held: Space or the climbing key. was: the height so far.
function wingsOut(dt, held, was) {
  player.holdFly = held ? (player.holdFly || 0) + dt : 0;
  player.boost = Math.max(0, (player.boost || 0) - dt);
  // A walking trial. Don't let a glider skip the ramp, or launch while standing below the bridge.
  const grounded = held && (isTrial(player.x, player.y, player.r) || (!was && !!spanAt(player.x, player.y)));
  if (grounded && player.holdFly >= FLIGHT.holdFor && player.holdFly - dt < FLIGHT.holdFor && canFly())
    toast('CROSS ON FOOT · TAKE OFF BEYOND THE ARCH');
  // A committed acrobatic jump has the same takeoff lock even when the flip animation was skipped.
  if (!held || (player.jumpT && player.flipRolled) || grounded || !canFly()) return false;
  return was > 0 || (player.holdFly > FLIGHT.holdFor && !(player.slowFor > 0));
}
function takeOff() {
  if ((player.mount && player.mount !== 'eclipse') || player.mounting) dismount();
  player.airVX = player.airVY = player.bank = 0;
  if (player.jumpT) {
    // Transfer the same height into flight coordinates, avoiding a downward snap on takeoff.
    player.alt = Math.min(1, altAt(jumpHeight(player)));
    player.jumpT = player.flipAt = 0;
    delete player.jumpZ;
  }
  gameSfx('wind');
  player.dash = 0;
}
// The height: up to the roof of this layer while the wings are out, down again when they fold.
function climb(dt, up, ascend, layer) {
  const roof = layer === 'deep' ? FLIGHT.caveRoof : layer === 'sky' || ascend ? 1 : FLIGHT.cruise,
    top = layer === 'ground' && inFight() ? FLIGHT.duringFight : roof,
    alt = player.alt || 0;
  if (up && alt <= top) player.alt = Math.min(top, alt + dt / (ascend ? FLIGHT.climb : FLIGHT.rise));
  else player.alt = Math.max(0, alt - dt / FLIGHT.sink);
}
// Eases into turns and banks into the change in heading. Letting go brakes towards a hover. Returns the course: a direction and
// a speed.
function steer(dt, mx, my, up) {
  const vx = player.airVX || 0,
    vy = player.airVY || 0,
    ease = 1 - Math.exp(-dt * (mx || my ? 8 : 11));
  player.bank = (player.bank || 0) + (clamp((vx * my - vy * mx) * 2 + mx * 0.22, -1, 1) - (player.bank || 0)) * ease;
  player.airVX = vx + (mx - vx) * ease;
  player.airVY = vy + (my - vy) * ease;
  const still = !up && !player.alt;
  return {
    dx: still ? 0 : player.airVX,
    dy: still ? 0 : player.airVY,
    speed: (up ? FLIGHT.speed : FLIGHT.glide) * (player.boost > 0 ? FLIGHT.boost : 1) * (player.slowFor > 0 ? player.slowTo : 1),
  };
}
const footing = (x, y) => !spanAt(x, y) && !riskyDeck(x, y, state.time) && !collides(x, y, player.r);
// Nowhere to stand here: turns the course towards the nearest spot. True once the player stands there.
function driftToLand(course) {
  player.alt = 0.06;
  if (!player.landing || riskyDeck(player.landing.x, player.landing.y, state.time)) player.landing = landingSpot();
  const goal = player.landing;
  if (!goal) return false;
  const d = Math.hypot(goal.x - player.x, goal.y - player.y) || 1;
  if (d < 10) {
    player.x = goal.x;
    player.y = goal.y;
    player.landing = null;
    return true;
  }
  course.speed = Math.min(2050, Math.max(course.speed, d * 4.8));
  course.dx = (goal.x - player.x) / d;
  course.dy = (goal.y - player.y) / d;
  return false;
}
export function glide(dt, { dx, dy, speed }) {
  if (aboard(player)) {
    const x = player.x + dx * speed * dt, y = player.y + dy * speed * dt;
    if (!helixWall(x, player.y, player.r)) player.x = x;
    if (!helixWall(player.x, y, player.r)) player.y = y;
    return;
  }
  const nx = clamp(player.x + dx * speed * dt, player.r, OVERWORLD_WIDTH - player.r - 1),
    ny = clampY(player.y + dy * speed * dt, player.r);
  // At a long landing drift's top speed a single step must not hop an entire spine.
  const steps = Math.ceil(Math.max(Math.abs(nx - player.x), Math.abs(ny - player.y)) / 40) || 1;
  const ux = (nx - player.x) / steps,
    uy = (ny - player.y) / steps;
  for (let j = 0; j < steps; j++) {
    if (!blockedInAir(player.x + ux, player.y)) player.x += ux;
    if (!blockedInAir(player.x, player.y + uy)) player.y += uy;
  }
}
// Up through the clouds or down through a gap between the islands. A cave roof stops wing flight.
function crossLayers(layer, ascending) {
  if (layer === 'ground' && ascending && player.alt >= 1)
    changeLayer(SKY, 0.5, visitedSky() ? '' : 'ABOVE THE CLOUDS · LAND ON AN ISLAND, OR LET GO TO FALL');
  else if (layer === 'sky' && !player.alt && collides(player.x, player.y, player.r)) changeLayer(0, 0.97);
}
const visitedSky = () => progress().waypoints.includes('sky');
