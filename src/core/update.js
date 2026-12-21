// The 60 Hz simulation tick: calls every system in order.
import { answerBreach } from '../encounters/muster.js';
import { auraStep, tickPulses } from '../enemies/auras.js';
import { tendDrops } from '../items/field.js';
import { tickTalentPause } from '../player/talents.js';
import { tickDay } from '../world/day.js';
import { tickSnowstorm } from '../world/snowstorm.js';
import { tickScenery } from '../world/breakables.js';
import { syncSupport } from '../world/elevation.js';
import { releaseArrow } from '../player/abilities/ranger.js';
import { tickEnemyShots } from '../combat/hazards.js';
import { settleChestClaims } from '../world/chests.js';
import { applyActions } from './actions.js';
import { followPlayer } from './camera.js';
import { DEATH_DURATION, pocketAt, whiteBorder } from './constants.js';
import { alivePlayers, everyoneDown, nearestAlive, ownerOf, pickAlive } from './party.js';
import { NET } from './session.js';
import { asPlayer, frostNovaFx, pickups, player, projectiles, slots, state } from './state.js';
import { fightOf, fights } from '../encounters/fights.js';
import { ritual, nearSeal } from '../encounters/ritual.js';
import { encounterActive } from '../encounters/rules.js';
import { updateCow } from '../enemies/cows.js';
import { dogmonkeyConfig, spawnDogmonkeyWave, updateDogmonkey } from '../enemies/dogmonkeys.js';
import { updateGarrisons } from '../enemies/garrisons.js';
import { updateMob } from '../enemies/mobs.js';
import { attractLoot } from '../items/loot.js';
import { guestUpdate } from '../net/guest.js';
import { updateBladeContact } from '../player/combat.js';
import { respawnPlayer, updateDowned } from '../player/death.js';
import { updateMinions } from '../player/minions.js';
import { afterMove, tickPlayerTimers, updateLocalPlayer } from '../player/movement.js';
import { discoverRegion } from '../player/progress.js';
import { updateProjectile } from '../player/spells.js';
import { updateAfflictions } from '../player/strike.js';
import { updateZones } from '../player/zones.js';
import { inCity } from '../world/city.js';
import { onGround } from '../world/layers.js';
import { cows, enemies } from '../world/map.js';
import { frontQuests, progress, milestoneXP } from '../player/progress.js';
import { frontAction } from '../items/forge.js';
import { toast } from './events.js';

import { tickCrimson } from '../player/abilities/hemomancer.js';
import { tickUltimate } from '../player/ultimates.js';
const RESTS = 2200;
import { keepPeace } from '../world/refuges.js';
export function update(dt) {
  for (const s of slots) syncSupport(s.avatar);
  if (NET.role === 'guest') {
    guestUpdate(dt);
    return;
  }
  updateGarrisons();
  for (const s of slots)
    asPlayer(s, () => {
      state.input = { keys: { ...s.live.keys }, holdAttack: s.live.holdAttack, aimX: s.live.aimX, aimY: s.live.aimY };
      if (s.live.aimWorld) state.input.aimWorld = { ...s.live.aimWorld };
      applyActions();
    });
  settleChestClaims();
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
  if (slots.length === 1 && state.talentsPaused) {
    tickTalentPause(dt);
    return; // the world stays paused in solo
  }
  state.time += dt;
  // Cows are neutral by default. They roam peacefully until a player attack hits one.
  for (const cow of cows)
    if (slots.some((s) => Math.abs(s.avatar.x - cow.x) < RESTS)) asPlayer(nearestAlive(cow), () => updateCow(cow, dt));
  if (!state.started || state.won) return;
  tickDay(dt);
  tickSnowstorm(dt);
  tickScenery();
  for (const s of alivePlayers()) asPlayer(s, () => tickPlayerTimers(dt));
  for (const f of fights()) {
    f.update?.(dt);
    if (f.freezes?.() || everyoneDown()) return;
  }
  for (const slot of alivePlayers())
    asPlayer(slot, () => {
      if (!pocketAt(slot.avatar.x, slot.avatar.y) && onGround(slot.avatar)) discoverRegion();
      if (Math.floor(state.time * 2) !== Math.floor((state.time - dt) * 2)) {
        tendDrops();
        const p = progress();
        for (const q of frontQuests)
          if (!p.claimed.includes(q.id) && q.value() >= q.goal) {
            const xp = milestoneXP(q);
            frontAction({ op: 'claim', id: q.id });
            toast(q.name.toUpperCase() + ' · +' + xp + ' XP · +' + q.coins + ' COINS');
          }
      }
    });
  if (!encounterActive() && ritual.awake && ritual.kills < 10 && ritual.state === 'hunting') {
    const s = pickAlive(
      (p) => nearSeal(p.avatar) && p.avatar.x < whiteBorder && onGround(p.avatar) && !inCity(p.avatar.x, p.avatar.y),
    );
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
      releaseArrow();
      tickCrimson(dt);
      tickUltimate();
    });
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
  // Creatures far away from everybody rest: the world is much larger than anybody can see.
  const awake = alivePlayers().map((s) => s.avatar),
    asleep = (o) => !awake.some((p) => Math.abs(p.x - o.x) < RESTS && Math.abs(p.y - o.y) < RESTS),
    someoneOutside = awake.some((p) => !pocketAt(p.x, p.y));
  for (const en of enemies) {
    if (en.practice) {
      en.hit = Math.max(0, en.hit - dt);
      en.slow = Math.max(0, (en.slow || 0) - dt);
      continue;
    }
    if (en.pulse || en.nextPulse || en.ai?.state === 'combat') auraStep(en);
    if (en.hp > 0 && en.stun > 0) continue;
    if (en.hp > 0 && en.ai?.state === 'idle' && en.kind !== 'soldier' && !en.everywhere && asleep(en)) continue;
    if (!someoneOutside && !pocketAt(en.x, en.y)) continue;
    const x=en.x,y=en.y;
    const fight = fightOf(en);
    if (fight) {
      if (en.hp > 0 && !everyoneDown()) {
        fight.updateMob(en, dt);
        if(en.kind==='elite'||en.kind==='brine')keepPeace(en,x,y);
      }
      continue;
    }
    if (en.kind === 'dogmonkey') {
      if (en.hp > 0 && !everyoneDown())
        asPlayer(en.pid !== undefined && !ownerOf(en).sim.dead ? ownerOf(en) : nearestAlive(en), () => updateDogmonkey(en, dt));
      continue;
    }
    asPlayer(nearestAlive(en), () => updateMob(en, dt));
    keepPeace(en,x,y,answerBreach);
  }
  tickPulses();
  // Enemy bullets hit whichever living player they touch first.
  tickEnemyShots(dt);
  if (everyoneDown()) return;
  for (const item of pickups) {
    const owner = item.pid !== undefined ? ownerOf(item) : nearestAlive(item);
    if (owner.sim.dead) {
      item.life -= dt;
      item.bob = (item.bob || 0) + dt * 5;
      continue;
    }
    asPlayer(owner, () => {
      item.life -= dt;
      item.bob = (item.bob || 0) + dt * 5;
      attractLoot(item, dt);
    });
  }
  for (let i = pickups.length - 1; i >= 0; i--) if (pickups[i].life <= 0) pickups.splice(i, 1);
  followPlayer();
}
