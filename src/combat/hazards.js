// spawnHazard (everything that can hit a player), hit-once memory, enemy bullets.
import { canReach, groundPoint, heightOf, traceShot } from './altitude.js';
import { interceptArrow } from '../world/breakables.js';
import { MAX_STEP } from '../world/elevation.js';
import { pocketAt } from '../core/constants.js';
import { burst } from '../core/events.js';
import { clamp, segmentHitsCircle } from '../core/math.js';
import { forEachHittable } from '../core/party.js';
import { NET } from '../core/session.js';
import { curSlot, enemyShots, player, state } from '../core/state.js';
import { hurtPlayer } from '../player/damage.js';

// ---- Hazards: everything that can hit a player -----------------------------------------------------------
// Every hazard is created through spawnHazard(), which gives it an id (hid) and spawn time (born).
// Its later state is a pure function of that spawn data and time, so in multiplayer the host sends
// each hazard ONCE (Phase 4 hooks in here) and every client simulates it locally:
//   enemyShots      straight line: x = x0 + vx*t, removed when life runs out or when its fight ends
//                   (tags: horror / blood / arenaShot)
//   ritual.marks,   fixed circle, explodes when 'left' reaches 0 (left = total - t)
//   blood.marks
//   voidEncounter.holes  fixed position, pulls and damages by age
//   voidEncounter.rings  expanding ring from a fixed origin; radius and gap angle are functions of age
//   blood.special   Blood Eclipse: fixed origin, rings and gaps are functions of age
// Exception, sent as continuous state instead: blood.beam is anchored to the moving Amathis and its
// turn rate depends on the current phase.
// Per-player in multiplayer: 'hit' flags meaning "already hit the player" (rings, eclipse).
let nextHazardId = 1;
export function spawnHazard(h) {
  // Persistent telegraphs stay on the floor they were cast on. Player shots set their own launch height.
  if (h.z == null && h.vx == null && Number.isFinite(h.x) && Number.isFinite(h.y)) Object.assign(h, groundPoint(h.x, h.y, h));
  h.hid = nextHazardId++;
  h.born = state.time - (h.age || 0); // a negative age: it waits first
  return h;
}
// Every warning and blow of a fight ages through here. It keeps them on the shared game clock even when a guest renders fewer
// frames, and never rewinds an impact or advances a knockback a second time after a clock correction.
export function advanceMark(h, dt, guest = NET.role === 'guest') {
  const before = h.age;
  if (!guest || !Number.isFinite(h.born)) {
    h.age += dt;
    return dt;
  }
  h.age = Math.max(before, state.time - h.born);
  return h.age - before;
}
// A shockwave follows the floor up and down a hill. Check its path only once the moving
// front reaches a potential victim. Each sample can cross one tread but never a ledge or bridge slab.
export function groundWave(origin, target) {
  const dx = target.x - origin.x,
    dy = target.y - origin.y;
  const n = Math.max(1, Math.ceil(Math.hypot(dx, dy) / 20));
  if (!Number.isFinite(n) || n > 2048) return false;
  let prev = origin;
  for (let i = 1; i <= n; i++) {
    const point = i === n ? target : groundPoint(origin.x + (dx * i) / n, origin.y + (dy * i) / n, prev);
    if (Math.abs(heightOf(point) - heightOf(prev)) > MAX_STEP || !canReach(prev, point, 'area')) return false;
    prev = point;
  }
  return true;
}
// Host chooses the pitch once. Spread attacks sample along each ray at the target's distance.
// Vectors are normalised in 3D so an uphill bolt travels the same total distance as a flat one.
export function enemyShot(h, source, target) {
  if (!source.boss && !source.dungeonBoss && ['archer', 'skeletonArcher', 'demonArcher'].includes(source.kind))
    h.chipsWood = true;
  h.label ||= source.name || source.type || source.kind;
  h.z = heightOf(source);
  if (source.surfaceId) h.surfaceId = source.surfaceId;
  const speed = Math.hypot(h.vx, h.vy);
  if (speed) {
    const range = target ? Math.hypot(target.x - h.x, target.y - h.y) : 360;
    const run = clamp(range, 12, speed * h.life);
    const dest = groundPoint(h.x + (h.vx / speed) * run, h.y + (h.vy / speed) * run, source);
    const rise = dest.z - h.z;
    const gain = 1 / Math.hypot(run, rise);
    h.vz = speed * rise * gain;
    h.vx *= run * gain;
    h.vy *= run * gain;
  }
  return spawnHazard(h);
}
// Compare heights at the closest approach, including shots that cross the target between ticks.
function contact(p, ox, oy, oz) {
  const reach = player.r + p.r;
  if (Math.abs(player.x - ox) > Math.abs(p.x - ox) + reach || Math.abs(player.y - oy) > Math.abs(p.y - oy) + reach) return false;
  if (!segmentHitsCircle(ox, oy, p.x, p.y, player.x, player.y, reach)) return false;
  const dx = p.x - ox,
    dy = p.y - oy;
  const t = clamp(((player.x - ox) * dx + (player.y - oy) * dy) / (dx * dx + dy * dy || 1), 0, 1);
  return Math.abs(oz + (p.z - oz) * t - heightOf(player)) <= 26 + p.r;
}
// The shot being tried against each player in turn until it hits one, and where it was at the start of the tick.
let shot = null,
  fromX = 0,
  fromY = 0,
  fromZ = 0;
