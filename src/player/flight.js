// Wing flight stays on the current layer. A separate sustained climb crosses the cloud deck.
import { riskyDeck, fragileGap } from '../world/faults.js';
import { jumpHeight } from '../world/air.js';
import { inChasm } from '../world/chasms.js';
import { slip } from './precipice.js';
import {spanAt} from '../world/spans.js';
import {onPeak} from '../world/relief.js';
import {dismount} from './mounts.js';
import { isTrial } from '../world/elevation.js';
import { rimWall } from '../world/umbrage.js';
import { OVERWORLD_WIDTH, SKY, pocketAt } from '../core/constants.js';
import { burst, gameSfx, toast } from '../core/events.js';
import { clamp } from '../core/math.js';
import { freeFlight } from '../core/session.js';
import { player, state } from '../core/state.js';
import { blood } from '../encounters/blood.js';
import { encounterActive } from '../encounters/rules.js';
import { progress } from './progress.js';
import { inCave, mouths } from '../world/caves.js';
import { collides } from '../world/collision.js';
import { clampY, groundY, layerOf } from '../world/layers.js';

export const FLIGHT = {
  holdFor: 0.26, // a short press jumps and the wings unfold just before the apex
  climb: 2.2, // seconds from the ground to the clouds
  sink: 1.5,
  speed: 540,
  glide: 330,
  boost: 1.7, // through a wind ring
  aboveReach: 0.3, // higher than this, nothing on the ground can hurt you...
  duringFight: 0.28, // ...and boss fights don't let you get there
  caveRoof: 0.5,
};
export const airborne = (p = player) => (p.alt || 0) > 0 || p.fallT > 0;
const outOfReach = (p) => (p.alt || 0) > FLIGHT.aboveReach && layerOf(p.y) === 'ground' && !encounterActive();
export const unreachable = () => outOfReach(player);
export const canFly = () => (!!progress().skyborne || freeFlight) && !pocketAt(player.x, player.y) && blood.state !== 'summoning';

