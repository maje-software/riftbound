// Regular enemies: aggro, leash, steering, shooting.
import { beginBlow, cancelBlow, quarry, swinging } from './attacks.js';
import { engageEnemy } from '../player/assists.js';
import { banditTactics, engage, flank, leavePack, resting, settleBandit } from './hunts.js';
import { behindCover, loseTrail, searchGround } from './trails.js';
import { resetDuty, updateDuty } from './tactics.js';
import { refugeAt } from '../world/refuges.js';
import { isNight } from '../world/day.js';
import { pocketAt } from '../core/constants.js';
import { emit, burst } from '../core/events.js';
import { sees, spaceDistance, heightOf } from '../combat/altitude.js';
import { isTrial, setSupport, stepSupport } from '../world/elevation.js';
import { depth } from '../world/umbrage.js';
import { regionAt } from '../world/regions.js';
import { districtAt } from '../world/relief.js';
import { enemyShot } from '../combat/hazards.js';
import { choosingHero } from '../core/party.js';
import { asPlayer, curSlot, enemyShots, player, slots, state } from '../core/state.js';
import { hurtPlayer } from '../player/damage.js';
import { unreachable } from '../player/flight.js';
import { trackOpponent } from './rest.js';
import { ordinary } from './kinds.js';
import { fightOf } from '../encounters/fights.js';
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
  Math.hypot(player.x - campfire.x, player.y - campfire.y) < 218;
const concealed = (en) => unseenBy(en) || behindCover(en);
// A hidden bystander must not end somebody else's hunt. Keep committed blows, special
// encounters and the solo path unchanged. Only nearby wild enemies need a second look.
export function mobTarget(e, called = false) {
  const first = quarry(e);
  const ai = e.ai;
  if (slots.length === 1 || !ai || ai.swingPid != null || ai.state === 'return' || e.sami || e.duty) return first;
  const reach = called || ai.state === 'combat' ? ai.leashDistance : ai.aggroRadius;
  if (
    Math.abs(first.avatar.x - e.x) > reach ||
    Math.abs(first.avatar.y - e.y) > reach ||
    !onGround(e) ||
    pocketAt(e.x, e.y) ||
    (!e.figThief && !ordinary(e)) ||
    !asPlayer(first, () => concealed(e))
  )
    return first;
  let best = first,
    distance = Infinity;
  for (const slot of slots) {
    const a = slot.avatar;
    if (slot === first || slot.sim.dead || choosingHero(slot) || !onGround(a) || pocketAt(a.x, a.y)) continue;
    const d = spaceDistance(e, a);
    if (d > reach || d >= distance || asPlayer(slot, () => concealed(e))) continue;
    best = slot;
    distance = d;
  }
  return best;
}
// Back to its own place, calm: after a wipe, or on a way home that nobody sees.
export function putHome(e) {
  Object.assign(e.ai, { state: 'idle', returnX: null, returnY: null });
  standDown(e);
  settleBandit(e);
  if (!Number.isFinite(e.homeX)) return;
  e.x = e.homeX;
  e.y = e.homeY;
  setSupport(e);
  if (e.patrol) e.patrolIndex = e.homePatrolIndex;
}
// Seconds until one that falls now stands at its place again. 0: it is gone for good.
export function respawnOf(en) {
  const fight = fightOf(en);
  if (fight) return fight.returns?.(en) || 0;
  return en.kind === 'dogmonkey' ? 0 : en.respawnDelay || 9;
}
// The fallen count their seconds down, then stand at their place again.
export function comeBack(en, dt) {
  if (!(en.respawn > 0)) return;
  en.respawn -= dt;
  if (en.respawn > 0) return;
  en.hp = en.max;
  putHome(en);
  en.rewarded = false;
  en.shotCd = en.range ? (en.kind === 'skeletonArcher' ? 1.9 : 1.6) : 0;
  burst(en.x, en.y, en.rare ? '#ffd36d' : '#9d7bbd', en.rare ? 18 : 8);
}
// How many times the health of a first creature belongs to the place where this one lives.
export function fieldStrength(en) {
  const x = en.homeX ?? en.x,
    y = en.homeY ?? en.y;
  return depth(x, y) < 1 ? 7 : (districtAt(x, y)?.level ?? (wildScale[regionAt(x, y).id] || 1));
}
// How strong it is follows from where it lives. Once, when somebody first comes near. (Not for those whose strength is set where
// they are made: bosses, rare beasts and the guards of a chest or a cache.)
function gauge(en) {
  if (en.fieldLevel || !(en.hp > 0) || en.boss || en.dungeonBoss || en.rare || en.guardId || en.cacheGuard) return;
  const level = fieldStrength(en);
  en.fieldLevel = level;
  if (level <= 1 || (en.ai.baseHp ?? en.max) >= 240) return;
  const hp = Math.round(en.max * level);
  en.hp = Math.ceil((en.hp * hp) / en.max);
  en.max = hp;
  en.damage = Math.round(baseDamage(en) * (1 + (level - 1) * 0.31));
}
// What it deals, if nothing else is written on it: arrows for archers, blows for the others.
const ARROWS = { skeletonArcher: 12, demonArcher: 15 },
  BLOWS = { brute: 18, boneguard: 18 };
