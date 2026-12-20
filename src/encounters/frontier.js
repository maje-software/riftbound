// Expeditions at the three frontier sites, and Starfall.
import { grantPattern } from '../items/gear.js';
import { canReach, spaceDistance } from '../combat/altitude.js';
import { isTrial } from '../world/elevation.js';
import { enemyShot, hitOnce, spawnHazard } from '../combat/hazards.js';
import { far, pocketAt, world } from '../core/constants.js';
import { burst, gameSfx, toast } from '../core/events.js';
import { clamp } from '../core/math.js';
import { asNearest, forEachHittable, forEachParticipant, nearestAlive, partyScale, pickAlive } from '../core/party.js';
import { simRng } from '../core/seed.js';
import { asPlayer, enemyShots, player, state } from '../core/state.js';
import { encounterActive } from './rules.js';
import { addRelic, equipmentBases } from '../items/gear.js';
import { grantCurrency, spawnLoot } from '../items/loot.js';
import { hurtPlayer } from '../player/damage.js';
import { gainXp, killXp, progress } from '../player/progress.js';
import { collides, moveEntity } from '../world/collision.js';
import { discoveryInteract } from '../world/discoveries.js';
import { onGround } from '../world/layers.js';
import { enemies } from '../world/map.js';
import { regionAt } from '../world/regions.js';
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
  kills: 0,
  hazardIn: 6,
  starfall: null,
  starfallIn: 85,
};
export const frontierHazards = [];
export function frontierInteract() {
  if (discoveryInteract()) return true;
  const f = frontierEncounter,
    r = f.starfall;
  if (r) {
    const part = r.fragments.find((x) => !x.got && Math.hypot(x.x - player.x, x.y - player.y) < 65);
    if (part) {
      part.got = true;
      burst(part.x, part.y, '#bde6ff', 12);
      if (r.fragments.every((x) => x.got)) {
        forEachParticipant(part, () => {
          progress().starfalls++;
          didDeed('starfall');
          grantCurrency('coin', 8);
          grantCurrency('frostCrystal', 2);
          gainXp(9);
        });
        f.starfall = null;
        f.starfallIn = 95 + simRng() * 70;
        toast('STARFALL COMPLETE');
      } else toast('STARFALL FRAGMENT CLAIMED');
      return true;
    }
  }
  const w = waypoints.find((w) => Math.hypot(w.x - player.x, w.y - player.y) < 58 && !progress().waypoints.includes(w.id));
  if (w) {
    progress().waypoints.push(w.id);
    if (!progress().roadCharm) {
      progress().roadCharm = true;
      grantPattern({ name:'Waystone Compass', icon:'✥', equipSlot:'trinket', stats:{haste:2,vitality:4},
        lore:'Its needle points to the first fire you remember.' }, 'Common');
      toast('ATTUNED · ' + w.name + ' · WAYSTONE COMPASS IN YOUR BAG');
    } else toast('WAYPOINT ATTUNED · ' + w.name);
    return true;
  }
  const site = frontierSites.find((s) => Math.hypot(s.x - player.x, s.y - player.y) < 85);
  if (site) {
    if (!safeTravel()) {
      toast('FINISH THE ACTIVE ENCOUNTER FIRST');
      return true;
    }
    Object.assign(f, { active: true, site: site.id, wave: 0, mode: 'rest', timer: 2, kills: 0, hazardIn: 6 });
    toast(site.title.toUpperCase() + ' · THE SEAL OPENS');
    gameSfx('wave');
    return true;
  }
  return false;
}
export function resetFrontierEvent() {
  Object.assign(frontierEncounter, { active: false, site: null, wave: 0, mode: 'rest', starfall: null, starfallIn: 85 });
  frontierHazards.length = 0;
  for (let i = enemies.length - 1; i >= 0; i--) if (enemies[i].frontierMob && !enemies[i].wild) enemies.splice(i, 1);
  for (let i = enemyShots.length - 1; i >= 0; i--) if (enemyShots[i].frontierShot) enemyShots.splice(i, 1);
}
export function frontierKill(e) {
  killXp(e, e.xpReward || 2);
  spawnLoot(e);
  if (!e.wild) frontierEncounter.kills++;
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
      newFrontMob(s, s.x + Math.cos(a) * r, s.y + Math.sin(a) * r, Math.round(s.hp * scale), {
        r: 20 + (i % 3) * 3,
        speed: s.speed * (1 + f.wave * 0.05),
        damage: Math.round(s.damage * (1 + (player.level - 1) * 0.025)),
        xpReward: 2 + f.wave,
        seed: a,
      }),
    );
  }
  toast(s.title.toUpperCase() + ' · WAVE ' + f.wave + '/3');
  gameSfx('wave');
}
export function updateFrontierMob(e, dt) {
  const s = frontierSites.find((s) => s.id === e.site),
    dx = player.x - e.x,
    dy = player.y - e.y,
    d = spaceDistance(e, player) || 1,
    a = Math.atan2(dy, dx),
    ranged = e.site === 'glass';
  if (e.wild && d > 500) {
    e.ai.state = 'idle';
    const hx = e.homeX - e.x,
      hy = e.homeY - e.y,
      hd = Math.hypot(hx, hy);
    if (hd > 8 && d < 1600) moveEntity(e, (hx / hd) * e.speed * dt, (hy / hd) * e.speed * dt);
    return;
  }
  e.ai.state = 'combat';
  e.hit = Math.max(0, e.hit - dt);
  e.slow = Math.max(0, e.slow - dt);
  e.arrival = Math.max(0, e.arrival - dt);
  if (e.arrival > 0) return;
  e.attackIn -= dt;
  if (e.windup > 0) {
    e.windup = Math.max(0, e.windup - dt);
    if (!e.windup) {
      if (ranged) {
        for (let j = -1; j <= 1; j++) {
          const t = e.aim + j * 0.22;
          if (enemyShots.length < 150)
            enemyShots.push(
              enemyShot(
                {
                  x: e.x,
                  y: e.y,
                  vx: Math.cos(t) * 280,
                  vy: Math.sin(t) * 280,
                  life: 2.2,
                  r: 8,
                  damage: e.damage,
                  frontierShot: true,
                },
                e,
                player,
              ),
            );
        }
      } else if (d < (e.site === 'cinder' ? 110 : 68) && player.inv <= 0 && canReach(e, player, 'melee'))
        hurtPlayer(e.damage, 0.64, 8, s.mob);
      e.attackIn = 1.6;
      burst(e.x, e.y, s.color, 8);
    }
    return;
  }
  const firingLane = ranged && (d > 520 || canReach(e, player, 'shot')),
    desired = firingLane ? 240 : 48,
    step = e.speed * dt * (e.slow > 0 ? 0.48 : 1) * (d < desired && firingLane ? -0.65 : 1);
  if (d > desired || (firingLane && d < 175)) {
    const ang = a + Math.sin(state.time * 2 + e.seed) * 0.23;
    moveEntity(e, Math.cos(ang) * step, Math.sin(ang) * step);
  }
  if (e.attackIn <= 0 && (!ranged || firingLane) && d < (ranged ? 520 : e.site === 'cinder' ? 104 : 65)) {
    e.windup = 0.65;
    e.aim = a;
  }
}
export function tickFrontierHazards(dt) {
  for (let i = frontierHazards.length - 1; i >= 0; i--) {
    const h = frontierHazards[i];
    h.age += dt;
    if (h.age >= 1.1 && h.age < 1.6) {
      forEachHittable(() => {
        if (
          player.inv <= 0 &&
          Math.hypot(player.x - h.x, player.y - h.y) < h.r + player.r &&
          canReach(h, player, 'area') &&
          hitOnce(h)
        )
          hurtPlayer(h.damage, 0.65, 10, 'FRONTIER RUPTURE');
      });
      h.hit = true;
    }
    if (h.age >= 1.6) frontierHazards.splice(i, 1);
  }
}
export function updateFrontiers(dt) {
  const f = frontierEncounter;
  if (f.starfall) {
    f.starfall.left -= dt;
    if (f.starfall.left <= 0) {
      f.starfall = null;
      f.starfallIn = 75 + simRng() * 65;
    }
  } else if (!encounterActive() && (f.starfallIn -= dt) <= 0) {
    // Keep the level-ground collection event clear of the two-storey crossing.
    const slot = pickAlive((s) => onGround(s.avatar) && !pocketAt(s.avatar.x, s.avatar.y) && !isTrial(s.avatar.x, s.avatar.y));
    if (slot)
      asPlayer(slot, () => {
        const fragments = [],
          r = regionAt(player.x, player.y).id;
        for (let i = 0; i < 3; i++)
          for (let j = 0; j < 30; j++) {
            const a = simRng() * 6.283,
              rad = 130 + simRng() * 370,
              x = clamp(player.x + Math.cos(a) * rad, 50, world.w - 50),
              y = clamp(player.y + Math.sin(a) * rad, 50, world.h - 50);
            if (
              isTrial(x, y) ||
              regionAt(x, y).id !== r ||
              collides(x, y, 28) ||
              fragments.some((p) => Math.hypot(p.x - x, p.y - y) < 125)
            )
              continue;
            fragments.push({ x, y, got: false });
            break;
          }
        if (fragments.length === 3) {
          f.starfall = { left: 50, fragments };
          toast('STARFALL · THREE FRAGMENTS HAVE LANDED NEARBY');
        } else f.starfallIn = 25;
      });
  }
  if (!f.active) return;
  const s = frontierSites.find((s) => s.id === f.site),
    slot = nearestAlive(s);
  if (!slot || Math.hypot(slot.avatar.x - s.x, slot.avatar.y - s.y) > 600 || encounterActive('frontier')) {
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
              hit: false,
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
            didDeed(s.id);
            gainXp(20);
            grantCurrency('coin', 16);
            grantCurrency(s.material, 5);
            addRelic(equipmentBases[Math.floor(simRng() * equipmentBases.length)], 'Rare');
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
  reset: resetFrontierEvent,
  update: updateFrontiers,
  owns: (e) => !!e.frontierMob,
  updateMob: asNearest((e, dt) => {
    if (!e.wild || Math.hypot(e.x - player.x, e.y - player.y) < 1650) updateFrontierMob(e, dt); // far wildlife rests
  }),
  kill: frontierKill,
  state: frontierEncounter,
  hazards: () => [['F', frontierHazards]],
  guestTick: tickFrontierHazards,
};
