// Own player: timers, walking, dash, Riftstep, held attack.
import { emberRate, frostRate } from '../enemies/auras.js';
import { riskyDeck } from '../world/faults.js';
import { advanceJump } from './jump.js';
import {openLip} from '../world/brinks.js';
import {falling,ledgeRisk} from './precipice.js';
import { pickGround } from '../core/projection.js';
import { syncSupport, recordStep, terrainZ } from '../world/elevation.js';
import { clearControls } from '../core/actions.js';
import { cameraFor } from '../core/camera.js';
import { PLAYER_DASH_DURATION, PLAYER_DASH_SPEED, PLAYER_WALK_SPEED, world } from '../core/constants.js';
import { gameSfx } from '../core/events.js';
import { clamp } from '../core/math.js';
import { NET } from '../core/session.js';
import { curSlot, localSlot, mouseWorld, player, skills, state } from '../core/state.js';
import { blood, bloodFocus, completeBloodSummon } from '../encounters/blood.js';
import { fights } from '../encounters/fights.js';
import { voidEncounter } from '../encounters/null.js';
import { encounterActive } from '../encounters/rules.js';
import { tonicGives } from '../items/tonics.js';
import { faithGives } from './faith.js';
import { canFlip } from '../world/air.js';
import { airborne, canFly, updateFlight } from './flight.js';
import { rideFactor, tickMount } from './mounts.js';
import { classOf } from './origins.js';
import { legendaryRegen, statTotals } from './progress.js';
import { cast } from './spells.js';
import { charging, nearestCharge, startCharge, advanceCharge } from './onslaught.js';
import { foeAtCursor } from './strike.js';
import { talentGives } from './talents.js';
import { inCity } from '../world/city.js';
import { tryMove, moveEntity, onRock } from '../world/collision.js';
import { feelWind } from '../world/exploring.js';
import { clampY } from '../world/layers.js';
import { passRoute } from '../world/scarps.js';

