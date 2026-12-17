// The 60 Hz simulation tick: calls every system in order.
import { tickEnemyShots } from '../combat/hazards.js';
import { applyActions } from './actions.js';
import { DEATH_DURATION, whiteBorder, world } from './constants.js';
import { clamp } from './math.js';
import { alivePlayers, everyoneDown, nearestAlive, ownerOf, pickAlive } from './party.js';
import { NET } from './session.js';
import { asPlayer, frostNovaFx, pickups, player, projectiles, slots, state } from './state.js';
import { cameraRight, dungeonInside } from '../encounters/dungeon.js';
import { fightOf, fights } from '../encounters/fights.js';
import { ritual } from '../encounters/ritual.js';
import { encounterActive } from '../encounters/rules.js';
import { updateWarden } from '../encounters/warden.js';
import { updateCow } from '../enemies/cows.js';
import { dogmonkeyConfig, spawnDogmonkeyWave, updateDogmonkey } from '../enemies/dogmonkeys.js';
import { updateMob } from '../enemies/mobs.js';
import { collectLoot } from '../items/loot.js';
import { guestUpdate } from '../net/guest.js';
import { updateBladeContact } from '../player/combat.js';
import { respawnPlayer, updateDowned } from '../player/death.js';
import { updateMinions } from '../player/minions.js';
import { afterMove, tickPlayerTimers, updateLocalPlayer } from '../player/movement.js';
import { discoverRegion } from '../player/progress.js';
import { updateProjectile } from '../player/spells.js';
import { updateAfflictions } from '../player/strike.js';
import { updateZones } from '../player/zones.js';
import { H, W, cam } from '../render/canvas.js';
import { cows, enemies } from '../world/map.js';

export function update(dt) {
  if (NET.role === 'guest') {
    guestUpdate(dt);
    return;
  }
  for (const s of slots)
    asPlayer(s, () => {
      state.input = { keys: { ...s.live.keys }, holdAttack: s.live.holdAttack, aimX: s.live.aimX, aimY: s.live.aimY };
      if (s.live.aimWorld) state.input.aimWorld = { ...s.live.aimWorld };
      applyActions();
    });
  // Players who died: run their death sequence. While EVERYONE is down the world is frozen (as in solo).
  const allDown = everyoneDown();
  if (allDown) state.time += dt;
  for (const s of slots)
    if (s.sim.dead)
      asPlayer(s, () => {
        if (state.downed) {
          if (!allDown) updateDowned(dt);
          return;
        }
        if (state.deathSequence && state.deathAge < DEATH_DURATION) {
          state.deathAge = Math.min(DEATH_DURATION, state.deathAge + dt);
          if (state.deathAge >= DEATH_DURATION) respawnPlayer();
        }
      });
  if (allDown) return;
  if (slots.length === 1 && state.talentsPaused) return; // menus pause the game only in solo
  state.time += dt;
  // Cows are neutral by default. They roam peacefully until a player attack hits one.
  for (const cow of cows) asPlayer(nearestAlive(cow), () => updateCow(cow, dt));
  if (!state.started || state.won) return;
  for (const s of alivePlayers()) asPlayer(s, () => tickPlayerTimers(dt));
  for (const f of fights()) {
    f.update?.(dt);
    if (f.freezes?.() || everyoneDown()) return;
  }
  for (const slot of alivePlayers()) if (!dungeonInside(slot.avatar.x, slot.avatar.y)) asPlayer(slot, () => discoverRegion());
  if (!encounterActive('warden') && ritual.state === 'hunting') {
    const s = pickAlive((p) => p.avatar.x < whiteBorder);
    if (s) {
      state.dogmonkeyWaveIn -= dt;
      if (state.dogmonkeyWaveIn <= 0) {
        state.dogmonkeyWaveIn += dogmonkeyConfig.interval;
        asPlayer(s, spawnDogmonkeyWave);
      }
    }
  }
  for (let i = enemies.length - 1; i >= 0; i--)
    if (enemies[i].hp <= 0 && (enemies[i].kind === 'dogmonkey' || fightOf(enemies[i]))) enemies.splice(i, 1);
  updateZones(dt);
  updateAfflictions(dt);
  updateMinions(dt);
  for (const s of alivePlayers())
    asPlayer(s, () => {
      if (!s.remote) {
        updateLocalPlayer(dt);
        return;
      }
      afterMove(dt, s.prevX ?? player.x, s.prevY ?? player.y);
      s.prevX = player.x;
      s.prevY = player.y;
    });
  for (const s of alivePlayers()) asPlayer(s, () => updateBladeContact(dt));
  if (everyoneDown() || state.won) return;
  for (const p of projectiles) asPlayer(ownerOf(p), () => updateProjectile(p, dt));
  for (let i = projectiles.length - 1; i >= 0; i--) if (projectiles[i].life <= 0) projectiles.splice(i, 1);
  for (let i = frostNovaFx.length - 1; i >= 0; i--) {
    frostNovaFx[i].age += dt;
    if (frostNovaFx[i].age >= frostNovaFx[i].duration) frostNovaFx.splice(i, 1);
  }
  for (const en of enemies) {
    if (en.hp > 0 && en.stun > 0) continue;
    if (!en.dungeonMob && !alivePlayers().some((s) => !dungeonInside(s.avatar.x, s.avatar.y))) continue;
    const fight = fightOf(en);
    if (fight) {
      if (en.hp > 0 && !everyoneDown()) fight.updateMob(en, dt);
      continue;
    }
    if (en.kind === 'dogmonkey') {
      if (en.hp > 0 && !everyoneDown())
        asPlayer(en.pid !== undefined && !ownerOf(en).sim.dead ? ownerOf(en) : nearestAlive(en), () => updateDogmonkey(en, dt));
      continue;
    }
    asPlayer(nearestAlive(en), () => updateMob(en, dt));
  }
  updateWarden(dt);
  // Enemy bullets hit whichever living player they touch first.
  tickEnemyShots(dt);
  if (everyoneDown()) return;
  for (const item of pickups) {
    const owner = item.pid !== undefined ? ownerOf(item) : nearestAlive(item);
    if (owner.sim.dead) {
      if (item.type !== 'bloodChainWeapon') item.life -= dt;
      item.bob = (item.bob || 0) + dt * 5;
      continue;
    }
    asPlayer(owner, () => {
      if (item.type !== 'bloodChainWeapon') item.life -= dt;
      item.bob = (item.bob || 0) + dt * 5;
      let d = Math.hypot(player.x - item.x, player.y - item.y);
      if (d < 115) {
        item.x += ((player.x - item.x) / (d || 1)) * 150 * dt;
        item.y += ((player.y - item.y) / (d || 1)) * 150 * dt;
      }
      if (d < 22) {
        item.life = 0;
        collectLoot(item);
      }
    });
  }
  for (let i = pickups.length - 1; i >= 0; i--) if (pickups[i].life <= 0) pickups.splice(i, 1);
  cam.x = clamp(player.x - W / 2, 0, Math.max(0, cameraRight() - W));
  cam.y = clamp(player.y - H / 2, 0, Math.max(0, world.h - H));
}
