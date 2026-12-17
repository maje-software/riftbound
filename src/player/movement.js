// Own player: timers, walking, dash, Riftstep, held attack.
import { clearControls } from '../core/actions.js';
import { PLAYER_DASH_DURATION, PLAYER_DASH_SPEED, PLAYER_WALK_SPEED, world } from '../core/constants.js';
import { gameSfx } from '../core/events.js';
import { clamp } from '../core/math.js';
import { NET } from '../core/session.js';
import { curSlot, localSlot, mouseWorld, player, skills, state } from '../core/state.js';
import { blood, bloodFocus, completeBloodSummon } from '../encounters/blood.js';
import { cameraRight } from '../encounters/dungeon.js';
import { voidEncounter } from '../encounters/null.js';
import { classOf } from './origins.js';
import { legendaryRegen, statTotals } from './progress.js';
import { cast } from './spells.js';
import { H, W } from '../render/canvas.js';
import { collides, moveEntity, onRock } from '../world/collision.js';

// Direct ability hotkeys use the current cursor rather than the movement direction.
// Riftstep's blink (also run by a network guest for its own player).
export function riftstepMove(dx, dy) {
  const tal = skills[4].talents,
    distance = (145 + tal[0] * 35) * (player.classId === 'shadowstalker' ? 1.3 : player.classId === 'warrior' ? 1.12 : 1),
    tx = clamp(player.x + dx * distance, player.r, world.w - player.r),
    ty = clamp(player.y + dy * distance, player.r, world.h - player.r),
    startX = player.x,
    startY = player.y;
  for (let n = 1; n <= 8; n++) {
    const f = n / 8,
      nx = startX + (tx - startX) * f,
      ny = startY + (ty - startY) * f;
    if (!collides(nx, ny, player.r)) {
      player.x = nx;
      player.y = ny;
    } else break;
  }
  player.inv = Math.max(player.inv, 0.35 + tal[1] * 0.15);
}
export function dash(allowSkip = true) {
  if (state.talentsPaused || !state.started || state.dead || state.won || voidEncounter.state === 'summoning') return;
  if (blood.state === 'summoning') {
    if (allowSkip) {
      completeBloodSummon(true);
      clearControls();
    }
    return;
  }
  if (player.dashCd > 0 || player.energy < 12) return;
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
  player.dashX = dx / length;
  player.dashY = dy / length;
}
// After a player moved (or reported a new position): held basic attack, Amathis' velocity tracking.
export function afterMove(dt, bloodPX, bloodPY) {
  if (NET.role === 'guest') return; // casting happens on the host
  if (state.input.holdAttack && !state.dead && !state.won) {
    if (state.input.aimWorld) {
      mouseWorld.x = state.input.aimWorld.x;
      mouseWorld.y = state.input.aimWorld.y;
    } else {
      const cx = clamp(player.x - W / 2, 0, Math.max(0, cameraRight() - W)),
        cy = clamp(player.y - H / 2, 0, Math.max(0, world.h - H));
      mouseWorld.x = state.input.aimX + cx;
      mouseWorld.y = state.input.aimY + cy;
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
  player.attackCd = Math.max(0, player.attackCd - dt);
  const bonusTime = Math.min(dt, player.emberRegenBuff);
  player.energy = Math.min(100, player.energy + 13 * (dt + bonusTime * 0.2) * (1 + legendaryRegen()));
  player.emberRegenBuff = Math.max(0, player.emberRegenBuff - dt);
  player.swordSwing = Math.max(0, player.swordSwing - dt);
  const haste = 1 + Math.min(0.65, statTotals().haste / 100);
  state.skillCooldowns = state.skillCooldowns.map((v) => Math.max(0, v - dt * haste));
}
export function updateLocalPlayer(dt) {
  if (state.talentsPaused || state.shopOpen) return;
  let mx =
      (state.input.keys.d || state.input.keys.arrowright ? 1 : 0) - (state.input.keys.a || state.input.keys.arrowleft ? 1 : 0),
    my = (state.input.keys.s || state.input.keys.arrowdown ? 1 : 0) - (state.input.keys.w || state.input.keys.arrowup ? 1 : 0);
  let keyboardMoving = mx !== 0 || my !== 0;
  if (keyboardMoving) state.moveTarget = null;
  if (!keyboardMoving && state.moveTarget) {
    const dx = state.moveTarget.x - player.x,
      dy = state.moveTarget.y - player.y,
      d = Math.hypot(dx, dy);
    if (d < 7) state.moveTarget = null;
    else {
      mx = dx / d;
      my = dy / d;
    }
  }
  let len = Math.hypot(mx, my);
  if (len) {
    mx /= len;
    my /= len;
    player.face = Math.atan2(my, mx);
  }
  const bloodPX = player.x,
    bloodPY = player.y,
    dashing = player.dash > 0;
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
    moveEntity(player, dx * PLAYER_DASH_SPEED * dashDt, dy * PLAYER_DASH_SPEED * dashDt);
    player.dash = Math.max(0, player.dash - dashDt);
  }
  let speed = PLAYER_WALK_SPEED * classOf().move;
  const stepping =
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
    const step = speed * walkDt;
    if (step > 0) moveEntity(player, mx * step, my * step);
    if (state.moveTarget && !keyboardMoving) {
      // Stop the click-to-move command if an obstacle blocks progress.
      const remaining = Math.hypot(state.moveTarget.x - player.x, state.moveTarget.y - player.y);
      if (remaining < 7) state.moveTarget = null;
    }
  }
  const walked = Math.hypot(player.x - bloodPX, player.y - bloodPY);
  player.walkCycle += walked * 0.14;
  player.walkBlend += (Math.min(1, walked / Math.max(0.001, dt) / PLAYER_WALK_SPEED) - player.walkBlend) * Math.min(1, dt * 14);
  afterMove(dt, bloodPX, bloodPY);
}
