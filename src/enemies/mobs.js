// Regular enemies: aggro, leash, steering, shooting.
import { resetDuty, updateDuty } from './tactics.js';
import { refugeAt } from '../world/refuges.js';
import { isNight } from '../world/day.js';
import { pocketAt } from '../core/constants.js';
import { emit, burst } from '../core/events.js';
import { canReach, spaceDistance } from '../combat/altitude.js';
import { isTrial, setSupport, stepSupport } from '../world/elevation.js';
import { depth } from '../world/umbrage.js';
import { regionAt } from '../world/regions.js';
import { districtAt } from '../world/relief.js';
import { enemyShot } from '../combat/hazards.js';
import { enemyShots, player, state } from '../core/state.js';
import { hurtPlayer } from '../player/damage.js';
import { unreachable } from '../player/flight.js';
import { harbourGround } from '../world/harbours.js';
import { inCity } from '../world/city.js';
import { moveEntity, tryMove } from '../world/collision.js';
import { onGround } from '../world/layers.js';
import { wayTo } from '../world/rivers.js';
import { campfire } from '../world/emberwatch.js';

export function steerMob(e, dx, dy) {
  const x = e.x,
    y = e.y;
  moveEntity(e, dx, dy);
  if (Math.hypot(e.x - x, e.y - y) >= Math.hypot(dx, dy) * 0.35) return;
  const sign = e.steerSide || (e.steerSide = Math.floor(e.homeX || e.x) % 2 ? 1 : -1);
  for (const a of [sign * 0.85, -sign * 0.85, sign * 1.55, -sign * 1.55]) {
    const nx = dx * Math.cos(a) - dy * Math.sin(a),
      ny = dx * Math.sin(a) + dy * Math.cos(a);
    if (!tryMove(e, x + nx, y + ny)) return;
  }
}
// The upper bridge and lower trail overlap. Follow their actual entrances instead of walking into a cliff.
// A small authored graph keeps searches out of the normal overworld and away from every simulation tick.
const posts = [
  [66910, 39400],
  [67570, 39400],
  [68540, 39400],
  [69100, 39400], // ramp, west, east, steep trail
  [68540, 40100],
  [68060, 40100],
  [68060, 39000],
  [67570, 40665], // steps, south and north arch, hill
  [68060, 40665],
  [66910, 39020],
  [68940, 39000],
  [67280, 40665],
].map(([x, y]) => ({ x, y, links: [] }));
for (const [a, b] of [
  [0, 1],
  [1, 2],
  [2, 3],
  [2, 4],
  [4, 5],
  [5, 6],
  [1, 7],
  [5, 8],
  [7, 8],
  [0, 9],
  [9, 6],
  [6, 10],
  [10, 3],
  [7, 11],
]) {
  posts[a].links.push(posts[b]);
  posts[b].links.push(posts[a]);
}
const detours = new WeakMap();
function trialRoute(actor, target) {
  const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
  const reaches = (a, b) => {
    const dest = stepSupport(a, b.x, b.y);
    return dest.ok && (dest.surfaceId === 'bridge') === (b.surfaceId === 'bridge');
  };
  if (reaches(actor, target)) return [];
  // Search outward from the reachable posts in distance order. Include the final leg to the target.
  const goal = { ...target, r: actor.r },
    queue = [],
    seen = new Set();
  for (const post of posts) if (reaches(actor, post)) queue.push({ at: post, length: dist(actor, post), path: [post] });
  while (queue.length) {
    queue.sort((a, b) => b.length - a.length);
    const { at, length, path } = queue.pop();
    if (seen.has(at)) continue;
    if (at === goal) return path;
    seen.add(at);
    if (reaches(goal, at)) queue.push({ at: goal, length: length + dist(at, goal), path });
    for (const next of at.links)
      if (!seen.has(next)) queue.push({ at: next, length: length + dist(at, next), path: [...path, next] });
  }
  return [];
}
export function approach(e, target) {
  if (!isTrial(e.x, e.y) || !isTrial(target.x, target.y)) return onGround(e) ? wayTo(e, target) : target;
  let path = detours.get(e);
  if (!path || path.id !== target.surfaceId || Math.hypot(target.x - path.x, target.y - path.y) > 70 || path.until < state.time) {
    path = { x: target.x, y: target.y, id: target.surfaceId, until: state.time + 3, points: trialRoute(e, target) };
    detours.set(e, path);
  }
  const steps = path.points;
  while (steps.length && Math.hypot(steps[0].x - e.x, steps[0].y - e.y) < 10) steps.shift();
  return steps[0] || target;
}
function chase(e, target, step) {
  const goal = approach(e, target),
    gd = Math.hypot(goal.x - e.x, goal.y - e.y) || 1;
  steerMob(e, ((goal.x - e.x) / gd) * step, ((goal.y - e.y) / gd) * step);
}
// Outside a district's own level (world/relief.js). The Southern Reaches are the homelands: gentle, a little tougher away
// from the camps.
const wildScale = {
  abyss: 1.6,
  shadow: 2,
  pale: 2.65,
  spore: 3.5,
  glass: 4.4,
  cinder: 2.5,
  march: 5,
  ashfall: 1.25,
  cairn: 1.25,
  glade: 1.25,
  claw: 1.25,
};
// Hidden from it, out of its reach or somewhere safe. Only asked about creatures that are near enough or already fighting.
const unseenBy = (en) =>
  player.stealthUntil > state.time ||
  unreachable() ||
  (!en.quest && refugeAt(player.x, player.y)) ||
  inCity(player.x, player.y) ||
  (player.x < 4000 && harbourGround(player.x, player.y) && !en.quest) ||
  Math.hypot(player.x - campfire.x, player.y - campfire.y) < 218;
