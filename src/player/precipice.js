// Ledge crossings, wing rescues and environmental damage. The host resolves the Unmaking for all players.
import { inVortex, unravelSeconds } from '../world/vortex.js';
import { teleportTo } from './teleport.js';
import { openingAt, shaftAtFeet } from '../world/caves.js';
import { openLip } from '../world/brinks.js';
import { faultAt } from '../world/faults.js';
import { pocketAt } from '../core/constants.js';
import { cavePitAt, chasms, inChasm, nearChasm } from '../world/chasms.js';
import { burst, gameSfx, shakeAtLeast, toast } from '../core/events.js';
import { state, player } from '../core/state.js';
import { freeFlight, NET } from '../core/session.js';
import { progress } from './progress.js';
import { FALL_TIME } from '../world/air.js';
import { hurtPlayer } from './damage.js';
import { inFight } from '../encounters/rules.js';
import { dismount } from './mounts.js';

function canCatch() {
  return (progress().skyborne || freeFlight) && !pocketAt(player.x, player.y) && !inFight();
}
// Wait at the lip for the host to start the descent. Never start the lethal abyss timer.
function enterShaft(x, y) {
  Object.assign(player, { x, y, alt: 0, fallT: 0.001, fallX: x, fallY: y, dash: 0 });
  state.moveTarget = null;
  return true;
}
// A short wing catch is possible at the lip. Once a glider has sunk below the lip, there is no floor to land on.
export function slip(x, y, fromFlight = false) {
  if (!player.caged && openingAt(x, y)) return enterShaft(x, y);
  if (player.mount) dismount(true);
  Object.assign(player, {
    x,
    y,
    fallX: x,
    fallY: y,
    fallT: 0.001,
    fallLocked: fromFlight,
    jumpT: 0,
    flipAt: 0,
    landT: 0,
    edgeT: 0,
    dash: 0,
    alt: 0,
    holdFly: 0,
    flying: false,
    landing: null,
    surfaceId: '',
  });
  state.moveTarget = null;
  burst(x, y, '#c09b74', 11);
  shakeAtLeast(3);
  gameSfx('abyssFall');
  if (!fromFlight && canCatch()) toast('FALLING · SPREAD YOUR WINGS');
}
// Click routing and a brush with the rim never kill a player. A dash, forced shove or sustained walk can go over.
export function ledgeRisk(dt, mx, my, forced = false) {
  // Arena lips are handled at the player's feet in falling(). The Crown's approach still has rails.
  if (
    player.jumpT ||
    player.alt ||
    player.fallT ||
    pocketAt(player.x, player.y) === 'rift' ||
    !inChasm(player.x, player.y, player.r + 14) ||
    (!mx && !my)
  ) {
    player.edgeT = 0;
    return false;
  }
  for (let d = 4; d <= player.r + 32; d += 4) {
    const x = player.x + mx * d,
      y = player.y + my * d;
    if (!inChasm(x, y)) continue;
    if (!forced && !player.edgeT) toast(openingAt(x, y) ? 'UNDERROADS · JUMP IN' : 'CRUMBLING EDGE · TURN BACK');
    player.edgeT = (player.edgeT || 0) + dt;
    if (forced || player.edgeT > 0.55) {
      const deeper = inChasm(x + mx * 20, y + my * 20);
      slip(x + (deeper ? mx * 20 : 0), y + (deeper ? my * 20 : 0));
      return true;
    }
    return false;
  }
  player.edgeT = 0;
  return false;
}
export function falling(dt) {
  if (shaftAtFeet(player)) return enterShaft(player.x, player.y);
  if (!player.fallT && !player.alt && !player.jumpT) {
    const { x, y } = player;
    const hazard = nearChasm(x, y, 210) ? faultAt(x, y, state.time) : null;
    if (openLip(x, y)) slip(x, y, true);
    else if (inChasm(x, y) || (hazard?.active && hazard.kind === 'planks')) slip(x, y);
    else if (hazard?.active && !player.inv && !(player.faultUntil > state.time)) {
      player.faultUntil = state.time + 1.7;
      const labels = { lava: 'Volcanic fissure', stone: 'Falling rock', curse: 'Rift burn' };
      hurtPlayer(Math.ceil(player.max * 0.24), 0.75, 4, labels[hazard.kind]);
      if (state.dead) return true;
    }
  }
  if (!player.fallT) return false;
  if (Math.abs(player.x - player.fallX) > 60 || Math.abs(player.y - player.fallY) > 60) {
    player.fallT = 0;
    return false;
  }
  if (!player.fallLocked && player.fallT < 0.76 && state.input.keys[' '] && canCatch()) {
    player.fallT = 0;
    player.alt = 0.08;
    player.holdFly = 0.3;
    gameSfx('abyssCatch');
    gameSfx('wind');
    burst(player.x, player.y, '#a0e2ff', 13);
    return false;
  }
  if (player.fallT < FALL_TIME) {
    player.fallT = Math.min(FALL_TIME, player.fallT + dt);
    if (player.fallT >= FALL_TIME) {
      // Small sinkholes and broken timber spans have a floor. The great rifts swallow the final sound.
      const hole = chasms.find((c) => Math.abs(player.x - c.x) <= c.rx && Math.abs(player.y - c.y) <= c.ry + 90);
      if (cavePitAt(player.x, player.y)?.shaft || (hole && (hole.pit || hole.bridge || hole.zone === 'cairn')))
        gameSfx('abyssFloor');
      hurtPlayer(player.hp, 0, 4, 'Fell into the abyss', false, 'set', true);
    }
  }
  return true;
}

// Once both feet cross the lip, only the host can finish the fall.
export function unmakingFall() {
  if (player.unravelAt) {
    // A teleport clears locally predicted flight. Reapply the fall lock from the shared clock.
    player.fallT = 0.001;
    if (NET.role !== 'guest' && state.time - player.unravelAt >= unravelSeconds) {
      hurtPlayer(player.hp, 0, 8, 'The Unmaking', false, 'set', true);
    }
    return true;
  }
  if (NET.role === 'guest' || player.alt || player.jumpT || !inVortex(player.x, player.y)) return false;
  // End movement, mount and jump, and invalidate guest packets that are still in flight.
  teleportTo(player.x, player.y);
  player.unravelAt = state.time;
  player.fallT = 0.001;
  gameSfx('abyssFall');
  shakeAtLeast(5);
  return true;
}
