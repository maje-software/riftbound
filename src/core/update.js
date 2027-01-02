// The 60 Hz simulation tick: calls every system in order.
import { carryRider } from '../player/cable.js';
import { updatePatrol } from '../quests/journey.js';
import { tickFirstFlight } from '../player/firstFlight.js';
import { answerBreach } from '../encounters/muster.js';
import { tickStench } from '../enemies/stench.js';
import { auraStep, tickPulses } from '../enemies/auras.js';
import { tendDrops } from '../items/field.js';
import { tickTalentPause } from '../player/talents.js';
import { tickTowns } from '../world/towns.js';
import { tickDay } from '../world/day.js';
import { tickSnowstorm } from '../world/snowstorm.js';
import { tickScenery } from '../world/breakables.js';
import { syncSupport } from '../world/elevation.js';
import { releaseArrow } from '../player/abilities/ranger.js';
import { discardHazards, tickEnemyShots } from '../combat/hazards.js';
import { settleChestClaims } from '../world/chests.js';
import { applyActions } from './actions.js';
import { followPlayer } from './camera.js';
import { DEATH_DURATION, pocketAt, whiteBorder } from './constants.js';
import { report } from './failures.js';
import { alivePlayers, anyoneOutside, choosingHero, everyoneDown, nearestAlive, ownerOf, pickAlive } from './party.js';
import { NET } from './session.js';
import { asPlayer, frostNovaFx, pickups, player, projectiles, slots, state, worldPaused } from './state.js';
import { fightOf, fights } from '../encounters/fights.js';
import { ritual, nearSeal } from '../encounters/ritual.js';
import { encounterActive } from '../encounters/rules.js';
import { cancelBlow } from '../enemies/attacks.js';
import { updateCow } from '../enemies/cows.js';
import { dogmonkeyConfig, spawnDogmonkeyWave, updateDogmonkey } from '../enemies/dogmonkeys.js';
import { updateGarrisons } from '../enemies/garrisons.js';
import { comeBack, putHome, updatePursuer } from '../enemies/mobs.js';
import { awake, forgetAwake, lookAround, outOfSight, visitCreatures } from '../enemies/rest.js';
import { attractLoot } from '../items/loot.js';
import { guestUpdate } from '../net/guest.js';
import { updateBladeContact } from '../player/combat.js';
import { endDowned, respawnPlayer, updateDowned } from '../player/death.js';
import { updateMinions } from '../player/minions.js';
import { tickDoorway } from '../player/doorways.js';
import { holdAttack, tickPlayerTimers, updateLocalPlayer } from '../player/movement.js';
import { discoverRegion, frontQuests, progress, milestoneXP } from '../player/progress.js';
import { stepProjectiles } from '../player/spells.js';
import { updateAfflictions } from '../player/strike.js';
import { updateZones } from '../player/zones.js';
import { inCity } from '../world/city.js';
import { onGround } from '../world/layers.js';
import { cows, enemies } from '../world/map.js';
import { frontAction } from '../items/forge.js';
import { reporting, toast } from './events.js';
import { tickCrimson } from '../player/abilities/hemomancer.js';
import { tickUltimate } from '../player/ultimates.js';
import { keepPeace } from '../world/refuges.js';

