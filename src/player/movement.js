// Own player: timers, walking, dash, Riftstep, held attack.
import { HEARTH_RANGE, nearPiece } from '../world/earthworks.js';
import { emberRate, frostRate } from '../enemies/auras.js';
import { advanceShaft } from '../world/air.js';
import { riskyDeck } from '../world/faults.js';
import { advanceJump, tryFlip } from './jump.js';
import { bridgeApproach } from '../world/rivers.js';
import { throughGate } from '../world/dawnGate.js';
import { openLip } from '../world/brinks.js';
import { falling, ledgeRisk, unmakingFall } from './precipice.js';
import { pickGround } from '../core/projection.js';
import { syncSupport, recordStep, terrainZ } from '../world/elevation.js';
import { clearControls, keysPoint } from '../core/input.js';
import { cameraFor } from '../core/camera.js';
import { PLAYER_DASH_DURATION, PLAYER_DASH_SPEED, PLAYER_WALK_SPEED, STRIDE, world } from '../core/constants.js';
import { gameSfx } from '../core/events.js';
import { clamp } from '../core/math.js';
import { NET } from '../core/session.js';
import { curSlot, localSlot, mouseWorld, player, skills, state } from '../core/state.js';
import { blood, completeBloodSummon } from '../encounters/blood.js';
import { fights } from '../encounters/fights.js';
import { inFight } from '../encounters/rules.js';
import { tonicGives } from '../items/tonics.js';
import { faithGives } from './faith.js';
import { airborne, canFly, glide, updateFlight } from './flight.js';
import { receiveHealing } from './healing.js';
import { rideFactor, tickMount } from './mounts.js';
import { classOf } from './origins.js';
import { legendaryRegen, statTotals } from './progress.js';
import { RATES } from './buffs.js';
import { dazed, mayAct } from './ready.js';
import { cast, spellPower } from './spells.js';
import { charging, nearestCharge, startCharge, advanceCharge } from './onslaught.js';
import { talentGives } from './talents.js';
import { cam } from '../render/canvas.js';
import { inCity } from '../world/city.js';
import { tryMove, moveEntity, onRock } from '../world/collision.js';
import { feelWind } from '../world/exploring.js';
import { clampY } from '../world/layers.js';
import { enemies } from '../world/map.js';
import { passRoute, rockFace, lip, brink } from '../world/scarps.js';