// Walls, water, trees and islands only matter on foot; a cave's rock matters always.
function blockedInAir(x, y) {
  if(layerOf(y)==='ground' && onPeak(x,y, -12))return true;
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
      if (layerOf(y) !== layer || clampY(y, player.r) !== y || blockedInAir(x, y) || spanAt(x,y) || riskyDeck(x,y,state.time) || collides(x, y, player.r)) continue;
      // Try only reachable landing spots. Walking the far side of a ridge is no use to a stranded glider.
      let clear = true;
      if (layerOf(y) !== 'deep')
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
  burst(player.x,player.y,'#c5edff',24);
  player.y = top + groundY(player.y);
  player.cloudAt=state.time;
  player.climbing=false;
  burst(player.x,player.y,'#e0f6ff',18);
  player.alt = alt;
  state.moveTarget = null;
  gameSfx(top === SKY ? 'spiritRise' : 'dash');
  if (text) toast(text);
}
// Part of the own player's tick (a network guest runs it for itself). mx, my: the direction of the movement keys.
// Returns true while flying: then it has moved the player, and walking is skipped.
export function updateFlight(dt, mx, my) {
  const ascend = !!state.input.keys['6'],
    held = !!state.input.keys[' '] || ascend,
    was = player.alt || 0;
  player.holdFly = held ? (player.holdFly || 0) + dt : 0;
  player.boost = Math.max(0, (player.boost || 0) - dt);
  // A walking trial. Don't let a glider skip the ramp, or launch while standing below the bridge.
  const grounded = held && (isTrial(player.x,player.y,player.r)||(!was&&!!spanAt(player.x,player.y)));
  if (grounded && player.holdFly >= FLIGHT.holdFor && player.holdFly - dt < FLIGHT.holdFor && canFly())
    toast('CROSS ON FOOT · TAKE OFF BEYOND THE ARCH');
  const up = held && !player.flipAt && !grounded && canFly() && (was > 0 || (player.holdFly > FLIGHT.holdFor && !(player.slowFor > 0)));
  player.flying = up;
  player.climbing=!!(up && ascend && layerOf(player.y)==='ground' && !encounterActive());
  const layer = layerOf(player.y);
  if (!up && !was) {
    if (layer !== 'sky' || !collides(player.x, player.y, player.r)) return false;
    changeLayer(0, 0.97); // nothing under your feet
    return true;
  }
  const roof = layer === 'deep' ? FLIGHT.caveRoof : layer === 'ground' && encounterActive() ? FLIGHT.duringFight : layer==='ground' && !ascend ? 0.74 : 1;
  if (!was) {
    if(player.mount || player.mounting)dismount();
    player.airVX=player.airVY=player.bank=0;
    if (player.jumpT) {
      // Transfer the same height into flight coordinates, avoiding a downward snap on takeoff.
      const h = jumpHeight(player);
      player.alt = Math.min(1, h >= 41.2 ? (h - 16) / 126 : h / 206);
      player.jumpT = player.flipAt = 0;
      delete player.jumpZ;
    }
    gameSfx('wind');
    player.dash = 0;
  }
  const start = player.alt || 0;
  player.alt =
    up && start < roof ? Math.min(roof, start + dt / (ascend ? FLIGHT.climb : 1.35)) : up && start <= roof ? start : Math.max(0, start - dt / FLIGHT.sink);

  // Ease into turns and bank into the change in heading. Letting go brakes towards a hover.
  const steering = mx || my,
    initialSpeed =
      (up ? FLIGHT.speed : FLIGHT.glide) * (player.boost > 0 ? FLIGHT.boost : 1) * (player.slowFor > 0 ? player.slowTo : 1);
  let speed = initialSpeed;
  const vx=player.airVX||0,vy=player.airVY||0,
    ease=1-Math.exp(-dt*(steering?8:11));
  player.bank=(player.bank||0)+(clamp((vx*my-vy*mx)*2+mx*0.22,-1,1)-(player.bank||0))*ease;
  let dx=player.airVX=vx+(mx-vx)*ease,
      dy=player.airVY=vy+(my-vy)*ease;
  if (!up && !player.alt) dx=dy=0;
  if (player.alt <= 0.06 && !up && (inChasm(player.x, player.y) || fragileGap(player.x, player.y, state.time))) {
    slip(player.x, player.y, true);
    return true;
  }
  if (player.alt <= 0.06 && !up && (layer !== 'sky' || player.landing) && (spanAt(player.x,player.y)||riskyDeck(player.x,player.y,state.time)||collides(player.x, player.y, player.r))) {
    // Nowhere to stand here: drift to the nearest spot.
    player.alt = 0.06;
    if (!player.landing || riskyDeck(player.landing.x,player.landing.y,state.time)) player.landing = landingSpot();
    if (player.landing) {
      const d = Math.hypot(player.landing.x - player.x, player.landing.y - player.y) || 1;
      speed = Math.min(2050, Math.max(speed, d * 4.8));
      dx = (player.landing.x - player.x) / d;
      dy = (player.landing.y - player.y) / d;
      if (d < 10) {
        player.x = player.landing.x;
        player.y = player.landing.y;
        player.landing = null;
        return true;
      }
    }
  } else player.landing = null;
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
  player.walkBlend = 0;

  if (layer === 'ground' && ascend && up && player.alt >= 1)
    changeLayer(SKY, 0.5, visitedSky() ? '' : 'ABOVE THE CLOUDS · LAND ON AN ISLAND, OR LET GO TO FALL');
  else if (layer === 'sky' && !player.alt && collides(player.x, player.y, player.r)) changeLayer(0, 0.97);
  else if (
    layer === 'deep' &&
    player.alt >= FLIGHT.caveRoof &&
    mouths.some((m) => Math.hypot(m.x - player.x, m.y - groundY(player.y)) < 80)
  )
    changeLayer(0, 0.4, 'BACK IN THE DAYLIGHT');
  if (!player.alt) burst(player.x, player.y + 8, '#bfe6ff', 10);
  return true;
}
const visitedSky = () => progress().waypoints.includes('sky');
