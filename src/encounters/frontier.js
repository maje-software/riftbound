// Expeditions at the three frontier sites, their waves and rewards.
import { discoverStone } from './firstJourney.js';
import { waystoneCompass } from '../items/prizes.js';
import { fieldHealth } from '../enemies/health.js';
import { awardTreasure, grantPattern, dropRelic, equipmentBases } from '../items/gear.js';
import { canReach, spaceDistance } from '../combat/altitude.js';
import { advanceMark, enemyShot, hitOnce, spawnHazard } from '../combat/hazards.js';
import { far } from '../core/constants.js';
import { announce, burst, fightSfx, toast } from '../core/events.js';
import { around, asNearest, forEachHittable, forEachParticipant, nearestAlive, partyScale } from '../core/party.js';
import { simRng } from '../core/seed.js';
import { asPlayer, enemyShots, player, state } from '../core/state.js';
import { encounterActive, fightBusyToast } from './rules.js';
import { grantCurrency, spawnLoot } from '../items/loot.js';
import { hurtPlayer } from '../player/damage.js';
import { killXp, progress } from '../player/progress.js';
import { moveEntity } from '../world/collision.js';
import { enemies } from '../world/map.js';
import { safeTravel, waypoints } from '../world/waypoints.js';
import { didDeed } from '../quests/journey.js';

// ---- Shattered Frontiers: shared host simulation, private player progression ----
export const frontierSites = [
  {
    id: 'spore',
    x: far(14150),
    y: far(3200),
    name: 'The Lantern Cathedral',
    color: '#61f3b5',
    title: 'Sporefall',
    mob: 'Mycelial Wraith',
    hp: 84,
    damage: 15,
    speed: 112,
    material: 'hide',
  },
  {
    id: 'glass',
    x: far(16800),
    y: far(5350),
    name: 'The Mirror of Noon',
    color: '#ffca80',
    title: 'Prism Storm',
    mob: 'Glass Seraph',
    hp: 110,
    damage: 20,
    speed: 95,
    material: 'frostCrystal',
  },
  {
    id: 'cinder',
    x: far(4250),
    y: far(7600),
    name: 'The Furnace Crown',
    color: '#ff764d',
    title: 'The Ashen Hunt',
    mob: 'Cinder Revenant',
    hp: 130,
    damage: 23,
    speed: 125,
    material: 'bone',
  },
];
export const frontierEncounter = {
  active: false,
  site: null,
  wave: 0,
  mode: 'rest',
  timer: 0,
  hazardIn: 6,
};
export const frontierHazards = [];
const siteOf = (id) => frontierSites.find((s) => s.id === id);
// The blows, and so the warnings that show them (frontierFoes.draw.js, frontier.draw.js).
export const WINDUP = 0.65, // seconds
  FAN = 0.22, // the angle between the three bolts of a seraph
  reachOf = (site) => (site === 'cinder' ? 110 : 68), // of all the others
  RUPTURE = { warns: 1.1, lasts: 0.5 }; // seconds
