// The Black Death: endless arena waves.
import { canReach, spaceDistance } from '../combat/altitude.js';
import { awardChoice } from './boons.js';
import { enemyShot } from '../combat/hazards.js';
import { burst, gameSfx, shakeAtLeast, toast } from '../core/events.js';
import { asNearest, forEachParticipant, nearestAlive, partyScale } from '../core/party.js';
import { simRng } from '../core/seed.js';
import { asPlayer, enemyShots, player, state } from '../core/state.js';
import { blood, bloodHurt } from './blood.js';
import { encounterActive } from './rules.js';
import { addRelic, equipmentBases } from '../items/gear.js';
import { grantCurrency, spawnLoot } from '../items/loot.js';
import { gainXp, killXp, progress } from '../player/progress.js';
import { arena, enemies } from '../world/map.js';

// An endless trial; no concurrent world-boss activation, no infinite entity accumulation.
export const arenaTypes = [
  { kind: 'Grave Hound', color: '#b5a6ff', hp: 36, speed: 142, r: 16, dmg: 9 },
  { kind: 'Veil Weaver', color: '#92c5e0', hp: 46, speed: 92, r: 19, dmg: 11 },
  { kind: 'Hollow Reaper', color: '#dc83e7', hp: 68, speed: 112, r: 22, dmg: 15 },
  { kind: 'Obsidian Colossus', color: '#e5c280', hp: 130, speed: 70, r: 29, dmg: 23 },
];
export function startArena() {
  if (encounterActive()) {
    toast('FINISH THE ACTIVE BOSS ENCOUNTER FIRST');
    return;
  }
  arena.run++;
  arena.wave = 0;
  arena.state = 'rest';
  arena.wait = 1.5;
  toast('THE BLACK DEATH · THE VEIL OPENS');
  gameSfx('wave');
}
function arenaSpawn() {
  arena.wave++;
  arena.state = 'fighting';
  const w = arena.wave,
    n = Math.min(24, 3 + w * 2),
    scale = (1 + 0.23 * (w - 1) + 0.015 * (w - 1) ** 2) * partyScale(arena);
  for (let i = 0; i < n; i++) {
    const type = w % 5 === 0 && i === n - 1 ? 3 : i === 0 ? 0 : w >= 3 && i % 5 === 0 ? 2 : i % 3 === 0 ? 1 : 0,
      a = (i * 6.283) / n + simRng() * 0.25,
      r = 370 + simRng() * 105,
      t = arenaTypes[type],
      hp = Math.round(t.hp * scale);
    enemies.push({
      kind: 'arena' + type,
      arenaMob: true,
      arenaRun: arena.run,
      arenaType: type,
      x: arena.x + Math.cos(a) * r,
      y: arena.y + Math.sin(a) * r,
      hp,
      max: hp,
      r: t.r,
      hit: 0,
      slow: 0,
      seed: a,
      arrival: 1.4,
      attackIn: 1.1 + simRng(),
      windup: 0,
      damage: Math.round(t.dmg * (1 + 0.085 * (w - 1))),
      speed: t.speed * Math.min(1.65, 1 + 0.025 * (w - 1)),
      xpReward: w + (type === 3 ? 3 : 0),
      ai: { state: 'combat' },
    });
  }
  toast('BLACK DEATH · WAVE ' + w);
  gameSfx('wave');
  shakeAtLeast(6);
}
export function arenaKill(e) {
  killXp(e, e.xpReward);
  spawnLoot(e);
  burst(e.x, e.y, arenaTypes[e.arenaType].color, 9);
  gameSfx('kill');
}
export function clearArena() {
  for (let i = enemies.length - 1; i >= 0; i--) if (enemies[i].arenaMob) enemies.splice(i, 1);
  for (let i = enemyShots.length - 1; i >= 0; i--) if (enemyShots[i].arenaShot) enemyShots.splice(i, 1);
}
export function updateArena(dt) {
  if (arena.state === 'idle') return;
  if (Math.hypot(player.x - arena.x, player.y - arena.y) > arena.r + 50) {
    clearArena();
    arena.state = 'idle';
    toast('ARENA ABANDONED · BEST WAVE ' + arena.best);
    return;
  }
  if (arena.state === 'rest') {
    arena.wait -= dt;
    if (arena.wait <= 0) arenaSpawn();
    return;
  }
  if (!enemies.some((e) => e.arenaMob && e.hp > 0)) {
    arena.best = Math.max(arena.best, arena.wave);
    arena.state = 'rest';
    arena.wait = 5;
    for (let i = enemyShots.length - 1; i >= 0; i--) if (enemyShots[i].arenaShot) enemyShots.splice(i, 1);
    forEachParticipant(arena, () => {
      awardChoice();
      progress().arenaBest = Math.max(progress().arenaBest, arena.best);
      grantCurrency('coin', Math.min(30, 2 + arena.wave));
      grantCurrency(
        arena.wave % 3 === 0 ? 'frostCrystal' : arena.wave % 2 === 0 ? 'bone' : 'hide',
        1 + Math.floor(arena.wave / 5),
      );
      gainXp(arena.wave * 2);
      player.hp = Math.min(player.max, player.hp + Math.ceil(player.max * 0.12));
      player.energy = Math.min(100, player.energy + 25);
      if (arena.wave % 5 === 0) {
        const rarity = arena.wave % 30 === 0 ? 'Epic' : arena.wave % 10 === 0 ? 'Rare' : 'Common';
        addRelic(equipmentBases[Math.floor(simRng() * equipmentBases.length)], rarity);
      }
    });
    toast('WAVE ' + arena.wave + ' CLEARED · REWARDS CLAIMED');
    gameSfx('victory');
  }
}
export function updateArenaMob(e, dt) {
  e.hit = Math.max(0, e.hit - dt);
  e.slow = Math.max(0, e.slow - dt);
  if (e.arrival > 0) {
    e.arrival = Math.max(0, e.arrival - dt);
    return;
  }
  const dx = player.x - e.x,
    dy = player.y - e.y,
    d = spaceDistance(e, player) || 1,
    a = Math.atan2(dy, dx),
    type = e.arenaType,
    s = e.speed * (e.slow > 0 ? 0.48 : 1);
  e.face = a;
  e.attackIn -= dt;
  if (e.windup > 0) {
    e.windup = Math.max(0, e.windup - dt);
    if (e.windup === 0) {
      if (type === 1) {
        if (enemyShots.length < 145) {
          const dir = e.aim;
          for (let j = -1; j <= 1; j++) {
            const q = dir + j * 0.2;
            enemyShots.push(
              enemyShot(
                {
                  x: e.x,
                  y: e.y,
                  vx: Math.cos(q) * 245,
                  vy: Math.sin(q) * 245,
                  r: 7,
                  life: 2.5,
                  damage: e.damage,
                  arenaShot: true,
                },
                e,
                player,
              ),
            );
          }
        }
      } else if (d < (type === 3 ? 112 : e.r + player.r + 20) && canReach(e, player, type === 3 ? 'area' : 'melee')) {
        bloodHurt(e.damage, 'BLACK DEATH · ' + arenaTypes[type].kind.toUpperCase());
      }
      if (type === 3) {
        burst(e.x, e.y, '#b490da', 12);
        shakeAtLeast(8);
      }
      e.attackIn = type === 3 ? 2.5 : 1.25;
    }
    return;
  }
  const desired = type === 1 ? 230 : e.r + player.r + 8;
  let move = d > desired ? 1 : type === 1 && d < 160 ? -1 : 0;
  if (move) {
    const angle = a + (type === 0 ? Math.sin(state.time * 4 + e.seed) * 0.16 : 0);
    e.x += Math.cos(angle) * s * dt * move;
    e.y += Math.sin(angle) * s * dt * move;
  } // soft separation, bounded by wave cap
  for (const o of enemies) {
    if (o === e || !o.arenaMob || o.hp <= 0) continue;
    const xx = e.x - o.x,
      yy = e.y - o.y,
      dd = Math.hypot(xx, yy),
      rr = (e.r + o.r) * 0.75;
    if (dd > 0 && dd < rr) {
      e.x += (xx / dd) * (rr - dd) * dt * 3;
      e.y += (yy / dd) * (rr - dd) * dt * 3;
    }
  }
  if (e.attackIn <= 0 && d < (type === 1 ? 460 : type === 3 ? 108 : e.r + player.r + 16)) {
    e.windup = type === 3 ? 0.75 : type === 1 ? 0.45 : 0.24;
    e.aim = Math.atan2(player.y + blood.vy * 0.35 - e.y, player.x + blood.vx * 0.35 - e.x);
  }
}

export const arenaFight = {
  id: 'arena',
  busy: () => arena.state !== 'idle',
  reset() {
    if (!arenaFight.busy()) return;
    clearArena();
    arena.state = 'idle';
    arena.wave = 0;
  },
  update: (dt) => asPlayer(nearestAlive(arena), () => updateArena(dt)),
  owns: (e) => !!e.arenaMob,
  updateMob: asNearest(updateArenaMob),
  kill: arenaKill,
  state: arena,
  hint: () =>
    Math.hypot(player.x - arena.x, player.y - arena.y) < 90 && arena.state === 'idle' ? 'E · BEGIN THE BLACK DEATH' : '',
  start: startArena,
  marks: () => [[arena.x, arena.y, '#aa80ff', 4]],
};