export const DASH = { cost: 12, wait: 0.75 }; // Ember, and seconds until the next
// The part of the fifth ability that moves the hero: the warrior's Charge and the mage's Blink. A network guest runs it for
// its own player.
export function abilityMove(dx, dy) {
  if (player.fallT) return;
  const tal = skills[4].talents;
  if (classOf().leap === 'charge') return startCharge(nearestCharge(tal), tal, spellPower());
  player.inv = Math.max(player.inv, 0.35 + tal[1] * 0.15);
  const distance = 1.15 * (145 + tal[0] * 35),
    startX = player.x,
    startY = player.y;
  if (player.alt > 0) {
    // Flying Blink shares the same walls, layer boundaries and support as ordinary wing travel.
    glide(1, { dx, dy, speed: distance });
    stayCaged();
    syncSupport(player);
    return;
  }
  for (let n = 1; n <= 10; n++) {
    const x = clamp(startX + (dx * distance * n) / 10, player.r, world.w - player.r),
      y = clampY(startY + (dy * distance * n) / 10, player.r);
    if (tryMove(player, x, y)) break;
  }
}
// The place under the current player's cursor. A guest sends it ready-made. For the player at this screen it depends on the
// picture, which can stand elsewhere while they look around; everybody else looks through a camera of their own.
export function cursorPoint() {
  const { aimWorld, aimX, aimY } = state.input;
  if (aimWorld) return aimWorld;
  const at = curSlot === localSlot ? cam : cameraFor(player);
  return pickGround(aimX + at.x, aimY + at.y, player);
}
export function dash(allowSkip = true) {
  if (charging()) return;
  if (blood.state === 'summoning' && state.started && !state.dead && !state.talentsPaused) {
    // Space skips the entrance of Amathis.
    if (allowSkip) {
      completeBloodSummon(true);
      clearControls();
    }
    return;
  }
  if (!mayAct()) return;
  if (player.fallT || player.dashCd > 0 || player.energy < DASH.cost || player.alt > 0) return;
  player.energy -= DASH.cost;
  gameSfx('dash');

  player.dash = PLAYER_DASH_DURATION;
  player.dashCd = DASH.wait;
  player.inv = Math.max(player.inv, 0.24);
  let [dx, dy] = keysPoint();
  if (!dx && !dy && state.moveTarget) {
    dx = state.moveTarget.x - player.x;
    dy = state.moveTarget.y - player.y;
  }
  if (!dx && !dy) {
    dx = Math.cos(player.face);
    dy = Math.sin(player.face);
  }
  const length = Math.hypot(dx, dy) || 1;
  if (player.jumpT && player.jumpT <= 0.31) tryFlip(dx);
  player.dashX = dx / length;
  player.dashY = dy / length;
}
// Direction-pad attacks use the hero's heading. A stale cursor must not select a tree
// behind the player or change the angle of an arrow released after the press.
export function strikeForward(heading) {
  player.face = heading;
  const known = mouseWorld.known;
  mouseWorld.known = false;
  try {
    cast();
  } finally {
    mouseWorld.known = known;
  }
}
// The attack button is held down: strike as soon as the last blow has recovered.
export function holdAttack() {
  if (!state.input.holdAttack || dazed() || state.dead || player.voyage) return;
  if (state.input.forwardAttack) {
    if (!state.skillCooldowns[0]) strikeForward(player.face);
    return;
  }
  const { x, y } = cursorPoint();
  Object.assign(mouseWorld, { x, y, known: true });
  player.face = Math.atan2(y - player.y, x - player.x);
  if (!state.skillCooldowns[0]) cast();
}
// After the own player moved. Blows are the host's business: a guest only sends that the button is held.
function afterMove() {
  if (NET.role !== 'guest') holdAttack();
}
// ---- Own player (Phase 2 split) -------------------------------------------------------------------------
// Runs on the player's own client in multiplayer: timers, input -> movement, dash, rock hopping, walk animation,
// held basic attack. Called from update() at exactly the points where this code used to be inline.
export function tickPlayerTimers(dt) {
  if (unmakingFall()) return;
  player.inv = Math.max(0, player.inv - dt);
  player.dashCd = Math.max(0, player.dashCd - dt);
  if (player.slowFor > 0) player.slowFor = Math.max(0, player.slowFor - dt);
  const bonusTime = Math.min(dt, player.emberRegenBuff);
  player.energy = Math.min(
    100,
    player.energy +
      13 * emberRate(player, state.time) * (dt + bonusTime * RATES.surge) * (1 + legendaryRegen() + talentGives('regen') / 100),
  );
  player.emberRegenBuff = Math.max(0, player.emberRegenBuff - dt);
  player.swordSwing = Math.max(0, player.swordSwing - dt);
  // A camp fire and the shelter of Hearthmere share one healing rate.
  if (
    player.hp > 0 &&
    player.hp < player.max &&
    (inCity(player.x, player.y) || nearPiece(player, 'fire', HEARTH_RANGE)) &&
    !inFight()
  )
    receiveHealing(player.max * RATES.sanctuary * dt);
  const mending = faithGives('regen');
  if (mending && player.hp > 0 && player.hp < player.max) receiveHealing((player.max * mending * dt) / 100);
  if (NET.role !== 'guest') tickMount(dt);
  if (curSlot.remote && NET.role === 'host') advanceCharge(dt, stayCaged);
  const haste = 1 + statTotals().haste / 100;
  const waits = state.skillCooldowns;
  for (let i = 0; i < waits.length; i++) waits[i] = Math.max(0, waits[i] - dt * haste);
  // Exact 12- and 18-frame reloads can otherwise leave a positive floating-point remainder.
  if (player.classId === 'ranger' && waits[0] < 1e-9) waits[0] = 0;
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
  let c;
  for (const f of fights()) if ((c = f.cage?.())) break;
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
  if (player.unravelAt || player.voyage) return;
  if (player.shaftUntil) {
    advanceShaft(player, state.time);
    return;
  }
  if (state.talentsPaused || state.shopOpen) return;
  if (advanceJump(dt)) {
    afterMove();
    return;
  }
  if (falling(dt) || fights().some((f) => f.suspended?.())) return;
  if (dazed()) {
    player.dash = 0;
    state.moveTarget = null;
    return;
  }
  const sami =
    player.rageUntil > state.time &&
    enemies.find((e) => e.sami && e.hp > 0 && e.rageUntil > state.time && Math.hypot(player.x - e.x, player.y - e.y) < 500);
  if (advanceCharge(dt, stayCaged, !!sami) && !sami) return;
  let [mx, my] = keysPoint();
  if (sami) {
    player.dash = 0;
    state.moveTarget = null;
    const near = Math.hypot(player.x - sami.x, player.y - sami.y) <= player.r + sami.r + 3;
    mx = near ? 0 : sami.x - player.x;
    my = near ? 0 : sami.y - player.y;
  }
  const keyboardMoving = mx !== 0 || my !== 0;
  if (keyboardMoving) state.moveTarget = null;
  if (!keyboardMoving && state.moveTarget) {
    // Keep the actual click as our destination while walking around the cliff.
    const target = state.moveTarget;
    if (Math.hypot(target.x - player.x, target.y - player.y) < 7) state.moveTarget = null;
    else {
      const next =
        airborne() || player.jumpT ? target : passRoute(player, bridgeApproach(player, throughGate(player, target)), true);
      mx = next.x - player.x;
      my = next.y - player.y;
    }
  }
  // Finish the short drop even if the player releases the movement key on the edge.
  const face = !player.jumpT && !airborne() && !player.surfaceId && rockFace(player.x, player.y, player.r);
  if (face && player.y > lip(face, player.x) - brink) {
    mx = 0;
    my = 1;
  }
  let len = Math.hypot(mx, my);
  if (len) {
    mx /= len;
    my /= len;
    player.face = Math.atan2(my, mx);
  }
  syncSupport(player);
  if (!len && !(player.dash > 0)) recordStep(player, player.z, false, '');
  const fromX = player.x,
    fromY = player.y;
  feelWind();
  if (updateFlight(dt, mx, my)) {
    stayCaged();
    syncSupport(player);
    afterMove();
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
    (player.circulation > state.time ? RATES.circulation : 1) *
    PLAYER_WALK_SPEED *
    classOf().move *
    frostRate(player,state.time) *
    rideFactor() *
    (1 + (tonicGives('walk') + talentGives('move')) / 100) *
    (player.smokeRush > state.time ? RATES.smokeRush : 1) *
    (player.instinctUntil > state.time ? RATES.instinct : 1);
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
    if (state.moveTarget && player.surfaceId && player.x === fromX && player.y === fromY) state.moveTarget = null;
    if (state.moveTarget && !keyboardMoving) {
      // Stop the click-to-move command if an obstacle blocks progress.
      const remaining = Math.hypot(state.moveTarget.x - player.x, state.moveTarget.y - player.y);
      if (remaining < 7) state.moveTarget = null;
    }
  }
  if(ledgeRisk(dt,keyboardMoving?mx:0,keyboardMoving?my:0))return;
  stayCaged();
  syncSupport(player);
  const walked = Math.hypot(player.x - fromX, player.y - fromY);
  // Lock the somersault to travel at takeoff. An archer may aim the opposite way midair.
  const gliding = (state.input.keys[' '] || state.input.keys['6']) && canFly();
  if (player.jumpT && player.jumpT < 0.25 && walked > 0 && !gliding) tryFlip(player.x - fromX);
  player.walkCycle += walked * STRIDE;
  player.walkBlend += (Math.min(1, walked / Math.max(0.001, dt) / PLAYER_WALK_SPEED) - player.walkBlend) * Math.min(1, dt * 14);
  afterMove();
}