export function update(dt) {
  for (const s of slots) syncSupport(s.avatar);
  if (NET.role === 'guest') return guestUpdate(dt);
  updateGarrisons();
  lookAround();
  try {
    tick(dt);
  } finally {
    forgetAwake();
  }
}
// The order counts: recorded games and the rules depend on it.
function tick(dt) {
  takeInput();
  settleChestClaims();
  // While EVERYONE is down the world is frozen (as in solo): only the death sequence goes on.
  const allDown = everyoneDown();
  if (allDown) state.time += dt;
  tickFallen(dt, allDown);
  if (allDown) return;
  if (worldPaused()) {
    tickTalentPause(dt);
    return; // the world stays paused in solo
  }
  state.time += dt;
  tickCows(dt);
  if (!state.started) return;
  tickDay(dt);
  tickTowns(dt);
  tickSnowstorm(dt);
  tickScenery();
  for (const s of alivePlayers()) asPlayer(s, () => tickPlayerTimers(dt));
  if (!tickFights(dt)) return;
  for (const s of alivePlayers())
    asPlayer(s, () => {
      if (!pocketAt(player.x, player.y) && onGround(player)) discoverRegion();
    });
  if (Math.floor(state.time * 2) !== Math.floor((state.time - dt) * 2))
    for (const s of alivePlayers()) asPlayer(s, claimMilestones);
  tickWaves(dt);
  removeFallen();
  updateZones(dt);
  updateAfflictions(dt);
  updateMinions(dt);
  for (const s of alivePlayers())
    asPlayer(s, () => {
      releaseArrow();
      tickCrimson(dt);
      tickUltimate();
      if (s.patrol) updatePatrol();
    });
  tickPlayers(dt);
  if (everyoneDown()) return;
  stepProjectiles(dt);
  discardHazards(projectiles);
  for (let i = frostNovaFx.length - 1; i >= 0; i--) {
    frostNovaFx[i].age += dt;
    if (frostNovaFx[i].age >= frostNovaFx[i].duration) frostNovaFx.splice(i, 1);
  }
  tickCreatures(dt);
  tickPulses();
  // Enemy bullets hit whichever living player they touch first.
  tickEnemyShots(dt);
  if (everyoneDown()) return;
  tickPickups(dt);
  followPlayer();
}
function takeInput() {
  for (const s of slots)
    asPlayer(s, () => {
      state.input = { keys: { ...s.live.keys }, holdAttack: s.live.holdAttack, aimX: s.live.aimX, aimY: s.live.aimY };
      if (s.live.forwardAttack) state.input.forwardAttack = true;
      if (s.live.aimWorld) state.input.aimWorld = { ...s.live.aimWorld };
      applyActions();
    });
}
function tickFallen(dt, allDown) {
  // Whoever fell last ends in a wipe. If that player has left, one of those who wait for help takes over.
  if (allDown && slots.every((s) => s.sim.downed || choosingHero(s))) asPlayer(slots[0], endDowned);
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
}
// Cows are neutral by default. They roam peacefully until a player attack hits one.
function tickCows(dt) {
  for (const cow of cows) if (!outOfSight(cow)) asPlayer(nearestAlive(cow), () => updateCow(cow, dt));
}
// In the order of the list in encounters/fights.js. A fight that stops the world (its entrance scene), or the fall of the
// last player, ends the tick, also for the fights further down. A fight that fails must not stop the others.
function tickFights(dt) {
  for (const f of fights()) {
    try {
      if (f.update) reporting(f, null, () => f.update(dt));
    } catch (error) {
      report('fight ' + f.id, error);
    }
    if (f.freezes?.() || everyoneDown()) return false;
  }
  return true;
}
// Twice a second: forgotten loot and finished milestones.
function claimMilestones() {
  tendDrops();
  const p = progress();
  for (const q of frontQuests) {
    if (p.claimed.includes(q.id) || q.value() < q.goal) continue;
    const xp = milestoneXP(q);
    frontAction({ op: 'claim', id: q.id });
    toast(q.name.toUpperCase() + ' · +' + xp + ' XP · +' + q.coins + ' GOLD');
  }
}
// The hounds of the violet seal.
function tickWaves(dt) {
  if (!ritual.awake || ritual.kills >= 10 || ritual.state !== 'hunting' || encounterActive()) return;
  const s = pickAlive(
    (p) => nearSeal(p.avatar) && p.avatar.x < whiteBorder && onGround(p.avatar) && !inCity(p.avatar.x, p.avatar.y),
  );
  if (!s) return;
  state.dogmonkeyWaveIn -= dt;
  if (state.dogmonkeyWaveIn > 0) return;
  state.dogmonkeyWaveIn += dogmonkeyConfig.interval;
  asPlayer(s, spawnDogmonkeyWave);
}
// Ordinary creatures come back by themselves (enemies/mobs.js). Whatever belongs to a fight goes for good, unless the fight
// says otherwise (returns).
const gone = (e) => e.hp <= 0 && (e.kind === 'dogmonkey' || (fightOf(e) && !(e.respawn > 0)));
function removeFallen() {
  if (!awake().some(gone)) return;
  for (let i = enemies.length - 1; i >= 0; i--) if (gone(enemies[i])) enemies.splice(i, 1);
}
function tickPlayers(dt) {
  for (const s of alivePlayers())
    asPlayer(s, () => {
      if (player.cable) return carryRider();
      if (s.remote) holdAttack();
      else updateLocalPlayer(dt);
      tickFirstFlight(dt);
    });
  for (const s of alivePlayers()) asPlayer(s, () => updateBladeContact(dt));
  for (const s of alivePlayers()) asPlayer(s, tickDoorway);
}
// Creatures far away from everybody rest: the world is much larger than anybody can see. One that fails stands still.
function tickCreatures(dt) {
  const someoneOutside = anyoneOutside();
  visitCreatures((en) => {
    try {
      tickCreature(en, dt, someoneOutside);
    } catch (error) {
      report('creature ' + (en.name || en.kind), error);
    }
  });
}
function tickCreature(en, dt, someoneOutside) {
  if (en.practice) return;
  if (en.sami) tickStench(en, dt);
  if (en.pulse || en.nextPulse || en.ai?.state === 'combat') auraStep(en);
  if (en.hp > 0 && en.stun > 0) return cancelBlow(en);
  if (!someoneOutside && !pocketAt(en.x, en.y)) return;
  const { x, y } = en,
    fight = fightOf(en);
  if (fight) {
    if (!(en.hp > 0)) return comeBack(en, dt);
    if (everyoneDown()) return;
    reporting(fight, en, () => fight.updateMob(en, dt));
    if (en.kind === 'elite' || en.kind === 'brine') keepPeace(en, x, y);
  } else if (en.kind === 'dogmonkey') {
    if (!(en.hp > 0) || everyoneDown()) return;
    const target = en.pid !== undefined && ownerOf(en);
    asPlayer(target && !target.sim.dead ? target : nearestAlive(en), () => updateDogmonkey(en, dt));
  } else if (en.hp > 0 && en.ai?.state === 'return' && outOfSight(en)) {
    putHome(en); // nobody sees how it gets there; some never would, with a river in between
  } else {
    updatePursuer(en, dt);
    keepPeace(en, x, y, answerBreach);
  }
}
function tickPickups(dt) {
  for (const item of pickups) {
    const owner = item.pid !== undefined ? ownerOf(item) : nearestAlive(item);
    // Personal drops keep their normal lifetime while their owner is down or disconnected.
    item.life -= dt;
    item.bob = (item.bob || 0) + dt * 5;
    if (owner && !owner.sim.dead) asPlayer(owner, () => attractLoot(item, dt));
  }
  for (let i = pickups.length - 1; i >= 0; i--) if (pickups[i].life <= 0) pickups.splice(i, 1);
}