const baseDamage = (en) => en.damage ?? (en.range ? (ARROWS[en.kind] ?? 9) : en.rare ? 22 : (BLOWS[en.kind] ?? 12));

// Ordinary predators sleep at night. A stranger close by or any damage wakes them for the rest of the encounter.
function roosts(en, d) {
  if (!en.roost && !(isNight() && (en.kind === 'prairieProwler' || en.kind === 'stalker'))) return false;
  en.roost =
    isNight() &&
    d > 92 &&
    en.ai.state === 'idle' &&
    en.hp === en.max &&
    en.hit <= 0 &&
    ordinary(en) &&
    !en.rare &&
    !en.patrol &&
    en.homeX !== undefined &&
    onGround(en) &&
    !pocketAt(en.x, en.y);
  return en.roost;
}
// A recruit may not yet have taken its turn this tick. Test sleep at the current
// hour and distance, rather than relying on yesterday's cached pose.
function joinsHunt(e) {
  return mobTarget(e, true) === curSlot && !roosts(e, spaceDistance(e, player)) && !behindCover(e);
}
function standDown(en) {
  loseTrail(en);
  if (en.sami) en.rageUntil = 0;
  resetDuty(en);
  cancelBlow(en);
  leavePack(en);
  en.ai.nextBlow = 0;
  en.ai.signatureAt = 0;
  en.ai.volleyNumber = 0;
}
// Idle, hunting, on the way home: the same for every kind.
function notice(en, d) {
  const ai = en.ai;
  if (ai.state === 'idle' && d < ai.aggroRadius && !concealed(en)) engage(en);
  if (
    ai.state === 'combat' &&
    (d > ai.leashDistance || Math.hypot(en.x - ai.returnX, en.y - ai.returnY) > ai.leashDistance * 1.25 || unseenBy(en))
  ) {
    ai.state = 'return';
    standDown(en);
  }
}
// The way it came: over the same bridges and through the same passes.
function walkHome(en, dt) {
  const ai = en.ai,
    home = en.kind === 'bandit' ? { x: en.homeX, y: en.homeY } : { x: ai.returnX ?? en.homeX, y: ai.returnY ?? en.homeY };
  if (Math.hypot(home.x - en.x, home.y - en.y) >= 10) return chase(en, home, en.speed * ai.returnSpeed * dt);
  ai.state = 'idle';
  settleBandit(en);
  ai.returnX = null;
  ai.returnY = null;
  if (en.patrol) en.patrolIndex = ai.returnPatrolIndex ?? en.homePatrolIndex;
}
function patrol(en, dt) {
  const wp = en.patrol[en.patrolIndex],
    pd = Math.hypot(wp.x - en.x, wp.y - en.y),
    step = en.speed * 0.72 * dt;
  if (pd < 12) en.patrolIndex = (en.patrolIndex + 1) % en.patrol.length;
  else steerMob(en, ((wp.x - en.x) / pd) * step, ((wp.y - en.y) / pd) * step);
}
// A briar archer splits its second shot, a bone archer threads a fast needle between two slower arrows.
// Rift weavers alternate a narrow shot and a five-way fan. The locked sight lines travel with the enemy.
// A single orange sight line gives the mill lane's first bowhand a readable sidestep.
const bowhand = { spread: 0, pairs: 0, speed: 245 };
const volleys = {
  archer: { spread: 0.24, pairs: 1, speed: 265 },
  skeletonArcher: { spread: 0.17, pairs: 1, speed: 325 },
  demonArcher: { spread: 0.22, pairs: 2, speed: 300 },
};
function loose(en) {
  if (!en.volleyAim) engageEnemy(en);
  const aim = en.volleyAim,
    target = aim || player;
  const dx = target.x - en.x,
    dy = target.y - en.y,
    run = Math.hypot(dx, dy) || 1,
    face = Math.atan2(dy, dx),
    pairs = aim?.pairs || 0;
  emit({ type: 'sfx', name: 'enemyAttack', x: en.x, y: en.y, kind: en.kind });
  for (let i = -pairs; i <= pairs; i++) {
    const angle = face + i * (aim?.spread || 0),
      speed = aim ? aim.speed * (i ? 0.78 : 1) : en.kind === 'skeletonArcher' ? 245 : 210;
    const shot = {
      x: en.x,
      y: en.y,
      vx: (i ? Math.cos(angle) : dx / run) * speed,
      vy: (i ? Math.sin(angle) : dy / run) * speed,
      life: 2.4,
      r: en.rare ? 7 : 6,
      damage: i ? Math.round(baseDamage(en) * 0.75) : baseDamage(en),
    };
    if (aim) shot.fletching = en.kind;
    enemyShots.push(enemyShot(shot, en, target));
  }
  if (aim) {
    en.volleyAim = null;
    en.ai.volleyNumber = (en.ai.volleyNumber || 0) + 1;
  }
  en.shotCd = en.kind === 'skeletonArcher' ? 2.15 : 1.75;
  en.shotAt = state.time;
}
function shootFrom(en, d, dt, step) {
  if (en.volleyAim) {
    if (state.time >= en.volleyAim.at) loose(en);
    return;
  }
  en.shotCd = Math.max(0, (en.shotCd || 0) - dt);
  if (d >= en.range + 90 || !sees(en, player, 'shot')) return chase(en, player, step);
  const profile = en.figThief ? bowhand : !en.boss && !en.quest && !en.dungeonBoss && volleys[en.kind];
  if (profile) {
    const split = (en.ai.volleyNumber || 0) % 2,
      wind = split ? 0.66 : 0.44;
    if (en.shotCd <= wind) {
      engageEnemy(en);
      en.shotCd = 0;
      en.volleyAim = {
        x: player.x,
        y: player.y,
        z: heightOf(player),
        wind,
        at: state.time + wind,
        pairs: split * profile.pairs,
        spread: profile.spread,
        speed: profile.speed,
      };
      return;
    }
  }
  if (d > en.range * 1.08) chase(en, player, step);
  else if (profile) {
    const face = Math.atan2(player.y - en.y, player.x - en.x);
    const side = (en.ai.volleyNumber || 0) % 2 ? 1 : -1,
      radial = Math.max(-1, Math.min(1, (d - en.range * 0.79) / 76));
    const scale = step / Math.hypot(radial, 0.64);
    steerMob(
      en,
      (Math.cos(face) * radial - Math.sin(face) * side * 0.64) * scale,
      (Math.sin(face) * radial + Math.cos(face) * side * 0.64) * scale,
    );
  } else if (d < en.range * 0.72) steerMob(en, ((en.x - player.x) / (d || 1)) * step, ((en.y - player.y) / (d || 1)) * step);
  if (en.shotCd <= 0) loose(en);
}
function hunt(en, d, dt) {
  const step = en.speed * en.ai.combatSpeed * (en.slow > 0 ? 0.42 : 1) * dt;
  if (en.kind === 'bandit') {
    if (banditTactics(en, d, step, chase, steerMob)) return;
    d = spaceDistance(en, player);
  }
  if (en.blow && swinging(en, d, baseDamage(en), hurtPlayer)) return;
  if (!en.volleyAim && searchGround(en, step, chase)) {
    if (en.ai.state === 'return') standDown(en);
    else {
      leavePack(en);
      if (en.range) en.shotCd = Math.max(0, (en.shotCd || 0) - dt);
    }
    return;
  }
  if (en.duty) {
    updateDuty(en, d, dt, step, steerMob, chase);
    if (!en.order || en.duty === 'guard') beginBlow(en, spaceDistance(en, player));
    return;
  }
  if (en.range) {
    if (en.volleyAim || !beginBlow(en, d)) shootFrom(en, d, dt, step);
    return;
  }
  if (flank(en, d, step, chase, joinsHunt) || beginBlow(en, d, !en.quest && !en.boss && !en.dungeonBoss)) return;
  if (d > en.r + player.r + (en.kind === 'bandit' ? 15 : 8)) chase(en, player, step);
}
// Ambient skirmishes and the roaming population share target selection and personal combat locks.
export function updatePursuer(en, dt) {
  const target = mobTarget(en);
  asPlayer(target, () => updateMob(en, dt));
  if (en.ai?.state === 'combat') trackOpponent(en, target);
}
export function updateMob(en, dt) {
  gauge(en);
  // Refuge guards can order a return after this creature's previous update.
  if (en.search && (en.ai?.state !== 'combat' || en.hp <= 0 || en.friend)) loseTrail(en);
  if (en.hp <= 0) {
    cancelBlow(en);
    leavePack(en);
    return comeBack(en, dt);
  }
  if (en.friend || en.practice) return cancelBlow(en);
  const d = spaceDistance(en, player);
  if ((en.kind === 'bandit' && resting(en)) || roosts(en, d)) return;
  notice(en, d);
  if (en.ai.state === 'return') {
    cancelBlow(en);
    leavePack(en);
    walkHome(en, dt);
  } else if (en.ai.state === 'combat') hunt(en, d, dt);
  else if (en.patrol) patrol(en, dt);
}
