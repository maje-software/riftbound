// Going down, revive, respawn, team wipe, resetting the world.
import { clearControls } from '../core/actions.js';
import { DOWNED_DURATION, REVIVE_RANGE, REVIVE_TIME, world } from '../core/constants.js';
import { burst, emit, setShake, toast, uiChanged } from '../core/events.js';
import { clamp } from '../core/math.js';
import { alivePlayers, everyoneDown } from '../core/party.js';
import {
  asPlayer,
  curSlot,
  enemyShots,
  frostNovaFx,
  localSlot,
  minions,
  player,
  projectiles,
  slots,
  state,
  stormZones,
} from '../core/state.js';
import { clearArena } from '../encounters/arena.js';
import { blood, isBlood } from '../encounters/blood.js';
import { cameraRight, dungeonReset } from '../encounters/dungeon.js';
import { resetFrontierEvent } from '../encounters/frontier.js';
import { resetMatriarch } from '../encounters/matriarch.js';
import { resetVoidFight, resetVoidOrbit, voidBusy } from '../encounters/null.js';
import { ritual } from '../encounters/ritual.js';
import { H, W, cam } from '../render/canvas.js';
import { arena, boss, cows, enemies, respawnPoint } from '../world/map.js';

// A player's death sequence finished. Team wipe (nobody alive): the world resets and everyone respawns.
// Otherwise (a downed co-op player whose time ran out) only this player respawns.
export function respawnPlayer() {
  if (!state.dead) return;
  if (!everyoneDown()) {
    resetPlayerAtSpawn();
    return;
  }
  resetWorldAfterWipe();
  const me = curSlot;
  resetPlayerAtSpawn();
  for (const s of slots) if (s !== me && s.sim.dead) asPlayer(s, resetPlayerAtSpawn);
}
function resetWorldAfterWipe() {
  dungeonReset();
  resetFrontierEvent();
  resetMatriarch();
  if (voidBusy()) resetVoidFight();
  else resetVoidOrbit();
  if (arena.state !== 'idle') {
    clearArena();
    arena.state = 'idle';
    arena.wave = 0;
  }
  if (blood.state === 'summoning' || blood.state === 'fighting') {
    blood.state = 'hidden';
    blood.entity = null;
    blood.phase = 1;
    blood.age = 0;
    blood.marks.length = 0;
    blood.beam = null;
    blood.special = null;
    blood.flash = 0;
    blood.after = 0;
    blood.voiceTime = 0;
    emit({ type: 'voiceStop' });
  }
  if (ritual.state === 'summoning' || ritual.state === 'fighting') {
    ritual.state = 'hunting';
    ritual.entity = null;
    ritual.marks.length = 0;
    ritual.age = 0;
    ritual.flash = 0;
    ritual.after = 0;
    state.ritualRetryAt = state.time + 25;
  }
  if (boss.alive) {
    boss.alive = false;
    boss.hp = boss.max;
    boss.x = 3330;
    boss.y = 2000;
    boss.phase = 0;
  }
  for (let i = enemies.length - 1; i >= 0; i--) {
    const e = enemies[i];
    if (e.kind === 'dogmonkey' || e.kind === 'horrorGod' || isBlood(e) || e.kind === 'voidEntity' || e.arenaMob) {
      enemies.splice(i, 1);
      continue;
    }
    if (e.hp > 0) {
      e.ai.state = 'idle';
      e.ai.returnX = null;
      e.ai.returnY = null;
      e.hit = 0;
    }
  }
  for (const c of cows)
    if (c.hp > 0) {
      c.ai.state = 'neutral';
      c.ai.returnX = null;
      c.ai.returnY = null;
      c.roamTimer = 0;
    }
  if (ritual.state !== 'defeated') state.dogmonkeyWaveIn = 12;
  for (const a of [projectiles, enemyShots, frostNovaFx, stormZones, minions]) a.length = 0;
}
function resetPlayerAtSpawn() {
  if (curSlot.remote) player.tp = (player.tp || 0) + 1; // tells a network guest to accept this teleport
  state.downed = false;
  state.downedAge = 0;
  state.reviveProgress = 0;
  clearControls();
  state.dead = false;
  state.deathSequence = false;
  state.deathAge = 0;
  player.x = respawnPoint.x;
  player.y = respawnPoint.y;
  player.hp = player.max;
  player.energy = 100;
  player.inv = 3;
  player.dash = 0;
  player.dashCd = 0;
  player.emberRegenBuff = 0;
  player.guardUntil = 0;
  player.bannerUntil = 0;
  player.stealthUntil = 0;
  player.frenzyUntil = 0;
  player.barrier = 0;
  player.opener = false;
  player.leechUntil = 0;
  player.swordSwing = 0;
  player.bladeDrill = 0;
  player.bladeTick = 0;
  player.walkBlend = 0;
  state.skillCooldowns.fill(0);
  setShake(0);
  state.rockHop = 0;
  state.talentsPaused = false;
  state.shopOpen = false;
  if (curSlot === localSlot) {
    cam.x = clamp(player.x - W / 2, 0, Math.max(0, cameraRight() - W));
    cam.y = clamp(player.y - H / 2, 0, Math.max(0, world.h - H));
  }
  emit({ type: 'respawn' });
  toast('REBORN · ALL PROGRESSION RETAINED');
  uiChanged('skills');
}
export function updateDowned(dt) {
  state.downedAge += dt;
  const helper = alivePlayers().some((s) => Math.hypot(s.avatar.x - player.x, s.avatar.y - player.y) < REVIVE_RANGE);
  state.reviveProgress = helper ? state.reviveProgress + dt : Math.max(0, state.reviveProgress - dt);
  if (state.reviveProgress >= REVIVE_TIME) {
    state.dead = false;
    state.downed = false;
    state.deathSequence = false;
    state.deathAge = 0;
    state.reviveProgress = 0;
    player.hp = Math.round(player.max * 0.3);
    player.inv = 2;
    toast('REVIVED');
    burst(player.x, player.y, '#8bffbd', 18);
    return;
  }
  if (state.downedAge >= DOWNED_DURATION) resetPlayerAtSpawn();
}
export function endScreen(win) {
  if (win) {
    emit({ type: 'victory' });
    return;
  }
  if (state.deathSequence) return;
  state.deathSequence = true;
  state.dead = true;
  player.hp = 0;
  player.dash = 0;
  clearControls();
  state.deathAge = 0;
  setShake(10);
  // Co-op: while a teammate is alive you are only down and can be revived.
  if (alivePlayers().length > 0) {
    state.downed = true;
    state.downedAge = 0;
    state.reviveProgress = 0;
    toast('YOU ARE DOWN · A TEAMMATE CAN REVIVE YOU');
    return;
  }
  emit({ type: 'death' });
}