function strike() {
  if (shot.life <= 0 || player.inv > 0 || !contact(shot, fromX, fromY, fromZ)) return;
  shot.life = 0;
  const label = shot.label || (shot.blood ? 'Crimson bolt' : shot.horror ? 'Horror' : 'Hostile bolt');
  hurtPlayer((shot.damage || 14) + (shot.share || 0) * player.max, 0.6, 7, label, false);
}
export function tickEnemyShots(dt) {
  for (const p of enemyShots) {
    const ox = p.x,
      oy = p.y,
      oz = p.z ?? heightOf(p);
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.z = oz + (p.vz || 0) * dt;
    p.life -= dt;
    if (pocketAt(ox, oy) !== pocketAt(p.x, p.y)) {
      p.life = 0;
      continue;
    }
    const broke = traceShot(p, ox, oy, oz);
    if (broke || (p.chipsWood && interceptArrow(p, ox, oy, oz))) {
      p.life = 0;
      // On a mountain, a wall or a rise of the ground: splinters where it stopped, so it is seen to break (a tree shows
      // its own chips). A guest's copy of the shot is silent here, as its emitters are muted; the host's reach it.
      if (broke) burst(ox, oy - 22, '#dfe7f3', 6);
      continue;
    }
    shot = p;
    fromX = ox;
    fromY = oy;
    fromZ = oz;
    forEachHittable(strike);
  }
  discardHazards(enemyShots);
}
// Compact once after the whole volley. Preserve list identity, projectile
// references and hit order even when alternating shots expire together.
// Snapshot removals apply only to announced IDs, including non-projectile hazards.
export function discardHazards(list, gone = null) {
  let kept = 0;
  for (let i = 0; i < list.length; i++) {
    const p = list[i];
    if (gone ? gone.has(p.hid) : p.life <= 0) continue;
    if (i !== kept) list[kept] = p;
    kept++;
  }
  if (kept !== list.length) list.length = kept;
}
// Hazards that may hit each player only once remember who they hit (kept outside the hazard object).
const hazardHits = new WeakMap();
export function hitOnce(h) {
  let set = hazardHits.get(h);
  if (!set) hazardHits.set(h, (set = new Set()));
  if (set.has(curSlot.id)) return false;
  set.add(curSlot.id);
  return true;
}
export function alreadyHit(h) {
  return !!hazardHits.get(h)?.has(curSlot.id);
}