// The movement part of every class's fifth ability. A network guest runs it for its own player.
export function abilityMove(dx, dy) {
  if (airborne()) return;
  const tal = skills[4].talents,
    base = 145 + tal[0] * 35;
  if (player.classId === 'warrior') {
    startCharge(nearestCharge(tal), tal, Math.max(1, Math.pow(player.shotDamage / 35, 0.65)));
    return;
  }
  player.inv = Math.max(player.inv, 0.35 + tal[1] * 0.15);
  if (player.classId === 'shadowstalker') {
    // Shadowstep: appear behind the foe at the cursor, facing it.
    const t = foeAtCursor(300 + tal[0] * 35);
    if (t) {
      const d = Math.hypot(t.x - player.x, t.y - player.y) || 1,
        behind = (t.r || 18) + 26,
        x = t.x + ((t.x - player.x) / d) * behind,
        y = t.y + ((t.y - player.y) / d) * behind;
      if (!tryMove(player, x, y)) {
        player.face = Math.atan2(t.y - y, t.x - x);
        return;
      }
    }
  }
  const distance = base * ({ shadowstalker: 1.3, mage: 1.15, necromancer: 1, ranger: 1.2 }[player.classId] ?? 1.55);
  const startX = player.x,
    startY = player.y;
  for (let n = 1; n <= 10; n++) {
    const x = clamp(startX + (dx * distance * n) / 10, player.r, world.w - player.r),
      y = clampY(startY + (dy * distance * n) / 10, player.r);
    if (tryMove(player, x, y)) break;
  }
}
export function dash(allowSkip = true) {
  if (charging()) return;
  if (state.talentsPaused || !state.started || state.dead || state.won || voidEncounter.state === 'summoning') return;
  if (blood.state === 'summoning') {
    if (allowSkip) {
      completeBloodSummon(true);
      clearControls();
    }
    return;
  }
  if (player.fallT || player.dashCd > 0 || player.energy < 12 || player.alt > 0) return;
  player.energy -= 12;
  gameSfx('dash');

  player.dash = PLAYER_DASH_DURATION;
  player.dashCd = 0.75;
  player.inv = 0.24;
  let dx =
      (state.input.keys.d || state.input.keys.arrowright ? 1 : 0) - (state.input.keys.a || state.input.keys.arrowleft ? 1 : 0),
    dy = (state.input.keys.s || state.input.keys.arrowdown ? 1 : 0) - (state.input.keys.w || state.input.keys.arrowup ? 1 : 0);
  if (!dx && !dy && state.moveTarget) {
    dx = state.moveTarget.x - player.x;
    dy = state.moveTarget.y - player.y;
  }
  if (!dx && !dy) {
    dx = Math.cos(player.face);
    dy = Math.sin(player.face);
  }
  const length = Math.hypot(dx, dy) || 1;
  if (canFlip(player) && !player.flipAt && player.jumpT && player.jumpT <= 0.31) {
    player.flipAt = player.jumpT;
    player.flipDir = dx < 0 ? -1 : 1;
  }
  player.dashX = dx / length;
  player.dashY = dy / length;
}
// After a player moved (or reported a new position): held basic attack, Amathis' velocity tracking.
export function afterMove(dt, bloodPX, bloodPY) {
  if (NET.role === 'guest') return; // casting happens on the host
  if (state.input.holdAttack && !(player.bloodDaze>state.time) && !state.dead && !state.won) {
    if (state.input.aimWorld) {
      mouseWorld.x = state.input.aimWorld.x;
      mouseWorld.y = state.input.aimWorld.y;
    } else {
      const at = cameraFor(player);
      Object.assign(mouseWorld, pickGround(state.input.aimX + at.x, state.input.aimY + at.y, player));
    }
    player.face = Math.atan2(mouseWorld.y - player.y, mouseWorld.x - player.x);
    cast();
  }
  if (curSlot === (bloodFocus || localSlot)) {
    blood.vx += (clamp((player.x - bloodPX) / Math.max(dt, 0.001), -320, 320) - blood.vx) * Math.min(1, dt * 12);
    blood.vy += (clamp((player.y - bloodPY) / Math.max(dt, 0.001), -320, 320) - blood.vy) * Math.min(1, dt * 12);
  } // Amathis predicts the movement of the player it focuses on
}
// ---- Own player (Phase 2 split) -------------------------------------------------------------------------
// Runs on the player's own client in multiplayer: timers, input -> movement, dash, rock hopping, walk animation,
// held basic attack. Called from update() at exactly the points where this code used to be inline.
export function tickPlayerTimers(dt) {
  player.inv = Math.max(0, player.inv - dt);
  player.dashCd = Math.max(0, player.dashCd - dt);
  if (player.slowFor > 0) player.slowFor = Math.max(0, player.slowFor - dt);
  player.attackCd = Math.max(0, player.attackCd - dt);
  const bonusTime = Math.min(dt, player.emberRegenBuff);
  player.energy = Math.min(
    100,
    player.energy + 13 * emberRate(player,state.time) * (dt + bonusTime * 0.2) * (1 + legendaryRegen() + talentGives('regen') / 100),
  );
  player.emberRegenBuff = Math.max(0, player.emberRegenBuff - dt);
  player.swordSwing = Math.max(0, player.swordSwing - dt);
  // Within Hearthmere's walls wounds mend, unless a fight is going on.
  if (player.hp > 0 && player.hp < player.max && inCity(player.x, player.y) && !encounterActive())
    receiveHealing(player.max * 0.04 * dt);
  const mending = faithGives('regen');
  if (mending && player.hp > 0 && player.hp < player.max) receiveHealing((player.max * mending * dt) / 100);
  if (NET.role !== 'guest') tickMount(dt);
  if (curSlot.remote && NET.role === 'host') advanceCharge(dt, stayCaged);
  const haste = 1 + Math.min(0.65, statTotals().haste / 100);
  state.skillCooldowns = state.skillCooldowns.map((v) => Math.max(0, v - dt * haste));
  // Absolute timers already lose dt as the world clock advances.
  const bonus = (haste - 1) * dt;
  if (bonus > 0) {
    if (player.artReady > state.time) player.artReady -= bonus;
    if (player.sigReady > state.time) player.sigReady -= bonus;
    if (player.ultReady > state.time) player.ultReady -= bonus;
  }
}
// Some fights are walled in: you can come in, but not out, however you move.
function stayCaged() {
  if (openLip(player.x,player.y,player.r))return;
  const c = fights()
    .map((f) => f.cage?.())
    .find(Boolean);
  if (!c) {
    if (player.caged) player.caged = false;
    return;
  }
  const d = Math.hypot(player.x - c.x, player.y - c.y),
    max = c.r - player.r;
  // Much further away: respawned somewhere else.
  if (!player.caged || d > c.r + 400) player.caged = d <= max;
  else if (d > max) {
    player.x = c.x + ((player.x - c.x) / d) * max;
    player.y = c.y + ((player.y - c.y) / d) * max;
  }
}
export function updateLocalPlayer(dt) {
  if (state.talentsPaused || state.shopOpen) return;
  advanceJump(dt);
  if(falling(dt)||fights().some(f=>f.suspended?.())) return;
  if(player.bloodDaze>state.time){player.dash=0;state.moveTarget=null;return;}
  if (advanceCharge(dt, stayCaged)) return;
  let mx =
      (state.input.keys.d || state.input.keys.arrowright ? 1 : 0) - (state.input.keys.a || state.input.keys.arrowleft ? 1 : 0),
    my = (state.input.keys.s || state.input.keys.arrowdown ? 1 : 0) - (state.input.keys.w || state.input.keys.arrowup ? 1 : 0);
  let keyboardMoving = mx !== 0 || my !== 0;
  if (keyboardMoving) state.moveTarget = null;
  if (!keyboardMoving && state.moveTarget) {
    // Keep the actual click as our destination while walking around the cliff.
    const target = state.moveTarget;
    if (Math.hypot(target.x - player.x, target.y - player.y) < 7) state.moveTarget = null;
    else {
      const next = airborne() || player.jumpT ? target : passRoute(player, target);
      mx = next.x - player.x;
      my = next.y - player.y;
    }
  }
  let len = Math.hypot(mx, my);
  if (len) {
    mx /= len;
    my /= len;
    player.face = Math.atan2(my, mx);
  }
  syncSupport(player);
  if (!len && !(player.dash > 0)) recordStep(player, player.z, false, '');
  const bloodPX = player.x,
    bloodPY = player.y;
  feelWind();
  if (updateFlight(dt, mx, my)) {
    stayCaged();
    syncSupport(player);
    afterMove(dt, bloodPX, bloodPY);
    return;
  }
  const dashing = player.dash > 0;
  // Integrate the dash separately, including a partial final frame. A full dash
  // covers 129.625 world units instead of the original 103.7 on clear ground.
  const dashDt = Math.min(dt, Math.max(0, player.dash)),
    walkDt = dt - dashDt;
  if (dashing) {
    if (len) {
      player.dashX = mx;
      player.dashY = my;
    }
    const dx = player.dashX ?? Math.cos(player.face),
      dy = player.dashY ?? Math.sin(player.face);
    if(ledgeRisk(dt,dx,dy,true))return;
    moveEntity(player, dx * PLAYER_DASH_SPEED * dashDt, dy * PLAYER_DASH_SPEED * dashDt,true);
    player.dash = Math.max(0, player.dash - dashDt);
  }
  let speed =
    (player.circulation > state.time ? 1.16 : 1) *
    PLAYER_WALK_SPEED *
    classOf().move *
    frostRate(player,state.time) *
    rideFactor() *
    (1 + (tonicGives('walk') + talentGives('move')) / 100) *
    (player.smokeRush > state.time ? 1.32 : 1) *
    (player.instinctUntil > state.time ? 1.25 : 1); // the ranger's Survival Instinct
  const stepping =
    !player.jumpT &&
    walkDt > 0 &&
    len > 0 &&
    (onRock(player.x, player.y) || onRock(player.x + mx * speed * walkDt, player.y + my * speed * walkDt));
  if (stepping) {
    speed *= 0.82;
    state.rockHopPhase += walkDt * 16;
    state.rockHop = 5 + 4 * Math.sin(state.rockHopPhase);
  } else {
    state.rockHop = Math.max(0, state.rockHop - dt * 55);
    state.rockHopPhase = 0;
  }
  if (len) {
    if (!player.surfaceId && !player.jumpT) {
      // Walking spends some of its stride climbing. Descents give a small boost.
      const grade = clamp((terrainZ(player.x + mx * 12, player.y + my * 12) - player.z) / 12, -0.4, 0.4);
      speed *= (1 - 0.32 * grade) / Math.sqrt(1 + grade * grade);
    }
    const step = speed * walkDt;
    // Refuse to route a click onto missing planks. Let someone already on them run off.
    if (state.moveTarget && !keyboardMoving &&
        riskyDeck(player.x + mx * step, player.y + my * step, state.time) &&
        !riskyDeck(player.x, player.y, state.time)) state.moveTarget = null;
    else if (step > 0) moveEntity(player, mx * step, my * step,true);
    if (state.moveTarget && player.surfaceId && player.x === bloodPX && player.y === bloodPY) state.moveTarget = null;
    if (state.moveTarget && !keyboardMoving) {
      // Stop the click-to-move command if an obstacle blocks progress.
      const remaining = Math.hypot(state.moveTarget.x - player.x, state.moveTarget.y - player.y);
      if (remaining < 7) state.moveTarget = null;
    }
  }
  if(ledgeRisk(dt,keyboardMoving?mx:0,keyboardMoving?my:0))return;
  stayCaged();
  syncSupport(player);
  const walked = Math.hypot(player.x - bloodPX, player.y - bloodPY);
  // Lock the somersault to travel at takeoff. An archer may aim the opposite way midair.
  const gliding = (state.input.keys[' '] || state.input.keys['6']) && canFly();
  if (canFlip(player) && player.jumpT && player.jumpT < 0.25 && !player.flipAt && walked > 0 && !gliding) {
    player.flipAt = player.jumpT;
    player.flipDir = player.x < bloodPX ? -1 : 1;
  }
  player.walkCycle += walked * 0.14;
  player.walkBlend += (Math.min(1, walked / Math.max(0.001, dt) / PLAYER_WALK_SPEED) - player.walkBlend) * Math.min(1, dt * 14);
  afterMove(dt, bloodPX, bloodPY);
}

import { receiveHealing } from '../player/abilities/hemomancer.js';