export const waystoneNear = () => waypoints.find((w) => Math.hypot(w.x - player.x, w.y - player.y) < 58);
export const attuned = (w) => progress().waypoints.includes(w.id);
export function attune(w) {
  if (attuned(w)) return;
  progress().waypoints.push(w.id);
  discoverStone(w);
  if (progress().roadCharm) return toast('WAYPOINT ATTUNED · ' + w.name);
  progress().roadCharm = true;
  grantPattern(waystoneCompass, 'Common');
  toast('ATTUNED · ' + w.name + ' · WAYSTONE COMPASS IN YOUR BAG');
}
export const sealNear = () => frontierSites.find((s) => Math.hypot(s.x - player.x, s.y - player.y) < 85);
export function openSeal(site) {
  if (encounterActive()) return fightBusyToast();
  if (!safeTravel()) return toast('CREATURES ARE TOO CLOSE');
  Object.assign(frontierEncounter, { active: true, site: site.id, wave: 0, mode: 'rest', timer: 2, hazardIn: 6 });
  announce(site.title.toUpperCase() + ' · THE SEAL OPENS');
  fightSfx('wave');
}
function resetFrontierEvent() {
  Object.assign(frontierEncounter, { active: false, site: null, wave: 0, mode: 'rest' });
  frontierHazards.length = 0;
  for (let i = enemies.length - 1; i >= 0; i--) if (enemies[i].frontierMob && !enemies[i].wild) enemies.splice(i, 1);
  for (let i = enemyShots.length - 1; i >= 0; i--) if (enemyShots[i].frontierShot) enemyShots.splice(i, 1);
}
function frontierKill(e) {
  Object.assign(e, { windup: 0, attackIn: 1.6, arrival: 1.6 }); // for a wild one that comes back
  killXp(e, e.xpReward || 2);
  spawnLoot(e);
  if (e.wild) awardTreasure('wild' + e.site, e);
}
export function newFrontMob(s, x, y, hp, extra = {}) {
  return {
    kind: 'frontier_' + s.id,
    frontierMob: true,
    site: s.id,
    x,
    y,
    hp,
    max: hp,
    r: 22,
    speed: s.speed,
    damage: s.damage,
    xpReward: 3,
    arrival: 1.6,
    attackIn: 1.6,
    windup: 0,
    hit: 0,
    slow: 0,
    seed: 0,
    ai: { state: 'combat', returnX: x, returnY: y },
    ...extra,
  };
}
function spawnFrontierWave(f, s) {
  f.wave++;
  f.mode = 'fight';
  const n = 4 + f.wave * 2,
    scale = Math.max(1, 1 + (player.level - 1) * 0.065) * (1 + (f.wave - 1) * 0.42) * partyScale(s);
  for (let i = 0; i < n; i++) {
    const a = (i * 6.283) / n + simRng() * 0.3,
      r = 270 + simRng() * 95;
    enemies.push(
      newFrontMob(s, s.x + Math.cos(a) * r, s.y + Math.sin(a) * r, Math.round(fieldHealth(s.hp) * scale), {
        r: 20 + (i % 3) * 3,
        speed: s.speed * (1 + f.wave * 0.05),
        damage: Math.round(s.damage * (1 + (player.level - 1) * 0.025)),
        xpReward: 2 + f.wave,
        seed: a,
      }),
    );
  }
  announce(s.title.toUpperCase() + ' · WAVE ' + f.wave + '/3');
  fightSfx('wave');
}
// Has a seraph a clear line? The ground in between is looked at four times a second.
const lines = new WeakMap();
function clearLine(e) {
  let line = lines.get(e);
  if (!line) lines.set(e, (line = { clear: false, until: -1 }));
  if (state.time >= line.until || state.time < line.until - 0.25) {
    line.clear = canReach(e, player, 'shot');
    line.until = state.time + 0.25;
  }
  return line.clear;
}
function goHome(e, d, dt) {
  Object.assign(e, { windup: 0, attackIn: 1.6 });
  e.ai.state = 'idle';
  const hx = e.homeX - e.x,
    hy = e.homeY - e.y,
    hd = Math.hypot(hx, hy);
  if (hd > 8 && d < 1600) moveEntity(e, (hx / hd) * e.speed * dt, (hy / hd) * e.speed * dt);
}
function strike(e, s, d) {
  e.attackIn = 1.6;
  burst(e.x, e.y, s.color, 8);
  if (s.id !== 'glass') {
    if (d < reachOf(s.id) && player.inv <= 0 && canReach(e, player, 'melee')) hurtPlayer(e.damage, 0.64, 8, s.mob);
    return;
  }
  for (let j = -1; j <= 1 && enemyShots.length < 150; j++) {
    const a = e.aim + j * FAN,
      shot = { vx: Math.cos(a) * 280, vy: Math.sin(a) * 280, life: 2.2, r: 8, damage: e.damage, frontierShot: true };
    enemyShots.push(enemyShot({ x: e.x, y: e.y, ...shot }, e, player));
  }
}
function updateFrontierMob(e, dt) {
  const s = siteOf(e.site),
    d = spaceDistance(e, player) || 1,
    hidden = player.stealthUntil > state.time,
    ranged = e.site === 'glass';
  e.arrival = Math.max(0, e.arrival - dt);
  if (e.wild && (d > 500 || hidden)) return goHome(e, d, dt);
  e.ai.state = 'combat';
  if (hidden) e.windup = 0; // the blow has lost its target
  if (hidden || e.arrival > 0) return;
  e.attackIn -= dt;
  if (e.windup > 0) {
    e.windup = Math.max(0, e.windup - dt);
    if (!e.windup) strike(e, s, d);
    return;
  }
  const a = Math.atan2(player.y - e.y, player.x - e.x),
    firingLane = ranged && (d > 520 || clearLine(e)),
    desired = firingLane ? 240 : 48,
    step = e.speed * dt * (e.slow > 0 ? 0.48 : 1) * (d < desired && firingLane ? -0.65 : 1);
  if (d > desired || (firingLane && d < 175)) {
    const ang = a + Math.sin(state.time * 2 + e.seed) * 0.23;
    moveEntity(e, Math.cos(ang) * step, Math.sin(ang) * step);
  }
  if (e.attackIn <= 0 && (!ranged || firingLane) && d < (ranged ? 520 : reachOf(e.site) - 5)) {
    e.windup = WINDUP;
    e.aim = a;
  }
}
function tickFrontierHazards(dt) {
  for (let i = frontierHazards.length - 1; i >= 0; i--) {
    const h = frontierHazards[i];
    advanceMark(h, dt);
    if (h.age >= RUPTURE.warns + RUPTURE.lasts) frontierHazards.splice(i, 1);
    else if (h.age >= RUPTURE.warns)
      forEachHittable(() => {
        if (
          player.inv <= 0 &&
          Math.hypot(player.x - h.x, player.y - h.y) < h.r + player.r &&
          canReach(h, player, 'area') &&
          hitOnce(h)
        )
          hurtPlayer(h.damage, 0.65, 10, 'FRONTIER RUPTURE');
      });
  }
}
function updateFrontiers(dt) {
  const f = frontierEncounter;
  if (!f.active) return;
  const s = siteOf(f.site),
    slot = nearestAlive(s);
  if (!slot || Math.hypot(slot.avatar.x - s.x, slot.avatar.y - s.y) > 600 || encounterActive('frontier')) {
    announce(s.title.toUpperCase() + ' · EXPEDITION ABANDONED');
    resetFrontierEvent();
    return;
  }
  asPlayer(slot, () => {
    if (f.mode === 'rest') {
      if ((f.timer -= dt) <= 0) spawnFrontierWave(f, s);
    } else {
      if ((f.hazardIn -= dt) <= 0) {
        f.hazardIn = 5 + simRng() * 3;
        for (let i = 0; i < 3; i++) {
          const a = simRng() * 6.283,
            r = i * 85;
          frontierHazards.push(
            spawnHazard({
              x: player.x + Math.cos(a) * r,
              y: player.y + Math.sin(a) * r,
              r: s.id === 'cinder' ? 85 : 60,
              age: 0,
              color: s.color,
              damage: s.damage + 5,
            }),
          );
        }
      }
      if (!enemies.some((e) => e.frontierMob && !e.wild && e.hp > 0)) {
        if (f.wave >= 3) {
          forEachParticipant(s, () => {
            progress().events[s.id]++;
            awardTreasure(s.id, s);
            didDeed(s.id);
            killXp(player, 20);
            grantCurrency('coin', 16);
            grantCurrency(s.material, 5);
            dropRelic(s, equipmentBases[Math.floor(simRng() * equipmentBases.length)], 'Rare');
            toast(s.title.toUpperCase() + ' · EXPEDITION COMPLETE');
          });
          resetFrontierEvent();
        } else {
          f.mode = 'rest';
          f.timer = 4;
          frontierHazards.length = 0;
        }
      }
    }
  });
  tickFrontierHazards(dt);
}

export const frontierFight = {
  id: 'frontier',
  busy: () => frontierEncounter.active,
  joins: around(() => siteOf(frontierEncounter.site)),
  loud: () => frontierEncounter.mode === 'fight',
  reset: resetFrontierEvent,
  update: updateFrontiers,
  owns: (e) => !!e.frontierMob,
  updateMob: asNearest((e, dt) => {
    if (!e.wild || Math.hypot(e.x - player.x, e.y - player.y) < 1650) updateFrontierMob(e, dt); // far wildlife rests
  }),
  kill: frontierKill,
  returns: (e) => (e.wild ? 45 : 0),
  state: frontierEncounter,
  hazards: () => [['F', frontierHazards]],
  guestTick: tickFrontierHazards,
};
