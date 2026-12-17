// spawnHazard (everything that can hit a player), hit-once memory, enemy bullets.
import { pocketAt } from '../core/constants.js';
import { segmentHitsCircle } from '../core/math.js';
import { hittablePlayers } from '../core/party.js';
import { asPlayer, curSlot, enemyShots, player, state } from '../core/state.js';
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
  h.hid = nextHazardId++;
  h.born = state.time;
  return h;
}
export function tickEnemyShots(dt) {
  for (const p of enemyShots) {
    const ox = p.x,
      oy = p.y;
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.life -= dt;
    if (pocketAt(ox, oy) !== pocketAt(p.x, p.y)) {
      p.life = 0;
      continue;
    }
    for (const s of hittablePlayers()) {
      if (p.life <= 0) break;
      asPlayer(s, () => {
        if (segmentHitsCircle(ox, oy, p.x, p.y, player.x, player.y, player.r + p.r) && player.inv <= 0) {
          p.life = 0;
          hurtPlayer((p.damage || 14) + (p.share || 0) * player.max, 0.6, 7, null, false);
        }
      });
    }
  }
  for (let i = enemyShots.length - 1; i >= 0; i--) if (enemyShots[i].life <= 0) enemyShots.splice(i, 1);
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