export function updateMob(en, dt) {
  if (!en.fieldLevel && en.hp > 0 && !en.boss && !en.dungeonBoss && !en.rare && !en.guardId && !en.cacheGuard) {
    const hx = en.homeX ?? en.x,
      hy = en.homeY ?? en.y,
      level = depth(hx, hy) < 1 ? 7 : (districtAt(hx, hy)?.level ?? (wildScale[regionAt(hx, hy).id] || 1));
    en.fieldLevel = level;
    if (level > 1 && en.max < 240) {
      const hp = Math.round(en.max * level);
      en.hp = Math.ceil((en.hp * hp) / en.max);
      en.max = hp;
      const base =
        en.damage ??
        (en.range
          ? en.kind === 'skeletonArcher'
            ? 12
            : en.kind === 'demonArcher'
              ? 15
              : 9
          : en.kind === 'brute' || en.kind === 'boneguard'
            ? 18
            : 12);
      en.damage = Math.round(base * (1 + (level - 1) * 0.31));
    }
  }
  if (en.hp <= 0) {
    if (en.respawn > 0) {
      en.respawn -= dt;
      if (en.respawn <= 0) {
        en.hp = en.max;
        en.x = en.homeX;
        en.y = en.homeY;
        setSupport(en);
        en.rewarded = false;
        en.shotCd = en.range ? (en.kind === 'skeletonArcher' ? 1.9 : 1.6) : 0;
        en.ai.state = 'idle';
        resetDuty(en);
        en.ai.returnX = null;
        en.ai.returnY = null;
        en.patrolIndex = en.homePatrolIndex;
        burst(en.x, en.y, en.rare ? '#ffd36d' : '#9d7bbd', en.rare ? 18 : 8);
      }
    }
    return;
  }
  en.hit = Math.max(0, en.hit - dt);
  en.slow = Math.max(0, (en.slow || 0) - dt);
  const d = spaceDistance(en, player),
    ai = en.ai;
  // State transitions are shared by every mob type. Behaviour-specific movement
  // is kept below, so new mob archetypes can plug into the same leash lifecycle.
  // Only ordinary predators roost. A nearby stranger or any damage wakes them for the rest of this encounter.
  if (en.roost || (isNight() && (en.kind === 'prairieProwler' || en.kind === 'stalker'))) {
    en.roost = !!(isNight() && d > 92 && ai.state === 'idle' && en.hp === en.max && en.hit <= 0 &&
      !en.outpost && !en.guardId && !en.cacheGuard && !en.quest && !en.rare && !en.patrol && en.homeX !== undefined &&
      onGround(en) && !pocketAt(en.x, en.y));
    if (en.roost) return;
  }
  if (ai.state === 'idle' && d < ai.aggroRadius && !unseenBy(en)) {
    ai.state = 'combat';
    ai.returnX = en.x;
    ai.returnY = en.y;
    ai.returnPatrolIndex = en.patrolIndex;
  }
  if (
    ai.state === 'combat' &&
    (d > ai.leashDistance || Math.hypot(en.x - ai.returnX, en.y - ai.returnY) > ai.leashDistance * 1.25 || unseenBy(en))
  ) {
    ai.state = 'return';
    resetDuty(en);
  }
  if (ai.state === 'return') {
    const rx = ai.returnX ?? en.homeX,
      ry = ai.returnY ?? en.homeY,
      rd = Math.hypot(rx - en.x, ry - en.y);
    if (rd < 10) {
      ai.state = 'idle';
      ai.returnX = null;
      ai.returnY = null;
      if (en.patrol) en.patrolIndex = ai.returnPatrolIndex ?? en.homePatrolIndex;
    } else {
      steerMob(
        en,
        ((rx - en.x) / (rd || 1)) * en.speed * ai.returnSpeed * dt,
        ((ry - en.y) / (rd || 1)) * en.speed * ai.returnSpeed * dt,
      );
    }
  } else if (ai.state === 'combat') {
    const combatSpeed = en.speed * ai.combatSpeed * (en.slow > 0 ? 0.42 : 1);
    if (en.duty) {
      updateDuty(en, d, dt, combatSpeed * dt, steerMob, chase);
      if (en.duty === 'mender' && en.order) return;
    } else if (en.range) {
      en.shotCd = Math.max(0, (en.shotCd || 0) - dt);
      // A blocked archer must close the distance instead of retreating from an unreachable target.
      if (d >= en.range + 90 || !canReach(en, player, 'shot')) {
        chase(en, player, combatSpeed * dt);
        return;
      }
      if (d > en.range * 1.08) chase(en, player, combatSpeed * dt);
      else if (d < en.range * 0.72) {
        steerMob(en, ((en.x - player.x) / (d || 1)) * combatSpeed * dt, ((en.y - player.y) / (d || 1)) * combatSpeed * dt);
      }
      if (d < en.range + 90 && en.shotCd <= 0) {
        const run = Math.hypot(player.x - en.x, player.y - en.y) || 1,
          ax = (player.x - en.x) / run,
          ay = (player.y - en.y) / run,
          v = en.kind === 'skeletonArcher' ? 245 : 210;
        emit({type:'sfx',name:'enemyAttack',x:en.x,y:en.y,kind:en.kind});
        enemyShots.push(
          enemyShot(
            {
              x: en.x,
              y: en.y,
              vx: ax * v,
              vy: ay * v,
              life: 2.4,
              r: en.rare ? 7 : 6,
              damage: en.damage ?? (en.kind === 'skeletonArcher' ? 12 : en.kind === 'demonArcher' ? 15 : 9),
            },
            en,
            player,
          ),
        );
        en.shotCd = en.kind === 'skeletonArcher' ? 2.15 : 1.75;
      }
    } else {
      chase(en, player, combatSpeed * dt);
    }
  } else if (en.patrol) {
    const wp = en.patrol[en.patrolIndex],
      pd = Math.hypot(wp.x - en.x, wp.y - en.y);
    if (pd < 12) en.patrolIndex = (en.patrolIndex + 1) % en.patrol.length;
    else steerMob(en, ((wp.x - en.x) / (pd || 1)) * en.speed * 0.72 * dt, ((wp.y - en.y) / (pd || 1)) * en.speed * 0.72 * dt);
  }
  if(ai.state==='combat' && en.range && d<en.r+player.r+14 && !en.order && !(en.buttAt>state.time) && canReach(en,player,'melee')){
    en.buttAt=state.time+1.4;
    if(player.inv<=0)hurtPlayer(Math.round((en.damage||10)*.76),.35,4,'Pommel strike',false);
    emit({type:'sfx',name:'enemyHit',x:en.x,y:en.y,kind:en.kind});
  }
  if (ai.state === 'combat' && d < en.r + player.r + 4 && player.inv <= 0 && !en.range && canReach(en, player, 'melee')) {
    emit({type:'sfx',name:'enemyHit',x:en.x,y:en.y,kind:en.kind});
    hurtPlayer(
      en.damage ?? (en.rare ? 22 : en.kind === 'brute' || en.kind === 'boneguard' ? 18 : 12),
      0.65,
      8,
      en.name || (en.kind || 'Melee strike').replace(/([a-z])([A-Z])/g, '$1 $2').toUpperCase(),
      false,
    );
  }
}
