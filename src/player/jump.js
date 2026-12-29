// Controllable parabolic jump. Walking and dashing still obey walls, ledges and the underlying walkable layer.
import { inVortex } from '../world/vortex.js';
import { player, curSlot, state } from '../core/state.js';
import { charging } from './onslaught.js';
import { mayAct } from './ready.js';
import { gameSfx } from '../core/events.js';
import { drumAt } from '../world/disputes.js';
import { setSupport, terrainZ } from '../world/elevation.js';
import { lip, rockFace } from '../world/scarps.js';
import { arcZ, canFlip, launchJump, JUMP_TIME, LAND_TIME, MAX_JUMP_TIME } from '../world/air.js';
import { nearHole, openingAt } from '../world/caves.js';
import { crossingAt, inChasm } from '../world/chasms.js';
import { collides } from '../world/collision.js';
import { fragileGap } from '../world/faults.js';

// A guided jump uses the same movement samples as a free jump. The far end is always
// chosen locally from the surveyed path, never from an interaction sent to the host.
const hops = new WeakMap();
function takeSpring() {
  const previous = hops.get(player);
  hops.delete(player);
  if (player.caged || player.surfaceId) return;
  const k = state.input.keys;
  let pad = crossingAt(player.x, player.y);
  if (!pad && !(k.a || k.d || k.w || k.s || k.arrowleft || k.arrowright || k.arrowup || k.arrowdown)) {
    const hole = nearHole(player);
    if (hole) pad = { dive: hole };
  }
  if (!pad) return;
  const direction = Number(!!(k.s || k.arrowdown)) - Number(!!(k.w || k.arrowup));
  let target = pad.dive,
    step;
  if (target && direction > 0) return;
  if (!target) {
    if (!direction && (k.a || k.d || k.arrowleft || k.arrowright)) return;
    const { path, i } = pad;
    step = direction || (i === 0 ? 1 : i === path.length - 1 ? -1 : previous?.target === path[i] ? previous.step : -1);
    target = path[i + step];
    if (!target) return;
  }
  state.moveTarget = null;
  player.face = Math.atan2(target.y - player.y, target.x - player.x);
  hops.set(player, { step, target, x: player.x, y: player.y, z: player.z, tp: player.tp, endZ: terrainZ(target.x, target.y) });
}
function springStep() {
  const hop = hops.get(player);
  if (!hop || hop.tp !== player.tp || player.dash || player.alt) {
    hops.delete(player);
    return false;
  }
  const t = Math.min(1, player.jumpT / JUMP_TIME);
  player.x = hop.x + (hop.target.x - hop.x) * t;
  player.y = hop.y + (hop.target.y - hop.y) * t;
  player.jumpZ = hop.z + (hop.endZ - hop.z) * t;
  setSupport(player);
  if (t < 1) return true;
  player.jumpT = player.flipAt = 0;
  delete player.jumpZ;
  if (!openingAt(player.x, player.y)) {
    player.landT = LAND_TIME;
    gameSfx('touchdown');
  }
  return true;
}

export function jump() {
  if (!mayAct()) return;
  if (player.dive) {
    curSlot.sectionJump = true;
    return;
  }
  if (charging() || player.jumpT || player.landT || player.alt || player.fallT || player.dash > 0 || player.mounting) return;
  launchJump(player);
  takeSpring();
  player.jumpT = 0.001;
  player.drumLaunch = !!drumAt(player.x, player.y);
  player.flipAt = 0;
  player.flipRolled = false;
  state.rockHop = 0;
  gameSfx('springOff');
}

// Both travel and a midair dash commit the same jump. Only the animation is random.
export function tryFlip(dx) {
  if (player.flipRolled || !canFlip(player)) return;
  player.flipRolled = true;
  if (Math.random() < 0.3) {
    player.flipAt = player.jumpT;
    player.flipDir = dx < 0 ? -1 : 1;
  }
}

// One boot over the lip is safe. Centre the stance nearby so the collision circle cannot stick to the rim.
function settle(x, y, r, fieldJump) {
  if (!inChasm(x, y, r) && !(fieldJump && collides(x, y, r))) return;
  // A short leap may end on a campfire or a low stake. Find the closest
  // open stance without moving through a building, tree or high wall.
  for (let d = 2; d <= r + (fieldJump ? 48 : 6); d += 2) {
    for (let i = 0; i < 16; i++) {
      const angle = (Math.PI * i) / 8;
      const u = x + Math.cos(angle) * d,
        v = y + Math.sin(angle) * d;
      if (collides(u, v, r) || fragileGap(u, v, state.time)) continue;
      if (fieldJump) {
        let blocked = false;
        for (let k = 4; k < d; k += 4) {
          if (collides(x + ((u - x) * k) / d, y + ((v - y) * k) / d, r, '', false, Infinity)) {
            blocked = true;
            break;
          }
        }
        if (blocked) continue;
      }
      player.x = u;
      player.y = v;
      return;
    }
  }
}

// The painted cliff has two banks and no walkable third floor halfway up.
// If movement stops in its collision band, land on the side the centre reached.
function landing() {
  const { x, y, r } = player;
  const face = rockFace(x, y, r);
  if (!face) return { y, z: player.z };
  const edge = lip(face, x);
  const bank = edge + (y <= edge ? -1 : 1) * (12 + r * 1.16);
  return { y: bank, z: terrainZ(x, bank) };
}

export function advanceJump(dt) {
  if (player.landT) player.landT = Math.max(0, player.landT - dt);
  if (!player.jumpT || charging()) return; // A midair Charge owns the descent on both the host and the casting client.
  player.jumpT += dt;
  if (springStep()) return true;
  const fieldJump = Number.isFinite(player.jumpZ);
  if (fieldJump) {
    if (player.jumpT < JUMP_TIME / 2) return;
    const floor = landing();
    if (arcZ(player) > floor.z && player.jumpT < MAX_JUMP_TIME) return;
    if (floor.y !== player.y && !collides(player.x, floor.y, player.r)) player.y = floor.y;
    delete player.jumpZ;
  } else if (player.jumpT < JUMP_TIME) return;
  player.jumpT = player.flipAt = 0;
  player.drumLaunch = false;
  const { x, y, r } = player;
  if (inVortex(x, y) || openingAt(x, y) || inChasm(x, y) || fragileGap(x, y, state.time)) return; // The next ledge check begins a fall right now.
  const drum = drumAt(x, y, r);
  if (drum) {
    // Settle a rim landing onto the floor, never inside the solid lip.
    const dx = x - drum.x,
      dy = y - drum.y,
      k = Math.max(1, Math.hypot(dx / 62, dy / 28));
    player.x = drum.x + dx / k;
    player.y = drum.y + dy / k;
    setSupport(player);
  }
  settle(player.x, player.y, r, fieldJump);
  if (fieldJump) setSupport(player, player.surfaceId);
  player.landT = LAND_TIME;
  gameSfx('touchdown');
}
