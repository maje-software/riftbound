// The 60 Hz simulation tick: calls every system in order.
import { spawnHazard, tickEnemyShots } from '../combat/hazards.js';
import { applyActions } from './actions.js';
import { DEATH_DURATION, whiteBorder, world } from './constants.js';
import { addDamageNumber, burst } from './events.js';
import { clamp } from './math.js';
import { alivePlayers, everyoneDown, nearestAlive, ownerOf, pickAlive } from './party.js';
import { NET } from './session.js';
import { asPlayer, curSlot, enemyShots, frostNovaFx, pickups, player, projectiles, slots, state, stormZones } from './state.js';
import { updateArena, updateArenaMob } from '../encounters/arena.js';
import { blood, bloodFocus, isBlood, setBloodFocus, updateBlood, updateBloodEntity } from '../encounters/blood.js';
import { cameraRight, dungeon, dungeonInside, updateDungeon, updateDungeonMob } from '../encounters/dungeon.js';
import { frontierEncounter, updateFrontierMob, updateFrontiers } from '../encounters/frontier.js';
import { updateVoidEncounter, updateVoidEntity, voidBusy, voidEncounter } from '../encounters/null.js';
import { recordMonkeyKill, ritual, updateHorror, updateRitual } from '../encounters/ritual.js';
import { finishWarden } from '../encounters/warden.js';
import { damageCow, updateCow } from '../enemies/cows.js';
import { dogmonkeyConfig, spawnDogmonkeyWave, updateDogmonkey } from '../enemies/dogmonkeys.js';
import { updateMob } from '../enemies/mobs.js';
import { collectLoot } from '../items/loot.js';
import { guestUpdate } from '../net/guest.js';
import { dealSpellDamage, defeatEnemy, updateBladeContact } from '../player/combat.js';
import { hurtPlayer } from '../player/damage.js';
import { respawnPlayer, updateDowned } from '../player/death.js';
import { afterMove, tickPlayerTimers, updateLocalPlayer } from '../player/movement.js';
import { discoverRegion, gainSkillXp } from '../player/progress.js';
import { updateProjectile } from '../player/spells.js';
import { H, W, cam } from '../render/canvas.js';
import { moveEntity } from '../world/collision.js';
import { arena, boss, cows, enemies, startingBloodAltar } from '../world/map.js';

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
  setBloodFocus(nearestAlive(blood.entity || blood.altar || startingBloodAltar));
  if (!dungeon.active) asPlayer(bloodFocus, () => updateBlood(dt));
  if (blood.state === 'summoning' || everyoneDown()) return;
  if (
    !dungeon.active &&
    !voidBusy() &&
    state.time >= state.ritualRetryAt &&
    ritual.state === 'hunting' &&
    ritual.kills >= 10 &&
    blood.state !== 'fighting'
  ) {
    const s = alivePlayers().find((s) => s.avatar.x < whiteBorder);
    if (s) asPlayer(s, () => recordMonkeyKill(false));
  }
  if (!dungeon.active) asPlayer(nearestAlive(ritual.entity || ritual), () => updateRitual(dt));
  if (everyoneDown()) return;
  asPlayer(nearestAlive(arena), () => updateArena(dt));
  for (const slot of alivePlayers()) if (!dungeonInside(slot.avatar.x, slot.avatar.y)) asPlayer(slot, () => discoverRegion());
  updateFrontiers(dt);
  updateDungeon(dt);
  if (!dungeon.active) asPlayer(nearestAlive(voidEncounter.entity || voidEncounter), () => updateVoidEncounter(dt));
  if (everyoneDown() || voidEncounter.state === 'summoning') return;
  if (
    !dungeon.active &&
    !frontierEncounter.active &&
    !voidBusy() &&
    arena.state === 'idle' &&
    blood.state !== 'fighting' &&
    ritual.state === 'hunting'
  ) {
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
    if (
      (['dogmonkey', 'horrorGod'].includes(enemies[i].kind) ||
        isBlood(enemies[i]) ||
        enemies[i].arenaMob ||
        enemies[i].kind === 'voidEntity' ||
        enemies[i].frontierMob ||
        enemies[i].dungeonMob) &&
      enemies[i].hp <= 0
    )
      enemies.splice(i, 1);
  // Storm Chain: a five-second area storm centered on the cursor, striking once per second (as its caster).
  for (let si = stormZones.length - 1; si >= 0; si--) {
    const storm = stormZones[si];
    asPlayer(ownerOf(storm), () => {
      if (storm.style === 'necromancer' || storm.style === 'warrior') {
        storm.x = player.x;
        storm.y = player.y;
      }
      storm.age += dt;
      storm.tickIn -= dt;
      storm.boltPulse -= dt;
      if (storm.boltPulse <= 0) {
        storm.boltPulse = 0.22 + Math.random() * 0.22;
        storm.boltSeed = Math.random() * 10000;
      }
      if (storm.tickIn <= 0 && storm.age <= storm.duration) {
        storm.tickIn += 1;
        const targets = [...enemies, ...cows];
        if (storm.style === 'necromancer') {
          const near = targets
            .filter((t) => t.hp > 0 && Math.hypot(t.x - player.x, t.y - player.y) < storm.radius + 100)
            .sort((a, b) => Math.hypot(a.x - player.x, a.y - player.y) - Math.hypot(b.x - player.x, b.y - player.y));
          if (boss.alive && Math.hypot(boss.x - player.x, boss.y - player.y) < storm.radius + 100) near.push(boss);
          for (let n = 0; n < 3 && near.length; n++) {
            const q = state.time * 2 + n * 2.094,
              x = player.x + Math.cos(q) * 52,
              y = player.y + Math.sin(q) * 40 - 9,
              t = near[n % near.length],
              a = Math.atan2(t.y - y, t.x - x);
            projectiles.push(
              spawnHazard({
                pid: curSlot.id,
                x,
                y,
                vx: Math.cos(a) * 370,
                vy: Math.sin(a) * 370,
                life: 1.05,
                r: 8,
                damage: storm.tickDamage * 0.85,
                skill: 2,
                origin: 'necromancer',
              }),
            );
            burst(x, y, '#7be9a6', 3);
          }
        } else {
          for (const target of targets) {
            if (target.hp <= 0 || Math.hypot(target.x - storm.x, target.y - storm.y) > storm.radius) continue;
            if (cows.includes(target)) damageCow(target, storm.tickDamage, 2);
            else {
              dealSpellDamage(target, storm.tickDamage, 2);
              if (target.hp <= 0) defeatEnemy(target);
            }
          }
          if (boss.alive && Math.hypot(boss.x - storm.x, boss.y - storm.y) <= storm.radius) {
            const dealt = Math.min(storm.tickDamage, boss.hp);
            boss.hp -= dealt;
            addDamageNumber({
              x: boss.x,
              y: boss.y - 45,
              text: String(Math.round(dealt)),
              life: 0.62,
              max: 0.62,
              vy: -42,
              flash: 0.12,
            });
            gainSkillXp(2, 2);
            if (boss.hp <= 0) {
              finishWarden();
            }
          }
        }
        burst(storm.x + (Math.random() - 0.5) * storm.radius, storm.y + (Math.random() - 0.5) * storm.radius, '#a9dfff', 10);
      }
    });
    if (storm.age >= storm.duration) stormZones.splice(si, 1);
  }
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
    if (en.dungeonMob) {
      updateDungeonMob(en, dt);
      continue;
    }
    if (!alivePlayers().some((s) => !dungeonInside(s.avatar.x, s.avatar.y))) continue;
    if (
      en.hp > 0 &&
      (en.kind === 'voidEntity' || en.arenaMob || isBlood(en) || en.kind === 'horrorGod' || en.kind === 'dogmonkey') &&
      everyoneDown()
    )
      continue;
    if (en.frontierMob) {
      if (en.hp > 0) {
        const slot = nearestAlive(en);
        if (!en.wild || Math.hypot(en.x - slot.avatar.x, en.y - slot.avatar.y) < 1650)
          asPlayer(slot, () => updateFrontierMob(en, dt));
      }
      continue;
    }
    if (en.kind === 'voidEntity') {
      if (en.hp > 0) asPlayer(nearestAlive(en), () => updateVoidEntity(en, dt));
      continue;
    }
    if (en.arenaMob) {
      if (en.hp > 0) asPlayer(nearestAlive(en), () => updateArenaMob(en, dt));
      continue;
    }
    if (isBlood(en)) {
      if (en.hp > 0) asPlayer(nearestAlive(en), () => updateBloodEntity(en, dt));
      continue;
    }
    if (en.kind === 'horrorGod') {
      if (en.hp > 0) asPlayer(nearestAlive(en), () => updateHorror(en, dt));
      continue;
    }
    if (en.kind === 'dogmonkey') {
      if (en.hp > 0)
        asPlayer(en.pid !== undefined && !ownerOf(en).sim.dead ? ownerOf(en) : nearestAlive(en), () => updateDogmonkey(en, dt));
      continue;
    }
    asPlayer(nearestAlive(en), () => updateMob(en, dt));
  }
  if (boss.alive)
    asPlayer(nearestAlive(boss), () => {
      boss.hit = Math.max(0, boss.hit - dt);
      boss.phase += dt;
      let d = Math.hypot(player.x - boss.x, player.y - boss.y);
      let dx = (player.x - boss.x) / (d || 1),
        dy = (player.y - boss.y) / (d || 1);
      if (d > 110) moveEntity(boss, dx * 92 * dt, dy * 92 * dt);
      if (d < boss.r + player.r + 9 && player.inv <= 0) {
        hurtPlayer(24, 0.8, 11, 'THE WARDEN STRIKES', false);
      }
      if (boss.phase > 1.8) {
        boss.phase = 0;
        enemyShots.push(spawnHazard({ x: boss.x, y: boss.y, vx: dx * 190, vy: dy * 190, life: 2, r: 9 }));
      }
    });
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
